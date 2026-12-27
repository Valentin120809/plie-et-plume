// Plié et Plume : le métronome et le compte à voix haute (de 1 à 8)
// Chargé avant seance.js, qui l'utilise pour « Compter les temps » pendant les exercices.
// - Les tic-tac sont fabriqués par le téléphone (Web Audio) et programmés un peu à l'avance : ils restent réguliers.
// - La voix du téléphone (synthèse vocale, sans réseau) démarre avec un petit retard :
//   on le mesure à chaque chiffre pour lancer le suivant un peu plus tôt.
// - En 2/4 et 4/4 : un chiffre par temps (1 à 8). En 3/4 (valse) : un chiffre par mesure, comme en cours,
//   les deux autres temps font un tic léger.
// - Les voix de l'appli (version 33, dossier voix/) : tout ce qui se dit pendant une séance (chiffres, mouvements, annonces),
//   enregistré et joué par Web Audio. Elles tombent pile sur le temps, marchent hors ligne, et ne dépendent pas du téléphone.
//   La voix du téléphone ne sert que si on choisit « Mon iPhone », ou si un texte n'est pas dans le fichier.
// - Il s'arrête quand on quitte l'appli ou qu'on verrouille l'écran (le téléphone coupe alors le son de la page).
// - Avec un morceau (option `morceau`), il fait jouer le piano (piano.js) à la place des tic-tac, temps par temps :
//   la musique suit le tempo, et la voix peut compter par-dessus. `compter: false` = le piano seul, sans voix.
window.METRONOME = (() => {
  const TEMPS = { "2/4": 2, "3/4": 3, "4/4": 4 };
  const CHIFFRES = I18N.tous(["un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit"]); // dits dans la langue choisie
  const MIN = 40, MAX = 180;
  const borne = (t) => Math.min(MAX, Math.max(MIN, Math.round(Number(t) || 80)));
  const lire = (cle, defaut) => { try { return localStorage.getItem(`metro-${cle}`) ?? defaut; } catch { return defaut; } };
  const garder = (cle, v) => { try { localStorage.setItem(`metro-${cle}`, String(v)); } catch {} };

  // ---- Le son ----
  let ctx = null;
  function contexte() {
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== "running") ctx.resume();
    } catch { ctx = null; }
    if (ctx) window.PIANO?.charger(ctx); // le piano se prépare dès le premier geste
    return ctx;
  }
  const prevus = new Set(); // tic-tac déjà programmés (pour pouvoir les couper)
  function tic(t, fort, doux) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(fort ? 1760 : 1175, t);
    const vol = (fort ? 0.34 : 0.22) * (doux ? 0.4 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
    prevus.add(osc);
    osc.onended = () => prevus.delete(osc);
  }

  // ---- La voix ----
  let mode = lire("son", "tic") === "voix" ? "voix" : "tic";
  const parole = "speechSynthesis" in window ? window.speechSynthesis : null;
  let voix = null, voixDebloquee = false, latence = 0.15; // retard de la voix, en secondes
  // L'iPhone ne dit pas si une voix est féminine ou masculine : on se fie aux prénoms connus des voix françaises.
  const FEMININES = /amélie|amelie|audrey|aurélie|aurelie|marie|julie|chantal|céline|celine|virginie|denise|eloise|élodie|sandy|shelley|flo|lucie|samantha|karen|moira|tessa|serena|kate|martha|fiona|allison|ava|susan|zoe|nicky|mónica|monica|paulina|marisol|angélica|angelica|soledad|francisca|isabela|luciana|alice|federica|paola|elsa|emma|anna|petra|helena|marlene|katja|sara|laura|carmit/i;
  const MASCULINES = /thomas|daniel|nicolas|jacques|paul|henri|rocko|reed|eddy|grandpa|remy|rémy|antoine|arthur|oliver|rishi|aaron|gordon|evan|tom|alex|fred|jorge|diego|juan|carlos|luca|cosimo|markus|yannick|martin|viktor|jacob/i;
  const genre = (v) => (FEMININES.test(v.name) ? t("voix de femme") : MASCULINES.test(v.name) ? t("voix d'homme") : "");
  const LANGUE_FR = { fr: "le français", en: "l'anglais", es: "l'espagnol", it: "l'italien", de: "l'allemand" }; // pour les messages sur la voix
  // Version 23 : les voix de meilleure qualité d'abord.
  // Sur iPhone, une même voix existe souvent en plusieurs qualités : « compacte » (de base, un peu robotique),
  // « améliorée » (Enhanced) et « premium » (la plus naturelle), à télécharger dans les réglages de l'iPhone.
  // On la reconnaît à son identifiant (voiceURI) ou à son nom ; les voix « gadget » (Bubbles, Zarvox…) sont écartées.
  const qualite = (v) => {
    const s = `${v.voiceURI || ""} ${v.name}`;
    if (/premium/i.test(s)) return 4;
    if (/siri/i.test(s)) return 3;
    if (/enhanced|am[ée]lior[ée]e|mejorada|migliorat|erweitert|optimiert|natural|neural/i.test(s)) return 3;
    if (/eloquence/i.test(s)) return 0;
    return 1;
  };
  const GADGETS = /speech\.synthesis\.voice|novelty|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|ralph|fred\b|junior|kathy/i;
  const ETIQUETTE = { 4: "Premium", 3: "améliorée", 1: "", 0: "" };
  // Le prénom seul, sans « (Enhanced) », « (Premium) »… : la qualité est affichée à part
  const prenom = (v) => v.name.replace(/\s*[([].*$/, "").trim() || v.name;
  const idVoix = (v) => v.voiceURI || v.name;
  let liste = [];
  function choisirVoix() {
    try {
      const fr = parole.getVoices().filter((v) => I18N.reVoix.test(v.lang) && !GADGETS.test(`${v.voiceURI || ""} ${v.name}`));
      const pays = new RegExp(I18N.voix.replace("-", "[-_]"), "i"); // la variante principale de la langue passe en premier
      const note = (v) => qualite(v) * 10 + (pays.test(v.lang) ? 4 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0);
      // Une seule entrée par voix et par qualité (l'iPhone en renvoie parfois deux identiques)
      const vues = new Set();
      liste = fr.sort((a, b) => note(b) - note(a)).filter((v) => {
        const cle = `${prenom(v)}|${v.lang}|${qualite(v)}`;
        if (vues.has(cle)) return false;
        vues.add(cle); return true;
      });
      const gardee = lire("voix", "");
      voix = liste.find((v) => idVoix(v) === gardee || v.name === gardee) || liste[0] || null;
    } catch { voix = null; liste = []; }
    majListes();
  }
  const nomVoix = (v) => {
    const g = genre(v), q = ETIQUETTE[qualite(v)];
    const region = /fr[-_]CA/i.test(v.lang) ? t("québécois") : /fr[-_]BE/i.test(v.lang) ? t("belge") : "";
    return [prenom(v), q && (q === "Premium" ? "✨ Premium" : `✨ ${t("voix améliorée")}`), g, region].filter(Boolean).join(" · ");
  };
  // Les menus « Voix » (carte Métronome, pendant les exercices, et Réglages › Musique et voix)
  function majListes() {
    document.querySelectorAll(".choix-voix").forEach((zone) => {
      // Seulement avec « Mon iPhone ». Dans les Réglages, même sans compte : la voix sert aussi aux annonces et aux enchaînements
      zone.hidden = !liste.length || !surTel() || (!zone.classList.contains("toujours") && mode !== "voix");
      const sel = zone.querySelector("select");
      if (!sel) return;
      sel.innerHTML = liste.map((v) => `<option value="${idVoix(v).replace(/"/g, "&quot;")}">${nomVoix(v)}</option>`).join("");
      if (voix) sel.value = idVoix(voix);
    });
    // Le choix de la voix qui compte : « Sans voix », les voix de l'appli, la voix du téléphone
    document.querySelectorAll(".voix-puces button").forEach((b) => {
      const v = b.dataset.voix;
      // `.qui-parle` (Réglages) : la voix de toute la séance, même quand elle ne compte pas
      const parle = b.closest(".qui-parle") || mode === "voix";
      b.setAttribute("aria-pressed", String(v === "sans" ? mode !== "voix" : Boolean(parle) && v === compteur));
      if (v === "tel") b.hidden = !voixPossible();
    });
    const info = document.getElementById("voix-info"), aide = document.getElementById("voix-aide-tel");
    if (aide) aide.hidden = !surTel();
    if (info) {
      info.hidden = !surTel();
      const bonnes = liste.filter((v) => qualite(v) >= 3).length;
      info.textContent = !parole
        ? t("Ce navigateur ne sait pas parler : pas de voix.")
        : !liste.length
          ? t("Ton téléphone n'a pas de voix pour {langue} : pas de compte à voix haute. Pour en ajouter une : Réglages de l'iPhone › Accessibilité › Contenu énoncé › Voix.", { langue: t(LANGUE_FR[I18N.lang]) })
          : bonnes
            ? t("{n} voix de bonne qualité sur ton téléphone (✨). Elles sont en tête de liste.", { n: bonnes })
            : t("Ton téléphone n'a que des voix de base pour l'instant : elles sonnent un peu robotiques. Télécharge une voix « améliorée » ou « Premium » (voir ci-dessous) pour une voix bien plus douce.");
    }
  }
  // ---- Les voix de l'appli (version 33) ----
  // Un fichier par voix (voix/<langue>-<id>.bin) : 4 octets (taille de l'index), l'index JSON, puis des petits MP3 à la suite.
  // Index : { mots: { "texte dit": [début, longueur, attaque, durée] } } ; la clé est le texte exact, dans la langue de l'appli.
  // `attaque` = le moment, dans l'enregistrement, qui doit tomber sur le temps. Chaque mot n'est décodé que quand on en a besoin.
  // Fabriqués par outils-voix/ : après un changement de texte (exercice, enchaînement, traduction), il faut les refaire,
  // sinon la voix du téléphone dit le nouveau texte à la place.
  const VOIX_APPLI = {
    fr: [["lea", "Léa", "f"], ["jeanne", "Jeanne", "f"], ["rose", "Rose", "f"], ["pierre", "Pierre", "h"], ["hugo", "Hugo", "h"]],
    en: [["emma", "Emma", "f"], ["cori", "Cori", "f"], ["george", "George", "h"]],
    es: [["dora", "Dora", "f"], ["elena", "Elena", "f"], ["alex", "Alex", "h"]],
    it: [["sara", "Sara", "f"], ["nicola", "Nicola", "h"]],
    de: [["ramona", "Ramona", "f"], ["thorsten", "Thorsten", "h"]],
  }[I18N.lang] || [];
  const AVANCE = 0.25;     // on programme chaque mot au moins ce temps-là avant son attaque
  const REPERE = "*repere", REPERE_A = 0.1; // un clic à 0,1 s : mesure le silence que le décodeur du téléphone ajoute
  const EXEMPLE = "Plie, et relève. Tends devant, et ferme. Cinq, six, sept, huit.";
  const paquets = new Map();     // id → promesse { octets, mots }
  const enregistrees = new Map(); // id → { promesse, paquet, sons: Map(texte → son ou promesse), decalage }
  let dernierMot = null, pianoDoux = false, echecVoix = false; // echecVoix : le fichier n'a pas pu être chargé (la voix du téléphone prend le relais)
  let motJusqua = 0;             // heure (horloge audio) où le mot en cours finit : les chiffres se taisent jusque-là
  const motsPrevus = new Set();  // les mots déjà lancés ou programmés
  const taire = () => { motsPrevus.forEach((o) => { try { o.stop(0); } catch {} }); motsPrevus.clear(); };
  let numeroDire = 0;            // annule une annonce encore en préparation
  // Qui parle : une voix de l'appli (son nom) ou "tel" (la voix du téléphone)
  let compteur = (() => {
    const v = lire("compteur", null);
    if (v === "tel" || VOIX_APPLI.some(([id]) => id === v)) return v;
    return VOIX_APPLI[0]?.[0] || "tel";
  })();
  const surTel = () => compteur === "tel";
  const cartePrete = (id) => typeof enregistrees.get(id)?.decalage === "number";
  // Le fichier de la voix (gardé ensuite par sw.js pour le hors ligne)
  function telecharger(id) {
    if (!paquets.has(id)) {
      paquets.set(id, fetch(`voix/${I18N.lang}-${id}.bin`).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then((d) => {
        const n = new DataView(d).getUint32(0, true);
        return { octets: d, debut: 4 + n, mots: JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))).mots };
      }));
      paquets.get(id).catch(() => paquets.delete(id)); // on réessaiera
    }
    return paquets.get(id);
  }
  const decoder = (d) => new Promise((ok, ko) => { const p = ctx.decodeAudioData(d, ok, ko); if (p?.then) p.then(ok, ko); });
  // Prépare un mot (ou rend celui qui est déjà prêt)
  function preparerMot(v, texte) {
    const x = v.paquet?.mots[texte];
    if (!x) return Promise.resolve(null);
    if (!v.sons.has(texte)) {
      const p = decoder(v.paquet.octets.slice(v.paquet.debut + x[0], v.paquet.debut + x[0] + x[1]))
        .then((son) => { v.sons.set(texte, son); return son; })
        .catch(() => { v.sons.delete(texte); return null; });
      v.sons.set(texte, p);
    }
    return Promise.resolve(v.sons.get(texte));
  }
  function chargerVoix(id) {
    if (!ctx || id === "tel") return Promise.resolve(false);
    if (enregistrees.has(id)) return enregistrees.get(id).promesse;
    const v = { sons: new Map() };
    v.promesse = telecharger(id).then(async (paquet) => {
      v.paquet = paquet;
      const son = await preparerMot(v, REPERE);
      const x = son.getChannelData(0);
      let max = 0, i = 0;
      for (let j = 0; j < x.length; j++) max = Math.max(max, Math.abs(x[j]));
      while (i < x.length && Math.abs(x[i]) < max * 0.5) i++;
      await Promise.all(CHIFFRES.map((c) => preparerMot(v, c)));
      v.decalage = i / son.sampleRate - REPERE_A;
      echecVoix = false;
      return true;
    }).catch(() => { enregistrees.delete(id); echecVoix = true; return false; }); // on réessaiera
    enregistrees.set(id, v);
    return v.promesse;
  }
  // Les mots d'un exercice, préparés un peu avant qu'on en ait besoin
  function preparerMots(textes) {
    if (surTel()) return;
    chargerVoix(compteur).then((ok) => { const v = enregistrees.get(compteur); if (ok && v) new Set(textes.filter(Boolean)).forEach((m) => preparerMot(v, m)); });
  }
  const motPret = (texte) => { const v = enregistrees.get(compteur); return !surTel() && typeof v?.decalage === "number" && typeof v.sons.get(texte)?.duration === "number"; };
  // Dit un mot déjà prêt : son attaque tombe pile à l'heure `quand` ; le précédent se tait s'il dure encore. Rend l'heure de fin.
  function jouerMot(texte, quand) {
    const v = enregistrees.get(compteur), [, , attaque, longueur] = v.paquet.mots[texte];
    let depart = quand - attaque, dans = v.decalage, duree = longueur;
    const retard = ctx.currentTime + 0.005 - depart;
    if (retard > 0) { depart += retard; dans += retard; duree -= retard; }
    if (duree < 0.05) return quand;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = v.sons.get(texte);
    src.connect(g).connect(ctx.destination);
    src.start(depart, Math.max(0, dans), duree);
    if (dernierMot) try { dernierMot.gain.setTargetAtTime(0, Math.max(ctx.currentTime, depart - 0.03), 0.02); } catch {}
    dernierMot = g;
    prevus.add(src); motsPrevus.add(src);
    src.onended = () => { prevus.delete(src); motsPrevus.delete(src); if (dernierMot === g) dernierMot = null; };
    return depart + duree;
  }
  // Dit plusieurs morceaux à la suite (« Exercice suivant », « Battements tendus », « jambe droite »…), avec une petite respiration.
  // Rend false si la voix de l'appli ne peut pas (fichier absent, texte inconnu) : le téléphone le dira.
  async function direMorceaux(morceaux) {
    const g = ++numeroDire;
    if (!enMarche) taire(); // une nouvelle annonce coupe la précédente
    if (surTel() || !contexte() || !(await chargerVoix(compteur))) return surTel() || g === numeroDire ? false : true;
    const v = enregistrees.get(compteur);
    if (!v || morceaux.some((m) => !v.paquet.mots[m])) return g !== numeroDire;
    const sons = await Promise.all(morceaux.map((m) => preparerMot(v, m)));
    if (g !== numeroDire) return true; // entre-temps, on est passé à autre chose
    if (sons.some((s) => !s)) return false;
    let quand = Math.max(ctx.currentTime + 0.06, 0);
    for (const m of morceaux) quand = jouerMot(m, quand + v.paquet.mots[m][2]) + 0.16;
    finAnnonce = performance.now() + (quand - ctx.currentTime) * 1000;
    return true;
  }
  if (parole) { choisirVoix(); parole.addEventListener?.("voiceschanged", choisirVoix); }
  // Pas de voix française dans la liste du téléphone : on garde les tic-tac.
  // (Liste vide = pas encore chargée : on essaie quand même, en demandant le français.)
  const voixPossible = () => {
    if (!parole) return false;
    try { return Boolean(voix) || parole.getVoices().length === 0; } catch { return false; }
  };
  // Peut-on compter à voix haute ? (voix de l'appli, ou voix du téléphone)
  const comptePossible = () => (surTel() ? voixPossible() : true);
  function phrase(mot, volume = 1) {
    const u = new SpeechSynthesisUtterance(mot);
    u.lang = voix?.lang || I18N.voix;
    if (voix) u.voice = voix;
    u.rate = Math.min(1.7, Math.max(1, tempo / 85)); // plus le tempo est vif, plus la voix parle vite
    u.volume = volume;
    return u;
  }
  // L'iPhone n'autorise la voix qu'après un geste : à appeler quand on touche un bouton.
  function debloquerVoix() {
    if (!parole || voixDebloquee) return;
    try { parole.speak(phrase(" ", 0)); voixDebloquee = true; } catch {}
  }
  // Tant qu'une annonce est en train d'être dite, les chiffres se taisent : sinon ils la coupent.
  let finAnnonce = 0, numeroAnnonce = 0;
  const proteger = (u, texte) => {
    const g = ++numeroAnnonce;
    finAnnonce = performance.now() + Math.min(6000, 400 + texte.length * 80);
    u.onend = u.onerror = () => { if (g === numeroAnnonce) finAnnonce = 0; };
  };
  function direChiffre(n, heure, mot) {
    try {
      if (!mot && performance.now() < finAnnonce) return;
      const u = phrase(mot || CHIFFRES[n - 1]);
      if (mot) proteger(u, mot);
      u.onstart = () => {
        const ecart = (performance.now() - heure) / 1000;
        if (Math.abs(ecart) < 0.6) latence = Math.min(0.5, Math.max(0, latence + ecart * 0.5));
      };
      if (parole.pending) parole.cancel(); // jamais de file d'attente : le chiffre doit tomber sur le temps
      parole.speak(u);
    } catch {}
  }

  // ---- Le moteur ----
  let enMarche = false, cible = null, mesure = "4/4", tempo = 80, k = 0, prochain = 0, boucle = null, reprendre = null;
  let morceau = null, compter = true, k0 = 0; // k0 : temps où le morceau a commencé
  // Annonces (pendant les exercices) : à « 7 » de chaque phrase de 8 temps, la voix annonce la suite
  // (« devant », « à la seconde »…) à la place de « sept, huit », comme un professeur.
  let annonces = null, annoncer = false, annonceFaite = -1;
  // Enchaînement (option `guide`) : une liste de phrases de 8 temps, avec le mot à dire sur chaque temps.
  let guide = null;
  // Le mot du temps compté n° c (ou le premier trouvé en avançant de `pas` temps)
  const motGuide = (c, pas, max) => {
    for (let i = 0; i < max; i++) {
      const x = c + i * pas;
      if (x < 0) break;
      const m = guide[Math.floor(x / 8) % guide.length][x % 8];
      if (m) return motCote(m);
    }
    return "";
  };
  // Réglage « Mot pour le côté » : la voix dit « à la seconde » (mot de la méthode française) ou « côté »
  const motCote = (a) => {
    try { return a === t("à la seconde") && localStorage.getItem("reglage-cote") === "oui" ? t("côté") : a; } catch { return a; }
  };
  const annonceDe = (p) => {
    if (!annonces?.length) return "";
    const n = annonces.length;
    for (let i = 0; i < n; i++) { const a = annonces[(((p - i) % n) + n) % n]; if (a) return a; }
    return "";
  };
  const motsEnCours = () => (guide ? guide.flat().map((m) => m && motCote(m)) : annonces || []);
  const attentes = new Set();
  const ecouteurs = new Set();
  const plusTard = (f, ms) => { const id = setTimeout(() => { attentes.delete(id); f(); }, Math.max(0, ms)); attentes.add(id); };

  function programmer() {
    if (!ctx) return;
    // Le téléphone a pris du retard (écran changé, appli ralentie) : on repart de maintenant.
    if (prochain < ctx.currentTime - 0.2) prochain = ctx.currentTime + 0.06;
    const voixAppli = !surTel() && !echecVoix, parAppli = mode === "voix" && voixAppli;
    const doux = voixAppli && (annoncer || (mode === "voix" && compter)); // le piano baisse un peu quand une voix de l'appli parle
    if (doux !== pianoDoux) { pianoDoux = doux; window.PIANO?.adoucir(doux); }
    const avance = voixAppli ? AVANCE + 0.08 : 0.12 + (mode === "voix" ? latence : 0);
    while (prochain < ctx.currentTime + avance) {
      const b = TEMPS[mesure], pos = k % b;
      const num = b === 3 ? (Math.floor(k / 3) % 8) + 1 : (k % 8) + 1;
      const compte = b !== 3 || pos === 0; // ce temps porte un chiffre
      const c = b === 3 ? Math.floor(k / 3) : k, p = Math.floor(c / 8); // n° du compte et de la phrase
      let mot = null;
      if (compte && annoncer && guide && comptePossible()) {
        const m = guide[p % guide.length][num - 1];
        if (m) mot = motCote(m);
      } else if (compte && annoncer && annonces?.length && comptePossible()) {
        if (num === 7) { const a = annonces[(p + 1) % annonces.length]; if (a) { mot = a; annonceFaite = p; } }
        else if (num === 8 && annonceFaite === p) mot = ""; // « huit » est remplacé par l'annonce
      }
      const chiffre = mot === null && compter && mode === "voix" && compte;
      const motAppli = Boolean(mot) && motPret(mot);
      const parle = mot !== null ? Boolean(mot) && !motAppli && voixPossible() : chiffre && !parAppli && voixPossible();
      const piano = morceau && window.PIANO;
      if (piano && PIANO.pret) PIANO.temps(morceau, k - k0, prochain, 60 / tempo);
      else if (!piano || PIANO.echec) { if (compter) tic(prochain, pos === 0, mode === "voix"); } // pas de piano : tic-tac
      const dans = (prochain - ctx.currentTime) * 1000;
      const heure = performance.now() + dans;
      // Voix de l'appli : programmée sur l'horloge du piano. Elle se tait tant qu'une annonce est en train d'être dite.
      if (motAppli) motJusqua = jouerMot(mot, prochain);
      else if (chiffre && parAppli && heure > finAnnonce && prochain > motJusqua - 0.04 && motPret(CHIFFRES[num - 1])) jouerMot(CHIFFRES[num - 1], prochain);
      const info = { num, pos, b, compte, cible, c, p,
        annonce: guide ? motGuide(c, -1, 8) : annonceDe(p),
        prochaine: guide ? motGuide(c + 1, 1, 16) : num >= 7 ? annonceDe(p + 1) : "" };
      plusTard(() => ecouteurs.forEach((f) => f(info)), dans);
      if (parle) plusTard(() => direChiffre(num, heure, mot), dans - latence * 1000);
      prochain += 60 / tempo;
      k += 1;
    }
  }
  function signaler() {
    document.dispatchEvent(new CustomEvent("metronome", { detail: { enMarche, cible } }));
  }
  function couper() {
    clearInterval(boucle);
    boucle = null;
    attentes.forEach(clearTimeout);
    attentes.clear();
    prevus.forEach((o) => { try { o.stop(0); } catch {} });
    prevus.clear();
    try { parole?.cancel(); } catch {}
    finAnnonce = motJusqua = 0;
    numeroDire += 1;
    dernierMot = null;
    window.PIANO?.couper();
  }

  const M = {
    MIN, MAX, TEMPS, borne,
    get enMarche() { return enMarche; },
    get cible() { return cible; },
    get tempo() { return tempo; },
    get mesure() { return mesure; },
    get mode() { return mode; },
    get morceau() { return morceau; },
    get position() { return k; },
    contexte,
    voixPossible,
    // À appeler dans un geste (toucher un bouton) : débloque le son et la voix sur iPhone.
    reveiller() { contexte(); debloquerVoix(); chargerVoix(compteur); },
    get parAppli() { return !surTel(); },
    pretACompter: () => (mode !== "voix" || surTel() || cartePrete(compteur) ? Promise.resolve(true) : chargerVoix(compteur)),
    // Choisir qui compte : « Léa », « Pierre »… ou la voix du téléphone
    choisirCompteur(id) {
      compteur = id;
      garder("compteur", id);
      M.choisirSon("voix");
      M.reveiller();
      if (!enMarche) M.essayer();
      else preparerMots(motsEnCours()); // la nouvelle voix prend le relais dès qu'elle est prête
    },
    // Réglages : la voix de toute la séance (sans changer « elle compte » ou non)
    choisirQuiParle(id) {
      compteur = id;
      garder("compteur", id);
      majListes();
      M.reveiller();
      if (enMarche) preparerMots(motsEnCours()); else M.exemple();
      document.dispatchEvent(new CustomEvent("metronome-son", { detail: mode }));
    },
    mot: motCote,
    preparerMots: (textes) => preparerMots((textes || []).map(motCote)),
    // Pendant les exercices : allumer ou éteindre les annonces sans arrêter la musique
    reglerAnnonces(oui) { annoncer = Boolean(oui) && Boolean(annonces || guide); },
    // Dire une phrase tout de suite (annonce de l'exercice suivant, par exemple).
    // `morceaux` : la même phrase en morceaux, tels qu'ils sont enregistrés pour les voix de l'appli.
    async dire(texte, morceaux) {
      if (!texte) return;
      if (morceaux && !surTel() && await direMorceaux(morceaux)) return;
      if (!parole) return;
      try {
        if (parole.speaking || parole.pending) parole.cancel();
        const u = phrase(texte);
        u.rate = 1;
        proteger(u, texte);
        parole.speak(u);
      } catch {}
    },
    get annonceActuelle() { return annonceDe(Math.floor((TEMPS[mesure] === 3 ? Math.floor(k / 3) : k) / 8)); },
    contexte: () => contexte(),
    demarrer(o = {}) {
      couper();
      if (!contexte()) return;
      mesure = TEMPS[o.mesure] ? o.mesure : "4/4";
      tempo = borne(o.tempo);
      cible = o.cible || "libre";
      morceau = o.morceau && window.PIANO?.morceau(o.morceau) ? o.morceau : null;
      compter = o.compter !== false;
      annonces = Array.isArray(o.annonces) && o.annonces.some(Boolean) ? o.annonces.map(motCote) : null;
      guide = o.guide?.length ? o.guide : null;
      annoncer = Boolean(o.annoncer) && Boolean(annonces || guide);
      annonceFaite = -1;
      k = Math.max(0, Math.floor(o.depart || 0));
      k0 = 0;
      const appli = !surTel() && (mode === "voix" || annoncer);
      if (appli) { chargerVoix(compteur); preparerMots(motsEnCours()); }
      prochain = ctx.currentTime + (appli ? AVANCE + 0.05 : 0.08);
      enMarche = true;
      programmer();
      boucle = setInterval(programmer, 25);
      signaler();
    },
    arreter() {
      reprendre = null;
      if (!enMarche) return;
      couper();
      enMarche = false;
      const c = cible;
      cible = null;
      document.dispatchEvent(new CustomEvent("metronome", { detail: { enMarche: false, cible: c } }));
    },
    // Changer pendant qu'il tourne : le tempo s'applique au temps suivant ; une autre mesure repart de « 1 ».
    // Un autre morceau (ou `null` = plus de piano) : il commence au début de la mesure suivante.
    regler({ tempo: t, mesure: m, morceau: mo } = {}) {
      if (t !== undefined) tempo = borne(t);
      if (m && TEMPS[m] && m !== mesure) { mesure = m; k = 0; k0 = 0; }
      if (mo !== undefined && mo !== morceau) {
        window.PIANO?.couper();
        morceau = mo && window.PIANO?.morceau(mo) ? mo : null;
        const b = TEMPS[mesure];
        k0 = Math.ceil(k / b) * b;
      }
    },
    // Choisir une autre voix (par son nom) ; la liste vient du téléphone
    choisirVoixNom(nom) {
      const v = liste.find((x) => idVoix(x) === nom || x.name === nom);
      if (!v) return;
      voix = v;
      garder("voix", idVoix(v));
      majListes();
    },
    // Un exemple comme en cours : la voix dit un petit enchaînement
    async exemple() {
      if (enMarche) return;
      if (!surTel()) {
        if (await direMorceaux([t(EXEMPLE)])) return;
      }
      if (!parole) return;
      debloquerVoix();
      try {
        parole.cancel();
        const u = phrase(t(EXEMPLE));
        u.rate = 1;
        parole.speak(u);
      } catch {}
    },
    // Un petit essai : la voix dit « un, deux, trois »
    essayer() {
      if (!surTel()) {
        if (!contexte()) return;
        chargerVoix(compteur).then((ok) => { if (ok && !enMarche) for (let n = 0; n < 3; n++) if (motPret(CHIFFRES[n])) jouerMot(CHIFFRES[n], ctx.currentTime + 0.32 + n * 0.6); });
        return;
      }
      if (!parole) return;
      debloquerVoix();
      try {
        parole.cancel();
        CHIFFRES.slice(0, 3).forEach((m) => parole.speak(phrase(m)));
      } catch {}
    },
    choisirSon(m) {
      mode = m === "voix" ? "voix" : "tic";
      if (mode === "voix" && ctx) chargerVoix(compteur);
      garder("son", mode);
      majListes();
      if (mode === "voix") debloquerVoix();
      document.dispatchEvent(new CustomEvent("metronome-son", { detail: mode }));
    },
    ecouter(f) { ecouteurs.add(f); },
    // Les pastilles 1 à 8 et les points des temps de la mesure
    preparer(chiffres, points, b) {
      chiffres.innerHTML = CHIFFRES.map((_, i) => `<span>${i + 1}</span>`).join("");
      points.innerHTML = "<i></i>".repeat(b);
    },
    allumer(chiffres, points, info) {
      if (info.compte) [...chiffres.children].forEach((s, i) => s.classList.toggle("actif", i === info.num - 1));
      [...points.children].forEach((s, i) => s.classList.toggle("actif", i === info.pos));
    },
    eteindre(chiffres, points) {
      [...chiffres.children, ...points.children].forEach((s) => s.classList.remove("actif"));
    },
  };

  // Quitter l'appli ou verrouiller l'écran : on arrête (le métronome libre repart au retour).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") {
      if (!enMarche) return;
      const garde = cible === "libre" ? { mesure, tempo, cible, morceau, compter } : null;
      M.arreter();
      reprendre = garde;
    } else if (reprendre) {
      const r = reprendre;
      reprendre = null;
      M.demarrer(r);
    }
  });
  // Les puces « La voix qui compte » (sur la carte et pendant les exercices)
  document.querySelectorAll(".voix-puces").forEach((zone) => {
    const puce = (id, nom, detail) => `<button type="button" data-voix="${id}" aria-pressed="false"><strong${id === "sans" || id === "tel" ? "" : ' translate="no"'}>${nom}</strong><small>${detail}</small></button>`;
    zone.innerHTML = (zone.classList.contains("qui-parle") ? "" : puce("sans", t("Sans voix"), t("musique seule"))) + VOIX_APPLI.map(([id, nom, g]) => puce(id, nom, g === "f" ? t("voix de femme") : t("voix d'homme"))).join("")
      + puce("tel", t("Mon iPhone"), t("ses propres voix"));
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".voix-puces [data-voix]");
    if (!b) return;
    if (b.closest(".qui-parle")) M.choisirQuiParle(b.dataset.voix);
    else if (b.dataset.voix === "sans") { contexte(); M.choisirSon("tic"); } else M.choisirCompteur(b.dataset.voix);
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches(".choix-voix select")) {
      M.reveiller(); M.choisirVoixNom(e.target.value);
      e.target.closest(".toujours") ? M.exemple() : M.essayer();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".exemple")) { M.reveiller(); M.exemple(); }
    else if (e.target.closest(".choix-voix .essai")) { M.reveiller(); M.essayer(); }
  });
  majListes();
  // La voix choisie est téléchargée d'avance (environ 1 Mo), pour qu'elle marche aussi sans réseau
  window.addEventListener("load", () => setTimeout(() => {
    if (surTel()) return;
    const prete = "serviceWorker" in navigator ? Promise.race([navigator.serviceWorker.ready, new Promise((ok) => setTimeout(ok, 8000))]) : Promise.resolve();
    prete.then(() => telecharger(compteur)).catch(() => {});
  }, 1200));

  // ---- La carte « Piano et métronome » (écran Séance) ----
  const $ = (s) => document.querySelector(s);
  const carte = $("#carte-metronome");
  if (!carte) return M;
  const AIDE = I18N.tous({
    "2/4": "Deux temps, vif et net : souvent pour les battements tendus, les jetés et les petits sauts. La voix compte de 1 à 8, un chiffre par temps.",
    "3/4": "Trois temps, comme une valse : souvent pour les ronds de jambe, les ports de bras et les balancés. Comme en cours, la voix dit un chiffre par mesure (de 1 à 8) ; les deux autres temps sont plus légers.",
    "4/4": "Quatre temps, posé : souvent pour les pliés, les relevés et les adages. La voix compte de 1 à 8, un chiffre par temps.",
  });
  const GROUPES = I18N.tous({ "2/4": "2/4 · vif et net", "3/4": "3/4 · valse", "4/4": "4/4 · posé" });
  const allure = (t) => (t < 66 ? "Lent" : t < 96 ? "Modéré" : t < 126 ? "Allant" : "Vif");
  const P = window.PIANO;
  const aPiano = Boolean(P?.MORCEAUX.length);
  let mLibre = TEMPS[lire("mesure", "")] ? lire("mesure", "") : "4/4";
  let tLibre = borne(lire("tempo", 80));
  // Le morceau choisi ("" = pas de piano). Premier lancement : la Fée Dragée de Casse-Noisette.
  let moLibre = lire("morceau", null);
  if (moLibre === null && aPiano) {
    const m = P.morceau("fee") || P.MORCEAUX[0];
    moLibre = m.id; mLibre = m.mesure; tLibre = m.tempo[1];
  }
  if (!aPiano || (moLibre && !P.morceau(moLibre))) moLibre = "";
  const chiffres = $("#metro-chiffres"), points = $("#metro-temps"), lecture = $("#metro-lecture"), choix = $("#metro-morceau");
  const libreEnMarche = () => enMarche && cible === "libre";
  let attente = false; // le piano se prépare

  if (choix) {
    choix.innerHTML = `<option value="">Sans piano (métronome)</option>` + Object.keys(GROUPES).map((me) =>
      `<optgroup label="${GROUPES[me]}">${(aPiano ? P.pour(me) : []).map((m) =>
        `<option value="${m.id}">${m.titre} · ${m.auteur}</option>`).join("")}</optgroup>`).join("");
  }
  function garderTout() { garder("mesure", mLibre); garder("tempo", tLibre); garder("morceau", moLibre); }

  function majCarte() {
    const m = moLibre ? P.morceau(moLibre) : null;
    carte.querySelectorAll("[data-mesure]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mesure === mLibre)));
    $("#metro-aide-mesure").textContent = AIDE[mLibre];
    $("#metro-bpm").textContent = tLibre;
    $("#metro-allure").textContent = allure(tLibre);
    $("#metro-curseur").value = tLibre;
    if (choix) choix.value = moLibre;
    $("#metro-titre").textContent = m ? `🎹 ${m.titre} · ${m.auteur}` : "🎵 Métronome seul";
    $("#metro-pour").textContent = m
      ? t("{oeuvre}. Pour : {pour}. Tempo conseillé : {t1} (de {t0} à {t2}).", { oeuvre: m.oeuvre, pour: m.pour, t1: m.tempo[1], t0: m.tempo[0], t2: m.tempo[2] })
      : "Choisis un morceau pour avoir le piano.";
    // Avec le piano, le piano remplace les tic-tac
    carte.querySelector('.voix-puces [data-voix="sans"] small').textContent = m ? t("piano seul") : t("tic-tac seul");
    lecture.dataset.etat = libreEnMarche() || attente ? "pause" : "lecture";
    lecture.setAttribute("aria-label", libreEnMarche() ? "Arrêter" : "Lancer");
    if (points.children.length !== TEMPS[mLibre]) M.preparer(chiffres, points, TEMPS[mLibre]);
    const sansVoix = mode === "voix" && surTel() && !voixPossible();
    const fin = t("Il continue si tu vas voir une fiche de pas, et s'arrête si tu quittes l'appli ou verrouilles l'écran. Le mode silencieux de l'iPhone peut le couper.");
    $("#metro-etat").textContent = attente
      ? "Le piano se prépare (la toute première fois, il faut un peu de réseau)…"
      : m && P.echec
        ? "Le piano n'a pas pu se charger (pas de réseau ?) : tu entends les tic-tac. Réessaie avec du réseau, ensuite il marchera hors ligne."
        : sansVoix
          ? t("Ton téléphone n'a pas de voix pour {langue} : pas de compte à voix haute. Pour en ajouter une : Réglages de l'iPhone › Accessibilité › Contenu énoncé › Voix.", { langue: t(LANGUE_FR[I18N.lang]) })
          : mode === "voix" && surTel()
            ? `${t("Plus de voix ? Réglages de l'iPhone › Accessibilité › Contenu énoncé › Voix › {langue} : télécharge-en, elles apparaîtront ici (l'appli devine d'après le prénom si c'est une voix de femme ou d'homme).", { langue: I18N.LANGUES[I18N.lang].nom })} ${fin}`
            : fin;
  }
  function changerTempo(t) {
    tLibre = borne(t);
    garderTout();
    if (libreEnMarche()) M.regler({ tempo: tLibre });
    majCarte();
  }
  // Prendre un morceau : sa mesure et son tempo conseillé viennent avec lui
  function prendreMorceau(id) {
    moLibre = id;
    const m = id ? P.morceau(id) : null;
    if (m) { mLibre = m.mesure; tLibre = m.tempo[1]; }
    garderTout();
    if (libreEnMarche()) M.regler({ mesure: mLibre, tempo: tLibre, morceau: moLibre || null });
    M.preparer(chiffres, points, TEMPS[mLibre]);
    majCarte();
  }

  async function lancer() {
    M.reveiller();
    if (moLibre && !P.pret) {
      attente = true;
      majCarte();
      await Promise.race([P.charger(contexte()), new Promise((ok) => setTimeout(ok, 10000))]);
      attente = false;
      if (!lecture.isConnected) return;
    }
    if (mode === "voix" && !surTel() && !cartePrete(compteur)) await Promise.race([M.pretACompter(), new Promise((ok) => setTimeout(ok, 3000))]); // la voix compte dès le premier temps
    M.demarrer({ mesure: mLibre, tempo: tLibre, cible: "libre", morceau: moLibre || null });
  }
  lecture.addEventListener("click", () => {
    if (libreEnMarche()) { M.arreter(); return; }
    if (attente) return;
    lancer();
  });
  choix?.addEventListener("change", () => { M.reveiller(); prendreMorceau(choix.value); });
  $("#metro-mesure").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mesure]");
    if (!b) return;
    const m = moLibre ? P.morceau(moLibre) : null;
    // Avec le piano : un morceau de cette mesure (le dernier choisi pour elle, sinon le premier)
    if (m && m.mesure !== b.dataset.mesure) {
      const garde = lire(`morceau-${b.dataset.mesure}`, "");
      const autre = P.morceau(garde)?.mesure === b.dataset.mesure ? garde : P.pour(b.dataset.mesure)[0]?.id;
      if (autre) { prendreMorceau(autre); return; }
    }
    mLibre = b.dataset.mesure;
    garderTout();
    if (libreEnMarche()) M.regler({ mesure: mLibre });
    M.preparer(chiffres, points, TEMPS[mLibre]);
    majCarte();
  });
  // On retient le dernier morceau choisi pour chaque mesure
  document.addEventListener("change", (e) => {
    if (e.target === choix && choix.value) garder(`morceau-${P.morceau(choix.value).mesure}`, choix.value);
  });
  carte.querySelectorAll("[data-pas-tempo]").forEach((b) =>
    b.addEventListener("click", () => changerTempo(tLibre + Number(b.dataset.pasTempo))));
  $("#metro-curseur").addEventListener("input", (e) => changerTempo(e.target.value));
  M.ecouter((info) => { if (info.cible === "libre") M.allumer(chiffres, points, info); });
  document.addEventListener("metronome", (e) => {
    if (!e.detail.enMarche && e.detail.cible === "libre") M.eteindre(chiffres, points);
    majCarte();
  });
  document.addEventListener("metronome-son", majCarte);
  document.addEventListener("piano-pret", majCarte);
  if (parole) parole.addEventListener?.("voiceschanged", majCarte);
  M.preparer(chiffres, points, TEMPS[mLibre]);
  majCarte();
  return M;
})();
