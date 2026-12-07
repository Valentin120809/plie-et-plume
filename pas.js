// Plié et Plume : les fiches des pas et le filtre par niveau
// Pour ajouter un pas : copier un bloc de PAS et le remplir. Rien d'autre à changer.
// muscles : { muscle: rôle } avec les noms de muscles.js ; un rôle ["…", "etire"] = le muscle s'étire.
(() => {
  const NIVEAUX = { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé" };

  const PAS = [
    {
      id: "positions-pieds", nom: "Positions des pieds", niveau: "debutant", famille: "Bases", anime: true,
      muscles: {
        fessiers: "tournent les cuisses vers l'extérieur : avec les petits rotateurs cachés dessous, ce sont eux qui font l'en-dehors",
        adducteurs: "rapprochent les jambes et gardent l'intérieur des cuisses actif",
        quadriceps: "tendent les genoux",
        abdos: "tiennent le bassin droit",
      },
      sens: "Les cinq positions de base des pieds, jambes en-dehors. Presque tous les pas partent de l'une d'elles et y reviennent.",
      depart: "Debout, jambes tendues, bras en position préparatoire.",
      etapes: [
        "1re position : talons collés, pointes de pieds tournées vers l'extérieur.",
        "2e position : écarte les pieds sur le côté, d'à peu près une longueur de pied.",
        "3e position : un pied devant l'autre, le talon de devant contre le milieu du pied de derrière.",
        "4e position : un pied devant l'autre, écartés d'à peu près une longueur de pied.",
        "5e position : pieds croisés, le talon de devant contre la pointe du pied de derrière.",
      ],
      sentir: [
        "L'ouverture vient du haut des cuisses, pas des pieds.",
        "Le poids est bien réparti sur les deux pieds.",
        "Les jambes restent tendues et les orteils allongés au sol.",
      ],
      erreurs: [
        "Ouvrir les pieds plus que les hanches ne le permettent : les genoux tournent vers l'intérieur et les pieds roulent vers l'avant.",
        "Les fesses partent en arrière pour aider l'ouverture : reste bien droite.",
      ],
      note: "La 4e peut être « ouverte » (talons l'un devant l'autre) ou « croisée » (talon de devant en face de la pointe du pied de derrière) ; l'animation montre la 4e croisée. Ne force jamais l'ouverture.",
    },
    {
      id: "positions-bras", nom: "Positions des bras", niveau: "debutant", famille: "Bras", anime: true,
      muscles: {
        deltoides: "lèvent et soutiennent les bras",
        dos: "gardent les épaules basses et soutiennent les coudes",
        abdos: "empêchent le dos de se cambrer quand les bras montent",
      },
      sens: "Les positions de base des bras. Passer de l'une à l'autre, c'est le « port de bras ».",
      depart: "1re position des pieds, bras en position préparatoire.",
      etapes: [
        "Position préparatoire : bras arrondis en bas, mains devant les cuisses sans les toucher.",
        "1re position : monte les bras arrondis devant toi, mains à hauteur de l'estomac.",
        "2e position : ouvre les bras sur les côtés, un peu en avant de toi, coudes soutenus.",
        "3e position : un bras en 2e, l'autre en 1re un peu plus haut, à hauteur de poitrine.",
        "4e position : un bras en 2e, l'autre en couronne.",
        "5e position, « en couronne » : les deux bras arrondis au-dessus de la tête, un peu en avant.",
        "Pour redescendre, ouvre les bras en 2e, puis reviens en position préparatoire.",
      ],
      sentir: [
        "Les épaules restent basses et le cou long, même quand les bras montent.",
        "Les coudes sont soutenus : ils ne tombent pas.",
        "Chaque bras forme une courbe douce, sans angle au coude ni au poignet.",
        "Le regard accompagne les mains.",
      ],
      erreurs: [
        "Les épaules montent avec les bras : garde-les basses.",
        "En 2e, les bras partent derrière toi : tu dois voir tes mains du coin de l'œil.",
      ],
    },
    {
      id: "epaulements", nom: "Épaulements : croisé et effacé", niveau: "intermediaire", famille: "Placement", anime: true,
      muscles: {
        obliques: "tournent un peu le haut du buste par rapport aux hanches",
        cou: "tournent la tête",
        dos: "gardent le buste droit",
        fessiers: "gardent l'en-dehors et les hanches stables",
      },
      sens: "« Épaulement » : la façon d'orienter le corps, les épaules et la tête par rapport au public.",
      depart: "5e position, pied droit devant, bras en position préparatoire.",
      etapes: [
        "En face : hanches, épaules et tête regardent le public.",
        "Croisé : tourne-toi d'un huitième de tour vers ta gauche. Vu du public, tes jambes se croisent.",
        "Tourne un peu la tête vers la droite et regarde par-dessus ton épaule droite, vers le public.",
        "Effacé : tourne-toi d'un huitième de tour vers ta droite. Vu du public, tes jambes paraissent ouvertes.",
        "Tourne un peu la tête vers la gauche, vers le public.",
      ],
      sentir: [
        "Les hanches restent stables ; le haut du dos tourne juste un peu plus qu'elles.",
        "Le sternum reste soulevé et le cou long.",
        "La tête tourne doucement, les yeux suivent la tête.",
      ],
      erreurs: [
        "Le bassin se tord avec les épaules : garde les hanches tournées vers le même coin.",
        "Trop tourner la tête : le menton se rentre et le cou se crispe.",
      ],
      note: "Toutes les écoles ne placent pas la tête de la même façon, surtout en effacé : suis ce que montre ton professeur.",
    },
    {
      id: "demi-plie", nom: "Demi-plié", niveau: "debutant", famille: "Barre et milieu", anime: true,
      muscles: {
        quadriceps: "freinent la descente, puis tendent les genoux pour remonter",
        fessiers: "gardent les genoux ouverts au-dessus des pieds (l'en-dehors)",
        adducteurs: "retiennent les genoux à la descente et rapprochent les cuisses à la remontée",
        abdos: "gardent le bassin droit",
        mollets: ["s'étirent pendant la descente, talons au sol", "etire"],
      },
      sens: "« Plié à moitié » : on fléchit les genoux sans décoller les talons.",
      depart: "1re position, bras en 2e position.",
      etapes: [
        "Grandis-toi, jambes tendues, le poids sur les deux pieds.",
        "Plie les genoux doucement en les ouvrant vers les côtés.",
        "Arrête-toi juste avant que les talons aient envie de se soulever.",
        "Remonte sans pause, en repoussant le sol, jusqu'à tendre les jambes.",
        "Les bras : en descendant, ils descendent en position préparatoire ; en remontant, ils passent par la 1re et s'ouvrent en 2e.",
      ],
      sentir: [
        "Les talons restent collés au sol du début à la fin.",
        "Les genoux s'ouvrent bien au-dessus des pointes de pieds.",
        "Le dos reste droit, le bassin ne bascule ni en avant ni en arrière.",
        "Le poids est réparti sur les deux pieds.",
        "On descend et on remonte sans s'arrêter, à la même vitesse.",
        "Les bras arrivent en même temps que les jambes ; le regard suit les mains.",
      ],
      erreurs: [
        "Les genoux tombent vers l'avant et les pieds roulent vers l'intérieur : ouvre un peu moins les pieds.",
        "Les fesses partent en arrière : imagine que tu glisses le long d'un mur.",
      ],
    },
    {
      id: "releve", nom: "Relevé", niveau: "debutant", famille: "Barre et milieu",
      muscles: {
        mollets: "soulèvent les talons et tiennent la demi-pointe, avec les petits muscles du pied",
        quadriceps: "gardent les genoux tendus",
        fessiers: "gardent l'en-dehors",
        adducteurs: "serrent les jambes l'une contre l'autre",
        abdos: "tiennent le buste bien au-dessus des pieds",
      },
      sens: "« Relevé » : on monte sur demi-pointes à partir d'un plié.",
      depart: "1re position, une ou deux mains à la barre.",
      etapes: [
        "Fais un demi-plié.",
        "Repousse le sol et monte sur demi-pointes en tendant les jambes.",
        "Reste un instant en haut, bien grandie.",
        "Redescends en retenant les talons et termine en demi-plié.",
      ],
      sentir: [
        "Les chevilles restent bien au-dessus des orteils.",
        "Les cuisses et les fessiers sont toniques, le ventre soutient.",
        "L'en-dehors reste le même en haut qu'en bas.",
      ],
      erreurs: [
        "Les chevilles partent vers l'extérieur (en « serpette ») : appuie aussi sur le gros orteil.",
        "Les talons retombent d'un coup : contrôle la descente.",
      ],
    },
    {
      id: "battement-tendu", nom: "Battement tendu", niveau: "debutant", famille: "Barre et milieu",
      muscles: {
        quadriceps: "gardent les deux genoux tendus",
        mollets: "tendent le pied jusqu'à la pointe",
        fessiers: "gardent l'en-dehors des deux jambes",
        adducteurs: "ramènent la jambe pour fermer la position",
        abdos: "gardent les hanches immobiles",
      },
      sens: "« Battement tendu » : la jambe s'éloigne, tendue, sans que la pointe quitte le sol.",
      depart: "1re ou 5e position, main à la barre.",
      etapes: [
        "Mets le poids sur la jambe de terre (celle qui te porte).",
        "Fais glisser le pied de la jambe libre vers l'avant, le côté ou l'arrière.",
        "Déroule le pied : talon décollé, puis demi-pointe, puis pointe tendue au sol.",
        "Reviens par le même chemin et ferme la position.",
      ],
      sentir: [
        "Les deux genoux restent tendus.",
        "Les hanches ne bougent pas et restent à la même hauteur.",
        "À l'aller, devant, le talon mène le mouvement ; derrière, c'est la pointe.",
      ],
      erreurs: [
        "Le poids reste sur le pied qui glisse : tu dois pouvoir le soulever sans tomber.",
        "Les orteils se recroquevillent : allonge-les.",
      ],
    },
    {
      id: "rond-de-jambe", nom: "Rond de jambe à terre", niveau: "debutant", famille: "Barre",
      muscles: {
        fessiers: "font tourner la jambe depuis la hanche et gardent l'en-dehors",
        adducteurs: "ramènent la jambe en 1re position",
        quadriceps: "gardent la jambe tendue",
        mollets: "tendent le pied",
        abdos: "gardent le bassin immobile",
      },
      sens: "« Rond de jambe » : la pointe du pied dessine un demi-cercle sur le sol.",
      depart: "1re position, une main à la barre.",
      etapes: [
        "En dehors : fais un battement tendu devant.",
        "Sans décoller la pointe, amène la jambe sur le côté, puis derrière.",
        "Reviens en passant par la 1re position, pied à plat.",
        "En dedans : fais le trajet inverse, de derrière vers devant.",
      ],
      sentir: [
        "Le mouvement part de la hanche, la jambe reste tendue.",
        "Le bassin reste immobile, comme posé sur la jambe de terre.",
        "La pointe va le plus loin possible sans entraîner la hanche.",
      ],
      erreurs: [
        "La hanche s'ouvre quand la jambe passe derrière : garde les deux hanches face devant.",
        "Le demi-cercle est écrasé : passe bien par devant, côté et derrière.",
      ],
    },
    {
      id: "pas-de-bourree", nom: "Pas de bourrée dessous", niveau: "intermediaire", famille: "Milieu",
      muscles: {
        mollets: "tiennent les demi-pointes",
        quadriceps: "plient et tendent les genoux à chaque appui",
        fessiers: "gardent l'en-dehors",
        adducteurs: "ferment la 5e à la fin",
        abdos: "gardent le buste stable",
      },
      sens: "Un pas de liaison en trois petits transferts de poids. « Dessous » : le premier pas passe derrière.",
      depart: "5e position, pied gauche devant.",
      etapes: [
        "Plie et dégage le pied droit au cou-de-pied derrière (contre la cheville).",
        "Pose le pied droit derrière, en montant sur demi-pointes.",
        "Fais un petit pas de côté avec le pied gauche, toujours sur demi-pointes.",
        "Ferme le pied droit devant en 5e, en demi-plié.",
      ],
      sentir: [
        "Les trois appuis sont nets et réguliers.",
        "On reste à la même hauteur pendant les deux premiers appuis.",
        "On termine avec l'autre pied devant : on peut enchaîner de l'autre côté.",
      ],
      erreurs: [
        "Des pas trop grands qui font perdre l'équilibre : reste petit et vif.",
        "L'en-dehors se referme pendant le pas de côté.",
      ],
    },
    {
      id: "battement-frappe", nom: "Battement frappé", niveau: "intermediaire", famille: "Barre",
      muscles: {
        quadriceps: "tendent le genou d'un coup",
        ischios: "replient la jambe pour revenir au cou-de-pied",
        mollets: "tendent le pied",
        fessiers: "gardent la cuisse en-dehors et immobile",
      },
      sens: "« Battement frappé » : un coup de jambe rapide depuis la cheville.",
      depart: "Jambe libre au cou-de-pied, pied souple, main à la barre.",
      etapes: [
        "Place le pied libre contre la cheville de la jambe de terre.",
        "Tends vivement la jambe vers l'avant, le côté ou l'arrière.",
        "Au passage, la demi-pointe frôle et frappe le sol ; le pied finit tendu.",
        "Reviens au cou-de-pied, aussi précisément.",
      ],
      sentir: [
        "Seul le bas de la jambe bouge : le genou reste à sa place et en-dehors.",
        "L'accent est vers l'extérieur, net et énergique.",
        "La jambe de terre reste solide.",
      ],
      erreurs: [
        "La cuisse monte et descend : garde-la immobile.",
        "Le retour est mou : il doit être aussi précis que le départ.",
      ],
    },
    {
      id: "developpe", nom: "Développé", niveau: "intermediaire", famille: "Barre et milieu",
      muscles: {
        quadriceps: "tendent le genou ; devant, ils aident aussi à tenir la jambe en l'air, avec le psoas (un muscle profond qui relie le bas du dos au haut de la cuisse)",
        fessiers: "lèvent la jambe sur le côté et derrière, et gardent l'en-dehors",
        ischios: "aident à lever la jambe derrière",
        abdos: "gardent les hanches à la même hauteur",
        dos: "tiennent le buste grandi",
      },
      sens: "« Développé » : la jambe se déplie lentement en l'air.",
      depart: "5e position, main à la barre.",
      etapes: [
        "Monte le pied libre au cou-de-pied.",
        "Continue le long de la jambe de terre jusqu'au genou (retiré).",
        "Déplie la jambe vers l'avant, le côté ou l'arrière.",
        "Tiens un instant, puis pose la pointe au sol et ferme en 5e.",
      ],
      sentir: [
        "Les hanches restent à la même hauteur.",
        "La jambe de terre est tendue et le buste grandi.",
        "Le mouvement est lent et continu, sans à-coup.",
      ],
      erreurs: [
        "La hanche monte pour lever plus haut : mieux vaut moins haut et bien placé.",
        "Les épaules se crispent : respire.",
      ],
    },
    {
      id: "pirouette", nom: "Pirouette en dehors", niveau: "avance", famille: "Tours",
      muscles: {
        mollets: "tiennent la demi-pointe",
        abdos: "gainent le buste (le rendent solide) pour tourner d'un seul bloc",
        obliques: "aident à lancer et à contrôler le tour",
        fessiers: "gardent l'en-dehors de la jambe de terre et du retiré",
        deltoides: "tiennent les bras arrondis",
      },
      sens: "Un tour sur une jambe, vers le côté de la jambe levée.",
      depart: "4e position, en plié.",
      etapes: [
        "Prépare les bras : l'un arrondi devant, l'autre sur le côté.",
        "Pousse dans le sol et monte sur la demi-pointe de la jambe avant.",
        "Amène aussitôt l'autre pied au genou (retiré) et ferme les bras devant.",
        "Tourne en fixant un point ; la tête part en dernier et revient en premier.",
        "Pose la jambe derrière et termine en plié.",
      ],
      sentir: [
        "Le corps monte d'un seul bloc, bien au-dessus de la jambe de terre.",
        "Les épaules et les hanches tournent ensemble.",
        "L'élan vient du sol et des bras, pas d'un coup d'épaule.",
      ],
      erreurs: [
        "Le buste penche en arrière : garde les côtes au-dessus du bassin.",
        "Vouloir faire plusieurs tours trop tôt : réussis d'abord un seul tour propre.",
      ],
    },
    {
      id: "entrechat-quatre", nom: "Entrechat quatre", niveau: "avance", famille: "Sauts",
      muscles: {
        quadriceps: "poussent pour sauter et amortissent la réception",
        fessiers: "poussent pour sauter et gardent l'en-dehors",
        mollets: "donnent l'impulsion par les pointes et amortissent la réception",
        adducteurs: "croisent et battent les jambes en l'air",
        abdos: "gardent le buste droit en l'air",
      },
      sens: "Un saut battu : les jambes se croisent en l'air et on retombe comme au départ.",
      depart: "5e position, pied droit devant.",
      etapes: [
        "Fais un demi-plié.",
        "Saute bien droit, jambes tendues, en les écartant légèrement.",
        "Bats les jambes en passant le pied droit derrière.",
        "Écarte-les de nouveau et ramène le pied droit devant.",
        "Réceptionne en 5e, en demi-plié.",
      ],
      sentir: [
        "Le battu vient du haut des cuisses, pas seulement des pieds.",
        "Les pointes sont tendues en l'air.",
        "La réception est douce : pointe, plante, puis talon.",
      ],
      erreurs: [
        "Battre avant d'être assez haut : saute d'abord, bats ensuite.",
        "Les genoux se plient en l'air.",
      ],
    },
    {
      id: "grand-jete", nom: "Grand jeté", niveau: "avance", famille: "Sauts",
      muscles: {
        quadriceps: "lancent la jambe avant et amortissent la réception",
        fessiers: "poussent dans le sol et lèvent la jambe arrière",
        mollets: "donnent l'impulsion et amortissent la réception",
        ischios: ["s'étirent sur la jambe avant pendant l'écart", "etire"],
        dos: "tiennent la jambe arrière haute et le buste droit",
        abdos: "évitent de trop cambrer le dos",
      },
      sens: "« Grand jeté » : un grand saut d'une jambe sur l'autre, jambes en grand écart.",
      depart: "Après un élan, par exemple quelques pas courus ou une glissade.",
      etapes: [
        "Prends ton élan.",
        "Lance la jambe avant comme un grand battement.",
        "Pousse fort avec la jambe arrière et ouvre les deux jambes en l'air.",
        "Retombe sur la jambe avant, en pliant le genou, l'autre jambe restant derrière.",
      ],
      sentir: [
        "Le saut monte autant qu'il avance.",
        "Le dos reste haut et le regard loin.",
        "La réception est amortie et silencieuse.",
      ],
      erreurs: [
        "Réception jambe raide : plie toujours pour protéger le genou.",
        "Forcer l'écart sans être échauffée : risque de blessure.",
      ],
    },
  ];

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const aller = (ecran) => document.dispatchEvent(new CustomEvent("aller", { detail: ecran }));
  const exposant = (texte) => texte.replace(/\b1re\b/g, "1<sup>re</sup>").replace(/\b([2-5])e\b/g, "$1<sup>e</sup>");
  const lignes = (liste) => liste.map((l) => `<li>${exposant(l)}</li>`).join("");
  // Muscles : pastille de la couleur du muscle ; un rôle ["…", "etire"] = le muscle s'étire
  const lignesMuscles = (obj) => Object.entries(obj).map(([m, r]) => {
    const [role, etat] = Array.isArray(r) ? r : [r, ""];
    const M = MUSCLES[m];
    return `<li class="${etat}" style="--c:${M.coul}"><strong>${M.nom}</strong> <small>(${M.ou})</small> : ${exposant(role)}</li>`;
  }).join("");

  // Le filtre choisi est gardé d'une visite à l'autre.
  const lireFiltre = () => {
    try {
      const v = localStorage.getItem("niveau");
      return Object.hasOwn(NIVEAUX, v) ? v : "tous";
    } catch { return "tous"; }
  };
  let filtre = lireFiltre();
  let hauteurListe = 0;

  function dessinerListe() {
    const choisis = PAS.filter((p) => filtre === "tous" || p.niveau === filtre);
    $("#liste-pas").innerHTML = choisis.map((p) => `
      <li><button type="button" class="vignette" data-pas="${p.id}">
        <span class="nom">${p.nom}</span>
        <span class="famille">${p.famille}</span>
        <span class="etiquettes">
          <span class="niveau ${p.niveau}">${NIVEAUX[p.niveau]}</span>
          ${p.anime ? '<span class="niveau anime">Animé</span>' : ""}
        </span>
      </button></li>`).join("");
    $("#compte-pas").textContent = `${choisis.length} pas`;
    $$("#filtre button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.niveau === filtre)));
  }

  // depuis : l'écran où revenir avec « retour » (la liste des pas, ou la séance)
  function ouvrir(id, depuis = "pas") {
    const p = PAS.find((x) => x.id === id);
    if (!p) return;
    hauteurListe = depuis === "pas" ? window.scrollY : 0;
    $("#fiche").dataset.origine = depuis;
    $("#retour").textContent = depuis === "seance" ? "‹ Retour à la séance" : "‹ Tous les pas";
    $("#fiche-nom").textContent = p.nom;
    $("#fiche-niveau").textContent = NIVEAUX[p.niveau];
    $("#fiche-niveau").className = `niveau ${p.niveau}`;
    $("#fiche-sens").textContent = p.sens;
    $("#fiche-depart").innerHTML = exposant(p.depart);
    $("#fiche-etapes").innerHTML = lignes(p.etapes);
    $("#fiche-sentir").innerHTML = lignes(p.sentir);
    $("#fiche-erreurs").innerHTML = lignes(p.erreurs);
    $("#fiche-muscles").innerHTML = lignesMuscles(p.muscles || {});
    $("#carte-muscles").hidden = !p.muscles;
    const prudence = p.note || (p.niveau === "avance" ? "Pas avancé : échauffe-toi bien et apprends-le avec un professeur." : "");
    $("#fiche-prudence").innerHTML = exposant(prudence);
    $("#fiche-prudence").hidden = !prudence;
    $("#animation").hidden = !p.anime;
    $("#animation").dataset.pas = p.id;
    history.pushState({ fiche: id }, "");
    aller("fiche");
  }

  $("#liste-pas").addEventListener("click", (e) => {
    const bouton = e.target.closest("[data-pas]");
    if (bouton) ouvrir(bouton.dataset.pas);
  });
  $$("#filtre button").forEach((b) => b.addEventListener("click", () => {
    filtre = b.dataset.niveau;
    try { localStorage.setItem("niveau", filtre); } catch {}
    dessinerListe();
  }));

  // Retour : le bouton de la fiche et le geste « précédent » du téléphone font la même chose.
  $("#retour").addEventListener("click", () => history.back());
  window.addEventListener("popstate", () => {
    if ($("#fiche").hidden) return;
    aller($("#fiche").dataset.origine || "pas");
    window.scrollTo(0, hauteurListe);
  });
  // La séance demande d'ouvrir la fiche d'un pas
  document.addEventListener("voir-pas", (e) => ouvrir(e.detail.id, e.detail.depuis));

  dessinerListe();
})();
