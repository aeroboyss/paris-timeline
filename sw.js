// ファイルを変えたら、VERSION の数字を1つ上げる。
const PREFIX = "paris-timeline-";
const VERSION = "v4";
const CACHE = PREFIX + VERSION;
// 名画ガイドの画像（約20MB）は guide/save.js が別に保存する。年表を更新しても消さない。
const GUIDE = "paris-guide-v1";
const FILES = [
  "./", "./index.html", "./style.css", "./art.css",
  "./data.js", "./art.js", "./proofs.js", "./app.js",
  "./manifest.webmanifest", "./icon-180.png", "./icon-512.png",
  "./guide/index.html", "./guide/back.css", "./guide/back.js", "./guide/save.js"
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
      .then(keys => Promise.all(keys.filter(k => (k.startsWith(PREFIX) && k !== CACHE) || (k.startsWith("paris-guide-") && k !== GUIDE)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    if (e.request.url.includes("/guide/img/")) {
      const img = await (await caches.open(GUIDE)).match(e.request);
      if (img) return img;
    }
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
