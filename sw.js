// Hors ligne : on prend la version en ligne quand il y a du réseau, sinon la copie gardée.
// À chaque nouvelle étape : ajouter les nouveaux fichiers à la liste et augmenter VERSION.
const VERSION = "plie-et-plume-v32";
const FICHIERS = [
  "./", "index.html", "style.css", "i18n.js", "lang-en.js", "lang-es.js", "lang-it.js", "lang-de.js", "app.js", "muscles.js", "bonhomme.js", "pas.js", "morceaux.js", "piano.js", "metronome.js", "enchainements.js", "seances.js", "seance.js", "seances-ui.js", "miroir.js", "vocabulaire.js", "flammes.js", "carnet.js", "glisse.js", "manifest.webmanifest",
  "ballerine.svg", "noeud.svg", "logo-plume.svg", "logo-canard.svg",
  "icone-plume-180.png", "icone-plume-192.png", "icone-plume-512.png",
  "icone-canard-180.png", "icone-canard-192.png", "icone-canard-512.png",
  "parisienne.woff2", "quicksand-500.woff2", "quicksand-700.woff2",
  // Les voix qui comptent de 1 à 8 (LICENCES-VOIX.txt)
  "voix/de-ramona.mp3", "voix/de-thorsten.mp3", "voix/en-cori.mp3", "voix/en-emma.mp3", "voix/en-george.mp3", "voix/es-alex.mp3", "voix/es-dora.mp3", "voix/es-elena.mp3", "voix/fr-hugo.mp3", "voix/fr-jeanne.mp3", "voix/fr-lea.mp3", "voix/fr-pierre.mp3", "voix/fr-rose.mp3", "voix/it-nicola.mp3", "voix/it-sara.mp3",
  // Les notes de piano (Salamander Grand Piano, CC BY 3.0)
  "piano/A1.mp3", "piano/A2.mp3", "piano/A3.mp3", "piano/A4.mp3", "piano/A5.mp3", "piano/A6.mp3", "piano/C2.mp3", "piano/C3.mp3", "piano/C4.mp3", "piano/C5.mp3", "piano/C6.mp3", "piano/C7.mp3", "piano/Ds2.mp3", "piano/Ds3.mp3", "piano/Ds4.mp3", "piano/Ds5.mp3", "piano/Ds6.mp3", "piano/Fs2.mp3", "piano/Fs3.mp3", "piano/Fs4.mp3", "piano/Fs5.mp3", "piano/Fs6.mp3",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(
        cles.filter((c) => c.startsWith("plie-et-plume-") && c !== VERSION).map((c) => caches.delete(c))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const reponse = await fetch(request.url, { cache: "no-cache", signal: AbortSignal.timeout(10000) });
      if (reponse.ok) cache.put(request, reponse.clone());
      return reponse;
    } catch {
      const copie = await cache.match(request, { ignoreSearch: true });
      return copie || Response.error();
    }
  })());
});

// Toucher la notification de fin du minuteur : on revient dans l'application.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((liste) => (liste[0] ? liste[0].focus() : self.clients.openWindow("./")))
  );
});
