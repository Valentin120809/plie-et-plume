// Plié et Plume : choix du logo et navigation
(() => {
  const LOGOS = { plume: "La plume", canard: "Le canard" };
  const MOTS = [
    "Bonjour, jolie danseuse",
    "Tête haute, épaules basses",
    "Un plié après l'autre",
    "Légère comme une plume",
    "Respire et grandis-toi",
    "Les petits pas comptent",
    "Danse avec douceur",
  ];

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  // Le stockage peut être bloqué (navigation privée) : l'appli doit marcher quand même.
  const lire = () => {
    try {
      const v = localStorage.getItem("logo");
      return Object.hasOwn(LOGOS, v) ? v : null;
    } catch { return null; }
  };
  const ecrire = (v) => { try { localStorage.setItem("logo", v); } catch {} };

  // À changer à chaque mise en ligne (avec VERSION dans sw.js)
  const VERSION_APPLI = { numero: 27, nom: "Le calendrier, le quiz en images et la trousse de danse", date: "24 décembre 2026" };
  $("#version-appli").innerHTML = `<strong>${t("Version {n}", { n: VERSION_APPLI.numero })}</strong><br>${t(VERSION_APPLI.nom)}<br><small>${t(VERSION_APPLI.date)}</small>`;

  // Le choix de la langue (écran de bienvenue et réglages) : l'appli se recharge dans la langue choisie
  $$(".langue-choix").forEach((zone) => {
    zone.innerHTML = Object.entries(I18N.LANGUES).map(([cle, l]) => `<button type="button" data-langue="${cle}" lang="${cle}" aria-pressed="${cle === I18N.lang}">${l.nom}</button>`).join("");
    zone.addEventListener("click", (e) => { const b = e.target.closest("button[data-langue]"); if (b) I18N.changer(b.dataset.langue); });
  });

  let logo = lire();

  function appliquerLogo() {
    const nom = logo || "plume";
    $("#icone-accueil").href = `icone-${nom}-180.png`;
    $("#icone-onglet").href = `icone-${nom}-192.png`;
    $$(".logo-actuel").forEach((img) => { img.src = `logo-${nom}.svg`; });
    $$(".choix button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.logo === logo)));
    $("#commencer").disabled = !logo;
  }

  // Changement d'écran fluide : le nouvel écran glisse depuis le côté de l'onglet touché,
  // et la pastille bleue du menu glisse jusqu'au nouvel onglet.
  const ORDRE = { bienvenue: -1, accueil: 0, pas: 1, vocabulaire: 1.2, devine: 1.3, calendrier: 0.4, trousse: 0.6, fiche: 1.5, seance: 2, reglages: 3 };
  // Le miroir s'ouvre depuis l'accueil ou la séance : il glisse juste après cet onglet
  const ordreDe = (id) => (id === "miroir" ? (ORDRE[$("#miroir").dataset.origine] ?? 0) + 0.5 : ORDRE[id]);
  let actuel = null;
  const ongletDe = (id) => (id === "vocabulaire" ? "pas" : id === "calendrier" || id === "trousse" ? "accueil" : id === "devine" ? ($("#devine").dataset.origine || "pas") : id === "fiche" ? ($("#fiche").dataset.origine || "pas") : id === "miroir" ? ($("#miroir").dataset.origine || "accueil") : id);

  // La goutte de verre sous l'onglet choisi. En changeant d'onglet, elle s'étire vers le nouveau
  // puis se resserre, comme une goutte de liquide (effet « Liquid Glass » d'iOS 26).
  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  let posPastille = null;
  function poserPastille(x, w) {
    const pastille = $("#menu .pastille-menu");
    pastille.style.width = `${w}px`;
    pastille.style.transform = `translateX(${x}px)`;
  }
  function placerPastille(sansAnimation) {
    const bouton = $(`#menu button[data-ecran="${ongletDe(actuel)}"]`);
    const pastille = $("#menu .pastille-menu");
    if (!bouton || $("#menu").hidden) return;
    const x = bouton.offsetLeft, w = bouton.offsetWidth, avant = posPastille;
    posPastille = { x, w };
    if (!sansAnimation && avant && Math.abs(avant.x - x) > 1 && pastille.animate && !reduit.matches) {
      const d = x - avant.x; // vers la droite si positif
      const gauche = d > 0 ? avant.x + d * 0.22 : x;
      const droite = d > 0 ? x + w : avant.x + avant.w + d * 0.22;
      pastille.classList.add("sans-anim");
      poserPastille(x, w);
      pastille.getAnimations?.().forEach((a) => a.cancel());
      pastille.animate([
        { transform: `translateX(${avant.x}px) scale(1, 1)`, width: `${avant.w}px` },
        { transform: `translateX(${gauche}px) scale(1, .84)`, width: `${droite - gauche}px`, offset: 0.42 },
        { transform: `translateX(${x - (d > 0 ? -3 : 3)}px) scale(1, 1.06)`, width: `${w}px`, offset: 0.78 },
        { transform: `translateX(${x}px) scale(1, 1)`, width: `${w}px` },
      ], { duration: 480, easing: "cubic-bezier(.25, .8, .35, 1)" }).onfinish = () => pastille.classList.remove("sans-anim");
      return;
    }
    pastille.classList.toggle("sans-anim", Boolean(sansAnimation));
    poserPastille(x, w);
    if (sansAnimation) requestAnimationFrame(() => pastille.classList.remove("sans-anim"));
  }

  // Comme sur iPhone : on peut poser le doigt sur la barre et faire glisser la goutte jusqu'à un autre onglet.
  function brancherGlisse() {
    const menu = $("#menu"), pastille = $("#menu .pastille-menu");
    const boutons = () => [...menu.querySelectorAll("button[data-ecran]")];
    let geste = null;
    const sous = (clientX) => {
      const r = menu.getBoundingClientRect(), xi = clientX - r.left;
      return boutons().reduce((a, b) => (Math.abs(b.offsetLeft + b.offsetWidth / 2 - xi) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - xi) ? b : a));
    };
    menu.addEventListener("pointerdown", (e) => {
      const b = e.target.closest("button[data-ecran]");
      if (!b || e.button > 0) return;
      geste = { id: e.pointerId, x0: e.clientX, depart: b, bouge: false };
      try { menu.setPointerCapture(e.pointerId); } catch {}
      pastille.classList.add("tenue");
    });
    menu.addEventListener("pointermove", (e) => {
      if (!geste || e.pointerId !== geste.id) return;
      if (!geste.bouge && Math.abs(e.clientX - geste.x0) < 8) return;
      geste.bouge = true;
      const r = menu.getBoundingClientRect(), cible = sous(e.clientX);
      const w = cible.offsetWidth;
      const x = Math.min(menu.clientWidth - w - 8, Math.max(8, e.clientX - r.left - w / 2));
      pastille.classList.add("sans-anim");
      poserPastille(x, w);
      boutons().forEach((b) => b.classList.toggle("survol", b === cible));
    });
    const fin = (e, annule) => {
      if (!geste || e.pointerId !== geste.id) return;
      const choisi = annule ? null : geste.bouge ? sous(e.clientX) : geste.depart;
      geste = null;
      pastille.classList.remove("tenue");
      boutons().forEach((b) => b.classList.remove("survol"));
      if (choisi) {
        posPastille = { x: pastille.offsetLeft + new DOMMatrix(getComputedStyle(pastille).transform).m41, w: pastille.offsetWidth };
        pastille.classList.remove("sans-anim");
        afficher(choisi.dataset.ecran);
      } else placerPastille();
    };
    menu.addEventListener("pointerup", (e) => fin(e, false));
    menu.addEventListener("pointercancel", (e) => fin(e, true));
  }

  function afficher(id) {
    const avant = actuel;
    const sens = avant === null || avant === id ? 0 : Math.sign(ordreDe(id) - ordreDe(avant));
    const menuCache = $("#menu").hidden;
    actuel = id;
    window.scrollTo(0, 0);
    $$(".ecran").forEach((e) => {
      e.hidden = e.id !== id;
      if (e.id === id) {
        e.classList.remove("depuis-droite", "depuis-gauche", "fondu");
        void e.offsetWidth; // relance l'animation même si on revient sur le même écran
        e.classList.add(sens > 0 ? "depuis-droite" : sens < 0 ? "depuis-gauche" : "fondu");
      }
    });
    $("#menu").hidden = id === "bienvenue";
    $$("#menu button").forEach((b) => {
      // Une fiche ouverte depuis la séance garde l'onglet « Séance » allumé.
      if (b.dataset.ecran === ongletDe(id)) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    placerPastille(menuCache || avant === null);
    document.dispatchEvent(new CustomEvent("ecran", { detail: id }));
  }
  window.addEventListener("resize", () => placerPastille(true));
  document.fonts?.ready.then(() => placerPastille(true));

  $$(".choix").forEach((zone) => {
    for (const [cle, titre] of Object.entries(LOGOS)) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.logo = cle;
      b.setAttribute("role", "radio");
      b.innerHTML = `<img src="logo-${cle}.svg" alt=""><span>${titre}</span>`;
      b.addEventListener("click", () => { logo = cle; ecrire(cle); appliquerLogo(); });
      zone.append(b);
    }
  });

  document.addEventListener("aller", (e) => afficher(e.detail));
  $("#commencer").addEventListener("click", () => afficher("accueil"));
  // Le toucher passe par la goutte (brancherGlisse) ; le clic reste pour le clavier.
  $$("#menu button").forEach((b) => b.addEventListener("click", (e) => { if (e.detail === 0) afficher(b.dataset.ecran); }));
  brancherGlisse();
  $$("[data-aller]").forEach((b) => b.addEventListener("click", () => afficher(b.dataset.aller)));
  // Raccourcis en haut des Réglages : défilent jusqu'à la catégorie touchée
  $$("[data-vers]").forEach((b) => b.addEventListener("click", () => {
    $(`#${b.dataset.vers}`)?.scrollIntoView({ behavior: reduit.matches ? "auto" : "smooth", block: "start" });
  }));

  const installee = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  $("#installer").hidden = installee;
  $("#mot-du-jour").textContent = MOTS[new Date().getDay()];

  appliquerLogo();
  afficher(logo ? "accueil" : "bienvenue");

  // Version 23 : un téléphone peut garder une ancienne copie de l'appli (réseau lent, appli jamais vraiment fermée).
  // On regarde quelle version est en ligne ; si elle est plus récente, un bandeau propose de mettre à jour.
  async function verifierMiseAJour() {
    try {
      if (!navigator.onLine) return;
      const r = await fetch(`app.js?verif=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      const m = (await r.text()).match(/numero:\s*(\d+)/);
      const enLigne = m ? Number(m[1]) : 0;
      if (enLigne > VERSION_APPLI.numero) {
        $("#maj-texte").textContent = t("La version {n} est en ligne (tu as la {v}).", { n: enLigne, v: VERSION_APPLI.numero });
        $("#maj-dispo").hidden = false;
      }
    } catch {}
  }
  // Mettre à jour : on oublie l'ancienne copie et on recharge tout depuis internet
  async function mettreAJour() {
    $("#maj-bouton").disabled = true;
    $("#maj-texte").textContent = t("Mise à jour…");
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
      await Promise.all(regs.map((r) => r.unregister()));
      const cles = await caches.keys();
      await Promise.all(cles.filter((c) => c.startsWith("plie-et-plume-")).map((c) => caches.delete(c)));
    } catch {}
    location.reload();
  }
  $("#maj-bouton").addEventListener("click", mettreAJour);
  $("#maj-fermer").addEventListener("click", () => { $("#maj-dispo").hidden = true; });
  setTimeout(verifierMiseAJour, 1500);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verifierMiseAJour(); });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        const etat = $("#hors-ligne");
        etat.textContent = "Prête aussi sans connexion";
        etat.hidden = false;
      })
      .catch(() => {});
  }
})();
