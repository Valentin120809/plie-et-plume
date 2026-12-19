// Plié et Plume : le miroir (caméra de devant), la grille d'alignement et le tracé de lignes et d'angles
// - Rien n'est enregistré ni envoyé : l'image reste sur l'écran, et la caméra s'éteint quand on quitte le miroir.
// - « Figer » arrête l'image ; on peut alors toucher des points :
//   Ligne = 2 points → angle avec la verticale ; Angle = 3 points (le sommet au milieu) → angle au sommet.
// - Les mesures se font sur l'image affichée (même échelle en largeur et en hauteur) : elles sont approximatives.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const NS = "http://www.w3.org/2000/svg";
  const cadre = $("#cadre-miroir"), video = $("#miroir-video"), photo = $("#miroir-photo");
  const grille = $("#miroir-grille"), traces = $("#miroir-traces");
  let flux = null, face = "user", fige = false, outil = "ligne", points = [], formes = [], compte = null;
  const lire = (c, d) => { try { return localStorage.getItem(c) || d; } catch { return d; } };
  let typeGrille = lire("miroir-grille", "aplomb");

  const etat = (t) => { $("#miroir-etat").textContent = t; };

  // ---- La caméra ----
  async function allumer() {
    eteindre();
    if (!navigator.mediaDevices?.getUserMedia) {
      $("#miroir-message").textContent = "Ici, la caméra n'est pas disponible. Ouvre l'appli depuis son icône (ou dans Safari) sur ton iPhone.";
      return;
    }
    $("#miroir-message").textContent = "Ouverture de la caméra…";
    try {
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    } catch (err) {
      flux = null;
      $("#miroir-message").textContent = err?.name === "NotAllowedError"
        ? "La caméra est refusée. Pour changer d'avis : Réglages de l'iPhone › Safari › Caméra (ou supprime puis réinstalle l'appli), puis réessaie."
        : "Impossible d'ouvrir la caméra. Ferme les autres applis qui l'utilisent, puis réessaie.";
      return;
    }
    if (!$("#miroir").hidden) {
      video.srcObject = flux;
      video.classList.toggle("retourne", face === "user");
      try { await video.play(); } catch {}
      $("#miroir-attente").hidden = true;
      reprendre();
    } else eteindre(); // on a quitté l'écran pendant l'ouverture
  }
  function eteindre() {
    clearInterval(compte); compte = null;
    $("#miroir-compte").hidden = true;
    flux?.getTracks().forEach((t) => t.stop());
    flux = null;
    video.srcObject = null;
    $("#miroir-attente").hidden = false;
    $("#miroir-message").textContent = "Touche « Allumer la caméra ». Ton iPhone te demandera la permission : rien n'est enregistré ni envoyé, l'image reste sur l'écran.";
  }

  // ---- La grille ----
  function dessinerGrille() {
    const w = cadre.clientWidth, h = cadre.clientHeight;
    grille.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let html = "";
    if (typeGrille === "aplomb") {
      html += `<line class="axe" x1="${w / 2}" y1="0" x2="${w / 2}" y2="${h}"/>`;
      [1, 2].forEach((k) => { html += `<line class="fine" x1="0" y1="${(h * k) / 3}" x2="${w}" y2="${(h * k) / 3}"/>`; });
      [1, 3].forEach((k) => { html += `<line class="fine" x1="${(w * k) / 4}" y1="0" x2="${(w * k) / 4}" y2="${h}"/>`; });
    } else if (typeGrille === "carreaux") {
      const pas = w / 8;
      for (let x = pas; x < w - 1; x += pas) html += `<line class="${Math.abs(x - w / 2) < 1 ? "axe" : "fine"}" x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
      for (let y = pas; y < h - 1; y += pas) html += `<line class="fine" x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
    }
    grille.innerHTML = html;
    $$("#miroir-grilles button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.grille === typeGrille)));
  }
  $("#miroir-grilles").addEventListener("click", (e) => {
    const b = e.target.closest("[data-grille]");
    if (!b) return;
    typeGrille = b.dataset.grille;
    try { localStorage.setItem("miroir-grille", typeGrille); } catch {}
    dessinerGrille();
  });

  // ---- Figer l'image ----
  function figer() {
    if (!flux || !video.videoWidth) { etat("Allume d'abord la caméra."); return; }
    const w = cadre.clientWidth, h = cadre.clientHeight, r = window.devicePixelRatio || 1;
    photo.width = Math.round(w * r); photo.height = Math.round(h * r);
    const c = photo.getContext("2d");
    // Même cadrage que la vidéo à l'écran (« object-fit: cover »), et retournée comme un miroir si caméra de devant
    const vw = video.videoWidth, vh = video.videoHeight, e = Math.max(photo.width / vw, photo.height / vh);
    const dw = vw * e, dh = vh * e;
    c.save();
    if (face === "user") { c.translate(photo.width, 0); c.scale(-1, 1); }
    c.drawImage(video, (photo.width - dw) / 2, (photo.height - dh) / 2, dw, dh);
    c.restore();
    fige = true;
    photo.hidden = false;
    video.hidden = true;
    $("#miroir-mesure").hidden = false;
    $("#miroir-figer").hidden = $("#miroir-retardateur").hidden = $("#miroir-camera").hidden = true;
    points = []; formes = [];
    etat("Image figée : tu peux mesurer.");
    dessinerTraces();
    choisirOutil(outil);
    try { navigator.vibrate?.(60); } catch {}
  }
  function reprendre() {
    fige = false;
    photo.hidden = true;
    video.hidden = false;
    $("#miroir-mesure").hidden = true;
    $("#miroir-figer").hidden = $("#miroir-retardateur").hidden = $("#miroir-camera").hidden = false;
    points = []; formes = [];
    dessinerTraces();
    etat(flux ? "Place-toi dans le cadre. « Figer » arrête l'image pour mesurer." : "");
  }
  function retardateur() {
    if (!flux) { etat("Allume d'abord la caméra."); return; }
    clearInterval(compte);
    let n = 5;
    const z = $("#miroir-compte");
    z.hidden = false; z.textContent = n;
    compte = setInterval(() => {
      n -= 1;
      if (n > 0) { z.textContent = n; return; }
      clearInterval(compte); compte = null;
      z.hidden = true;
      figer();
    }, 1000);
  }

  // ---- Lignes et angles ----
  const deg = (r) => (r * 180) / Math.PI;
  function choisirOutil(o) {
    outil = o;
    points = [];
    $$("#miroir-outil button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.outil === o)));
    $("#miroir-consigne").textContent = o === "ligne"
      ? "Touche 2 points sur l'image, par exemple ta hanche puis ta cheville : l'appli te donne l'angle avec la verticale."
      : "Touche 3 points, le sommet au milieu (par exemple hanche, genou, cheville) : l'appli te donne l'angle au sommet. 180° = bien tendu.";
    dessinerTraces();
  }
  function mesurer() {
    if (outil === "ligne" && points.length === 2) {
      const [a, b] = points;
      const v = deg(Math.atan2(Math.abs(b.x - a.x), Math.abs(b.y - a.y))); // 0° = verticale
      formes.push({ type: "ligne", pts: [a, b], texte: v < 1 ? t("verticale") : v > 89 ? t("horizontale") : t("{n}° / verticale", { n: Math.round(v) }) });
      points = [];
    } else if (outil === "angle" && points.length === 3) {
      const [a, s, b] = points;
      const a1 = Math.atan2(a.y - s.y, a.x - s.x), a2 = Math.atan2(b.y - s.y, b.x - s.x);
      let d = Math.abs(deg(a1 - a2));
      if (d > 180) d = 360 - d;
      formes.push({ type: "angle", pts: [a, s, b], texte: `${Math.round(d)}°` });
      points = [];
    }
  }
  function el(nom, attrs, texte) {
    const e = document.createElementNS(NS, nom);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (texte) e.textContent = texte;
    return e;
  }
  function dessinerTraces() {
    const w = cadre.clientWidth, h = cadre.clientHeight;
    traces.setAttribute("viewBox", `0 0 ${w} ${h}`);
    traces.replaceChildren();
    traces.classList.toggle("actif", fige);
    const etiquette = (x, y, t) => {
      const lx = Math.min(w - 50, Math.max(50, x)), ly = Math.min(h - 12, Math.max(22, y));
      const g = el("g", { class: "etiquette" });
      g.append(el("rect", { x: lx - 48, y: ly - 15, width: 96, height: 24, rx: 12 }), el("text", { x: lx, y: ly + 2 }, t));
      traces.append(g);
    };
    for (const f of formes) {
      traces.append(el("polyline", { class: "trait", points: f.pts.map((p) => `${p.x},${p.y}`).join(" ") }));
      f.pts.forEach((p) => traces.append(el("circle", { class: "point", cx: p.x, cy: p.y, r: 6 })));
      if (f.type === "ligne") {
        const [a, b] = f.pts;
        traces.append(el("line", { class: "reference", x1: a.x, y1: a.y, x2: a.x, y2: a.y + (b.y >= a.y ? 1 : -1) * Math.hypot(b.x - a.x, b.y - a.y) }));
        etiquette((a.x + b.x) / 2 + 30, (a.y + b.y) / 2, f.texte);
      } else etiquette(f.pts[1].x, f.pts[1].y - 26, f.texte);
    }
    if (points.length > 1) traces.append(el("polyline", { class: "trait en-cours", points: points.map((p) => `${p.x},${p.y}`).join(" ") }));
    points.forEach((p) => traces.append(el("circle", { class: "point en-cours", cx: p.x, cy: p.y, r: 7 })));
  }
  traces.addEventListener("pointerdown", (e) => {
    if (!fige) return;
    e.preventDefault();
    const r = traces.getBoundingClientRect();
    points.push({ x: e.clientX - r.left, y: e.clientY - r.top });
    mesurer();
    dessinerTraces();
  });
  $("#miroir-outil").addEventListener("click", (e) => { const b = e.target.closest("[data-outil]"); if (b) choisirOutil(b.dataset.outil); });
  $("#miroir-effacer").addEventListener("click", () => { points = []; formes = []; dessinerTraces(); });
  $("#miroir-reprendre").addEventListener("click", reprendre);
  $("#miroir-figer").addEventListener("click", figer);
  $("#miroir-retardateur").addEventListener("click", retardateur);
  $("#miroir-allumer").addEventListener("click", allumer);
  $("#miroir-camera").addEventListener("click", () => { face = face === "user" ? "environment" : "user"; allumer(); });

  // ---- Ouvrir et quitter le miroir ----
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-miroir]");
    if (!b) return;
    $("#miroir").dataset.origine = b.dataset.miroir;
    document.dispatchEvent(new CustomEvent("aller", { detail: "miroir" }));
  });
  $("#miroir-retour").addEventListener("click", () =>
    document.dispatchEvent(new CustomEvent("aller", { detail: $("#miroir").dataset.origine || "accueil" })));
  document.addEventListener("ecran", (e) => {
    if (e.detail === "miroir") {
      requestAnimationFrame(() => { dessinerGrille(); dessinerTraces(); });
      if (!flux) allumer(); // l'iPhone demande la permission la première fois
    } else if (flux) { eteindre(); reprendre(); }
  });
  // L'appli passe en arrière-plan : on coupe la caméra (le témoin vert s'éteint)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" && flux) { eteindre(); reprendre(); }
  });
  window.addEventListener("resize", () => { if (!$("#miroir").hidden) { dessinerGrille(); if (!fige) dessinerTraces(); } });
  dessinerGrille();
  choisirOutil("ligne");
})();
