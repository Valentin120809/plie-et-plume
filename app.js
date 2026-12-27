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
  const VERSION_APPLI = { numero: 34, nom: "Carnet de cours, blind test et ballets", date: "27 décembre 2026" };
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
  const ORDRE = { bienvenue: -1, accueil: 0, pas: 1, flammes: 0.5, trousse: 0.6, fiche: 1.5, seance: 2, vocabulaire: 2.2, devine: 2.3, reglages: 3 };
  // Le miroir s'ouvre depuis l'accueil ou la séance : il glisse juste après cet onglet
  const ordreDe = (id) => (id === "miroir" ? (ORDRE[$("#miroir").dataset.origine] ?? 0) + 0.5 : ORDRE[id]);
  let actuel = null;
  const ongletDe = (id) => (id === "vocabulaire" ? "seance" : id === "trousse" ? "accueil" : id === "carnet" ? ($("#flammes").dataset.origine || "accueil") : id === "blind" || id === "ballets" ? "seance" : id === "flammes" ? ($("#flammes").dataset.origine || "accueil") : id === "devine" ? ($("#devine").dataset.origine || "seance")
    : id === "fiche" ? ongletDe($("#fiche").dataset.origine || "pas") : id === "miroir" ? ($("#miroir").dataset.origine || "accueil") : id);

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
  // ---- Réglages : un menu de rubriques rangées en blocs, et une page par rubrique (version 28) ----
  const allume = (cle) => $(`#reglages [data-reglage="${cle}"]`).getAttribute("aria-pressed") === "true";
  const BLOCS = [
    ["Mon appli", [
      ["langue", "Langue", '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.3-3.8-8.5S9.4 5.9 12 3.5z"/>', () => I18N.LANGUES[I18N.lang].nom],
      ["logo", "Logo", '<path d="M5 19 15.5 8.5M7 17c-1-5 3.5-12 12-13 .5 7.5-5 13-12 13z"/>', () => t(LOGOS[logo || "plume"])],
      ["sauvegarde", "Sauvegarde", '<path d="M12 4v10M8 10.5l4 4 4-4M5 16v2.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V16"/>', () => SAUVEGARDE.quand()],
    ]],
    ["Mes séances", [
      ["objectif", "Objectif et calendrier", '<rect x="4" y="5.5" width="16" height="14.5" rx="3.5"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', () => t("{n} par semaine", { n: FLAMMES.enSeances(FLAMMES.objectif) })],
      ["deroulement", "Déroulement de la séance", '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M12 3.5v3"/>', () => (allume("auto")
        ? t("Automatique · {n} s pour te placer", { n: $('#prepa-choix [aria-pressed="true"]')?.dataset.prepa || 10 }) : t("À ton rythme"))],
      ["musique-voix", "Musique et voix", '<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>', () =>
        `${!allume("rythme") ? t("Sans musique") : allume("piano") ? t("Piano") : t("Métronome")} · ${allume("annonces") ? t("annonces activées") : t("annonces coupées")}`],
      ["sons", "Sons et notifications", '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>', () =>
        `${allume("son") ? t("Bips activés") : t("Bips coupés")} · ${allume("notif") ? t("notification activée") : t("notification coupée")}`],
      ["ecran", "Écran", '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>', () => (allume("ecran") ? t("Reste allumé pendant la séance") : t("S'éteint comme d'habitude"))],
    ]],
    ["À propos", [
      ["credits", "Les morceaux de piano", '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9.2 19v-6M14.8 19v-6M8 5v8h2.4V5M13.6 5v8H16V5"/>', () => t("{n} morceaux", { n: $$("#liste-morceaux li").length })],
      ["version", "Version", '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>', () => t("Version {n}", { n: VERSION_APPLI.numero })],
    ]],
  ];
  function ouvrirRubrique(id) {
    const [, titre] = BLOCS.flatMap(([, l]) => l).find(([k]) => k === id) || [];
    const menu = $("#reglages-menu"), page = $("#reglages");
    $("#reglages-titre").textContent = t(titre || "Réglages");
    $("#reglages-retour").hidden = !titre;
    page.classList.toggle("sous-page", Boolean(titre));
    menu.hidden = Boolean(titre);
    $$("#reglages [data-rubrique]").forEach((s) => { s.hidden = s.dataset.rubrique !== id; });
    if (!titre) {
      menu.innerHTML = BLOCS.map(([nom, lignes]) => `<section class="bloc-reglages"><h2>${t(nom)}</h2><div class="carte">${lignes.map(([k, l, icone, valeur]) =>
        `<button type="button" class="ligne-reglage" data-ouvre="${k}"><span class="icone-reglage"><svg viewBox="0 0 24 24" aria-hidden="true">${icone}</svg></span><span class="texte-reglage"><strong>${t(l)}</strong><small>${valeur()}</small></span><i aria-hidden="true">›</i></button>`).join("")}</div></section>`).join("");
    }
    window.scrollTo(0, 0);
  }
  const glisserReglages = (id) => {
    const page = $("#reglages");
    ouvrirRubrique(id);
    page.classList.remove("depuis-droite", "depuis-gauche", "fondu");
    void page.offsetWidth;
    page.classList.add(id ? "depuis-droite" : "depuis-gauche");
  };
  $("#reglages-menu").addEventListener("click", (e) => { const b = e.target.closest("[data-ouvre]"); if (!b) return;
    if (b.dataset.ouvre === "objectif") { $("#flammes").dataset.origine = "reglages"; afficher("flammes"); } else glisserReglages(b.dataset.ouvre); });
  $("#reglages-retour").addEventListener("click", () => glisserReglages(null));
  // En arrivant sur Réglages (ou en retouchant l'onglet) : toujours le menu
  document.addEventListener("ecran", (e) => { if (e.detail === "reglages") ouvrirRubrique(null); });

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
