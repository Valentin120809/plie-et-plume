// Plié et Plume : le catalogue des exercices et les séances toutes prêtes (chargé avant seance.js)
// - CATALOGUE : chaque exercice, rangé dans l'ordre d'un cours (échauffement, barre, milieu, sauts, étirements).
//   cotes: true = à faire jambe droite puis jambe gauche (« {main} » = la main posée à la barre).
//   morceau2 / tempo2 : la musique du 2e côté (pour varier). annonces : ce que la voix annonce avant chaque phrase
//   de 8 temps (une case par phrase, "" = rien), par exemple « devant », « à la seconde », « derrière ».
//   niveau : 1 débutant, 2 intermédiaire, 3 avancé. barre: true = il faut une barre (ou une chaise). saut: true = on saute.
// - SEANCES_PRETES : les séances toutes prêtes = une liste de { ex: id du catalogue, duree?, cote? }.
//   Sans `cote`, un exercice à deux côtés est ajouté jambe droite puis jambe gauche.
// - QUESTIONNAIRE (creerSeanceQCM) : fabrique une séance à partir des réponses.
(() => {
  const CROIX = ["devant", "à la seconde", "derrière", "à la seconde"];
  const FAMILLES = {
    echauffement: "Échauffement", pieds: "Pieds et chevilles", barre: "Barre", bras: "Bras et port de bras",
    milieu: "Milieu", sauts: "Petits sauts", tours: "Équilibres et tours", force: "Force des jambes", etirements: "Étirements et retour au calme",
  };
  const C = [
    // ---- Échauffement ----
    { id: "echauffement", nom: "Échauffement", famille: "echauffement", niveau: 1, position: "Sans barre", duree: 120, scene: "positions-bras",
      mesure: "4/4", tempo: 72, morceau: "canon", compter: false,
      consignes: [
        "Marche sur place en déroulant bien les pieds.",
        "Fais rouler tes épaules vers l'arrière, puis penche doucement la tête à droite et à gauche.",
        "Fais de petits cercles avec chaque cheville.",
      ] },
    { id: "demi-plies-milieu", nom: "Demi-pliés au milieu", famille: "echauffement", niveau: 1, position: "Sans barre, bras en 2e", duree: 80,
      pas: "demi-plie", mesure: "4/4", tempo: 60, morceau: "bach",
      consignes: ["Demi-pliés en 1re puis en 2e, sans te tenir.", "Le poids reste au milieu des deux pieds.",
        "Les genoux s'ouvrent au-dessus des pointes de pieds, les talons restent au sol."] },
    { id: "pieds-flex", nom: "Pointes et flex", famille: "pieds", niveau: 1, position: "Assise au sol, jambes tendues devant", duree: 75, scene: "pointes-flex",
      mesure: "4/4", tempo: 72, morceau: "hymne", annonces: ["les deux pieds", "", "un pied après l'autre", ""],
      consignes: [
        "Tends les pieds jusqu'au bout des orteils (2 temps), puis ramène-les en flex, orteils vers toi (2 temps).",
        "Après deux phrases, alterne : un pied tendu pendant que l'autre est en flex.",
        "Le dos reste droit et les genoux tendus, sans les bloquer.",
      ] },
    // ---- Barre ----
    { id: "demi-plies", nom: "Demi-pliés", famille: "barre", niveau: 1, barre: true, position: "Face à la barre, deux mains posées", duree: 90,
      pas: "demi-plie", mesure: "4/4", tempo: 60, morceau: "bach", annonces: ["en première", "", "en deuxième", ""],
      consignes: [
        "En 1re : 4 demi-pliés, en descendant sur 2 temps et en remontant sur 2 temps.",
        "Passe en 2e et fais-en 4 de plus.",
        "Les genoux s'ouvrent au-dessus des pointes de pieds, les talons restent au sol.",
      ] },
    { id: "plies", nom: "Pliés (demi et grand)", famille: "barre", niveau: 2, barre: true, position: "Main gauche à la barre", duree: 120,
      pas: "grand-plie", mesure: "4/4", tempo: 60, morceau: "bach", annonces: ["en première", "", "en deuxième", "", "en cinquième", ""],
      consignes: [
        "Dans chaque position : 2 demi-pliés (4 temps chacun), puis 1 grand plié (8 temps).",
        "1re, puis 2e, puis 5e. En 2e, les talons restent au sol même dans le grand plié.",
        "Le bras libre accompagne : il descend quand tu plies, remonte en 2e quand tu te relèves.",
      ] },
    { id: "releves", nom: "Relevés", famille: "barre", niveau: 1, barre: true, position: "Face à la barre, deux mains posées", duree: 60,
      pas: "releve", mesure: "4/4", tempo: 72, morceau: "hymne",
      consignes: [
        "En 1re : un demi-plié, puis monte sur demi-pointes en tendant les jambes.",
        "Redescends en retenant les talons. 8 fois.",
        "Les chevilles restent bien au-dessus des orteils.",
      ] },
    { id: "sous-sus", nom: "Sous-sus", famille: "pieds", niveau: 1, barre: true, position: "Face à la barre, en 5e", duree: 60,
      pas: "sous-sus", mesure: "4/4", tempo: 72, morceau: "hymne",
      consignes: [
        "Demi-plié en 5e (2 temps), puis monte sur demi-pointes en serrant les jambes l'une contre l'autre (2 temps).",
        "Tiens 2 temps, bien grandie, puis redescends en demi-plié (2 temps). 8 fois.",
        "Les deux pieds se rejoignent sous toi comme s'ils n'en faisaient plus qu'un.",
      ] },
    { id: "tendus", nom: "Battements tendus", famille: "barre", niveau: 1, barre: true, cotes: true, position: "Main {main} à la barre", duree: 90,
      pas: "battement-tendu", mesure: "2/4", tempo: 92, morceau: "fee", tempo2: 96, morceau2: "schubert", annonces: CROIX,
      consignes: [
        "Pars de la 1re, le poids sur la jambe de terre.",
        "En croix : 4 devant, 4 à la seconde (sur le côté), 4 derrière, 4 à la seconde.",
        "Les deux genoux restent tendus, les hanches ne bougent pas.",
      ] },
    { id: "jetes", nom: "Battements jetés", famille: "barre", niveau: 1, barre: true, cotes: true, position: "Main {main} à la barre, en 5e (ou en 1re)", duree: 75,
      pas: "battement-jete", mesure: "2/4", tempo: 104, morceau: "soldats", tempo2: 104, morceau2: "allegretto", annonces: CROIX,
      consignes: [
        "Comme un tendu, mais la pointe quitte le sol, juste un peu (à hauteur de cheville).",
        "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde.",
        "Le pied sort vite et revient fermer net la position, genoux tendus.",
      ] },
    { id: "ronds", nom: "Ronds de jambe à terre", famille: "barre", niveau: 1, barre: true, cotes: true, position: "Main {main} à la barre", duree: 75,
      pas: "rond-de-jambe", mesure: "3/4", tempo: 120, morceau: "valse", tempo2: 120, morceau2: "menuet", annonces: ["en dehors", "en dedans"],
      consignes: [
        "En dehors : la pointe dessine un demi-cercle devant, côté, derrière, puis revient en 1re. Un rond par mesure, 8 de suite.",
        "En dedans, dans l'autre sens : derrière, côté, devant. 8 de suite.",
        "Le bassin reste immobile, la pointe ne quitte pas le sol.",
      ] },
    { id: "cou-de-pied", nom: "Cou-de-pied et retiré", famille: "barre", niveau: 1, barre: true, cotes: true, position: "Main {main} à la barre, en 5e", duree: 60,
      pas: "retire", mesure: "4/4", tempo: 72, morceau: "hymne", tempo2: 66, morceau2: "canon", annonces: ["cou-de-pied", "retiré"],
      consignes: [
        "Pose le pied de travail sur le cou-de-pied, juste au-dessus de la cheville (2 temps), puis referme en 5e (2 temps). 2 fois.",
        "Puis fais glisser la pointe le long de la jambe jusqu'au retiré, sous le genou (2 temps), et redescends en 5e (2 temps). 2 fois.",
        "Le genou reste ouvert sur le côté, la hanche ne monte pas.",
      ] },
    { id: "fondus", nom: "Battements fondus", famille: "barre", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre", duree: 90,
      pas: "battement-fondu", mesure: "3/4", tempo: 72, morceau: "berceuse", tempo2: 72, morceau2: "janvier", annonces: CROIX,
      consignes: [
        "La jambe de terre plie pendant que l'autre pied vient sur le cou-de-pied (1 mesure).",
        "Les deux jambes se tendent ensemble, la jambe libre s'allonge à terre ou un peu en l'air (1 mesure).",
        "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde. Tout est fondu, sans à-coup.",
      ] },
    { id: "frappes", nom: "Battements frappés", famille: "barre", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre, pied flex sur le cou-de-pied", duree: 60,
      pas: "battement-frappe", mesure: "2/4", tempo: 104, morceau: "napolitaine", tempo2: 104, morceau2: "soldats", annonces: CROIX,
      consignes: [
        "Depuis le cou-de-pied, frappe la jambe vers l'extérieur : la pointe effleure le sol et finit tendue, juste au-dessus.",
        "Reviens sur le cou-de-pied. En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde.",
        "Seul le bas de la jambe bouge : le genou reste à sa place.",
      ] },
    { id: "developpes", nom: "Développés (adage)", famille: "barre", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre, en 5e", duree: 90,
      pas: "developpe", mesure: "3/4", tempo: 72, morceau: "chopin", tempo2: 76, morceau2: "gymnopedie", annonces: CROIX,
      consignes: [
        "Un développé par direction, sur 8 temps : 2 pour monter au retiré, 2 pour déplier la jambe, 2 pour tenir, 2 pour redescendre et fermer en 5e.",
        "En croix : devant, à la seconde, derrière, à la seconde.",
        "Ne monte pas plus haut que ce que tu tiens sans tordre les hanches.",
      ] },
    { id: "grands-battements", nom: "Grands battements", famille: "barre", niveau: 1, barre: true, cotes: true, position: "Main {main} à la barre", duree: 60,
      pas: "grand-battement", mesure: "2/4", tempo: 100, morceau: "soldats", tempo2: 100, morceau2: "napolitaine", annonces: CROIX,
      consignes: [
        "La jambe passe par le tendu, monte haut d'un coup, puis redescend en contrôlant et repasse par le tendu.",
        "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde (2 temps chacun).",
        "Le buste reste droit : c'est la jambe qui monte, pas le dos qui se penche.",
      ] },
    // ---- Bras ----
    { id: "port-de-bras", nom: "Port de bras", famille: "bras", niveau: 1, position: "Sans barre, pieds en 1re", duree: 60,
      pas: "positions-bras", mesure: "3/4", tempo: 72, morceau: "chopin",
      consignes: [
        "Préparatoire, 1re, couronne, 2e, puis retour en préparatoire, lentement.",
        "4 fois, en suivant tes mains du regard.",
        "Épaules basses, cou long.",
      ] },
    { id: "cambre", nom: "Port de bras et cambré", famille: "bras", niveau: 2, barre: true, position: "Main gauche à la barre, en 5e", duree: 75,
      pas: "cambre", mesure: "3/4", tempo: 72, morceau: "mozart", annonces: ["en avant", "en arrière"],
      consignes: [
        "En avant : le bras libre monte en couronne et le buste se penche vers l'avant, dos long, sur 4 temps ; remonte sur 4 temps.",
        "En arrière : grandis-toi d'abord, puis cambre le haut du dos, le regard vers la main, sur 4 temps ; reviens sur 4 temps.",
        "Ne te tasse jamais dans le bas du dos : tu t'allonges vers le haut avant de te pencher.",
      ] },
    { id: "epaulements", nom: "Épaulements", famille: "bras", niveau: 1, position: "Au milieu, en 5e, pied droit devant", duree: 75,
      pas: "epaulements", mesure: "3/4", tempo: 84, morceau: "menuet", annonces: ["croisé", "effacé"],
      consignes: [
        "Croisé : tourne-toi vers ta diagonale gauche, tête vers l'épaule droite. Tiens une phrase, avec un port de bras doux.",
        "Effacé : tourne-toi vers ta diagonale droite, tête vers l'épaule gauche. Tiens une phrase.",
        "Change de pied devant à mi-chemin pour faire les deux côtés.",
      ] },
    // ---- Milieu ----
    { id: "tendus-milieu", nom: "Tendus au milieu", famille: "milieu", niveau: 2, cotes: true, position: "Au milieu, en 5e, en croisé", duree: 60,
      pas: "battement-tendu", mesure: "2/4", tempo: 92, morceau: "fee", tempo2: 88, morceau2: "russe", annonces: CROIX,
      consignes: [
        "Sans barre : le poids bien sur la jambe de terre, les bras en 2e.",
        "En croix : 4 devant, 4 à la seconde, 4 derrière, 4 à la seconde.",
        "Garde ton axe : imagine un fil qui te tire vers le plafond.",
      ] },
    { id: "temps-lie", nom: "Temps lié", famille: "milieu", niveau: 2, position: "Au milieu, en 5e, pied droit devant", duree: 90,
      pas: "temps-lie", mesure: "4/4", tempo: 60, morceau: "bach", annonces: ["en avant", "à la seconde"],
      consignes: [
        "En avant : demi-plié, le pied glisse en 4e devant, transfère le poids dessus et referme en 5e. Puis de l'autre côté.",
        "À la seconde : même chose sur le côté, en passant par la 2e.",
        "Les bras suivent : 1re pendant le plié, puis ils s'ouvrent quand le poids passe.",
      ] },
    { id: "adage-milieu", nom: "Petit adage", famille: "milieu", niveau: 2, position: "Au milieu, en 5e", duree: 90,
      pas: "arabesque", mesure: "3/4", tempo: 76, morceau: "gymnopedie",
      consignes: [
        "Développé devant (8 temps), referme en 5e.",
        "Tendu derrière, puis lève doucement la jambe en arabesque, bras en avant (8 temps).",
        "Change de côté. Respire et prends ton temps, la hauteur n'a pas d'importance.",
      ] },
    { id: "pas-de-bourree", nom: "Pas de bourrée", famille: "milieu", niveau: 2, position: "Au milieu, en 5e", duree: 60,
      pas: "pas-de-bourree", mesure: "2/4", tempo: 96, morceau: "allegretto", annonces: ["à droite", "à gauche"],
      consignes: [
        "Pas de bourrée dessous : derrière, à côté, devant, en finissant en demi-plié.",
        "Une phrase en partant à droite, une phrase en partant à gauche.",
        "Petits pas sur demi-pointes, les jambes bien serrées.",
      ] },
    { id: "balances", nom: "Balancés", famille: "milieu", niveau: 2, position: "Au milieu, en 5e", duree: 60,
      pas: "balance", mesure: "3/4", tempo: 120, morceau: "valse",
      consignes: [
        "Un balancé par mesure : un pas sur le côté en plié, puis deux petits pas sur demi-pointes, comme une valse.",
        "À droite, puis à gauche, en laissant le buste et les bras se balancer.",
        "Légère et souriante : c'est un pas qui danse.",
      ] },
    // ---- Équilibres et tours ----
    { id: "equilibre", nom: "Équilibre en retiré", famille: "tours", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre, en 5e", duree: 60,
      pas: "retire", mesure: "4/4", tempo: 66, morceau: "canon",
      consignes: [
        "Demi-plié, puis monte en relevé avec la jambe libre au retiré.",
        "Lâche la barre et tiens 4 temps, bras en 1re, puis redescends en 5e.",
        "Le ventre et les fessiers serrés, le regard droit devant sur un point fixe.",
      ] },
    { id: "pirouette-prep", nom: "Préparation de pirouette", famille: "tours", niveau: 3, cotes: true, cotesNoms: ["vers la droite", "vers la gauche"],
      position: "Au milieu, en 4e de préparation", duree: 75, pas: "pirouette", mesure: "3/4", tempo: 100, morceau: "valse",
      consignes: [
        "Depuis la 4e en plié, monte en relevé retiré sans tourner et tiens 2 temps.",
        "Puis un quart de tour, puis un demi-tour, puis une pirouette simple. Finis en 4e ou en 5e.",
        "Le regard : fixe un point, puis la tête tourne vite pour le retrouver.",
      ] },
    // ---- Petits sauts ----
    { id: "sautes", nom: "Sautés", famille: "sauts", niveau: 1, saut: true, position: "Au milieu (ou une main posée)", duree: 60,
      pas: "saute", mesure: "2/4", tempo: 96, morceau: "cavalier", annonces: ["en première", "", "en deuxième", ""],
      consignes: [
        "Un sauté tous les 2 temps : demi-plié, saute en tendant les jambes et les pieds, retombe en demi-plié.",
        "8 en 1re, puis 8 en 2e. Repose-toi si tu fatigues.",
        "Retombe en douceur, en déroulant les pieds : pointes, puis talons.",
      ] },
    { id: "changements", nom: "Changements de pieds", famille: "sauts", niveau: 1, saut: true, position: "Au milieu, en 5e", duree: 60,
      pas: "changement", mesure: "2/4", tempo: 96, morceau: "nikya",
      consignes: [
        "Demi-plié en 5e, saute en tendant bien les jambes, et change de pied devant en l'air.",
        "Un changement tous les 2 temps, 8 de suite, puis une petite pause.",
        "Les talons se posent à chaque fois, sans rebondir sur les pointes.",
      ] },
    { id: "echappes", nom: "Échappés sautés", famille: "sauts", niveau: 2, saut: true, position: "Au milieu, en 5e", duree: 60,
      pas: "echappe-saute", mesure: "2/4", tempo: 100, morceau: "fevrier",
      consignes: [
        "Demi-plié en 5e, saute et atterris en 2e en plié (2 temps).",
        "Saute de nouveau et referme en 5e, en changeant de pied (2 temps).",
        "8 échappés, puis repose-toi. Ouvre les jambes à la même largeur à chaque fois.",
      ] },
    { id: "glissade-assemble", nom: "Glissade et assemblé", famille: "sauts", niveau: 2, saut: true, position: "Au milieu, en 5e", duree: 60,
      pas: "glissade", mesure: "2/4", tempo: 96, morceau: "ombres", annonces: ["à droite", "", "à gauche", ""],
      consignes: [
        "Glissade sur le côté (2 temps), puis assemblé : la jambe part, tu sautes et les deux jambes se rejoignent en l'air (2 temps).",
        "4 fois vers la droite, puis 4 fois vers la gauche.",
        "Ne regarde pas tes pieds : la tête haute, les bras calmes.",
      ] },
    { id: "entrechats", nom: "Entrechats quatre", famille: "sauts", niveau: 3, saut: true, position: "Au milieu, en 5e", duree: 45,
      pas: "entrechat-quatre", mesure: "2/4", tempo: 92, morceau: "soldats",
      consignes: [
        "Prépare avec 4 changements de pieds, puis 4 entrechats quatre, un tous les 2 temps.",
        "Les jambes se croisent deux fois en l'air et tu retombes avec le même pied devant.",
        "Arrête-toi dès que tu ne retombes plus en douceur.",
      ] },
    // ---- Force des jambes (après la danse, avant les étirements) ----
    { id: "force-plies", nom: "Pliés profonds en 2e", famille: "force", niveau: 1, position: "Au milieu ou face à la barre, en 2e", duree: 70,
      scene: "force-plie", mesure: "4/4", tempo: 66, morceau: "hymne",
      consignes: [
        "Descends sur 4 temps, remonte sur 4 temps, en poussant dans tout le pied.",
        "Les genoux restent ouverts au-dessus des pointes de pieds.",
        "Les talons restent au sol et le dos bien droit. Descends moins bas si tes genoux partent vers l'intérieur.",
      ] },
    { id: "squats", nom: "Squats", famille: "force", niveau: 1, position: "Debout, pieds parallèles, écartés comme les hanches", duree: 70,
      scene: "squat", mesure: "4/4", tempo: 66, morceau: "canon",
      consignes: [
        "Comme pour t'asseoir : les fesses partent en arrière, les bras devant.",
        "Pousse dans les talons pour remonter.",
        "Les genoux suivent la direction des pieds, le dos reste long. Descends seulement jusqu'où c'est confortable.",
      ] },
    { id: "fentes", nom: "Fentes arrière", famille: "force", niveau: 1, position: "Debout, pieds parallèles, mains sur les hanches", duree: 70,
      scene: "fente", mesure: "4/4", tempo: 66, morceau: "hymne",
      consignes: [
        "Une jambe recule d'un grand pas, puis tu descends tout droit.",
        "Pousse dans le pied de devant pour te relever.",
        "Le genou de devant reste au-dessus du pied, le buste bien droit. Garde une main près d'un appui si tu perds l'équilibre.",
      ] },
    { id: "chaise", nom: "La chaise contre le mur", famille: "force", niveau: 1, position: "Dos contre un mur, pieds en avant", duree: 65,
      scene: "chaise", mesure: "4/4", tempo: 60, morceau: "bach",
      consignes: [
        "Glisse le long du mur jusqu'à être assise dans le vide.",
        "Tiens sans bouger, en respirant.",
        "Genoux au-dessus des chevilles, dos collé au mur. Trop dur ? Reste un peu plus haut.",
      ] },
    { id: "releves-une-jambe", nom: "Relevés sur une jambe", famille: "force", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre, l'autre pied au cou-de-pied", duree: 70,
      scene: "releve-une-jambe", mesure: "4/4", tempo: 72, morceau: "hymne", tempo2: 72, morceau2: "canon",
      consignes: [
        "Monte sur la demi-pointe d'une seule jambe, puis redescends lentement.",
        "La main effleure la barre, elle ne porte pas.",
        "La cheville reste bien droite au-dessus des orteils : arrête-toi si elle part sur le côté.",
      ] },
    { id: "leves-tenus", nom: "Jambe levée et tenue", famille: "force", niveau: 2, barre: true, cotes: true, position: "Main {main} à la barre", duree: 45,
      scene: "leve-tenu", mesure: "4/4", tempo: 72, morceau: "bach", tempo2: 72, morceau2: "canon",
      consignes: [
        "Lève la jambe tendue sans élan, tiens-la, puis freine la descente.",
        "Devant, à la seconde, derrière.",
        "Les hanches restent droites : une jambe plus basse mais bien placée travaille mieux.",
      ] },
    { id: "fentes-equilibre", nom: "Fente et équilibre", famille: "force", niveau: 3, cotes: true, position: "Au milieu, pieds parallèles, un appui à portée de main", duree: 60,
      scene: "fente-equilibre", mesure: "4/4", tempo: 60, morceau: "bach", tempo2: 60, morceau2: "hymne",
      consignes: [
        "Descends en fente, puis pousse d'un coup jusqu'à la demi-pointe, l'autre genou levé.",
        "Tiens l'équilibre, le regard fixe.",
        "Repose le pied en douceur, sans te laisser tomber.",
      ] },
    { id: "pont", nom: "Le pont", famille: "force", niveau: 1, position: "Allongée sur le dos, genoux pliés, pieds à plat", duree: 75,
      scene: "pont", mesure: "4/4", tempo: 66, morceau: "canon",
      consignes: [
        "Monte les hanches en serrant les fessiers.",
        "Redescends en déroulant le dos, une vertèbre après l'autre.",
        "Les genoux restent parallèles, la nuque relâchée. Ne cambre pas : ce sont les fessiers qui montent, pas le dos.",
      ] },
    { id: "battements-sol", nom: "Battements allongée", famille: "force", niveau: 1, cotes: true, position: "Allongée sur le dos, un genou plié, l'autre jambe tendue", duree: 60,
      scene: "battement-sol", mesure: "4/4", tempo: 66, morceau: "bach", tempo2: 66, morceau2: "hymne",
      consignes: [
        "La jambe tendue monte vers le plafond, puis redescend en freinant.",
        "Le pied est tendu, le genou bien étiré.",
        "Le bas du dos reste au sol : monte moins haut s'il se décolle.",
      ] },
    // ---- Étirements ----
    { id: "etirements", nom: "Étirements doux", famille: "etirements", niveau: 1, position: "Avec ou sans barre", duree: 120, scene: "cambre",
      mesure: "3/4", tempo: 76, morceau: "gymnopedie", compter: false,
      consignes: [
        "Talon posé sur une marche ou une chaise basse, jambe tendue : penche-toi doucement en avant, dos long. 30 secondes par jambe.",
        "Debout, attrape ton pied derrière toi pour étirer le devant de la cuisse. 30 secondes par jambe.",
        "Respire calmement, sans jamais forcer ni rebondir.",
      ] },
    { id: "etirements-sol", nom: "Étirements au sol", famille: "etirements", niveau: 1, position: "Assise au sol", duree: 180, scene: "papillon", suite: [["papillon", 0.27], ["etirement-sol", 0.36], ["etirement-dos", 0.37]],
      mesure: "3/4", tempo: 66, morceau: "priere", compter: false,
      consignes: [
        "Le papillon : plantes de pieds l'une contre l'autre, genoux qui s'ouvrent vers le sol, dos long. 45 secondes.",
        "Jambes écartées : penche-toi d'abord vers une jambe, puis vers l'autre, puis au centre. 30 secondes chacune.",
        "Sur le dos, une jambe tendue vers le plafond, mains derrière la cuisse. 30 secondes par jambe, sans forcer.",
      ] },
    { id: "retour-calme", nom: "Retour au calme", famille: "etirements", niveau: 1, position: "Debout, pieds parallèles", duree: 60, scene: "positions-bras",
      mesure: "4/4", tempo: 60, morceau: "canon", compter: false,
      consignes: [
        "Inspire en montant les bras sur les côtés jusqu'en couronne, expire en les redescendant.",
        "Recommence lentement, 6 fois, en relâchant les épaules.",
        "Pense à une chose réussie pendant la séance.",
      ] },
  ];
  // Langues : les noms d'exercices (en français pour la danse) et les consignes sont traduits à la lecture (i18n.js)
  I18N.tous(FAMILLES);
  I18N.deep(C, ["nom", "position", "consignes", "annonces", "cotesNoms"]);
  // Les enchaînements (enchainements.js) remplacent le mouvement répété en boucle.
  const ENCH = window.ENCHAINEMENTS || {};
  // La durée d'un passage, en secondes (en 3/4, un temps compté = une mesure de 3 battements)
  const passage = (c, tempo) => (c.guide.length * 8 * (c.mesure === "3/4" ? 3 : 1) * 60) / tempo;
  for (const c of C) {
    const e = ENCH[c.id];
    if (!e) continue;
    c.guide = e.phrases;
    c.mouv = e.mouv;
    delete c.annonces;
    c.consignes = [e.resume, t("Écoute la voix : elle dit chaque mouvement sur son temps. La danseuse le montre au même moment, et l'écran dit aussi le suivant."), c.consignes[c.consignes.length - 1]];
    // Force : deux passages d'office, avec le temps de souffler entre les deux
    c.duree = Math.round((passage(c, c.tempo) * (c.famille === "force" && c.guide.length < 6 ? 2 : 1)) / 5) * 5;
  }
  const CATALOGUE = Object.fromEntries(C.map((c, ordre) => [c.id, { ...c, ordre }]));
  // La durée tombe sur un nombre entier de passages de l'enchaînement (au moins un)
  function dureeGuidee(id, tempo, voulue) {
    const c = CATALOGUE[id], p = passage(c, tempo);
    return Math.round(Math.max(1, Math.round(voulue / p)) * p) + 1;
  }

  // Un exercice prêt à faire (`cote` : "droite" ou "gauche" pour un exercice à deux côtés)
  function exercice(id, cote, duree) {
    const c = CATALOGUE[id];
    if (!c) return null;
    const gauche = cote === "gauche";
    const noms = c.cotesNoms || [t("jambe droite"), t("jambe gauche")];
    return {
      ex: id, nom: c.nom,
      cote: c.cotes && cote ? noms[gauche ? 1 : 0] : undefined, coteBrut: c.cotes ? cote : undefined,
      position: c.position.replace("{main}", t(gauche ? "droite" : "gauche")),
      duree: c.guide ? dureeGuidee(id, gauche && c.tempo2 ? c.tempo2 : c.tempo, duree || c.duree) : Math.round(duree || c.duree),
      dureeVoulue: Math.round(duree || c.duree), guide: c.guide, mouv: c.mouv, pas: c.pas, mesure: c.mesure,
      // `scene` : ce que fait la danseuse pendant l'exercice (le pas, ou un mouvement doux pour l'échauffement et les étirements)
      scene: c.pas || c.scene, suite: c.suite,
      tempo: gauche && c.tempo2 ? c.tempo2 : c.tempo, morceau: gauche && c.morceau2 ? c.morceau2 : c.morceau,
      compter: c.compter, annonces: c.annonces,
      consignes: gauche ? [t(c.cotesNoms ? "Tourne-toi : le même exercice de l'autre côté." : "Tourne-toi : le même exercice avec la jambe gauche."), ...c.consignes] : c.consignes,
    };
  }
  // Une liste { ex, duree, cote } → la liste des exercices (les deux côtés si rien n'est précisé)
  function developper(def) {
    const liste = [], fois = {};
    for (const e of def.exercices) {
      const c = CATALOGUE[e.ex];
      if (!c) continue;
      if (c.cotes && !e.cote) { liste.push(exercice(e.ex, "droite", e.duree), exercice(e.ex, "gauche", e.duree)); }
      else liste.push(exercice(e.ex, e.cote, e.duree));
    }
    // Le même exercice revient plus loin dans la séance : on l'écrit (« 2e série »)
    for (const x of liste) {
      const k = `${x.ex}|${x.coteBrut || ""}`;
      fois[k] = (fois[k] || 0) + 1;
      if (fois[k] > 1) x.cote = [x.cote, t("{n}e série", { n: fois[k] })].filter(Boolean).join(" · ");
    }
    return { id: def.id, nom: def.nom, niveau: def.niveau || 1, perso: Boolean(def.perso), description: def.description || "", exercices: liste };
  }
  // Pour l'éditeur : la même liste, chaque côté sur sa propre ligne
  function aplatir(def) {
    const out = [];
    for (const e of def.exercices) {
      const c = CATALOGUE[e.ex];
      if (!c) continue;
      const d = e.duree || c.duree;
      if (c.cotes && !e.cote) out.push({ ex: e.ex, cote: "droite", duree: d }, { ex: e.ex, cote: "gauche", duree: d });
      else out.push({ ex: e.ex, cote: c.cotes ? e.cote : undefined, duree: d });
    }
    return out;
  }

  const SEANCES_PRETES = [
    { id: "premiere", nom: "Première séance à la barre", niveau: 1, theme: "barre",
      description: "La séance de départ : les mouvements de base à la barre, sans difficulté.",
      exercices: [{ ex: "echauffement" }, { ex: "demi-plies" }, { ex: "releves" }, { ex: "tendus" }, { ex: "ronds" },
        { ex: "port-de-bras" }, { ex: "etirements" }] },
    { id: "express", nom: "Barre express", niveau: 1, theme: "barre",
      description: "Quand tu as peu de temps : l'essentiel de la barre en une dizaine de minutes.",
      exercices: [{ ex: "echauffement", duree: 60 }, { ex: "demi-plies", duree: 60 }, { ex: "tendus", duree: 60 }, { ex: "jetes", duree: 45 },
        { ex: "ronds", duree: 60 }, { ex: "releves", duree: 45 }, { ex: "etirements", duree: 60 }] },
    { id: "echauffement-cours", nom: "Échauffement avant un cours", niveau: 1, theme: "calme",
      description: "Huit minutes pour réveiller pieds, jambes et bras avant d'aller danser.",
      exercices: [{ ex: "echauffement" }, { ex: "pieds-flex", duree: 60 }, { ex: "demi-plies", duree: 60 }, { ex: "releves", duree: 45 },
        { ex: "tendus", duree: 45 }, { ex: "port-de-bras", duree: 60 }] },
    { id: "pieds", nom: "Des pieds forts", niveau: 1, theme: "autres",
      description: "Pour des pieds plus forts et mieux tendus : pointes, relevés et sous-sus.",
      exercices: [{ ex: "echauffement", duree: 90 }, { ex: "pieds-flex", duree: 90 }, { ex: "releves", duree: 75 }, { ex: "sous-sus", duree: 75 },
        { ex: "tendus", duree: 60 }, { ex: "cou-de-pied", duree: 60 }, { ex: "etirements", duree: 90 }] },
    { id: "grace", nom: "Port de bras et grâce", niveau: 1, theme: "autres",
      description: "Les bras, la tête et le haut du corps : épaulements, port de bras et cambré.",
      exercices: [{ ex: "echauffement", duree: 90 }, { ex: "demi-plies", duree: 60 }, { ex: "port-de-bras", duree: 90 }, { ex: "epaulements", duree: 90 },
        { ex: "cambre", duree: 75 }, { ex: "retour-calme", duree: 60 }] },
    { id: "barre-complete", nom: "Barre complète", niveau: 1, theme: "barre",
      description: "Un vrai début de cours, dans l'ordre : des pliés jusqu'aux grands battements.",
      exercices: [{ ex: "echauffement" }, { ex: "demi-plies" }, { ex: "tendus", duree: 75 }, { ex: "jetes", duree: 60 }, { ex: "ronds", duree: 75 },
        { ex: "cou-de-pied", duree: 60 }, { ex: "grands-battements", duree: 60 }, { ex: "releves" }, { ex: "port-de-bras" }, { ex: "etirements" }] },
    { id: "barre-inter", nom: "Barre intermédiaire", niveau: 2, theme: "barre",
      description: "Pliés, fondus, frappés, adage : une barre plus longue et plus technique.",
      exercices: [{ ex: "echauffement" }, { ex: "plies" }, { ex: "tendus", duree: 60 }, { ex: "jetes", duree: 60 }, { ex: "ronds", duree: 75 },
        { ex: "fondus", duree: 75 }, { ex: "frappes", duree: 60 }, { ex: "developpes", duree: 90 }, { ex: "grands-battements", duree: 60 },
        { ex: "cambre" }, { ex: "etirements" }] },
    { id: "milieu", nom: "Au milieu", niveau: 2, theme: "autres",
      description: "Sans barre : épaulements, tendus, temps lié, petit adage et balancés.",
      exercices: [{ ex: "echauffement", duree: 90 }, { ex: "port-de-bras", duree: 60 }, { ex: "epaulements", duree: 60 }, { ex: "tendus-milieu" },
        { ex: "temps-lie" }, { ex: "adage-milieu" }, { ex: "pas-de-bourree" }, { ex: "balances" }, { ex: "etirements", duree: 90 }] },
    { id: "sauts", nom: "Petits sauts", niveau: 1, theme: "autres",
      description: "Bien échauffée d'abord, puis sautés, changements et échappés. Sol pas glissant, chaussons ou pieds nus.",
      exercices: [{ ex: "echauffement" }, { ex: "demi-plies", duree: 60 }, { ex: "releves", duree: 60 }, { ex: "sautes" }, { ex: "changements" },
        { ex: "echappes" }, { ex: "etirements" }] },
    { id: "force-jambes", nom: "Jambes fortes", niveau: 1, theme: "force",
      description: "Pliés profonds, squats, fentes, chaise et pont : tout pour muscler tes jambes, sans barre et sans sauter.",
      exercices: [{ ex: "echauffement" }, { ex: "force-plies" }, { ex: "squats" }, { ex: "fentes" }, { ex: "chaise" }, { ex: "pont" }, { ex: "etirements" }] },
    { id: "force-sol", nom: "Force au sol", niveau: 1, theme: "force",
      description: "Allongée ou assise, sans aucun bruit : pieds, fessiers et cuisses travaillent en douceur.",
      exercices: [{ ex: "echauffement", duree: 90 }, { ex: "pieds-flex", duree: 60 }, { ex: "pont" }, { ex: "battements-sol", duree: 60 }, { ex: "pont" }, { ex: "etirements-sol", duree: 120 }] },
    { id: "force-barre", nom: "Force à la barre", niveau: 2, theme: "force",
      description: "Relevés sur une jambe, jambe levée et tenue, grands battements : la force qu'il faut pour danser.",
      exercices: [{ ex: "echauffement" }, { ex: "demi-plies", duree: 80 }, { ex: "releves", duree: 75 }, { ex: "grands-battements", duree: 45 }, { ex: "force-plies" },
        { ex: "releves-une-jambe" }, { ex: "leves-tenus" }, { ex: "chaise" }, { ex: "etirements" }] },
    { id: "force-defi", nom: "Défi force", niveau: 3, theme: "force",
      description: "Une séance qui chauffe : fentes avec équilibre, relevés sur une jambe et chaise. À faire bien échauffée.",
      exercices: [{ ex: "echauffement" }, { ex: "plies", duree: 120 }, { ex: "force-plies" }, { ex: "squats" }, { ex: "releves-une-jambe" }, { ex: "fentes-equilibre" },
        { ex: "chaise" }, { ex: "pont" }, { ex: "etirements" }] },
    { id: "detente", nom: "Étirements et détente", niveau: 1, theme: "calme",
      description: "Une séance calme pour t'étirer en douceur, sans compte ni effort.",
      exercices: [{ ex: "echauffement", duree: 90 }, { ex: "etirements" }, { ex: "etirements-sol" }, { ex: "port-de-bras" }, { ex: "retour-calme", duree: 90 }] },
    { id: "avance", nom: "Défi avancé", niveau: 3, theme: "barre",
      description: "Barre rapide, équilibres, pirouettes et entrechats. À faire seulement bien échauffée.",
      exercices: [{ ex: "echauffement" }, { ex: "plies", duree: 90 }, { ex: "tendus", duree: 60 }, { ex: "frappes", duree: 45 }, { ex: "developpes", duree: 75 },
        { ex: "grands-battements", duree: 45 }, { ex: "equilibre", duree: 45 }, { ex: "pirouette-prep", duree: 60 }, { ex: "glissade-assemble" },
        { ex: "entrechats" }, { ex: "etirements" }] },
  ];

  I18N.deep(SEANCES_PRETES, ["nom", "description"]);
  // Les séances toutes prêtes sont rangées par thème dans la liste
  const THEMES = I18N.tous({ barre: "Barre", force: "Force des jambes", autres: "Pieds, bras, milieu et sauts", calme: "Échauffement et détente" });

  // ---- Le questionnaire : une séance faite pour toi ----
  // r = { niveau: 1|2|3, minutes, barre: bool, sauts: bool, envies: ["barre","pieds","bras","milieu","sauts","force","souplesse"] }
  const ENVIES = {
    barre: ["demi-plies", "tendus", "jetes", "ronds", "plies", "fondus", "frappes", "developpes", "grands-battements", "cou-de-pied"],
    pieds: ["pieds-flex", "releves", "sous-sus", "cou-de-pied", "tendus"],
    bras: ["port-de-bras", "epaulements", "cambre"],
    milieu: ["tendus-milieu", "temps-lie", "adage-milieu", "pas-de-bourree", "balances", "equilibre", "pirouette-prep"],
    sauts: ["sautes", "changements", "echappes", "glissade-assemble", "entrechats"],
    force: ["force-plies", "squats", "pont", "fentes", "chaise", "releves-une-jambe", "leves-tenus", "fentes-equilibre", "battements-sol"],
    souplesse: ["etirements-sol", "retour-calme"],
  };
  const BASE = ["demi-plies", "demi-plies-milieu", "tendus", "releves", "ronds", "port-de-bras", "jetes", "grands-battements", "epaulements",
    "pieds-flex", "tendus-milieu", "temps-lie", "etirements-sol", "retour-calme"];
  // Ce qu'on a envie de travailler, écrit dans le nom et la description de la séance
  const NOMS_ENVIES = { barre: "barre", pieds: "pieds", bras: "bras", milieu: "milieu", sauts: "sauts", force: "force", souplesse: "souplesse" };
  function creerSeanceQCM(r) {
    const total = Math.max(5, r.minutes) * 60;
    const possible = (id) => {
      const c = CATALOGUE[id];
      if (id === "demi-plies-milieu" && r.barre) return false; // avec une barre, les demi-pliés se font à la barre
      return c && c.niveau <= r.niveau && (r.barre || !c.barre) && (r.sauts || !c.saut);
    };
    const temps = (id) => CATALOGUE[id].duree * (CATALOGUE[id].cotes ? 2 : 1);
    // Une ligne = [exercice, numéro de la série] : si le temps le permet, un exercice peut revenir une 2e fois
    const choisis = [["echauffement", 1], ["etirements", 1]];
    const dedans = (id, n) => choisis.some((x) => x[0] === id && x[1] === n);
    const prendre = (id, n = 1) => { if (!dedans(id, n)) choisis.push([id, n]); };
    const sauter = r.sauts && r.envies.includes("sauts");
    // Jamais de sauts ni de force sans pliés avant (avec ou sans barre)
    if (sauter || r.envies.includes("force")) ["demi-plies", "demi-plies-milieu"].forEach((id) => possible(id) && prendre(id));
    if (sauter && possible("releves")) prendre("releves");
    if (r.envies.includes("souplesse")) prendre("etirements-sol");
    const somme = () => choisis.reduce((s, [id]) => s + temps(id), 0);
    // Les envies d'abord (chacune à son tour), puis des exercices de base pour remplir le temps.
    // La force se travaille en séries : une 2e série passe avant le reste. Pour les autres, seulement s'il manque du temps.
    const files = r.envies.map((e) => (ENVIES[e] || []).filter(possible));
    const ordre = [], base = BASE.filter(possible);
    for (let i = 0; files.some((f) => i < f.length); i++) files.forEach((f) => f[i] && ordre.push([f[i], 1]));
    const force = r.envies.includes("force") ? ENVIES.force.filter(possible) : [];
    const uns = (l) => l.map((id) => [id, 1]), deux = (l) => l.filter((id) => !CATALOGUE[id].saut && CATALOGUE[id].famille !== "etirements").map((id) => [id, 2]);
    ordre.push(...uns(base.slice(0, 3)), ...deux(force), ...uns(base));
    for (const [id, n] of ordre) {
      if (dedans(id, n)) continue;
      if (somme() + temps(id) * 0.6 > total * 1.05) continue; // on pourra raccourcir un peu chaque exercice
      choisis.push([id, n]);
    }
    // Il manque encore du temps (peu d'exercices possibles, sans barre par exemple) : une 2e série
    for (const [id, n] of [...deux([...new Set(files.flat())]), ...deux(base)]) {
      if (somme() * 1.3 >= total) break;
      if (!dedans(id, n)) choisis.push([id, n]);
    }
    // L'ordre d'un cours ; la 2e série d'une famille vient après toute la première
    const rang = ([id, n]) => (n === 1 ? CATALOGUE[id].ordre
      : Math.max(...choisis.filter(([x]) => CATALOGUE[x].famille === CATALOGUE[id].famille).map(([x]) => CATALOGUE[x].ordre)) + (CATALOGUE[id].ordre + 1) / 1000);
    const liste = [...choisis].sort((a, b) => rang(a) - rang(b)).map(([id]) => id);
    // Ajuster les durées pour tomber sur le temps voulu (chaque exercice entre 40 s et 1,6 fois sa durée)
    const facteur = Math.min(1.6, Math.max(0.5, total / liste.reduce((s, id) => s + temps(id), 0)));
    const arrondi = (d) => Math.max(40, Math.round((d * facteur) / 15) * 15);
    const NOMS = { 1: "débutante", 2: "intermédiaire", 3: "avancée" };
    // Ce qui est vraiment dans la séance (pas les sauts si on ne peut pas sauter)
    const vraies = Object.keys(NOMS_ENVIES).filter((e) => r.envies.includes(e) && (ENVIES[e] || []).some((id) => liste.includes(id))).map((e) => t(NOMS_ENVIES[e]));
    const maj = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    const def = {
      nom: vraies.length && vraies.length <= 2 ? maj(vraies.join(" + ")) : t("Séance sur mesure"), // la durée est affichée à côté
      niveau: r.niveau, perso: true,
      description: t("Créée par le questionnaire : niveau {niveau}, {barre}. Pour travailler : {envies}.", { niveau: t(NOMS[r.niveau]), barre: t(r.barre ? "avec barre" : "sans barre"), envies: vraies.join(", ") || t("un peu de tout") }),
      exercices: liste.map((id) => ({ ex: id, duree: id === "echauffement" ? Math.max(90, arrondi(CATALOGUE[id].duree)) : arrondi(CATALOGUE[id].duree) })),
    };
    // Pas assez d'exercices possibles pour le temps demandé : on le dit
    if (developper(def).exercices.reduce((s, e) => s + e.duree, 0) < total * 0.85) def.description += ` ${t("Un peu plus courte que prévu : à ce niveau, il n'y a pas assez d'exercices différents pour {min} min.", { min: r.minutes })}`;
    return def;
  }

  window.SEANCES = { CATALOGUE, FAMILLES, THEMES, SEANCES_PRETES, exercice, developper, aplatir, creerSeanceQCM, dureeGuidee };
})();
