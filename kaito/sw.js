const files=["180.png", "192.png", "512.png", "app.js", "art.png", "data.js", "index.html", "manifest.webmanifest", "rules.js", "store.js", "style.css"],version="cd3b68a54635bd6b";
const prefix = self.registration.scope + "@",
  key = prefix + version;
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll(
          ["./", ...files].map(
            (path) => new Request(path, { cache: "reload" }),
          ),
        ),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== key) await caches.delete(k);
      await clients.claim();
    })(),
  );
self.onmessage = (e) => {
  if (e.data === "update") self.skipWaiting();
};
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(key)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
