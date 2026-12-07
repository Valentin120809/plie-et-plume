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
  };
  const piedDe = (pieds, cote) => cote < 0 ? pieds.d : pieds.g;

  // Une jambe : la hanche descend, la cheville reste fixe, le genou part dans l'axe du pied.
  function jambe(cote, yHanche, pieds) {
    const pied = piedDe(pieds, cote);
    const hanche = [cote * C.hanche, yHanche, 0];
    const cheville = [pied.x, C.cheville, pied.z];
    const axePied = [cote * Math.sin(C.enDehors), 0, Math.cos(C.enDehors)];
    const hv = sub(cheville, hanche);
    const L = len(hv);
    const u = mul(hv, 1 / L);
    const Lc = Math.min(L, C.cuisse + C.tibia);
    const long = (C.cuisse ** 2 - C.tibia ** 2 + Lc * Lc) / (2 * Lc);
    const ecart = Math.sqrt(Math.max(0, C.cuisse ** 2 - long ** 2));
    const n = unite(sub(axePied, mul(u, dot(axePied, u))));
    const genou = add(hanche, add(mul(u, long), mul(n, ecart)));
    const talon = add([pied.x, 2.6, pied.z], mul(axePied, -2));
    const pointe = add(talon, mul(axePied, C.pied));
    return { cote, hanche, genou, cheville, talon, pointe, axe: axePied };
  }

  // Hauteur des hanches jambes tendues pour une position des pieds
  const hautMax = (pieds) => Math.min(...[-1, 1].map((cote) => {
    const p = piedDe(pieds, cote);
    const dh = Math.hypot(cote * C.hanche - p.x, p.z);
    return C.cheville + Math.sqrt((C.cuisse + C.tibia - 0.05) ** 2 - dh * dh);
  }));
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
  };
  // Positions faites de deux bras différents (bras droit d, bras gauche g)
  const BRAS_MIXTES = {
    "3e": { d: "poitrine", g: "2e" },  // un bras en 1re à hauteur de poitrine, l'autre en 2e
    "4e": { d: "5e", g: "2e" },        // un bras en couronne, l'autre en 2e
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
    const vers = (p) => tourne([cote * p[0], yH + p[1], p[2]], epaule);
    const dirn = (p) => tourne([cote * p[0], p[1], p[2]], epaule);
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
    for (const [y, w, e, c] of sections) {
      const a = angle + epaule * torsion(y);
      const co = Math.cos(a), si = Math.sin(a);
      const cx = c * si, demi = Math.hypot(w * co, e * si);
      g.push([r1(cx - demi), r1(-(yH + y))]);
      dr.push([r1(cx + demi), r1(-(yH + y))]);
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
    for (let i = 1; i <= vagues; i++) {
      const x = db[0] + pas * i, y = db[1] + (gb[1] - db[1]) * i / vagues;
      ourlet += `Q${r1(x - pas / 2)} ${r1(y + 3.2)} ${r1(x)} ${r1(y)}`;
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
      return add(pivot, tourne([x, y, z], lacet));
    };
    const T = [0, 11, 0];
    const V = R(add(T, [0, -1, 1.5])); // centre du visage
    const face = (p) => { const n = mul(sub(p, V), 1 / 10); return n[2] * cos - n[0] * sin; };
    const bas = [0, yH + 37, 0], haut = R(add(T, [0, -8, 0]));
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
        const pt = (th) => {
          const x = w * 0.95 * Math.cos(th), z = c + e * 0.95 * Math.sin(th);
          return [r1(x * co + z * si), r1(-(yH + y))];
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

  // Comment lire et mélanger les valeurs de chaque sorte de piste
  const CLES = ["lacet", "incl", "menton", "orient", "epaule"];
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
  function lirePiste(nom, t) {
    const sorte = SORTES[nom], piste = anim.pistes[nom];
    if (!piste || !piste.length) {
      const v = sorte.lire(nom === "pieds" ? anim.pieds : sorte.defaut);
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

  // ---------- Animation ----------
  let anim = ANIMS["demi-plie"], idAnim = "demi-plie", profPlie = profondeur(PIEDS["1re"]);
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

  function choisirAnim(id) {
    if (!ANIMS[id] || id === idAnim) return;
    idAnim = id; anim = ANIMS[id]; t = 0; seul = null;
    profPlie = profondeur(PIEDS[anim.pieds]);
    preparerComptes();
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
    const epaule = corpsV.epaule * RAD;
    angle = phi + corpsV.orient * RAD;
    cos = Math.cos(angle); sin = Math.sin(angle);
    const yH = hautMax(pieds) - profPlie * plie;

    const jambes = [jambe(-1, yH, pieds), jambe(1, yH, pieds)].sort((a, b) => prof(a.genou) - prof(b.genou));
    const ecartJ = prof(jambes[1].genou) - prof(jambes[0].genou) > 2;
    const lesDeux = [bras(-1, lesBras.d, yH, epaule), bras(1, lesBras.g, yH, epaule)]
      .sort((a, b) => prof(a.coude) - prof(b.coude));
    const ecartB = prof(lesDeux[1].coude) - prof(lesDeux[0].coude) > 4;
    const morceaux = [...morceauxBras(lesDeux[0], ecartB), ...morceauxBras(lesDeux[1], false)];
    const ombre = r1(26 * Math.abs(cos) + 15 * Math.abs(sin));

    let s = `<ellipse cx="0" cy="0.5" rx="${ombre}" ry="3" fill="${COUL.sol}"/>`;
    s += dessinerJambe(jambes[0], ecartJ) + dessinerJambe(jambes[1], false);
    for (const m of morceaux) if (m.p < 0) s += m.s;
    s += forme(TRONC, yH, epaule, COUL.peau);
    s += forme(JUSTAU, yH, epaule, COUL.justau, false);
    if (voirMuscles) s += musclesBuste(yH, epaule);
    s += jupe(yH);
    s += dessinerTete(yH, tete, epaule);
    for (const m of morceaux) if (m.p >= 0) s += m.s;
    corps.innerHTML = s;

    const compte = Math.floor(t);
    comptes.querySelectorAll("button").forEach((el, i) => el.classList.toggle("actif", i === compte));
    let texte = anim.phases[0][1];
    for (const [debut, mot] of anim.phases) if (t >= debut) texte = mot;
    if (phase.textContent !== texte) phase.textContent = texte;
    majLegende();
  }

  function image(maintenant) {
    if (dernier !== null) {
      const dt = Math.min(0.1, (maintenant - dernier) / 1000);
      if (enCours) t = (t + dt / (anim.tempo * vitesse)) % anim.temps;
      phi += (phiCible - phi) * Math.min(1, dt * 5);
      if (Math.abs(phiCible - phi) < 0.002) phi = phiCible;
    }
    dernier = maintenant;
    dessiner();
    if (visible && (enCours || phi !== phiCible)) requestAnimationFrame(image);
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

  document.addEventListener("ecran", (e) => {
    const zone = $("#animation");
    visible = e.detail === "fiche" && !zone.hidden;
    if (visible) { choisirAnim(zone.dataset.pas); dessiner(); relancer(); }
  });
  preparerComptes();
  dessiner();
})();
