// Plié et Plume : les langues (chargé en premier, avant tous les autres scripts).
// Le français est la langue d'origine : tous les textes de l'appli sont écrits en français dans le code.
// Pour une autre langue, un fichier lang-xx.js donne, pour chaque texte français, sa traduction
// (window.LANG_DICT = { "texte français": "translation" }). Un texte sans traduction reste en français.
// - t("texte {x}", { x: 3 }) : traduit un texte (les {mots} sont remplacés).
// - I18N.deep(objet, ["champ", …]) : traduit sur place les champs indiqués (listes, objets compris).
// - La page est traduite à l'affichage (textes, aria-label, placeholder, title, alt) et à chaque changement.
// - Changer de langue recharge la page : tout est reconstruit dans la nouvelle langue.
window.I18N = (() => {
  // voix : langue demandée à la synthèse vocale ; genre : prénoms connus des voix (l'iPhone ne dit pas le genre)
  const LANGUES = {
    fr: { nom: "Français", voix: "fr-FR", re: /^fr/i },
    en: { nom: "English", voix: "en-GB", re: /^en/i },
    es: { nom: "Español", voix: "es-ES", re: /^es/i },
    it: { nom: "Italiano", voix: "it-IT", re: /^it/i },
    de: { nom: "Deutsch", voix: "de-DE", re: /^de/i },
  };
  let lang = "fr";
  try {
    const v = localStorage.getItem("langue");
    if (Object.hasOwn(LANGUES, v)) lang = v;
  } catch {}

  // Le dictionnaire de la langue choisie : chargé tout de suite, avant les autres scripts
  if (lang !== "fr") document.write(`<script src="lang-${lang}.js"><\/script>`);

  const manquants = new Set(); // textes vus sans traduction (pour les tests)
  const connus = new Set(); // textes fabriqués par t() avec des valeurs (déjà dans la bonne langue)
  let dict = null, valeurs = null;
  const D = () => (dict ||= window.LANG_DICT || {});
  const dejaTraduit = (c) => connus.has(c) || (valeurs ||= new Set(Object.values(D()))).has(c);
  const lettres = /[A-Za-zÀ-ÿ]{2,}/;
  const norme = (s) => s.replace(/\s+/g, " ").trim();

  const brut = (s) => {
    if (lang === "fr") return s;
    const r = D()[s];
    if (r === undefined) { if (typeof s === "string" && lettres.test(s) && !dejaTraduit(s)) manquants.add(s); return s; }
    return r;
  };
  const t = (s, vars) => {
    let r = brut(s);
    if (vars) {
      r = r.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? m : vars[k]));
      if (lang !== "fr") connus.add(norme(r));
    }
    return r;
  };

  // Traduit sur place les champs indiqués d'un objet ou d'une liste (récursif)
  const vus = new WeakSet(); // un objet ou une liste partagé n'est traduit qu'une fois
  function sous(v) {
    if (typeof v === "string") return brut(v);
    if (v && typeof v === "object") { if (vus.has(v)) return v; vus.add(v); }
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = sous(v[i]); return v; }
    if (v && typeof v === "object") { for (const k of Object.keys(v)) v[k] = sous(v[k]); return v; }
    return v;
  }
  function deep(obj, champs) {
    if (lang === "fr" || !obj) return obj;
    if (Array.isArray(obj)) { obj.forEach((o) => deep(o, champs)); return obj; }
    if (typeof obj === "object") {
      for (const k of Object.keys(obj)) {
        if (champs.includes(k)) obj[k] = sous(obj[k]);
        else if (obj[k] && typeof obj[k] === "object") deep(obj[k], champs);
      }
    }
    return obj;
  }

  // ---- La page ----
  const ATTRS = ["aria-label", "placeholder", "title", "alt", "content"];
  const EN_LIGNE = new Set(["STRONG", "EM", "B", "I", "SMALL", "BR", "SPAN", "U", "A", "CODE"]);
  const IGNORES = new Set(["SCRIPT", "STYLE", "SVG", "svg", "CANVAS", "TEXTAREA", "INPUT"]);
  function traduireNoeud(n) {
    if (n.nodeType === 3) {
      const s = n.nodeValue, c = norme(s);
      if (!c || !lettres.test(c)) return;
      if (n.parentElement?.closest('[translate="no"]')) return;
      const r = D()[c];
      if (r === undefined) { if (!dejaTraduit(c)) manquants.add(c); return; }
      if (r !== c) n.nodeValue = s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
      return;
    }
    if (n.nodeType !== 1 || IGNORES.has(n.nodeName) || n.closest?.("svg") || n.closest?.('[translate="no"]')) return;
    for (const a of ATTRS) {
      if (n.hasAttribute(a) && (a !== "content" || n.nodeName === "META")) {
        const v = n.getAttribute(a);
        if (v && lettres.test(v) && !/^[#a-z-]+$/.test(v)) {
          const r = D()[norme(v)];
          if (r === undefined) { if ((a !== "content" || n.getAttribute("name") === "description") && !dejaTraduit(norme(v))) manquants.add(norme(v)); } else if (r !== v) n.setAttribute(a, r);
        }
      }
    }
    // Un paragraphe avec du gras ou de l'italique au milieu : on le traduit en entier (l'ordre des mots change selon la langue)
    if (n.children.length && [...n.children].every((c) => EN_LIGNE.has(c.nodeName)) && [...n.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim())) {
      const cle = norme(n.innerHTML);
      const r = D()[cle];
      if (r !== undefined) { if (r !== cle) n.innerHTML = r; return; }
    }
    n.childNodes.forEach(traduireNoeud);
  }

  let observateur = null;
  function observer() {
    if (observateur || lang === "fr") return;
    observateur = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "childList") m.addedNodes.forEach(traduireNoeud);
        else if (m.type === "characterData") traduireNoeud(m.target);
        else if (m.type === "attributes") traduireNoeud(m.target);
      }
    });
    observateur.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.filter((a) => a !== "content") });
  }
  function dom(racine = document.body) {
    if (lang === "fr") return;
    traduireNoeud(racine);
    const d = document.querySelector('meta[name="description"]');
    if (d) traduireNoeud(d);
    observer();
  }
  if (lang !== "fr") document.documentElement.lang = lang;

  function changer(l) {
    if (!Object.hasOwn(LANGUES, l) || l === lang) return;
    try { localStorage.setItem("langue", l); } catch {}
    location.reload();
  }

  return {
    LANGUES, t, deep, dom, changer, manquants,
    tous: (v) => (lang === "fr" ? v : sous(v)), // traduit tous les textes d'un objet ou d'une liste
    get lang() { return lang; },
    get voix() { return LANGUES[lang].voix; },
    get reVoix() { return LANGUES[lang].re; },
  };
})();
window.t = window.I18N.t;
