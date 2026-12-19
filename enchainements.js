// Plié et Plume : les enchaînements dits par la voix, comme en cours (chargé avant seances.js).
// Une ligne = une phrase de 8 temps ; les virgules séparent les temps ; un temps vide = la voix se tait (ou compte).
// Ces enchaînements sont à faire relire par un professeur de danse (méthode française).
window.ENCHAINEMENTS = (() => {
  const E = (resume, phrases) => ({ resume, phrases: phrases.map((p) => { const t = p.split(","); return Array.from({ length: 8 }, (_, i) => t[i] || ""); }) });
  const PLIE_RELEVE = "plie,,tends,,relève,,descends,";
  const EQUILIBRE = "relève,,,,descends,,,";
  const directions = (f) => ["devant", "à la seconde", "derrière", "à la seconde"].flatMap(f);
  const demis = ["plie,,,,tends,,,", "plie,,tends,,plie,,tends,", "relève,,,,descends,,,", PLIE_RELEVE];
  const grand = ["demi-plié,,,,tends,,,", "grand plié,,,,remonte,,,", EQUILIBRE];
  const ENCH = {
    "demi-plies": E("En 1re puis en 2e : demi-pliés lents, demi-pliés rapides, relevés, puis plié et relevé liés.",
      [...demis, "dégage,,,,pose en deuxième,,,", ...demis, "dégage,,,,ferme en première,,,"]),
    plies: E("En 1re, 2e puis 5e : un demi-plié, un grand plié, un équilibre. On finit par un cambré.",
      [...grand, "dégage,,,,pose en deuxième,,,", ...grand, "dégage,,,,ferme en cinquième,,,", ...grand, "penche devant,,,,remonte,,,", "cambre,,,,reviens,,,"]),
    releves: E("Relevés lents et rapides en 1re puis en 2e, et un équilibre sans la barre pour finir.",
      ["plie,,,,relève,,,", "tiens,,,,descends,,,", PLIE_RELEVE, PLIE_RELEVE, "dégage,,,,pose en deuxième,,,",
        "plie,,,,relève,,,", "tiens,,,,descends,,,", PLIE_RELEVE, "dégage,,,,ferme en première,,,", "relève,,,,lâche la barre,,,", "tiens,,,,descends,,,"]),
    "sous-sus": E("Sous-sus, équilibres et demi-pliés liés.",
      ["plie,,sous-sus,,tiens,,descends,", "plie,,sous-sus,,tiens,,descends,", PLIE_RELEVE, "plie,,sous-sus,,,,,", "tiens,,,,descends,,,"]),
    tendus: E("En croix : 2 tendus, un tendu avec plié, un équilibre ; puis chaque direction avec un plié.",
      [...directions((d) => [`${d},,ferme,,${d},,ferme,`, `plie,,tends,,${d},,ferme,`]), EQUILIBRE,
        ...directions((d) => [`${d},,plie,,tends,,ferme,`]), EQUILIBRE]),
    jetes: E("En croix : 2 jetés, puis des piqués de la pointe au sol ; on lie avec pliés et relevés.",
      [...directions((d) => [`${d},,ferme,,${d},,ferme,`, `${d},,pointe,,pointe,,ferme,`]), PLIE_RELEVE, EQUILIBRE]),
    ronds: E("Ronds de jambe en dehors, plié et relevé, puis en dedans, et un cambré devant et derrière.",
      ["en dehors,,,,,,,", PLIE_RELEVE, "en dedans,,,,,,,", PLIE_RELEVE, "penche devant,,,,remonte,,,", "cambre,,,,reviens,,,"]),
    fondus: E("Deux fondus par direction, en croix, puis un équilibre.",
      [...directions((d) => [`${d},,tends,,fondu,,tends,`]), EQUILIBRE]),
    frappes: E("En croix : frappés simples puis doubles, avec un équilibre.",
      [...directions((d) => [`${d},,,,,,,`, "double,,,,double,,,"]), EQUILIBRE]),
    "grands-battements": E("En croix : 2 grands battements, puis un tendu, un grand battement, et un équilibre.",
      [...directions((d) => [`${d},,ferme,,${d},,ferme,`, "tendu,,lance,,pointe,,ferme,"]), EQUILIBRE]),
    "port-de-bras": E("Les positions des bras enchaînées, dans trois ordres différents.",
      ["préparatoire,,première,,couronne,,deuxième,", "allonge,,,,descends,,,", "première,,deuxième,,couronne,,descends,", "première,,couronne,,deuxième,,préparatoire,"]),
    "tendus-milieu": E("Au milieu : tendus en croix, pliés, et un équilibre en 5e.",
      [...directions((d) => [`${d},,ferme,,${d},,ferme,`, `${d},,plie,,tends,,ferme,`]), PLIE_RELEVE, EQUILIBRE]),
    sautes: E("Sautés en 1re et en 2e, coupés par des pliés pour souffler.",
      ["sauté,,sauté,,sauté,,sauté,", PLIE_RELEVE, "dégage,,,,pose en deuxième,,,", "sauté,,sauté,,sauté,,sauté,", PLIE_RELEVE, "dégage,,,,ferme en première,,,"]),
    changements: E("Changements de pieds et sautés en 5e, avec des pliés pour souffler.",
      ["change,,change,,change,,change,", "plie,,,,tends,,,", "sauté,,sauté,,change,,change,", PLIE_RELEVE]),
    echappes: E("Échappés et changements de pieds, puis un équilibre pour souffler.",
      ["échappé,,ferme,,échappé,,ferme,", "change,,change,,change,,change,", PLIE_RELEVE, "échappé,,ferme,,change,,change,", EQUILIBRE]),
  };
  // Langues : le résumé et les mots dits par la voix sont traduits (les termes de danse comme « tendu » restent en français)
  I18N.deep(ENCH, ["resume", "phrases"]);
  return ENCH;
})();
