// Plié et Plume : le piano (chargé avant metronome.js, après morceaux.js)
// - Les sons sont de vraies notes de piano enregistrées (Salamander Grand Piano, Alexander Holm, licence CC BY 3.0),
//   une note sur trois ; les autres sont obtenues en jouant la plus proche un peu plus aiguë ou plus grave.
// - Les morceaux (morceaux.js) sont des partitions : l'appli joue les notes elle-même, au tempo voulu.
//   C'est le métronome qui donne l'heure de chaque temps : la musique, le compte et la voix restent ensemble.
// - Tout est gardé sur le téléphone (hors ligne) après le premier chargement.
window.PIANO = (() => {
  const T = 48; // les débuts et durées des notes sont en 1/48 de temps
  const NOMS = ["A1", "C2", "Ds2", "Fs2", "A2", "C3", "Ds3", "Fs3", "A3", "C4", "Ds4", "Fs4",
    "A4", "C5", "Ds5", "Fs5", "A5", "C6", "Ds6", "Fs6", "A6", "C7"];
  const NOTE = (nom) => {
    const pc = { C: 0, Ds: 3, Fs: 6, A: 9 }[nom.slice(0, -1)];
    return pc + 12 * (Number(nom.slice(-1)) + 1);
  };
  const BASES = NOMS.map(NOTE); // numéros MIDI des notes enregistrées
  const MORCEAUX = window.MORCEAUX || [];
  I18N.deep(MORCEAUX, ["titre", "auteur", "oeuvre", "pour"]); // titres et usages traduits (compositeurs inchangés)
  const parId = Object.fromEntries(MORCEAUX.map((m) => [m.id, m]));

  // Les notes de chaque morceau, rangées par temps (pour trouver vite celles du temps à jouer)
  const rangees = new Map();
  function ranger(m) {
    if (rangees.has(m.id)) return rangees.get(m.id);
    const cases = Array.from({ length: m.longueur }, () => []);
    for (let i = 0; i < m.notes.length; i += 4) {
      const debut = m.notes[i] / T;
      cases[Math.min(m.longueur - 1, Math.floor(debut + 1e-6))].push([debut, m.notes[i + 1], m.notes[i + 2] / T, m.notes[i + 3] / 100]);
    }
    rangees.set(m.id, cases);
    return cases;
  }

  let ctx = null, sortie = null, general = null, discret = false, chargement = null, pret = false, echec = false;
  const sons = new Map(); // note MIDI enregistrée → son décodé
  const actives = new Set();

  // Un peu d'écho de salle (fabriqué : pas de fichier)
  function salle(c) {
    const duree = 1.8, n = Math.round(c.sampleRate * duree), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let doux = 0;
      for (let i = 0; i < n; i++) {
        doux = doux * 0.6 + (Math.random() * 2 - 1) * 0.4; // bruit adouci (moins de sifflement)
        d[i] = doux * Math.exp((-i / c.sampleRate) * 3.2);
      }
    }
    return b;
  }
  function preparerSortie(c) {
    if (sortie && ctx === c) return;
    ctx = c;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.3;
    const volume = c.createGain();
    volume.gain.value = discret ? 0.62 : 1;
    general = volume;
    sortie = c.createGain();
    const echo = c.createConvolver();
    echo.buffer = salle(c);
    const dosage = c.createGain();
    dosage.gain.value = 0.16;
    sortie.connect(comp);
    sortie.connect(echo).connect(dosage).connect(comp);
    comp.connect(volume).connect(c.destination);
  }
  const decoder = (c, donnees) => new Promise((ok, ko) => {
    const p = c.decodeAudioData(donnees, ok, ko); // ancienne et nouvelle façon (Safari)
    if (p?.then) p.then(ok, ko);
  });

  // À appeler avec le contexte audio du métronome. Plusieurs appels = un seul chargement.
  function charger(c) {
    if (!c) return Promise.resolve(false);
    preparerSortie(c);
    if (chargement) return chargement;
    echec = false;
    chargement = Promise.all(NOMS.map(async (nom, i) => {
      const r = await fetch(`piano/${nom}.mp3`);
      if (!r.ok) throw new Error(nom);
      sons.set(BASES[i], await decoder(c, await r.arrayBuffer()));
    })).then(() => {
      pret = true;
      document.dispatchEvent(new CustomEvent("piano-pret"));
      return true;
    }).catch(() => {
      echec = true;
      chargement = null; // on réessaiera
      document.dispatchEvent(new CustomEvent("piano-pret"));
      return false;
    });
    return chargement;
  }

  function jouer(quand, midi, duree, force, niveau = 1) {
    let base = BASES[0];
    for (const b of BASES) if (Math.abs(b - midi) < Math.abs(base - midi)) base = b;
    const son = sons.get(base);
    if (!son) return;
    const src = ctx.createBufferSource();
    src.buffer = son;
    src.playbackRate.value = 2 ** ((midi - base) / 12);
    // Les notes douces sont plus feutrées, les fortes plus brillantes
    const filtre = ctx.createBiquadFilter();
    filtre.type = "lowpass";
    filtre.frequency.value = 1400 + force * force * 7000;
    const g = ctx.createGain();
    const v = 0.5 * niveau * (0.15 + 0.85 * force) ** 1.5;
    const fin = quand + Math.max(0.1, duree);
    g.gain.setValueAtTime(v, quand);
    g.gain.setValueAtTime(v, fin);
    g.gain.setTargetAtTime(0, fin, 0.14); // l'étouffoir retombe sur la corde
    src.connect(filtre).connect(g).connect(sortie);
    src.start(quand);
    src.stop(fin + 1);
    const n = { src, g, quand };
    actives.add(n);
    src.onended = () => actives.delete(n);
  }

  return {
    MORCEAUX,
    morceau: (id) => parId[id] || null,
    // Les morceaux d'une mesure (2/4, 3/4, 4/4), dans l'ordre du catalogue
    pour: (mesure) => MORCEAUX.filter((m) => m.mesure === mesure),
    get pret() { return pret; },
    get echec() { return echec; },
    charger,
    // Joue les notes d'un temps du morceau. `n` = numéro du temps depuis le début (il tourne en boucle),
    // `quand` = heure du temps (horloge audio), `duree` = durée d'un temps en secondes.
    temps(id, n, quand, duree) {
      const m = parId[id];
      if (!m || !pret || !ctx || n < 0) return;
      const pos = n % m.longueur;
      for (const [debut, midi, d, force] of ranger(m)[pos]) {
        const nuance = (Math.random() - 0.5) * 0.004; // un tout petit peu humain
        jouer(quand + (debut - pos) * duree + nuance, midi, d * duree, Math.min(1, force * (0.96 + Math.random() * 0.08)), m.volume || 1);
      }
    },
    // Plus doux quand une voix compte par-dessus : on l'entend bien, et le son ne sature pas
    adoucir(oui) {
      discret = Boolean(oui);
      if (general) general.gain.setTargetAtTime(discret ? 0.62 : 1, ctx.currentTime, 0.12);
    },
    // Tout arrêter, en fondu rapide (pause, fin de l'exercice)
    couper() {
      if (!ctx) return;
      const t = ctx.currentTime;
      actives.forEach(({ src, g, quand }) => {
        try {
          if (quand > t + 0.01) { src.stop(0); return; }
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.setTargetAtTime(0, t, 0.09);
          src.stop(t + 0.5);
        } catch {}
      });
      actives.clear();
    },
  };
})();
