// Service worker de Ariadna: app instalable y usable sin conexión.
const VERSION = "ariadna-v3.13.0";
const SHELL = [
  "./", "index.html", "css/styles.css",
  "js/app.js", "js/utils.js", "js/config.js", "js/map.js", "js/places.js", "js/share.js", "js/photo.js", "js/seo.js", "js/obras.js", "js/vendor/qrcode.mjs",
  "privacidad.html", "sumate.html", "sobre.html", "recursos.html", "css/paginas.css", "js/sumate.js", "manifest.webmanifest", "icons/favicon.svg", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png",
  "fonts/dm-sans-latin.woff2", "fonts/dm-serif-display-latin.woff2", "fonts/dm-serif-display-italic-latin.woff2"
];
const RUNTIME = "ariadna-runtime";
const CDN = ["www.gstatic.com", "unpkg.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION && k !== RUNTIME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (e) => { if (e.data === "skip-waiting") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Firestore, Auth y geocodificación: siempre a la red (la app tiene su propia caché de datos).
  if (/googleapis\.com$|firebaseapp\.com$|nominatim\.openstreetmap\.org$|photon\.komoot\.io$/.test(url.hostname) && !url.hostname.startsWith("fonts.")) return;

  // Perfiles públicos (/p/…), imágenes y sitemap: los genera el servidor, siempre a la red.
  if (url.origin === location.origin && /^\/(p|og|api|foto)\/|^\/sitemap\.xml$/.test(url.pathname)) {
    if (req.mode === "navigate") e.respondWith(fetch(req).catch(() => caches.match("index.html")));
    return;
  }

  // Navegación: red primero, y si no hay conexión, la app guardada.
  if (req.mode === "navigate") {
    const isHome = url.pathname === "/" || url.pathname === "/index.html";
    e.respondWith(fetch(req).then((res) => {
      if (isHome && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put("index.html", copy)); }
      return res;
    }).catch(() => caches.match(isHome ? "index.html" : req).then((hit) => hit || caches.match("index.html"))));
    return;
  }

  // Archivos propios: caché primero, actualizando en segundo plano.
  if (url.origin === location.origin) {
    e.respondWith(staleWhileRevalidate(req, VERSION));
    return;
  }

  // Librerías y tipografías de CDN (versionadas): caché primero.
  if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // Mosaicos del mapa: red, con respaldo en caché si ya se vieron.
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req)));
  }
});

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
