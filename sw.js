/* Service worker d'AFRAM MEDIA : ouverture rapide et consultation hors connexion
 * des pages déjà visitées. Les vidéos et les sons ne sont jamais mis en cache
 * (trop lourds, et la lecture par plages ne le permet pas).
 * Changer VERSION à chaque mise en ligne pour renouveler le cache.
 */
const VERSION = "afram-media-v1";
const SHELL = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "catalogue.js",
  "programmes.js",
  "manifest.webmanifest",
  "assets/afram-logo.png",
  "assets/afram-logo-96.png",
  "assets/favicon.png",
  "assets/icon-192.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has("range") || /\/media\//.test(url.pathname) || /\.(mp4|webm|m3u8|m4s|ts|mp3|m4a|ogg|vtt)$/i.test(url.pathname)) return;

  // Pages and content files: network first, so new episodes show at once.
  if (req.mode === "navigate" || /(programmes|catalogue)\.js$/.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req.mode === "navigate" ? "index.html" : req, copy));
          return res;
        })
        .catch(() => caches.match(req.mode === "navigate" ? "index.html" : req))
    );
    return;
  }

  // Everything else from the site: cache first, refreshed in the background.
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
