"use strict";

// ---- 進み具合の保存（端末内だけ） ----
// cards: "found"（見つけた）か "missed"（見られなかった）。未開封は記録なし。
const STORE_KEY = "paris-timeline:v2";
let canSave = true;
const saved = load();

function load() {
  const fresh = { cards: {}, read: [], name: "" };
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    for (const c of CARDS) {
      const s = d.cards && d.cards[c.id];
      if (s === "found" || s === "missed") fresh.cards[c.id] = s;
    }
    if (Array.isArray(d.read)) fresh.read = LETTERS.map(l => l.id).filter(id => d.read.includes(id));
    if (typeof d.name === "string") fresh.name = d.name.slice(0, 16);
  } catch (e) { /* 読めないときは最初から */ }
  return fresh;
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    canSave = true;
  } catch (e) {
    canSave = false;
  }
}

function setState(id, state) {
  if (state) saved.cards[id] = state;
  else delete saved.cards[id];
  // 取り消しで条件が崩れた手紙は、未読に戻す
  saved.read = saved.read.filter(l => arrived(LETTERS.find(x => x.id === l)));
  save();
}

// ---- 共通 ----
const view = document.getElementById("view");
const bar = document.getElementById("bar");
let tab = "timeline";         // "timeline" | "visits" | "guide"
let screen = { name: "tab" }; // "tab" | "card" | "proof" | "letter" | "summary"
let hintLevel = 0;
let offlineReady = false;
const scrollPos = { timeline: 0, visits: 0, guide: 0 };

// 開封後のカードから開く、名画ガイドの場所（guide/index.html の id）
const GUIDE_LINKS = {
  orsay: ["orsay", "オルセーの名画14点"],
  louvre: ["louvre", "ルーヴルの名画28点"],
  versailles: ["kings-bourbon-1", "ルイ14世"],
  garnier: ["paris-modern-2", "オペラ・ガルニエ"],
  vaux: ["kings-bourbon-1", "ルイ14世"],
  chapelle: ["paris-old-1", "サント・シャペル"],
  notredame: ["paris-old-0", "ノートルダム大聖堂"],
  tuileries: ["kings-modern-2", "ナポレオン3世"],
  eiffel: ["paris-modern-3", "エッフェル塔"]
};
const GUIDE_PARTS = [
  ["louvre", "p01", "ルーヴルの名画 28点", "ルネサンス〜ロマン主義"],
  ["orsay", "p26", "オルセーの名画 14点", "印象派・後期印象派"],
  ["paris", "p36", "パリの名所 11か所", "中世〜現代の建築"],
  ["kings", "p46", "フランスの王たち 10人", "中世〜19世紀の王と皇帝"]
];

const stateOf = c => saved.cards[c.id];
const foundCount = () => CARDS.filter(c => stateOf(c) === "found").length;
const allOpened = () => CARDS.every(stateOf);
const cardOf = id => CARDS.find(c => c.id === id);
const byYear = () => [...CARDS].sort((a, b) => a.year - b.year);
const arrived = l => l.need.every(id => saved.cards[id]);
const unread = () => LETTERS.filter(l => arrived(l) && !saved.read.includes(l.id));
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// 「|」の位置だけで改行させる
const phrase = s => s.split("|").map(p => `<span class="ph">${p}</span>`).join("");

function stamp(card, extra = "") {
  const tilt = [-12, 8, -7, 11, -9, 6, -14, 9, -6][card.order - 1];
  return `<svg class="stamp ${extra}" style="--tilt:${tilt}deg" viewBox="0 0 100 100" role="img" aria-label="見つけた">
    <circle class="seal" cx="50" cy="50" r="48"/>
    <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="50" cy="50" r="39.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M13 38.5H87M13 61.5H87" stroke="currentColor" stroke-width="1.6"/>
    <text x="50" y="31" font-size="13" letter-spacing="2">PARIS</text>
    <text x="50" y="57.5" font-size="21" font-weight="700">${card.year}</text>
    <text x="50" y="76" font-size="11">見つけた</text>
  </svg>`;
}

