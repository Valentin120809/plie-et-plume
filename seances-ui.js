// Plié et Plume : choisir une séance, la créer soi-même ou par le questionnaire (chargé après seance.js)
// - Les séances créées sont gardées sur le téléphone (localStorage, clé « mes-seances »).
// - La dernière séance choisie est retenue (clé « seance-choisie ») et rechargée à l'ouverture.
// - L'écran Séance montre une seule carte à la fois : le programme, la liste, le questionnaire ou l'éditeur.
(() => {
  const S = window.SEANCES, API = window.SEANCE_API;
  if (!S || !API) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const NIVEAUX = { 1: ["debutant", t("Débutant")], 2: ["intermediaire", t("Intermédiaire")], 3: ["avance", t("Avancé")] };
  const enMots = (s) => (s % 60 ? (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`) : `${s / 60} min`);
  const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---- Les séances gardées ----
  const lireMes = () => {
    try { const v = JSON.parse(localStorage.getItem("mes-seances") || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
  };
  const ecrireMes = (liste) => { try { localStorage.setItem("mes-seances", JSON.stringify(liste)); return true; } catch { return false; } };
  const trouver = (id) => lireMes().find((x) => x.id === id) || S.SEANCES_PRETES.find((x) => x.id === id);
  const minutes = (def) => Math.round(S.developper(def).exercices.reduce((s, e) => s + e.duree, 0) / 60);
  let choisie = (() => { try { return localStorage.getItem("seance-choisie") || "premiere"; } catch { return "premiere"; } })();

  function choisir(id) {
    const def = trouver(id);
    if (!def || !API.charger(def)) return false;
    choisie = id;
    try { localStorage.setItem("seance-choisie", id); } catch {}
    majIntro();
    return true;
  }

  // ---- Une seule carte à la fois ----
  const CARTES = { programme: "#seance-intro", choix: "#seance-choix", qcm: "#seance-qcm", editeur: "#seance-editeur" };
  let mode = "programme", zone = "intro";
  function montrerMode(m) {
    mode = m;
    const intro = zone === "intro";
    for (const [cle, sel] of Object.entries(CARTES)) {
      if (cle === "programme") continue; // la carte du programme est gérée par seance.js
      $(sel).hidden = !intro || cle !== m;
    }
    if (intro) {
      $("#seance-intro").hidden = m !== "programme";
      $("#carte-minuteur").hidden = m !== "programme";
      $("#carte-metronome").hidden = m !== "programme";
    }
    $("#seance-actions").hidden = !intro || m !== "programme";
    $("#seance-quiz").hidden = !intro || m !== "programme";
    $("#confirmer-supprimer").hidden = true;
    window.scrollTo(0, 0);
  }
  document.addEventListener("seance-zone", (e) => {
    zone = e.detail;
    montrerMode(zone === "intro" ? "programme" : mode);
  });

  // ---- La liste des séances ----
  function ligne(def, perso) {
    const [classe, nom] = NIVEAUX[def.niveau] || NIVEAUX[1];
    const actuelle = def.id === choisie;
    return `<li><button type="button" class="vignette seance-vignette${actuelle ? " choisie" : ""}" data-seance="${echapper(def.id)}">
      <span class="nom">${echapper(def.nom)}</span>
      ${def.description ? `<span class="famille">${echapper(def.description)}</span>` : ""}
      <span class="etiquettes"><span class="niveau ${classe}">${nom}</span><span class="niveau anime">≈ ${minutes(def)} min</span>${perso ? '<span class="niveau perso">Ma séance</span>' : ""}${actuelle ? '<span class="niveau en-cours">Choisie</span>' : ""}</span>
    </button></li>`;
  }
  function dessinerListes() {
    const mes = lireMes();
    $("#titre-mes-seances").hidden = !mes.length;
    $("#liste-mes-seances").innerHTML = mes.map((d) => ligne(d, true)).join("");
    $("#liste-seances-pretes").innerHTML = Object.entries(S.THEMES).map(([id, nom]) =>
      `<li class="theme-seances"><h3>${nom}</h3></li>${S.SEANCES_PRETES.filter((d) => d.theme === id).map((d) => ligne(d, false)).join("")}`).join("");
  }
  $("#seance-choix").addEventListener("click", (e) => {
    const b = e.target.closest("[data-seance]");
    if (b && choisir(b.dataset.seance)) montrerMode("programme");
  });
  $("#ouvrir-choix").addEventListener("click", () => { dessinerListes(); montrerMode("choix"); });
  $("#choix-fermer").addEventListener("click", () => montrerMode("programme"));
  $("#accueil-choisir").addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("aller", { detail: "seance" }));
    if (zone === "intro") { dessinerListes(); montrerMode("choix"); }
  });

  // ---- Le programme : modifier, supprimer ----
  function majIntro() {
    const perso = lireMes().some((x) => x.id === choisie);
    $("#intro-modifier").textContent = perso ? "✏️ Modifier" : "✏️ Modifier une copie";
    $("#intro-supprimer").hidden = !perso;
  }
  $("#intro-modifier").addEventListener("click", () => {
    const def = trouver(choisie);
    if (!def) return;
    const perso = lireMes().some((x) => x.id === choisie);
    ouvrirEditeur(perso ? def : { nom: `${def.nom} (ma version)`, exercices: def.exercices }, perso ? def.id : null);
  });
  $("#intro-supprimer").addEventListener("click", () => {
    $("#confirmer-supprimer").hidden = false;
    $("#confirmer-supprimer").scrollIntoView({ block: "center", behavior: "smooth" });
  });
  $("#supprimer-non").addEventListener("click", () => { $("#confirmer-supprimer").hidden = true; });
  $("#supprimer-oui").addEventListener("click", () => {
    ecrireMes(lireMes().filter((x) => x.id !== choisie));
    choisir("premiere");
    $("#confirmer-supprimer").hidden = true;
  });

  // ---- Le questionnaire ----
  const reponses = { niveau: "1", minutes: "20", barre: "oui", sauts: "non", envies: new Set(["barre"]) };
  try {
    const g = JSON.parse(localStorage.getItem("qcm-reponses") || "null");
    if (g) { Object.assign(reponses, g, { envies: new Set(g.envies || ["barre"]) }); }
  } catch {}
  function majQcm() {
    $$("#seance-qcm .segments[data-q]").forEach((grp) => grp.querySelectorAll("button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.v === reponses[grp.dataset.q]))));
    $$("#seance-qcm .cases button").forEach((b) => b.setAttribute("aria-pressed", String(reponses.envies.has(b.dataset.v))));
    const aide = [];
    if (reponses.envies.has("sauts") && reponses.sauts === "non") aide.push(t("Tu as répondu que tu ne peux pas sauter : il n'y aura pas de sauts."));
    if (reponses.envies.has("force")) aide.push(t("Force : squats, fentes, pliés profonds, pont… en séries, après l'échauffement et les pliés."));
    if (reponses.barre === "non") aide.push(t("Sans barre : les exercices de barre sont remplacés par des exercices au milieu."));
    $("#qcm-aide").textContent = aide.join(" ");
  }
  $("#seance-qcm").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b) return;
    const q = b.closest("[data-q]").dataset.q;
    if (q === "envies") {
      if (reponses.envies.has(b.dataset.v)) reponses.envies.delete(b.dataset.v); else reponses.envies.add(b.dataset.v);
    } else reponses[q] = b.dataset.v;
    majQcm();
  });
  const ouvrirQcm = () => { majQcm(); montrerMode("qcm"); };
  $("#ouvrir-qcm").addEventListener("click", ouvrirQcm);
  $("#choix-qcm").addEventListener("click", ouvrirQcm);
  $("#qcm-fermer").addEventListener("click", () => montrerMode("programme"));
  $("#qcm-creer").addEventListener("click", () => {
    const envies = [...reponses.envies];
    if (!envies.length) { $("#qcm-aide").textContent = "Choisis au moins une chose à travailler."; return; }
    try { localStorage.setItem("qcm-reponses", JSON.stringify({ ...reponses, envies })); } catch {}
    const def = S.creerSeanceQCM({
      niveau: Number(reponses.niveau), minutes: Number(reponses.minutes),
      barre: reponses.barre === "oui", sauts: reponses.sauts === "oui", envies,
    });
    def.id = `perso-${Date.now()}`;
    const mes = lireMes();
    mes.unshift(def);
    if (!ecrireMes(mes)) { $("#qcm-aide").textContent = "Impossible d'enregistrer sur ce téléphone (navigation privée ?)."; return; }
    choisir(def.id);
    montrerMode("programme");
  });

  // ---- L'éditeur ----
  let brouillon = null; // { id, nom, lignes: [{ ex, cote, duree }] }
  const FAM = Object.keys(S.FAMILLES);
  $("#editeur-ajout").innerHTML = `<option value="">Choisir…</option>` + FAM.map((f) => {
    const items = Object.values(S.CATALOGUE).filter((c) => c.famille === f);
    if (!items.length) return "";
    return `<optgroup label="${S.FAMILLES[f]}">${items.map((c) =>
      `<option value="${c.id}">${c.nom}${c.cotes ? ` (${t("2 côtés")})` : ""} · ${NIVEAUX[c.niveau][1]}${c.saut ? ` · ${t("saut")}` : ""}</option>`).join("")}</optgroup>`;
  }).join("");
  function ouvrirEditeur(def, id) {
    brouillon = { id, nom: def.nom || "", lignes: def.exercices ? S.aplatir(def) : [] };
    $("#editeur-titre").textContent = id ? "Modifier ma séance" : def.exercices?.length ? "Ma version de la séance" : "Créer ma séance";
    $("#editeur-nom").value = brouillon.nom;
    $("#editeur-aide").textContent = "";
    dessinerEditeur();
    montrerMode("editeur");
  }
  function dessinerEditeur() {
    const L = brouillon.lignes;
    $("#editeur-vide").hidden = L.length > 0;
    const total = L.reduce((s, l) => s + l.duree, 0);
    $("#editeur-total").textContent = L.length ? `${L.length} exercice${L.length > 1 ? "s" : ""} · ≈ ${Math.max(1, Math.round(total / 60))} min` : "";
    $("#editeur-liste").innerHTML = L.map((l, i) => {
      const c = S.CATALOGUE[l.ex];
      const cote = l.cote ? (c.cotesNoms ? c.cotesNoms[l.cote === "gauche" ? 1 : 0] : t(`jambe ${l.cote}`)) : "";
      return `<li data-i="${i}">
        <div class="ligne-nom"><strong>${c.nom}</strong>${cote ? `<small>${cote}</small>` : ""}</div>
        <div class="ligne-outils">
          <button type="button" class="mini" data-action="moins" aria-label="15 secondes de moins">−</button>
          <span class="duree">${enMots(l.duree)}</span>
          <button type="button" class="mini" data-action="plus" aria-label="15 secondes de plus">+</button>
          <button type="button" class="mini" data-action="haut" aria-label="Monter" ${i === 0 ? "disabled" : ""}>▲</button>
          <button type="button" class="mini" data-action="bas" aria-label="Descendre" ${i === L.length - 1 ? "disabled" : ""}>▼</button>
          <button type="button" class="mini rouge" data-action="enlever" aria-label="Enlever">✕</button>
        </div>
      </li>`;
    }).join("");
  }
  $("#editeur-liste").addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    const i = Number(b.closest("[data-i]").dataset.i), L = brouillon.lignes;
    const a = b.dataset.action;
    if (a === "moins") L[i].duree = Math.max(15, L[i].duree - 15);
    if (a === "plus") L[i].duree = Math.min(600, L[i].duree + 15);
    if (a === "haut" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
    if (a === "bas" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
    if (a === "enlever") L.splice(i, 1);
    dessinerEditeur();
  });
  $("#editeur-ajout").addEventListener("change", (e) => {
    const c = S.CATALOGUE[e.target.value];
    e.target.value = "";
    if (!c) return;
    if (c.cotes) brouillon.lignes.push({ ex: c.id, cote: "droite", duree: c.duree }, { ex: c.id, cote: "gauche", duree: c.duree });
    else brouillon.lignes.push({ ex: c.id, duree: c.duree });
    $("#editeur-aide").textContent = t("Ajouté : {nom}{cotes}.", { nom: c.nom, cotes: c.cotes ? ` (${t("jambe droite et jambe gauche")})` : "" });
    dessinerEditeur();
  });
  $("#editeur-nom").addEventListener("input", (e) => { brouillon.nom = e.target.value; });
  $("#choix-creer").addEventListener("click", () => ouvrirEditeur({ nom: "" }, null));
  $("#editeur-annuler").addEventListener("click", () => montrerMode("programme"));
  $("#editeur-garder").addEventListener("click", () => {
    if (!brouillon.lignes.length) { $("#editeur-aide").textContent = "Ajoute au moins un exercice."; return; }
    const id = brouillon.id || `perso-${Date.now()}`;
    const niveau = Math.max(...brouillon.lignes.map((l) => S.CATALOGUE[l.ex].niveau));
    const def = {
      id, nom: (brouillon.nom || "").trim() || t("Ma séance"), niveau, perso: true, description: t("Créée par toi."),
      exercices: brouillon.lignes.map((l) => ({ ex: l.ex, duree: l.duree, ...(l.cote ? { cote: l.cote } : {}) })),
    };
    const mes = lireMes().filter((x) => x.id !== id);
    mes.unshift(def);
    if (!ecrireMes(mes)) { $("#editeur-aide").textContent = "Impossible d'enregistrer sur ce téléphone (navigation privée ?)."; return; }
    choisir(id);
    montrerMode("programme");
  });

  // ---- Au démarrage : la dernière séance choisie ----
  if (!choisir(choisie)) choisir("premiere");
  montrerMode("programme");
})();
