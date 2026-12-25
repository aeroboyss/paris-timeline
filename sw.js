// ファイルを変えたら、VERSION の数字を1つ上げる。
const PREFIX = "paris-timeline-";
const VERSION = "v3";
const CACHE = PREFIX + VERSION;
const FILES = [
  "./", "./index.html", "./style.css", "./art.css",
  "./data.js", "./art.js", "./proofs.js", "./app.js",
  "./manifest.webmanifest", "./icon-180.png", "./icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      // 同じドメインの別アプリのキャッシュは消さない
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(e.request);
    } catch (err) {
      if (e.request.mode === "navigate") {
        const home = await cache.match("./index.html");
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
