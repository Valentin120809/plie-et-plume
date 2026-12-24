// Vocabulaire de la danse classique : lexique avec recherche, quiz « Teste-toi », et « pas du jour » sur l'accueil.
(() => {
  const $ = (s) => document.querySelector(s);
  const { PAS, ouvrir, simple } = window.PLIE_PAS;

  // mot, court (une ligne, sert aussi aux réponses du quiz), detail, pas (fiches liées)
  const LEXIQUE = [
    // L'organisation d'un cours
    { mot: "La barre", court: "L'appui sur lequel on s'échauffe et on travaille les bases.", detail: "Le cours commence à la barre (une main posée dessus), puis se poursuit « au milieu », sans appui.", cat: "Le cours" },
    { mot: "Au milieu", court: "Le travail au centre de la salle, sans l'appui de la barre.", detail: "On y reprend les exercices de la barre en gagnant en équilibre, puis on danse des enchaînements.", cat: "Le cours" },
    { mot: "Adage", court: "Mouvements lents qui demandent équilibre et contrôle.", detail: "On y travaille les équilibres, les grandes lignes et la fluidité.", cat: "Le cours" },
    { mot: "Allegro", court: "Mouvements vifs et sauts, en fin de cours.", detail: "Les sauts, petits et grands, et les enchaînements rapides.", cat: "Le cours" },
    { mot: "Révérence", court: "Le salut de fin de cours, pour remercier le professeur et le pianiste.", detail: "Elle clôt le cours avec un port de bras soigné.", cat: "Le cours", pas: ["reverence"] },
    // Les directions et les mots qui qualifient
    { mot: "Devant, derrière, à la seconde", court: "Les trois directions de la jambe : vers l'avant, l'arrière ou le côté.", detail: "« À la seconde » veut dire sur le côté (comme la 2e position). C'est la direction que l'application annonce ou remplace par « côté » dans les réglages.", cat: "Directions" },
    { mot: "En dehors", court: "Mouvement tourné vers l'extérieur.", detail: "Pour un rond de jambe, la jambe passe de l'avant vers l'arrière en passant par le côté. Pour un tour, on tourne du côté de la jambe levée (en s'éloignant de la jambe d'appui).", cat: "Directions", pas: ["rond-de-jambe", "pirouette"] },
    { mot: "En dedans", court: "Mouvement tourné vers l'intérieur : l'inverse de « en dehors ».", detail: "Pour un rond de jambe, la jambe passe de l'arrière vers l'avant en passant par le côté. Pour un tour, on tourne vers la jambe d'appui.", cat: "Directions", pas: ["rond-de-jambe"] },
    { mot: "À terre", court: "Le pied reste en contact avec le sol.", detail: "S'oppose à « en l'air ». Un rond de jambe à terre garde la pointe sur le sol.", cat: "Directions", pas: ["rond-de-jambe"] },
    { mot: "En l'air", court: "La jambe est levée, le pied ne touche plus le sol.", detail: "Se dit aussi des sauts et des mouvements où la jambe quitte le sol.", cat: "Directions" },
    { mot: "Petit et grand", court: "Petit : de faible amplitude. Grand : de grande amplitude.", detail: "Un petit battement reste près du sol ou de la jambe, un grand battement monte haut.", cat: "Directions", pas: ["battement-jete", "grand-battement"] },
    { mot: "Croisé", court: "Corps en diagonale, les jambes se croisent vues du public.", detail: "Un des deux épaulements. Le corps est de trois quarts, la jambe levée passe devant (ou derrière) la jambe d'appui.", cat: "Placement", pas: ["epaulements"] },
    { mot: "Effacé", court: "Corps en diagonale, ouvert vers le public, jambes non croisées.", detail: "L'autre épaulement. Le corps est de trois quarts, mais la jambe de devant est ouverte vers le public.", cat: "Placement", pas: ["epaulements"] },
    { mot: "Épaulement", court: "Orientation des épaules et de la tête par rapport aux hanches.", detail: "Il donne de la profondeur et de l'élégance à la position. Les deux grands épaulements sont le croisé et l'effacé.", cat: "Placement", pas: ["epaulements"] },
    { mot: "Aplomb", court: "L'alignement vertical du corps au-dessus de son appui.", detail: "Avoir de l'aplomb, c'est rester d'aplomb sur ses jambes : indispensable pour les équilibres et les tours.", cat: "Placement" },
    { mot: "Cou-de-pied", court: "La cheville : « sur le cou-de-pied », le pied est posé contre elle.", detail: "La position est à l'avant ou à l'arrière de la cheville de la jambe d'appui. On la retrouve dans le fondu et le frappé.", cat: "Placement", pas: ["battement-fondu", "battement-frappe"] },
    { mot: "Demi-pointe", court: "Appui sur l'avant du pied, talons levés.", detail: "C'est la position du relevé en chaussons souples; sur pointes, on monte plus haut.", cat: "Placement", pas: ["releve"] },
    { mot: "Positions des pieds", court: "Les cinq positions de base, jambes en dehors.", detail: "Presque tous les pas partent d'une de ces positions et y reviennent.", cat: "Placement", pas: ["positions-pieds"] },
    // Les pas de la barre
    { mot: "Plié", court: "Flexion des genoux, dos droit, genoux au-dessus des pieds.", detail: "Il y a le demi-plié (les talons restent au sol) et le grand plié (on descend plus bas, les talons se soulèvent sauf en seconde).", cat: "Barre", pas: ["demi-plie", "grand-plie"] },
    { mot: "Tendu", court: "La jambe glisse sur le sol jusqu'à la pointe, genou tendu.", detail: "Le plus important des battements : il fabrique l'en-dehors, la force du pied et la précision.", cat: "Barre", pas: ["battement-tendu"] },
    { mot: "Dégagé", court: "Comme un tendu, mais le pied se décolle un peu du sol.", detail: "On l'appelle aussi battement jeté lorsqu'il est fait vite et énergiquement.", cat: "Barre", pas: ["battement-jete"] },
    { mot: "Rond de jambe", court: "La jambe dessine un demi-cercle au sol, en dehors ou en dedans.", detail: "Il assouplit la hanche. Le bassin ne doit pas bouger.", cat: "Barre", pas: ["rond-de-jambe"] },
    { mot: "Fondu", court: "Les deux jambes se plient puis se déplient en même temps, en douceur.", detail: "Le mot veut dire « fondre » : le mouvement doit être très fluide.", cat: "Barre", pas: ["battement-fondu"] },
    { mot: "Frappé", court: "Le pied « frappe » la cheville puis la jambe se lance vite.", detail: "Il travaille la vivacité de la jambe et du pied.", cat: "Barre", pas: ["battement-frappe"] },
    { mot: "Développé", court: "La jambe se déplie lentement vers l'extérieur en passant par le retiré.", detail: "Un mouvement lent qui demande de la force et du contrôle.", cat: "Barre", pas: ["developpe"] },
    { mot: "Retiré", court: "La pointe du pied remonte contre le genou de la jambe d'appui.", detail: "On l'appelle aussi « passé » lorsque le pied passe par cette position pour aller d'une place à une autre.", cat: "Barre", pas: ["retire"] },
    { mot: "Relevé", court: "Monter sur la demi-pointe (ou sur les pointes).", detail: "Il se fait en poussant le sol et en gardant les genoux tendus.", cat: "Barre", pas: ["releve"] },
    { mot: "Grand battement", court: "La jambe est lancée haut, tendue, puis revient en contrôle.", detail: "Il échauffe les hanches et la jambe d'appui, qui reste ferme.", cat: "Barre", pas: ["grand-battement"] },
    { mot: "Port de bras", court: "Le déplacement des bras d'une position à l'autre.", detail: "On parle aussi de port de bras cambré lorsque le dos s'arque avec les bras.", cat: "Bras", pas: ["positions-bras", "cambre"] },
    { mot: "Cambré", court: "Le dos s'arque, vers l'arrière ou sur le côté.", detail: "Le mouvement vient du haut du dos, sans casser les reins.", cat: "Bras", pas: ["cambre"] },
    // Les équilibres et les tours
    { mot: "Arabesque", court: "Une jambe tendue vers l'arrière, en équilibre sur l'autre.", detail: "Une des poses les plus emblématiques de la danse classique.", cat: "Équilibres et tours", pas: ["arabesque"] },
    { mot: "Attitude", court: "Une jambe levée, genou plié, devant, derrière ou à la seconde.", detail: "À ne pas confondre avec l'arabesque, où la jambe est tendue.", cat: "Équilibres et tours", pas: ["attitude"] },
    { mot: "Pirouette", court: "Un tour complet sur une jambe, en demi-pointe ou en pointe.", detail: "Elle demande aplomb, repère, et un retiré bien placé.", cat: "Équilibres et tours", pas: ["pirouette"] },
    { mot: "Repère (spotting)", court: "Fixer un point pendant le tour, la tête part en dernier et revient en premier.", detail: "Cette technique évite d'avoir le vertige et aide à garder l'équilibre.", cat: "Équilibres et tours", pas: ["pirouette"] },
    { mot: "Temps lié", court: "Enchaînement fluide avec transfert de poids et port de bras.", detail: "Il travaille la liaison entre les mouvements et l'équilibre.", cat: "Équilibres et tours", pas: ["temps-lie"] },
    // Les sauts et les pas de liaison
    { mot: "Sauté", court: "Saut depuis les deux pieds, pour retomber dans la même position.", detail: "On commence par un plié, on pousse dans le sol, on atterrit en pliant.", cat: "Sauts", pas: ["saute"] },
    { mot: "Changement", court: "Saut où l'on change de pied de devant, depuis la 5e position.", detail: "Les jambes s'échangent en l'air, pieds tendus.", cat: "Sauts", pas: ["changement"] },
    { mot: "Échappé", court: "Les pieds « s'échappent » de la 5e position vers la 2e (ou la 4e).", detail: "On le fait sauté ou relevé.", cat: "Sauts", pas: ["echappe-saute"] },
    { mot: "Assemblé", court: "Les deux jambes se rejoignent en l'air avant de retomber en 5e position.", detail: "Une jambe brosse le sol, l'autre pousse, puis on assemble les jambes en l'air.", cat: "Sauts", pas: ["assemble"] },
    { mot: "Glissade", court: "Petit pas glissé sur le côté, souvent pour préparer un saut.", detail: "Il doit rester très proche du sol.", cat: "Sauts", pas: ["glissade"] },
    { mot: "Entrechat", court: "Saut où les jambes se croisent et se décroisent en l'air.", detail: "Le chiffre qui suit (quatre, six…) indique le nombre de mouvements des jambes.", cat: "Sauts", pas: ["entrechat-quatre"] },
    { mot: "Grand jeté", court: "Un grand saut d'une jambe sur l'autre, en grand écart en l'air.", detail: "Il demande de la vitesse de course, de la poussée et de la souplesse.", cat: "Sauts", pas: ["grand-jete"] },
    { mot: "Ballon", court: "La légèreté d'un saut : on a l'air de rebondir en l'air.", detail: "Il vient de l'élan du plié et de la pointe des pieds.", cat: "Sauts" },
    { mot: "Pas de bourrée", court: "Trois petits appuis rapides qui font passer le poids d'une jambe à l'autre.", detail: "Il sert de liaison entre deux mouvements.", cat: "Sauts", pas: ["pas-de-bourree"] },
    { mot: "Balancé", court: "Pas de valse en trois temps, avec un léger balancement du corps.", detail: "Il se danse en trois temps, comme une valse.", cat: "Sauts", pas: ["balance"] }
  ];

  // Les mots restent en français (c'est le vocabulaire à apprendre) ; les explications sont traduites
  I18N.deep(LEXIQUE, ["court", "detail", "cat"]);

  // Niveau de chaque mot pour le quiz : ceux qui ne sont pas listés ici sont « intermédiaire »
  const FACILES = ["La barre", "Au milieu", "Révérence", "Devant, derrière, à la seconde", "À terre", "En l'air", "Demi-pointe", "Positions des pieds", "Plié", "Tendu", "Relevé", "Sauté", "Pirouette", "Port de bras", "Grand battement"];
  const DIFFICILES = ["Allegro", "Aplomb", "Effacé", "Épaulement", "Fondu", "Frappé", "Développé", "Attitude", "Repère (spotting)", "Temps lié", "Assemblé", "Entrechat", "Ballon", "Pas de bourrée", "Balancé"];
  LEXIQUE.forEach((t) => { t.niveau = FACILES.includes(t.mot) ? 1 : DIFFICILES.includes(t.mot) ? 3 : 2; });

  // ---------- Lexique ----------
  const ordreCat = [...new Set(LEXIQUE.map((t) => t.cat))];
  const nomPas = (id) => PAS.find((p) => p.id === id)?.nom || id;
  function dessinerLexique() {
    const q = simple($("#recherche-mot").value.trim());
    const trouves = LEXIQUE.filter((t) => !q || simple(`${t.mot} ${t.court} ${t.detail}`).includes(q));
    $("#compte-mots").textContent = trouves.length ? t(trouves.length > 1 ? "{n} mots" : "{n} mot", { n: trouves.length }) : t("Aucun mot ne correspond.");
    $("#liste-mots").innerHTML = ordreCat.map((cat) => {
      const mots = trouves.filter((t) => t.cat === cat);
      if (!mots.length) return "";
      return `<li class="categorie-mots"><h2>${cat}</h2><ul>${mots.map((t) => `
        <li><details class="terme"${q ? " open" : ""}><summary><span class="mot" translate="no">${t.mot}</span><span class="court">${t.court}</span></summary>
          <p>${t.detail}</p>
          ${t.pas ? `<p class="liens-pas">${t.pas.map((id) => `<button type="button" class="puce" data-pas="${id}">${I18N.t("Fiche : {nom}", { nom: nomPas(id) })}</button>`).join("")}</p>` : ""}
        </details></li>`).join("")}</ul></li>`;
    }).join("");
  }
  $("#recherche-mot").addEventListener("input", dessinerLexique);
  $("#liste-mots").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pas]");
    if (b) ouvrir(b.dataset.pas, "vocabulaire");
  });

  // ---------- Onglets Lexique / Quiz ----------
  function montrer(vue) {
    $("#vue-lexique").hidden = vue !== "lexique";
    $("#vue-quiz").hidden = vue !== "quiz";
    document.querySelectorAll("#vocab-onglets button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vue === vue)));
    if (vue === "quiz") accueilQuiz();
  }
  document.querySelectorAll("#vocab-onglets button").forEach((b) => b.addEventListener("click", () => montrer(b.dataset.vue)));

  // ---------- Quiz ----------
  const NB = 10;
  const mele = (t) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const NIVEAUX_QUIZ = { 1: "Débutant", 2: "Intermédiaire", 3: "Avancé" };
  const AIDES = {
    1: "Les mots de base, avec 3 réponses au choix.",
    2: "Des mots plus précis, avec 4 réponses au choix.",
    3: "Les mots difficiles, avec 4 réponses proches les unes des autres.",
  };
  I18N.tous(NIVEAUX_QUIZ);
  I18N.tous(AIDES);
  let manche = null;
  let niveau = (() => { try { return Number(localStorage.getItem("quiz-niveau")) || 1; } catch { return 1; } })();
  const lireMeilleur = () => { try { return Number(localStorage.getItem(`quiz-meilleur-${niveau}`)) || 0; } catch { return 0; } };

  function accueilQuiz() {
    manche = null;
    const m = lireMeilleur();
    $("#quiz-meilleur").textContent = `${AIDES[niveau]} ${m ? t("Ton meilleur score à ce niveau : {m} / {nb}.", { m, nb: NB }) : t("Pas encore de score à ce niveau.")}`;
    document.querySelectorAll("#quiz-niveaux button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.niveau) === niveau)));
    $("#quiz-intro").hidden = false;
    $("#quiz-jeu").hidden = true;
    $("#quiz-fin").hidden = true;
  }
  function lancer() {
    const termes = mele(LEXIQUE.filter((t) => t.niveau === niveau)).slice(0, NB);
    manche = {
      i: 0, score: 0, rates: [],
      questions: termes.map((t) => {
        const sensMot = Math.random() < 0.5; // « que veut dire ce mot ? » ou « quel mot correspond ? »
        const autres = mele(LEXIQUE.filter((x) => x !== t));
        // Niveau avancé : les mauvaises réponses viennent d'abord de la même famille
        if (niveau === 3) autres.sort((a, b) => (b.cat === t.cat) - (a.cat === t.cat));
        const faux = autres.slice(0, niveau === 1 ? 2 : 3);
        return { t, sensMot, options: mele([t, ...faux]) };
      }),
    };
    $("#quiz-intro").hidden = true;
    $("#quiz-fin").hidden = true;
    $("#quiz-jeu").hidden = false;
    question();
  }
  function question() {
    const q = manche.questions[manche.i];
    $("#quiz-progres").textContent = t("Question {i} sur {nb}", { i: manche.i + 1, nb: NB });
    $("#quiz-barre").style.width = `${(manche.i / NB) * 100}%`;
    $("#quiz-enonce").innerHTML = q.sensMot
      ? t("Que veut dire <strong>« {mot} »</strong> ?", { mot: q.t.mot })
      : t("Quel mot correspond à : <em>{court}</em>", { court: q.t.court });
    $("#quiz-options").innerHTML = q.options.map((o, k) =>
      `<button type="button" class="reponse" data-k="${k}"${q.sensMot ? "" : ' translate="no"'}>${q.sensMot ? o.court : o.mot}</button>`).join("");
    $("#quiz-retour").hidden = true;
    $("#quiz-suite").hidden = true;
  }
  function repondre(k) {
    const q = manche.questions[manche.i];
    const bons = q.options.indexOf(q.t);
    document.querySelectorAll("#quiz-options .reponse").forEach((b, i) => {
      b.disabled = true;
      if (i === bons) b.classList.add("juste");
      else if (i === k) b.classList.add("faux");
    });
    const ok = k === bons;
    if (ok) manche.score++; else manche.rates.push(q.t);
    $("#quiz-retour").hidden = false;
    $("#quiz-retour").innerHTML = `<strong>${ok ? t("Bravo !") : t("Pas tout à fait.")}</strong> « ${q.t.mot} » : ${q.t.court} ${q.t.detail}`;
    $("#quiz-suite").hidden = false;
    $("#quiz-suite").textContent = manche.i === NB - 1 ? "Voir mon score" : "Question suivante";
  }
  function suite() {
    if (manche.i < NB - 1) { manche.i++; question(); return; }
    const meilleur = Math.max(lireMeilleur(), manche.score);
    try { localStorage.setItem(`quiz-meilleur-${niveau}`, String(meilleur)); } catch {}
    $("#quiz-jeu").hidden = true;
    $("#quiz-fin").hidden = false;
    $("#quiz-score").textContent = `${manche.score} / ${NB}`;
    $("#quiz-mot-doux").textContent = manche.score === NB ? "Parfait, jolie danseuse !" : manche.score >= 7 ? "Très joli travail !" : "Continue, ça vient !";
    $("#quiz-rates").innerHTML = manche.rates.length
      ? `<h2>${I18N.t("À revoir")}</h2><ul>${manche.rates.map((t) => `<li><strong translate="no">${t.mot}</strong> : ${t.court}</li>`).join("")}</ul>`
      : "";
  }
  $("#quiz-lancer").addEventListener("click", lancer);
  $("#quiz-niveaux").innerHTML = Object.entries(NIVEAUX_QUIZ).map(([n, nom]) => `<button type="button" data-niveau="${n}">${nom}</button>`).join("");
  $("#quiz-niveaux").addEventListener("click", (e) => {
    const b = e.target.closest("[data-niveau]");
    if (!b) return;
    niveau = Number(b.dataset.niveau);
    try { localStorage.setItem("quiz-niveau", String(niveau)); } catch {}
    accueilQuiz();
  });
  $("#quiz-autre-niveau").addEventListener("click", accueilQuiz);
  $("#quiz-relancer").addEventListener("click", lancer);
  $("#quiz-options").addEventListener("click", (e) => { const b = e.target.closest(".reponse"); if (b && !b.disabled) repondre(Number(b.dataset.k)); });
  $("#quiz-suite").addEventListener("click", suite);

  // ---------- Le pas du jour (accueil) ----------
  // Un pas différent chaque jour, le même toute la journée : on part du numéro du jour dans l'année.
  function pasDuJour() {
    const d = new Date();
    const jour = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
    return PAS[(jour + d.getFullYear()) % PAS.length];
  }
  const p = pasDuJour();
  $("#pdj-nom").textContent = p.nom;
  $("#pdj-sens").textContent = p.sens;
  $("#pdj-voir").addEventListener("click", () => ouvrir(p.id, "accueil"));

  dessinerLexique();
  montrer("lexique");
})();
