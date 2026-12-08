// Plié et Plume : le minuteur et la séance guidée à la barre
// Pour changer la séance : modifier SEANCE (durée en secondes, `pas` = id d'une fiche de pas.js, facultatif).
// Mode automatique (réglage `auto`, activé par défaut) : avant chaque exercice, un compte « Prépare-toi »
// (réglage `prepa`, 10 s par défaut) puis l'exercice démarre tout seul ; à la fin, on passe au suivant.
// Sans le mode automatique : on lance chaque minuteur et on passe à la suite en touchant « Suivant ».
// La barre de progression en haut montre toute la séance (un morceau par exercice, à la taille de sa durée).
// Réglages (Réglages › « Pendant les séances ») : bips, écran allumé, mise en veille après 5 min sans rien toucher, notification.
// « Musique pendant l'exercice » (réglage `rythme`) : le piano (piano.js, morceau `morceau`) joue au `tempo`
// de l'exercice, dans sa `mesure` ; piano coupé (réglage `piano`) : le tic-tac du métronome. La voix peut compter.
// `compter: false` (échauffement, étirements) : la musique seule, sans compte ni tic-tac.
(() => {
  const SEANCE = {
    nom: "Première séance à la barre",
    exercices: [
      {
        nom: "Échauffement", position: "Sans barre", duree: 120, mesure: "4/4", tempo: 72, morceau: "canon", compter: false,
        consignes: [
          "Marche sur place en déroulant bien les pieds.",
          "Fais rouler tes épaules vers l'arrière, puis penche doucement la tête à droite et à gauche.",
          "Fais de petits cercles avec chaque cheville.",
        ],
      },
      {
        nom: "Demi-pliés", position: "Face à la barre, deux mains posées", duree: 90, pas: "demi-plie", mesure: "4/4", tempo: 60, morceau: "bach",
        consignes: [
          "En 1re : 4 demi-pliés, en descendant sur 2 temps et en remontant sur 2 temps.",
          "Passe en 2e et fais-en 4 de plus.",
          "Les genoux s'ouvrent au-dessus des pointes de pieds, les talons restent au sol.",
        ],
      },
      {
        nom: "Relevés", position: "Face à la barre, deux mains posées", duree: 60, pas: "releve", mesure: "4/4", tempo: 72, morceau: "hymne",
        consignes: [
          "En 1re : un demi-plié, puis monte sur demi-pointes en tendant les jambes.",
          "Redescends en retenant les talons. 8 fois.",
          "Les chevilles restent bien au-dessus des orteils.",
        ],
      },
      {
        nom: "Battements tendus", cote: "jambe droite", position: "Main gauche à la barre", duree: 90, pas: "battement-tendu", mesure: "2/4", tempo: 92, morceau: "fee",
        consignes: [
          "Pars de la 1re, le poids sur la jambe gauche.",
          "En croix : 4 devant, 4 à la seconde (sur le côté), 4 derrière, 4 à la seconde.",
          "Les deux genoux restent tendus, les hanches ne bougent pas.",
        ],
      },
      {
        nom: "Battements tendus", cote: "jambe gauche", position: "Main droite à la barre", duree: 90, pas: "battement-tendu", mesure: "2/4", tempo: 96, morceau: "schubert",
        consignes: [
          "Tourne-toi : le même exercice avec la jambe gauche.",
          "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde.",
        ],
      },
      {
        nom: "Ronds de jambe à terre", cote: "jambe droite", position: "Main gauche à la barre", duree: 75, pas: "rond-de-jambe", mesure: "3/4", tempo: 120, morceau: "valse",
        consignes: [
          "En dehors : la pointe dessine un demi-cercle devant, côté, derrière, puis revient en 1re. 4 fois.",
          "En dedans, dans l'autre sens : derrière, côté, devant. 4 fois.",
          "Le bassin reste immobile, la pointe ne quitte pas le sol.",
        ],
      },
      {
        nom: "Ronds de jambe à terre", cote: "jambe gauche", position: "Main droite à la barre", duree: 75, pas: "rond-de-jambe", mesure: "3/4", tempo: 120, morceau: "elise",
        consignes: [
          "Tourne-toi : le même exercice avec la jambe gauche.",
          "4 en dehors, puis 4 en dedans.",
        ],
      },
      {
        nom: "Port de bras", position: "Sans barre, pieds en 1re", duree: 60, pas: "positions-bras", mesure: "3/4", tempo: 72, morceau: "chopin",
        consignes: [
          "Préparatoire, 1re, couronne, 2e, puis retour en préparatoire, lentement.",
          "4 fois, en suivant tes mains du regard.",
          "Épaules basses, cou long.",
        ],
      },
      {
        nom: "Étirements doux", position: "Avec ou sans barre", duree: 120, mesure: "3/4", tempo: 76, morceau: "gymnopedie", compter: false,
        consignes: [
          "Talon posé sur une marche ou une chaise basse, jambe tendue : penche-toi doucement en avant, dos long. 30 secondes par jambe.",
          "Debout, attrape ton pied derrière toi pour étirer le devant de la cuisse. 30 secondes par jambe.",
          "Respire calmement, sans jamais forcer ni rebondir.",
        ],
      },
    ],
  };
  const MINUTES = Math.round(SEANCE.exercices.reduce((s, e) => s + e.duree, 0) / 60);
  const VEILLE_APRES = 5 * 60 * 1000;  // 5 minutes sans rien toucher, minuteur arrêté
  const VEILLE_COMPTE = 30;            // secondes d'avertissement avant de laisser l'écran s'éteindre

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const enTexte = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const enMots = (s) => (s % 60 ? (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60}`) : `${s / 60} min`);
  // « 1re », « 2e » : petites lettres en exposant, comme dans les fiches
  const exposant = (s) => s.replace(/(\d)(re|e)\b/g, "$1<sup>$2</sup>");

  // ---- Les réglages (gardés sur le téléphone) ----
  const DEFAUTS = { son: true, ecran: true, veille: true, notif: false, avertiSon: true, auto: true, rythme: true, piano: true };
  const reglage = (cle) => {
    try {
      const v = localStorage.getItem(`reglage-${cle}`) ?? (cle === "son" ? localStorage.getItem("son") : null);
      return v === null ? DEFAUTS[cle] : v === "oui";
    } catch { return DEFAUTS[cle]; }
  };
  const regler = (cle, oui) => { try { localStorage.setItem(`reglage-${cle}`, oui ? "oui" : "non"); } catch {} };
  // Le temps pour se placer avant chaque exercice, en mode automatique
  const CHOIX_PREPA = [5, 10, 15, 20];
  const prepa = () => {
    try { const v = Number(localStorage.getItem("reglage-prepa")); return CHOIX_PREPA.includes(v) ? v : 10; } catch { return 10; }
  };
  function majInterrupteurs() {
    $$("[data-reglage]").forEach((b) => b.setAttribute("aria-pressed", String(reglage(b.dataset.reglage))));
    $("#reglage-veille").classList.toggle("eteint", !reglage("ecran"));
    $("#reglage-prepa").classList.toggle("eteint", !reglage("auto"));
    $("#reglage-piano").classList.toggle("eteint", !reglage("rythme"));
    $$(".prepa-valeur").forEach((s) => { s.textContent = `${prepa()} s`; });
    $$("#prepa-choix button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.prepa) === prepa())));
  }

  // ---- Les sons : de petites notes fabriquées par le téléphone (pas de fichier audio) ----
  // Ils se mélangent à la musique d'une autre appli, mais le mode silencieux de l'iPhone les coupe :
  // une page web ne peut ni lire ni changer ce mode, d'où l'avertissement au début de la séance.
  let audio = null;
  // À appeler dans un geste (toucher un bouton) : l'iPhone n'autorise le son qu'après un geste.
  function reveillerSon() {
    if (!reglage("son")) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== "running") audio.resume();
    } catch { audio = null; }
  }
  function note(freq, debut, duree, volume) {
    if (!reglage("son") || !audio) return;
    const t0 = audio.currentTime + debut;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
    osc.connect(gain).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + duree + 0.05);
  }
  const tic = () => note(988, 0, 0.12, 0.12);
  // Fin d'un exercice : trois notes qui montent
  const carillon = () => {
    [1319, 1568, 2093].forEach((f, i) => note(f, i * 0.16, 1.1, 0.16));
    try { navigator.vibrate?.([120, 80, 120]); } catch {}
  };
  // Départ d'un exercice (après « Prépare-toi ») : deux notes vives, différentes du carillon
  const depart = () => {
    note(1175, 0, 0.18, 0.16);
    note(1760, 0.14, 0.45, 0.16);
    try { navigator.vibrate?.(200); } catch {}
  };
  const SONS = { carillon, depart };

  // ---- Notification à la fin du minuteur ----
  // Quand on quitte l'appli ou qu'on verrouille l'iPhone, il la met en pause. Une note quasi inaudible
  // jouée en boucle la garde éveillée pendant que le minuteur tourne, pour que la notification parte
  // à l'heure. Mode « ambient » : la musique d'une autre appli continue, et aucun lecteur n'apparaît
  // dans la Dynamic Island ni sur l'écran verrouillé. Le carillon de fin passe par ce même élément audio,
  // ce qui le fait sonner aussi écran verrouillé.
  function wav(notes, hz, amp, secs) {
    const sr = 22050, n = Math.round(sr * secs), b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const ecrire = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    ecrire(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); ecrire(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ecrire(36, "data"); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const x = i / sr;
      let y = 0;
      if (notes) {
        // trois notes qui se suivent, chacune s'éteignant doucement
        notes.forEach(([f, debut]) => {
          const d = x - debut;
          if (d >= 0 && d < 0.9) y += Math.sin(2 * Math.PI * f * d) * amp * Math.exp(-d * 4.5) * Math.min(1, d * 200);
        });
      } else y = Math.sin(2 * Math.PI * hz * x) * amp;
      v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, y)) * 32767), true);
    }
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  // En mode automatique, la note quasi inaudible tourne aussi sans la notification (si les bips sont activés) :
  // c'est ce qui permet au carillon de fin et au signal de départ de sonner écran verrouillé.
  let veilleSon = null, urlCalme = null, URLS = null, finSon = 0, veilleVoulue = false, sonEnCours = false;
  function sonVeille() {
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
    if (!urlCalme) {
      urlCalme = wav(null, 40, 0.0008, 1);
      URLS = {
        carillon: wav([[1319, 0], [1568, 0.16], [2093, 0.32]], 0, 0.5, 1.4),
        depart: wav([[1175, 0], [1760, 0.14]], 0, 0.5, 1.1),
      };
    }
    veilleSon ||= new Audio();
    veilleSon.setAttribute("playsinline", "");
    return veilleSon;
  }
  const notifPossible = () => "Notification" in window && "serviceWorker" in navigator;
  const notifActive = () => reglage("notif") && notifPossible() && Notification.permission === "granted";
  const gardeUtile = () => notifActive() || (reglage("auto") && reglage("son") && seanceActive);
  // Met l'élément audio dans l'état voulu (sauf pendant qu'il joue un son : on attend la fin du son).
  function appliquerVeille() {
    if (sonEnCours) return;
    try {
      if (veilleVoulue) {
        const a = sonVeille();
        a.loop = true;
        if (a.src !== urlCalme) a.src = urlCalme;
        if (a.paused) a.play().catch(() => {});
      } else if (veilleSon && !veilleSon.paused) {
        veilleSon.pause();
      }
    } catch {}
  }
  function garderEveillee(oui) {
    veilleVoulue = oui && gardeUtile();
    appliquerVeille();
  }
  // Un son (carillon ou départ) joué par l'élément audio déjà débloqué, puis on revient à la note calme
  // si un minuteur tourne encore (enchaînement automatique), sinon on l'arrête.
  function sonElement(cle) {
    try {
      const a = veilleSon, g = ++finSon;
      sonEnCours = true;
      a.loop = false;
      a.src = URLS[cle];
      a.play().catch(() => SONS[cle]());
      navigator.vibrate?.(cle === "depart" ? 200 : [120, 80, 120]);
      setTimeout(() => {
        if (g !== finSon) return;
        sonEnCours = false;
        veilleVoulue = unMinuteurTourne() && gardeUtile();
        appliquerVeille();
      }, cle === "depart" ? 1200 : 1600);
    } catch { sonEnCours = false; SONS[cle](); }
  }
  function notifier(texte) {
    if (!notifActive() || document.visibilityState === "visible") return;
    navigator.serviceWorker.ready
      .then((r) => r.showNotification("Plié et Plume", {
        body: texte, tag: "minuteur", icon: "icone-plume-192.png", badge: "icone-plume-192.png",
      }))
      .catch(() => {});
  }

  // ---- Garder l'écran allumé (si le téléphone le permet) ----
  let verrou = null;
  async function garderEcran(oui) {
    try {
      if (oui && !verrou && "wakeLock" in navigator && document.visibilityState === "visible") {
        verrou = await navigator.wakeLock.request("screen");
        verrou.addEventListener("release", () => { verrou = null; });
      } else if (!oui && verrou) {
        await verrou.release();
        verrou = null;
      }
    } catch { verrou = null; }
  }

  // ---- Un minuteur : il calcule le temps restant à partir de l'heure de fin,
  // donc il reste juste même si le téléphone met l'application en veille. ----
  const tous = [];
  const unMinuteurTourne = () => tous.some((m) => m.enCours());
  // sonFin() : "carillon" (par défaut) ou "depart" ; texteFin() : texte de la notification (rien = pas de notification)
  function creerMinuteur(zone, { surFin, surEtat, texteFin, sonFin } = {}) {
    const arc = zone.querySelector(".arc");
    const affichage = zone.querySelector(".temps");
    const bouton = zone.querySelector(".rond");
    let duree = 60, reste = 60, fin = null, minuterie = null, dernierTic = null, fini = false;

    function maj() {
      const s = Math.ceil(reste);
      affichage.textContent = fini ? "Fini !" : enTexte(s);
      arc.style.strokeDashoffset = String(fini ? 0 : 100 * (1 - reste / duree));
      bouton.dataset.etat = fin ? "pause" : "lecture";
      bouton.setAttribute("aria-label", fin ? "Pause" : "Lancer le minuteur");
      zone.classList.toggle("fini", fini);
      surEtat?.(fin !== null, fini, reste < duree, reste);
    }
    function avancer() {
      if (!fin) return;
      reste = Math.max(0, (fin - Date.now()) / 1000);
      const s = Math.ceil(reste);
      if (s <= 3 && s >= 1 && s !== dernierTic) { dernierTic = s; if (!METRONOME.enMarche) tic(); }
      if (reste <= 0) {
        const parElement = veilleSon && !veilleSon.paused;
        arreter(parElement);
        fini = true;
        const cle = sonFin?.() || "carillon";
        if (parElement && reglage("son")) sonElement(cle); else SONS[cle]();
        const texte = texteFin ? texteFin() : "Ton minuteur est terminé.";
        if (texte) notifier(texte);
        surFin?.();
      }
      maj();
    }
    function arreter(gardeSon = false) {
      clearInterval(minuterie);
      minuterie = null;
      fin = null;
      if (!unMinuteurTourne() && !gardeSon) garderEveillee(false);
      majEcran();
    }
    const m = {
      enCours: () => fin !== null,
      lancer() {
        tous.forEach((autre) => autre !== m && autre.pause());
        reveillerSon();
        if (reste <= 0) { reste = duree; fini = false; }
        fin = Date.now() + reste * 1000;
        dernierTic = null;
        minuterie = setInterval(avancer, 200);
        garderEveillee(true);
        actif();
        maj();
      },
      pause() {
        if (!fin) return;
        reste = Math.max(0, (fin - Date.now()) / 1000);
        arreter();
        maj();
      },
      basculer() { if (fin) m.pause(); else m.lancer(); },
      regler(s) {
        m.pause();
        duree = reste = s;
        fini = false;
        maj();
      },
      ajouter(s) {
        const nouveau = Math.min(3600, Math.max(5, Math.ceil(reste) + s));
        if (fin) { fin += (nouveau - reste) * 1000; duree = Math.max(duree, nouveau); reste = nouveau; }
        else { duree = reste = nouveau; }
        fini = false;
        maj();
      },
      avancer,
      get duree() { return duree; },
      get reste() { return reste; },
    };
    bouton.addEventListener("click", () => m.basculer());
    zone.querySelectorAll("[data-ajout]").forEach((b) => b.addEventListener("click", () => m.ajouter(Number(b.dataset.ajout))));
    zone.querySelector("[data-zero]")?.addEventListener("click", () => m.regler(m.duree));
    tous.push(m);
    maj();
    return m;
  }

  // ---- L'écran pendant la séance ----
  // Allumé pendant la séance (et quand un minuteur tourne), sauf si on n'a rien touché depuis 5 min
  // et que le minuteur est arrêté : un message prévient, puis on laisse l'iPhone éteindre l'écran.
  let seanceActive = false, derniereAction = Date.now(), veillePermise = false, compteVeille = null;
  function majEcran() {
    const allume = reglage("ecran") && !veillePermise && (seanceActive || unMinuteurTourne() || METRONOME.enMarche);
    garderEcran(allume);
  }
  function actif() {
    derniereAction = Date.now();
    if (compteVeille !== null || veillePermise) {
      clearInterval(compteVeille);
      compteVeille = null;
      veillePermise = false;
      $("#alerte-veille").hidden = true;
      majEcran();
    }
  }
  document.addEventListener("pointerdown", actif, { capture: true, passive: true });
  document.addEventListener("keydown", actif, { capture: true });
  setInterval(() => {
    if (!seanceActive || !reglage("ecran") || !reglage("veille") || veillePermise || compteVeille !== null) return;
    if (unMinuteurTourne() || document.visibilityState !== "visible") { derniereAction = Date.now(); return; }
    if (Date.now() - derniereAction < VEILLE_APRES) return;
    let reste = VEILLE_COMPTE;
    $("#veille-compte").textContent = reste;
    $("#alerte-veille").hidden = false;
    compteVeille = setInterval(() => {
      reste -= 1;
      $("#veille-compte").textContent = reste;
      if (reste > 0) return;
      clearInterval(compteVeille);
      compteVeille = null;
      veillePermise = true;
      // Fin du compte à rebours : on décoche « Garder l'écran allumé » (l'iPhone éteindra ensuite
      // l'écran selon son propre réglage de verrouillage automatique). Pour le remettre : Réglages.
      regler("ecran", false);
      majInterrupteurs();
      $("#alerte-veille").hidden = true;
      $("#ex-etat").textContent = "Écran libéré : il s'éteindra comme d'habitude. « Garder l'écran allumé » est décoché (Réglages).";
      majEcran();
    }, 1000);
  }, 5000);
  $("#veille-reste").addEventListener("click", actif);

  // En revenant dans l'application, on remet le temps à jour et l'écran allumé.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    tous.forEach((m) => m.avancer());
    derniereAction = Date.now();
    majEcran();
  });

  // ---- La séance guidée ----
  const intro = $("#seance-intro"), avant = $("#seance-avant"), enCours = $("#seance-en-cours"), finSeance = $("#seance-fin");
  const N = SEANCE.exercices.length;
  const TOTAL = SEANCE.exercices.reduce((s, e) => s + e.duree, 0);
  let index = 0;
  let phase = "exercice"; // "prepa" (Prépare-toi, mode automatique) ou "exercice"
  const nomComplet = (e) => `${e.nom}${e.cote ? ` (${e.cote})` : ""}`;

  // ---- « Musique pendant l'exercice » : le piano (ou le métronome) pendant l'exercice ----
  // Il joue seulement pendant l'exercice lui-même (pas pendant « Prépare-toi » ni en pause),
  // écran Séance affiché et appli au premier plan. Le tempo et le morceau peuvent être changés pour cette fois.
  // Après une pause, la musique reprend au début de la phrase (8 temps) où elle s'était arrêtée.
  let tempoEx = 0, morceauEx = null, reprise = null;
  const exChiffres = $("#ex-chiffres"), exPoints = $("#ex-temps");
  const P = window.PIANO;
  const morceauDe = (id) => (P && id ? P.morceau(id) : null);
  function majLigneCompte() {
    const e = SEANCE.exercices[index];
    $("#ex-compte").hidden = !e.tempo;
    if (!e.tempo) return;
    const compte = e.compter !== false, piano = reglage("piano") && morceauDe(morceauEx);
    const m = morceauDe(morceauEx);
    $("#ex-compte-texte").textContent = reglage("piano") && m
      ? `${m.titre} (${m.auteur}) au piano, ${e.mesure}, ${tempoEx} temps par minute.`
      : compte ? `Le métronome bat la mesure (${e.mesure}, ${tempoEx} temps par minute).` : "Le piano est coupé (Réglages) : rien ne joue pour cet exercice.";
    $("#ex-compte-details").hidden = !reglage("rythme");
    $("#ex-titre").textContent = m ? (piano ? `🎹 ${m.titre} · ${m.auteur}` : `🎹 Piano coupé`) : "";
    $("#ex-autre").hidden = !piano || !P || P.pour(e.mesure).length < 2;
    $("#ex-bpm").textContent = tempoEx;
    // Échauffement et étirements : la musique seule, sans compte
    exChiffres.hidden = exPoints.hidden = $("#ex-son").hidden = !compte;
    $$("#ex-son [data-son]").forEach((b) => {
      b.textContent = b.dataset.son === "voix" ? (piano ? "Piano + voix" : "Voix 1 à 8") : (piano ? "Piano seul" : "Tic-tac");
    });
    $("#ex-aide-musique").textContent = !compte
      ? "Ici, pas de compte : juste la musique, pour bouger ou respirer tranquillement."
      : piano ? "« Piano + voix » : une voix compte de 1 à 8 sur la musique, comme un professeur." : "";
    $("#ex-aide-musique").hidden = !$("#ex-aide-musique").textContent;
    if (exPoints.children.length !== METRONOME.TEMPS[e.mesure]) METRONOME.preparer(exChiffres, exPoints, METRONOME.TEMPS[e.mesure]);
  }
  // La longueur d'une phrase (8 temps comptés) en battements
  const phrase = (mesure) => (mesure === "3/4" ? 24 : 8);
  function majCompte(tourne) {
    const e = SEANCE.exercices[index];
    const piano = reglage("piano") && morceauDe(morceauEx) ? morceauEx : null;
    const doit = seanceActive && !enCours.hidden && phase === "exercice" && tourne && reglage("rythme")
      && Boolean(e.tempo) && (piano || e.compter !== false) && document.visibilityState === "visible";
    const leMien = METRONOME.enMarche && METRONOME.cible === "ex";
    if (doit && !leMien) {
      const depart = reprise?.index === index ? reprise.k : 0;
      METRONOME.demarrer({ mesure: e.mesure, tempo: tempoEx, cible: "ex", morceau: piano, compter: e.compter !== false, depart });
      reprise = null;
    } else if (!doit && leMien) {
      // Pause au milieu de l'exercice : on retient où on en était (début de la phrase en cours)
      const ph = phrase(e.mesure);
      reprise = phase === "exercice" ? { index, k: Math.floor(METRONOME.position / ph) * ph } : null;
      METRONOME.arreter();
    }
  }
  METRONOME.ecouter((info) => { if (info.cible === "ex") METRONOME.allumer(exChiffres, exPoints, info); });
  document.addEventListener("metronome", (e) => {
    if (!e.detail.enMarche && e.detail.cible === "ex") METRONOME.eteindre(exChiffres, exPoints);
    majEcran();
  });
  document.addEventListener("piano-pret", () => majLigneCompte());
  function changerTempoEx(d) {
    tempoEx = METRONOME.borne(tempoEx + d);
    if (METRONOME.enMarche && METRONOME.cible === "ex") METRONOME.regler({ tempo: tempoEx });
    majLigneCompte();
  }
  $("#ex-lent").addEventListener("click", () => changerTempoEx(-5));
  $("#ex-vite").addEventListener("click", () => changerTempoEx(5));
  // Un autre morceau de la même mesure, pour cette fois
  $("#ex-autre").addEventListener("click", () => {
    const e = SEANCE.exercices[index];
    const liste = P.pour(e.mesure);
    const i = liste.findIndex((m) => m.id === morceauEx);
    morceauEx = liste[(i + 1) % liste.length].id;
    reprise = null;
    METRONOME.reveiller();
    if (METRONOME.enMarche && METRONOME.cible === "ex") METRONOME.regler({ morceau: morceauEx });
    majLigneCompte();
  });

  // ---- La barre de progression : un morceau par exercice, à la taille de sa durée ----
  $("#ex-barre").innerHTML = SEANCE.exercices.map((e) => `<span style="flex-grow:${e.duree}"><i></i></span>`).join("");
  const morceaux = [...$$("#ex-barre span")];
  // (créée avant le minuteur de l'exercice, qui la met à jour à chaque instant)
  function majProgression(reste = minEx.reste) {
    const e = SEANCE.exercices[index];
    const faitIci = phase === "prepa" ? 0 : Math.max(0, e.duree - reste);
    const avant = SEANCE.exercices.slice(0, index).reduce((s, x) => s + x.duree, 0);
    const fait = Math.min(TOTAL, avant + faitIci);
    morceaux.forEach((m, k) => {
      m.className = k < index ? "fait" : k === index ? "actuel" : "";
      m.firstChild.style.width = k < index ? "100%" : k === index ? `${(100 * faitIci) / e.duree}%` : "0%";
    });
    const pct = Math.floor((100 * fait) / TOTAL);
    const r = Math.ceil(TOTAL - fait);
    $("#ex-progression").setAttribute("aria-valuenow", String(pct));
    $("#ex-pourcent").textContent = `${pct} % de la séance`;
    $("#ex-restant").textContent = r < 60 ? `encore ${r} s` : `encore ≈ ${Math.ceil(r / 60)} min`;
  }

  const minEx = creerMinuteur($("#ex-minuteur"), {
    sonFin: () => (phase === "prepa" ? "depart" : "carillon"),
    surFin() {
      if (phase === "prepa") { commencerExercice(); return; }
      const dernier = index === N - 1;
      if (reglage("auto")) {
        if (dernier) montrer(finSeance);
        else ouvrirExercice(index + 1);
        return;
      }
      $("#ex-suivant").classList.add("invite");
      $("#ex-etat").textContent = dernier
        ? "Dernier exercice terminé : touche « Terminer »."
        : "Exercice terminé : touche « Suivant » quand tu es prête.";
    },
    surEtat(tourne, fini, entame, reste) {
      majProgression(reste);
      majCompte(tourne);
      if (fini) return;
      let texte;
      if (phase === "prepa") {
        texte = tourne ? "Place-toi : l'exercice démarre tout seul à la fin du compte."
          : "En pause : relance le compte quand tu es prête.";
      } else {
        texte = tourne ? "C'est parti, à toi de danser !"
          : entame ? "En pause : relance quand tu es prête." : "Mets-toi en place, puis lance le minuteur.";
      }
      if ($("#ex-etat").textContent !== texte) $("#ex-etat").textContent = texte;
    },
    texteFin: () => {
      if (phase === "prepa") return null; // le départ ne fait qu'un petit son
      const e = SEANCE.exercices[index];
      if (!reglage("auto")) return `${nomComplet(e)} : terminé ! Reviens dans l'appli pour la suite.`;
      if (index === N - 1) return "Séance terminée, bravo !";
      return `${nomComplet(e)} : terminé ! Place-toi pour : ${nomComplet(SEANCE.exercices[index + 1])}.`;
    },
  });

  $("#seance-titre").textContent = SEANCE.nom;
  $("#seance-duree").textContent = `≈ ${MINUTES} min`;
  $("#seance-liste").innerHTML = SEANCE.exercices.map((e) =>
    `<li><span>${e.nom}${e.cote ? `<small>${e.cote}</small>` : ""}</span><small>${enMots(e.duree)}</small></li>`).join("");
  $("#accueil-seance").textContent = `${SEANCE.nom} · ${MINUTES} min`;

  // Une seule chose à la fois : le programme (avec le minuteur libre), l'avertissement, l'exercice ou le bravo.
  function montrer(zone) {
    for (const z of [intro, avant, enCours, finSeance]) z.hidden = z !== zone;
    $("#carte-minuteur").hidden = zone !== intro;
    $("#carte-metronome").hidden = zone !== intro;
    if (zone !== intro && METRONOME.cible === "libre") METRONOME.arreter();
    seanceActive = zone === enCours;
    $("#confirmer-quitter").hidden = true;
    $("#seance-quitter").hidden = false;
    if (!seanceActive) { clearInterval(compteVeille); compteVeille = null; $("#alerte-veille").hidden = true; }
    veillePermise = false;
    derniereAction = Date.now();
    majEcran();
    majCompte(false);
    window.scrollTo(0, 0);
  }
  // Affiche un exercice. En mode automatique, il commence par le compte « Prépare-toi », lancé tout de suite.
  function ouvrirExercice(i) {
    index = i;
    const e = SEANCE.exercices[i];
    $("#ex-nom").textContent = e.nom;
    $("#ex-cote").textContent = e.cote || "";
    $("#ex-cote").hidden = !e.cote;
    $("#ex-position").textContent = e.position;
    $("#ex-consignes").innerHTML = e.consignes.map((c) => `<li>${exposant(c)}</li>`).join("");
    $("#ex-voir").hidden = !e.pas;
    $("#ex-precedent").disabled = i === 0;
    $("#ex-suivant").textContent = i === N - 1 ? "Terminer" : "Suivant ›";
    $("#ex-suivant").classList.remove("invite");
    tempoEx = e.tempo || 0;
    morceauEx = e.morceau || null;
    reprise = null;
    majLigneCompte();
    if (reglage("auto")) {
      montrerPhase("prepa");
      minEx.regler(prepa());
      minEx.lancer();
    } else {
      montrerPhase("exercice");
      minEx.regler(e.duree);
    }
  }
  function montrerPhase(p) {
    phase = p;
    const prep = p === "prepa";
    $("#ex-minuteur").classList.toggle("prepa", prep);
    $("#ex-pret").hidden = !prep;
    $("#ex-num").textContent = `${prep ? "Prépare-toi · " : ""}Exercice ${index + 1} sur ${N}`;
  }
  // Fin du « Prépare-toi » (ou « Je suis prête ») : l'exercice démarre.
  function commencerExercice() {
    montrerPhase("exercice");
    minEx.regler(SEANCE.exercices[index].duree);
    minEx.lancer();
  }
  function demarrer() {
    montrer(enCours);
    ouvrirExercice(0);
  }

  $("#seance-commencer").addEventListener("click", () => {
    reveillerSon();
    METRONOME.reveiller();
    if (reglage("avertiSon")) montrer(avant);
    else demarrer();
  });
  $("#avant-tester").addEventListener("click", () => {
    if (!reglage("son")) { $("#avant-resultat").textContent = "Les bips de l'appli sont coupés : active-les juste au-dessus."; return; }
    reveillerSon();
    carillon();
    $("#avant-resultat").textContent = "Tu as entendu le carillon ? Sinon : enlève le mode silencieux ou monte le volume.";
  });
  $("#avant-go").addEventListener("click", () => { METRONOME.reveiller(); demarrer(); });
  $("#avant-plus").addEventListener("click", () => { regler("avertiSon", false); demarrer(); });
  $("#avant-retour").addEventListener("click", () => montrer(intro));

  $("#ex-pret").addEventListener("click", () => {
    if (phase !== "prepa") return;
    reveillerSon();
    METRONOME.reveiller();
    depart();
    commencerExercice();
  });
  $("#ex-precedent").addEventListener("click", () => { if (index > 0) ouvrirExercice(index - 1); });
  $("#ex-suivant").addEventListener("click", () => {
    if (index < N - 1) { ouvrirExercice(index + 1); return; }
    minEx.pause();
    montrer(finSeance);
  });
  // Quitter : on demande confirmation pour ne pas perdre sa place par erreur.
  $("#seance-quitter").addEventListener("click", () => {
    minEx.pause();
    $("#seance-quitter").hidden = true;
    $("#confirmer-quitter").hidden = false;
    $("#confirmer-quitter").scrollIntoView({ block: "center", behavior: "smooth" });
  });
  $("#quitter-oui").addEventListener("click", () => montrer(intro));
  $("#quitter-non").addEventListener("click", () => {
    $("#confirmer-quitter").hidden = true;
    $("#seance-quitter").hidden = false;
  });
  $("#seance-recommencer").addEventListener("click", () => montrer(intro));
  $("#ex-voir").addEventListener("click", () => {
    minEx.pause();
    document.dispatchEvent(new CustomEvent("voir-pas", { detail: { id: SEANCE.exercices[index].pas, depuis: "seance" } }));
  });

  // ---- Le minuteur libre (seulement quand aucune séance n'est en cours) ----
  const minLibre = creerMinuteur($("#min-minuteur"));
  const CHOIX = [30, 60, 120, 300];
  $("#min-choix").innerHTML = CHOIX.map((s) =>
    `<button type="button" data-secondes="${s}" aria-pressed="${s === 60}">${enMots(s)}</button>`).join("");
  $("#min-choix").addEventListener("click", (e) => {
    const b = e.target.closest("[data-secondes]");
    if (!b) return;
    $$("#min-choix button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    minLibre.regler(Number(b.dataset.secondes));
  });
  $$("#min-minuteur [data-ajout]").forEach((b) => b.addEventListener("click", () =>
    $$("#min-choix button").forEach((x) => x.setAttribute("aria-pressed", "false"))));
  minLibre.regler(60);

  // ---- Les interrupteurs (réglages et avertissement) ----
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-reglage]");
    if (!b) return;
    const cle = b.dataset.reglage;
    const oui = !reglage(cle);
    const etat = $("#notif-etat");
    if (cle === "notif" && oui) {
      if (!notifPossible()) {
        etat.textContent = "Ici, ton téléphone ne permet pas les notifications. Sur iPhone, il faut d'abord ajouter l'appli à l'écran d'accueil (iOS 16.4 ou plus récent), puis l'ouvrir depuis son icône.";
        etat.hidden = false;
        return;
      }
      const reponse = await Notification.requestPermission().catch(() => "denied");
      if (reponse !== "granted") {
        etat.textContent = "Les notifications sont refusées. Pour changer d'avis : Réglages de l'iPhone › Notifications › Plié et Plume.";
        etat.hidden = false;
        return;
      }
      etat.textContent = "C'est noté : à la fin du minuteur, tu recevras une notification si tu as quitté l'appli.";
      etat.hidden = false;
    } else if (cle === "notif") {
      etat.hidden = true;
    }
    regler(cle, oui);
    if (cle === "son" && oui) { reveillerSon(); tic(); }
    if (cle === "notif") garderEveillee(oui && unMinuteurTourne());
    if (cle === "rythme" || cle === "piano") {
      if (oui) METRONOME.reveiller();
      majInterrupteurs();
      majLigneCompte();
      // Couper ou remettre le piano pendant que la musique joue : on change sans s'arrêter
      const e = SEANCE.exercices[index];
      if (cle === "piano" && METRONOME.enMarche && METRONOME.cible === "ex") {
        if (oui || e.compter !== false) METRONOME.regler({ morceau: oui ? morceauEx : null });
      }
      majCompte(minEx.enCours());
    }
    majInterrupteurs();
    majEcran();
  });
  // Le temps pour se placer (Réglages)
  $("#prepa-choix").innerHTML = CHOIX_PREPA.map((s) => `<button type="button" data-prepa="${s}">${s} s</button>`).join("");
  $("#prepa-choix").addEventListener("click", (e) => {
    const b = e.target.closest("[data-prepa]");
    if (!b) return;
    try { localStorage.setItem("reglage-prepa", b.dataset.prepa); } catch {}
    majInterrupteurs();
  });
  majInterrupteurs();

  // Quand on quitte l'écran Séance, la séance se met en pause (le minuteur libre, lui, continue).
  document.addEventListener("ecran", (e) => {
    if (e.detail !== "seance") minEx.pause();
    seanceActive = e.detail === "seance" && !enCours.hidden;
    majEcran();
    majCompte(minEx.enCours());
  });
  // Retour dans l'appli : le compte reprend si l'exercice tourne toujours.
  document.addEventListener("visibilitychange", () => majCompte(minEx.enCours()));

  // ---- Réglages › La musique : la liste des morceaux ----
  if (P) {
    $("#liste-morceaux").innerHTML = ["2/4", "3/4", "4/4"].map((me) => P.pour(me).map((m) =>
      `<li><strong>${m.titre}</strong> · ${m.auteur} (${m.oeuvre}) · ${m.mesure}, pour : ${m.pour}</li>`).join("")).join("");
  }
})();
