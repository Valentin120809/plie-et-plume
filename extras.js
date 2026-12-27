// Plié et Plume (version 34) : le carnet de cours (notes et rappel), le blind test musique et les ballets racontés.
(() => {
  const $ = (s) => document.querySelector(s);
  const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };
  const creer = (balise, contenu, classe) => { const e = document.createElement(balise); if (contenu) e.textContent = contenu; if (classe) e.className = classe; return e; };

  // ================= Mon carnet de cours =================
  const notes = () => { const v = lire("carnet-cours", []); return Array.isArray(v) ? v : []; };
  let aConfirmer = null;
  function dessinerNotes() {
    const zone = $("#cn-liste"), liste = notes();
    zone.textContent = "";
    if (!liste.length) zone.append(creer("p", t("Note ici les corrections de ton professeur après chaque cours."), "aide"));
    for (const n of liste) {
      const carte = creer("article", "", "carte note-cours");
      const date = new Date(`${n.d}T12:00`).toLocaleDateString(I18N.voix, { weekday: "long", day: "numeric", month: "long" });
      const b = creer("button", aConfirmer === n.id ? t("Toucher encore pour effacer") : t("Effacer"), "lien discret");
      b.type = "button";
      b.addEventListener("click", () => {
        if (aConfirmer !== n.id) { aConfirmer = n.id; dessinerNotes(); return; }
        aConfirmer = null;
        ecrire("carnet-cours", notes().filter((x) => x.id !== n.id));
        dessinerNotes();
      });
      carte.append(creer("h3", date), creer("p", n.texte), b);
      zone.append(carte);
    }
  }
  $("#cn-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const texte = $("#cn-texte").value.trim();
    if (!texte) return;
    const a = new Date(), d = `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
    ecrire("carnet-cours", [{ id: `n${a.getTime()}`, d, texte }, ...notes()]);
    $("#cn-texte").value = "";
    dessinerNotes();
  });

  // ---- Rappel de cours : un événement chaque semaine dans le Calendrier de l'iPhone (fichier .ics, sans serveur) ----
  const JOURS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
  const deux = (n) => String(n).padStart(2, "0");
  const horodate = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
  function fichierRappel(jour, heure) {
    const [h, m] = heure.split(":").map(Number), d = new Date();
    d.setHours(h, m, 0, 0);
    d.setDate(d.getDate() + ((jour - ((d.getDay() + 6) % 7) + 7) % 7));
    if (d < new Date()) d.setDate(d.getDate() + 7);
    const fin = new Date(d.getTime() + 3600e3);
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Plie et Plume//FR", "BEGIN:VEVENT",
      `UID:plie-et-plume-${jour}-${h}${m}`, `DTSTAMP:${horodate(new Date())}`, `DTSTART:${horodate(d)}`, `DTEND:${horodate(fin)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${JOURS[jour]}`, `SUMMARY:${t("Cours de danse")} 🩰`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t("Cours de danse")}`, "TRIGGER:-PT1H", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  }
  $("#cn-rappel").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fichier = new File([fichierRappel(Number($("#cn-jour").value), $("#cn-heure").value || "17:00")], "cours-de-danse.ics", { type: "text/calendar" });
    if (navigator.canShare?.({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier] }); return; } catch (err) { if (err.name === "AbortError") return; }
    }
    const a = creer("a");
    a.href = URL.createObjectURL(fichier);
    a.download = fichier.name;
    document.body.append(a);
    a.click();
    a.remove();
  });
  const semaine = () => {
    $("#cn-jour").textContent = "";
    for (let i = 0; i < 7; i++) {
      const o = creer("option", new Date(2024, 0, 1 + i).toLocaleDateString(I18N.voix, { weekday: "long" })); // le 1er janvier 2024 était un lundi
      o.value = i;
      $("#cn-jour").append(o);
    }
    $("#cn-jour").value = 2;
  };
  semaine();

  // ================= Blind test musique =================
  const P = window.PIANO, M = window.METRONOME;
  const mele = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  let manche = null;
  const montrer = (partie) => { for (const id of ["bt-intro", "bt-jeu", "bt-fin"]) $(`#${id}`).hidden = id !== partie; };
  const taire = () => { if (M.cible === "blind") M.arreter(); };
  function ecouter() {
    const m = manche.questions[manche.i].bon;
    M.reveiller();
    Promise.resolve(P.pret || P.charger(M.contexte())).then(() => {
      if (manche && !$("#blind").hidden) M.demarrer({ mesure: m.mesure, tempo: m.tempo[1], cible: "blind", morceau: m.id, compter: false });
    });
  }
  function dessiner() {
    const q = manche.questions[manche.i], zone = $("#bt-options"), fini = q.reponse !== null;
    $("#bt-progres").textContent = t("Question {i} sur {nb}", { i: manche.i + 1, nb: manche.questions.length });
    zone.textContent = "";
    q.options.forEach((m, k) => {
      const b = creer("button", `${m.titre} (${m.auteur})`, "reponse");
      b.type = "button";
      b.disabled = fini;
      if (fini && m === q.bon) b.classList.add("juste");
      else if (fini && k === q.reponse) b.classList.add("faux");
      b.addEventListener("click", () => {
        q.reponse = k;
        if (m === q.bon) manche.score++;
        dessiner();
      });
      zone.append(b);
    });
    $("#bt-suite").hidden = !fini;
    $("#bt-suite").textContent = manche.i === manche.questions.length - 1 ? t("Voir mon score") : t("Question suivante");
  }
  function lancer() {
    const tous = P.MORCEAUX;
    manche = { i: 0, score: 0, questions: mele(tous).slice(0, 8).map((bon) => ({ bon, reponse: null, options: mele([bon, ...mele(tous.filter((x) => x !== bon && x.titre !== bon.titre)).slice(0, 2)]) })) };
    montrer("bt-jeu");
    dessiner();
    ecouter();
  }
  $("#bt-lancer").addEventListener("click", lancer);
  $("#bt-relancer").addEventListener("click", lancer);
  $("#bt-ecouter").addEventListener("click", ecouter);
  $("#bt-suite").addEventListener("click", () => {
    if (manche.i < manche.questions.length - 1) { manche.i++; dessiner(); ecouter(); return; }
    taire();
    const nb = manche.questions.length, record = Math.max(Number(lire("blind-meilleur", 0)), manche.score);
    ecrire("blind-meilleur", record);
    $("#bt-score").textContent = `${manche.score} / ${nb}`;
    $("#bt-record").textContent = t("Ton meilleur score : {n} / {nb}", { n: record, nb });
    manche = null;
    montrer("bt-fin");
  });

  // ================= Les grands ballets racontés =================
  const BALLETS = [
    ["Giselle", "Adolphe Adam", "1841, Paris", "Giselle, une jeune villageoise qui adore danser, tombe amoureuse d'Albrecht. Elle découvre qu'il est noble et déjà fiancé, perd la raison et meurt. Au deuxième acte, les Wilis, des esprits de jeunes filles, veulent faire danser Albrecht jusqu'à l'épuisement. Giselle le protège jusqu'au lever du jour."],
    ["Coppélia", "Léo Delibes", "1870, Paris", "Franz admire une jeune fille assise à la fenêtre du vieux Coppélius. Swanilda, sa fiancée, entre en cachette dans l'atelier et découvre que la jeune fille est une poupée. Elle prend sa place, fait croire à Coppélius qu'elle s'anime, puis tout finit par un mariage."],
    ["La Bayadère", "Léon Minkus", "1877, Saint-Pétersbourg", "En Inde, la danseuse du temple Nikiya et le guerrier Solor s'aiment. Solor est promis à la fille du rajah, et Nikiya meurt à cause d'un serpent caché dans des fleurs. Solor la retrouve en rêve au royaume des Ombres : de nombreuses danseuses en blanc descendent une à une en arabesque."],
    ["La Belle au bois dormant", "Tchaïkovski", "1890, Saint-Pétersbourg", "La fée Carabosse, oubliée au baptême de la princesse Aurore, lui jette un sort. La fée des Lilas l'adoucit : Aurore ne mourra pas, elle dormira. Cent ans plus tard, le prince Désiré la réveille d'un baiser."],
    ["Casse-Noisette", "Tchaïkovski", "1892, Saint-Pétersbourg", "Le soir de Noël, Clara reçoit un casse-noisette. La nuit, il combat le roi des souris puis devient un prince. Il l'emmène au royaume des Délices, où la Fée Dragée les accueille et où chaque friandise a sa danse."],
    ["Le Lac des cygnes", "Tchaïkovski", "1877, Moscou", "Le prince Siegfried rencontre Odette, changée en cygne par le sorcier Rothbart. Seul un amour fidèle peut la délivrer. Au bal, Rothbart présente Odile, le cygne noir, et Siegfried se trompe. La fin change selon les versions."],
    ["Don Quichotte", "Léon Minkus", "1869, Moscou", "Kitri, la fille d'un aubergiste, aime Basile, un barbier sans argent, mais son père veut un mari riche. Le chevalier Don Quichotte, parti chercher sa dame idéale, les aide. Le ballet est plein de danses espagnoles et se termine par la noce."],
    ["Roméo et Juliette", "Prokofiev", "1938, Brno", "À Vérone, Roméo et Juliette s'aiment alors que leurs familles se détestent. Ils se marient en secret. Une suite de malheurs et un message qui n'arrive pas les conduisent à la mort, et les familles se réconcilient."],
  ];
  function dessinerBallets() {
    const zone = $("#ba-liste");
    if (zone.childElementCount) return;
    for (const [nom, auteur, creation, histoire] of BALLETS) {
      const d = creer("details", "", "carte ballet"), s = creer("summary");
      s.append(creer("strong", t(nom)), creer("small", `${auteur} · ${t(creation)}`));
      d.append(s, creer("p", t(histoire)));
      zone.append(d);
    }
  }

  document.addEventListener("ecran", (e) => {
    if (e.detail !== "blind") { taire(); manche = null; montrer("bt-intro"); }
    if (e.detail === "carnet") { aConfirmer = null; dessinerNotes(); }
    if (e.detail === "ballets") dessinerBallets();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) taire(); });
})();
