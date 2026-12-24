// Plié et Plume (version 27) : le calendrier des séances, le quiz en images « Quel est ce pas ? » et la trousse de danse.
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
    majAccueil();
  });

  let mois = new Date(), choisi = null;
  function majAccueil() {
    const { serie } = series();
    $("#accueil-serie").textContent = serie ? t("🔥 Série en cours : {jours}", { jours: jours(serie) })
      : t("Termine une séance pour commencer ta série.");
  }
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
    $("#cal-resume").textContent = t("Ce mois-ci : séances {n}, minutes {min}", { n: duMois.length, min: duMois.reduce((s, x) => s + (x.min || 0), 0) });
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
  $("#devine-retour").addEventListener("click", () => aller($("#devine").dataset.origine || "pas"));

  // ================= La trousse de danse =================
  const SAC = ["Justaucorps", "Collants (et une paire de rechange)", "Demi-pointes", "Pointes et embouts (si ton professeur t'y autorise)",
    "Cache-cœur ou haut chaud, guêtres", "Élastiques, épingles et filet à chignon", "Brosse à cheveux", "Gourde en inox remplie d'eau",
    "Petit encas (fruit, fruits secs)", "Pansements pour les ampoules", "Petite serviette", "Protections périodiques, au cas où"];
  // Gardé sur le téléphone : { coches: [...], ajouts: [...] } (les affaires toutes prêtes sont gardées en français)
  const lireSac = () => { const v = lire("sac", {}); return { coches: v.coches || [], ajouts: v.ajouts || [] }; };
  function dessinerSac() {
    const { coches, ajouts } = lireSac(), ul = $("#sac-liste");
    ul.textContent = "";
    [...SAC.map((x) => [x, t(x), false]), ...ajouts.map((x) => [`+${x}`, x, true])].forEach(([k, nom, perso]) => {
      const li = document.createElement("li");
      const label = document.createElement("label");
      const c = document.createElement("input");
      c.type = "checkbox";
      c.checked = coches.includes(k);
      c.dataset.k = k;
      const n = texte("span", nom);
      if (perso) n.setAttribute("translate", "no");
      label.append(c, n);
      li.append(label);
      if (perso) {
        const x = texte("button", "✕", "sac-enlever");
        x.type = "button";
        x.dataset.enlever = k.slice(1);
        x.setAttribute("aria-label", t("Enlever : {nom}", { nom }));
        li.append(x);
      }
      ul.append(li);
    });
    const total = SAC.length + ajouts.length;
    const prets = [...SAC, ...ajouts.map((x) => `+${x}`)].filter((k) => coches.includes(k)).length;
    $("#sac-compte").textContent = prets === total ? t("Ton sac est prêt ✨") : t("{n} sur {total} dans le sac", { n: prets, total });
  }
  $("#sac-liste").addEventListener("change", (e) => {
    const s = lireSac(), k = e.target.dataset.k;
    s.coches = e.target.checked ? [...s.coches, k] : s.coches.filter((x) => x !== k);
    ecrire("sac", s);
    dessinerSac();
  });
  $("#sac-liste").addEventListener("click", (e) => {
    const b = e.target.closest("[data-enlever]");
    if (!b) return;
    const s = lireSac(), nom = b.dataset.enlever;
    ecrire("sac", { coches: s.coches.filter((x) => x !== `+${nom}`), ajouts: s.ajouts.filter((x) => x !== nom) });
    dessinerSac();
  });
  $("#sac-ajout").addEventListener("submit", (e) => {
    e.preventDefault();
    const champ = $("#sac-nouveau"), nom = champ.value.trim(), s = lireSac();
    if (!nom || s.ajouts.includes(nom)) return;
    ecrire("sac", { ...s, ajouts: [...s.ajouts, nom] });
    champ.value = "";
    dessinerSac();
  });
  $("#sac-vider").addEventListener("click", () => { ecrire("sac", { ...lireSac(), coches: [] }); dessinerSac(); });

  // ================= En arrivant sur un écran =================
  document.addEventListener("ecran", (e) => {
    if (e.detail !== "devine") rendreDanseuse();
    else if (manche) { dessinerReponses(); danser(); }
    if (e.detail === "accueil") majAccueil();
    if (e.detail === "calendrier") { mois = new Date(); choisi = cle(new Date()); dessinerCalendrier(); }
    if (e.detail === "trousse") dessinerSac();
  });
  majAccueil();
})();
