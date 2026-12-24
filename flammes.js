// Plié et Plume (version 32) : les flammes, l'objectif de la semaine et le calendrier des séances (chargé avant carnet.js).
// - Une séance terminée (ou quittée après la moitié, ou ajoutée à la main dans le calendrier) = une flamme. Le journal : une ligne par séance { d: "2026-12-24", id, nom, min }.
// - Les flammes ne dépendent que de l'objectif de la semaine (du lundi au dimanche), pas des jours d'affilée.
//   Objectif pas atteint à la fin de la semaine : les flammes gèlent. On peut les déglacer une fois par mois,
//   pendant la semaine qui suit ; sinon elles s'éteignent. La semaine de la première séance ne compte pas.
// - Rien n'est stocké en double : tout se recalcule à partir du journal, de « objectifs » [{ des: lundi, n }]
//   (l'objectif, avec sa date de début) et de « degels » [lundis des semaines rattrapées].
window.FLAMMES = (() => {
  const $ = (s) => document.querySelector(s);
  const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };
  const texte = (balise, contenu, classe) => { const e = document.createElement(balise); e.textContent = contenu; if (classe) e.className = classe; return e; };
  const DEFAUT = 2; // séances par semaine, tant qu'on n'a rien choisi

  // ---- Les dates ----
  const cle = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const date = (k) => { const [a, m, j] = k.split("-").map(Number); return new Date(a, m - 1, j); };
  const plus = (k, n) => { const d = date(k); return cle(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
  const lundi = (k) => plus(k, -((date(k).getDay() + 6) % 7));

  const lireJournal = () => { const v = lire("journal", []); return Array.isArray(v) ? v.filter((x) => x && /^\d{4}-\d\d-\d\d$/.test(x.d)) : []; };
  const lireObjectifs = () => { const v = lire("objectifs", []); return Array.isArray(v) ? v.filter((x) => x && x.des && x.n >= 1 && x.n <= 7) : []; };
  const lireDegels = () => { const v = lire("degels", []); return Array.isArray(v) ? v : []; };

  // ---- Le calcul ----
  // etat : "allumee", "gelee" (à déglacer cette semaine) ou "eteinte"
  function calculer(journal, objectifs, degels, aujourdhui) {
    const courante = lundi(aujourdhui);
    const objectifDe = (sem) => { let n = DEFAUT; for (const o of objectifs) if (o.des <= sem) n = o.n; return n; };
    // La chance du mois : celle du mois où les flammes gèlent (le lundi qui suit la semaine manquée)
    const moisUtilises = new Set(degels.map((sem) => plus(sem, 7).slice(0, 7)));
    const parSemaine = {};
    for (const x of journal) { const s = lundi(x.d); parSemaine[s] = (parSemaine[s] || 0) + 1; }
    const semaines = Object.keys(parSemaine).filter((s) => s <= courante).sort();
    let flammes = 0, record = 0, gelee = null, depart = true;
    for (let s = semaines[0]; s && s <= courante; s = plus(s, 7)) {
      const n = parSemaine[s] || 0, finie = s < courante;
      if (gelee && finie) { flammes = 0; gelee = null; } // pas déglacées à temps : on repart de zéro avec cette semaine
      depart = flammes === 0;
      flammes += n;
      if (!gelee) record = Math.max(record, flammes);
      if (!finie || depart || n >= objectifDe(s) || degels.includes(s)) continue;
      if (moisUtilises.has(plus(s, 7).slice(0, 7))) flammes = 0; else gelee = s;
    }
    const faites = parSemaine[courante] || 0;
    if (!flammes) depart = true;
    return { nombre: flammes, etat: gelee ? "gelee" : flammes ? "allumee" : "eteinte", manquee: gelee, faitesManquee: gelee ? parSemaine[gelee] || 0 : 0,
      objectifManquee: gelee ? objectifDe(gelee) : 0, record, depart, faites, objectif: objectifDe(courante), total: journal.length,
      chance: !moisUtilises.has(aujourdhui.slice(0, 7)) };
  }
  const etat = () => calculer(lireJournal(), lireObjectifs(), lireDegels(), cle(new Date()));

  function choisirObjectif(n) {
    const sem = lundi(cle(new Date()));
    ecrire("objectifs", [...lireObjectifs().filter((o) => o.des < sem), { des: sem, n }]);
    dessiner();
  }

  // ---- Les textes ----
  const enFlammes = (n) => (n === 1 ? t("1 flamme") : t("{n} flammes", { n }));
  const enSeances = (n) => (n === 1 ? t("1 séance") : t("{n} séances", { n }));
  function message(e) {
    if (e.etat === "gelee") return t("La semaine dernière : {n} sur {obj}. Tes flammes ont gelé ! Déglace-les avant dimanche soir, sinon elles s'éteindront.", { n: enSeances(e.faitesManquee), obj: e.objectifManquee });
    if (e.etat === "eteinte") return e.total ? t("Tes flammes se sont éteintes. Termine une séance, et ça repart !") : t("Termine une séance pour allumer ta première flamme.");
    if (e.faites >= e.objectif) return t("Objectif de la semaine atteint ✨ Tes flammes ne risquent rien.");
    if (e.depart) return t("C'est ta semaine de départ : elle ne compte pas encore. L'objectif commence lundi.");
    return t("Encore {n} avant dimanche soir pour garder tes flammes.", { n: enSeances(e.objectif - e.faites) });
  }

  // ---- Une séance terminée ----
  // Elle compte si on arrive au bout, ou si on la quitte après la moitié (seance.js montre alors aussi « seance-fin »).
  // « seance-cours » garde l'avancée : si l'iPhone ferme l'appli en pleine séance, elle est notée au lancement suivant.
  let debut = 0;
  const oublier = () => { debut = 0; try { localStorage.removeItem("seance-cours"); } catch {} };
  const noter = (x) => ecrire("journal", [...lireJournal(), x]);
  function garderAvance() {
    if (!debut) return;
    const s = window.SEANCE_API.actuelle, part = window.SEANCE_API.avance();
    const prevu = s.exercices.reduce((n, x) => n + x.duree, 0), passe = (Date.now() - debut) / 1000;
    ecrire("seance-cours", { part, d: cle(new Date()), id: s.id, nom: s.nom, min: Math.max(1, Math.round(Math.min(prevu, passe) / 60)) });
  }
  document.addEventListener("seance-avance", garderAvance);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") garderAvance(); });
  document.addEventListener("seance-zone", (ev) => {
    if (ev.detail === "seance-en-cours") { debut = Date.now(); return; }
    if (ev.detail !== "seance-fin") { oublier(); return; }
    if (!debut) return;
    garderAvance();
    const { part, ...ligne } = lire("seance-cours", {});
    oublier();
    if (ligne.d) noter(ligne);
    const e = etat();
    $("#fin-serie").textContent = `${e.etat === "gelee" ? "🧊" : "🔥"} ${enFlammes(e.nombre)}. ${message(e)}`;
    dessiner();
  });
  const coupee = lire("seance-cours", null);
  if (coupee) {
    const { part, ...ligne } = coupee;
    oublier();
    if (part >= 0.5 && ligne.d) noter(ligne);
  }

  // ---- Le calendrier ----
  let mois = new Date(), choisi = null;
  function dessinerCalendrier() {
    const journal = lireJournal(), langue = I18N.voix;
    $("#cal-mois").textContent = mois.toLocaleDateString(langue, { month: "long", year: "numeric" });
    const a = mois.getFullYear(), m = mois.getMonth();
    const prefixe = cle(new Date(a, m, 1)).slice(0, 7);
    const duMois = journal.filter((x) => x.d.startsWith(prefixe));
    $("#cal-resume").textContent = journal.length ? t("Ce mois-ci : séances {n}, minutes {min}", { n: duMois.length, min: duMois.reduce((s, x) => s + (x.min || 0), 0) })
      : t("Une séance est notée quand tu arrives jusqu'au bout.");
    const grille = $("#cal-grille");
    grille.textContent = "";
    for (let j = 0; j < 7; j++) grille.append(texte("span", new Date(2026, 0, 5 + j).toLocaleDateString(langue, { weekday: "narrow" }), "cal-nom")); // le 5 janvier 2026 est un lundi
    for (let v = (new Date(a, m, 1).getDay() + 6) % 7; v > 0; v--) grille.append(texte("span", ""));
    for (let j = 1, n = new Date(a, m + 1, 0).getDate(); j <= n; j++) {
      const k = cle(new Date(a, m, j));
      const b = texte("button", String(j), "cal-jour");
      b.type = "button";
      b.dataset.jour = k;
      const fait = duMois.some((x) => x.d === k);
      if (fait) b.classList.add("fait");
      if (k === cle(new Date())) b.classList.add("aujourdhui");
      b.setAttribute("aria-pressed", String(k === choisi));
      b.setAttribute("aria-label", `${date(k).toLocaleDateString(langue, { day: "numeric", month: "long" })}${fait ? `, ${t("séance faite")}` : ""}`);
      grille.append(b);
    }
    const detail = $("#cal-detail");
    detail.textContent = "";
    if (!choisi || !choisi.startsWith(prefixe)) return;
    detail.append(texte("strong", date(choisi).toLocaleDateString(langue, { weekday: "long", day: "numeric", month: "long" })));
    const liste = duMois.filter((x) => x.d === choisi);
    if (!liste.length) detail.append(texte("p", t("Pas de séance ce jour-là.")));
    for (const x of liste) {
      const nom = x.id === "main" ? t("Séance ajoutée à la main") : window.SEANCES.SEANCES_PRETES.find((s) => s.id === x.id)?.nom || x.nom;
      const p = texte("p", `🩰 ${nom}${x.min ? ` · ${x.min} min` : ""}`, "ligne-cal"), ote = texte("button", "✕", "ote");
      ote.type = "button";
      ote.setAttribute("aria-label", t("Enlever cette séance"));
      // Deux touchers, pour ne pas l'enlever par erreur
      ote.addEventListener("click", () => {
        if (ote.textContent === "✕") { ote.textContent = t("Enlever ?"); return; }
        const tout = lireJournal(), i = tout.findIndex((y) => JSON.stringify(y) === JSON.stringify(x));
        if (i >= 0) { tout.splice(i, 1); ecrire("journal", tout); }
        dessiner();
      });
      p.append(ote);
      detail.append(p);
    }
    if (choisi > cle(new Date())) return;
    const plusUne = texte("button", t("+ J'ai dansé ce jour-là"), "petit-bouton");
    plusUne.type = "button";
    plusUne.addEventListener("click", () => { noter({ d: choisi, id: "main", nom: "", min: 0 }); dessiner(); });
    detail.append(plusUne);
  }
  $("#cal-grille").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-jour]");
    if (!b) return;
    choisi = b.dataset.jour;
    dessinerCalendrier();
  });
  const changerMois = (n) => { mois = new Date(mois.getFullYear(), mois.getMonth() + n, 1); dessinerCalendrier(); };
  $("#cal-avant").addEventListener("click", () => changerMois(-1));
  $("#cal-apres").addEventListener("click", () => changerMois(1));

  // ---- La bulle de l'accueil et la page « Mes flammes » ----
  const foyer = $("#foyer"), glace = $("#foyer .glace");
  let coups = 0, fond = false; // les coups donnés à la glace ; la glace est en train de fondre
  function dessiner() {
    const e = etat();
    const bulle = $("#bulle-flamme");
    bulle.dataset.etat = e.etat;
    $("#bulle-nombre").textContent = e.nombre;
    bulle.setAttribute("aria-label", `${t("Mes flammes et mon calendrier")} : ${enFlammes(e.nombre)}${e.etat === "gelee" ? `, ${t("gelées")}` : ""}`);
    if (fond) return; // l'animation finit d'abord
    $("#carte-flamme").dataset.etat = e.etat;
    coups = 0;
    foyer.dataset.coups = 0;
    foyer.disabled = e.etat !== "gelee";
    glace.toggleAttribute("hidden", e.etat !== "gelee"); // (un SVG n'a pas de propriété « hidden »)
    $("#fl-nombre").textContent = enFlammes(e.nombre);
    $("#fl-message").textContent = message(e);
    $("#fl-deglacer").hidden = e.etat !== "gelee";
    $("#fl-deglacer").textContent = t("🧊 Déglacer mes flammes");
    // La semaine : une pastille par séance prévue
    const pastilles = $("#fl-pastilles");
    pastilles.textContent = "";
    for (let i = 0; i < Math.max(e.objectif, Math.min(7, e.faites)); i++) pastilles.append(texte("span", i < e.faites ? "🔥" : "", i < e.faites ? "faite" : ""));
    $("#fl-semaine").textContent = t("Cette semaine : {n} sur {obj}", { n: e.faites, obj: e.objectif });
    $("#fl-record").textContent = e.record;
    $("#fl-total").textContent = e.total;
    const suivant = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
    $("#fl-chance").textContent = e.chance ? t("1 ce mois-ci") : t("le {date}", { date: suivant.toLocaleDateString(I18N.voix, { day: "numeric", month: "short" }) });
    $("#fl-objectifs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.n) === e.objectif)));
    dessinerCalendrier();
  }
  $("#fl-objectifs").innerHTML = [1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("");
  $("#fl-objectifs").addEventListener("click", (ev) => { const b = ev.target.closest("[data-n]"); if (b) choisirObjectif(Number(b.dataset.n)); });

  // ---- Déglacer : trois petits coups sur la glace, elle se fissure, goutte, puis éclate et la flamme se rallume ----
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const animer = (el, images, options) => (calme.matches || !el.animate ? null : el.animate(images, options));
  function gouttes(n) {
    if (calme.matches) return;
    for (let i = 0; i < n; i++) {
      const g = texte("i", "", "goutte");
      g.style.left = `${24 + Math.random() * 52}%`;
      foyer.append(g);
      const a = g.animate([{ transform: "translateY(0) scale(.4)", opacity: 0 }, { transform: "translateY(12px) scale(1)", opacity: 1, offset: 0.3 }, { transform: "translateY(74px) scale(.8)", opacity: 0 }],
        { duration: 700 + Math.random() * 400, delay: i * 90, easing: "cubic-bezier(.5, 0, .9, .6)", fill: "both" });
      a.onfinish = () => g.remove();
    }
  }
  function eclater() {
    if (calme.matches) return;
    for (let i = 0; i < 14; i++) {
      const g = texte("i", "", "eclat"), angle = (i / 14) * 2 * Math.PI, loin = 62 + Math.random() * 46;
      foyer.append(g);
      g.animate([{ transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * loin}px), calc(-50% + ${Math.sin(angle) * loin + 26}px)) rotate(${200 + Math.random() * 300}deg) scale(.3)`, opacity: 0 }],
      { duration: 750 + Math.random() * 250, easing: "cubic-bezier(.15, .7, .4, 1)", fill: "both" }).onfinish = () => g.remove();
    }
    for (let i = 0; i < 6; i++) {
      const g = texte("i", "✨", "etincelle"), angle = -Math.PI * (0.1 + 0.16 * i);
      foyer.append(g);
      g.animate([{ transform: "translate(-50%, -50%) scale(0)", opacity: 0 }, { transform: `translate(calc(-50% + ${Math.cos(angle) * 60}px), calc(-50% + ${Math.sin(angle) * 60}px)) scale(1.1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * 80}px), calc(-50% + ${Math.sin(angle) * 80}px)) scale(.4)`, opacity: 0 }], { duration: 1100, delay: 260 + i * 60, fill: "both" }).onfinish = () => g.remove();
    }
  }
  function frapper() {
    const e = etat();
    if (fond || e.etat !== "gelee") return;
    coups += 1;
    foyer.dataset.coups = coups;
    animer(foyer.querySelector(".bloc"), [{ transform: "rotate(0)" }, { transform: "rotate(-5deg) scale(.97)" }, { transform: "rotate(4deg)" }, { transform: "rotate(0)" }], { duration: 260 });
    gouttes(2 + coups * 2);
    navigator.vibrate?.(12);
    if (coups < 3) { $("#fl-deglacer").textContent = coups === 1 ? t("Encore 2 petits coups…") : t("Encore un !"); return; }
    // La glace éclate : la chance du mois est utilisée
    ecrire("degels", [...lireDegels().filter((x) => x !== e.manquee), e.manquee]);
    fond = true;
    glace.toggleAttribute("hidden", true);
    eclater();
    $("#carte-flamme").dataset.etat = "allumee";
    $("#fl-deglacer").hidden = true;
    const flamme = foyer.querySelector(".flamme");
    animer(flamme, [{ transform: "scale(.45)" }, { transform: "scale(1.35) rotate(-4deg)", offset: 0.45 }, { transform: "scale(.92) rotate(3deg)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 900, easing: "ease-out" });
    $("#fl-message").textContent = t("Et voilà, elles brûlent à nouveau ! C'était ta chance du mois.");
    setTimeout(() => { fond = false; const dit = $("#fl-message").textContent; dessiner(); if (etat().etat === "allumee") $("#fl-message").textContent = `${dit} ${message(etat())}`; }, calme.matches ? 0 : 1000);
  }
  foyer.addEventListener("click", frapper);
  $("#fl-deglacer").addEventListener("click", frapper);

  $("#flammes-retour").addEventListener("click", () => document.dispatchEvent(new CustomEvent("aller", { detail: $("#flammes").dataset.origine || "accueil" })));
  for (const id of ["#bulle-flamme", "#fin-flammes"]) $(id).addEventListener("click", () => {
    $("#flammes").dataset.origine = "accueil";
    document.dispatchEvent(new CustomEvent("aller", { detail: "flammes" }));
  });
  document.addEventListener("ecran", (ev) => {
    if (ev.detail === "accueil" || ev.detail === "flammes") { mois = new Date(); choisi = cle(mois); dessiner(); }
  });
  // L'appli reste ouverte pendant la nuit : on recalcule en revenant dessus
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") dessiner(); });
  dessiner();
  return { etat, calculer, get objectif() { return etat().objectif; }, enSeances };
})();
