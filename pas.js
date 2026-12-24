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
      id: "releve", nom: "Relevé", niveau: "debutant", famille: "Barre et milieu", anime: true,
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
      id: "battement-tendu", nom: "Battement tendu", niveau: "debutant", famille: "Barre et milieu", anime: true,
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
      id: "rond-de-jambe", nom: "Rond de jambe à terre", niveau: "debutant", famille: "Barre", anime: true,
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
      id: "pas-de-bourree", nom: "Pas de bourrée dessous", niveau: "intermediaire", famille: "Milieu", anime: true,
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
      id: "battement-frappe", nom: "Battement frappé", niveau: "intermediaire", famille: "Barre", anime: true,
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
      id: "developpe", nom: "Développé", niveau: "intermediaire", famille: "Barre et milieu", anime: true,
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
      id: "pirouette", nom: "Pirouette en dehors", niveau: "avance", famille: "Tours", anime: true,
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
      id: "entrechat-quatre", nom: "Entrechat quatre", niveau: "avance", famille: "Sauts", anime: true,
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
      id: "grand-jete", nom: "Grand jeté", niveau: "avance", famille: "Sauts", anime: true,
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
    // ---- Ajoutés en version 16 ----
    {
      id: "grand-plie", nom: "Grand plié", niveau: "intermediaire", famille: "Barre", anime: true,
      muscles: {
        quadriceps: "freinent la longue descente et poussent pour remonter",
        fessiers: "gardent les genoux bien ouverts au-dessus des pieds",
        adducteurs: "rapprochent les cuisses en remontant",
        abdos: "gardent le dos droit et le bassin à sa place",
        mollets: ["s'étirent au fond du plié", "etire"],
      },
      sens: "« Grand plié » : on plie les genoux jusqu'en bas, en laissant les talons se soulever (sauf en 2e).",
      depart: "1re position, une main à la barre, l'autre bras en 2e.",
      etapes: [
        "Commence par un demi-plié, puis continue à descendre : les talons quittent le sol à la fin du demi-plié.",
        "Descends jusqu'à ce que les cuisses soient presque à l'horizontale, le dos bien droit.",
        "Remonte en reposant les talons le plus tôt possible, puis tends les jambes.",
        "En 2e, les talons restent au sol pendant tout le grand plié.",
      ],
      sentir: [
        "Le mouvement est continu, sans s'asseoir en bas.",
        "Les genoux restent au-dessus des pointes de pieds.",
        "La tête reste haute, comme si tu glissais le long d'un mur.",
      ],
      erreurs: [
        "S'écraser en bas du plié : garde de la tenue dans les cuisses.",
        "Pencher le buste en avant pour remonter.",
      ],
    },
    {
      id: "sous-sus", nom: "Sous-sus", niveau: "debutant", famille: "Barre et milieu", anime: true,
      muscles: {
        mollets: "montent et tiennent les demi-pointes",
        adducteurs: "serrent les jambes l'une contre l'autre",
        fessiers: "gardent l'en-dehors",
        abdos: "tiennent le buste bien droit au-dessus des pieds",
      },
      sens: "« Dessous-dessus » : un relevé en 5e où les deux pieds se resserrent l'un contre l'autre.",
      depart: "5e position, en demi-plié, mains à la barre.",
      etapes: [
        "Pars d'un demi-plié en 5e.",
        "Monte sur demi-pointes en rapprochant les pieds sous toi, jambes serrées.",
        "Tiens un instant, les deux pieds comme un seul.",
        "Redescends en demi-plié, en gardant le même pied devant.",
      ],
      sentir: [
        "Les jambes se croisent bien haut, jusqu'en haut des cuisses.",
        "Le poids est au centre, entre les deux pieds.",
      ],
      erreurs: [
        "Les pieds s'écartent en montant : resserre-les sous toi.",
        "Les chevilles tombent vers l'extérieur.",
      ],
    },
    {
      id: "battement-jete", nom: "Battement jeté", niveau: "debutant", famille: "Barre et milieu", anime: true,
      muscles: {
        quadriceps: "gardent les deux genoux tendus",
        mollets: "tendent le pied jusqu'à la pointe",
        fessiers: "gardent l'en-dehors et lancent la jambe",
        adducteurs: "ramènent la jambe en fermant la position",
        abdos: "gardent les hanches immobiles",
      },
      sens: "« Battement jeté » (on dit aussi « dégagé ») : un battement tendu qui quitte le sol, juste un peu.",
      depart: "5e ou 1re position, une main à la barre.",
      etapes: [
        "Glisse le pied comme pour un tendu, en brossant le sol.",
        "Continue : la pointe quitte le sol et s'arrête à hauteur de cheville, environ.",
        "Repose la pointe au sol et reviens en glissant jusqu'à fermer la position.",
      ],
      sentir: [
        "Le pied brosse le sol à l'aller et au retour.",
        "Le mouvement est vif et précis, la jambe s'arrête net en l'air.",
      ],
      erreurs: [
        "Lancer trop haut : la hanche monte avec la jambe.",
        "Plier le genou de la jambe de terre.",
      ],
    },
    {
      id: "retire", nom: "Retiré (passé)", niveau: "debutant", famille: "Barre et milieu", anime: true,
      muscles: {
        fessiers: "gardent le genou ouvert sur le côté",
        quadriceps: "tendent la jambe de terre",
        mollets: "tendent le pied qui monte",
        abdos: "empêchent la hanche de monter",
      },
      sens: "« Retiré » : le pied de la jambe libre vient se poser contre l'autre jambe, sous le genou, genou ouvert. Quand le pied change de côté en passant par là, on dit « passé ».",
      depart: "5e position, une main à la barre.",
      etapes: [
        "Le cou-de-pied : pose d'abord la pointe juste au-dessus de la cheville de la jambe de terre.",
        "Fais glisser la pointe le long de la jambe jusque sous le genou.",
        "Le genou s'ouvre sur le côté, le pied reste tendu.",
        "Redescends par le même chemin et ferme en 5e, devant ou derrière.",
      ],
      sentir: [
        "Les deux hanches restent à la même hauteur.",
        "La jambe de terre est bien tendue et grande.",
      ],
      erreurs: [
        "Le genou part vers l'avant : ouvre-le sur le côté.",
        "Le pied est en « faucille » (tordu vers l'intérieur) : garde-le dans l'alignement de la jambe.",
      ],
    },
    {
      id: "battement-fondu", nom: "Battement fondu", niveau: "intermediaire", famille: "Barre", anime: true,
      muscles: {
        quadriceps: "plient et tendent la jambe de terre en douceur",
        fessiers: "gardent l'en-dehors des deux jambes",
        mollets: "tendent le pied qui s'allonge",
        abdos: "gardent le bassin calme",
      },
      sens: "« Fondu » : la jambe de terre plie en même temps que l'autre se replie, puis les deux se tendent ensemble, comme si elles fondaient.",
      depart: "Pied de travail sur le cou-de-pied, une main à la barre.",
      etapes: [
        "Plie la jambe de terre et ramène le pied de travail sur le cou-de-pied.",
        "Tends les deux jambes en même temps : la jambe libre s'allonge devant, à la seconde ou derrière.",
        "Pour débuter, la pointe finit au sol ; ensuite, un peu en l'air.",
      ],
      sentir: [
        "Les deux jambes arrivent tendues au même moment.",
        "Le mouvement est lié, sans à-coup.",
      ],
      erreurs: [
        "Tendre la jambe libre avant la jambe de terre.",
        "S'asseoir dans la hanche de terre.",
      ],
    },
    {
      id: "grand-battement", nom: "Grand battement", niveau: "debutant", famille: "Barre et milieu", anime: true,
      muscles: {
        quadriceps: "lèvent la jambe devant et gardent les genoux tendus",
        fessiers: "lèvent la jambe derrière et gardent l'en-dehors",
        ischios: ["s'étirent quand la jambe monte devant", "etire"],
        abdos: "gardent le buste droit pendant que la jambe monte",
        dos: "soutiennent le buste, surtout quand la jambe est derrière",
      },
      sens: "« Grand battement » : la jambe tendue est lancée haut, puis redescend en contrôlant.",
      depart: "1re ou 5e position, une main à la barre.",
      etapes: [
        "Passe par le battement tendu.",
        "Lance la jambe vers le haut, d'un coup, genou et pied tendus.",
        "Redescends en freinant, repasse par le tendu et ferme la position.",
      ],
      sentir: [
        "La montée est vive, la descente est contrôlée.",
        "Le buste reste droit et les épaules basses.",
      ],
      erreurs: [
        "Laisser tomber la jambe : elle doit redescendre en douceur.",
        "Se pencher en arrière quand la jambe monte devant.",
      ],
    },
    {
      id: "cambre", nom: "Port de bras cambré", niveau: "intermediaire", famille: "Bras", anime: true,
      muscles: {
        dos: "cambrent le haut du dos et te ramènent",
        abdos: "protègent le bas du dos pendant le cambré",
        deltoides: "portent le bras en couronne",
        ischios: ["s'étirent quand tu te penches en avant", "etire"],
      },
      sens: "« Cambré » : le buste se penche en avant ou en arrière, accompagné par le bras.",
      depart: "5e position, une main à la barre, le bras libre en 2e.",
      etapes: [
        "En avant : monte le bras en couronne, puis penche le buste en avant, dos long, jusqu'où tu peux.",
        "Remonte en déroulant, le bras toujours en couronne.",
        "En arrière : grandis-toi d'abord, puis cambre le haut du dos, le regard vers ta main.",
        "Reviens droite, puis ouvre le bras en 2e.",
      ],
      sentir: [
        "Tu t'allonges vers le haut avant de te pencher.",
        "Le bassin reste au-dessus des pieds.",
      ],
      erreurs: [
        "Plier le bas du dos au lieu du haut.",
        "Laisser partir les hanches vers l'avant quand tu cambres.",
      ],
    },
    {
      id: "temps-lie", nom: "Temps lié", niveau: "intermediaire", famille: "Milieu", anime: true,
      muscles: {
        quadriceps: "plient et poussent pour faire passer le poids",
        fessiers: "gardent l'en-dehors",
        adducteurs: "referment la position",
        abdos: "gardent le buste calme pendant le transfert",
      },
      sens: "« Temps lié » : un enchaînement fluide où le poids passe d'un pied à l'autre, en avant puis sur le côté.",
      depart: "5e position, au milieu, bras en préparatoire.",
      etapes: [
        "Demi-plié en 5e, les bras en 1re.",
        "La jambe de devant glisse en 4e devant, toujours plié.",
        "Fais passer le poids dessus et tends les jambes, l'autre pied pointé derrière, puis ferme en 5e.",
        "Même chose à la seconde : glisse sur le côté, passe le poids par la 2e et referme.",
      ],
      sentir: [
        "Le poids passe sans à-coup, au niveau du bassin.",
        "Les bras et la tête accompagnent tout le mouvement.",
      ],
      erreurs: [
        "Monter et descendre pendant le transfert : reste à la même hauteur.",
        "Oublier le plié au départ.",
      ],
    },
    {
      id: "arabesque", nom: "Arabesque", niveau: "intermediaire", famille: "Milieu", anime: true,
      muscles: {
        fessiers: "lèvent la jambe derrière",
        dos: "soutiennent le buste et la jambe",
        ischios: "aident à lever la jambe arrière",
        abdos: "évitent de trop cambrer le bas du dos",
        quadriceps: "tendent la jambe de terre",
      },
      sens: "« Arabesque » : une pose sur une jambe, l'autre tendue derrière, le corps allongé de la main à la pointe du pied.",
      depart: "5e position, au milieu ou une main à la barre.",
      etapes: [
        "Fais un tendu derrière.",
        "Lève la jambe tendue derrière toi, le genou et le pied tournés vers l'extérieur.",
        "Le buste reste haut et vient juste un peu en avant quand la jambe monte.",
        "Un bras en avant, l'autre sur le côté, le regard au loin.",
      ],
      sentir: [
        "Une longue ligne du bout des doigts au bout du pied.",
        "La jambe de terre est bien tendue et le poids dessus.",
      ],
      erreurs: [
        "Ouvrir la hanche de la jambe levée vers le plafond : garde le bassin le plus droit possible.",
        "Plier le genou de la jambe levée.",
      ],
    },
    {
      id: "balance", nom: "Balancé", niveau: "intermediaire", famille: "Milieu", anime: true,
      muscles: {
        quadriceps: "plient et amortissent chaque pas",
        mollets: "montent sur demi-pointes",
        obliques: "font balancer le buste",
        abdos: "gardent le centre stable",
      },
      sens: "« Balancé » : un pas de valse qui se balance d'un côté à l'autre, sur trois temps.",
      depart: "5e position, au milieu.",
      etapes: [
        "Temps 1 : un pas sur le côté en demi-plié.",
        "Temps 2 : l'autre pied vient derrière, sur demi-pointe.",
        "Temps 3 : reviens sur le premier pied, en demi-plié.",
        "Recommence de l'autre côté, en laissant le buste et les bras suivre.",
      ],
      sentir: [
        "Le premier temps est plus grand, les deux suivants plus petits.",
        "Le haut du corps accompagne le balancement.",
      ],
      erreurs: [
        "Rester raide : laisse le buste et la tête danser.",
        "Faire trois pas de même taille.",
      ],
    },
    {
      id: "saute", nom: "Sauté (temps levé)", niveau: "debutant", famille: "Sauts", anime: true,
      muscles: {
        mollets: "donnent l'impulsion et amortissent la réception",
        quadriceps: "poussent dans le sol et plient à la réception",
        fessiers: "gardent l'en-dehors en l'air",
        abdos: "gardent le buste droit",
      },
      sens: "« Sauté » : un petit saut sur place, en gardant la même position des pieds.",
      depart: "1re position, demi-plié.",
      etapes: [
        "Pars du demi-plié et pousse le sol avec tout le pied.",
        "En l'air, tends les jambes et les pieds.",
        "Retombe en déroulant : pointes, demi-pointes, puis talons, et finis en demi-plié.",
      ],
      sentir: [
        "Le saut part du plié, pas du haut du corps.",
        "La réception est douce et silencieuse.",
      ],
      erreurs: [
        "Retomber jambes tendues : plie toujours pour protéger tes genoux.",
        "Garder les talons levés entre deux sauts.",
      ],
      note: "Saute sur un sol qui amortit un peu (parquet, tapis fin), jamais sur du carrelage, et arrête-toi dès que tu fatigues.",
    },
    {
      id: "changement", nom: "Changement de pieds", niveau: "debutant", famille: "Sauts", anime: true,
      muscles: {
        mollets: "donnent l'impulsion et amortissent",
        quadriceps: "poussent et plient",
        adducteurs: "serrent les jambes en l'air",
        fessiers: "gardent l'en-dehors",
      },
      sens: "« Changement » : un saut en 5e où le pied de devant passe derrière, en l'air.",
      depart: "5e position, demi-plié.",
      etapes: [
        "Demi-plié en 5e.",
        "Saute en tendant les jambes, serrées l'une contre l'autre.",
        "En l'air, échange les pieds : celui de devant passe derrière.",
        "Retombe en 5e en demi-plié, l'autre pied devant.",
      ],
      sentir: [
        "Les jambes restent serrées en l'air.",
        "Le changement se fait au dernier moment, pas en écartant les jambes.",
      ],
      erreurs: [
        "Ouvrir les jambes en l'air.",
        "Atterrir en 1re ou en 3e au lieu de la 5e.",
      ],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "echappe-saute", nom: "Échappé sauté", niveau: "intermediaire", famille: "Sauts", anime: true,
      muscles: {
        mollets: "donnent l'impulsion et amortissent",
        quadriceps: "poussent et amortissent en 2e",
        adducteurs: "referment les jambes en 5e",
        fessiers: "gardent l'en-dehors",
      },
      sens: "« Échappé » : les jambes « s'échappent » de la 5e vers la 2e en sautant, puis se referment.",
      depart: "5e position, demi-plié.",
      etapes: [
        "Saute depuis la 5e et ouvre les jambes en l'air.",
        "Retombe en 2e, en demi-plié.",
        "Saute de nouveau et referme en 5e, souvent en changeant de pied.",
      ],
      sentir: [
        "Les jambes s'ouvrent à la même largeur à chaque fois.",
        "Le buste reste immobile au-dessus des jambes.",
      ],
      erreurs: [
        "Ouvrir trop large : les genoux ne sont plus au-dessus des pieds.",
        "Retomber jambes tendues.",
      ],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "glissade", nom: "Glissade", niveau: "intermediaire", famille: "Sauts", anime: true,
      muscles: {
        quadriceps: "plient et poussent",
        mollets: "tendent les pieds et amortissent",
        adducteurs: "referment la 5e",
        fessiers: "gardent l'en-dehors",
      },
      sens: "« Glissade » : un petit pas glissé et sauté sur le côté, qui sert souvent d'élan pour un autre saut.",
      depart: "5e position, demi-plié.",
      etapes: [
        "La jambe de derrière glisse sur le côté, pointe tendue.",
        "Pousse avec l'autre jambe : les deux jambes sont tendues un instant, près du sol.",
        "Atterris sur la première jambe en plié, l'autre glisse pour fermer en 5e devant.",
      ],
      sentir: [
        "Le mouvement est rasant, presque collé au sol.",
        "Les pieds sont tendus pendant le passage.",
      ],
      erreurs: [
        "Sauter trop haut : la glissade reste basse.",
        "Oublier de refermer en 5e.",
      ],
    },
    {
      id: "assemble", nom: "Assemblé", niveau: "intermediaire", famille: "Sauts", anime: true,
      muscles: {
        quadriceps: "poussent et amortissent",
        fessiers: "lancent la jambe et gardent l'en-dehors",
        adducteurs: "rassemblent les jambes en l'air",
        mollets: "tendent les pieds et amortissent",
      },
      sens: "« Assemblé » : on lance une jambe, on saute, et les deux jambes se rassemblent en l'air avant de retomber en 5e.",
      depart: "5e position, demi-plié.",
      etapes: [
        "La jambe de derrière glisse sur le côté et quitte le sol, comme un jeté.",
        "Pousse avec l'autre jambe pour sauter.",
        "En l'air, ramène les deux jambes l'une contre l'autre, tendues.",
        "Retombe sur les deux pieds en 5e, en demi-plié.",
      ],
      sentir: [
        "Les deux pieds touchent le sol en même temps.",
        "Les jambes se rejoignent bien en l'air, pas au sol.",
      ],
      erreurs: [
        "Retomber un pied après l'autre.",
        "Plier la jambe lancée.",
      ],
    },
    {
      id: "attitude", nom: "Attitude", niveau: "intermediaire", famille: "Milieu", anime: true,
      muscles: { fessiers: "lèvent la jambe et gardent le genou ouvert", dos: "gardent le buste haut", abdos: "protègent le bas du dos", quadriceps: "tendent la jambe de terre" },
      sens: "« Attitude » : une pose sur une jambe, l'autre levée derrière avec le genou plié.",
      depart: "5e position, au milieu ou une main à la barre.",
      etapes: ["Fais un tendu derrière.", "Lève la jambe derrière toi en pliant le genou, à peu près à angle droit.", "Monte un bras en couronne et ouvre l'autre sur le côté.", "Redescends en passant par le tendu et ferme en 5e."],
      sentir: ["Le genou reste ouvert et aussi haut que le pied, ou plus haut.", "Le buste reste long et fier."],
      erreurs: ["Laisser tomber le genou.", "Ouvrir tout le bassin pour monter plus haut."],
    },
    {
      id: "soubresaut", nom: "Soubresaut", niveau: "debutant", famille: "Sauts", anime: true,
      muscles: { mollets: "donnent l'impulsion et amortissent", quadriceps: "poussent et plient", adducteurs: "serrent les jambes en l'air" },
      sens: "« Soubresaut » : un petit saut en 5e, sans changer de pied.",
      depart: "5e position, demi-plié.",
      etapes: ["Demi-plié en 5e.", "Saute en serrant les jambes, comme un seul pied.", "Retombe en 5e, le même pied devant, en demi-plié."],
      sentir: ["Les jambes restent collées en l'air.", "La réception est douce."],
      erreurs: ["Changer de pied par réflexe.", "Retomber jambes tendues."],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "pas-de-chat", nom: "Pas de chat", niveau: "intermediaire", famille: "Sauts", anime: true,
      muscles: { mollets: "donnent l'impulsion et amortissent", fessiers: "gardent les genoux ouverts", quadriceps: "montent les genoux et amortissent", abdos: "tiennent le buste droit" },
      sens: "« Pas de chat » : un saut léger sur le côté, où les pieds montent l'un après l'autre, comme un chat.",
      depart: "5e position, demi-plié.",
      etapes: ["Monte le pied de derrière au retiré.", "Pousse sur l'autre jambe et saute : son pied monte à son tour.", "Un instant, les deux genoux sont pliés et ouverts en l'air.", "Retombe un pied puis l'autre, en 5e, en demi-plié."],
      sentir: ["Le saut avance sur le côté.", "Les genoux s'ouvrent bien."],
      erreurs: ["Lancer les pieds vers l'arrière.", "Retomber lourdement."],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "sissonne", nom: "Sissonne", niveau: "intermediaire", famille: "Sauts", anime: true,
      muscles: { mollets: "donnent l'impulsion et amortissent", quadriceps: "poussent et amortissent", fessiers: "ouvrent les jambes en l'air", abdos: "gardent le buste droit" },
      sens: "« Sissonne » : un saut parti de deux pieds, où les jambes s'ouvrent en l'air, et qui retombe d'abord sur une jambe.",
      depart: "5e position, demi-plié.",
      etapes: ["Demi-plié en 5e.", "Saute des deux pieds et ouvre les jambes, une devant et une derrière.", "Retombe sur la jambe de devant en plié.", "Referme l'autre jambe en 5e."],
      sentir: ["La poussée vient des deux pieds.", "Les jambes sont tendues en l'air."],
      erreurs: ["Ne pousser que sur une jambe.", "Oublier de refermer."],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "chasse", nom: "Chassé", niveau: "debutant", famille: "Sauts", anime: true,
      muscles: { mollets: "donnent l'impulsion et amortissent", quadriceps: "poussent et plient", adducteurs: "rassemblent les jambes en l'air" },
      sens: "« Chassé » : un pied avance et l'autre vient le « chasser » en l'air.",
      depart: "5e position, demi-plié.",
      etapes: ["Le pied de devant glisse en 4e devant.", "Pousse le sol et saute : l'autre jambe vient se coller derrière.", "Les deux jambes sont serrées et tendues en l'air.", "Retombe sur la jambe de derrière, puis l'avant repart."],
      sentir: ["Le mouvement avance, fluide.", "Les jambes se rejoignent en l'air."],
      erreurs: ["Faire un simple pas sans saut.", "Pencher le buste en avant."],
      note: "Saute sur un sol qui amortit un peu, jamais sur du carrelage.",
    },
    {
      id: "reverence", nom: "Révérence", niveau: "debutant", famille: "Bases", anime: true,
      muscles: { quadriceps: "freinent le plié", fessiers: "gardent l'en-dehors", dos: "gardent le dos long quand la tête s'incline" },
      sens: "« Révérence » : le salut à la fin du cours, pour remercier le professeur et le pianiste.",
      depart: "1re position, bras en position préparatoire.",
      etapes: ["Ouvre les bras en 2e.", "Glisse un pied sur le côté et passe le poids dessus.", "Croise l'autre pied derrière, sur la pointe.", "Plie doucement les genoux et incline la tête.", "Redresse-toi et reviens en 1re."],
      sentir: ["C'est un moment calme et élégant.", "Le sourire et le regard comptent."],
      erreurs: ["Se dépêcher.", "Casser le dos en avant."],
      note: "Chaque école a sa révérence : suis celle de ton professeur.",
    },
  ];

  // Langues : les noms des pas restent en français ; tout le reste est traduit (voir i18n.js)
  I18N.tous(NIVEAUX);
  I18N.deep(PAS, ["nom", "famille", "sens", "depart", "etapes", "sentir", "erreurs", "note", "muscles"]);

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

  // Favoris et recherche (gardés sur le téléphone)
  const lireFavoris = () => { try { const v = JSON.parse(localStorage.getItem("pas-favoris")); return Array.isArray(v) ? v : []; } catch { return []; } };
  let favoris = lireFavoris();
  const ecrireFavoris = () => { try { localStorage.setItem("pas-favoris", JSON.stringify(favoris)); } catch {} };
  let seulementFavoris = false, recherche = "";
  // Sans accents ni majuscules, pour que « plie » trouve « Plié »
  const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function dessinerListe() {
    const q = simple(recherche.trim());
    const choisis = PAS.filter((p) => (filtre === "tous" || p.niveau === filtre)
      && (!seulementFavoris || favoris.includes(p.id))
      && (!q || simple(`${p.nom} ${p.famille} ${p.sens}`).includes(q)));
    $("#liste-pas").innerHTML = choisis.map((p) => `
      <li class="ligne-pas"><button type="button" class="vignette" data-pas="${p.id}">
        <span class="nom">${p.nom}</span>
        <span class="famille">${p.famille}</span>
        <span class="etiquettes">
          <span class="niveau ${p.niveau}">${NIVEAUX[p.niveau]}</span>
        </span>
      </button><button type="button" class="coeur" data-coeur="${p.id}" aria-pressed="${favoris.includes(p.id)}" aria-label="${t(favoris.includes(p.id) ? "Retirer des favoris : {nom}" : "Ajouter aux favoris : {nom}", { nom: p.nom })}">♥</button></li>`).join("");
    $("#compte-pas").textContent = choisis.length
      ? t("{n} pas", { n: choisis.length })
      : seulementFavoris && !favoris.length ? "Pas encore de favori : touche le cœur d'un pas pour le retrouver ici." : "Aucun pas ne correspond.";
    $$("#filtre button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.niveau === filtre)));
    $("#filtre-favoris").setAttribute("aria-pressed", String(seulementFavoris));
  }
  function basculerFavori(id) {
    favoris = favoris.includes(id) ? favoris.filter((x) => x !== id) : [...favoris, id];
    ecrireFavoris();
    dessinerListe();
    majCoeurFiche();
  }
  function majCoeurFiche() {
    const id = $("#animation").dataset.pas, oui = favoris.includes(id);
    const b = $("#fiche-coeur");
    b.setAttribute("aria-pressed", String(oui));
    b.setAttribute("aria-label", oui ? "Retirer des favoris" : "Ajouter aux favoris");
  }

  const surIphone = navigator.standalone === true;
  // depuis : l'écran où revenir avec « retour » (la liste des pas, ou la séance)
  function ouvrir(id, depuis = "pas") {
    const p = PAS.find((x) => x.id === id);
    if (!p) return;
    hauteurListe = depuis === "pas" ? window.scrollY : 0;
    $("#fiche").dataset.origine = depuis;
    $("#retour").textContent = { seance: "‹ Retour à la séance", accueil: "‹ Retour à l'accueil", vocabulaire: "‹ Retour au vocabulaire", devine: "‹ Retour au quiz" }[depuis] || "‹ Tous les pas";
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
    const prudence = p.note || (p.niveau === "avance" ? t("Pas avancé : échauffe-toi bien et apprends-le avec un professeur.") : "");
    $("#fiche-prudence").innerHTML = exposant(prudence);
    $("#fiche-prudence").hidden = !prudence;
    $("#animation").hidden = !p.anime;
    $("#animation").dataset.pas = p.id;
    majCoeurFiche();
    if (!surIphone) history.pushState({ fiche: id }, "");
    aller("fiche");
  }

  $("#liste-pas").addEventListener("click", (e) => {
    const coeur = e.target.closest("[data-coeur]");
    if (coeur) { basculerFavori(coeur.dataset.coeur); return; }
    const bouton = e.target.closest("[data-pas]");
    if (bouton) ouvrir(bouton.dataset.pas);
  });
  $("#fiche-coeur").addEventListener("click", () => basculerFavori($("#animation").dataset.pas));
  $("#filtre-favoris").addEventListener("click", () => { seulementFavoris = !seulementFavoris; dessinerListe(); });
  $("#recherche-pas").addEventListener("input", (e) => { recherche = e.target.value; dessinerListe(); });
  $$("#filtre button").forEach((b) => b.addEventListener("click", () => {
    filtre = b.dataset.niveau;
    try { localStorage.setItem("niveau", filtre); } catch {}
    dessinerListe();
  }));

  // Retour : le bouton de la fiche et le geste « précédent » du téléphone font la même chose.
  // Appli installée sur iPhone : pas d'historique, sinon le geste d'iOS et le nôtre (glisse.js) feraient deux retours.
  const quitterFiche = () => {
    if ($("#fiche").hidden) return;
    aller($("#fiche").dataset.origine || "pas");
    window.scrollTo(0, hauteurListe);
  };
  $("#retour").addEventListener("click", () => (surIphone ? quitterFiche() : history.back()));
  window.addEventListener("popstate", quitterFiche);
  // La séance demande d'ouvrir la fiche d'un pas
  document.addEventListener("voir-pas", (e) => ouvrir(e.detail.id, e.detail.depuis));

  // Pour le vocabulaire, le quiz et le pas du jour
  window.PLIE_PAS = { PAS, NIVEAUX, ouvrir, simple };
  dessinerListe();
})();
