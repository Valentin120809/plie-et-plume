// Plié et Plume : bonhomme animé (pour l'instant : demi-plié en 1re position)
// Le corps est un petit squelette en 3D, dessiné de face ou de profil.
// Repère : sol à y = 0 (y vers le haut), x vers la gauche de la danseuse
// (donc vers la droite de l'écran quand on la voit de face), z vers l'avant.
(() => {
  const svg = document.getElementById("bonhomme");
  if (!svg) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  // Mesures (1 unité ≈ 1 cm)
  const C = {
    cheville: 8, tibia: 40, cuisse: 42, pied: 21,
    hanche: 8.5, talon: 2.5,
    enDehors: 72 * Math.PI / 180,   // ouverture de chaque jambe vers l'extérieur
    angleTibia: 30 * Math.PI / 180, // inclinaison du tibia en bas du demi-plié (talons au sol)
  };
  const TEMPS = 0.8;     // secondes par temps à vitesse normale
  const RALENTI = 2.5;   // le ralenti est 2,5 fois plus lent

  const COUL = {
    collant: "#F7CFC6", collantLoin: "#EDBDB2",
    peau: "#F9D6C4", peauLoin: "#EFC3B0",
    chausson: "#F29BB2", chaussonLoin: "#E4839D",
    justau: "#F29BB2", jupe: "#F8C3D0", ruban: "#D9728E",
    cheveux: "#8A5A44", traits: "#5B3A33", bouche: "#C25B77",
    joues: "#F29BB2", noeud: "#D9728E", noeudCentre: "#C25B77",
    aplomb: "#8FC3DC", sol: "#EFDFD0",
  };

  // Petits outils de vecteurs
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const r1 = (n) => Math.round(n * 10) / 10;

  // Une jambe : la hanche descend, la cheville reste fixe, le genou part dans l'axe du pied.
  function jambe(cote, yHanche) {
    const hanche = [cote * C.hanche, yHanche, 0];
    const cheville = [cote * C.talon, C.cheville, 0];
    const axePied = [cote * Math.sin(C.enDehors), 0, Math.cos(C.enDehors)];
    const hv = sub(cheville, hanche);
    const L = len(hv);
    const u = mul(hv, 1 / L);
    const Lc = Math.min(L, C.cuisse + C.tibia);
    const long = (C.cuisse ** 2 - C.tibia ** 2 + Lc * Lc) / (2 * Lc);
    const ecart = Math.sqrt(Math.max(0, C.cuisse ** 2 - long ** 2));
    let n = sub(axePied, mul(u, dot(axePied, u)));
    n = mul(n, 1 / len(n));
    const genou = add(hanche, add(mul(u, long), mul(n, ecart)));
    const talon = add([cote * C.talon, 2.6, 0], mul(axePied, -2));
    const pointe = add(talon, mul(axePied, C.pied));
    return { cote, hanche, genou, cheville, talon, pointe };
  }

  // Hauteur des hanches jambes tendues, puis profondeur du demi-plié
  const Y0 = C.cheville + Math.sqrt((C.cuisse + C.tibia - 0.05) ** 2 - (C.hanche - C.talon) ** 2);
  const inclinaison = (d) => {
    const j = jambe(1, Y0 - d);
    return Math.acos(Math.min(1, (j.genou[1] - j.cheville[1]) / C.tibia));
  };
  let bas = 0, haut = 40;
  for (let i = 0; i < 40; i++) {
    const m = (bas + haut) / 2;
    if (inclinaison(m) < C.angleTibia) bas = m; else haut = m;
  }
  const PROFONDEUR = bas;

  // Bras en position préparatoire (bras bas), par rapport aux hanches
  const BRAS = { epaule: [10.5, 37, 0], coude: [16, 16, 4], poignet: [8, -2, 9], main: [3.5, -5, 10] };

  // Tronc : sections ovales (hauteur, demi-largeur, demi-épaisseur, décalage avant)
  const TRONC = [
    [-4, 8.5, 7, -0.8], [0, 11, 8.5, -0.8], [8, 9.6, 7.6, -0.5], [16, 8, 6.4, 0],
    [27, 10, 7.6, 1], [35, 11, 6.8, 0.3], [39.5, 8, 5, 0],
  ];
  const JUSTAU = [[-4, 8.7, 7.2, -0.8], [0, 11.2, 8.7, -0.8], [8, 9.8, 7.8, -0.5], [16, 8.2, 6.6, 0], [24, 9.7, 7.6, 0.8], [29, 10.4, 7.9, 1.1]];
  const JUPE = [[15.5, 8.7, 6, 0], [5, 12.2, 9.5, -0.3], [-7, 15, 12.5, -0.5]];

  // Projection selon l'angle de vue (0 = face, 90° = profil, la danseuse regarde vers la droite)
  let cos = 1, sin = 0;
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
  // Bords gauche et droit d'une forme faite de sections ovales
  function bords(sections, yH) {
    const g = [], dr = [];
    for (const [y, w, e, c] of sections) {
      const cx = c * sin, demi = Math.hypot(w * cos, e * sin);
      g.push([r1(cx - demi), r1(-(yH + y))]);
      dr.push([r1(cx + demi), r1(-(yH + y))]);
    }
    return [g, dr];
  }
  function forme(sections, yH, coul, ferme = true) {
    const [g, dr] = bords(sections, yH);
    const tour = ferme ? [...g, ...dr.reverse()] : null;
    if (ferme) return `<path fill="${coul}" d="M${tour[0][0]} ${tour[0][1]}${courbe([...tour, tour[0]])}Z"/>`;
    const dRev = dr.slice().reverse();
    return `<path fill="${coul}" d="M${g[0][0]} ${g[0][1]}${courbe(g)}L${dRev[0][0]} ${dRev[0][1]}${courbe(dRev)}Z"/>`;
  }
  function jupe(yH) {
    const [g, dr] = bords(JUPE, yH);
    const gb = g[g.length - 1], db = dr[dr.length - 1];
    const vagues = 5, pas = (gb[0] - db[0]) / vagues;
    let ourlet = "";
    for (let i = 1; i <= vagues; i++) {
      const x = db[0] + pas * i, y = db[1] + (gb[1] - db[1]) * i / vagues;
      ourlet += `Q${r1(x - pas / 2)} ${r1(y + 3.2)} ${r1(x)} ${r1(y)}`;
    }
    const dHaut = dr[0];
    return `<path fill="${COUL.jupe}" opacity=".88" d="M${g[0][0]} ${g[0][1]}${courbe(g)}${ourlet}${courbe(dr.slice().reverse())}Z"/>` +
      `<path stroke="${COUL.ruban}" stroke-width="2.4" stroke-linecap="round" fill="none" d="M${g[0][0] + 0.6} ${g[0][1]}L${dHaut[0] - 0.6} ${dHaut[1]}"/>`;
  }

  function dessinerJambe(j, loin) {
    const coul = loin ? COUL.collantLoin : COUL.collant;
    const chausson = loin ? COUL.chaussonLoin : COUL.chausson;
    const milieuPied = add(j.talon, mul(sub(j.pointe, j.talon), 0.3));
    return capsule(j.hanche, j.genou, 7.4, 4.7, coul) +
      capsule(j.genou, j.cheville, 4.6, 2.8, coul) +
      capsule(j.cheville, milieuPied, 2.9, 2.8, chausson) +
      capsule(j.talon, j.pointe, 2.7, 2.2, chausson);
  }

  function dessinerBras(cote, yH, loin) {
    const pt = (p) => [cote * p[0], yH + p[1], p[2]];
    const coul = loin ? COUL.peauLoin : COUL.peau;
    return capsule(pt(BRAS.epaule), pt(BRAS.coude), 3.3, 2.5, coul) +
      capsule(pt(BRAS.coude), pt(BRAS.poignet), 2.4, 1.8, coul) +
      capsule(pt(BRAS.poignet), pt(BRAS.main), 2, 1.5, coul);
  }

  function dessinerTete(yH) {
    const T = [0, yH + 57, 0];
    const V = add(T, [0, -1, 1.5]); // centre du visage
    const vers = (p) => mul(sub(p, V), 1 / 10);
    const face = (p) => { const n = vers(p); return n[2] * cos - n[0] * sin; };
    let s = capsule([0, yH + 37, 0], add(T, [0, -8, 0]), 3.2, 3, COUL.peau);
    // Chignon et petit nœud
    const chignon = P(add(T, [0, 13, -6]));
    s += `<circle cx="${chignon[0]}" cy="${chignon[1]}" r="5.6" fill="${COUL.cheveux}"/>`;
    const n = P(add(T, [0, 18.6, -6]));
    const sx = r1(Math.max(0.35, Math.abs(cos)) * 0.36);
    s += `<g transform="translate(${n[0]} ${n[1]}) scale(${sx} .36)" fill="${COUL.noeud}">` +
      `<path d="M0 0C-6-12-20-12-17 0C-20 11-6 11 0 0Z"/><path d="M0 0C6-12 20-12 17 0C20 11 6 11 0 0Z"/>` +
      `<circle r="4.5" fill="${COUL.noeudCentre}"/></g>`;
    // Cheveux, visage, nez
    s += `<circle cx="${P(add(T, [0, 2.5, -2.5]))[0]}" cy="${P(add(T, [0, 2.5, -2.5]))[1]}" r="11.5" fill="${COUL.cheveux}"/>`;
    const v = P(V);
    s += `<circle cx="${v[0]}" cy="${v[1]}" r="10" fill="${COUL.peau}"/>`;
    const nez = P(add(V, [0, -1.2, 10.2]));
    s += `<circle cx="${nez[0]}" cy="${nez[1]}" r="1.7" fill="${COUL.peau}"/>`;
    // Joues, yeux fermés, sourire : seulement s'ils sont tournés vers nous
    for (const c of [-1, 1]) {
      const joue = add(V, [c * 5.6, -2.6, Math.sqrt(100 - 5.6 ** 2 - 2.6 ** 2)]);
      if (face(joue) > 0.2) { const j = P(joue); s += `<circle cx="${j[0]}" cy="${j[1]}" r="2.2" fill="${COUL.joues}" opacity=".5"/>`; }
    }
    const trait = (p3, larg, creux, coul) => {
      const f = face(p3);
      if (f < 0.15) return "";
      const p = P(p3), w = r1(larg * Math.max(0.4, f));
      return `<path d="M${r1(p[0] - w)} ${p[1]}Q${p[0]} ${r1(p[1] + creux)} ${r1(p[0] + w)} ${p[1]}" stroke="${coul}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    };
    for (const c of [-1, 1]) s += trait(add(V, [c * 3.7, 0.8, Math.sqrt(100 - 3.7 ** 2 - 0.64)]), 1.9, 1.8, COUL.traits);
    s += trait(add(V, [0, -4.3, Math.sqrt(100 - 4.3 ** 2)]), 1.6, 1.4, COUL.bouche);
    return s;
  }

  // Position dans le mouvement : 1-2 on descend, 3-4 on remonte, sans s'arrêter
  const descente = (t) => {
    const p = t < 2 ? t / 2 : (4 - t) / 2;
    return (1 - Math.cos(Math.PI * p)) / 2;
  };

  let t = 0, phi = 0, phiCible = 0, vitesse = 1;
  let enCours = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false, boucle = false, dernier = null;
  const corps = svg.querySelector(".corps");
  const tempsEl = $$("#comptes span");
  const phase = $("#phase");

  function dessiner() {
    cos = Math.cos(phi); sin = Math.sin(phi);
    const yH = Y0 - PROFONDEUR * descente(t);
    const jambes = [jambe(-1, yH), jambe(1, yH)].sort((a, b) => prof(a.genou) - prof(b.genou));
    const ecartJ = prof(jambes[1].genou) - prof(jambes[0].genou) > 2;
    const bras = [-1, 1].map((c) => ({ c, p: prof([c * BRAS.coude[0], 0, BRAS.coude[2]]) })).sort((a, b) => a.p - b.p);
    const ecartB = bras[1].p - bras[0].p > 2;
    const ombre = r1(26 * Math.abs(cos) + 15 * Math.abs(sin));

    let s = `<ellipse cx="0" cy="0.5" rx="${ombre}" ry="3" fill="${COUL.sol}"/>`;
    s += dessinerJambe(jambes[0], ecartJ) + dessinerJambe(jambes[1], false);
    for (const b of bras) if (b.p < 0) s += dessinerBras(b.c, yH, ecartB);
    s += forme(TRONC, yH, COUL.peau);
    s += forme(JUSTAU, yH, COUL.justau, false);
    s += jupe(yH);
    s += dessinerTete(yH);
    for (const b of bras) if (b.p >= 0) s += dessinerBras(b.c, yH, ecartB && b === bras[0]);
    corps.innerHTML = s;

    const compte = Math.floor(t);
    tempsEl.forEach((el, i) => el.classList.toggle("actif", i === compte));
    phase.textContent = t < 2 ? "Je descends" : "Je remonte";
  }

  function image(maintenant) {
    if (dernier !== null) {
      const dt = Math.min(0.1, (maintenant - dernier) / 1000);
      if (enCours) t = (t + dt / (TEMPS * vitesse)) % 4;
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
    visible = e.detail === "fiche" && !$("#animation").hidden;
    if (visible) { dessiner(); relancer(); }
  });
  dessiner();
})();
