// Plié et Plume : le métronome et le compte à voix haute (de 1 à 8)
// Chargé avant seance.js, qui l'utilise pour « Compter les temps » pendant les exercices.
// - Les tic-tac sont fabriqués par le téléphone (Web Audio) et programmés un peu à l'avance : ils restent réguliers.
// - La voix est celle du téléphone (synthèse vocale, sans réseau). Elle démarre avec un petit retard :
//   on le mesure à chaque chiffre pour lancer le suivant un peu plus tôt.
// - En 2/4 et 4/4 : un chiffre par temps (1 à 8). En 3/4 (valse) : un chiffre par mesure, comme en cours,
//   les deux autres temps font un tic léger.
// - Il s'arrête quand on quitte l'appli ou qu'on verrouille l'écran (le téléphone coupe alors le son de la page).
window.METRONOME = (() => {
  const TEMPS = { "2/4": 2, "3/4": 3, "4/4": 4 };
  const CHIFFRES = ["un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit"];
  const MIN = 40, MAX = 180;
  const borne = (t) => Math.min(MAX, Math.max(MIN, Math.round(Number(t) || 80)));
  const lire = (cle, defaut) => { try { return localStorage.getItem(`metro-${cle}`) ?? defaut; } catch { return defaut; } };
  const garder = (cle, v) => { try { localStorage.setItem(`metro-${cle}`, String(v)); } catch {} };

  // ---- Le son ----
  let ctx = null;
  function contexte() {
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== "running") ctx.resume();
    } catch { ctx = null; }
    return ctx;
  }
  const prevus = new Set(); // tic-tac déjà programmés (pour pouvoir les couper)
  function tic(t, fort, doux) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(fort ? 1760 : 1175, t);
    const vol = (fort ? 0.34 : 0.22) * (doux ? 0.4 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
    prevus.add(osc);
    osc.onended = () => prevus.delete(osc);
  }

  // ---- La voix ----
  let mode = lire("son", "tic") === "voix" ? "voix" : "tic";
  const parole = "speechSynthesis" in window ? window.speechSynthesis : null;
  let voix = null, voixDebloquee = false, latence = 0.15; // retard de la voix, en secondes
  // L'iPhone ne dit pas si une voix est féminine ou masculine : on se fie aux prénoms connus des voix françaises.
  const FEMININES = /amélie|amelie|audrey|aurélie|aurelie|marie|julie|chantal|céline|celine|virginie|denise|eloise|élodie|sandy|shelley|flo|lucie/i;
  const MASCULINES = /thomas|daniel|nicolas|jacques|paul|henri|rocko|reed|eddy|grandpa|remy|rémy|antoine/i;
  const genre = (v) => (FEMININES.test(v.name) ? "voix de femme" : MASCULINES.test(v.name) ? "voix d'homme" : "");
  let liste = [];
  function choisirVoix() {
    try {
      const fr = parole.getVoices().filter((v) => /^fr/i.test(v.lang));
      const note = (v) => (/fr[-_]FR/i.test(v.lang) ? 4 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0);
      liste = fr.sort((a, b) => note(b) - note(a));
      const gardee = lire("voix", "");
      voix = liste.find((v) => v.name === gardee) || liste[0] || null;
    } catch { voix = null; liste = []; }
    majListes();
  }
  // Les menus « Voix » (carte Métronome et pendant les exercices)
  function majListes() {
    document.querySelectorAll(".choix-voix").forEach((zone) => {
      zone.hidden = !(mode === "voix" && liste.length);
      const sel = zone.querySelector("select");
      if (!sel) return;
      sel.innerHTML = liste.map((v) => {
        const g = genre(v);
        return `<option value="${v.name}">${v.name}${g ? ` · ${g}` : ""}${/fr[-_]CA/i.test(v.lang) ? " · québécois" : /fr[-_]BE/i.test(v.lang) ? " · belge" : ""}</option>`;
      }).join("");
      if (voix) sel.value = voix.name;
    });
  }
  if (parole) { choisirVoix(); parole.addEventListener?.("voiceschanged", choisirVoix); }
  // Pas de voix française dans la liste du téléphone : on garde les tic-tac.
  // (Liste vide = pas encore chargée : on essaie quand même, en demandant le français.)
  const voixPossible = () => {
    if (!parole) return false;
    try { return Boolean(voix) || parole.getVoices().length === 0; } catch { return false; }
  };
  function phrase(mot, volume = 1) {
    const u = new SpeechSynthesisUtterance(mot);
    u.lang = voix?.lang || "fr-FR";
    if (voix) u.voice = voix;
    u.rate = Math.min(1.7, Math.max(1, tempo / 85)); // plus le tempo est vif, plus la voix parle vite
    u.volume = volume;
    return u;
  }
  // L'iPhone n'autorise la voix qu'après un geste : à appeler quand on touche un bouton.
  function debloquerVoix() {
    if (!parole || voixDebloquee) return;
    try { parole.speak(phrase(" ", 0)); voixDebloquee = true; } catch {}
  }
  function direChiffre(n, heure) {
    try {
      const u = phrase(CHIFFRES[n - 1]);
      u.onstart = () => {
        const ecart = (performance.now() - heure) / 1000;
        if (Math.abs(ecart) < 0.6) latence = Math.min(0.5, Math.max(0, latence + ecart * 0.5));
      };
      if (parole.pending) parole.cancel(); // jamais de file d'attente : le chiffre doit tomber sur le temps
      parole.speak(u);
    } catch {}
  }

  // ---- Le moteur ----
  let enMarche = false, cible = null, mesure = "4/4", tempo = 80, k = 0, prochain = 0, boucle = null, reprendre = null;
  const attentes = new Set();
  const ecouteurs = new Set();
  const plusTard = (f, ms) => { const id = setTimeout(() => { attentes.delete(id); f(); }, Math.max(0, ms)); attentes.add(id); };

  function programmer() {
    if (!ctx) return;
    // Le téléphone a pris du retard (écran changé, appli ralentie) : on repart de maintenant.
    if (prochain < ctx.currentTime - 0.2) prochain = ctx.currentTime + 0.06;
    const avance = 0.12 + (mode === "voix" ? latence : 0);
    while (prochain < ctx.currentTime + avance) {
      const b = TEMPS[mesure], pos = k % b;
      const num = b === 3 ? (Math.floor(k / 3) % 8) + 1 : (k % 8) + 1;
      const compte = b !== 3 || pos === 0; // ce temps porte un chiffre
      const parle = mode === "voix" && compte && voixPossible();
      tic(prochain, pos === 0, mode === "voix");
      const dans = (prochain - ctx.currentTime) * 1000;
      const heure = performance.now() + dans;
      const info = { num, pos, b, compte, cible };
      plusTard(() => ecouteurs.forEach((f) => f(info)), dans);
      if (parle) plusTard(() => direChiffre(num, heure), dans - latence * 1000);
      prochain += 60 / tempo;
      k += 1;
    }
  }
  function signaler() {
    document.dispatchEvent(new CustomEvent("metronome", { detail: { enMarche, cible } }));
  }
  function couper() {
    clearInterval(boucle);
    boucle = null;
    attentes.forEach(clearTimeout);
    attentes.clear();
    prevus.forEach((o) => { try { o.stop(0); } catch {} });
    prevus.clear();
    try { parole?.cancel(); } catch {}
  }

  const M = {
    MIN, MAX, TEMPS, borne,
    get enMarche() { return enMarche; },
    get cible() { return cible; },
    get tempo() { return tempo; },
    get mesure() { return mesure; },
    get mode() { return mode; },
    voixPossible,
    // À appeler dans un geste (toucher un bouton) : débloque le son et la voix sur iPhone.
    reveiller() { contexte(); if (mode === "voix") debloquerVoix(); },
    demarrer(o = {}) {
      couper();
      if (!contexte()) return;
      mesure = TEMPS[o.mesure] ? o.mesure : "4/4";
      tempo = borne(o.tempo);
      cible = o.cible || "libre";
      k = 0;
      prochain = ctx.currentTime + 0.08;
      enMarche = true;
      programmer();
      boucle = setInterval(programmer, 25);
      signaler();
    },
    arreter() {
      reprendre = null;
      if (!enMarche) return;
      couper();
      enMarche = false;
      const c = cible;
      cible = null;
      document.dispatchEvent(new CustomEvent("metronome", { detail: { enMarche: false, cible: c } }));
    },
    // Changer pendant qu'il tourne : le tempo s'applique au temps suivant ; une autre mesure repart de « 1 ».
    regler({ tempo: t, mesure: m } = {}) {
      if (t !== undefined) tempo = borne(t);
      if (m && TEMPS[m] && m !== mesure) { mesure = m; k = 0; }
    },
    // Choisir une autre voix (par son nom) ; la liste vient du téléphone
    choisirVoixNom(nom) {
      const v = liste.find((x) => x.name === nom);
      if (!v) return;
      voix = v;
      garder("voix", nom);
      majListes();
    },
    // Un petit essai : la voix dit « un, deux, trois »
    essayer() {
      if (!parole) return;
      debloquerVoix();
      try {
        parole.cancel();
        ["un", "deux", "trois"].forEach((m) => parole.speak(phrase(m)));
      } catch {}
    },
    choisirSon(m) {
      mode = m === "voix" ? "voix" : "tic";
      garder("son", mode);
      majListes();
      if (mode === "voix") debloquerVoix();
      document.querySelectorAll(".choix-son button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.son === mode)));
      document.dispatchEvent(new CustomEvent("metronome-son", { detail: mode }));
    },
    ecouter(f) { ecouteurs.add(f); },
    // Les pastilles 1 à 8 et les points des temps de la mesure
    preparer(chiffres, points, b) {
      chiffres.innerHTML = CHIFFRES.map((_, i) => `<span>${i + 1}</span>`).join("");
      points.innerHTML = "<i></i>".repeat(b);
    },
    allumer(chiffres, points, info) {
      if (info.compte) [...chiffres.children].forEach((s, i) => s.classList.toggle("actif", i === info.num - 1));
      [...points.children].forEach((s, i) => s.classList.toggle("actif", i === info.pos));
    },
    eteindre(chiffres, points) {
      [...chiffres.children, ...points.children].forEach((s) => s.classList.remove("actif"));
    },
  };

  // Quitter l'appli ou verrouiller l'écran : on arrête (le métronome libre repart au retour).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") {
      if (!enMarche) return;
      const garde = cible === "libre" ? { mesure, tempo, cible } : null;
      M.arreter();
      reprendre = garde;
    } else if (reprendre) {
      const r = reprendre;
      reprendre = null;
      M.demarrer(r);
    }
  });
  // Les boutons « Tic-tac / Voix 1 à 8 » (sur la carte et pendant les exercices)
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".choix-son [data-son]");
    if (b) { contexte(); M.choisirSon(b.dataset.son); }
  });
  document.querySelectorAll(".choix-son button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.son === mode)));
  document.addEventListener("change", (e) => {
    if (e.target.matches(".choix-voix select")) { M.reveiller(); M.choisirVoixNom(e.target.value); M.essayer(); }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".choix-voix .essai")) { M.reveiller(); M.essayer(); }
  });
  majListes();

  // ---- La carte « Métronome » (écran Séance) ----
  const $ = (s) => document.querySelector(s);
  const carte = $("#carte-metronome");
  if (!carte) return M;
  const AIDE = {
    "2/4": "Deux temps, vif et net : souvent pour les battements tendus, les jetés et les petits sauts. La voix compte de 1 à 8, un chiffre par temps.",
    "3/4": "Trois temps, comme une valse : souvent pour les ronds de jambe, les ports de bras et les balancés. Comme en cours, la voix dit un chiffre par mesure (de 1 à 8) ; les deux autres temps font un tic léger.",
    "4/4": "Quatre temps, posé : souvent pour les pliés, les relevés et les adages. La voix compte de 1 à 8, un chiffre par temps.",
  };
  const allure = (t) => (t < 66 ? "Lent" : t < 96 ? "Modéré" : t < 126 ? "Allant" : "Vif");
  let mLibre = TEMPS[lire("mesure", "")] ? lire("mesure", "") : "4/4";
  let tLibre = borne(lire("tempo", 80));
  const chiffres = $("#metro-chiffres"), points = $("#metro-temps"), lecture = $("#metro-lecture");
  const libreEnMarche = () => enMarche && cible === "libre";

  function majCarte() {
    carte.querySelectorAll("[data-mesure]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mesure === mLibre)));
    $("#metro-aide-mesure").textContent = AIDE[mLibre];
    $("#metro-bpm").textContent = tLibre;
    $("#metro-allure").textContent = allure(tLibre);
    $("#metro-curseur").value = tLibre;
    lecture.dataset.etat = libreEnMarche() ? "pause" : "lecture";
    lecture.setAttribute("aria-label", libreEnMarche() ? "Arrêter le métronome" : "Lancer le métronome");
    if (points.children.length !== TEMPS[mLibre]) M.preparer(chiffres, points, TEMPS[mLibre]);
    const sansVoix = mode === "voix" && !voixPossible();
    $("#metro-etat").textContent = sansVoix
      ? "Ton téléphone n'a pas de voix française : tu entendras les tic-tac. Pour en ajouter une : Réglages de l'iPhone › Accessibilité › Contenu énoncé › Voix."
      : mode === "voix"
        ? "Plus de voix ? Réglages de l'iPhone › Accessibilité › Contenu énoncé › Voix › Français : télécharge-en, elles apparaîtront ici. L'iPhone ne dit pas si une voix est de femme ou d'homme : l'appli le devine d'après le prénom. Il continue si tu vas voir une fiche de pas. Il s'arrête si tu quittes l'appli ou verrouilles l'écran."
      : "Il continue si tu vas voir une fiche de pas. Il s'arrête si tu quittes l'appli ou verrouilles l'écran. Le mode silencieux de l'iPhone peut le couper.";
  }
  function changerTempo(t) {
    tLibre = borne(t);
    garder("tempo", tLibre);
    if (libreEnMarche()) M.regler({ tempo: tLibre });
    majCarte();
  }

  lecture.addEventListener("click", () => {
    if (libreEnMarche()) { M.arreter(); return; }
    M.reveiller();
    M.demarrer({ mesure: mLibre, tempo: tLibre, cible: "libre" });
  });
  $("#metro-mesure").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mesure]");
    if (!b) return;
    mLibre = b.dataset.mesure;
    garder("mesure", mLibre);
    if (libreEnMarche()) M.regler({ mesure: mLibre });
    M.preparer(chiffres, points, TEMPS[mLibre]);
    majCarte();
  });
  carte.querySelectorAll("[data-pas-tempo]").forEach((b) =>
    b.addEventListener("click", () => changerTempo(tLibre + Number(b.dataset.pasTempo))));
  $("#metro-curseur").addEventListener("input", (e) => changerTempo(e.target.value));
  M.ecouter((info) => { if (info.cible === "libre") M.allumer(chiffres, points, info); });
  document.addEventListener("metronome", (e) => {
    if (!e.detail.enMarche && e.detail.cible === "libre") M.eteindre(chiffres, points);
    majCarte();
  });
  document.addEventListener("metronome-son", majCarte);
  if (parole) parole.addEventListener?.("voiceschanged", majCarte);
  M.preparer(chiffres, points, TEMPS[mLibre]);
  majCarte();
  return M;
})();
