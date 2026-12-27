// Plié et Plume : le minuteur et la séance guidée à la barre
// Les séances (toutes prêtes ou créées) sont dans seances.js ; la séance choisie est chargée par charger() (seances-ui.js).
// Mode automatique (réglage `auto`, activé par défaut) : avant chaque exercice, un compte « Prépare-toi »
// (réglage `prepa`, 10 s par défaut) puis l'exercice démarre tout seul ; à la fin, on passe au suivant.
// Sans le mode automatique : on lance chaque minuteur et on passe à la suite en touchant « Suivant ».
// La barre de progression en haut montre toute la séance (un morceau par exercice, à la taille de sa durée).
// Réglages (Réglages › « Pendant les séances ») : bips, écran allumé, mise en veille après 5 min sans rien toucher, notification.
// « Musique pendant l'exercice » (réglage `rythme`) : le piano (piano.js, morceau `morceau`) joue au `tempo`
// de l'exercice, dans sa `mesure` ; piano coupé (réglage `piano`) : le tic-tac du métronome. La voix peut compter.
// `compter: false` (échauffement, étirements) : la musique seule, sans compte ni tic-tac.
(() => {
  // La séance en cours : une séance toute prête ou une des tiennes (seances.js), choisie dans l'écran Séance.
  const S = window.SEANCES;
  let SEANCE = S.developper(S.SEANCES_PRETES[0]);
  const VEILLE_APRES = 5 * 60 * 1000;  // 5 minutes sans rien toucher, minuteur arrêté
  const VEILLE_COMPTE = 30;            // secondes d'avertissement avant de laisser l'écran s'éteindre

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const enTexte = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const enMots = (s) => (s % 60 ? (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`) : `${s / 60} min`);
  // « 1re », « 2e » : petites lettres en exposant, comme dans les fiches
  const exposant = (s) => s.replace(/(\d)(re|e)\b/g, "$1<sup>$2</sup>");

  // ---- Les réglages (gardés sur le téléphone) ----
  const DEFAUTS = { son: true, ecran: true, veille: true, notif: false, avertiSon: true, auto: true, rythme: true, piano: true, annonces: true, cote: false, scene: true };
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
    $("#reglage-annonces-mot").classList.toggle("eteint", !reglage("annonces"));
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
        const texte = texteFin ? texteFin() : t("Ton minuteur est terminé.");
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
      // Le même nombre de temps à un autre tempo : tout le minuteur s'allonge ou raccourcit
      etirer(f) {
        const nouveau = reste * f;
        if (fin) fin += (nouveau - reste) * 1000;
        duree *= f;
        reste = nouveau;
        maj();
      },
      rendre(s) {
        if (s <= 0) return;
        const nouveau = Math.min(duree, reste + s);
        if (fin) fin += (nouveau - reste) * 1000;
        reste = nouveau;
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
  let N = SEANCE.exercices.length;
  let TOTAL = SEANCE.exercices.reduce((s, e) => s + e.duree, 0);
  let index = 0;
  let phase = "exercice"; // "prepa" (Prépare-toi, mode automatique) ou "exercice"
  // ---- Tes choix pendant une séance (tempo, morceau) : gardés pour les fois d'après ----
  const lirePerso = () => { try { return JSON.parse(localStorage.getItem("ex-perso") || "{}") || {}; } catch { return {}; } };
  const ecrirePerso = (p) => { try { localStorage.setItem("ex-perso", JSON.stringify(p)); } catch {} };
  const cleCote = (e) => `morceau-${e.coteBrut || "seul"}`;
  function appliquerPerso(e) {
    e.tempoBase ??= e.tempo;
    e.morceauBase ??= e.morceau;
    const p = lirePerso()[e.ex] || {};
    const m = p[cleCote(e)];
    e.tempo = e.tempoBase && p.tempo ? METRONOME.borne(p.tempo) : e.tempoBase;
    e.morceau = m && window.PIANO?.morceau(m)?.mesure === e.mesure ? m : e.morceauBase;
    if (e.guide) e.duree = S.dureeGuidee(e.ex, e.tempo, e.dureeVoulue);
  }
  function retenir(e, cle, valeur) {
    const p = lirePerso();
    p[e.ex] = { ...p[e.ex], [cle]: valeur };
    ecrirePerso(p);
    SEANCE.exercices.forEach(appliquerPerso);
    TOTAL = SEANCE.exercices.reduce((s, x) => s + x.duree, 0);
    construireBarre();
    majProgramme();
    majProgression();
  }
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
      ? t("{titre} ({auteur}) au piano, {mesure}, {tempo} temps par minute.", { titre: m.titre, auteur: m.auteur, mesure: e.mesure, tempo: tempoEx })
      : compte ? t("Le métronome bat la mesure ({mesure}, {tempo} temps par minute).", { mesure: e.mesure, tempo: tempoEx }) : "Le piano est coupé (Réglages) : rien ne joue pour cet exercice.";
    $("#ex-compte-details").hidden = !reglage("rythme");
    $("#ex-titre").textContent = m ? (piano ? `🎹 ${m.titre} · ${m.auteur}` : `🎹 Piano coupé`) : "";
    $("#ex-autre").hidden = !piano || !P || P.pour(e.mesure).length < 2;
    $("#ex-bpm").textContent = tempoEx;
    // Échauffement et étirements : la musique seule, sans compte
    exChiffres.hidden = exPoints.hidden = !compte || !reglage("rythme");
    $("#ex-son").hidden = !compte;
    $("#ex-resume").textContent = !reglage("rythme") ? "coupée" : m && reglage("piano") ? `${m.titre} · ${tempoEx}/min` : `${tempoEx}/min`;
    $('#ex-son [data-voix="sans"] small').textContent = piano ? t("piano seul") : t("tic-tac seul");
    $("#ex-aide-musique").textContent = !compte
      ? "Ici, pas de compte : juste la musique, pour bouger ou respirer tranquillement."
      : "Elle compte de 1 à 8 sur la musique, et dit aussi les mouvements de l'exercice.";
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
      let depart = reprise?.index === index ? reprise.k : 0;
      if (e.guide) {
        // La voix reprend au début de la phrase correspondant au minuteur, qui recule d'autant
        const battements = (Math.max(0, minEx.duree - minEx.reste) * tempoEx) / 60;
        depart = Math.floor(battements / phrase(e.mesure)) * phrase(e.mesure);
        minEx.rendre(((battements - depart) * 60) / tempoEx);
      }
      METRONOME.demarrer({ mesure: e.mesure, tempo: tempoEx, cible: "ex", morceau: piano, compter: e.compter !== false, depart,
        annonces: e.annonces, guide: e.guide, annoncer: reglage("annonces") });
      reprise = null;
    } else if (!doit && leMien) {
      // Pause au milieu de l'exercice : on retient où on en était (début de la phrase en cours)
      const ph = phrase(e.mesure);
      reprise = phase === "exercice" ? { index, k: Math.floor(METRONOME.position / ph) * ph } : null;
      METRONOME.arreter();
    }
  }
  METRONOME.ecouter((info) => {
    if (info.cible !== "ex") return;
    METRONOME.allumer(exChiffres, exPoints, info);
    if (info.compte) montrerDirection(info.annonce, info.prochaine);
    sceneTemps(info);
  });

  // ---- La danseuse : elle montre le mouvement en cours, au moment où la voix le dit ----
  // Elle utilise la petite danseuse de la fiche des pas (bonhomme.js), déplacée ici pendant l'exercice.
  // Enchaînement guidé : à chaque mot dit par la voix (enchainements.js), elle joue ce mouvement, du mot au mot suivant.
  // Autres exercices : elle répète le pas de l'exercice (`pas`) au rythme de la musique, ou à sa vitesse naturelle sans musique.
  const scene = $("#ex-scene");
  const B = window.BONHOMME;
  let sceneMode = "arret";  // "arret" (position tenue), "metro" (suit les temps de la musique) ou "libre" (vitesse naturelle)
  let sceneLance = false;   // la répétition est lancée (exercices non guidés)
  let deProfil = false;
  const boutonVue = $("#ex-vue");
  boutonVue.addEventListener("click", () => {
    deProfil = !deProfil;
    boutonVue.setAttribute("aria-pressed", String(deProfil));
    B.vue(deProfil);
  });
  // Exercice en plusieurs parties (étirements au sol) : la danseuse change de position au fil du temps
  function sceneSuite(reste) {
    const e = SEANCE.exercices[index];
    if (!e.suite || scene.hidden || phase !== "exercice") return;
    const part = 1 - reste / e.duree;
    let cumul = 0, id = e.suite[e.suite.length - 1][0];
    for (const [a, p] of e.suite) { cumul += p; if (part < cumul) { id = a; break; } }
    if (e.scene === id) return;
    e.scene = id;
    if (sceneMode === "arret") B.afficher(id, 0); else sceneLance = false;
    if (sceneMode === "libre") sceneLibre(e);
  }
  function sceneOuvrir(e) {
    const ids = new Set();
    if (e.guide && e.mouv) e.mouv.flat().forEach((m) => m && ids.add(m.anim));
    if (e.suite) { e.scene = e.suite[0][0]; e.suite.forEach(([a]) => ids.add(a)); }
    if (e.scene) ids.add(e.scene);
    deProfil = false;
    boutonVue.setAttribute("aria-pressed", "false");
    boutonVue.hidden = true;
    sceneMode = "arret";
    sceneLance = false;
    if (!B?.jouer || !reglage("scene") || !ids.size) { scene.hidden = true; $("#seance-en-cours").classList.remove("avec-scene"); B?.placer(null); return; }
    scene.hidden = false;
    boutonVue.hidden = false;
    $("#seance-en-cours").classList.add("avec-scene");
    // Le cadre est le plus grand de tous les mouvements de l'exercice : la danseuse ne change pas de taille d'un mot à l'autre
    const liste = [...ids].map((id) => B.ANIMS[id] || {});
    B.placer(scene, { haut: Math.max(...liste.map((a) => a.haut || 0)), larg: Math.max(...liste.map((a) => a.larg || 0)) });
    const premier = e.guide && e.mouv ? e.mouv.flat().find(Boolean) : null;
    if (premier) B.afficher(premier.anim, premier.de, premier.pieds);
    else if (e.scene) B.afficher(e.scene, 0);
  }
  function sceneFermer() {
    sceneMode = "arret";
    sceneLance = false;
    scene.hidden = true;
    boutonVue.hidden = true;
    $("#seance-en-cours").classList.remove("avec-scene");
    B?.placer(null);
  }
  // Répète le pas de l'exercice : un temps de l'animation = un temps de la musique (sans jamais aller plus de 2 fois plus vite ou lentement que l'animation)
  function sceneLibre(e) {
    const a = e.scene && B.ANIMS[e.scene];
    if (!a) return;
    const naturel = a.temps * a.tempo;
    const cycle = e.tempo && tempoEx ? Math.min(naturel * 2.2, Math.max(naturel * 0.5, (a.temps * 60) / tempoEx)) : naturel;
    B.jouer({ anim: e.scene, de: 0, a: a.temps, duree: cycle, boucle: true });
    sceneLance = true;
  }
  // Appelée à chaque changement du minuteur : la danseuse bouge quand l'exercice tourne, et se fige sinon
  function majScene(tourne) {
    if (scene.hidden || !B?.jouer) return;
    const metro = METRONOME.enMarche && METRONOME.cible === "ex";
    const voulu = !(tourne && phase === "exercice" && seanceActive) ? "arret" : metro ? "metro" : "libre";
    if (voulu === sceneMode) return;
    sceneMode = voulu;
    sceneLance = false;
    if (voulu === "arret") B.geler();
    else if (voulu === "libre") sceneLibre(SEANCE.exercices[index]);
  }
  // À chaque temps compté de la musique
  function sceneTemps(info) {
    if (sceneMode !== "metro" || !info.compte || scene.hidden) return;
    const e = SEANCE.exercices[index];
    if (e.guide && e.mouv) {
      const m = e.mouv[info.p % e.mouv.length]?.[info.num - 1];
      if (!m) return;
      // Le mouvement dure jusqu'au prochain mot : il se termine juste quand la voix dit le suivant
      let n = 1;
      while (n < 64 && !e.mouv[Math.floor((info.c + n) / 8) % e.mouv.length][(info.c + n) % 8]) n++;
      B.jouer({ ...m, duree: (n * (info.b === 3 ? 3 : 1) * 60) / tempoEx });
    } else if (!sceneLance) sceneLibre(e);
  }
  // « Maintenant : devant » (et, sur 7 et 8, ce qui vient ensuite) : la direction de la phrase en cours
  function montrerDirection(maintenant, ensuite) {
    const zone = $("#ex-direction");
    zone.hidden = !maintenant;
    if (!maintenant) return;
    const texte = `<span>${t("Maintenant")}</span><strong>${maintenant}</strong>${ensuite && ensuite !== maintenant ? `<small>${t("ensuite : {x}", { x: ensuite })}</small>` : ""}`;
    if (zone.innerHTML !== texte) zone.innerHTML = texte;
  }
  document.addEventListener("metronome", (e) => {
    if (!e.detail.enMarche && e.detail.cible === "ex") METRONOME.eteindre(exChiffres, exPoints);
    majEcran();
  });
  document.addEventListener("piano-pret", () => majLigneCompte());
  function changerTempoEx(d) {
    const e = SEANCE.exercices[index], ancien = tempoEx;
    tempoEx = METRONOME.borne(tempoEx + d);
    if (METRONOME.enMarche && METRONOME.cible === "ex") METRONOME.regler({ tempo: tempoEx });
    retenir(e, "tempo", tempoEx);
    // Un enchaînement dure un nombre de temps fixe : le temps restant suit le tempo
    if (e.guide && phase === "exercice") minEx.etirer(ancien / tempoEx);
    if (sceneMode === "libre") sceneLibre(e); else sceneLance = false;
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
    retenir(e, cleCote(e), morceauEx);
    METRONOME.reveiller();
    if (METRONOME.enMarche && METRONOME.cible === "ex") METRONOME.regler({ morceau: morceauEx });
    majLigneCompte();
  });

  const panneau = $("#ex-compte");
  try { panneau.open = localStorage.getItem("panneau-musique") === "oui"; } catch {}
  panneau.addEventListener("toggle", () => { try { localStorage.setItem("panneau-musique", panneau.open ? "oui" : "non"); } catch {} });

  // ---- La barre de progression : un morceau par exercice, à la taille de sa durée ----
  let morceaux = [];
  function construireBarre() {
    $("#ex-barre").innerHTML = SEANCE.exercices.map((e) => `<span style="flex-grow:${e.duree}"><i></i></span>`).join("");
    morceaux = [...$$("#ex-barre span")];
  }
  construireBarre();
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
    $("#ex-pourcent").textContent = t("{pct} % de la séance", { pct });
    $("#ex-restant").textContent = r < 60 ? t("encore {n} s", { n: r }) : t("encore ≈ {n} min", { n: Math.ceil(r / 60) });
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
      majScene(tourne);
      sceneSuite(reste);
      if (fini) return;
      let texte;
      if (phase === "prepa") {
        texte = tourne ? "Place-toi : l'exercice démarre tout seul à la fin du compte."
          : "En pause : relance le compte quand tu es prête.";
      } else {
        // Avec la danseuse, inutile de le redire : l'écran garde sa place pour elle et les consignes
        texte = tourne ? (scene.hidden ? "C'est parti, à toi de danser !" : "")
          : entame ? "En pause : relance quand tu es prête." : "Mets-toi en place, puis lance le minuteur.";
      }
      if ($("#ex-etat").textContent !== texte) $("#ex-etat").textContent = texte;
    },
    texteFin: () => {
      if (phase === "prepa") return null; // le départ ne fait qu'un petit son
      const e = SEANCE.exercices[index];
      if (!reglage("auto")) return t("{nom} : terminé ! Reviens dans l'appli pour la suite.", { nom: nomComplet(e) });
      if (index === N - 1) return t("Séance terminée, bravo !");
      return t("{nom} : terminé ! Place-toi pour : {suivant}.", { nom: nomComplet(e), suivant: nomComplet(SEANCE.exercices[index + 1]) });
    },
  });

  // Afficher le programme de la séance choisie
  const NIVEAUX = { 1: ["debutant", t("Débutant")], 2: ["intermediaire", t("Intermédiaire")], 3: ["avance", t("Avancé")] };
  function majProgramme() {
    const minutes = Math.round(TOTAL / 60);
    const [classe, nomNiveau] = NIVEAUX[SEANCE.niveau] || NIVEAUX[1];
    $("#seance-titre").textContent = SEANCE.nom;
    $("#seance-description").textContent = SEANCE.description || "";
    $("#seance-description").hidden = !SEANCE.description;
    $("#seance-niveau").className = `niveau ${classe}`;
    $("#seance-niveau").textContent = nomNiveau;
    $("#seance-perso").hidden = !SEANCE.perso;
    $("#seance-duree").textContent = `≈ ${minutes} min`;
    $("#seance-liste").innerHTML = SEANCE.exercices.map((e) =>
      `<li><span>${e.nom}${e.cote ? `<small>${e.cote}</small>` : ""}</span><small>${enMots(e.duree)}</small></li>`).join("");
    $("#accueil-seance").textContent = `${SEANCE.nom} · ${minutes} min`;
    $("#intro-barre").hidden = !SEANCE.exercices.some((e) => S.CATALOGUE[e.ex].barre); // le conseil sur la barre, seulement s'il en faut une
  }
  majProgramme();
  // Changer de séance (appelé par l'écran de choix, seances-ui.js) ; refusé pendant une séance en cours
  function charger(def) {
    const nouvelle = S.developper(def);
    if (!nouvelle.exercices.length) return false;
    if (seanceActive) { minEx.pause(); }
    SEANCE = nouvelle;
    N = SEANCE.exercices.length;
    TOTAL = SEANCE.exercices.reduce((s, e) => s + e.duree, 0);
    index = 0;
    SEANCE.exercices.forEach(appliquerPerso);
    TOTAL = SEANCE.exercices.reduce((s, e) => s + e.duree, 0);
    construireBarre();
    majProgramme();
    montrer(intro);
    return true;
  }
  window.SEANCE_API = { charger, get actuelle() { return SEANCE; }, avance, montrerProgramme: () => montrer(intro) };

  // Une seule chose à la fois : le programme (avec le minuteur libre), l'avertissement, l'exercice ou le bravo.
  function montrer(zone) {
    for (const z of [intro, avant, enCours, finSeance]) z.hidden = z !== zone;
    $("#carte-minuteur").hidden = zone !== intro;
    $("#carte-metronome").hidden = zone !== intro;
    $("#seance").classList.toggle("en-seance", zone === enCours);
    document.dispatchEvent(new CustomEvent("seance-zone", { detail: zone === intro ? "intro" : zone.id }));
    if (zone !== intro && METRONOME.cible === "libre") METRONOME.arreter();
    seanceActive = zone === enCours;
    $("#confirmer-quitter").hidden = true;
    $("#seance-quitter").hidden = false;
    if (zone !== enCours) sceneFermer();
    if (!seanceActive) { clearInterval(compteVeille); compteVeille = null; $("#alerte-veille").hidden = true; }
    veillePermise = false;
    derniereAction = Date.now();
    majEcran();
    majCompte(false);
    window.scrollTo(0, 0);
  }
  // Affiche un exercice. En mode automatique, il commence par le compte « Prépare-toi », lancé tout de suite.
  // La part de la séance déjà faite (0 à 1), d'après la durée des exercices
  function avance() {
    const faits = SEANCE.exercices.slice(0, index).reduce((s, x) => s + x.duree, 0);
    return Math.min(1, (faits + (phase === "prepa" ? 0 : Math.max(0, SEANCE.exercices[index].duree - minEx.reste))) / TOTAL);
  }
  function ouvrirExercice(i) {
    index = i;
    window.scrollTo(0, 0); // après « Suivant » (en bas de la page), on revoit la danseuse et le minuteur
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
    sceneOuvrir(e);
    majLigneCompte();
    montrerDirection(e.guide ? METRONOME.mot(e.guide[0][0]) : METRONOME.mot(e.annonces?.find(Boolean) || ""), "");
    annoncerExercice(i);
    if (reglage("auto")) {
      montrerPhase("prepa");
      minEx.regler(prepa());
      minEx.lancer();
    } else {
      montrerPhase("exercice");
      minEx.regler(e.duree);
    }
    document.dispatchEvent(new CustomEvent("seance-avance")); // gardé par flammes.js, au cas où l'iPhone ferme l'appli
  }
  // La voix annonce l'exercice qui commence (réglage « Annonces à voix haute »)
  function annoncerExercice(i) {
    if (!reglage("annonces") || !seanceActive || document.visibilityState !== "visible") return;
    const e = SEANCE.exercices[i];
    const debut = METRONOME.mot(e.annonces?.find(Boolean) || "");
    const intro = t(i === 0 ? "Premier exercice" : i === N - 1 ? "Dernier exercice" : "Exercice suivant");
    METRONOME.preparerMots(e.guide ? e.guide.flat() : e.annonces); // les mots de l'exercice, prêts avant le départ
    METRONOME.dire(`${intro} : ${e.nom}${e.cote ? `, ${e.cote}` : ""}.${debut ? ` ${t("Pour commencer : {debut}.", { debut })}` : ""}`,
      [intro, e.nom, ...(e.cote ? e.cote.split(" · ") : []), ...(debut ? [t("Pour commencer : {debut}."), debut] : [])]);
  }
  function montrerPhase(p) {
    phase = p;
    const prep = p === "prepa";
    $("#ex-minuteur").classList.toggle("prepa", prep);
    $("#ex-pret").hidden = !prep;
    $("#ex-num").textContent = `${prep ? (t("Prépare-toi ·") + " ") : ""}${t("Exercice {i} sur {n}", { i: index + 1, n: N })}`;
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
    $("#quitter-suite").textContent = avance() >= 0.5 ? t("Tu en as fait au moins la moitié : elle compte, et ta flamme s'allume.") : t("Tu reviendras au programme et tu recommenceras au début la prochaine fois.");
    $("#confirmer-quitter").hidden = false;
    $("#confirmer-quitter").scrollIntoView({ block: "center", behavior: "smooth" });
  });
  $("#quitter-oui").addEventListener("click", () => montrer(avance() >= 0.5 ? finSeance : intro)); // à moitié faite, elle compte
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
    if (cle === "annonces") { if (oui) METRONOME.reveiller(); METRONOME.reglerAnnonces(oui); }
    if (cle === "scene" && seanceActive) { sceneOuvrir(SEANCE.exercices[index]); majScene(minEx.enCours()); }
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
    if (seanceActive && reglage("scene") && !scene.contains($("#animation"))) sceneOuvrir(SEANCE.exercices[index]);
    majEcran();
    majCompte(minEx.enCours());
  });
  // Retour dans l'appli : le compte reprend si l'exercice tourne toujours.
  document.addEventListener("visibilitychange", () => majCompte(minEx.enCours()));

  // ---- Réglages › La musique : la liste des morceaux ----
  if (P) {
    $("#liste-morceaux").innerHTML = ["2/4", "3/4", "4/4"].map((me) => P.pour(me).map((m) =>
      `<li><strong>${m.titre}</strong> · ${m.auteur} (${m.oeuvre}) · ${t("{mesure}, pour : {pour}", { mesure: m.mesure, pour: m.pour })}</li>`).join("")).join("");
  }
})();
