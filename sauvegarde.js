// Plié et Plume (version 33) : la sauvegarde. Même principe que l'autre appli (Raptor Gym) : un fichier JSON à ranger
// dans Fichiers ou iCloud Drive, un rappel sur l'accueil après la 1re séance puis toutes les 2 semaines, et l'import qui remplace tout.
// - Seules les clés de CLES sortent : d'autres applis du même site partagent ce stockage, il ne faut ni les copier ni les écraser.
//   Nouvelle donnée gardée dans localStorage = ajouter sa clé ici.
// - Avant un import, les données actuelles sont mises de côté (« sauvegarde-avant ») : on peut revenir en arrière.
window.SAUVEGARDE = (() => {
  const $ = (s) => document.querySelector(s);
  const CLES = /^(logo|langue|muscles|niveau|son|journal|objectifs|degels|trousse|trousse-coches|sac|carnet-cours|blind-meilleur|ex-perso|panneau-musique|mes-seances|seance-choisie|qcm-reponses|astuce-glisse|quiz-niveau|quiz-meilleur-\d|pas-favoris|devine-niveau|devine-meilleur-\d|miroir-grille|metro-[\w/-]+|reglage-\w+)$/;
  // Ces données doivent être des listes (sinon le fichier est abîmé)
  const LISTES = ["journal", "objectifs", "degels", "trousse", "trousse-coches", "carnet-cours", "mes-seances", "pas-favoris"];
  const JOUR = 864e5, RAPPEL = 14 * JOUR, PLUS_TARD = 7 * JOUR;
  const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const nombre = (k) => Number(lire(k)) || 0;
  const garder = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const liste = (texte) => { try { const v = JSON.parse(texte); return Array.isArray(v) ? v : []; } catch { return []; } };

  function donnees() {
    const d = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (CLES.test(k)) d[k] = localStorage.getItem(k); } } catch {}
    return d;
  }
  const contenu = (d) => [
    [liste(d.journal).length, "1 séance dansée", "{n} séances dansées"],
    [liste(d["mes-seances"]).length, "1 séance créée", "{n} séances créées"],
    [liste(d["pas-favoris"]).length, "1 pas favori", "{n} pas favoris"],
  ].filter(([n]) => n).map(([n, un, plusieurs]) => (n === 1 ? t(un) : t(plusieurs, { n }))).join(", ") || t("tes choix");
  const enDate = (ts) => new Date(ts).toLocaleDateString(I18N.voix, { day: "numeric", month: "long", year: "numeric" });
  const quand = () => {
    const d = nombre("sauvegarde-date");
    return d ? t("Dernière sauvegarde le {date}", { date: enDate(d) }) : t("Jamais sauvegardé");
  };

  // Le rappel : dès la 1re séance si rien n'est sauvegardé, puis toutes les 2 semaines ; ✕ = on en reparle dans 7 jours
  function rappelDu({ maintenant = Date.now(), derniere = nombre("sauvegarde-date"), repousse = nombre("sauvegarde-plus-tard"), seances = liste(lire("journal")).length } = {}) {
    if (seances < 1) return false;
    if (derniere && maintenant - derniere < RAPPEL) return false;
    return !(repousse && maintenant - repousse < PLUS_TARD);
  }
  function maj() {
    $("#rappel-sauvegarde").hidden = !rappelDu();
    $("#rappel-sauvegarde-quand").textContent = quand();
    $("#sauvegarde-quand").textContent = quand();
    $("#sauvegarde-contenu").textContent = t("Tout est gardé sur ton téléphone seulement : {contenu}, ton calendrier, ta trousse et tes réglages. Si tu supprimes l'appli, tout est perdu, sauf si tu as une sauvegarde.", { contenu: contenu(donnees()) });
    $("#sauvegarde-annuler").hidden = !lire("sauvegarde-avant");
  }

  // ---- La petite fenêtre (question, ou simple message si `non` est vide) ----
  const fenetre = $("#fenetre-sauvegarde");
  let repondre = null;
  function demander(titre, texte, oui, non) {
    $("#fs-titre").textContent = titre;
    $("#fs-texte").textContent = texte;
    $("#fs-oui").textContent = oui;
    $("#fs-non").textContent = non || "";
    $("#fs-non").hidden = !non;
    fenetre.hidden = false;
    $("#fs-oui").focus();
    return new Promise((ok) => { repondre = (v) => { fenetre.hidden = true; repondre = null; ok(v); }; });
  }
  $("#fs-oui").addEventListener("click", () => repondre?.(true));
  $("#fs-non").addEventListener("click", () => repondre?.(false));
  fenetre.addEventListener("click", (e) => { if (e.target === fenetre) repondre?.(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") repondre?.(false); });

  // ---- Sauvegarder ----
  async function exporter() {
    const d = new Date(), jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const nom = `plie-et-plume-${jour}.json`;
    const fichier = new File([JSON.stringify({ appli: "plie-et-plume", v: 1, date: d.toISOString(), donnees: donnees() })], nom, { type: "application/json" });
    const fait = () => { garder("sauvegarde-date", String(Date.now())); maj(); };
    if (navigator.canShare?.({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier] }); fait(); return; } catch (e) { if (e.name === "AbortError") return; } // fermée sans rien choisir
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(fichier);
    a.download = nom;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    fait();
  }

  // ---- Récupérer ----
  // Rend les données du fichier, ou null si ce n'est pas une sauvegarde de l'appli
  function verifier(texte) {
    try {
      const f = JSON.parse(texte);
      if (f?.appli !== "plie-et-plume" || f.v !== 1 || !f.donnees || typeof f.donnees !== "object") return null;
      const d = {};
      for (const [k, v] of Object.entries(f.donnees)) if (CLES.test(k) && typeof v === "string") d[k] = v;
      for (const k of LISTES) if (k in d && !Array.isArray(JSON.parse(d[k]))) return null;
      return Object.keys(d).length ? { date: Date.parse(f.date) || 0, donnees: d } : null;
    } catch { return null; }
  }
  // Remplace tout ; si le téléphone refuse (plus de place), on remet comme avant
  function remplacer(d) {
    const avant = donnees();
    const poser = (x) => { Object.keys(donnees()).forEach((k) => localStorage.removeItem(k)); Object.entries(x).forEach(([k, v]) => localStorage.setItem(k, v)); };
    try { poser(d); return true; } catch { try { poser(avant); } catch {} return false; }
  }
  async function importer(fichier) {
    const s = fichier.size < 5e6 ? verifier(await fichier.text().catch(() => "")) : null;
    if (!s) { await demander(t("Fichier non reconnu"), t("Ce n'est pas une sauvegarde de Plié et Plume, ou le fichier est abîmé. Rien n'a changé."), t("D'accord")); return; }
    const date = s.date ? t("Elle date du {date}.", { date: enDate(s.date) }) : "";
    const ok = await demander(t("Remplacer tes données ?"), `${date} ${t("Elle contient : {contenu}. Ce qui est dans l'appli maintenant sera remplacé.", { contenu: contenu(s.donnees) })}`.trim(), t("Remplacer"), t("Annuler"));
    if (!ok) return;
    const avant = donnees();
    if (!remplacer(s.donnees)) { await demander(t("L'import n'a pas marché"), t("Ton téléphone n'a pas assez de place. Rien n'a changé."), t("D'accord")); return; }
    if (Object.keys(avant).length) garder("sauvegarde-avant", JSON.stringify(avant));
    location.reload(); // l'appli relit tout
  }
  async function annuler() {
    let avant = null;
    try { avant = JSON.parse(lire("sauvegarde-avant")); } catch {}
    if (!avant || !(await demander(t("Revenir en arrière ?"), t("Tu retrouveras : {contenu}. Ce que tu as fait depuis l'import sera perdu.", { contenu: contenu(avant) }), t("Revenir"), t("Annuler")))) return;
    if (remplacer(avant)) { try { localStorage.removeItem("sauvegarde-avant"); } catch {} location.reload(); }
  }

  const entree = $("#sauvegarde-fichier");
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sauvegarde]");
    if (b) { if (b.dataset.sauvegarde === "exporter") exporter(); else entree.click(); }
  });
  entree.addEventListener("change", async () => { const f = entree.files[0]; if (f) await importer(f); entree.value = ""; });
  $("#sauvegarde-annuler").addEventListener("click", annuler);
  $("#rappel-sauvegarde-fermer").addEventListener("click", () => { garder("sauvegarde-plus-tard", String(Date.now())); maj(); });
  document.addEventListener("ecran", maj);
  document.addEventListener("click", (e) => { if (e.target.closest('[data-ouvre="sauvegarde"]')) maj(); });
  // Demande au navigateur de ne pas effacer les données tout seul quand la place manque
  try { navigator.storage?.persist?.().catch(() => {}); } catch {}
  maj();
  return { quand, rappelDu, donnees, verifier };
})();
