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
  const VERSION_APPLI = { numero: 12, nom: "séance automatique, barre de progression, onglets fluides", date: "8 décembre 2026" };
  $("#version-appli").innerHTML = `<strong>Version ${VERSION_APPLI.numero}</strong><br>${VERSION_APPLI.nom}<br><small>${VERSION_APPLI.date}</small>`;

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
  const ORDRE = { bienvenue: -1, accueil: 0, pas: 1, fiche: 1.5, seance: 2, reglages: 3 };
  let actuel = null;
  const ongletDe = (id) => (id === "fiche" ? ($("#fiche").dataset.origine || "pas") : id);

  function placerPastille(sansAnimation) {
    const bouton = $(`#menu button[data-ecran="${ongletDe(actuel)}"]`);
    const pastille = $("#menu .pastille-menu");
    if (!bouton || $("#menu").hidden) return;
    pastille.classList.toggle("sans-anim", Boolean(sansAnimation));
    pastille.style.width = `${bouton.offsetWidth}px`;
    pastille.style.transform = `translateX(${bouton.offsetLeft}px)`;
    if (sansAnimation) requestAnimationFrame(() => pastille.classList.remove("sans-anim"));
  }

  function afficher(id) {
    const avant = actuel;
    const sens = avant === null || avant === id ? 0 : Math.sign(ORDRE[id] - ORDRE[avant]);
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
  $$("#menu button").forEach((b) => b.addEventListener("click", () => afficher(b.dataset.ecran)));
  $$("[data-aller]").forEach((b) => b.addEventListener("click", () => afficher(b.dataset.aller)));

  const installee = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  $("#installer").hidden = installee;
  $("#mot-du-jour").textContent = MOTS[new Date().getDay()];

  appliquerLogo();
  afficher(logo ? "accueil" : "bienvenue");

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        const etat = $("#hors-ligne");
        etat.textContent = "Prête aussi sans connexion";
        etat.hidden = false;
      })
      .catch(() => {});
  }
})();
