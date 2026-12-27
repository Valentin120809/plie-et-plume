// Plié et Plume : bonhomme animé (jambes, bras, épaulements)
// Le corps est un petit squelette en 3D, dessiné de face ou de profil.
// Repère : sol à y = 0 (y vers le haut), x vers la gauche de la danseuse
// (donc vers la droite de l'écran quand on la voit de face), z vers l'avant.
// Côtés : cote = -1 pour la droite de la danseuse, +1 pour sa gauche.
(() => {
  const svg = document.getElementById("bonhomme");
  if (!svg) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const RAD = Math.PI / 180;
  const t_ = window.t || ((x) => x); // « t » désigne aussi le temps de l'animation plus bas

  // Mesures (1 unité ≈ 1 cm)
  const C = {
    cheville: 8, tibia: 40, cuisse: 42, pied: 21,
    hanche: 8.5, talon: 2.5,
    enDehors: 72 * RAD,   // ouverture de chaque jambe vers l'extérieur
    angleTibia: 30 * RAD, // inclinaison du tibia en bas du demi-plié (talons au sol)
    epaule: [10.5, 37, 0], bras: 26, avantBras: 23, main: 7,
  };
  const RALENTI = 2.5;   // le ralenti est 2,5 fois plus lent

  const COUL = {
    collant: "#F7CFC6", collantLoin: "#EDBDB2",
    peau: "#F9D6C4", peauLoin: "#EFC3B0",
    chausson: "#F29BB2", chaussonLoin: "#E4839D",
    justau: "#F29BB2", jupe: "#F8C3D0", ruban: "#D9728E",
    cheveux: "#8A5A44", traits: "#5B3A33", bouche: "#C25B77",
    joues: "#F29BB2", noeud: "#D9728E", noeudCentre: "#C25B77",
    sol: "#EFDFD0", jupeOpac: 0.88,
  };
  // Mode muscles : collant et justaucorps pâles pour que les couleurs des muscles ressortent
  const NORMAL = { ...COUL };
  const PALE = {
    collant: "#FBF0EC", collantLoin: "#F0E1DB", justau: "#F8E2E9", jupe: "#FBE3EA", jupeOpac: 0.4,
  };

  // Petits outils de vecteurs
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const unite = (a) => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const orth = (a, u) => unite(sub(a, mul(u, dot(a, u)))); // a rendu perpendiculaire à u
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const r1 = (n) => Math.round(n * 10) / 10;
  // Rotation autour de l'axe vertical : un angle positif tourne la danseuse vers sa gauche
  const tourne = (p, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
  };
  // Interpolation sur une sphère (les bras décrivent des arcs, pas des lignes droites)
  function slerp(a, b, k) {
    const d = Math.max(-1, Math.min(1, dot(a, b)));
    const w = Math.acos(d);
    if (w < 1e-3) return unite(lerp3(a, b, k));
    const s = Math.sin(w);
    return add(mul(a, Math.sin((1 - k) * w) / s), mul(b, Math.sin(k * w) / s));
  }

  // ---------- Jambes ----------
  // Positions des pieds : place de chaque cheville (x, z), d = pied droit, g = pied gauche.
  // Pied droit devant pour la 3e, la 4e et la 5e.
  const PIEDS = {
    "1re": { d: { x: -C.talon, z: 0 }, g: { x: C.talon, z: 0 } },
    "2e":  { d: { x: -16, z: 0 },      g: { x: 16, z: 0 } },
    "3e":  { d: { x: 1.5, z: 1.6 },    g: { x: -1.5, z: -1.6 } },  // talon de devant au milieu du pied de derrière
    "4e":  { d: { x: 5, z: 12 },       g: { x: -5, z: -12 } },     // 4e croisée, pieds écartés d'environ un pied
    "5e":  { d: { x: 4, z: 1.3 },      g: { x: -4, z: -1.3 } },    // pieds croisés
    "5e-serre": { d: { x: 2.2, z: 1.2 }, g: { x: -2.2, z: -1.2 } },  // 5e très serrée (sous-sus)
    "5e-inv": { d: { x: 4, z: -1.3 },  g: { x: -4, z: 1.3 } },     // 5e avec l'autre pied devant (changements, entrechats)
    // Exercices de force : pieds parallèles, écartés comme les hanches ; z = pieds devant les hanches (squat, chaise, fente)
    "paralleles": { d: { x: -9, z: 0 }, g: { x: 9, z: 0 } },
    "squat": { d: { x: -9, z: 19 }, g: { x: 9, z: 19 } },
    "mur": { d: { x: -9, z: 40 }, g: { x: 9, z: 40 } },
    "fente": { d: { x: -8, z: 30 }, g: { x: 8, z: 30 } },
    "pont-bas": { d: { x: -9, z: 36 }, g: { x: 9, z: 36 } }, "pont-haut": { d: { x: -9, z: 42 }, g: { x: 9, z: 42 } },
  };
  const piedDe = (pieds, cote) => cote < 0 ? pieds.d : pieds.g;
  const Y = [0, 1, 0];
  const RELEVE_MAX = 38 * RAD; // un relevé complet : le talon monte d'une douzaine de centimètres
  let ouverture = C.enDehors; // les exercices de force se font pieds presque parallèles (champ `ouvert` d'une animation, en degrés)
  const axeDe = (cote, o = ouverture) => [cote * Math.sin(o), 0, Math.cos(o)];

  // Forme du pied à partir de la cheville A : F = vers les orteils, U = dessus du pied.
  // p = 0 : pied à plat ; p = 1 : pied tendu dans le prolongement de la jambe (direction F1).
  function geoPied(A, axe, F1, p, f = 0) {
    let F = unite(lerp3(axe, F1, p));
    let U = orth(lerp3(Y, axe, p), F);
    // Pied en flex (danseuse assise, jambes devant) : les orteils montent vers le plafond, la plante regarde devant
    if (f > 0.001) {
      const F2 = unite(lerp3(F, Y, f));
      U = orth(lerp3(U, mul(F1, -1), f), F2);
      F = F2;
    }
    const base = sub(A, mul(U, 5.4));
    return { talon: sub(base, mul(F, 2)), pointe: add(base, mul(F, 19)) };
  }
  // Pied posé sur les orteils, talon levé de l'angle r (jambe arrière d'une fente)
  function piedOrteils(A, axe, r) {
    const F = add(mul(axe, Math.cos(r)), mul(Y, -Math.sin(r))), U = add(mul(Y, Math.cos(r)), mul(axe, Math.sin(r)));
    const base = sub(A, mul(U, 5.4));
    return { talon: sub(base, mul(F, 2)), pointe: add(base, mul(F, 19)) };
  }
  // Pied d'appui : à plat, en relevé (le talon monte, les orteils restent au sol) ou en l'air (saut, pied tendu)
  // o : { h: hauteur du saut, rel: relevé 0 à 1, p: pied tendu 0 à 1 }
  function appui(pied, axe, o) {
    const h = o.h || 0, rel = o.rel || 0, p = o.p || 0;
    if (rel > 0.001 && !(p > 0.001)) {
      const a = rel * RELEVE_MAX;
      const F = add(mul(axe, Math.cos(a)), mul(Y, -Math.sin(a)));
      const U = add(mul(Y, Math.cos(a)), mul(axe, Math.sin(a)));
      const bout = [pied.x + axe[0] * 19, 2.6 + h, pied.z + axe[2] * 19];
      const A = add(sub(bout, mul(F, 19)), mul(U, 5.4));
      const base = sub(A, mul(U, 5.4));
      return { A, talon: sub(base, mul(F, 2)), pointe: bout };
    }
    const A = [pied.x, C.cheville + h, pied.z];
    return { A, ...geoPied(A, axe, [0, -1, 0], p) };
  }

  // Une jambe : la hanche descend, la cheville reste fixe, le genou part dans l'axe du pied.
  // o : { h, rel, p } (voir appui) ; o.libre = { v, p } pour une jambe qui travaille :
  // v = de la hanche (position de départ, hauteur H0) à la cheville, x vers l'extérieur ; p = pied tendu.
  function jambe(cote, yHanche, pieds, o = {}) {
    const hanche = [cote * C.hanche, yHanche, 0];
    const axePied = axeDe(cote);
    let cheville, pied;
    if (o.libre) {
      const v = o.libre.v;
      cheville = [cote * (C.hanche + v[0]), H0 + v[1] + (o.h || 0), v[2]];
    } else {
      pied = appui(piedDe(pieds, cote), axePied, o);
      cheville = pied.A;
    }
    const hv = sub(cheville, hanche);
    const L = len(hv);
    const u = mul(hv, 1 / L);
    const Lc = Math.min(L, C.cuisse + C.tibia);
    const long = (C.cuisse ** 2 - C.tibia ** 2 + Lc * Lc) / (2 * Lc);
    const ecart = Math.sqrt(Math.max(0, C.cuisse ** 2 - long ** 2));
    // Le genou part du côté où regarde le pied (en-dehors) ; si la jambe est dans l'axe du pied, vers le haut
    let n = sub(axePied, mul(u, dot(axePied, u)));
    if (len(n) < 0.15) n = sub(Y, mul(u, dot(Y, u)));
    n = unite(n);
    const genou = add(hanche, add(mul(u, long), mul(n, ecart)));
    if (o.libre) pied = o.libre.r > 0.01 ? piedOrteils(cheville, axePied, o.libre.r) : geoPied(cheville, axePied, unite(sub(cheville, genou)), o.libre.p, o.libre.f || 0);
    return { cote, hanche, genou, cheville, talon: pied.talon, pointe: pied.pointe, axe: axePied };
  }

  // Hauteur des hanches jambes tendues pour une position des pieds (seules les jambes d'appui comptent)
  const hautMax = (pieds, o = {}) => {
    const cotes = [-1, 1].filter((c) => !(o.libre && o.libre[c < 0 ? "d" : "g"]));
    if (!cotes.length) return hautMax(pieds) + (o.h || 0);
    return Math.min(...cotes.map((cote) => {
      const A = appui(piedDe(pieds, cote), axeDe(cote), o).A;
      const dh = Math.hypot(cote * C.hanche - A[0], A[2]);
      return A[1] + Math.sqrt((C.cuisse + C.tibia - 0.05) ** 2 - dh * dh);
    }));
  };
  // Profondeur du demi-plié : on descend tant que le tibia ne dépasse pas l'angle prévu
  function profondeur(pieds) {
    const y0 = hautMax(pieds);
    const inclinaison = (d) => {
      const j = jambe(1, y0 - d, pieds);
      return Math.acos(Math.min(1, (j.genou[1] - j.cheville[1]) / C.tibia));
    };
    let bas = 0, haut = 40;
    for (let i = 0; i < 40; i++) {
      const m = (bas + haut) / 2;
      if (inclinaison(m) < C.angleTibia) bas = m; else haut = m;
    }
    return bas;
  }
  // Profondeur du grand plié : les hanches descendent jusqu'à 34 cm du sol (les cuisses presque à l'horizontale)
  const profondeurGrand = (pieds) => hautMax(pieds) - 34;
  // Plié de 0 (debout) à 1 (demi-plié) puis jusqu'à 2 (grand plié)
  const descente = (p, demi, grand) => demi * Math.min(p, 1) + Math.max(0, grand - demi) * Math.max(0, Math.min(p, 2) - 1);

  // ---------- Jambe qui travaille ----------
  // La position de la cheville se décrit depuis la hanche : v = [vers l'extérieur, hauteur, vers l'avant].
  // Entre deux positions, la jambe tourne autour de la hanche (elle décrit un arc, elle ne raccourcit pas).
  const H0 = hautMax(PIEDS["1re"]);          // hauteur des hanches debout en 1re
  const LJ = C.cuisse + C.tibia - 0.05;      // jambe tendue
  // Jambe tendue levée : t = angle avec la verticale (0 = vers le sol, 90 = à l'horizontale),
  // az = direction (0 devant, 90 sur le côté, 180 derrière), p = pied tendu
  const leve = (t, az, p = 1) => ({
    v: mul([Math.sin(t * RAD) * Math.sin(az * RAD), -Math.cos(t * RAD), Math.sin(t * RAD) * Math.cos(az * RAD)], LJ), p,
  });
  // Cheville à un endroit précis (x vers l'extérieur, hauteur y, z vers l'avant, en cm depuis l'axe du corps et le sol)
  const point = (xo, y, z, p = 1) => ({ v: [xo - C.hanche, y - H0, z], p });
  // Jambe tendue, orteils posés au sol (battement tendu) : on cherche l'angle où la pointe touche juste le sol
  function tendu(az, p = 1) {
    let bas = 0, haut = 60;
    for (let i = 0; i < 30; i++) {
      const t = (bas + haut) / 2, v = leve(t, az, p).v;
      const A = [8.5 + v[0], H0 + v[1], v[2]];
      const F = unite(v), U = orth(lerp3(Y, axeDe(1), p), F);
      const y = A[1] + F[1] * 19 - U[1] * 5.4;
      if (y > 2.2) haut = t; else bas = t;
    }
    return leve((bas + haut) / 2, az, p);
  }
  // La jambe qui travaille revient à sa place au sol (position des pieds de l'exercice)
  const SOL = "sol";

  // ---------- Bras ----------
  // Positions des bras (méthode française), pour le bras gauche :
  // x vers l'extérieur, y depuis les hanches, z vers l'avant.
  // poignet : où va le poignet ; coude : de quel côté le coude s'arrondit ; main : sens de la main.
  const POSES = {
    bas:   { poignet: [6, -8, 11],   coude: [1, 0, 0.3],     main: [-0.8, -0.45, 0.35] }, // préparatoire
    "1re": { poignet: [8, 23, 27],   coude: [1, -0.5, 0],    main: [-1, 0, 0.15] },
    "2e":  { poignet: [52, 27, 9],   coude: [0.1, -0.5, -1], main: [0.6, -0.2, 0.7] },
    "5e":  { poignet: [10, 78, 10],  coude: [1, 0.15, 0.2],    main: [-1, 0.2, 0.1] }, // en couronne
    poitrine: { poignet: [8, 31, 26], coude: [1, -0.4, 0],   main: [-1, 0.05, 0.15] }, // 1re un peu plus haute
    avant:    { poignet: [11, 36, 47], coude: [0.3, -1, 0],  main: [0.2, 0, 1] },          // bras allongé devant (arabesque)
    arriere:  { poignet: [50, 33, -10], coude: [0, -1, 0],   main: [0.8, -0.1, -0.5] },    // bras ouvert un peu derrière
    "2e-haute": { poignet: [47, 44, 8], coude: [0.1, -0.6, -1], main: [0.6, 0.3, 0.5] },   // 2e un peu plus haute (grand jeté)
    "1re-haute": { poignet: [9, 40, 29], coude: [1, -0.4, 0], main: [-1, 0.2, 0.15] },     // 1re à hauteur du visage
  };
  // Positions faites de deux bras différents (bras droit d, bras gauche g)
  const BRAS_MIXTES = {
    "3e": { d: "poitrine", g: "2e" },  // un bras en 1re à hauteur de poitrine, l'autre en 2e
    "4e": { d: "5e", g: "2e" },        // un bras en couronne, l'autre en 2e
    "prepa": { d: "1re", g: "2e" },    // préparation d'une pirouette : un bras devant, l'autre sur le côté
    "arabesque": { d: "avant", g: "arriere" }, // un bras allongé devant, l'autre ouvert sur le côté
    "jete": { d: "2e-haute", g: "2e-haute" },
  };
  // Mélange de deux poses : le poignet tourne autour de l'épaule
  function melangeBras(a, b, k) {
    const va = sub(a.poignet, C.epaule), vb = sub(b.poignet, C.epaule);
    const dir = slerp(unite(va), unite(vb), k);
    return {
      poignet: add(C.epaule, mul(dir, lerp(len(va), len(vb), k))),
      coude: lerp3(a.coude, b.coude, k),
      main: lerp3(a.main, b.main, k),
    };
  }
  // Coude par cinématique inverse, puis passage dans le repère du corps
  function bras(cote, pose, yH, epaule) {
    const vers = (p) => pencher(tourne([cote * p[0], yH + p[1], p[2]], epaule));
    const dirn = (p) => penchev(tourne([cote * p[0], p[1], p[2]], epaule));
    const S = vers(C.epaule);
    let W = vers(pose.poignet);
    let v = sub(W, S);
    let d = len(v);
    const max = C.bras + C.avantBras - 0.2;
    if (d > max) { v = mul(v, max / d); d = max; W = add(S, v); }
    const u = mul(v, 1 / d);
    const long = (C.bras ** 2 - C.avantBras ** 2 + d * d) / (2 * d);
    const ecart = Math.sqrt(Math.max(0, C.bras ** 2 - long ** 2));
    const pole = dirn(pose.coude);
    const n = unite(sub(pole, mul(u, dot(pole, u))));
    const E = add(S, add(mul(u, long), mul(n, ecart)));
    const M = add(W, mul(unite(dirn(pose.main)), C.main));
    return { cote, epaule: S, coude: E, poignet: W, main: M, lat: dirn([1, 0, 0]) };
  }

  // ---------- Buste penché ----------
  // Le buste se penche autour du bassin : a = vers l'avant, b = vers la gauche de la danseuse (radians).
  // k = part de l'inclinaison (0 au bassin, 1 de la taille aux épaules : la colonne se courbe doucement).
  // couche : la danseuse est allongée, tout le buste tourne d'un bloc autour des hanches.
  let pench = { a: 0, b: 0, y: 0, couche: false };
  function pencher(p, k = 1) {
    if (pench.couche) k = 1;
    if (!pench.a && !pench.b) return p;
    let [x, y, z] = sub(p, [0, pench.y, 0]);
    const a = pench.a * k, b = pench.b * k;
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + y * Math.sin(a)];
    [x, y] = [x * Math.cos(b) + y * Math.sin(b), y * Math.cos(b) - x * Math.sin(b)];
    return [x, y + pench.y, z];
  }
  const penchev = (v) => sub(pencher(add(v, [0, pench.y, 0])), [0, pench.y, 0]);
  const kBuste = (y) => Math.max(0, Math.min(1, (y - 4) / 14));

  // ---------- Dessin ----------
  const TRONC = [
    [-4, 8.5, 7, -0.8], [0, 11, 8.5, -0.8], [8, 9.6, 7.6, -0.5], [16, 8, 6.4, 0],
    [27, 10, 7.6, 1], [35, 11, 6.8, 0.3], [39.5, 8, 5, 0],
  ];
  const JUSTAU = [[-4, 8.7, 7.2, -0.8], [0, 11.2, 8.7, -0.8], [8, 9.8, 7.8, -0.5], [16, 8.2, 6.6, 0], [24, 9.7, 7.6, 0.8], [29, 10.4, 7.9, 1.1]];
  const JUPE = [[15.5, 8.7, 6, 0], [5, 12.2, 9.5, -0.3], [-7, 15, 12.5, -0.5]];
  // Part de la rotation des épaules à chaque hauteur du buste (0 à la taille, 1 aux épaules)
  const torsion = (y) => Math.max(0, Math.min(1, (y - 10) / 24));

  // Projection selon l'angle de vue et l'orientation du corps (0 = face, 90° = profil)
  let angle = 0, cos = 1, sin = 0;
  const P = (p) => [r1(p[0] * cos + p[2] * sin), r1(-p[1])];
  const prof = (p) => p[2] * cos - p[0] * sin; // plus c'est grand, plus c'est près de nous

  const rond = (c, r) => `M${r1(c[0] - r)} ${c[1]}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0`;
  function capsule(a3, b3, ra, rb, coul) {
    const a = P(a3), b = P(b3);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    let d = rond(a, ra) + rond(b, rb);
    if (l > 0.01) {
      const nx = -dy / l, ny = dx / l;
      d += `M${r1(a[0] + nx * ra)} ${r1(a[1] + ny * ra)}L${r1(b[0] + nx * rb)} ${r1(b[1] + ny * rb)}` +
           `L${r1(b[0] - nx * rb)} ${r1(b[1] - ny * rb)}L${r1(a[0] - nx * ra)} ${r1(a[1] - ny * ra)}Z`;
    }
    return `<path fill="${coul}" d="${d}"/>`;
  }

  // Courbe douce passant par des points (Catmull-Rom)
  function courbe(pts) {
    let d = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
    }
    return d;
  }
  // Bords gauche et droit d'une forme faite de sections ovales ; le haut du buste suit les épaules
  function bords(sections, yH, epaule) {
    const g = [], dr = [];
    if (pench.couche) {
      // Allongée : les bords sont pris perpendiculairement au dos (et pas à l'horizontale de l'écran)
      const proj = (v) => [v[0] * cos + v[2] * sin, -v[1]];
      const T = proj(penchev([0, 1, 0])), lt = Math.hypot(...T) || 1, n = [-T[1] / lt, T[0] / lt];
      for (const [y, w, e, c] of sections) {
        const q = proj(pencher([0, yH + y, c])), W = proj([w, 0, 0]), E = proj(penchev([0, 0, e]));
        const wn = W[0] * n[0] + W[1] * n[1], en = E[0] * n[0] + E[1] * n[1], l = Math.hypot(wn, en) || 1;
        const d = [(W[0] * wn + E[0] * en) / l, (W[1] * wn + E[1] * en) / l];
        g.push([r1(q[0] - d[0]), r1(q[1] - d[1])]);
        dr.push([r1(q[0] + d[0]), r1(q[1] + d[1])]);
      }
      return [g, dr];
    }
    for (const [y, w, e, c] of sections) {
      const tw = epaule * torsion(y), a = angle + tw;
      const co = Math.cos(a), si = Math.sin(a);
      const q = pencher([c * Math.sin(tw), yH + y, c * Math.cos(tw)], kBuste(y));
      const cx = q[0] * cos + q[2] * sin, demi = Math.hypot(w * co, e * si);
      g.push([r1(cx - demi), r1(-q[1])]);
      dr.push([r1(cx + demi), r1(-q[1])]);
    }
    return [g, dr];
  }
  function forme(sections, yH, epaule, coul, ferme = true) {
    const [g, dr] = bords(sections, yH, epaule);
    if (ferme) {
      const tour = [...g, ...dr.reverse()];
      return `<path fill="${coul}" d="M${tour[0][0]} ${tour[0][1]}${courbe([...tour, tour[0]])}Z"/>`;
    }
    const dRev = dr.slice().reverse();
    return `<path fill="${coul}" d="M${g[0][0]} ${g[0][1]}${courbe(g)}L${dRev[0][0]} ${dRev[0][1]}${courbe(dRev)}Z"/>`;
  }
  function jupe(yH) {
    const [g, dr] = bords(JUPE, yH, 0);
    const gb = g[g.length - 1], db = dr[dr.length - 1];
    const vagues = 5, pas = (gb[0] - db[0]) / vagues;
    let ourlet = "";
    const pv = (gb[1] - db[1]) / vagues, bas = pench.couche ? penchev([0, -3.2, 0]) : [0, -3.2, 0]; // le côté de l'ourlet
    const bx = bas[0] * cos + bas[2] * sin, by = -bas[1];
    for (let i = 1; i <= vagues; i++) {
      const x = db[0] + pas * i, y = db[1] + pv * i;
      ourlet += `Q${r1(x - pas / 2 + bx)} ${r1(pench.couche ? y - pv / 2 + by : y + 3.2)} ${r1(x)} ${r1(y)}`;
    }
    const dHaut = dr[0];
    return `<path fill="${COUL.jupe}" opacity="${COUL.jupeOpac}" d="M${g[0][0]} ${g[0][1]}${courbe(g)}${ourlet}${courbe(dr.slice().reverse())}Z"/>` +
      `<path stroke="${COUL.ruban}" stroke-width="2.4" stroke-linecap="round" fill="none" d="M${g[0][0] + 0.6} ${g[0][1]}L${dHaut[0] - 0.6} ${dHaut[1]}"/>`;
  }

  function dessinerJambe(j, loin) {
    const coul = loin ? COUL.collantLoin : COUL.collant;
    const chausson = loin ? COUL.chaussonLoin : COUL.chausson;
    const milieuPied = add(j.talon, mul(sub(j.pointe, j.talon), 0.3));
    let s = capsule(j.hanche, j.genou, 7.4, 4.7, coul) +
      capsule(j.genou, j.cheville, 4.6, 2.8, coul) +
      capsule(j.cheville, milieuPied, 2.9, 2.8, chausson) +
      capsule(j.talon, j.pointe, 2.7, 2.2, chausson);
    if (voirMuscles) {
      // Repère de chaque morceau : f = devant (sens du genou), l = dehors
      const repere = (A, B) => {
        const u = unite(sub(B, A)), f = orth(j.axe, u);
        return [f, mul(cross(u, f), -j.cote)];
      };
      s += musclesMembre(FORMES.cuisse, j.hanche, j.genou, 7.4, 4.7, ...repere(j.hanche, j.genou));
      s += musclesMembre(FORMES.tibia, j.genou, j.cheville, 4.6, 2.8, ...repere(j.genou, j.cheville));
    }
    return s;
  }

  // Les trois morceaux d'un bras, chacun rangé devant ou derrière le corps
  function morceauxBras(b, loin) {
    const coul = loin ? COUL.peauLoin : COUL.peau;
    const milieu = (a, c) => prof(mul(add(a, c), 0.5));
    return [
      { p: milieu(b.epaule, b.coude), s: capsule(b.epaule, b.coude, 3.3, 2.5, coul) + musclesBras(b) },
      { p: milieu(b.coude, b.poignet), s: capsule(b.coude, b.poignet, 2.4, 1.8, coul) },
      { p: milieu(b.poignet, b.main), s: capsule(b.poignet, b.main, 2, 1.5, coul) },
    ];
  }

  // Cheveux sur le dessus du crâne : la partie de la tête au-dessus de la ligne des cheveux
  // (un plan incliné qui passe par le front, les oreilles et la nuque).
  // Partie visible = contour de la tête au-dessus de la ligne + morceau de la ligne tourné vers nous.
  function calotte(V, R) {
    const r = 10.5, o = R([0, 0, 0]);
    const dirTete = (q) => unite(sub(R(q), o));
    const n = dirTete([0, 1, -0.6]), ax = dirTete([1, 0, 0]);
    const ay = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    const h = 0.12 * r, rc = Math.sqrt(r * r - h * h), centre = add(V, mul(n, h));
    const ecranD = [cos, 0, sin], ecranH = [0, 1, 0], versNous = [-sin, 0, cos];
    const N = 72, contour = [], ligne = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      const q = add(V, add(mul(ecranD, r * c), mul(ecranH, r * s)));
      contour.push({ p: P(q), ok: dot(sub(q, V), n) >= h });
      const l = add(centre, add(mul(ax, rc * c), mul(ay, rc * s)));
      ligne.push({ p: P(l), ok: dot(sub(l, V), versNous) >= 0 });
    }
    // Garde la suite continue des points « ok », dans l'ordre (elle peut passer par le début de la liste)
    const arc = (liste) => {
      const k = liste.findIndex((e, i) => e.ok && !liste[(i + N - 1) % N].ok);
      if (k < 0) return liste.every((e) => e.ok) ? liste.map((e) => e.p) : [];
      const res = [];
      for (let i = 0; i < N && liste[(k + i) % N].ok; i++) res.push(liste[(k + i) % N].p);
      return res;
    };
    const haut = arc(contour);
    let front = arc(ligne);
    if (haut.length < 2) return "";
    const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const fin = haut[haut.length - 1];
    if (front.length && d2(front[front.length - 1], fin) < d2(front[0], fin)) front = front.reverse();
    const pts = [...haut, ...front];
    return `<path fill="${COUL.cheveux}" d="M${pts.map((p) => p.join(" ")).join("L")}Z"/>`;
  }

  // Tête : pivote au cou (rotation, inclinaison sur le côté, menton baissé)
  function dessinerTete(yH, tete, epaule) {
    const pivot = [0, yH + 46, 0];
    const lacet = epaule + tete.lacet * RAD, incl = tete.incl * RAD, menton = tete.menton * RAD;
    const R = (q) => {
      let [x, y, z] = q;
      [y, z] = [y * Math.cos(menton) - z * Math.sin(menton), y * Math.sin(menton) + z * Math.cos(menton)];
      [x, y] = [x * Math.cos(incl) - y * Math.sin(incl), x * Math.sin(incl) + y * Math.cos(incl)];
      return pencher(add(pivot, tourne([x, y, z], lacet)));
    };
    const T = [0, 11, 0];
    const V = R(add(T, [0, -1, 1.5])); // centre du visage
    const face = (p) => { const n = mul(sub(p, V), 1 / 10); return n[2] * cos - n[0] * sin; };
    const bas = pencher([0, yH + 37, 0]), haut = R(add(T, [0, -8, 0]));
    let s = capsule(bas, haut, 3.2, 3, COUL.peau);
    if (voirMuscles) {
      const u = unite(sub(haut, bas)), f = orth(tourne([0, 0, 1], epaule), u);
      s += musclesMembre(FORMES.cou, bas, haut, 3.2, 3, f, cross(u, f));
    }
    // Chignon et petit nœud
    const chignon = P(R(add(T, [0, 13, -6])));
    s += `<circle cx="${chignon[0]}" cy="${chignon[1]}" r="5.6" fill="${COUL.cheveux}"/>`;
    const n = P(R(add(T, [0, 18.6, -6])));
    const sx = r1(Math.max(0.35, Math.abs(Math.cos(angle + lacet))) * 0.36);
    s += `<g transform="translate(${n[0]} ${n[1]}) scale(${sx} .36)" fill="${COUL.noeud}">` +
      `<path d="M0 0C-6-12-20-12-17 0C-20 11-6 11 0 0Z"/><path d="M0 0C6-12 20-12 17 0C20 11 6 11 0 0Z"/>` +
      `<circle r="4.5" fill="${COUL.noeudCentre}"/></g>`;
    // Cheveux, visage, nez
    const ch = P(R(add(T, [0, 2.5, -2.5])));
    s += `<circle cx="${ch[0]}" cy="${ch[1]}" r="11.5" fill="${COUL.cheveux}"/>`;
    const v = P(V);
    s += `<circle cx="${v[0]}" cy="${v[1]}" r="10" fill="${COUL.peau}"/>`;
    s += calotte(V, R);
    const local = (q) => R(add(add(T, [0, -1, 1.5]), q));
    const nez = P(local([0, -1.2, 10.2]));
    s += `<circle cx="${nez[0]}" cy="${nez[1]}" r="1.7" fill="${COUL.peau}"/>`;
    // Joues, yeux fermés, sourire : seulement s'ils sont tournés vers nous
    for (const c of [-1, 1]) {
      const joue = local([c * 5.6, -2.6, Math.sqrt(100 - 5.6 ** 2 - 2.6 ** 2)]);
      if (face(joue) > 0.2) { const j = P(joue); s += `<circle cx="${j[0]}" cy="${j[1]}" r="2.2" fill="${COUL.joues}" opacity=".5"/>`; }
    }
    const trait = (p3, larg, creux, coul) => {
      const f = face(p3);
      if (f < 0.15) return "";
      const p = P(p3), w = r1(larg * Math.max(0.4, f));
      return `<path d="M${r1(p[0] - w)} ${p[1]}Q${p[0]} ${r1(p[1] + creux)} ${r1(p[0] + w)} ${p[1]}" stroke="${coul}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    };
    for (const c of [-1, 1]) s += trait(local([c * 3.7, 0.8, Math.sqrt(100 - 3.7 ** 2 - 0.64)]), 1.9, 1.8, COUL.traits);
    s += trait(local([0, -4.3, Math.sqrt(100 - 4.3 ** 2)]), 1.6, 1.4, COUL.bouche);
    return s;
  }

  // ---------- Muscles ----------
  // Un muscle est dessiné comme une bande sur la surface d'un membre (un cylindre) ou du buste (des ovales).
  // Sur un membre, angle c en degrés : 0 = devant, 90 = dehors, 180 = derrière, -90 = dedans.
  // Sur le buste : 90 = devant, -90 = derrière, 0 = côté gauche de la danseuse, 180 = côté droit.
  // h = demi-largeur (degrés) ; k = d'où à où le long du membre (0 = en haut) ; y = hauteurs sur le buste ;
  // pic = endroit le plus large (0 à 1) ; plat = bords presque droits.
  const FORMES = {
    cuisse: [
      { m: "quadriceps", c: 4, h: 40, k: [0.06, 0.9], pic: 0.45 },   // droit de la cuisse
      { m: "quadriceps", c: 62, h: 32, k: [0.18, 0.88], pic: 0.5 },  // vaste externe
      { m: "quadriceps", c: -46, h: 30, k: [0.48, 0.96], pic: 0.72 }, // vaste interne : la « goutte » au-dessus du genou
      { m: "ischios", c: 180, h: 56, k: [0.1, 0.88], pic: 0.45 },
      { m: "adducteurs", c: -108, h: 44, k: [0.02, 0.66], pic: 0.18 },
    ],
    tibia: [
      { m: "mollets", c: -145, h: 36, k: [0.04, 0.62], pic: 0.3 }, // jumeau interne
      { m: "mollets", c: 145, h: 34, k: [0.04, 0.55], pic: 0.3 },  // jumeau externe
    ],
    bras: [{ m: "deltoides", c: 0, h: 86, k: [0, 0.45], pic: 0.22 }],
    cou: [
      { m: "cou", c: 52, h: 22, k: [0.05, 0.95], pic: 0.5 },
      { m: "cou", c: -52, h: 22, k: [0.05, 0.95], pic: 0.5 },
    ],
    buste: [
      { m: "abdos", c: 78, h: 11, y: [1, 25], pic: 0.5, plat: true },
      { m: "abdos", c: 102, h: 11, y: [1, 25], pic: 0.5, plat: true },
      { m: "obliques", c: 40, h: 22, y: [7, 24], pic: 0.45 },
      { m: "obliques", c: 140, h: 22, y: [7, 24], pic: 0.45 },
      { m: "fessiers", c: -54, h: 34, y: [-4, 9], pic: 0.4 },  // grand fessier
      { m: "fessiers", c: -126, h: 34, y: [-4, 9], pic: 0.4 },
      { m: "fessiers", c: 6, h: 26, y: [-3, 7], pic: 0.6 },    // moyen fessier, sur le côté de la hanche
      { m: "fessiers", c: 174, h: 26, y: [-3, 7], pic: 0.6 },
      { m: "dos", c: -66, h: 21, y: [8, 35], pic: 0.55 },
      { m: "dos", c: -114, h: 21, y: [8, 35], pic: 0.55 },
    ],
  };
  const N_MUSCLE = 12;
  // Largeur d'un muscle le long de sa longueur (0 aux deux bouts, 1 au plus large)
  function largeur(k, pic, plat) {
    const g = Math.log(0.5) / Math.log(pic);
    const b = Math.sin(Math.PI * Math.min(1, Math.max(0, k)) ** g);
    return b ** (plat ? 0.25 : 0.7);
  }
  // Partie visible d'un arc de surface : la moitié tournée vers nous est autour de l'angle phi
  const ecartAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function plageVisible(c, w, phi, lim) {
    const d = ecartAngle(c - phi);
    const lo = Math.max(d - w, -lim), hi = Math.min(d + w, lim);
    return hi - lo > 0.02 ? [phi + lo, phi + hi] : null;
  }
  // Ferme la forme : un bord à l'aller, l'autre au retour ; note les muscles qu'on voit vraiment
  function contourMuscle(m, g, d) {
    if (g.length < 2) return "";
    let aire = 0;
    const tour = [...g, ...d.slice().reverse()];
    for (let i = 0; i < tour.length; i++) {
      const a = tour[i], b = tour[(i + 1) % tour.length];
      aire += a[0] * b[1] - b[0] * a[1];
    }
    if (Math.abs(aire) / 2 > 1.5) vus.add(m);
    const dr = d.slice().reverse();
    return `M${g[0][0]} ${g[0][1]}${courbe(g)}L${dr[0][0]} ${dr[0][1]}${courbe(dr)}Z`;
  }
  // Muscles d'un membre de A à B (rayons ra → rb) ; f = devant, l = dehors (perpendiculaires à AB)
  function musclesMembre(formes, A, B, ra, rb, f, l) {
    const versNous = [-sin, 0, cos];
    const phi = Math.atan2(dot(versNous, l), dot(versNous, f));
    const parMuscle = {};
    for (const F of formes) {
      const g = [], d = [];
      for (let i = 0; i <= N_MUSCLE; i++) {
        const k = lerp(F.k[0], F.k[1], i / N_MUSCLE);
        const lim = plageVisible(F.c * RAD, F.h * RAD * largeur(i / N_MUSCLE, F.pic, F.plat), phi, 86 * RAD);
        if (!lim) continue;
        const centre = lerp3(A, B, k), r = lerp(ra, rb, k) * 0.95;
        const pt = (th) => P(add(centre, mul(add(mul(f, Math.cos(th)), mul(l, Math.sin(th))), r)));
        g.push(pt(lim[0])); d.push(pt(lim[1]));
      }
      const chemin = contourMuscle(F.m, g, d);
      if (chemin) (parMuscle[F.m] ||= []).push(chemin);
    }
    return Object.entries(parMuscle).map(([m, ds]) => peindre(m, ds)).join("");
  }
  function musclesBras(b) {
    if (!voirMuscles) return "";
    const u = unite(sub(b.coude, b.epaule));
    let f = sub(add(b.lat, [0, 0.8, 0]), mul(u, dot(add(b.lat, [0, 0.8, 0]), u)));
    f = len(f) < 0.2 ? orth([0, 0, 1], u) : unite(f);
    return musclesMembre(FORMES.bras, b.epaule, b.coude, 3.3, 2.5, f, cross(u, f));
  }
  // Section du buste à une hauteur y : [demi-largeur, demi-profondeur, décalage avant]
  function section(y) {
    let i = 0;
    while (i < TRONC.length - 2 && y > TRONC[i + 1][0]) i++;
    const a = TRONC[i], b = TRONC[i + 1];
    const k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
  }
  function musclesBuste(yH, epaule) {
    const parMuscle = {};
    for (const F of FORMES.buste) {
      const g = [], d = [];
      for (let i = 0; i <= N_MUSCLE; i++) {
        const y = lerp(F.y[0], F.y[1], i / N_MUSCLE);
        const [w, e, c] = section(y);
        const a = angle + epaule * torsion(y), co = Math.cos(a), si = Math.sin(a);
        const phi = Math.atan2(co / e, -si / w);
        const lim = plageVisible(F.c * RAD, F.h * RAD * largeur(i / N_MUSCLE, F.pic, F.plat), phi, 80 * RAD);
        if (!lim) continue;
        const tw = epaule * torsion(y);
        const pt = (th) => {
          const x = w * 0.95 * Math.cos(th), z = c + e * 0.95 * Math.sin(th);
          const q = pencher(tourne([x, yH + y, z], tw), kBuste(y));
          return [r1(q[0] * cos + q[2] * sin), r1(-q[1])];
        };
        g.push(pt(lim[0])); d.push(pt(lim[1]));
      }
      const chemin = contourMuscle(F.m, g, d);
      if (chemin) (parMuscle[F.m] ||= []).push(chemin);
    }
    return Object.entries(parMuscle).map(([m, ds]) => peindre(m, ds)).join("");
  }
  // Couleur vive : le muscle travaille ; pointillés : il s'étire ; pâle : il se repose
  function peindre(m, ds) {
    const coul = MUSCLES[m].coul;
    const etat = seul && seul !== m ? null : etats[m];
    const chemins = ds.map((d) => `<path d="${d}"/>`).join("");
    if (etat === "travaille") return `<g fill="${coul}" stroke="#fff" stroke-width=".35" stroke-opacity=".8" stroke-linejoin="round">${chemins}</g>`;
    if (etat === "etire") return `<g fill="${coul}" fill-opacity=".28" stroke="${coul}" stroke-width=".6" stroke-dasharray="1.4 1">${chemins}</g>`;
    return `<g fill="${coul}" opacity=".28">${chemins}</g>`;
  }

  // ---------- Les mouvements ----------
  // Chaque piste est une liste de [début, fin, [valeurs]] en temps (comptes).
  // Entre début et fin, on passe par toutes les valeurs sans s'arrêter.
  // Tête : lacet (tourner, + vers sa gauche), incl (pencher, + vers son épaule droite), menton (+ = baissé).
  // Corps : orient (+ = tournée vers sa gauche), epaule (rotation du haut du buste en plus).
  // parTemps : une valeur par temps ; on la tient, puis on rejoint la suivante à la fin du temps.
  // Ainsi, au début de chaque temps, la position est nette (utile quand on clique sur un temps).
  const parTemps = (liste) => liste.flatMap((a, i) => {
    const b = liste[(i + 1) % liste.length];
    return JSON.stringify(a) === JSON.stringify(b) ? [] : [[i + 0.4, i + 1, [a, b]]];
  });
  const phasesDe = (noms) => noms.map((nom, i) => [i, nom]);
  const CROISE = { orient: 45, epaule: -8 }, EFFACE = { orient: -45, epaule: 8 };
  // Muscles : liste de [début, fin, { muscle: rôle }] ; un rôle ["…", "etire"] = le muscle s'étire
  const EN_DEHORS = "tournent les cuisses vers l'extérieur : avec les petits rotateurs cachés dessous, ce sont eux qui font l'en-dehors";
  const DOS_BRAS = "gardent les épaules basses et le dos droit";
  const ANIMS = {
    "demi-plie": {
      titre: "Petite danseuse qui fait un demi-plié en première position, avec un port de bras",
      temps: 4, tempo: 0.8, pieds: "1re",
      phases: [[0, "Je descends"], [2, "Je remonte"]],
      pistes: {
        plie: [[0, 2, [0, 1]], [2, 4, [1, 0]]],
        bras: [[0, 2, ["2e", "bas"]], [2, 4, ["bas", "1re", "2e"]]],
        tete: [[0, 2, [{}, { menton: 12 }]], [2, 4, [{ menton: 12 }, { menton: 7 }, {}]]],
      },
      muscles: [
        [0, 2, {
          quadriceps: "freinent la descente : ils travaillent en s'allongeant",
          fessiers: "gardent les genoux bien ouverts au-dessus des pieds",
          adducteurs: "retiennent les genoux qui s'écartent",
          mollets: ["s'étirent : les talons restent collés au sol", "etire"],
          abdos: "gardent le bassin droit",
          deltoides: "retiennent les bras qui descendent",
          dos: DOS_BRAS,
        }],
        [2, 4, {
          quadriceps: "tendent les genoux pour remonter",
          fessiers: "poussent et gardent l'en-dehors jusqu'en haut",
          adducteurs: "rapprochent les cuisses pour revenir en 1re",
          abdos: "gardent le bassin droit",
          deltoides: "lèvent les bras en 1re puis les ouvrent en 2e",
          dos: DOS_BRAS,
        }],
      ],
    },
    "positions-bras": {
      titre: "Petite danseuse qui montre les positions des bras, de la position préparatoire à la cinquième en couronne",
      temps: 8, tempo: 1.1, pieds: "1re",
      phases: phasesDe(["Position préparatoire", "1re position", "2e position", "3e position", "4e position",
        "5e position, en couronne", "On ouvre en 2e", "Retour en bas"]),
      pistes: {
        bras: parTemps(["bas", "1re", "2e", "3e", "4e", "5e", "2e", "bas"]),
        tete: parTemps([{ menton: 10 }, { menton: 6 }, {}, { lacet: -10, menton: 3 }, { menton: -3 }, { menton: -6 }, {}, { menton: 10 }]),
      },
      muscles: [
        [0, 1, { deltoides: "tiennent les bras arrondis, sans les laisser tomber", dos: DOS_BRAS }],
        [1, 3, { deltoides: "lèvent les bras et soutiennent les coudes", dos: DOS_BRAS }],
        [3, 6, {
          deltoides: "lèvent les bras et soutiennent les coudes",
          dos: "gardent les épaules basses même quand les bras montent",
          abdos: "empêchent le dos de se cambrer quand les bras montent",
        }],
        [6, 8, { deltoides: "retiennent les bras qui descendent", dos: DOS_BRAS }],
      ],
    },
    "positions-pieds": {
      titre: "Petite danseuse qui montre les cinq positions des pieds",
      temps: 5, tempo: 1.2, pieds: "1re",
      phases: phasesDe(["1re position", "2e position", "3e position", "4e position (croisée)", "5e position"]),
      pistes: {
        pieds: parTemps(["1re", "2e", "3e", "4e", "5e"]),
        tete: [[0, 1, [{ menton: 8 }, { menton: 8 }]]], // le regard reste sur les pieds
      },
      muscles: [1, 2, 3, 4, 5].map((n) => [n - 1, n, {
        fessiers: EN_DEHORS,
        adducteurs: [
          "serrent les talons l'un contre l'autre",
          "restent actifs, même jambes écartées",
          "serrent les jambes l'une contre l'autre",
          "gardent les jambes serrées malgré l'écart",
          "serrent fort pour croiser les jambes",
        ][n - 1],
        quadriceps: "tendent les genoux",
        abdos: "tiennent le bassin droit",
      }]),
    },
    "epaulements": {
      titre: "Petite danseuse en cinquième position qui montre les orientations en face, croisé et effacé",
      temps: 8, tempo: 1, pieds: "5e",
      phases: phasesDe(["En face", "Croisé", "Croisé", "En face", "En face", "Effacé", "Effacé", "En face"]),
      pistes: {
        corps: parTemps([{}, CROISE, CROISE, {}, {}, EFFACE, EFFACE, {}]),
        tete: parTemps([{}, { lacet: -22 }, { lacet: -22 }, {}, {}, { lacet: 22 }, { lacet: 22 }, {}]),
      },
      muscles: (() => {
        const base = {
          fessiers: "gardent l'en-dehors et les hanches stables",
          adducteurs: "serrent la 5e",
          dos: "gardent le buste droit",
        };
        const tourne = {
          ...base,
          obliques: "tournent un peu le haut du buste par rapport aux hanches",
          cou: "tournent la tête vers le public",
        };
        return [[0, 1, base], [1, 3, tourne], [3, 5, base], [5, 7, tourne], [7, 8, base]];
      })(),
    },
  };

  // ---------- Les autres pas ----------
  const fixe = (v, n) => [[0, n, [v, v]]]; // une valeur qui ne change pas
  // Suite continue de positions, une par temps : on glisse de l'une à l'autre sans s'arrêter, puis on recommence
  const enchaine = (liste) => liste.map((v, i) => [i, i + 1, [v, liste[(i + 1) % liste.length]]]);
  const decaler = (piste, d) => piste.map(([a, b, v]) => [a + d, b + d, v]);
  // Pieds de la jambe qui travaille (x vers l'extérieur de sa jambe)
  const plat = (xo, z, p = 0) => point(xo, C.cheville, z, p);                    // pied posé (p = 1 : tendu en l'air)
  const demi = (xo, z) => plat(xo, z, 0.72);                                      // sur la demi-pointe (hanches montées de 12 cm : saut 12)
  const cou = point(-3, 15, 5), couD = point(-3, 15, -6);                         // cou-de-pied devant, derrière
  const retire = point(-6, 46, 4);                                                // pointe contre le genou de la jambe de terre
  const D5 = plat(-4, 1.3), G5 = plat(-4, -1.3);                                  // pied de devant, de derrière en 5e
    const entretien = "tiennent le bassin droit";
  Object.assign(ANIMS, {
    "releve": {
      haut: 14,
      titre: "Petite danseuse qui fait un relevé en première position : demi-plié, montée sur les demi-pointes, descente",
      temps: 5, tempo: 0.9, pieds: "1re",
      phases: phasesDe(["Demi-plié", "Je pousse et je monte", "En haut, bien grandie", "Je redescends en retenant", "Je tends les jambes"]),
      pistes: {
        plie: [[0, 1, [0, 1]], [1, 2, [1, 0]], [3, 4, [0, 1]], [4, 5, [1, 0]]],
        releve: [[1, 2, [0, 1]], [3, 4, [1, 0]]],
        bras: fixe("2e", 5),
        tete: fixe({ menton: -2 }, 5),
      },
      muscles: [
        [0, 1, { quadriceps: "freinent la descente", fessiers: "gardent l'en-dehors", adducteurs: "retiennent les genoux qui s'écartent", abdos: entretien }],
        [1, 3, { mollets: "poussent le sol et montent les talons", quadriceps: "tendent les genoux", adducteurs: "serrent les jambes l'une contre l'autre", fessiers: "gardent l'en-dehors", abdos: "grandissent le buste" }],
        [3, 5, { mollets: ["retiennent les talons qui redescendent", "etire"], quadriceps: "freinent le plié", adducteurs: "gardent les jambes serrées", abdos: entretien }],
      ],
    },
    "releve-direct": {
      haut: 14,
      titre: "Petite danseuse qui monte sur les demi-pointes, jambes tendues, puis redescend",
      temps: 4, tempo: 0.8, pieds: "1re",
      phases: phasesDe(["Je monte sur les demi-pointes", "En haut, bien grandie", "Je redescends en retenant", "Jambes tendues"]),
      pistes: {
        releve: [[0, 1, [0, 1]], [2, 3, [1, 0]]],
        bras: fixe("2e", 4),
        tete: fixe({ menton: -2 }, 4),
      },
      muscles: [
        [0, 2, { mollets: "poussent le sol et montent les talons", quadriceps: "gardent les genoux tendus", adducteurs: "serrent les jambes l'une contre l'autre", fessiers: "gardent l'en-dehors", abdos: "grandissent le buste" }],
        [2, 4, { mollets: ["retiennent les talons qui redescendent", "etire"], quadriceps: "gardent les genoux tendus", adducteurs: "gardent les jambes serrées", abdos: entretien }],
      ],
    },
    "battement-tendu": {
      titre: "Petite danseuse qui fait des battements tendus devant, sur le côté puis derrière, la jambe gauche travaille",
      temps: 8, tempo: 0.8, pieds: "1re",
      phases: phasesDe(["1re position", "Tendu devant", "Je reviens", "Tendu à la seconde", "Je reviens", "Tendu derrière", "Je reviens", "1re position"]),
      pistes: {
        jg: parTemps([SOL, tendu(0), SOL, tendu(90), SOL, tendu(180), SOL, SOL]),
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 1, { quadriceps: "tendent le genou de la jambe de terre", fessiers: "gardent l'en-dehors de la jambe libre", abdos: entretien }],
        [1, 2, { quadriceps: "tendent le genou de la jambe qui glisse", mollets: "déroulent le pied jusqu'à la pointe", fessiers: "gardent l'en-dehors", abdos: entretien }],
        [2, 3, { adducteurs: "ramènent la jambe vers la 1re position", mollets: "retiennent le pied qui redescend", abdos: entretien }],
        [3, 4, { quadriceps: "tendent le genou", mollets: "déroulent le pied jusqu'à la pointe", fessiers: "ouvrent la jambe sur le côté, en-dehors", abdos: entretien }],
        [4, 5, { adducteurs: "ramènent la jambe vers la 1re position", mollets: "retiennent le pied qui redescend", abdos: entretien }],
        [5, 6, { quadriceps: "tendent le genou", fessiers: "envoient la jambe derrière en gardant l'en-dehors", mollets: "tendent le pied", dos: "gardent le buste droit" }],
        [6, 8, { adducteurs: "ramènent la jambe vers la 1re position", mollets: "retiennent le pied qui redescend", abdos: entretien }],
      ],
    },
    "rond-de-jambe": {
      titre: "Petite danseuse qui fait un rond de jambe à terre en dehors, de devant vers derrière, puis en dedans",
      temps: 8, tempo: 0.9, pieds: "1re",
      phases: phasesDe(["Tendu devant", "Je passe sur le côté", "Je passe derrière", "Je reviens en 1re", "En dedans : tendu derrière", "Je passe sur le côté", "Je passe devant", "Je reviens en 1re"]),
      pistes: {
        jg: [
          [0, 1, [SOL, tendu(0)]], [1, 2, [tendu(0), tendu(45), tendu(90)]], [2, 3, [tendu(90), tendu(135), tendu(180)]], [3, 4, [tendu(180), SOL]],
          [4, 5, [SOL, tendu(180)]], [5, 6, [tendu(180), tendu(135), tendu(90)]], [6, 7, [tendu(90), tendu(45), tendu(0)]], [7, 8, [tendu(0), SOL]],
        ],
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 1, { quadriceps: "tendent le genou", fessiers: "gardent l'en-dehors", abdos: entretien }],
        [1, 3, { fessiers: "tournent la jambe en gardant l'en-dehors", adducteurs: "guident la jambe qui passe devant et derrière", quadriceps: "gardent le genou tendu", mollets: "gardent la pointe tendue au sol", abdos: "gardent les hanches de face, sans les tourner" }],
        [3, 4, { adducteurs: "ramènent le pied en 1re", mollets: "retiennent le pied qui se pose", abdos: entretien }],
        [4, 7, { fessiers: "tournent la jambe en gardant l'en-dehors", adducteurs: "guident la jambe qui passe derrière et devant", quadriceps: "gardent le genou tendu", mollets: "gardent la pointe tendue au sol", abdos: "gardent les hanches de face, sans les tourner" }],
        [7, 8, { adducteurs: "ramènent le pied en 1re", mollets: "retiennent le pied qui se pose", abdos: entretien }],
      ],
    },
    "pas-de-bourree": (() => {
      // La moitié du pas : W = le pied qui était derrière (il travaille), S = l'autre. La 2e moitié échange les rôles.
      const W = [[0, 1, [G5, couD]], [1, 2, [couD, demi(-8, -3)]], [2, 3, [demi(-8, -3), demi(-8, -3)]], [3, 4, [demi(-8, -3), D5]]];
      const S = [[0, 1, [D5, D5]], [1, 2, [D5, demi(-4, 1.3)]], [2, 3, [demi(-4, 1.3), demi(5, 1)]], [3, 4, [demi(5, 1), G5]]];
      const montee = [[1, 2, [1, 0]], [3, 4, [0, 1]]], haut = [[1, 2, [0, 12]], [3, 4, [12, 0]]];
      return {
        haut: 14,
        titre: "Petite danseuse qui fait des pas de bourrée dessous, en cinquième position, sur les demi-pointes",
        temps: 8, tempo: 0.7, pieds: "5e-inv",
        phases: phasesDe(["Demi-plié, pied au cou-de-pied", "Je pose le pied derrière, sur les demi-pointes", "Petit pas de côté", "Je ferme devant en demi-plié",
          "Demi-plié, pied au cou-de-pied", "Je pose le pied derrière, sur les demi-pointes", "Petit pas de côté", "Je ferme devant en demi-plié"]),
        pistes: {
          jd: [...W, ...decaler(S, 4)], jg: [...S, ...decaler(W, 4)],
          plie: [...montee, ...decaler(montee, 4)], saut: [...haut, ...decaler(haut, 4)],
          bras: fixe("1re", 8),
          tete: fixe({ menton: 2 }, 8),
        },
        muscles: [0, 4].flatMap((d) => [
          [d, d + 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
          [d + 1, d + 2, { mollets: "montent les talons : demi-pointes", quadriceps: "tendent les genoux", adducteurs: "serrent la 5e", abdos: "grandissent le buste" }],
          [d + 2, d + 3, { mollets: "tiennent les demi-pointes pendant le petit pas", adducteurs: "rapprochent les pieds", fessiers: "gardent l'en-dehors", abdos: "grandissent le buste" }],
          [d + 3, d + 4, { quadriceps: "freinent la descente en demi-plié", mollets: ["retiennent les talons qui redescendent", "etire"], adducteurs: "serrent la 5e", abdos: entretien }],
        ]),
      };
    })(),
    "battement-frappe": {
      titre: "Petite danseuse qui fait des battements frappés devant, sur le côté puis derrière, en partant du cou-de-pied",
      temps: 8, tempo: 0.7, pieds: "1re",
      phases: phasesDe(["Cou-de-pied", "Je frappe devant", "Cou-de-pied", "Je frappe à la seconde", "Cou-de-pied derrière", "Je frappe derrière", "Cou-de-pied derrière", "Cou-de-pied"]),
      pistes: {
        jg: parTemps([cou, leve(40, 0), cou, leve(40, 90), couD, leve(40, 180), couD, cou]),
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 8, { quadriceps: "tendent le genou d'un coup", mollets: "tendent le pied vivement", fessiers: "gardent l'en-dehors", ischios: "ramènent le pied au cou-de-pied", abdos: entretien }],
      ],
    },
    "developpe": {
      larg: 50,
      titre: "Petite danseuse qui fait un développé devant, en cinquième position",
      temps: 8, tempo: 0.9, pieds: "5e",
      phases: phasesDe(["5e position", "Cou-de-pied", "Retiré", "Je déplie devant", "Je tiens", "Je pose la pointe", "Je ferme en 5e", "5e position"]),
      pistes: {
        jg: enchaine([SOL, cou, retire, leve(85, 0), leve(85, 0), tendu(0), SOL, SOL]),
        corps: enchaine([{}, {}, {}, { avant: -3 }, { avant: -3 }, {}, {}, {}]),
        bras: [[0, 3, ["bas", "1re"]], [3, 4, ["1re", "2e"]], [6, 8, ["2e", "bas"]]],
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 2, { quadriceps: "tendent le genou de la jambe de terre", fessiers: "gardent l'en-dehors", abdos: entretien }],
        [2, 3, { quadriceps: "montent le genou", fessiers: "ouvrent le genou sur le côté", abdos: "tiennent le buste droit" }],
        [3, 5, { quadriceps: "déplient le genou et tiennent la jambe", ischios: ["s'étirent à l'arrière de la jambe levée", "etire"], fessiers: "gardent l'en-dehors", abdos: "gardent le bassin stable", dos: "gardent le buste droit" }],
        [5, 8, { quadriceps: "freinent la jambe qui redescend", adducteurs: "ramènent la jambe en 5e", abdos: entretien }],
      ],
    },
    "pirouette": {
      haut: 14,
      titre: "Petite danseuse qui fait une pirouette en dehors depuis la quatrième position, sur la demi-pointe de la jambe avant",
      temps: 8, tempo: 0.8, pieds: "4e",
      phases: phasesDe(["4e position en plié, bras prêts", "Je pousse et je monte", "Retiré, bras en 1re", "Je tourne", "Je tourne", "Je tourne", "Je pose la jambe derrière", "4e position en plié"]),
      pistes: {
        pieds: [[1, 2, ["4e", "1re"]], [5, 6, ["1re", "4e"]]],
        jg: enchaine([SOL, SOL, retire, retire, retire, retire, SOL, SOL]).map(([a, b, v]) => [a, b, v]),
        plie: [[1, 2, [1, 0]], [5.5, 6.5, [0, 1]]],
        releve: [[1, 2, [0, 1]], [5, 6, [1, 0]]],
        corps: [[2.5, 5, [{ orient: 0 }, { orient: -360 }]]],
        bras: [[0, 1, ["prepa", "prepa"]], [1, 2, ["prepa", "1re"]], [5, 6, ["1re", "prepa"]]],
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié, prêts à pousser", fessiers: "gardent l'en-dehors", abdos: entretien }],
        [1, 3, { mollets: "poussent le sol et montent sur la demi-pointe", quadriceps: "tendent le genou d'appui", fessiers: "gardent l'en-dehors du retiré", abdos: "rentrent le ventre pour rester droite", deltoides: "ferment les bras devant" }],
        [3, 5, { mollets: "tiennent la demi-pointe sans trembler", abdos: "gardent le buste très droit", obliques: "serrent la taille pour tourner d'un bloc", fessiers: "gardent le genou ouvert", deltoides: "tiennent les bras arrondis" }],
        [5, 8, { quadriceps: "amortissent le retour en plié", mollets: ["retiennent les talons qui redescendent", "etire"], abdos: entretien, deltoides: "rouvrent les bras" }],
      ],
    },
    "entrechat-quatre": {
      haut: 38,
      titre: "Petite danseuse qui fait un entrechat quatre depuis la cinquième position : saut, battements des jambes, réception",
      temps: 6, tempo: 0.7, pieds: "5e",
      phases: phasesDe(["Demi-plié", "Je saute, jambes tendues", "Je bats les jambes", "Je retombe", "Demi-plié", "Je me redresse"]),
      pistes: {
        plie: [[0, 1, [0, 1]], [1, 2, [1, 0]], [2.5, 3.2, [0, 1]], [4, 5, [1, 0]]],
        saut: [[1, 2.1, [0, 32]], [2.1, 3.1, [32, 0]]],
        pointes: [[1.2, 1.8, [0, 1]], [2.6, 3.1, [1, 0]]],
        pieds: [[1.7, 2.6, ["5e", "1re", "5e-inv", "1re", "5e"]]],
        bras: fixe("bas", 6),
        tete: fixe({}, 6),
      },
      muscles: [
        [0, 1, { quadriceps: "freinent la descente", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [1, 2, { mollets: "poussent le sol", quadriceps: "tendent les genoux d'un coup", fessiers: "gardent l'en-dehors en l'air", abdos: "tiennent le buste droit" }],
        [2, 3, { adducteurs: "croisent et décroisent les jambes très vite", mollets: "gardent les pieds tendus", quadriceps: "gardent les genoux tendus", abdos: "tiennent le buste droit" }],
        [3, 6, { quadriceps: "amortissent la réception", mollets: ["amortissent en déroulant les pieds", "etire"], fessiers: "gardent l'en-dehors", abdos: entretien }],
      ],
    },
    "grand-jete": {
      larg: 56,
      haut: 40,
      titre: "Petite danseuse qui fait un grand jeté : élan, saut avec les jambes ouvertes devant et derrière, réception sur la jambe avant",
      temps: 6, tempo: 0.75, pieds: "1re", vue: "profil",
      phases: phasesDe(["Élan en demi-plié", "Je lance la jambe avant", "Les jambes s'ouvrent en l'air", "Je retombe sur la jambe avant", "Je ferme", "Je reviens au départ"]),
      pistes: {
        plie: [[0, 1, [0, 1]], [1, 1.8, [1, 0]], [2.7, 3.3, [0, 1]], [4, 5, [1, 0]]],
        saut: [[1, 2.2, [0, 30]], [2.2, 3.3, [30, 0]]],
        corps: [[1, 3.3, [{ dz: 0 }, { dz: 16 }]], [5, 6, [{ dz: 16 }, { dz: 0 }]]],
        jd: [[1, 2.2, [SOL, leve(90, 0)]], [2.2, 3.3, [leve(90, 0), SOL]]],
        jg: [[1, 2.2, [SOL, leve(88, 180)]], [2.2, 3.3, [leve(88, 180), leve(70, 180)]], [4, 5, [leve(70, 180), SOL]]],
        bras: [[0, 1, ["bas", "1re"]], [1, 2.2, ["1re", "jete"]], [4, 5, ["jete", "bas"]]],
        tete: fixe({ menton: -4 }, 6),
      },
      muscles: [
        [0, 1, { quadriceps: "freinent la descente", fessiers: "préparent la poussée", abdos: entretien }],
        [1, 3, { quadriceps: "poussent le sol et lancent la jambe avant", fessiers: "lancent la jambe avant et envoient l'autre derrière", ischios: ["s'étirent derrière la jambe avant", "etire"], mollets: "tendent les pieds", dos: "gardent le buste haut", abdos: "gardent le buste droit pendant que les jambes s'ouvrent", deltoides: "ouvrent les bras" }],
        [3, 6, { quadriceps: "amortissent la réception", mollets: ["amortissent la réception", "etire"], fessiers: "tiennent la jambe arrière", abdos: entretien }],
      ],
    },
    "grand-plie": {
      titre: "Petite danseuse qui fait un grand plié en première position : elle descend, les talons se lèvent, puis elle remonte",
      temps: 6, tempo: 1.1, pieds: "1re",
      phases: phasesDe(["Demi-plié", "Les talons quittent le sol", "Grand plié, cuisses presque à l'horizontale", "Je remonte, talons posés", "Demi-plié", "Je tends les jambes"]),
      pistes: {
        plie: [[0, 1, [0, 1]], [1, 2.5, [1, 2]], [3, 4, [2, 1]], [4, 5, [1, 1]], [5, 6, [1, 0]]],
        releve: [[1.4, 2.5, [0, 0.7]], [3, 3.8, [0.7, 0]]],
        bras: [[0, 6, ["2e", "2e"]]],
        tete: fixe({ menton: -2 }, 6),
      },
      muscles: [
        [0, 1, { quadriceps: "freinent la descente", fessiers: "gardent les genoux ouverts", adducteurs: "retiennent les genoux", abdos: entretien }],
        [1, 3, { quadriceps: "freinent de plus en plus fort la descente", fessiers: "gardent l'en-dehors : genoux au-dessus des pieds", adducteurs: "retiennent les genoux qui s'écartent", mollets: ["s'étirent à fond", "etire"], abdos: "gardent le dos droit, sans bascule du bassin" }],
        [3, 6, { quadriceps: "poussent pour remonter", fessiers: "gardent l'en-dehors jusqu'en haut", adducteurs: "rapprochent les cuisses", mollets: "reposent les talons le plus tôt possible", abdos: entretien }],
      ],
    },
    "sous-sus": {
      haut: 14,
      titre: "Petite danseuse qui fait un sous-sus : en cinquième position, elle monte sur les demi-pointes en serrant les jambes, puis redescend",
      temps: 4, tempo: 1, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "Je monte, les pieds serrés", "En haut, comme un seul pied", "Je redescends en demi-plié"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 2, [1, 0]], [3, 4, [0, 1]]],
        releve: [[1, 2, [0, 1]], [3, 4, [1, 0]]],
        pieds: [[1, 2, ["5e", "5e-serre"]], [3, 4, ["5e-serre", "5e"]]],
        bras: [[0, 1, ["bas", "1re"]], [3, 4, ["1re", "bas"]]],
        tete: fixe({}, 4),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [1, 3, { mollets: "poussent et tiennent les demi-pointes", adducteurs: "serrent les jambes l'une contre l'autre, comme une seule", fessiers: "gardent l'en-dehors", quadriceps: "tendent les genoux", abdos: "grandissent le buste" }],
        [3, 4, { quadriceps: "freinent le plié", mollets: ["retiennent les talons qui redescendent", "etire"], adducteurs: "gardent les jambes serrées", abdos: entretien }],
      ],
    },
    "battement-jete": {
      titre: "Petite danseuse qui fait des battements jetés devant, sur le côté puis derrière, la pointe juste au-dessus du sol",
      temps: 8, tempo: 0.6, pieds: "1re",
      phases: phasesDe(["1re position", "Jeté devant", "Je ferme", "Jeté à la seconde", "Je ferme", "Jeté derrière", "Je ferme", "1re position"]),
      pistes: {
        jg: parTemps([SOL, leve(42, 0), SOL, leve(42, 90), SOL, leve(42, 180), SOL, SOL]),
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 8, { quadriceps: "tendent le genou d'un coup sec", mollets: "tendent le pied qui brosse le sol", fessiers: "gardent l'en-dehors", adducteurs: "ramènent la jambe en 1re", abdos: entretien }],
      ],
    },
    "retire": {
      titre: "Petite danseuse qui fait un retiré : la pointe du pied glisse du cou-de-pied jusqu'au genou de l'autre jambe",
      temps: 6, tempo: 1, pieds: "5e",
      phases: phasesDe(["5e position", "Cou-de-pied", "Retiré, genou ouvert", "Je tiens", "Je redescends", "Je ferme en 5e"]),
      pistes: {
        jg: enchaine([SOL, cou, retire, retire, cou, SOL]),
        bras: [[0, 1, ["bas", "1re"]], [4, 5, ["1re", "bas"]]],
        tete: fixe({}, 6),
      },
      muscles: [
        [0, 2, { quadriceps: "tendent le genou de la jambe de terre", fessiers: "gardent l'en-dehors de la jambe libre", abdos: entretien }],
        [2, 4, { fessiers: "ouvrent le genou sur le côté et tiennent l'en-dehors", quadriceps: "tiennent la cuisse levée", mollets: "gardent le pied tendu", abdos: "gardent le bassin droit" }],
        [4, 6, { adducteurs: "ramènent le pied vers la jambe de terre", mollets: "gardent le pied tendu", abdos: entretien }],
      ],
    },
    "battement-fondu": {
      titre: "Petite danseuse qui fait des battements fondus : elle plie la jambe de terre, puis tend les deux jambes ensemble devant, sur le côté puis derrière",
      temps: 8, tempo: 1, pieds: "1re",
      phases: phasesDe(["Je plie, pied au cou-de-pied", "Je tends devant", "Je plie, pied au cou-de-pied", "Je tends à la seconde", "Je plie, pied au cou-de-pied", "Je tends derrière", "Je plie, pied au cou-de-pied", "Je tends les jambes, 1re"]),
      pistes: {
        jg: enchaine([SOL, cou, leve(40, 0), cou, leve(40, 90), cou, leve(40, 180), cou]).map(([a, b, v]) => [a, b, v]),
        plie: enchaine([0, 1, 0, 1, 0, 1, 0, 1]),
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 8, { quadriceps: "freinent le plié, puis tendent les genoux", fessiers: "gardent l'en-dehors", mollets: "tendent le pied de la jambe libre", abdos: entretien }],
      ],
    },
    "grand-battement": {
      larg: 50,
      titre: "Petite danseuse qui fait des grands battements devant, sur le côté puis derrière",
      temps: 8, tempo: 0.7, pieds: "1re",
      phases: phasesDe(["1re position", "Grand battement devant", "Je ferme", "Grand battement à la seconde", "Je ferme", "Grand battement derrière", "Je ferme", "1re position"]),
      pistes: {
        jg: parTemps([SOL, leve(105, 0), SOL, leve(105, 90), SOL, leve(98, 180), SOL, SOL]),
        corps: parTemps([{}, { avant: -8 }, {}, { laterale: -8 }, {}, { avant: 10 }, {}, {}]),
        bras: fixe("2e", 8),
        tete: fixe({ menton: -2 }, 8),
      },
      muscles: [
        [0, 8, { quadriceps: "lancent la jambe d'un coup, genou tendu", fessiers: "lèvent la jambe et gardent l'en-dehors", ischios: ["s'étirent pendant que la jambe monte", "etire"], abdos: "gardent le bassin immobile", dos: "gardent le buste haut" }],
      ],
    },
    "cambre": {
      titre: "Petite danseuse qui fait un port de bras cambré : bras en couronne, penché en avant, puis cambré en arrière",
      temps: 8, tempo: 1, pieds: "5e", vue: "profil",
      phases: phasesDe(["Bras en couronne", "Je penche en avant", "Dos long, je me penche", "Je remonte en déroulant", "Je me grandis", "Je cambre le haut du dos", "Je reviens droite", "J'ouvre le bras en 2e"]),
      pistes: {
        bras: [[0, 1, ["2e", "4e"]], [6, 7, ["4e", "2e"]]],
        corps: [[1, 3, [{}, { avant: 38 }]], [3, 4, [{ avant: 38 }, {}]], [5, 6, [{}, { avant: -20 }]], [6, 7, [{ avant: -20 }, {}]]],
        tete: [[1, 3, [{}, { menton: 10 }]], [3, 4, [{ menton: 10 }, {}]], [5, 6, [{}, { menton: -14 }]], [6, 7, [{ menton: -14 }, {}]]],
      },
      muscles: [
        [0, 1, { deltoides: "montent le bras en couronne", dos: "gardent les épaules basses", abdos: "grandissent le buste" }],
        [1, 4, { dos: ["s'étirent pendant que le buste se penche", "etire"], ischios: ["s'étirent derrière les jambes", "etire"], abdos: "gardent le ventre rentré, le dos long", deltoides: "gardent le bras en couronne" }],
        [4, 7, { dos: "cambrent le haut du dos, sans casser le bas", abdos: ["s'étirent devant le buste", "etire"], deltoides: "gardent le bras en couronne", fessiers: "gardent les hanches stables" }],
        [7, 8, { deltoides: "ouvrent le bras en 2e", dos: "gardent les épaules basses" }],
      ],
    },
    "temps-lie": {
      titre: "Petite danseuse qui fait un temps lié : demi-plié, la jambe de devant glisse en quatrième, les jambes se tendent, puis elle ferme en cinquième",
      temps: 5, tempo: 1.1, pieds: "5e", vue: "profil",
      phases: phasesDe(["Demi-plié en 5e, bras en 1re", "La jambe de devant glisse en 4e", "Je passe le poids et je tends", "L'autre pied est pointé derrière", "Je ferme en 5e"]),
      pistes: {
        plie: [[0, 1, [0, 1]], [2, 3, [1, 0]]],
        jd: [[1, 2, [D5, plat(-5, 24)]], [2, 3, [plat(-5, 24), plat(-5, 12)]], [4, 5, [plat(-5, 12), D5]]],
        jg: [[2, 3, [G5, tendu(180)]], [4, 5, [tendu(180), G5]]],
        corps: [[2, 3, [{ dz: 0 }, { dz: 12 }]], [4, 5, [{ dz: 12 }, { dz: 0 }]]],
        bras: [[0, 1, ["bas", "1re"]], [2, 3, ["1re", "2e"]], [4, 5, ["2e", "bas"]]],
        tete: fixe({}, 5),
      },
      muscles: [
        [0, 2, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [2, 4, { quadriceps: "poussent et tendent les genoux", fessiers: "gardent l'en-dehors pendant que le poids passe", adducteurs: "rapprochent les cuisses", mollets: "tendent le pied de derrière", abdos: "gardent le buste droit" }],
        [4, 5, { adducteurs: "ramènent le pied en 5e", abdos: entretien }],
      ],
    },
    "arabesque": {
      larg: 50,
      titre: "Petite danseuse qui fait une arabesque : tendu derrière, jambe levée derrière elle, buste un peu penché, un bras devant",
      temps: 6, tempo: 1, pieds: "5e", vue: "profil",
      phases: phasesDe(["5e position", "Tendu derrière", "Je lève la jambe derrière", "Je tiens l'arabesque", "Je redescends", "Je ferme en 5e"]),
      pistes: {
        jg: enchaine([SOL, tendu(180), leve(85, 180), leve(85, 180), tendu(180), SOL]),
        corps: [[1, 3, [{}, { avant: 16 }]], [4, 5, [{ avant: 16 }, {}]]],
        bras: [[0, 2, ["bas", "arabesque"]], [4, 5, ["arabesque", "bas"]]],
        tete: [[2, 3, [{}, { menton: -5 }]], [4, 5, [{ menton: -5 }, {}]]],
      },
      muscles: [
        [0, 1, { quadriceps: "tendent le genou de la jambe de terre", abdos: entretien }],
        [1, 4, { fessiers: "lèvent la jambe derrière et gardent l'en-dehors", dos: "gardent le buste haut et allongé", ischios: ["s'étirent à l'arrière de la jambe d'appui", "etire"], abdos: "protègent le bas du dos : ventre rentré", quadriceps: "gardent le genou tendu" }],
        [4, 6, { quadriceps: "freinent la jambe qui redescend", adducteurs: "ramènent la jambe en 5e", abdos: entretien }],
      ],
    },
    "balance": {
      haut: 6,
      titre: "Petite danseuse qui fait un balancé en trois temps : pas de côté en demi-plié, pied derrière sur la demi-pointe, retour sur le premier pied",
      temps: 3, tempo: 0.8, pieds: "5e",
      phases: phasesDe(["1 : pas de côté en demi-plié", "2 : l'autre pied derrière, demi-pointe", "3 : je reviens en demi-plié"]),
      pistes: {
        jd: [[0, 1, [D5, plat(12, 0)]], [1, 2, [plat(12, 0), plat(12, 0)]], [2, 3, [plat(12, 0), D5]]],
        jg: [[0, 1, [G5, G5]], [1, 2, [G5, point(2, 13, -6, 0.6)]], [2, 3, [point(2, 13, -6, 0.6), G5]]],
        plie: [[0, 1, [0, 1]], [1, 2, [1, 0.2]], [2, 3, [0.2, 0]]],
        corps: [[0, 1, [{}, { dx: -9, laterale: 5 }]], [1, 2, [{ dx: -9, laterale: 5 }, { dx: -6, laterale: -5 }]], [2, 3, [{ dx: -6, laterale: -5 }, {}]]],
        bras: fixe("2e", 3),
        tete: [[0, 1, [{}, { incl: 6 }]], [1, 2, [{ incl: 6 }, { incl: -6 }]], [2, 3, [{ incl: -6 }, {}]]],
      },
      muscles: [
        [0, 1, { quadriceps: "freinent le plié sur le pas de côté", fessiers: "gardent l'en-dehors", obliques: "penchent un peu le buste", abdos: entretien }],
        [1, 2, { mollets: "montent le pied de derrière sur la demi-pointe", quadriceps: "poussent pour se relever", obliques: "laissent le buste suivre le mouvement", abdos: entretien }],
        [2, 3, { quadriceps: "reprennent le plié sur le pied de départ", obliques: "ramènent le buste", abdos: entretien, adducteurs: "ramènent les pieds" }],
      ],
    },
    "saute": {
      haut: 36,
      titre: "Petite danseuse qui fait un sauté en première position : elle pousse le sol, saute les jambes tendues et retombe en demi-plié",
      temps: 5, tempo: 0.75, pieds: "1re",
      phases: phasesDe(["Demi-plié", "Je pousse le sol", "En l'air, jambes et pieds tendus", "Je retombe en déroulant les pieds", "Demi-plié"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 1.7, [1, 0]], [2.7, 3.3, [0, 1]]],
        saut: [[1.2, 2.2, [0, 28]], [2.2, 3.2, [28, 0]]],
        pointes: [[1.3, 1.9, [0, 1]], [2.7, 3.2, [1, 0]]],
        bras: [[0, 1, ["bas", "bas"]], [1, 2, ["bas", "1re"]], [3, 4, ["1re", "bas"]]],
        tete: fixe({}, 5),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", abdos: entretien }],
        [1, 3, { mollets: "poussent le sol jusqu'au bout des orteils", quadriceps: "tendent les genoux d'un coup", fessiers: "gardent l'en-dehors en l'air", abdos: "tiennent le buste droit" }],
        [3, 5, { quadriceps: "amortissent la réception", mollets: ["amortissent en déroulant les pieds", "etire"], adducteurs: "gardent les genoux ouverts", abdos: entretien }],
      ],
    },
    "changement": {
      haut: 36,
      titre: "Petite danseuse qui fait des changements de pieds : elle saute de la cinquième position et échange les pieds en l'air",
      temps: 8, tempo: 0.7, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "Je saute", "Je change les pieds en l'air", "Je retombe en 5e", "Demi-plié en 5e", "Je saute", "Je rechange les pieds", "Je retombe en 5e"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 1.7, [1, 0]], [2.7, 3.3, [0, 1]], [5, 5.7, [1, 0]], [6.7, 7.3, [0, 1]]],
        saut: [[1.1, 2.1, [0, 30]], [2.1, 3.1, [30, 0]], [5.1, 6.1, [0, 30]], [6.1, 7.1, [30, 0]]],
        pointes: [[1.3, 1.9, [0, 1]], [2.6, 3.1, [1, 0]], [5.3, 5.9, [0, 1]], [6.6, 7.1, [1, 0]]],
        pieds: [[1.9, 2.4, ["5e", "5e-inv"]], [5.9, 6.4, ["5e-inv", "5e"]]],
        bras: fixe("bas", 8),
        tete: fixe({}, 8),
      },
      muscles: [0, 4].flatMap((d) => [
        [d, d + 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [d + 1, d + 3, { mollets: "poussent le sol", quadriceps: "tendent les genoux", adducteurs: "serrent les jambes pendant que les pieds s'échangent", fessiers: "gardent l'en-dehors", abdos: "tiennent le buste droit" }],
        [d + 3, d + 4, { quadriceps: "amortissent la réception", mollets: ["amortissent en déroulant les pieds", "etire"], adducteurs: "serrent la 5e", abdos: entretien }],
      ]),
    },
    "echappe-saute": {
      haut: 36,
      titre: "Petite danseuse qui fait un échappé sauté : elle saute de la cinquième position, retombe jambes ouvertes en deuxième, puis ressaute et ferme en cinquième",
      temps: 8, tempo: 0.7, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "Je saute et j'ouvre les jambes", "Je retombe en 2e", "Demi-plié en 2e", "Demi-plié en 2e", "Je saute et je ferme", "Je retombe en 5e", "Demi-plié en 5e"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 1.7, [1, 0]], [2.7, 3.3, [0, 1]], [4, 4.8, [1, 1]], [5, 5.7, [1, 0]], [6.7, 7.3, [0, 1]]],
        saut: [[1.1, 2.1, [0, 28]], [2.1, 3.1, [28, 0]], [5.1, 6.1, [0, 28]], [6.1, 7.1, [28, 0]]],
        pointes: [[1.3, 1.9, [0, 1]], [2.6, 3.1, [1, 0]], [5.3, 5.9, [0, 1]], [6.6, 7.1, [1, 0]]],
        pieds: [[1.4, 2.2, ["5e", "2e"]], [5.4, 6.3, ["2e", "5e"]]],
        bras: [[0, 1, ["bas", "bas"]], [1, 2, ["bas", "2e"]], [4, 5, ["2e", "bas"]]],
        tete: fixe({}, 8),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [1, 3, { mollets: "poussent le sol", quadriceps: "tendent les genoux", fessiers: "ouvrent les jambes en gardant l'en-dehors", abdos: "tiennent le buste droit" }],
        [3, 5, { quadriceps: "amortissent la réception en 2e", adducteurs: "retiennent les genoux qui s'écartent", mollets: ["amortissent en déroulant les pieds", "etire"], abdos: entretien }],
        [5, 7, { mollets: "poussent le sol", quadriceps: "tendent les genoux", adducteurs: "ramènent les jambes l'une contre l'autre", fessiers: "gardent l'en-dehors", abdos: "tiennent le buste droit" }],
        [7, 8, { quadriceps: "amortissent la réception en 5e", adducteurs: "serrent la 5e", abdos: entretien }],
      ],
    },
    "glissade": {
      haut: 16,
      titre: "Petite danseuse qui fait une glissade sur le côté : plié, la jambe de derrière glisse, petit saut en glissant, réception en plié, puis elle ferme en cinquième",
      temps: 6, tempo: 0.75, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "La jambe de derrière glisse sur le côté", "Je pousse : les deux jambes sont tendues, près du sol", "Je retombe en demi-plié", "Je ferme en 5e", "Je reviens au départ"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1.5, 2.2, [1, 0]], [2.7, 3.3, [0, 1]], [4, 5, [1, 0]]],
        saut: [[2, 2.6, [0, 7]], [2.6, 3.2, [7, 0]]],
        corps: [[2, 3.2, [{ dx: 0 }, { dx: 18 }]], [5, 6, [{ dx: 18 }, { dx: 0 }]]],
        jd: [[0, 2.1, [D5, D5]], [2.1, 2.6, [D5, plat(-4, 1.3, 1)]], [2.6, 3.2, [plat(-4, 1.3, 1), D5]]],
        jg: [[0, 1, [G5, G5]], [1, 2.1, [G5, tendu(90)]], [2.1, 2.6, [tendu(90), plat(10, 0, 1)]], [2.6, 3.3, [plat(10, 0, 1), plat(-4, 0)]], [4, 5, [plat(-4, 0), G5]]],
        bras: [[0, 1, ["bas", "1re"]], [1, 2, ["1re", "2e"]], [4, 5, ["2e", "bas"]]],
        tete: fixe({}, 6),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [1, 3, { mollets: "tendent les pieds qui glissent sur le sol", quadriceps: "poussent, puis tendent les genoux", adducteurs: "rapprochent les jambes en l'air", fessiers: "gardent l'en-dehors", abdos: "tiennent le buste droit" }],
        [3, 6, { quadriceps: "amortissent la réception", mollets: ["amortissent en déroulant le pied", "etire"], adducteurs: "ramènent le pied en 5e", abdos: entretien }],
      ],
    },
    "assemble": {
      haut: 36,
      titre: "Petite danseuse qui fait un assemblé : la jambe de derrière glisse sur le côté, saut, les deux jambes se rejoignent en l'air, réception en cinquième",
      temps: 5, tempo: 0.75, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "La jambe de derrière glisse sur le côté", "Je saute et je rassemble les jambes", "Je retombe en 5e", "Demi-plié en 5e"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1.5, 2.1, [1, 0]], [2.8, 3.4, [0, 1]]],
        saut: [[1.8, 2.5, [0, 30]], [2.5, 3.3, [30, 0]]],
        jd: [[0, 1.8, [D5, D5]], [1.8, 2.5, [D5, plat(-4, 1.3, 1)]], [2.5, 3.2, [plat(-4, 1.3, 1), D5]]],
        jg: [[0, 1, [G5, G5]], [1, 1.8, [G5, tendu(90)]], [1.8, 2.3, [tendu(90), leve(48, 90)]], [2.3, 2.9, [leve(48, 90), plat(-4, -1.3, 1)]], [2.9, 3.4, [plat(-4, -1.3, 1), G5]]],
        bras: [[0, 1, ["bas", "1re"]], [1, 2, ["1re", "2e"]], [3, 4, ["2e", "bas"]]],
        tete: fixe({}, 5),
      },
      muscles: [
        [0, 1, { quadriceps: "gardent le plié", fessiers: "gardent l'en-dehors", adducteurs: "serrent la 5e", abdos: entretien }],
        [1, 3, { quadriceps: "poussent le sol, jambes tendues", fessiers: "lancent la jambe sur le côté puis gardent l'en-dehors", adducteurs: "rassemblent les jambes en l'air", mollets: "tendent les pieds", abdos: "tiennent le buste droit" }],
        [3, 5, { quadriceps: "amortissent la réception", mollets: ["amortissent en déroulant les pieds", "etire"], adducteurs: "serrent la 5e", abdos: entretien }],
      ],
    },
  });

  // ---------- Version 26 : six pas de plus ----------
  const attitude = point(-6, 64, -42);
  const M26 = (haut) => [[0, haut, { quadriceps: "amortissent", mollets: "poussent et amortissent", fessiers: "gardent l'en-dehors", abdos: "tiennent le buste droit" }]];
  Object.assign(ANIMS, {
    "attitude": {
      larg: 40, titre: "Petite danseuse qui fait une attitude derrière", temps: 6, tempo: 1, pieds: "5e",
      phases: phasesDe(["5e position", "Tendu derrière", "Je lève la jambe, genou plié", "Je tiens l'attitude", "Je redescends", "Je ferme en 5e"]),
      pistes: {
        jg: enchaine([SOL, tendu(180), attitude, attitude, tendu(180), SOL]),
        corps: [[0, 1, [{}, { orient: 65 }]], [1, 3, [{ orient: 65 }, { orient: 65, avant: 8 }]], [4, 5, [{ orient: 65, avant: 8 }, { orient: 65 }]], [5, 6, [{ orient: 65 }, {}]]],
        bras: [[0, 2, ["bas", "4e"]], [4, 5, ["4e", "bas"]]],
        tete: fixe({ menton: -3 }, 6),
      },
      muscles: [[0, 6, { fessiers: "lèvent la jambe, genou ouvert", dos: "gardent le buste haut", abdos: "protègent le bas du dos", quadriceps: "tendent la jambe de terre" }]],
    },
    "soubresaut": {
      haut: 36, titre: "Petite danseuse qui fait un soubresaut en cinquième position", temps: 5, tempo: 0.75, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "Je saute, jambes serrées", "En l'air, comme un seul pied", "Je retombe, même pied devant", "Demi-plié en 5e"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 1.7, [1, 0]], [2.7, 3.3, [0, 1]]],
        saut: [[1.2, 2.2, [0, 28]], [2.2, 3.2, [28, 0]]],
        pointes: [[1.3, 1.9, [0, 1]], [2.7, 3.2, [1, 0]]],
        pieds: [[1.3, 2, ["5e", "5e-serre"]], [2.6, 3.2, ["5e-serre", "5e"]]],
        bras: fixe("bas", 5), tete: fixe({}, 5),
      },
      muscles: M26(5),
    },
    "pas-de-chat": {
      haut: 30, larg: 20, titre: "Petite danseuse qui fait un pas de chat sur le côté", temps: 6, tempo: 0.75, pieds: "5e",
      phases: phasesDe(["Demi-plié en 5e", "Le pied de derrière monte", "En l'air, les deux genoux pliés", "Je retombe un pied puis l'autre", "Demi-plié en 5e", "Je reviens au départ"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1.4, 2, [1, 0]], [3, 3.6, [0, 1]]],
        jg: [[0, 0.8, [G5, G5]], [0.8, 1.7, [G5, retire]], [1.7, 2.6, [retire, retire]], [2.6, 3.2, [retire, G5]]],
        jd: [[0, 1.5, [D5, D5]], [1.5, 2.2, [D5, retire]], [2.2, 2.9, [retire, retire]], [2.9, 3.5, [retire, D5]]],
        saut: [[1.5, 2.3, [0, 20]], [2.3, 3.1, [20, 0]]],
        corps: [[1.4, 3.2, [{ dx: 0 }, { dx: 16 }]], [5, 6, [{ dx: 16 }, { dx: 0 }]]],
        bras: [[0, 1, ["bas", "1re"]], [4, 5, ["1re", "bas"]]], tete: fixe({}, 6),
      },
      muscles: M26(6),
    },
    "sissonne": {
      haut: 36, larg: 40, titre: "Petite danseuse qui fait une sissonne : saut des deux pieds, jambes ouvertes, réception sur une jambe", temps: 6, tempo: 0.75, pieds: "5e", vue: "profil",
      phases: phasesDe(["Demi-plié en 5e", "Je saute des deux pieds", "Les jambes s'ouvrent", "Je retombe sur la jambe de devant", "Je referme en 5e", "Je reviens au départ"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1, 1.7, [1, 0]], [2.7, 3.3, [0, 1]], [4, 5, [1, 0]]],
        saut: [[1.2, 2.2, [0, 26]], [2.2, 3.2, [26, 0]]],
        jd: [[0, 1.3, [D5, D5]], [1.3, 2.2, [D5, leve(28, 0)]], [2.2, 3.2, [leve(28, 0), D5]]],
        jg: [[0, 1.3, [G5, G5]], [1.3, 2.2, [G5, leve(42, 180)]], [2.2, 3.2, [leve(42, 180), leve(32, 180)]], [3.6, 4.4, [leve(32, 180), G5]]],
        corps: [[1.2, 3.2, [{ dz: 0 }, { dz: 10 }]], [5, 6, [{ dz: 10 }, { dz: 0 }]]],
        bras: [[0, 1, ["bas", "1re"]], [1, 2, ["1re", "arabesque"]], [4, 5, ["arabesque", "bas"]]], tete: fixe({}, 6),
      },
      muscles: M26(6),
    },
    "chasse": {
      haut: 30, larg: 30, titre: "Petite danseuse qui fait un chassé vers l'avant", temps: 6, tempo: 0.75, pieds: "5e", vue: "profil",
      phases: phasesDe(["Demi-plié en 5e", "Le pied de devant glisse en 4e", "Je saute, les jambes se rejoignent", "Je retombe sur la jambe de derrière", "Je ferme en 5e", "Je reviens au départ"]),
      pistes: {
        plie: [[0, 1, [1, 1]], [1.6, 2.2, [1, 0]], [2.9, 3.5, [0, 1]], [4, 5, [1, 0]]],
        jd: [[0, 1, [D5, D5]], [1, 1.8, [D5, plat(-5, 22)]], [1.8, 2.5, [plat(-5, 22), plat(-4, 1.3, 1)]], [3, 4, [plat(-4, 1.3, 1), D5]]],
        jg: [[0, 1.8, [G5, G5]], [1.8, 2.5, [G5, plat(-4, -1.3, 1)]], [2.9, 3.4, [plat(-4, -1.3, 1), G5]]],
        saut: [[1.8, 2.5, [0, 18]], [2.5, 3.3, [18, 0]]],
        corps: [[1.2, 3.2, [{ dz: 0 }, { dz: 16 }]], [5, 6, [{ dz: 16 }, { dz: 0 }]]],
        bras: [[0, 1, ["bas", "1re"]], [1, 2, ["1re", "2e"]], [4, 5, ["2e", "bas"]]], tete: fixe({}, 6),
      },
      muscles: M26(6),
    },
    "reverence": {
      larg: 20, titre: "Petite danseuse qui fait une révérence", temps: 6, tempo: 1.1, pieds: "1re",
      phases: phasesDe(["Les bras s'ouvrent en 2e", "Je glisse le pied sur le côté", "Je passe le poids et je croise derrière", "Je plie et j'incline la tête", "Je me redresse", "Je reviens en 1re"]),
      pistes: {
        jd: [[1, 2, [SOL, tendu(90)]], [2, 3, [tendu(90), plat(12, 0)]], [4, 5, [plat(12, 0), plat(12, 0)]], [5, 6, [plat(12, 0), SOL]]],
        jg: [[2, 3, [SOL, point(-8, 9, -14)]], [4, 5, [point(-8, 9, -14), point(-8, 9, -14)]], [5, 6, [point(-8, 9, -14), SOL]]],
        corps: [[2, 3, [{ dx: 0 }, { dx: -10 }]], [3, 4, [{ dx: -10 }, { dx: -10, avant: 8 }]], [4, 5, [{ dx: -10, avant: 8 }, { dx: -10 }]], [5, 6, [{ dx: -10 }, { dx: 0 }]]],
        plie: [[3, 4, [0, 1]], [4, 5, [1, 0]]],
        bras: [[0, 1, ["bas", "2e"]], [5, 6, ["2e", "bas"]]],
        tete: [[3, 4, [{}, { menton: 16 }]], [4, 5, [{ menton: 16 }, {}]]],
      },
      muscles: [[0, 6, { quadriceps: "freinent le plié", fessiers: "gardent l'en-dehors", dos: "gardent le dos long" }]],
    },
  });

  // Comment lire et mélanger les valeurs de chaque sorte de piste
  const CLES = ["lacet", "incl", "menton", "orient", "epaule", "avant", "laterale", "dx", "dz", "couche"];
  // ---------- Exercices assise au sol (version 25) ----------
  // Les deux jambes sont « libres » et les hanches descendent presque au sol (piste saut négative) : la danseuse est assise.
  const ASSIS = -(H0 - 11);                       // hanches à 11 cm du sol
  const devantAssis = (az, p, f = 0) => ({ ...leve(86, az, p), f }); // jambe tendue devant, posée au sol
  const POINTE = devantAssis(4, 1), FLEX = devantAssis(4, 1, 1);
  Object.assign(ANIMS, {
    "pointes-flex": {
      titre: "Petite danseuse assise au sol, jambes tendues devant, qui tend les pieds puis les ramène en flex",
      temps: 16, tempo: 0.75, pieds: "1re", vue: "profil", larg: 72,
      phases: phasesDe(["Pieds tendus", "Je tends jusqu'aux orteils", "Flex : orteils vers moi", "Je tiens le flex",
        "Pieds tendus", "Je tends jusqu'aux orteils", "Flex : orteils vers moi", "Je tiens le flex",
        "Un pied après l'autre", "Un pied après l'autre", "Je change", "Je change",
        "Un pied après l'autre", "Un pied après l'autre", "Je change", "Je change"]),
      pistes: {
        saut: fixe(ASSIS, 16),
        jd: enchaine([POINTE, POINTE, FLEX, FLEX, POINTE, POINTE, FLEX, FLEX, POINTE, POINTE, FLEX, FLEX, POINTE, POINTE, FLEX, FLEX]),
        jg: enchaine([POINTE, POINTE, FLEX, FLEX, POINTE, POINTE, FLEX, FLEX, FLEX, FLEX, POINTE, POINTE, FLEX, FLEX, POINTE, POINTE]),
        bras: fixe("2e", 16),
        tete: fixe({ menton: 6 }, 16),
      },
      muscles: [
        [0, 2, { mollets: "tendent les pieds jusqu'au bout des orteils", quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [2, 4, { mollets: ["s'étirent quand les orteils reviennent vers toi", "etire"], quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [4, 6, { mollets: "tendent les pieds jusqu'au bout des orteils", quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [6, 8, { mollets: ["s'étirent quand les orteils reviennent vers toi", "etire"], quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [8, 10, { mollets: "tendent les pieds jusqu'au bout des orteils", quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [10, 12, { mollets: ["s'étirent quand les orteils reviennent vers toi", "etire"], quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [12, 14, { mollets: "tendent les pieds jusqu'au bout des orteils", quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [14, 16, { mollets: ["s'étirent quand les orteils reviennent vers toi", "etire"], quadriceps: "gardent les genoux tendus", dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
      ],
    },
    papillon: {
      titre: "Petite danseuse assise au sol, plantes des pieds l'une contre l'autre, genoux ouverts",
      temps: 8, tempo: 1.2, pieds: "1re", ouvert: 88, larg: 30,
      phases: phasesDe(["Le papillon", "Je grandis mon dos", "Genoux vers le sol", "Je respire", "Je me penche un peu", "Dos long", "Je remonte", "Je respire"]),
      pistes: {
        saut: fixe(ASSIS, 8),
        jd: fixe(point(3, H0 - 6, 24, 0), 8),
        jg: fixe(point(3, H0 - 6, 24, 0), 8),
        corps: [[0, 4, [{}, {}]], [4, 6, [{}, { avant: 24 }]], [6, 7, [{ avant: 24 }, {}]]],
        bras: fixe("bas", 8),
        tete: fixe({ menton: 4 }, 8),
      },
      muscles: [[0, 8, { adducteurs: ["s'étirent à l'intérieur des cuisses", "etire"], dos: "tiennent le dos droit" }]],
    },
    "etirement-sol": {
      titre: "Petite danseuse assise au sol, jambes écartées, qui s'étire vers une jambe, vers l'autre, puis au centre",
      temps: 8, tempo: 1.2, pieds: "1re", larg: 40,
      phases: phasesDe(["Assise, jambes écartées", "Je m'étire vers la jambe droite", "Je tiens", "Je reviens au centre",
        "Je m'étire vers la jambe gauche", "Je tiens", "Je m'étire devant, dos long", "Je reviens droite"]),
      pistes: {
        saut: fixe(ASSIS, 8),
        jd: fixe(devantAssis(42, 1), 8),
        jg: fixe(devantAssis(42, 1), 8),
        corps: enchaine([{}, { laterale: -24, avant: 12 }, { laterale: -24, avant: 12 }, {}, { laterale: 24, avant: 12 }, { laterale: 24, avant: 12 }, { avant: 34 }, {}]),
        bras: enchaine(["2e", "5e", "5e", "2e", "5e", "5e", "1re", "2e"]),
        tete: fixe({ menton: 4 }, 8),
      },
      muscles: [
        [0, 1, { dos: "tiennent le dos droit", abdos: "tiennent le buste" }],
        [1, 3, { ischios: ["s'étirent derrière la jambe vers laquelle tu te penches", "etire"], obliques: ["s'étirent sur le côté de la taille", "etire"], adducteurs: ["s'étirent à l'intérieur des cuisses", "etire"] }],
        [3, 4, { dos: "remontent le buste", abdos: "tiennent le buste" }],
        [4, 6, { ischios: ["s'étirent derrière la jambe vers laquelle tu te penches", "etire"], obliques: ["s'étirent sur le côté de la taille", "etire"], adducteurs: ["s'étirent à l'intérieur des cuisses", "etire"] }],
        [6, 7, { adducteurs: ["s'étirent à l'intérieur des cuisses", "etire"], dos: ["s'étirent, dos long", "etire"] }],
        [7, 8, { dos: "remontent le buste", abdos: "tiennent le buste" }],
      ],
    },
  });


  // ---------- Exercices de force (version 31) ----------
  // Squat, fente, chaise contre le mur, pont, jambe levée allongée… : pieds parallèles (`ouvert`), hanches qui descendent (`bas`),
  // buste allongé (`couche`), mur (`mur`). La jambe « libre » peut se poser sur les orteils, talon levé (r).
  const RESPIRE = "tiennent le ventre, sans bloquer la respiration";
  // Jambe arrière d'une fente : bout des orteils au sol à z (cm, depuis les hanches), talon levé de `a` degrés
  const orteils = (xo, z, a) => {
    const r = a * RAD;
    return { ...point(xo, 2.6 + 19 * Math.sin(r) + 5.4 * Math.cos(r), z - 19 * Math.cos(r) + 5.4 * Math.sin(r), 0), r };
  };
  const PIED_PLAT = plat(9, 0), DEVANT = plat(8, 30);                                     // à côté de l'autre pied, à plat
  const DERRIERE = orteils(8.5, -40, 35), GENOU_BAS = orteils(8.5, -26, 52); // jambe partie derrière ; genou près du sol
  const FENTE_D = { dz: 30 }, FENTE_B = { dz: 0 };                // le pied de devant reste au même endroit
  const DEBOUT = { dz: 10 }, SQUAT = { avant: 38, dz: -9 }, PIED_SQUAT = "squat";
  // Allongée sur le dos : bras le long du corps, posés au sol (de côté, un peu écartés)
  Object.assign(POSES, {
    devant: { poignet: [12, 30, 44], coude: [0.4, -1, 0], main: [0, 0, 1] },             // bras tendus devant (squat)
    hanches: { poignet: [13, 6, 3], coude: [1, 0, -0.6], main: [-0.7, -0.5, 0.3] },      // mains sur les hanches (fente)
    cuisses: { poignet: [11, -3, 21], coude: [1, 0, -0.4], main: [0, -0.4, 1] },         // mains posées sur les cuisses (chaise)
    sol: { poignet: [20, -10, -9], coude: [1, 0, 0], main: [0.1, -1, 0] },               // allongée, bras le long du corps
    "sol-pont": { poignet: [20, 1, -31], coude: [1, 0, -0.3], main: [0.1, -0.55, -0.8] }, // la même chose, hanches montées
  });
  const COUCHE = { couche: 90 }, PONT = { couche: 123, dz: -6 };
  const TETE_PONT = { menton: 33 };
  const HANCHES_SOL = H0 - 12;                                      // hanches à 12 cm du sol, allongée
  const HANCHES_PONT = [hautMax(PIEDS["pont-bas"]) - 12, hautMax(PIEDS["pont-haut"]) - 31];
  const MONTE = 10.6;                                               // ce que gagnent les hanches en montant sur la demi-pointe
  const COU_HAUT = point(-3, 15 + MONTE, 5), GENOU_HAUT = point(4, 46, 14), GENOU_DEMI = point(4, 46 + MONTE, 14);
  const LEVEE = (az) => leve(58, az);
  Object.assign(ANIMS, {
    "force-plie": {
      titre: "Petite danseuse qui fait des pliés profonds en deuxième position, avec de petits rebonds en bas",
      temps: 8, tempo: 0.9, pieds: "2e", larg: 14,
      phases: phasesDe(["Je descends, genoux ouverts", "Je descends encore", "Je pousse dans le sol", "Jambes tendues",
        "Je redescends", "Petits rebonds en bas", "Petits rebonds en bas", "Je remonte"]),
      pistes: {
        plie: [[0, 2, [0, 1.75]], [2, 4, [1.75, 0]], [4, 5, [0, 1.75]], [5, 6, [1.75, 1.35, 1.75]], [6, 7, [1.75, 1.35, 1.75]], [7, 8, [1.75, 0]]],
        bras: fixe("2e", 8),
        tete: fixe({ menton: 0 }, 8),
      },
      muscles: [[0, 8, { quadriceps: "portent tout le poids du corps", fessiers: "gardent les genoux ouverts au-dessus des pieds", adducteurs: "retiennent les cuisses qui s'ouvrent, puis les resserrent pour remonter", abdos: RESPIRE, dos: DOS_BRAS }]],
    },
    "squat": {
      titre: "Petite danseuse de profil qui fait un squat : elle descend comme pour s'asseoir, puis se redresse",
      temps: 4, tempo: 1, pieds: "paralleles", ouvert: 12, vue: "profil", larg: 18,
      phases: phasesDe(["Je m'assois en arrière", "En bas, dos long", "Je pousse dans les talons", "Debout, je serre les fessiers"]),
      pistes: {
        pieds: [[0, 1.6, ["paralleles", PIED_SQUAT]], [2, 3.5, [PIED_SQUAT, "paralleles"]]],
        bas: [[0, 1.6, [0, 36]], [2, 3.5, [36, 0]]],
        corps: [[0, 1.6, [DEBOUT, SQUAT]], [2, 3.5, [SQUAT, DEBOUT]]],
        bras: [[0, 1.6, ["bas", "devant"]], [2, 3.5, ["devant", "bas"]]],
        tete: [[0, 1.6, [{}, { menton: -20 }]], [2, 3.5, [{ menton: -20 }, {}]]],
      },
      muscles: [
        [0, 2, { quadriceps: "freinent la descente", fessiers: ["s'étirent en bas, prêts à pousser", "etire"], ischios: "retiennent les hanches", dos: "gardent le dos long", abdos: RESPIRE }],
        [2, 4, { quadriceps: "tendent les genoux", fessiers: "poussent les hanches vers l'avant", ischios: "aident à redresser les hanches", dos: "gardent le dos long", abdos: RESPIRE }],
      ],
    },
    "fente": {
      titre: "Petite danseuse de profil qui fait des fentes : une jambe part derrière, elle descend, puis se relève",
      temps: 8, tempo: 1, pieds: "paralleles", ouvert: 6, vue: "profil", larg: 30,
      phases: phasesDe(["La jambe droite part derrière", "Je descends tout droit", "Le genou frôle le sol", "Je pousse et je me relève",
        "La jambe gauche part derrière", "Je descends tout droit", "Le genou frôle le sol", "Je pousse et je me relève"]),
      pistes: {
        // Les deux jambes sont « libres » : l'une reste devant, l'autre part derrière
        jd: [[0, 1, [PIED_PLAT, DERRIERE]], [1, 2, [DERRIERE, GENOU_BAS]], [3, 4, [GENOU_BAS, PIED_PLAT]], [4, 5, [PIED_PLAT, DEVANT]], [7, 8, [DEVANT, PIED_PLAT]]],
        jg: [[0, 1, [PIED_PLAT, DEVANT]], [3, 4, [DEVANT, PIED_PLAT]], [4, 5, [PIED_PLAT, DERRIERE]], [5, 6, [DERRIERE, GENOU_BAS]], [7, 8, [GENOU_BAS, PIED_PLAT]]],
        bas: [[0, 1, [0, 9]], [1, 2, [9, 38]], [3, 4, [38, 0]], [4, 5, [0, 9]], [5, 6, [9, 38]], [7, 8, [38, 0]]],
        corps: [[0, 1, [FENTE_D, FENTE_B]], [3, 4, [FENTE_B, FENTE_D]], [4, 5, [FENTE_D, FENTE_B]], [7, 8, [FENTE_B, FENTE_D]]],
        bras: fixe("hanches", 8),
        tete: fixe({}, 8),
      },
      muscles: [[0, 8, { quadriceps: "portent le poids sur la jambe de devant", fessiers: "poussent pour te relever", ischios: "aident à te relever", mollets: "tiennent l'équilibre sur les orteils de derrière", abdos: RESPIRE }]],
    },
    "chaise": {
      titre: "Petite danseuse de profil, le dos contre un mur, qui descend comme sur une chaise et tient",
      temps: 8, tempo: 1, pieds: "mur", ouvert: 8, vue: "profil", larg: 24, mur: true,
      phases: phasesDe(["Je glisse le long du mur", "Je glisse encore", "Je tiens, dos collé au mur", "Je respire", "Je tiens", "Je respire", "Je remonte", "Debout, je relâche"]),
      pistes: {
        bas: [[0, 2, [0, 30]], [6, 7.5, [30, 0]]],
        corps: fixe({ dz: 2 }, 8),
        bras: [[0, 2, ["bas", "cuisses"]], [6, 7.5, ["cuisses", "bas"]]],
        tete: fixe({}, 8),
      },
      muscles: [[0, 8, { quadriceps: "tiennent les cuisses sans bouger : c'est eux qui chauffent", fessiers: "stabilisent les hanches", abdos: "plaquent le bas du dos contre le mur" }]],
    },
    "pont": {
      titre: "Petite danseuse allongée sur le dos, genoux pliés, qui monte et descend les hanches",
      temps: 8, tempo: 0.9, pieds: "pont-bas", ouvert: 6, vue: "profil", larg: 34, haut: -56,
      phases: phasesDe(["Allongée, pieds à plat", "Je monte les hanches", "Je serre les fessiers", "Je serre les fessiers", "Je déroule le dos", "Je déroule le dos", "Je repose les hanches", "Je souffle"]),
      pistes: {
        pieds: [[0, 2, ["pont-bas", "pont-haut"]], [4, 7, ["pont-haut", "pont-bas"]]],
        bas: [[0, 2, [HANCHES_PONT[0], HANCHES_PONT[1]]], [4, 7, [HANCHES_PONT[1], HANCHES_PONT[0]]]],
        corps: [[0, 2, [COUCHE, PONT]], [4, 7, [PONT, COUCHE]]],
        bras: [[0, 2, ["sol", "sol-pont"]], [4, 7, ["sol-pont", "sol"]]],
        tete: [[0, 2, [{}, TETE_PONT]], [4, 7, [TETE_PONT, {}]]],
      },
      muscles: [
        [0, 4, { fessiers: "montent les hanches", ischios: "aident les fessiers", abdos: "gardent les côtes basses" }],
        [4, 8, { fessiers: "retiennent la descente", ischios: "retiennent la descente", abdos: "déroulent le dos doucement" }],
      ],
    },
    "battement-sol": {
      titre: "Petite danseuse allongée sur le dos, une jambe pliée, qui lève l'autre jambe tendue vers le plafond",
      temps: 8, tempo: 0.8, pieds: "paralleles", ouvert: 6, vue: "profil", larg: 48, haut: -46,
      phases: phasesDe(["Jambe longue au sol", "Je lève, genou tendu", "En haut, dos au sol", "En haut, dos au sol", "Je freine la descente", "Je freine la descente", "Je pose sans bruit", "Je souffle"]),
      pistes: {
        saut: fixe(-HANCHES_SOL, 8),
        jd: fixe(point(9, C.cheville + HANCHES_SOL, 38, 0), 8),       // genou plié, pied à plat au sol
        jg: [[0, 2, [leve(86, 2), leve(166, 2)]], [3, 7, [leve(166, 2), leve(86, 2)]]],
        corps: fixe({ couche: 90, dz: -14 }, 8),
        bras: fixe("sol", 8),
        tete: fixe({}, 8),
      },
      muscles: [
        [0, 3, { quadriceps: "gardent le genou tendu et lèvent la jambe", abdos: "gardent le bas du dos au sol", ischios: ["s'étirent en haut", "etire"] }],
        [3, 8, { quadriceps: "freinent la jambe qui redescend", abdos: "gardent le bas du dos au sol" }],
      ],
    },
    "releve-une-jambe": {
      haut: 14,
      titre: "Petite danseuse sur une jambe, l'autre pied au cou-de-pied, qui monte et descend sur demi-pointe",
      temps: 4, tempo: 0.9, pieds: "1re",
      phases: phasesDe(["Je monte sur la demi-pointe", "En haut, bien grandie", "Je redescends en freinant", "Le talon se pose"]),
      pistes: {
        jg: [[0, 1, [cou, COU_HAUT]], [2, 3.5, [COU_HAUT, cou]]],
        releve: [[0, 1, [0, 1]], [2, 3.5, [1, 0]]],
        bras: fixe("2e", 4),
        tete: fixe({ menton: -2 }, 4),
      },
      muscles: [
        [0, 2, { mollets: "montent tout le poids du corps sur une seule jambe", quadriceps: "gardent le genou de terre tendu", fessiers: "tiennent la hanche de la jambe de terre", abdos: "grandissent le buste" }],
        [2, 4, { mollets: ["freinent la descente du talon", "etire"], quadriceps: "gardent le genou de terre tendu", fessiers: "tiennent la hanche de la jambe de terre", abdos: "grandissent le buste" }],
      ],
    },
    "leve-tenu": {
      titre: "Petite danseuse qui lève une jambe tendue devant, sur le côté puis derrière, et la tient en l'air",
      temps: 12, tempo: 0.9, pieds: "1re", ouvert: 72, larg: 30,
      phases: phasesDe(["Je lève devant", "Je tiens", "Je tiens", "Je freine la descente", "Je lève à la seconde", "Je tiens", "Je tiens", "Je freine la descente",
        "Je lève derrière", "Je tiens", "Je tiens", "Je freine la descente"]),
      pistes: {
        jg: [0, 90, 180].flatMap((az, i) => [[4 * i, 4 * i + 1, [SOL, tendu(az), LEVEE(az)]], [4 * i + 3, 4 * i + 4, [LEVEE(az), tendu(az), SOL]]]),
        bras: fixe("2e", 12),
        // Vue de trois quarts : la jambe se voit bien devant, sur le côté et derrière
        corps: [[8, 9, [{ orient: 40, dz: 18 }, { orient: 40, avant: 10, dz: 18 }]], [11, 12, [{ orient: 40, avant: 10, dz: 18 }, { orient: 40, dz: 18 }]]],
        tete: fixe({ menton: -2, lacet: -25 }, 12),
      },
      muscles: [
        [0, 4, { quadriceps: "lèvent la jambe et tendent le genou", abdos: "gardent le bassin droit", fessiers: "tiennent la jambe de terre" }],
        [4, 8, { fessiers: "lèvent la jambe sur le côté", quadriceps: "tendent les deux genoux", obliques: "gardent le buste droit" }],
        [8, 12, { fessiers: "lèvent la jambe derrière", ischios: "aident à lever la jambe", dos: "gardent le buste haut", abdos: "protègent le bas du dos" }],
      ],
    },
    "fente-equilibre": {
      haut: 14,
      titre: "Petite danseuse de profil qui passe d'une fente à un équilibre sur demi-pointe, genou levé",
      temps: 8, tempo: 1, pieds: "paralleles", ouvert: 6, vue: "profil", larg: 30,
      phases: phasesDe(["Une jambe part derrière", "Je descends en fente", "Je pousse dans le sol", "Le genou monte", "En équilibre sur la demi-pointe", "Je tiens", "Je repose le talon", "Debout"]),
      pistes: {
        pieds: [[0, 1, ["paralleles", "fente"]], [2, 3.5, ["fente", "paralleles"]]],
        jg: [[0, 1, [PIED_PLAT, DERRIERE]], [1, 2, [DERRIERE, GENOU_BAS]], [2, 3.5, [GENOU_BAS, GENOU_HAUT]], [3.5, 4.2, [GENOU_HAUT, GENOU_DEMI]], [6, 7, [GENOU_DEMI, GENOU_HAUT]], [7, 8, [GENOU_HAUT, PIED_PLAT]]],
        bas: [[0, 1, [0, 4]], [1, 2, [4, 32]], [2, 3.5, [32, 0]]],
        corps: [[0, 1, [FENTE_D, FENTE_B]], [2, 3.5, [FENTE_B, FENTE_D]]],
        releve: [[3.5, 4.2, [0, 1]], [6, 7, [1, 0]]],
        bras: [[0, 2, ["2e", "1re"]], [2, 4, ["1re", "5e"]], [6, 7.5, ["5e", "2e"]]],
        tete: fixe({}, 8),
      },
      muscles: [[0, 3, { quadriceps: "poussent pour te relever", fessiers: "poussent pour te relever", ischios: "aident à te relever", abdos: RESPIRE }],
        [3, 8, { mollets: "tiennent la demi-pointe", quadriceps: "tendent le genou de terre", fessiers: "tiennent la hanche", abdos: "gardent l'équilibre" }]],
    },
  });
  // Les exercices au sol prennent toute la place : la danseuse assise ou allongée est dessinée plus grande
  // Sur le dos, une jambe vers le plafond puis l'autre (fin des étirements au sol)
  const SOL_PLIEE = point(9, C.cheville + HANCHES_SOL, 38, 0), SOL_LONGUE = leve(86, 2), SOL_HAUTE = leve(176, 2);
  ANIMS["etirement-dos"] = {
    titre: "Petite danseuse allongée sur le dos, une jambe tendue vers le plafond, puis l'autre",
    temps: 12, tempo: 1.2, pieds: "paralleles", ouvert: 6, vue: "profil", larg: 48, haut: -46,
    phases: [[0, "Sur le dos"], [1, "Une jambe vers le plafond"], [3, "Je tiens, je respire"], [6, "Je change de jambe"], [8, "Je tiens, je respire"], [11, "Je repose"]].map(([d, m]) => [d, t_(m)]),
    pistes: {
      saut: [[0, 12, [-HANCHES_SOL, -HANCHES_SOL]]],
      jd: [[0, 6, [SOL_PLIEE, SOL_PLIEE]], [6, 7, [SOL_PLIEE, SOL_LONGUE]], [7, 8, [SOL_LONGUE, SOL_HAUTE]], [11, 12, [SOL_HAUTE, SOL_PLIEE]]],
      jg: [[0, 1, [SOL_PLIEE, SOL_LONGUE]], [1, 2, [SOL_LONGUE, SOL_HAUTE]], [5, 6, [SOL_HAUTE, SOL_PLIEE]]],
      corps: [[0, 12, [{ couche: 90, dz: -14 }, { couche: 90, dz: -14 }]]],
      bras: [[0, 12, ["sol", "sol"]]],
      tete: [[0, 12, [{}, {}]]],
    },
    muscles: [[0, 12, { ischios: ["s'étirent à l'arrière de la jambe levée", "etire"], abdos: "gardent le bas du dos au sol" }]],
  };
  ANIMS["pointes-flex"].haut = -58;
  ANIMS["etirement-sol"].haut = -30;

  const posesBras = (v) => {
    const n = BRAS_MIXTES[v] || v;
    return typeof n === "string" ? { d: POSES[n], g: POSES[n] } : { d: POSES[n.d], g: POSES[n.g] };
  };
  const melPied = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) });
  const SORTES = {
    plie: { lire: (v) => v, mel: lerp, defaut: 0 },
    tete: { lire: (v) => v, mel: (a, b, k) => Object.fromEntries(CLES.map((c) => [c, lerp(a[c] || 0, b[c] || 0, k)])), defaut: {} },
    bras: { lire: posesBras, mel: (a, b, k) => ({ d: melangeBras(a.d, b.d, k), g: melangeBras(a.g, b.g, k) }), defaut: "bas" },
    pieds: { lire: (v) => PIEDS[v], mel: (a, b, k) => ({ d: melPied(a.d, b.d, k), g: melPied(a.g, b.g, k) }) },
  };
  SORTES.corps = SORTES.tete;
  SORTES.saut = { lire: (v) => v, mel: lerp, defaut: 0 };      // hauteur du saut (cm)
  SORTES.releve = { lire: (v) => v, mel: lerp, defaut: 0 };    // talons levés, de 0 à 1
  SORTES.pointes = { lire: (v) => v, mel: lerp, defaut: 0 };   // pieds tendus en l'air, de 0 à 1
  SORTES.bas = { lire: (v) => v, mel: lerp, defaut: 0 };       // hanches descendues, en cm (exercices de force)
  // Jambes qui travaillent : "sol" = à sa place au sol, ou leve(), point(), tendu()
  const solLibre = (cote) => {
    const p = piedDe(PIEDS[piedsAnim()], cote);
    return { v: [cote * p.x - C.hanche, C.cheville - H0, p.z], p: 0 };
  };
  const melLibre = (a, b, k) => {
    const dir = slerp(unite(a.v), unite(b.v), k);
    return { v: mul(dir, lerp(len(a.v), len(b.v), k)), p: lerp(a.p, b.p, k), f: lerp(a.f || 0, b.f || 0, k), r: lerp(a.r || 0, b.r || 0, k) };
  };
  SORTES.jd = { lire: (v) => (v === SOL ? solLibre(-1) : v), mel: melLibre, defaut: SOL }; // jambe droite
  SORTES.jg = { lire: (v) => (v === SOL ? solLibre(1) : v), mel: melLibre, defaut: SOL };  // jambe gauche
  function lirePiste(nom, t) {
    const sorte = SORTES[nom], piste = anim.pistes[nom];
    if (!piste || !piste.length) {
      const v = sorte.lire(nom === "pieds" ? piedsAnim() : sorte.defaut);
      return sorte.mel(v, v, 0);
    }
    let seg = piste[0], avant = true;
    for (const s of piste) if (t >= s[0]) { seg = s; avant = false; }
    const vals = seg[2].map(sorte.lire);
    if (avant) return sorte.mel(vals[0], vals[0], 0);
    const k = Math.min(1, (t - seg[0]) / (seg[1] - seg[0]));
    const e = (1 - Math.cos(Math.PI * k)) / 2 * (vals.length - 1);
    const i = Math.min(vals.length - 2, Math.floor(e));
    return sorte.mel(vals[i], vals[i + 1], e - i);
  }

  // Langues : le texte affiché sous la danseuse est traduit (les muscles des animations restent en français)
  for (const a of Object.values(ANIMS)) a.phases = a.phases.map(([d, mot]) => [d, t_(mot)]);

  // ---------- Animation ----------
  let anim = ANIMS["demi-plie"], idAnim = "demi-plie", profPlie = profondeur(PIEDS["1re"]), profGrand = profondeurGrand(PIEDS["1re"]);
  // Mode séance : l'animation est pilotée par la séance (seance.js) et jouée au moment où le mouvement doit être fait.
  // pilote : { de, a, duree, fois, boucle, debut, gele, fini } ; piedsForce : position des pieds imposée (« 2e », « 5e »…)
  let pilote = null, piedsForce = null, cadreSeance = null;
  const piedsAnim = () => piedsForce || anim.pieds;
  let t = 0, phi = 0, phiCible = 0, vitesse = 1;
  let enCours = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false, boucle = false, dernier = null;
  // Muscles : mode affiché ou non, état de chaque muscle, muscle montré seul, muscles visibles sous cet angle
  let voirMuscles = (() => { try { return localStorage.getItem("muscles") === "oui"; } catch { return false; } })();
  let etats = {}, roles = {}, seul = null, vus = new Set(), cleLegende = "";
  const legende = $("#legende-muscles");
  const corps = svg.querySelector(".corps");
  const comptes = $("#comptes");
  const phase = $("#phase");

  // Cadre de la scène : plus de place en haut pour les relevés et les sauts (la tête monte), sur les côtés pour les jambes très hautes.
  // Dans la séance, un cadre fixe (le plus grand de l'exercice) évite que la danseuse change de taille à chaque mouvement.
  function recadrer() {
    const extra = cadreSeance ? cadreSeance.haut : anim.haut || 0;
    const large = cadreSeance ? cadreSeance.larg : anim.larg || 0;
    svg.setAttribute("viewBox", `${-48 - large} ${-178 - extra} ${96 + 2 * large} ${186 + extra}`);
    svg.style.height = `${Math.round(cadreSeance ? (186 + extra) * 0.92 : 330 + extra * 1.77)}px`;
    svg.querySelector(".aplomb").setAttribute("y1", -176 - extra);
    svg.querySelector(".aplomb").style.display = anim.ouvert === undefined ? "" : "none"; // pas d'axe vertical dans les exercices de force
    for (const l of svg.querySelectorAll(".sol")) { l.setAttribute("x1", -48 - large); l.setAttribute("x2", 48 + large); }
  }
  function choisirAnim(id, force) {
    if (!ANIMS[id] || (id === idAnim && !force)) return;
    idAnim = id; anim = ANIMS[id]; t = 0; seul = null;
    ouverture = anim.ouvert === undefined ? C.enDehors : anim.ouvert * RAD;
    profPlie = profondeur(PIEDS[piedsAnim()]);
    profGrand = profondeurGrand(PIEDS[piedsAnim()]);
    preparerComptes();
    recadrer();
    // Certaines animations s'ouvrent de profil (jambes devant et derrière)
    phiCible = anim.vue === "profil" ? Math.PI / 2 : 0;
    $$('[data-groupe="vue"] button').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vue === (anim.vue || "face"))));
  }
  function preparerComptes() {
    comptes.innerHTML = Array.from({ length: anim.temps }, (_, i) =>
      `<button type="button" data-temps="${i}" aria-label="Aller au temps ${i + 1}">${i + 1}</button>`).join("");
    comptes.classList.toggle("serres", anim.temps > 5);
    svg.setAttribute("aria-label", anim.titre);
  }
  // Toucher un temps : on y va directement ; en pause, la danseuse reste dans cette position
  comptes.addEventListener("click", (e) => {
    const b = e.target.closest("[data-temps]");
    if (!b) return;
    t = Number(b.dataset.temps);
    dessiner();
  });

  // Muscles du temps en cours : { muscle: [rôle, état] }
  function musclesDuTemps() {
    let choisi = {};
    for (const [debut, , liste] of anim.muscles || []) if (t >= debut) choisi = liste;
    return Object.fromEntries(Object.entries(choisi).map(([m, r]) =>
      [m, Array.isArray(r) ? r : [r, "travaille"]]));
  }
  function majLegende() {
    if (!voirMuscles) { legende.hidden = true; cleLegende = ""; return; }
    const liste = Object.entries(roles);
    const cle = JSON.stringify([liste, seul, liste.map(([m]) => vus.has(m))]);
    if (cle === cleLegende) return;
    cleLegende = cle;
    legende.hidden = false;
    legende.innerHTML = liste.map(([m, [role, etat]]) => {
      const M = MUSCLES[m];
      return `<li><button type="button" data-muscle="${m}" aria-pressed="${seul === m}" class="${etat}${seul && seul !== m ? " eteint" : ""}" style="--c:${M.coul}">` +
        `<span class="pastille"></span><span><strong>${M.nom}</strong> <small>${M.ou}</small><br>${role}` +
        `${vus.has(m) ? "" : ' <em>(caché dans cette vue)</em>'}</span></button></li>`;
    }).join("") + `<li class="aide">Vif : il travaille. Pointillés : il s'étire. Pâle : il se repose.<br>Touche un muscle pour le voir seul.</li>`;
  }
  legende.addEventListener("click", (e) => {
    const b = e.target.closest("[data-muscle]");
    if (!b) return;
    seul = seul === b.dataset.muscle ? null : b.dataset.muscle;
    dessiner();
  });
  const boutonMuscles = $("#voir-muscles");
  function majMuscles() {
    Object.assign(COUL, voirMuscles ? PALE : NORMAL);
    boutonMuscles.setAttribute("aria-pressed", String(voirMuscles));
  }
  boutonMuscles.addEventListener("click", () => {
    voirMuscles = !voirMuscles;
    seul = null;
    try { localStorage.setItem("muscles", voirMuscles ? "oui" : "non"); } catch {}
    majMuscles();
    dessiner();
  });
  majMuscles();

  function dessiner() {
    roles = voirMuscles ? musclesDuTemps() : {};
    etats = Object.fromEntries(Object.entries(roles).map(([m, r]) => [m, r[1]]));
    vus = new Set();
    const plie = lirePiste("plie", t);
    const lesBras = lirePiste("bras", t);
    const tete = lirePiste("tete", t);
    const corpsV = lirePiste("corps", t);
    const pieds = lirePiste("pieds", t);
    const saut = lirePiste("saut", t), rel = lirePiste("releve", t), pts = lirePiste("pointes", t);
    const libreD = anim.pistes.jd ? lirePiste("jd", t) : null, libreG = anim.pistes.jg ? lirePiste("jg", t) : null;
    const epaule = corpsV.epaule * RAD;
    angle = phi + corpsV.orient * RAD;
    cos = Math.cos(angle); sin = Math.sin(angle);
    const opts = { h: saut, rel, p: pts > 0 ? pts : 0 };
    const hMax = hautMax(pieds, { ...opts, libre: { d: Boolean(libreD), g: Boolean(libreG) } });
    const yH = hMax - descente(plie, profPlie, profGrand) - lirePiste("bas", t);
    // couche (degrés) : 0 = debout, 90 = allongée sur le dos, plus de 90 = hanches plus hautes que les épaules
    const couche = corpsV.couche > 1;
    pench = { a: (couche ? -corpsV.couche : corpsV.avant) * RAD, b: corpsV.laterale * RAD, y: yH + (couche ? 0 : 4), couche };

    const jambes = [jambe(-1, yH, pieds, { ...opts, libre: libreD }), jambe(1, yH, pieds, { ...opts, libre: libreG })]
      .sort((a, b) => prof(a.genou) - prof(b.genou));
    const ecartJ = prof(jambes[1].genou) - prof(jambes[0].genou) > 2;
    const lesDeux = [bras(-1, lesBras.d, yH, epaule), bras(1, lesBras.g, yH, epaule)]
      .sort((a, b) => prof(a.coude) - prof(b.coude));
    const ecartB = prof(lesDeux[1].coude) - prof(lesDeux[0].coude) > 4;
    const morceaux = [...morceauxBras(lesDeux[0], ecartB), ...morceauxBras(lesDeux[1], false)];
    const ombre = r1(couche ? 62 : 26 * Math.abs(cos) + 15 * Math.abs(sin));

    let s = `<ellipse cx="0" cy="0.5" rx="${ombre}" ry="3" fill="${COUL.sol}"/>`;
    // Le mur, derrière le dos (chaise contre le mur)
    if (anim.mur) { const m = P([0, 0, -11.5])[0]; s += `<path d="M${m} 0V-150" stroke="${COUL.sol}" stroke-width="5" stroke-linecap="round" fill="none"/>`; }
    s += dessinerJambe(jambes[0], ecartJ) + dessinerJambe(jambes[1], false);
    for (const m of morceaux) if (m.p < 0) s += m.s;
    s += forme(TRONC, yH, epaule, COUL.peau);
    s += forme(JUSTAU, yH, epaule, COUL.justau, false);
    if (voirMuscles) s += musclesBuste(yH, epaule);
    s += jupe(yH);
    s += dessinerTete(yH, tete, epaule);
    for (const m of morceaux) if (m.p >= 0) s += m.s;
    corps.innerHTML = s;
    corps.setAttribute("transform", `translate(${r1(corpsV.dx * cos + corpsV.dz * sin)} 0)`);

    const compte = Math.floor(t);
    comptes.querySelectorAll("button").forEach((el, i) => el.classList.toggle("actif", i === compte));
    let texte = anim.phases[0][1];
    for (const [debut, mot] of anim.phases) if (t >= debut) texte = mot;
    if (phase.textContent !== texte) phase.textContent = texte;
    majLegende();
  }

  const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
  // Ce qui bouge : l'animation libre (fiche) ou le mouvement piloté (séance)
  const bouge = () => (pilote ? !pilote.gele && !pilote.fini : enCours);
  function image(maintenant) {
    if (dernier !== null) {
      const dt = Math.min(0.1, (maintenant - dernier) / 1000);
      if (pilote) {
        if (!pilote.gele) {
          const k = (maintenant - pilote.debut) / (pilote.duree * 1000);
          if (k >= 1 && !pilote.boucle || mouvementReduit.matches && !devine) { t = pilote.a; pilote.fini = true; }
          else t = pilote.de + (pilote.a - pilote.de) * ((Math.max(0, k) * pilote.fois) % 1);
        }
      } else if (enCours) t = (t + dt / (anim.tempo * vitesse)) % anim.temps;
      phi += (phiCible - phi) * Math.min(1, dt * 5);
      if (Math.abs(phiCible - phi) < 0.002) phi = phiCible;
    }
    dernier = maintenant;
    dessiner();
    if (visible && (bouge() || phi !== phiCible)) requestAnimationFrame(image);
    else { boucle = false; dernier = null; }
  }
  function relancer() {
    if (!boucle && visible) { boucle = true; requestAnimationFrame(image); }
  }

  // Commandes
  function choisir(groupe, bouton) {
    $$(`[data-groupe="${groupe}"] button`).forEach((b) => b.setAttribute("aria-pressed", String(b === bouton)));
  }
  $$('[data-groupe="vue"] button').forEach((b) => b.addEventListener("click", () => {
    choisir("vue", b);
    phiCible = b.dataset.vue === "profil" ? Math.PI / 2 : 0;
    relancer();
  }));
  $$('[data-groupe="vitesse"] button').forEach((b) => b.addEventListener("click", () => {
    choisir("vitesse", b);
    vitesse = b.dataset.vitesse === "ralenti" ? RALENTI : 1;
  }));
  const lecture = $("#lecture");
  function majLecture() {
    lecture.setAttribute("aria-label", enCours ? "Pause" : "Lecture");
    lecture.dataset.etat = enCours ? "pause" : "lecture";
  }
  lecture.addEventListener("click", () => { enCours = !enCours; majLecture(); relancer(); });
  majLecture();

  // ---------- La danseuse dans la séance ----------
  // La carte « Regarde le mouvement » change de place : dans la fiche d'un pas, ou dans l'écran de la séance.
  const zoneAnim = $("#animation");
  const repere = document.createComment("animation");
  zoneAnim.before(repere);
  function placer(conteneur, cadre) {
    if (conteneur) {
      if (zoneAnim.parentNode !== conteneur) conteneur.appendChild(zoneAnim);
      zoneAnim.classList.add("dans-seance");
      zoneAnim.hidden = false;
      cadreSeance = { haut: cadre?.haut || 0, larg: cadre?.larg || 0 };
      if (!pilote) pilote = { de: 0, a: 0, duree: 1, fois: 1, boucle: false, debut: 0, gele: true, fini: false };
      recadrer();
    } else if (zoneAnim.classList.contains("dans-seance")) {
      repere.after(zoneAnim);
      zoneAnim.classList.remove("dans-seance");
      pilote = null; piedsForce = null; cadreSeance = null; visible = false;
      choisirAnim(zoneAnim.dataset.pas || "demi-plie", true);
    }
  }
  const poser = (id, pieds) => {
    const change = pieds !== undefined && (pieds || null) !== piedsForce;
    if (pieds !== undefined) piedsForce = pieds || null;
    choisirAnim(id, change);
  };
  // Montre une position, sans bouger (départ, pause)
  function afficher(id, temps, pieds) {
    if (!ANIMS[id] || !cadreSeance) return;
    poser(id, pieds);
    pilote = { de: temps, a: temps, duree: 1, fois: 1, boucle: false, debut: 0, gele: true, fini: false };
    t = temps; visible = true;
    dessiner();
  }
  // Joue un mouvement : de la position `de` à la position `a` (les temps de l'animation), en `duree` secondes,
  // `fois` fois de suite ; `boucle` : sans s'arrêter. Il commence tout de suite.
  function jouer(spec) {
    if (!ANIMS[spec.anim] || !cadreSeance) return;
    poser(spec.anim, spec.pieds);
    pilote = { de: spec.de ?? 0, a: spec.a ?? ANIMS[spec.anim].temps, duree: Math.max(0.2, spec.duree || 1), fois: spec.fois || 1,
      boucle: Boolean(spec.boucle), debut: performance.now(), gele: false, fini: false };
    t = pilote.de; visible = true;
    dessiner();
    relancer();
  }
  function geler() { if (pilote) pilote.gele = true; }

  document.addEventListener("ecran", (e) => {
    if (e.detail === "fiche") {
      placer(null);
      visible = !zoneAnim.hidden;
      if (visible) { choisirAnim(zoneAnim.dataset.pas); dessiner(); relancer(); }
    } else if (e.detail === "seance" && zoneAnim.classList.contains("dans-seance")) {
      visible = true; dessiner(); relancer();
    } else visible = false;
  });
  preparerComptes();
  dessiner();
  // Quiz « Quel est ce pas ? » : pas de muscles en couleur (ils aideraient à deviner), et la danseuse bouge toujours
  let devine = false, musclesAvant = false;
  function devinette(oui) {
    if (oui === devine) return;
    devine = oui;
    if (oui) { musclesAvant = voirMuscles; voirMuscles = false; } else voirMuscles = musclesAvant;
    seul = null;
    majMuscles();
    dessiner();
  }
  function vue(profil) { phiCible = profil ? Math.PI / 2 : 0; relancer(); }

  // Pour tester une animation image par image (BONHOMME.voir n'est pas utilisé par l'appli)
  window.BONHOMME = {
    ANIMS, placer, afficher, jouer, geler, devinette, vue,
    get pilote() { return pilote; },
    voir(id, temps, profil, muscles) {
      choisirAnim(id);
      t = temps; phi = phiCible = profil ? Math.PI / 2 : 0;
      if (muscles !== undefined && muscles !== voirMuscles) { voirMuscles = muscles; majMuscles(); }
      dessiner();
    },
  };
})();
