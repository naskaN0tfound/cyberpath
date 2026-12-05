/* CYBERPATH service worker: precaches the app shell so it works fully offline.
   Bump VERSION whenever any file below changes so installed copies update. */
const VERSION = "cyberpath-v3";
const ASSETS = [
  "./",
  "index.html",
  "manifest.json",
  "css/styles.css",
  "js/curriculum.js",
  "js/store.js",
  "js/tips.js",
  "js/quizzes.js",
  "js/lab.js",
  "js/game.js",
  "js/app.js",
  "fonts/bricolage.woff2",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache first for speed; refresh the cache in the background (stale-while-revalidate). */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") cache.put(req.mode === "navigate" ? "index.html" : req, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      const res = await network;
      if (res) return res;
      if (req.mode === "navigate") { const shell = await cache.match("index.html"); if (shell) return shell; }
      return new Response("Offline", { status: 503, statusText: "Offline", headers: { "Content-Type": "text/plain" } });
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      return self.clients.openWindow("./#/continue");
    })
  );
});