// 進み具合：見つけた数だけ電球がともる
function garland() {
  const n = foundCount(), colors = ["#F4C24B", "#E2504A", "#7CC58F"];
  const pts = CARDS.map((_, i) => { const x = 20 + i * 40, t = (x % 120) / 120; return [x, 12 + 22 * Math.sin(Math.PI * t)]; });
  return `<div class="progress"><svg class="garland" viewBox="0 0 360 62" aria-hidden="true">
      <path class="wire" d="M0 10Q60 54 120 10Q180 54 240 10Q300 54 360 10"/>
      ${pts.map(([x, y], i) => `<g class="bulb ${i < n ? "on" : ""}" style="--c:${colors[i % 3]}"><circle class="halo" cx="${x}" cy="${y + 12}" r="15"/><rect x="${x - 3}" y="${y - 1}" width="6" height="6" rx="1"/><path d="M${x} ${y + 23}c-9-6-8-18 0-18s9 12 0 18z"/></g>`).join("")}
    </svg><p class="count"><strong>${n}</strong> / ${CARDS.length}<span>の灯り</span></p></div>`;
}

function lettersRow() {
  return `<section class="letters" aria-label="秘密の手紙">${LETTERS.map(l => {
    const ok = arrived(l), isNew = ok && !saved.read.includes(l.id);
    return `<button class="env ${ok ? "ok" : ""} ${isNew ? "new" : ""}" ${ok ? `data-letter="${l.id}"` : "disabled"}>
      <svg viewBox="0 0 80 52" aria-hidden="true"><rect x="1" y="1" width="78" height="50" rx="3"/><path d="M1 3L40 31L79 3"/><circle cx="40" cy="29" r="9"/></svg>
      <span>${ok ? (isNew ? "手紙が届いた" : l.title) : "？"}</span></button>`;
  }).join("")}</section>`;
}

function notes() {
  return `${canSave ? "" : `<p class="warn">この端末では進み具合を保存できません。</p>`}
    <p class="foot" id="offline">${offlineText()}</p>`;
}

function offlineText() {
  const n = `${guideSave.done} / ${guideSave.total}`;
  const guide = { idle: "", saving: `名画ガイドの画像を保存中 ${n}`, stopped: `名画ガイドの画像は保存の途中です ${n}`, done: "名画ガイドの画像も保存ずみ" }[guideSave.state];
  return [offlineReady ? "オフラインで使えます" : "", guide].filter(Boolean).join("<br>");
}

function saveBox() {
  const { done, total, state } = guideSave;
  const text = {
    idle: "画像の保存を確認しています", saving: "画像を保存中です。Wi-Fiで、この画面を開いたままお待ちください",
    stopped: "保存が途中で止まりました。電波のよい所で続きを保存できます", done: "画像は保存ずみです。電波がなくても見られます"
  }[state];
  return `<p class="count"><strong>${done}</strong> / ${total}<span>枚</span></p>
    <progress max="${total}" value="${done}" aria-label="画像の保存"></progress><p>${text}</p>
    ${state === "stopped" ? `<button class="btn" data-act="save">続きを保存する</button>` : ""}`;
}

function showSave() {
  const box = document.getElementById("save"), foot = document.getElementById("offline");
  if (box) box.innerHTML = saveBox();
  if (foot) foot.innerHTML = offlineText();
  // 電波がなくて出なかった画像を、保存が終わったら出し直す
  if (guideSave.state === "done") view.querySelectorAll(".thumb img").forEach(i => { if (i.complete && !i.naturalWidth) i.src = i.src; });
}

// ---- 各画面 ----
function timelineView() {
  const rows = byYear().map(c => {
    const s = stateOf(c);
    if (s === "found") {
      return `<li class="on"><button class="slot found" data-open="${c.id}">${art(c.id, true)}
        <span class="cap"><span class="year">${c.label}</span><span class="name">${c.place}</span></span>${stamp(c)}</button></li>`;
    }
    return `<li><button class="slot row ${s || "closed"}" data-open="${c.id}"><span class="thumb">${art(c.id, false)}</span>
      <span class="cap"><span class="year">${s ? c.label : "？"}</span><span class="name">${c.place}</span>
      ${s ? `<span class="sub">今日は見られなかった</span>` : ""}</span></button></li>`;
  }).join("");
  return `<header><h1>パリの年表</h1><p class="lead">見つけるたびに、街の灯りがともります</p>${garland()}</header>
    ${lettersRow()}
    ${allOpened() ? `<button class="btn gold wide" data-act="summary">1本の道になった年表を見る</button>` : ""}
    <ol class="timeline">${rows}</ol>${notes()}`;
}

function visitsView() {
  const rows = CARDS.map(c => {
    const s = stateOf(c);
    const status = s === "found" ? "見つけた" : s === "missed" ? "今日は見られなかった" : "まだ灯りがついていません";
    return `<li><button class="slot row ${s || "closed"}" data-open="${c.id}"><span class="thumb">${art(c.id, s === "found")}<b>${c.order}</b></span>
      <span class="cap"><span class="name">${c.place}</span><span class="sub">${status}</span></span></button></li>`;
  }).join("");
  return `<header><h1>訪問リスト</h1><p class="lead">番号の順に訪れます</p>${garland()}</header><ol class="visits">${rows}</ol>${notes()}`;
}

