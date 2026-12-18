// Cache exclusivo de esta ruta (PREPROD y PROD comparten origen).
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = "mus-gents-lords-" + encodeURIComponent(SCOPE.pathname) + "-v";
const CACHE_NAME = CACHE_PREFIX + "3301";
const ASSETS = [
  "./index.html?v=3301", "./manifest.json?v=3301", "./assets/logo.png?v=3301",
  "./assets/background.jpg?v=3301", "./assets/gran-pitufo.png?v=3301", "./css/app.css?v=3301",
  ...["config","state","api","data","standings","rounds","stats","players","venues",
      "history","logs","match-engine","auth","matches","ui","pwa","app"]
    .map(name => "./js/" + name + ".js?v=3301")
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    .map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) return cached;
    if (event.request.mode === "navigate") return (await cache.match("./index.html?v=3301")) || Response.error();
    return Response.error();
  }));
});
