// Only cache the connection notice. Never store editor, AI or upload traffic.
const CACHE = "aps-offline-v4";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add("/offline.html")),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("aps-offline-") && key !== CACHE)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const r = event.request;
  const url = new URL(r.url);
  if (
    r.method !== "GET" ||
    r.mode !== "navigate" ||
    url.origin !== self.location.origin ||
    url.pathname !== "/"
  )
    return;
  event.respondWith(
    fetch(r).catch(
      async () => (await caches.match("/offline.html")) || Response.error(),
    ),
  );
});
