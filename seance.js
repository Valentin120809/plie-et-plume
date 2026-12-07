// Plié et Plume : le minuteur et la séance guidée à la barre
// Pour changer la séance : modifier SEANCE (durée en secondes, `pas` = id d'une fiche de pas.js, facultatif).
// Pour l'instant on passe d'un exercice à l'autre en touchant « Suivant » (l'enchaînement automatique viendra plus tard).
(() => {
  const SEANCE = {
    nom: "Première séance à la barre",
    exercices: [
      {
        nom: "Échauffement", position: "Sans barre", duree: 120,
        consignes: [
          "Marche sur place en déroulant bien les pieds.",
          "Fais rouler tes épaules vers l'arrière, puis penche doucement la tête à droite et à gauche.",
          "Fais de petits cercles avec chaque cheville.",
        ],
      },
      {
        nom: "Demi-pliés", position: "Face à la barre, deux mains posées", duree: 90, pas: "demi-plie",
        consignes: [
          "En 1re : 4 demi-pliés, en descendant sur 2 temps et en remontant sur 2 temps.",
          "Passe en 2e et fais-en 4 de plus.",
          "Les genoux s'ouvrent au-dessus des pointes de pieds, les talons restent au sol.",
        ],
      },
      {
        nom: "Relevés", position: "Face à la barre, deux mains posées", duree: 60, pas: "releve",
        consignes: [
          "En 1re : un demi-plié, puis monte sur demi-pointes en tendant les jambes.",
          "Redescends en retenant les talons. 8 fois.",
          "Les chevilles restent bien au-dessus des orteils.",
        ],
      },
      {
        nom: "Battements tendus", cote: "jambe droite", position: "Main gauche à la barre", duree: 90, pas: "battement-tendu",
        consignes: [
          "Pars de la 1re, le poids sur la jambe gauche.",
          "En croix : 4 devant, 4 à la seconde (sur le côté), 4 derrière, 4 à la seconde.",
          "Les deux genoux restent tendus, les hanches ne bougent pas.",
        ],
      },
      {
        nom: "Battements tendus", cote: "jambe gauche", position: "Main droite à la barre", duree: 90, pas: "battement-tendu",
        consignes: [
          "Tourne-toi : le même exercice avec la jambe gauche.",
          "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde.",
        ],
      },
      {
        nom: "Ronds de jambe à terre", cote: "jambe droite", position: "Main gauche à la barre", duree: 75, pas: "rond-de-jambe",
        consignes: [
          "En dehors : la pointe dessine un demi-cercle devant, côté, derrière, puis revient en 1re. 4 fois.",
          "En dedans, dans l'autre sens : derrière, côté, devant. 4 fois.",
          "Le bassin reste immobile, la pointe ne quitte pas le sol.",
        ],
      },
      {
        nom: "Ronds de jambe à terre", cote: "jambe gauche", position: "Main droite à la barre", duree: 75, pas: "rond-de-jambe",
        consignes: [
          "Tourne-toi : le même exercice avec la jambe gauche.",
          "4 en dehors, puis 4 en dedans.",
        ],
      },
      {
        nom: "Port de bras", position: "Sans barre, pieds en 1re", duree: 60, pas: "positions-bras",
        consignes: [
          "Préparatoire, 1re, couronne, 2e, puis retour en préparatoire, lentement.",
          "4 fois, en suivant tes mains du regard.",
          "Épaules basses, cou long.",
        ],
      },
      {
        nom: "Étirements doux", position: "Avec ou sans barre", duree: 120,
        consignes: [
          "Talon posé sur une marche ou une chaise basse, jambe tendue : penche-toi doucement en avant, dos long. 30 secondes par jambe.",
          "Debout, attrape ton pied derrière toi pour étirer le devant de la cuisse. 30 secondes par jambe.",
          "Respire calmement, sans jamais forcer ni rebondir.",
        ],
      },
    ],
  };
  const MINUTES = Math.round(SEANCE.exercices.reduce((s, e) => s + e.duree, 0) / 60);

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const aller = (id) => document.dispatchEvent(new CustomEvent("aller", { detail: id }));
  const enTexte = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const enMots = (s) => (s % 60 ? (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60}`) : `${s / 60} min`);
  // « 1re », « 2e » : petites lettres en exposant, comme dans les fiches
  const exposant = (s) => s.replace(/(\d)(re|e)\b/g, "$1<sup>$2</sup>");

  // ---- Les sons : de petites notes fabriquées par le téléphone (pas de fichier audio) ----
  let sonActif = (() => { try { return localStorage.getItem("son") !== "non"; } catch { return true; } })();
  let audio = null;
  // À appeler dans un geste (toucher un bouton) : l'iPhone n'autorise le son qu'après un geste.
  function reveillerSon() {
    if (!sonActif) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== "running") audio.resume();
    } catch { audio = null; }
  }
  function note(freq, debut, duree, volume) {
    if (!sonActif || !audio) return;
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
  const carillon = () => {
    [1319, 1568, 2093].forEach((f, i) => note(f, i * 0.16, 1.1, 0.16));
    try { navigator.vibrate?.([120, 80, 120]); } catch {}
  };

  // ---- Garder l'écran allumé pendant que le minuteur tourne (si le téléphone le permet) ----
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
  function creerMinuteur(zone, surFin, surEtat) {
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
      surEtat?.(fin !== null, fini, reste < duree);
      zone.classList.toggle("fini", fini);
    }
    function avancer() {
      if (!fin) return;
      reste = Math.max(0, (fin - Date.now()) / 1000);
      const s = Math.ceil(reste);
      if (s <= 3 && s >= 1 && s !== dernierTic) { dernierTic = s; tic(); }
      if (reste <= 0) {
        arreter();
        fini = true;
        carillon();
        surFin?.();
      }
      maj();
    }
    function arreter() {
      clearInterval(minuterie);
      minuterie = null;
      fin = null;
      if (!tous.some((m) => m.enCours())) garderEcran(false);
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
        garderEcran(true);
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
    };
    bouton.addEventListener("click", () => m.basculer());
    tous.push(m);
    maj();
    return m;
  }
  // En revenant dans l'application, on remet le temps à jour et l'écran allumé.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    tous.forEach((m) => m.avancer());
    if (tous.some((m) => m.enCours())) garderEcran(true);
  });

  // ---- La séance guidée ----
  const intro = $("#seance-intro"), enCours = $("#seance-en-cours"), finSeance = $("#seance-fin");
  let index = 0;
  const minEx = creerMinuteur($("#ex-minuteur"), () => {
    $("#ex-suivant").classList.add("invite");
    $("#ex-etat").textContent = index === SEANCE.exercices.length - 1
      ? "Dernier exercice terminé : touche « Terminer »."
      : "Exercice terminé : touche « Suivant » quand tu es prête.";
  }, (tourne, fini, entame) => {
    if (fini) return;
    const texte = tourne ? "C'est parti, à toi de danser !"
      : entame ? "En pause : relance quand tu es prête." : "Mets-toi en place, puis lance le minuteur.";
    if ($("#ex-etat").textContent !== texte) $("#ex-etat").textContent = texte;
  });

  $("#seance-titre").textContent = SEANCE.nom;
  $("#seance-duree").textContent = `≈ ${MINUTES} min`;
  $("#seance-liste").innerHTML = SEANCE.exercices.map((e) =>
    `<li><span>${e.nom}${e.cote ? `<small>${e.cote}</small>` : ""}</span><small>${enMots(e.duree)}</small></li>`).join("");
  $("#accueil-seance").textContent = `${SEANCE.nom} · ${MINUTES} min`;

  function montrer(zone) {
    for (const z of [intro, enCours, finSeance]) z.hidden = z !== zone;
  }
  function ouvrirExercice(i) {
    index = i;
    const e = SEANCE.exercices[i];
    const n = SEANCE.exercices.length;
    $("#ex-num").textContent = `Exercice ${i + 1} sur ${n}`;
    $("#ex-nom").textContent = e.nom;
    $("#ex-cote").textContent = e.cote || "";
    $("#ex-cote").hidden = !e.cote;
    $("#ex-position").textContent = e.position;
    $("#ex-consignes").innerHTML = e.consignes.map((c) => `<li>${exposant(c)}</li>`).join("");
    $("#ex-voir").hidden = !e.pas;
    $("#ex-precedent").disabled = i === 0;
    $("#ex-suivant").textContent = i === n - 1 ? "Terminer" : "Suivant ›";
    $("#ex-suivant").classList.remove("invite");
    $("#ex-etat").textContent = "Mets-toi en place, puis lance le minuteur.";
    $$("#ex-points span").forEach((p, k) => { p.className = k < i ? "fait" : k === i ? "actuel" : ""; });
    minEx.regler(e.duree);
  }
  $("#ex-points").innerHTML = SEANCE.exercices.map(() => "<span></span>").join("");

  $("#seance-commencer").addEventListener("click", () => {
    reveillerSon();
    montrer(enCours);
    ouvrirExercice(0);
    window.scrollTo(0, 0);
  });
  $("#ex-precedent").addEventListener("click", () => { if (index > 0) ouvrirExercice(index - 1); });
  $("#ex-suivant").addEventListener("click", () => {
    if (index < SEANCE.exercices.length - 1) { ouvrirExercice(index + 1); return; }
    minEx.pause();
    montrer(finSeance);
    window.scrollTo(0, 0);
  });
  $("#seance-arreter").addEventListener("click", () => { minEx.pause(); montrer(intro); });
  $("#seance-recommencer").addEventListener("click", () => montrer(intro));
  $("#ex-voir").addEventListener("click", () => {
    minEx.pause();
    document.dispatchEvent(new CustomEvent("voir-pas", { detail: { id: SEANCE.exercices[index].pas, depuis: "seance" } }));
  });

  // ---- Le minuteur libre ----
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
  $("#min-moins").addEventListener("click", () => { minLibre.ajouter(-15); $$("#min-choix button").forEach((x) => x.setAttribute("aria-pressed", "false")); });
  $("#min-plus").addEventListener("click", () => { minLibre.ajouter(15); $$("#min-choix button").forEach((x) => x.setAttribute("aria-pressed", "false")); });
  $("#min-zero").addEventListener("click", () => minLibre.regler(minLibre.duree));
  minLibre.regler(60);

  // ---- Le son ----
  const boutonSon = $("#son");
  function majSon() {
    boutonSon.setAttribute("aria-pressed", String(sonActif));
    boutonSon.querySelector("span").textContent = sonActif ? "Son activé" : "Son coupé";
  }
  boutonSon.addEventListener("click", () => {
    sonActif = !sonActif;
    try { localStorage.setItem("son", sonActif ? "oui" : "non"); } catch {}
    if (sonActif) { reveillerSon(); tic(); }
    majSon();
  });
  majSon();

  // Quand on quitte l'écran Séance, la séance se met en pause (le minuteur libre, lui, continue).
  document.addEventListener("ecran", (e) => { if (e.detail !== "seance") minEx.pause(); });
})();
