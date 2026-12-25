"use strict";
// 「見つけた」の後の仕掛け。9か所すべて違う手の動きにする。
// html: 画面の中身 / setup(stage, done, say): 動きの登録。解けたら done() を呼ぶ。
const CASTLE = ["...1...", "1..1..1", "1.111.1", "1111111", "1111111", "111.111", "111.111"];

function dragOn(el, move) {
  let on = false;
  el.addEventListener("pointerdown", e => { on = true; el.setPointerCapture(e.pointerId); move(e, true); });
  el.addEventListener("pointermove", e => { if (on) move(e, false); });
  for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, () => { on = false; });
}

const PROOFS = {
  orsay: {
    title: "止まった大時計を動かす", guide: "つまみを動かして、針を12時ちょうどに合わせてください",
    html: `<svg class="clock" viewBox="0 0 240 240" aria-hidden="true">
        <circle cx="120" cy="120" r="114" fill="#C98F22"/><circle cx="120" cy="120" r="104" fill="#8F6414"/><circle cx="120" cy="120" r="98" fill="#FFF6DD"/>
        ${rep(12, i => `<g transform="rotate(${i * 30} 120 120)"><path d="M120 28V${i % 3 ? 38 : 46}" stroke="#3A2A20" stroke-width="${i % 3 ? 3 : 7}"/></g>`)}
        <text x="120" y="78" text-anchor="middle" font-size="20" font-weight="700" fill="#8F6414">XII</text>
        <path id="hh" d="M120 128V68" stroke="#3A2A20" stroke-width="8" stroke-linecap="round"/><path id="mh" d="M120 132V40" stroke="#9E2329" stroke-width="5" stroke-linecap="round"/>
        <circle cx="120" cy="120" r="8" fill="#C98F22"/></svg>
      <input type="range" min="460" max="790" step="5" value="500" aria-label="時計の針">`,
    setup(el, done) {
      const input = el.querySelector("input");
      const draw = () => {
        const m = +input.value;
        el.querySelector("#hh").setAttribute("transform", `rotate(${m / 2} 120 120)`);
        el.querySelector("#mh").setAttribute("transform", `rotate(${m * 6} 120 120)`);
      };
      input.addEventListener("input", draw);
      input.addEventListener("change", () => {
        if (Math.abs(input.value - 720) <= 10) { input.value = 720; draw(); done(); }
      });
      draw();
    }
  },
  louvre: {
    title: "埋もれた堀を掘り出す", guide: "指で土をはらって、下にあるものを見つけてください",
    html: `<div class="dig"><svg viewBox="0 0 350 260" aria-hidden="true"><rect width="350" height="260" fill="#6E5A45"/>
        ${rep(8, r => rep(8, i => `<rect x="${i * 52 - (r % 2) * 26 + 2}" y="${r * 26 + 2}" width="48" height="22" rx="4" fill="${["#D8C39B", "#C9B185", "#E3D0AB"][(r * 3 + i * 5) % 3]}"/>`))}
        <path d="M0 212Q175 196 350 212V260H0z" fill="#3D6690"/><path d="M30 232H130M190 226H300M90 246H230" stroke="#A9CBE6" stroke-width="3" stroke-linecap="round"/>
        <path d="M206 210V60a42 42 0 0 1 84 0V210z" fill="#B99E6F"/><path d="M206 90H290M206 130H290M206 170H290" stroke="#947A4E" stroke-width="3"/><rect x="243" y="62" width="10" height="34" rx="5" fill="#3A2A20"/></svg>
      <canvas width="350" height="260" aria-label="土"></canvas></div>`,
    setup(el, done) {
      const cv = el.querySelector("canvas"), g = cv.getContext("2d");
      g.fillStyle = "#5A4030"; g.fillRect(0, 0, 350, 260);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = ["#6B4D3A", "#4B3527", "#7A5A44"][i % 3];
        g.beginPath(); g.arc((i * 97) % 350, (i * 61) % 260, 2 + (i * 7) % 5, 0, 7); g.fill();
      }
      g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineWidth = 58;
      const seen = new Set(); let last = null, over = false;
      dragOn(cv, (e, start) => {
        const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * 350 / b.width, y = (e.clientY - b.top) * 260 / b.height;
        if (start || !last) last = [x, y];
        g.beginPath(); g.moveTo(...last); g.lineTo(x + .1, y); g.stroke();
        const n = Math.ceil(Math.hypot(x - last[0], y - last[1]) / 12) || 1;
        for (let k = 0; k <= n; k++) {
          const px = last[0] + (x - last[0]) * k / n, py = last[1] + (y - last[1]) * k / n;
          for (let cx = 0; cx < 10; cx++) for (let cy = 0; cy < 7; cy++)
            if (Math.hypot(cx * 35 + 17 - px, cy * 37 + 18 - py) < 32) seen.add(cx + "," + cy);
        }
        last = [x, y];
        if (!over && seen.size >= 45) { over = true; cv.classList.add("gone"); done(); }
      });
    }
  },
  versailles: {
    title: "鏡と窓の数を確かめる", guide: "数えた数に合わせてください",
    html: `<div class="count2">${[["win", "窓"], ["mir", "鏡のアーチ"]].map(([k, t]) => `<div class="counter ${k}">
        <svg viewBox="0 0 80 110" aria-hidden="true"><path d="M6 106V40a34 34 0 0 1 68 0V106z"/><path class="ln" d="M40 6V106M6 40H74M6 72H74"/></svg>
        <p>${t}</p><output data-n="${k}">10</output>
        <div><button class="round" data-step="${k},-1" aria-label="${t}を減らす">−</button><button class="round" data-step="${k},1" aria-label="${t}を増やす">＋</button></div></div>`).join("")}</div>
      <button class="btn gold wide" data-check>この数で確かめる</button>`,
    setup(el, done, say) {
      const n = { win: 10, mir: 10 };
      el.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.step) {
          const [k, d] = b.dataset.step.split(",");
          n[k] = Math.max(1, Math.min(30, n[k] + +d));
          el.querySelector(`[data-n=${k}]`).textContent = n[k];
          say("");
        } else if (b.hasAttribute("data-check")) {
          if (n.win === 17 && n.mir === 17) { el.querySelector(".count2").classList.add("shine"); say("ぴったり同じ数！"); done(); }
          else if (n.win === n.mir) say("同じ数、というのは正解。もう一度数えてみましょう");
          else say("おしい。向かい合う窓と鏡を、もう一度数えてみましょう");
        }
      });
    }
  },
  garnier: {
    title: "幕を上げる", guide: "赤い幕を、指で上に引き上げてください",
    html: `<div class="theatre"><svg viewBox="0 0 350 280" aria-hidden="true"><rect width="350" height="280" fill="#4A1418"/>
        <circle cx="175" cy="140" r="132" fill="#C98F22"/>${["#3F7FCB", "#4FA36B", "#F3EFE2", "#D8433F", "#F2C243"].map((c, i) => {
          const a = i * 72 * Math.PI / 180, b = (i + 1) * 72 * Math.PI / 180, p = t => `${175 + 122 * Math.sin(t)} ${140 - 122 * Math.cos(t)}`;
          return `<path d="M175 140L${p(a)}A122 122 0 0 1 ${p(b)}z" fill="${c}"/>`;
        }).join("")}
        <path d="M110 74q18-20 34 0t30 4M232 88q20 10 12 34M224 206q-22 20-44 6M104 190q-16-20 0-40M96 106l10-16 10 16z" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
        <circle cx="175" cy="140" r="34" fill="#C98F22"/><circle cx="175" cy="140" r="24" fill="#FFE9A8"/>${rep(10, i => `<circle cx="${175 + 29 * Math.cos(i * .628)}" cy="${140 + 29 * Math.sin(i * .628)}" r="4" fill="#FFF6DD"/>`)}</svg>
      <div class="curtain"><span>↑</span></div></div>`,
    setup(el, done) {
      const box = el.querySelector(".theatre"), cur = el.querySelector(".curtain");
      let up = 0, y0 = 0, base = 0, over = false;
      dragOn(box, (e, start) => {
        if (over) return;
        if (start) { y0 = e.clientY; base = up; }
        up = Math.max(0, Math.min(1, base + (y0 - e.clientY) / box.clientHeight));
        cur.style.transform = `translateY(${-up * 100}%)`;
        if (up > .8) { over = true; cur.style.transition = "transform .5s"; cur.style.transform = "translateY(-102%)"; done(); }
      });
    }
  },
  vaux: {
    title: "紋章の動物を当てる", guide: "お城で見た動物の影は、どれでしたか",
    html: `<div class="shields">${[["🐇", "ウサギ"], ["🐎", "ウマ"], ["🐿️", "リス"], ["🐓", "ニワトリ"]].map(([e, n], i) =>
      `<button class="shield" data-a="${i}" aria-label="${n}"><span>${e}</span></button>`).join("")}</div>`,
    setup(el, done, say) {
      el.addEventListener("click", e => {
        const b = e.target.closest(".shield"); if (!b) return;
        if (b.dataset.a === "2") { b.classList.add("right"); say("大きなしっぽが目印！"); done(); }
        else { b.classList.add("wrong"); say("ちがうようです。しっぽをよく思い出してください"); }
      });
    }
  },
  chapelle: {
    title: "ステンドグラスに光を", guide: "ガラスを指でなぞると光が入り、隠れた形が現れます",
    html: `<div class="glass">${CASTLE.map(r => [...r].map(c => `<i class="${c === "1" ? "gold" : "red"}"></i>`).join("")).join("")}</div>`,
    setup(el, done) {
      const box = el.querySelector(".glass"), golds = [...el.querySelectorAll(".gold")]; let over = false;
      dragOn(box, e => {
        const p = document.elementFromPoint(e.clientX, e.clientY);
        if (p && p.parentNode === box) p.classList.add("on");
        if (!over && golds.filter(g => g.classList.contains("on")).length >= golds.length * .8) {
          over = true; box.querySelectorAll("i").forEach(i => i.classList.add("on")); done();
        }
      });
    }
  },
  notredame: {
    title: "尖塔を登る", guide: "塔の絵を動かして、てっぺんまで登ってください",
    html: `<div class="climb" tabindex="0"><svg viewBox="0 0 300 1500" aria-hidden="true">
        ${rep(46, i => `<circle cx="${(i * 83) % 300}" cy="${(i * 131) % 1400}" r="${i % 3 ? 1.6 : 2.8}" fill="#F6E9BF"/>`)}
        <path d="M150 150L112 1200H188z" fill="#55708A"/><path d="M150 150L150 1200H188z" fill="#435C74"/>
        ${rep(12, i => { const y = 290 + i * 76, w = 5 + (y - 150) * .036; return `<path d="M${150 - w} ${y}q-12-2-14-14M${150 + w} ${y}q12-2 14-14" fill="none" stroke="#8FA5B8" stroke-width="5" stroke-linecap="round"/><path d="M${150 - w} ${y + 6}H${150 + w}" stroke="#2B3E52" stroke-width="3"/>`; })}
        <path d="M150 84V160M126 118H174" stroke="#E9A92F" stroke-width="7" stroke-linecap="round"/>
        <path d="M104 72C78 74 62 54 70 26C78 40 84 44 90 44C82 32 84 20 92 12C96 30 106 40 116 50z" fill="#E9A92F" stroke="#C98F22" stroke-width="3" stroke-linejoin="round"/><path d="M96 66c10 22 28 30 50 28c26-2 38-18 40-38l14-4-12-8c-2-14-22-14-26 2c-6 18-26 20-38 6c-8-10-20-12-32-6c10 4 6 12 4 20z" fill="#FFCB55" stroke="#C98F22" stroke-width="3"/><path d="M172 36c-2-10 6-12 8-6c4-8 12-2 8 8" fill="#C9302F"/><circle cx="180" cy="46" r="3" fill="#3A2A20"/>
        <path d="M60 1210L150 1130L240 1210V1500H60z" fill="#3D566E"/><path d="M60 1210L150 1130L240 1210" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M130 1500V1330a20 20 0 0 1 40 0V1500z" fill="#FFCB55"/></svg></div>`,
    setup(el, done, say) {
      const box = el.querySelector(".climb"); let over = false;
      box.scrollTop = box.scrollHeight;
      box.addEventListener("scroll", () => {
        if (over) return;
        const left = box.scrollTop / (box.scrollHeight - box.clientHeight);
        if (left < .02) { over = true; say("いた！"); done(); }
        else say(left > .75 ? "まだ屋根の上あたり" : left > .4 ? "半分まで来ました" : "もうすぐてっぺん");
      });
    }
  },
  tuileries: {
    title: "消えた宮殿を呼び戻す", guide: "宮殿の「両端」だった建物を、2つ押してください",
    html: `<svg class="ghost" viewBox="0 0 350 220" role="group">
        <rect width="350" height="220" fill="#1D3460"/>${rep(16, i => `<circle cx="${(i * 67) % 350}" cy="${(i * 29) % 90}" r="1.5" fill="#F6E9BF"/>`)}
        <g class="lost"><path d="M58 150V92L70 70H142V54q33-34 66 0V70H280L292 92V150z"/><path class="ln" d="M58 92H292M58 120H292${rep(13, i => `M${72 + i * 17} 98V114M${72 + i * 17} 126V146`)}"/></g>
        ${[["wing1", 62, 118, 78, 32], ["arc", 146, 106, 58, 44], ["wing2", 210, 118, 78, 32]].map(([k, x, y, w, h]) => `<g data-b="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#7F93A8"/><path d="M${x} ${y}H${x + w}" stroke="#fff" stroke-width="4"/></g>`).join("")}
        ${[["left", 4], ["right", 294]].map(([k, x]) => `<g data-b="${k}"><rect x="${x}" y="84" width="52" height="66" fill="#7F93A8"/><path d="M${x - 2} 84L${x + 10} 52H${x + 42}L${x + 54} 84z" fill="#435C74"/><path d="M${x + 10} 51H${x + 42}" stroke="#fff" stroke-width="4"/>${rep(6, i => `<rect class="win" x="${x + 7 + (i % 3) * 14}" y="${94 + (i > 2 ? 28 : 0)}" width="9" height="18"/>`)}</g>`).join("")}
        <path d="M0 150Q175 142 350 150V220H0z" fill="#F2F6FA"/><path d="M150 146H200L250 220H100z" fill="#D5DEE8"/>
      </svg>`,
    setup(el, done, say) {
      const hit = new Set();
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-b]"); if (!b || hit.size === 2) return;
        const k = b.dataset.b;
        if (k !== "left" && k !== "right") return say("そこは間の部分です。もっと端を見てください");
        hit.add(k); b.classList.add("on");
        if (hit.size === 1) say("1つ見つけました。もう片方は？");
        else { say(""); el.querySelector(".ghost").classList.add("back"); done(1500); }
      });
    }
  },
  eiffel: {
    title: "読んだ名前を刻む", guide: "塔で読んだ名前を入れてください",
    html: `<div class="frieze"><p id="plate">？？？？？</p></div>
      <input class="engrave" type="text" maxlength="16" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="例：AMPÈRE" aria-label="読んだ名前">
      <button class="btn gold wide" data-check>塔に刻む</button>`,
    setup(el, done, say) {
      const input = el.querySelector("input"), plate = el.querySelector("#plate");
      const value = () => input.value.trim().toLocaleUpperCase("fr");
      input.addEventListener("input", () => { plate.textContent = value() || "？？？？？"; say(""); });
      const cut = () => {
        if (!value()) return say("名前を1つ入れてください");
        input.blur(); saved.name = value(); el.querySelector(".frieze").classList.add("on"); done();
      };
      el.querySelector("[data-check]").addEventListener("click", cut);
      input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) cut(); });
    }
  }
};