function guideView() {
  return `<header><h1>名画ガイド</h1><p class="lead">名画42点と、名所、王たちの物語</p></header>
    <p class="spoiler">お題の答えにふれる解説があります。名所の章は、年表の灯りをともしてから読むのがおすすめです</p>
    <ul class="parts">${GUIDE_PARTS.map(([id, img, name, sub]) => `<li><a class="slot row found" href="./guide/index.html#${id}">
      <span class="thumb"><img src="./guide/img/${img}.jpg" alt=""></span>
      <span class="cap"><span class="name">${name}</span><span class="sub">${sub}</span></span></a></li>`).join("")}</ul>
    <section class="save" id="save" aria-label="オフライン用の保存">${saveBox()}</section>`;
}

function cardView(c, justFound) {
  const s = stateOf(c);
  const head = `<p class="order">${c.order}番目の手がかり</p><h1>${c.place}</h1>`;
  if (!s) {
    return `<article class="card"><div class="pic">${art(c.id, false)}</div><div class="in">${head}
      <p class="look">まず実物を見てください</p>
      <p class="clue">${phrase(c.clue)}</p>
      ${hintLevel > 0 ? `<div class="hint"><strong>ヒント 1</strong><p>${c.hint}</p></div>` : ""}
      ${hintLevel > 1 ? `<div class="hint kid"><strong>ヒント 2（こどもも見つけられる）</strong><p>${c.hint2}</p></div>` : ""}
      ${hintLevel < 2 ? `<button class="btn" data-act="hint">${hintLevel ? "もっとくわしいヒント" : "ヒントを見る"}</button>` : ""}
    </div></article>`;
  }
  const news = LETTERS.filter(l => l.need.includes(c.id) && arrived(l) && !saved.read.includes(l.id));
  return `<article class="card opened ${justFound ? "just" : ""}"><div class="pic">${art(c.id, s === "found" && !justFound)}
      ${s === "found" ? stamp(c, "large" + (justFound ? " press" : "")) : ""}</div><div class="in">${head}
    <p class="big-year">${c.detail}</p>
    ${s === "found" ? `<p class="wow">${phrase(c.wow)}</p>` : `<p class="sub">今日は見られなかった</p>`}
    ${c.id === "eiffel" && s === "found" && saved.name ? `<div class="frieze on"><p>${esc(saved.name)}</p></div>` : ""}
    <p class="text">${c.text}</p>
    ${c.next ? `<div class="hint"><strong>次の予告</strong><p>${c.next}</p></div>` : ""}
    ${news.map(l => `<button class="mail" data-letter="${l.id}"><strong>秘密の手紙が届きました</strong>2つの場所のつながりが見つかったようです</button>`.replace("2つ", `${l.need.length}つ`)).join("")}
    <a class="btn more" href="./guide/index.html?from=${c.id}#${GUIDE_LINKS[c.id][0]}"><small>名画ガイドで読む</small>${GUIDE_LINKS[c.id][1]}</a>
    <button class="btn quiet" data-act="undo">未開封に戻す</button>
  </div></article>${canSave ? "" : `<p class="warn">この端末では進み具合を保存できません。</p>`}`;
}

function proofView(c) {
  const p = PROOFS[c.id];
  return `<article class="card proof"><div class="in"><p class="order">${c.place}</p><h1>${p.title}</h1>
    <p class="guide">${p.guide}</p><div class="stage" id="stage">${p.html}</div>
    <p class="say" id="say" role="status"></p></div></article>`;
}

function letterView(l) {
  return `<article class="card letter"><div class="in"><p class="order">秘密の手紙</p><h1>${l.title}</h1>
    <ol class="chain">${l.need.map(id => `<li><span class="thumb">${art(id, true)}</span><span>${cardOf(id).place}</span></li>`).join("")}</ol>
    <p class="text">${l.text}</p></div></article>`;
}

function summaryView() {
  return `<header><h1>${phrase("ばらばらに訪れた場所が、|1本の道になりました")}</h1></header>
    <ol class="road">${byYear().map(c => `<li>${art(c.id, true)}<span>${c.label}</span></li>`).join("")}</ol>
    ${LETTERS.map(l => `<article class="card"><div class="in"><h2>${l.title}</h2>
      <p class="route">${l.need.map(id => `<span class="ph">${cardOf(id).place}</span>`).join(`<i> → </i>`)}</p></div></article>`).join("")}`;
}

