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
  // ---- Ce que montre la danseuse sur chaque mot (jouée par seance.js, dessinée par bonhomme.js) ----
  // Un mouvement = { anim, de, a, fois?, pieds? } : l'animation `anim`, des temps `de` à `a`, jouée du mot jusqu'au mot suivant
  // (donc exactement quand la voix le dit). Écrit sur les mots français, avant la traduction. Un temps vide = pas de nouveau mouvement.
  // Pour les animations « une position par temps » (tendus, jetés…), la position n est tenue de n à n + 0,4 puis rejointe la suivante
  // à n + 1 : aller de la position j à j + 1 se joue donc de j + 0,4 à j + 1 (et à l'envers pour revenir).
  const ANIM_CROIX = { tendus: "battement-tendu", jetes: "battement-jete", frappes: "battement-frappe", "grands-battements": "grand-battement", "tendus-milieu": "battement-tendu" };
  const PIEDS_DEPART = { "sous-sus": "5e", "tendus-milieu": "5e", changements: "5e", echappes: "5e" };
  const DIRECTIONS = { "devant": 1, "à la seconde": 3, "derrière": 5 };
  const BRAS = { "préparatoire": 0, "première": 1, "deuxième": 2, "couronne": 5 };
  function mouvements(id, phrases) {
    const c = { pieds: PIEDS_DEPART[id] || "1re", dir: 1, anim: ANIM_CROIX[id], bras: 0, fondu: 0, chg: 0, rel: "", dernier: "" };
    const PB = "positions-bras";
    // Port de bras : c.bras = position des bras (0 bas, 1 première, 2 ou 6 deuxième, 5 couronne)
    const versBras = (mot) => {
      const b = c.bras, deux = b === 2 || b === 6;
      let r = null;
      if (mot === "descends" || mot === "préparatoire") {
        if (b === 0) return null;
        r = mot === "descends" && b === 6 ? { de: 6.4, a: 7 } : mot === "descends" && b === 5 ? { de: 5.4, a: 7 } : { de: deux ? 2 : b, a: 0.4 };
        c.bras = 0;
      } else if (mot in BRAS) {
        const cible = BRAS[mot];
        if (cible === 1) r = b === 0 ? { de: 0.4, a: 1 } : deux ? { de: 2, a: 1.4 } : b === 5 ? { de: 5, a: 1.4 } : null;
        else if (cible === 2) r = b === 0 ? { de: 0.4, a: 2 } : b === 1 ? { de: 1.4, a: 2 } : b === 5 ? { de: 5.4, a: 6 } : null;
        else if (cible === 5) r = b === 5 ? null : { de: b === 0 ? 0.4 : b === 1 ? 1.4 : 2.4, a: 5 };
        else if (cible === 0) r = b === 0 ? null : { de: deux ? 2 : b, a: 0.4 };
        if (r) c.bras = cible === 2 && b === 5 ? 6 : cible;
      }
      return r && { anim: PB, ...r };
    };
    const un = (mot) => {
      let r = null;
      const dir = DIRECTIONS[mot];
      if (dir && id === "fondus") {
        const k = (dir - 1) / 2; // devant 0, à la seconde 1, derrière 2
        r = { anim: "battement-fondu", de: c.fondu, a: 2 * k + 1 };
        c.fondu = 2 * k + 1;
      } else if (dir) {
        c.dir = dir;
        c.anim = ANIM_CROIX[id];
        r = { anim: c.anim, de: dir - 0.6, a: id === "frappes" ? dir + 1 : dir, fois: id === "frappes" ? 4 : 1 };
      } else switch (mot) {
        case "plie": case "demi-plié":
          r = { anim: "demi-plie", de: 0, a: 2, pieds: c.pieds }; break;
        case "tends":
          if (id === "fondus") { r = { anim: "battement-fondu", de: c.fondu, a: c.fondu + 1 }; c.fondu += 1; }
          else r = { anim: "demi-plie", de: 2, a: 4, pieds: c.pieds };
          break;
        case "fondu":
          r = { anim: "battement-fondu", de: c.fondu, a: c.fondu - 1 }; c.fondu -= 1; break;
        case "relève":
          if (c.dernier === "plie") { r = { anim: "releve", de: 1, a: 2, pieds: c.pieds }; c.rel = "releve"; }
          else { r = { anim: "releve-direct", de: 0, a: 1, pieds: c.pieds }; c.rel = "direct"; }
          break;
        case "sous-sus":
          r = { anim: "sous-sus", de: 1, a: 2, pieds: "5e" }; c.rel = "sous"; break;
        case "descends":
          if (id === "port-de-bras") { r = versBras(mot); break; }
          r = c.rel === "sous" ? { anim: "sous-sus", de: 3, a: 4, pieds: "5e" }
            : c.rel === "releve" ? { anim: "releve", de: 3, a: 5, pieds: c.pieds }
              : { anim: "releve-direct", de: 2, a: 3, pieds: c.pieds };
          c.rel = ""; break;
        case "grand plié":
          r = { anim: "grand-plie", de: 0, a: 2.5, pieds: c.pieds }; break;
        case "remonte":
          r = c.dernier === "grand plié" ? { anim: "grand-plie", de: 3, a: 6, pieds: c.pieds } : { anim: "cambre", de: 3, a: 4 }; break;
        case "penche devant": r = { anim: "cambre", de: 1, a: 3 }; break;
        case "cambre": r = { anim: "cambre", de: 5, a: 6 }; break;
        case "reviens": r = { anim: "cambre", de: 6, a: 7 }; break;
        case "pose en deuxième": r = { anim: "positions-pieds", de: 0.4, a: 1 }; c.pieds = "2e"; break;
        case "ferme en première": r = { anim: "positions-pieds", de: 1, a: 0 }; c.pieds = "1re"; break;
        case "ferme en cinquième": r = { anim: "positions-pieds", de: 1.4, a: 4 }; c.pieds = "5e"; break;
        case "ferme":
          r = id === "echappes" ? { anim: "echappe-saute", de: 4, a: 8 } : { anim: c.anim, de: c.dir + 0.4, a: c.dir + 1 }; break;
        case "tendu": r = { anim: "battement-tendu", de: c.dir - 0.6, a: c.dir }; c.anim = "battement-tendu"; break;
        case "lance": r = { anim: "grand-battement", de: c.dir - 0.6, a: c.dir }; c.anim = "grand-battement"; break;
        case "double": r = { anim: c.anim, de: c.dir - 0.6, a: c.dir + 1, fois: 2 }; break;
        case "en dehors": r = { anim: "rond-de-jambe", de: 0, a: 4, fois: 8 }; break;
        case "en dedans": r = { anim: "rond-de-jambe", de: 4, a: 8, fois: 8 }; break;
        case "sauté": r = { anim: "saute", de: 0, a: 5, pieds: c.pieds }; break;
        case "change": r = { anim: "changement", de: c.chg ? 4 : 0, a: c.chg ? 8 : 4, pieds: "5e" }; c.chg = 1 - c.chg; break;
        case "échappé": r = { anim: "echappe-saute", de: 0, a: 4 }; break;
        default: r = versBras(mot); // les positions des bras ; les autres mots (dégage, tiens, pointe…) ne changent rien
      }
      c.dernier = mot;
      return r;
    };
    // Deux passages : l'enchaînement tourne en boucle, le second part de l'état où le premier a fini
    let rangs;
    for (let i = 0; i < 2; i++) rangs = phrases.map((p) => p.map((mot) => (mot ? un(mot) : null)));
    return rangs;
  }

  for (const [id, e] of Object.entries(ENCH)) e.mouv = mouvements(id, e.phrases);
  // Langues : le résumé et les mots dits par la voix sont traduits (les termes de danse comme « tendu » restent en français)
  I18N.deep(ENCH, ["resume", "phrases"]);
  return ENCH;
})();
