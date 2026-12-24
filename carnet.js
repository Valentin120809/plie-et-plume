// Plié et Plume (versions 27 et 30) : le calendrier des séances, le quiz en images « Quel est ce pas ? » et la trousse de danse.
(() => {
  const $ = (s) => document.querySelector(s);
  const aller = (e) => document.dispatchEvent(new CustomEvent("aller", { detail: e }));
  const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };
  const texte = (balise, contenu, classe) => { const e = document.createElement(balise); e.textContent = contenu; if (classe) e.className = classe; return e; };

  // ================= Le calendrier =================
  // Le journal : une ligne par séance terminée { d: "2026-12-24", id, nom, min }
  const lireJournal = () => { const v = lire("journal", []); return Array.isArray(v) ? v.filter((x) => x && x.d) : []; };
  const cle = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const date = (k) => { const [a, m, j] = k.split("-").map(Number); return new Date(a, m - 1, j); };
  const veille = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  const jours = (n) => (n === 1 ? t("1 jour") : t("{n} jours", { n }));
  // Série en cours : les jours d'affilée jusqu'à aujourd'hui (ou jusqu'à hier, la journée n'est pas finie) ; et le record
  function series() {
    const faits = new Set(lireJournal().map((x) => x.d));
    let d = new Date(), serie = 0, record = 0;
    if (!faits.has(cle(d))) d = veille(d);
    while (faits.has(cle(d))) { serie++; d = veille(d); }
    for (const k of faits) {
      if (faits.has(cle(veille(date(k))))) continue; // pas le début d'une série
      let n = 0, x = date(k);
      while (faits.has(cle(x))) { n++; x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1); }
      record = Math.max(record, n);
    }
    return { serie, record };
  }

  let debut = 0;
  document.addEventListener("seance-zone", (e) => {
    if (e.detail === "seance-en-cours") debut = Date.now();
    if (e.detail !== "seance-fin" || !debut) return;
    const s = window.SEANCE_API.actuelle;
    const prevu = s.exercices.reduce((n, x) => n + x.duree, 0);
    const min = Math.max(1, Math.round(Math.min(prevu, (Date.now() - debut) / 1000) / 60));
    debut = 0;
    ecrire("journal", [...lireJournal(), { d: cle(new Date()), id: s.id, nom: s.nom, min }]);
    $("#fin-serie").textContent = t("🔥 Série : {jours}. C'est noté dans ton calendrier.", { jours: jours(series().serie) });
    dessinerCalendrier();
  });

  let mois = new Date(), choisi = null;
  function dessinerCalendrier() {
    const journal = lireJournal(), { serie, record } = series();
    const langue = I18N.voix;
    $("#cal-serie").textContent = jours(serie);
    $("#cal-record").textContent = jours(record);
    $("#cal-total").textContent = String(journal.length);
    $("#cal-mois").textContent = mois.toLocaleDateString(langue, { month: "long", year: "numeric" });
    const a = mois.getFullYear(), m = mois.getMonth();
    const prefixe = cle(new Date(a, m, 1)).slice(0, 7);
    const duMois = journal.filter((x) => x.d.startsWith(prefixe));
    $("#cal-resume").textContent = journal.length ? t("Ce mois-ci : séances {n}, minutes {min}", { n: duMois.length, min: duMois.reduce((s, x) => s + (x.min || 0), 0) })
      : t("Une séance est notée quand tu arrives jusqu'au bout.");
    const grille = $("#cal-grille");
    grille.textContent = "";
    for (let j = 0; j < 7; j++) grille.append(texte("span", new Date(2026, 0, 5 + j).toLocaleDateString(langue, { weekday: "narrow" }), "cal-nom")); // le 5 janvier 2026 est un lundi
    for (let v = (new Date(a, m, 1).getDay() + 6) % 7; v > 0; v--) grille.append(texte("span", ""));
    for (let j = 1, n = new Date(a, m + 1, 0).getDate(); j <= n; j++) {
      const k = cle(new Date(a, m, j));
      const b = texte("button", String(j), "cal-jour");
      b.type = "button";
      b.dataset.jour = k;
      const fait = duMois.some((x) => x.d === k);
      if (fait) b.classList.add("fait");
      if (k === cle(new Date())) b.classList.add("aujourdhui");
      b.setAttribute("aria-pressed", String(k === choisi));
      b.setAttribute("aria-label", `${date(k).toLocaleDateString(langue, { day: "numeric", month: "long" })}${fait ? `, ${t("séance faite")}` : ""}`);
      grille.append(b);
    }
    const detail = $("#cal-detail");
    detail.textContent = "";
    if (!choisi || !choisi.startsWith(prefixe)) return;
    detail.append(texte("strong", date(choisi).toLocaleDateString(langue, { weekday: "long", day: "numeric", month: "long" })));
    const liste = duMois.filter((x) => x.d === choisi);
    if (!liste.length) detail.append(texte("p", t("Pas de séance ce jour-là.")));
    for (const x of liste) {
      const nom = window.SEANCES.SEANCES_PRETES.find((s) => s.id === x.id)?.nom || x.nom;
      detail.append(texte("p", `🩰 ${nom} · ${x.min} min`));
    }
  }
  $("#cal-grille").addEventListener("click", (e) => {
    const b = e.target.closest("[data-jour]");
    if (!b) return;
    choisi = b.dataset.jour;
    dessinerCalendrier();
  });
  const changerMois = (n) => { mois = new Date(mois.getFullYear(), mois.getMonth() + n, 1); dessinerCalendrier(); };
  $("#cal-avant").addEventListener("click", () => changerMois(-1));
  $("#cal-apres").addEventListener("click", () => changerMois(1));

  // ================= Quel est ce pas ? =================
  const { PAS, ouvrir } = window.PLIE_PAS;
  const B = window.BONHOMME;
  const NB = 10;
  let niveau = Number(lire("devine-niveau", 1)) || 1, manche = null, ralenti = false, profil = false;
  const meilleur = () => Number(lire(`devine-meilleur-${niveau}`, 0)) || 0;
  const mele = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  const zone = $("#dv-scene");

  function montrer(partie) {
    for (const id of ["dv-intro", "dv-jeu", "dv-fin"]) $(`#${id}`).hidden = id !== partie;
    if (partie !== "dv-jeu") rendreDanseuse();
  }
  function rendreDanseuse() {
    if (zone.contains($("#animation"))) B.placer(null);
    B.devinette(false);
  }
  function accueilQuiz() {
    manche = null;
    document.querySelectorAll("#dv-niveaux button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.niveau) === niveau)));
    $("#dv-meilleur").textContent = meilleur() ? t("Ton meilleur score : {n} / {nb}", { n: meilleur(), nb: NB }) : "";
    montrer("dv-intro");
  }
  function lancer() {
    const niveaux = [["debutant"], ["debutant", "intermediaire"], ["debutant", "intermediaire", "avance"]][niveau - 1];
    // Les positions ne sont pas des pas : elles ne sont pas dans le quiz
    const choix = PAS.filter((p) => p.anime && !p.id.startsWith("positions") && niveaux.includes(p.niveau) && B.ANIMS[p.id]);
    manche = {
      i: 0, score: 0, rates: [],
      questions: mele(choix).slice(0, NB).map((bon) => {
        const autres = mele(choix.filter((p) => p !== bon));
        if (niveau === 3) autres.sort((a, b) => (b.famille === bon.famille) - (a.famille === bon.famille));
        return { bon, options: mele([bon, ...autres.slice(0, niveau === 1 ? 2 : 3)]), reponse: null };
      }),
    };
    montrer("dv-jeu");
    question();
  }
  // La danseuse fait le pas en boucle, sans son nom ni ses explications
  function danser() {
    const id = manche.questions[manche.i].bon.id, a = B.ANIMS[id];
    B.devinette(true);
    B.placer(zone, { haut: a.haut || 0, larg: a.larg || 0 });
    B.jouer({ anim: id, de: 0, a: a.temps, duree: a.temps * a.tempo * (ralenti ? 2.5 : 1), boucle: true, pieds: null });
    B.vue(profil);
    $("#bonhomme").setAttribute("aria-label", t("La petite danseuse fait un pas : lequel ?"));
    $("#dv-ralenti").setAttribute("aria-pressed", String(ralenti));
    $("#dv-profil").setAttribute("aria-pressed", String(profil));
  }
  function question() {
    const q = manche.questions[manche.i];
    profil = B.ANIMS[q.bon.id].vue === "profil";
    $("#dv-progres").textContent = t("Question {i} sur {nb}", { i: manche.i + 1, nb: manche.questions.length });
    $("#dv-barre").style.width = `${(manche.i / manche.questions.length) * 100}%`;
    dessinerReponses();
    danser();
  }
  function dessinerReponses() {
    const q = manche.questions[manche.i], options = $("#dv-options");
    options.textContent = "";
    q.options.forEach((p, k) => {
      const b = texte("button", p.nom, "reponse");
      b.type = "button";
      b.dataset.k = k;
      b.setAttribute("translate", "no");
      if (q.reponse !== null) {
        b.disabled = true;
        if (p === q.bon) b.classList.add("juste");
        else if (k === q.reponse) b.classList.add("faux");
      }
      options.append(b);
    });
    const fini = q.reponse !== null;
    for (const id of ["dv-retour", "dv-suite", "dv-fiche"]) $(`#${id}`).hidden = !fini;
    if (!fini) return;
    $("#dv-retour").textContent = `${q.options[q.reponse] === q.bon ? t("Bravo !") : t("Pas tout à fait.")} ${q.bon.nom} : ${q.bon.sens}`;
    $("#dv-suite").textContent = manche.i === manche.questions.length - 1 ? t("Voir mon score") : t("Question suivante");
  }
  function repondre(k) {
    const q = manche.questions[manche.i];
    if (q.reponse !== null) return;
    q.reponse = k;
    if (q.options[k] === q.bon) manche.score++; else manche.rates.push(q.bon);
    dessinerReponses();
  }
  function suite() {
    if (manche.i < manche.questions.length - 1) { manche.i++; question(); return; }
    const nb = manche.questions.length, { score, rates } = manche;
    ecrire(`devine-meilleur-${niveau}`, Math.max(meilleur(), score));
    manche = null;
    montrer("dv-fin");
    $("#dv-score").textContent = `${score} / ${nb}`;
    $("#dv-mot-doux").textContent = score === nb ? t("Parfait, jolie danseuse !") : score >= 7 ? t("Très joli travail !") : t("Continue, ça vient !");
    const revoir = $("#dv-rates");
    revoir.textContent = "";
    if (rates.length) revoir.append(texte("h2", t("À revoir")));
    for (const p of rates) {
      const b = texte("button", p.nom, "petit-bouton blanc");
      b.type = "button";
      b.setAttribute("translate", "no");
      b.addEventListener("click", () => ouvrir(p.id, "devine"));
      revoir.append(b);
    }
  }
  $("#dv-niveaux").addEventListener("click", (e) => {
    const b = e.target.closest("[data-niveau]");
    if (!b) return;
    niveau = Number(b.dataset.niveau);
    ecrire("devine-niveau", niveau);
    accueilQuiz();
  });
  $("#dv-lancer").addEventListener("click", lancer);
  $("#dv-relancer").addEventListener("click", lancer);
  $("#dv-autre").addEventListener("click", accueilQuiz);
  $("#dv-options").addEventListener("click", (e) => { const b = e.target.closest(".reponse"); if (b) repondre(Number(b.dataset.k)); });
  $("#dv-suite").addEventListener("click", suite);
  $("#dv-fiche").addEventListener("click", () => ouvrir(manche.questions[manche.i].bon.id, "devine"));
  $("#dv-ralenti").addEventListener("click", () => { ralenti = !ralenti; danser(); });
  $("#dv-profil").addEventListener("click", () => { profil = !profil; B.vue(profil); $("#dv-profil").setAttribute("aria-pressed", String(profil)); });
  document.querySelectorAll("[data-devine]").forEach((b) => b.addEventListener("click", () => {
    $("#devine").dataset.origine = b.dataset.devine;
    if (!manche) accueilQuiz();
    aller("devine");
  }));
  $("#devine-retour").addEventListener("click", () => aller($("#devine").dataset.origine || "seance"));

  // ================= La trousse de danse =================
  // Tout se modifie (version 30) : les titres, les lignes, les rubriques, leur ordre.
  // "trousse" : les rubriques, gardées seulement quand on a changé quelque chose (sinon celles d'origine).
  // "trousse-coches" : les affaires cochées. Les textes d'origine restent en français (traduits à l'affichage).
  const SAC = ["Justaucorps", "Collants (et une paire de rechange)", "Demi-pointes", "Pointes et embouts (si ton professeur t'y autorise)",
    "Cache-cœur ou haut chaud, guêtres", "Élastiques, épingles et filet à chignon", "Brosse à cheveux", "Gourde en inox remplie d'eau",
    "Petit encas (fruit, fruits secs)", "Pansements pour les ampoules", "Petite serviette", "Protections périodiques, au cas où"];
  const rubrique = (id, type, titre, textes, note = "") => ({ id, type, titre, note, lignes: textes.map((x, i) => ({ id: `${id}${i}`, texte: x })) });
  // type : "sac" (à cocher), "etapes" (numérotées), "points" (liste), "texte" (paragraphes)
  const origine = () => [
    rubrique("s", "sac", "Dans mon sac", SAC),
    rubrique("c", "etapes", "Faire son chignon", [
      "Brosse tes cheveux et humidifie-les un peu : ils se disciplinent mieux.",
      "Fais une queue de cheval bien centrée, à la hauteur demandée par ton école.",
      "Torsade la queue, puis enroule-la à plat autour de l'élastique.",
      "Rentre les pointes dessous et fixe avec des épingles : attrape un peu le chignon, puis glisse l'épingle contre la tête.",
      "Pose le filet et ajoute quelques épingles tout autour.",
      "Plaque les petits cheveux avec des barrettes, puis secoue la tête : rien ne doit bouger.",
    ], "Ne serre pas trop : un chignon qui tire donne mal à la tête et abîme les cheveux. Cheveux courts : des barrettes et un bandeau suffisent."),
    rubrique("d", "points", "Les demi-pointes", [
      "La bonne taille : le chausson épouse le pied, les orteils restent à plat, sans vide au talon.",
      "Coudre l'élastique : rabats le talon vers l'intérieur, et couds de chaque côté juste devant le pli.",
      "Essaie l'élastique avant de finir de coudre : il tient le pied sans serrer.",
      "Après le cours, laisse-les sécher à l'air, hors du sac.",
    ]),
    rubrique("p", "texte", "Et les pointes ?", [
      "Seulement quand ton professeur dit que tes pieds et tes chevilles sont prêts. On les essaie dans un magasin spécialisé, jamais seule et jamais achetées au hasard sur internet.",
    ]),
  ];
  const neuf = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  // Reprise de l'ancien sac (versions 27 à 29) : les affaires ajoutées et les cases cochées
  (function reprendre() {
    const ancien = lire("sac", null);
    if (!ancien || lire("trousse-coches", null)) return;
    const rubriques = origine(), ids = {};
    SAC.forEach((x, i) => { ids[x] = `s${i}`; });
    for (const x of ancien.ajouts || []) { const id = neuf(); ids[`+${x}`] = id; rubriques[0].lignes.push({ id, texte: x }); }
    if ((ancien.ajouts || []).length) ecrire("trousse", rubriques);
    ecrire("trousse-coches", (ancien.coches || []).map((k) => ids[k]).filter(Boolean));
  })();

  const lireTrousse = () => { const v = lire("trousse", null); return Array.isArray(v) ? v : origine(); };
  const lireCoches = () => { const v = lire("trousse-coches", []); return Array.isArray(v) ? v : []; };
  let modifie = false, avantSuppression = null;
  const contenu = $("#trousse-contenu");

  // Changer quelque chose : on relit, on applique, on garde
  function changer(f, supprime = false) {
    const rubriques = lireTrousse();
    if (supprime) avantSuppression = JSON.stringify(rubriques);
    f(rubriques);
    ecrire("trousse", rubriques);
  }
  const bouton = (libelle, classe, action, nom) => {
    const b = texte("button", libelle, classe);
    b.type = "button";
    if (nom) b.setAttribute("aria-label", nom);
    b.addEventListener("click", action);
    return b;
  };
  const deplacer = (liste, i, sens) => { const j = i + sens; if (j >= 0 && j < liste.length) [liste[i], liste[j]] = [liste[j], liste[i]]; };
  const ajuster = (z) => { z.style.height = "auto"; z.style.height = `${z.scrollHeight + 4}px`; };
  // Une zone de texte qui garde ce qu'on tape, à chaque lettre
  function champ(valeur, nom, garder, classe = "champ-trousse") {
    const z = document.createElement("textarea");
    z.className = classe;
    z.rows = 1;
    z.value = valeur ? t(valeur) : "";
    z.placeholder = nom;
    z.setAttribute("aria-label", nom);
    z.addEventListener("input", () => { ajuster(z); garder(z.value); });
    return z;
  }

  function carteNormale(r) {
    const carte = document.createElement("section");
    carte.className = r.type === "texte" ? "carte bleue conseils" : r.type === "sac" ? "carte" : "carte conseils";
    carte.append(texte("h2", r.titre ? t(r.titre) : t("Sans titre")));
    const lignes = r.lignes.filter((l) => l.texte.trim());
    if (r.type === "sac") {
      const coches = lireCoches(), compte = texte("p", "", "aide"), ul = document.createElement("ul");
      const compter = () => {
        const n = lignes.filter((l) => lireCoches().includes(l.id)).length;
        compte.textContent = !lignes.length ? "" : n === lignes.length ? t("Ton sac est prêt ✨") : t("{n} sur {total} dans le sac", { n, total: lignes.length });
      };
      ul.className = "sac-liste";
      for (const l of lignes) {
        const li = document.createElement("li"), label = document.createElement("label"), c = document.createElement("input");
        c.type = "checkbox";
        c.checked = coches.includes(l.id);
        c.addEventListener("change", () => {
          ecrire("trousse-coches", c.checked ? [...lireCoches(), l.id] : lireCoches().filter((x) => x !== l.id));
          compter();
        });
        label.append(c, texte("span", t(l.texte)));
        li.append(label);
        ul.append(li);
      }
      const form = document.createElement("form"), saisie = document.createElement("input"), envoyer = texte("button", t("Ajouter"), "petit-bouton plein");
      form.className = "sac-ajout";
      saisie.type = "text";
      saisie.maxLength = 60;
      saisie.placeholder = t("Ajouter une affaire");
      saisie.setAttribute("aria-label", saisie.placeholder);
      envoyer.type = "submit";
      form.append(saisie, envoyer);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const nom = saisie.value.trim();
        if (!nom) return;
        changer((rs) => rs.find((x) => x.id === r.id).lignes.push({ id: neuf(), texte: nom }));
        dessinerTrousse();
      });
      compter();
      carte.append(compte, ul, form, bouton(t("Tout décocher pour le prochain cours"), "lien discret", () => {
        ecrire("trousse-coches", lireCoches().filter((x) => !lignes.some((l) => l.id === x)));
        dessinerTrousse();
      }));
    } else if (r.type === "texte") {
      for (const l of lignes) carte.append(texte("p", t(l.texte)));
    } else {
      const liste = document.createElement(r.type === "etapes" ? "ol" : "ul");
      if (r.type === "etapes") liste.className = "etapes";
      for (const l of lignes) liste.append(texte("li", t(l.texte)));
      carte.append(liste);
    }
    if (r.note && r.note.trim()) carte.append(texte("p", t(r.note), "aide"));
    return carte;
  }

  function carteModif(r, i, total) {
    const carte = document.createElement("section");
    carte.className = "carte carte-modif";
    const laRubrique = (rs) => rs.find((x) => x.id === r.id);
    carte.append(champ(r.titre, t("Titre de la rubrique"), (v) => changer((rs) => { laRubrique(rs).titre = v; }), "champ-trousse titre"));
    r.lignes.forEach((l, k) => {
      const ligne = document.createElement("div");
      ligne.className = "ligne-modif";
      ligne.dataset.id = l.id;
      const outils = document.createElement("div");
      outils.className = "outils-ligne";
      const bouge = (sens) => () => { changer((rs) => deplacer(laRubrique(rs).lignes, k, sens)); dessinerTrousse(); };
      outils.append(
        bouton("↑", "", bouge(-1), t("Monter")),
        bouton("↓", "", bouge(1), t("Descendre")),
        bouton("✕", "", () => { changer((rs) => laRubrique(rs).lignes.splice(k, 1), true); dessinerTrousse(); }, t("Supprimer")),
      );
      outils.children[0].disabled = k === 0;
      outils.children[1].disabled = k === r.lignes.length - 1;
      ligne.append(champ(l.texte, t("Écris ici"), (v) => changer((rs) => { laRubrique(rs).lignes[k].texte = v; })), outils);
      carte.append(ligne);
    });
    carte.append(bouton(t("＋ Ajouter une ligne"), "petit-bouton", () => {
      const id = neuf();
      changer((rs) => laRubrique(rs).lignes.push({ id, texte: "" }));
      dessinerTrousse();
      contenu.querySelector(`[data-id="${id}"] textarea`)?.focus();
    }));
    carte.append(champ(r.note, t("Petite note (facultatif)"), (v) => changer((rs) => { laRubrique(rs).note = v; }), "champ-trousse note"));
    const pied = document.createElement("div");
    pied.className = "pied-modif";
    const bouge = (sens) => () => { changer((rs) => deplacer(rs, i, sens)); dessinerTrousse(); };
    const haut = bouton(t("↑ Monter"), "petit-bouton blanc", bouge(-1), t("Monter la rubrique"));
    const bas = bouton(t("↓ Descendre"), "petit-bouton blanc", bouge(1), t("Descendre la rubrique"));
    haut.disabled = i === 0;
    bas.disabled = i === total - 1;
    pied.append(haut, bas, bouton(t("🗑 Supprimer"), "petit-bouton blanc", () => { changer((rs) => rs.splice(i, 1), true); dessinerTrousse(); }, t("Supprimer la rubrique")));
    carte.append(pied);
    return carte;
  }

  function dessinerTrousse() {
    const rubriques = lireTrousse(), y = window.scrollY;
    const b = $("#trousse-modifier");
    b.textContent = modifie ? t("✓ Terminé") : t("✏️ Modifier ma trousse");
    b.setAttribute("aria-pressed", String(modifie));
    contenu.textContent = "";
    if (!modifie) {
      contenu.append(...rubriques.map(carteNormale));
    } else {
      contenu.append(texte("p", t("Touche un texte pour le changer. Tout est gardé au fur et à mesure."), "aide"));
      contenu.append(...rubriques.map((r, i) => carteModif(r, i, rubriques.length)));
      const ajouter = (type, titre) => () => {
        changer((rs) => rs.push({ id: neuf(), type, titre, note: "", lignes: [{ id: neuf(), texte: "" }] }));
        dessinerTrousse();
        contenu.querySelectorAll(".carte-modif")[rubriques.length]?.scrollIntoView({ block: "start" });
      };
      contenu.append(
        bouton(t("＋ Nouvelle liste à cocher"), "petit-bouton plein", ajouter("sac", "Nouvelle liste")),
        bouton(t("＋ Nouveau texte"), "petit-bouton plein", ajouter("texte", "Nouveau texte")),
      );
      if (avantSuppression) contenu.append(bouton(t("↩︎ Annuler la dernière suppression"), "petit-bouton blanc annuler-suppr", () => {
        ecrire("trousse", JSON.parse(avantSuppression));
        avantSuppression = null;
        dessinerTrousse();
      }));
      contenu.append(bouton(t("Remettre la trousse d'origine"), "lien discret", () => {
        changer((rs) => rs.splice(0, rs.length, ...origine()), true);
        dessinerTrousse();
      }));
      contenu.querySelectorAll("textarea").forEach(ajuster);
    }
    window.scrollTo(0, y);
  }
  // Terminé : on enlève les lignes restées vides
  function terminer() {
    if (lire("trousse", null)) changer((rs) => rs.forEach((r) => { r.lignes = r.lignes.filter((l) => l.texte.trim()); }));
    modifie = false;
    avantSuppression = null;
  }
  function ouvrirTrousse() { if (modifie) terminer(); dessinerTrousse(); }
  $("#trousse-modifier").addEventListener("click", () => {
    if (modifie) terminer(); else modifie = true;
    dessinerTrousse();
    window.scrollTo(0, 0);
  });

  // ================= En arrivant sur un écran =================
  document.addEventListener("ecran", (e) => {
    if (e.detail !== "devine") rendreDanseuse();
    else if (manche) { dessinerReponses(); danser(); }
    if (e.detail === "accueil") { mois = new Date(); choisi = null; dessinerCalendrier(); }
    if (e.detail === "trousse") ouvrirTrousse();
  });
  dessinerCalendrier();
})();
