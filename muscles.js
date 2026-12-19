// Plié et Plume : les muscles (nom, où ils sont, couleur)
// Utilisé par le bonhomme (muscles en couleur) et par les fiches (« Les muscles qui travaillent »).
// Couleurs : rose, bleu et beige de l'application, plus lavande, pêche et menthe pour bien les distinguer.
const MUSCLES = {
  quadriceps: { nom: "Quadriceps", ou: "devant de la cuisse", coul: "#E76F93" },
  ischios: { nom: "Ischio-jambiers", ou: "arrière de la cuisse", coul: "#A98BDB" },
  adducteurs: { nom: "Adducteurs", ou: "intérieur de la cuisse", coul: "#5FAEDB" },
  fessiers: { nom: "Fessiers et rotateurs", ou: "fesses et côtés des hanches", coul: "#F39A73" },
  mollets: { nom: "Mollets", ou: "arrière de la jambe, sous le genou", coul: "#5CBF9B" },
  abdos: { nom: "Abdominaux", ou: "devant du ventre", coul: "#E9B44C" },
  obliques: { nom: "Obliques", ou: "côtés de la taille", coul: "#F49CC4" },
  dos: { nom: "Muscles du dos", ou: "le long de la colonne", coul: "#7E95E6" },
  deltoides: { nom: "Deltoïdes", ou: "le haut des épaules", coul: "#3FB3C0" },
  cou: { nom: "Muscles du cou", ou: "côtés du cou", coul: "#C77DC9" },
};
I18N.deep(MUSCLES, ["nom", "ou"]);