function barView() {
  if (screen.name === "tab") {
    const t = (id, label) => `<button class="tab" data-tab="${id}" ${tab === id ? `aria-current="page"` : ""}>${label}</button>`;
    return t("timeline", "年表") + t("visits", "訪問リスト") + t("guide", "名画ガイド");
  }
  const back = `<button class="btn" data-act="back">戻る</button>`;
  if (screen.name === "proof") return back + `<button class="btn quiet grow" data-act="skip">仕掛けをとばして開く</button>`;
  if (screen.name !== "card") return back;
  const s = saved.cards[screen.id];
  if (s === "found") return back;
  const found = `<button class="btn primary" data-act="found">${s ? "「見つけた」に変更" : "見つけた！"}</button>`;
  return s ? back + found : `<button class="btn quiet full" data-act="missed">今日は見られなかった</button>` + back + found;
}

function render(opts = {}) {
  const c = screen.id && cardOf(screen.id);
  view.innerHTML =
    screen.name === "card" ? cardView(c, opts.justFound) :
    screen.name === "proof" ? proofView(c) :
    screen.name === "letter" ? letterView(LETTERS.find(l => l.id === screen.letter)) :
    screen.name === "summary" ? summaryView() :
    ({ timeline: timelineView, visits: visitsView, guide: guideView })[tab]();
  bar.innerHTML = barView();
  if (opts.top !== undefined) window.scrollTo(0, opts.top);
  if (screen.name === "proof") startProof(c);
  // 発見の瞬間：暗い絵を見せてから、灯りをともす
  if (opts.justFound) setTimeout(() => { const a = view.querySelector(".just .art"); if (a) a.classList.add("lit"); }, 450);
}

function startProof(c) {
  const here = screen;
  let finished = false;
  const say = t => { document.getElementById("say").textContent = t; };
  PROOFS[c.id].setup(document.getElementById("stage"), (wait = 900) => {
    if (finished) return;
    finished = true;
    setTimeout(() => { if (screen === here) reveal(c.id); }, wait);
  }, say);
}

function reveal(id) {
  setState(id, "found");
  screen = { name: "card", id, from: screen.from };
  render({ top: 0, justFound: true });
}

function go(next) {
  if (screen.name === "tab") scrollPos[tab] = window.scrollY;
  screen = next;
  hintLevel = 0;
  render({ top: next.name === "tab" ? scrollPos[tab] : 0 });
  view.focus({ preventScroll: true });
}

document.addEventListener("click", e => {
  // ガイドから端をスワイプして戻ったときも、同じ画面を開けるようにする
  if (e.target.closest('a[href^="./guide/"]')) return history.replaceState(null, "", screen.name === "card" ? `#card-${screen.id}` : "#guide");
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.open) return go({ name: "card", id: b.dataset.open });
  if (b.dataset.letter) {
    const l = b.dataset.letter, from = screen.name === "card" ? screen : null;
    if (!saved.read.includes(l)) { saved.read.push(l); save(); }
    return go({ name: "letter", letter: l, from });
  }
  if (b.dataset.tab) {
    if (b.dataset.tab === tab) return window.scrollTo(0, 0);
    scrollPos[tab] = window.scrollY;
    tab = b.dataset.tab;
    return render({ top: scrollPos[tab] });
  }
  switch (b.dataset.act) {
    case "back":
      if (screen.name === "proof") return go({ name: "card", id: screen.id });
      return go(screen.name === "letter" && screen.from ? screen.from : { name: "tab" });
    case "summary": return go({ name: "summary" });
    case "hint": hintLevel++; return render();
    case "found": return go({ name: "proof", id: screen.id });
    case "skip": return reveal(screen.id);
    case "missed": setState(screen.id, "missed"); return render({ top: 0 });
    case "save": return saveGuide(showSave);
    case "undo": setState(screen.id, null); hintLevel = 0; return render({ top: 0 });
  }
});

// 名画ガイドから戻ってきたとき（#guide か #card-カードのid）
if (location.hash) {
  const id = location.hash.replace("#card-", "");
  if (location.hash === "#guide") tab = "guide";
  else if (cardOf(id) && stateOf(cardOf(id))) screen = { name: "card", id };
  history.replaceState(null, "", location.pathname + location.search);
}
render();

// ---- オフライン対応 ----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
  navigator.serviceWorker.ready.then(() => {
    offlineReady = true;
    showSave();
    // 年表の保存が終わってから、名画ガイドの画像を保存する
    saveGuide(showSave);
  });
  window.addEventListener("online", () => saveGuide(showSave));
}
