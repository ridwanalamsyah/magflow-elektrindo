/* Service worker PT. Magflow Elektrindo Persada
 * - Halaman: network-first, cadangan dari cache, lalu /offline.
 * - Aset statis Next.js (/_next/static): cache-first (nama file sudah ber-hash).
 * - Panggilan Supabase TIDAK di-cache; data offline ditangani IndexedDB (Dexie).
 */
const VERSI = "v1";
const CACHE_HALAMAN = `halaman-${VERSI}`;
const CACHE_ASET = `aset-${VERSI}`;
const PRECACHE = ["/offline", "/beranda", "/icons/icon-192.png", "/logo.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_HALAMAN)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_HALAMAN && k !== CACHE_ASET)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(CACHE_ASET).then(async (c) => {
        const ada = await c.match(req);
        if (ada) return ada;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const salinan = res.clone();
          caches.open(CACHE_HALAMAN).then((c) => c.put(req, salinan));
          return res;
        })
        .catch(async () => (await caches.match(req)) || caches.match("/offline")),
    );
  }
});

// Background Sync (Android Chrome): minta halaman mengirim antrean.
self.addEventListener("sync", (event) => {
  if (event.tag === "kirim-antrean") {
    event.waitUntil(
      self.clients.matchAll().then((list) => list.forEach((c) => c.postMessage({ jenis: "kirim-antrean" }))),
    );
  }
});
