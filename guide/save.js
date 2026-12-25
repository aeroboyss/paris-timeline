"use strict";
// ---- 名画ガイドの画像63枚を、オフライン用に保存する ----
// 年表とは別の入れ物に入れるので、途中で止まっても年表は動く。続きは次に開いたときに保存する。
// 画像を差し替えたら、GUIDE_CACHE の数字を上げる（sw.js の GUIDE も同じ名前にする）。
const GUIDE_CACHE = "paris-guide-v1";
const GUIDE_IMAGES = Array.from({ length: 63 }, (_, i) =>
  new URL(`img/p${String(i + 1).padStart(2, "0")}.jpg`, document.currentScript.src).href);
const guideSave = { done: 0, total: GUIDE_IMAGES.length, state: "idle" }; // idle | saving | done | stopped

async function saveGuide(onChange = () => {}) {
  if (guideSave.state === "saving" || guideSave.state === "done") return;
  const set = (state, done = guideSave.done) => { guideSave.state = state; guideSave.done = done; onChange(); };
  try {
    const cache = await caches.open(GUIDE_CACHE);
    const have = new Set((await cache.keys()).map(r => r.url));
    const rest = GUIDE_IMAGES.filter(u => !have.has(u));
    set(rest.length ? "saving" : "done", GUIDE_IMAGES.length - rest.length);
    if (!rest.length) return;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    let failed = false;
    const worker = async () => {
      while (rest.length && !failed) {
        const url = rest.shift();
        try {
          const res = await fetch(url);
          if (res.status !== 200) throw new Error(res.status);
          await cache.put(url, res);
          set("saving", guideSave.done + 1);
        } catch (e) { failed = true; }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    set(failed ? "stopped" : "done");
  } catch (e) { set("stopped"); }
}
