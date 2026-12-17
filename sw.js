const CACHE = "openmura-v23.0.8";
const CORE = [
  "./",
  "./index.html",
  "./about.html",
  "./rule.html",
  "./url.html",
  "./info.html",
  "./info2.html",
  "./bot.html",
  "./line.html",
  "./py.html",
  "./root.html",
  "./sound.html",
  "./404.html",
  "./manifest.webmanifest",
  "./styles/option.css",
  "./styles/info.css",
  "./styles/pr.css",
  "./scripts/option.js",
  "./scripts/switch.js",
  "./scripts/alert.js",
  "./scripts/pwa.js",
  "./images/icon-192.png",
  "./images/icon-512.png",
  "./images/apple-touch-icon.png",
  "./images/main+.jpg",
  "./images/home+.jpg",
  "./images/icon.png",
  "./images/zatsudan-icon.jpg",
  "./images/senden-icon.jpg",
  "./images/senden-bg.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages: network first so updates show immediately, cache as offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
          return response;
        })
        .catch(async () => (await caches.match(request)) || caches.match("./index.html"))
    );
    return;
  }

  // Static assets: stale-while-revalidate. Serve the cache immediately,
  // but always fetch the latest in the background so updates land on the
  // next visit even if the cache name was not bumped.
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            event.waitUntil(cache.put(request, response.clone()));
          }
          return response;
        })
        .catch(() => cached);
      event.waitUntil(network.catch(() => {}));
      return cached || network;
    })
  );
});
