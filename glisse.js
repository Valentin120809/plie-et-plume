// Version 29 : revenir en arrière en glissant le doigt depuis le bord gauche de l'écran, comme sur iPhone.
// Le geste touche simplement le bouton « ‹ Retour » de la page affichée : les deux font toujours la même chose.
(() => {
  const $ = (s) => document.querySelector(s);
  const BORD = 44;    // le doigt doit partir de cette bande, à gauche (en px)
  const RETOURS = {
    fiche: ["#retour"], vocabulaire: ["#vocab-retour"], devine: ["#devine-retour"], miroir: ["#miroir-retour"],
    trousse: [".retour-haut"], carnet: [".retour-haut"], ballets: [".retour-haut"], blind: [".retour-haut"], flammes: ["#flammes-retour"], reglages: ["#reglages-retour"],
    // Pas l'éditeur de séance : un geste involontaire ferait perdre ce qui n'est pas enregistré.
    seance: ["#choix-fermer", "#qcm-fermer", "#avant-retour", "#seance-quitter", "#seance-recommencer"],
  };
  const visible = (b) => b && b.getClientRects().length > 0;
  function boutonRetour() {
    const page = $(".ecran:not([hidden])");
    if (!page || !$("#alerte-veille").hidden) return null;
    const b = (RETOURS[page.id] || []).map((s) => page.querySelector(s)).find(visible);
    return b ? { page, b } : null;
  }

  const fleche = document.createElement("div");
  fleche.id = "glisse-fleche";
  fleche.setAttribute("aria-hidden", "true");
  fleche.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  document.body.append(fleche);

  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  let g = null, occupe = false;
  const bouger = (page, x) => { page.style.transform = x ? `translateX(${x}px)` : ""; };
  function montrerFleche(d) {
    const p = Math.min(1, d / seuil());
    fleche.style.opacity = p;
    fleche.style.transform = `translate(${p * 58 - 48}px, -50%) scale(${0.7 + p * 0.3})`;
    fleche.classList.toggle("pret", p >= 1);
  }
  const seuil = () => Math.min(130, innerWidth * 0.3);
  function nettoyer(page) {
    page.style.transition = "";
    bouger(page, 0);
    fleche.classList.remove("pret");
    fleche.style.opacity = 0;
    occupe = false;
  }
  function glisserVers(page, x, puis) {
    occupe = true;
    if (reduit.matches) { puis(); return; }
    page.style.transition = "transform .2s cubic-bezier(.3, .7, .4, 1)";
    bouger(page, x);
    if (!x) page.style.transform = "translateX(0)";
    setTimeout(puis, 210);
  }

  document.addEventListener("touchstart", (e) => {
    if (g) { annuler(); return; } // un deuxième doigt : ce n'est pas un retour
    if (occupe || e.touches.length !== 1) return;
    const d = e.touches[0];
    if (d.clientX > BORD || e.target.closest?.("#menu, #miroir-traces.actif, input[type=range]")) return;
    const r = boutonRetour();
    if (r) g = { ...r, id: d.identifier, x: d.clientX, y: d.clientY, dx: 0, actif: false, points: [[e.timeStamp, d.clientX]] };
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!g) return;
    const d = [...e.touches].find((x) => x.identifier === g.id);
    if (!d) return;
    const dx = d.clientX - g.x, dy = Math.abs(d.clientY - g.y);
    if (!g.actif) {
      if (Math.max(Math.abs(dx), dy) < 8) return;
      if (dx <= 0 || dy > dx) { g = null; return; } // vers le haut ou le bas : la page défile normalement
      if (!e.cancelable) { g = null; return; }
      g.actif = true;
      g.page.classList.remove("depuis-droite", "depuis-gauche", "fondu");
    }
    e.preventDefault();
    g.dx = Math.max(0, dx);
    g.points = [...g.points.slice(-4), [e.timeStamp, d.clientX]];
    bouger(g.page, g.dx);
    montrerFleche(g.dx);
  }, { passive: false });

  function annuler() {
    const { page, actif } = g;
    g = null;
    if (actif) glisserVers(page, 0, () => nettoyer(page));
  }
  document.addEventListener("touchcancel", () => { if (g) annuler(); });
  document.addEventListener("touchend", (e) => {
    if (!g || ![...e.changedTouches].some((x) => x.identifier === g.id)) return;
    if (!g.actif) { g = null; return; }
    const { page, b, dx, points } = g;
    const [t0, x0] = points[0], [t1, x1] = points[points.length - 1];
    const vitesse = e.timeStamp - t1 > 80 ? 0 : (x1 - x0) / Math.max(1, t1 - t0); // px par ms
    // Assez loin, ou petit coup de doigt rapide ; si le doigt revient vers la gauche, on reste sur la page
    if (vitesse < -0.2 || (dx < seuil() && !(dx > 30 && vitesse > 0.5))) { annuler(); return; }
    g = null;
    noter();
    if (b.id === "seance-quitter") { // en pleine séance : la page reste, et la question « Quitter la séance ? » s'affiche
      glisserVers(page, 0, () => { nettoyer(page); b.click(); });
      return;
    }
    glisserVers(page, innerWidth, () => {
      let fait = false;
      const fin = () => {
        if (fait) return;
        fait = true;
        nettoyer(page);
        const ici = $(".ecran:not([hidden])");
        ici.classList.remove("depuis-droite", "depuis-gauche", "fondu");
        void ici.offsetWidth;
        ici.classList.add("depuis-gauche");
      };
      document.addEventListener("ecran", () => setTimeout(fin), { once: true });
      b.click();
      // Dans un navigateur, la fiche d'un pas revient par l'historique, un court instant plus tard
      if (page.id !== "fiche" || page.hidden) fin(); else setTimeout(fin, 400);
    });
  });

  // L'astuce, montrée sur les premières pages qui ont un retour, jusqu'à ce que le geste ait servi (3 fois au plus)
  const lire = () => { try { return Number(localStorage.getItem("astuce-glisse")) || 0; } catch { return 3; } };
  const ecrire = (n) => { try { localStorage.setItem("astuce-glisse", n); } catch {} };
  const astuce = $("#astuce-glisse");
  let minuterie = null;
  function noter() { ecrire(3); cacher(); }
  function cacher() { clearTimeout(minuterie); astuce.hidden = true; }
  document.addEventListener("ecran", (e) => {
    cacher();
    if (!["fiche", "vocabulaire", "devine", "trousse"].includes(e.detail) || !matchMedia("(pointer: coarse)").matches || lire() >= 3) return;
    ecrire(lire() + 1);
    minuterie = setTimeout(() => { astuce.hidden = false; minuterie = setTimeout(cacher, 5000); }, 500);
  });
})();
