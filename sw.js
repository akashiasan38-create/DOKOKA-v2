/* Service worker for Dokka? — 矢印だけの散歩ナビ
   IMPORTANT: this app depends on LIVE network calls (Overpass / Nominatim) and
   geolocation. We therefore cache ONLY the same-origin app shell and never
   intercept cross-origin or API requests — those always go straight to the
   network so location data is never served stale.
   Bump CACHE_VERSION whenever index.html changes so installed clients refetch. */
const CACHE_VERSION = "dokka-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png",
  "./icon-512-maskable.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Cross-origin (Overpass API, Nominatim, etc.): do NOT touch — go to network.
  if (!sameOrigin) return;

  // Same-origin app shell: cache-first for instant load + offline UI.
  // (The map/POI data itself still requires a live connection at run time.)
  event.respondWith(
    caches.match(req).then((cached) =>
      cached ||
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    )
  );
});
