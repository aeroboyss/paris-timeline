"use strict";
// カードから来たときは、そのカードへ戻す（?from=カードのid）
{
  const from = new URLSearchParams(location.search).get("from");
  if (/^[a-z]+$/.test(from || "")) document.getElementById("back").href = `../#card-${from}`;
  // 長いページなので、開いた直後だけはスクロールの動きを省いて目的の場所へ飛ぶ
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) {
    const root = document.documentElement;
    root.style.scrollBehavior = "auto";
    target.scrollIntoView();
    window.addEventListener("load", () => setTimeout(() => { root.style.scrollBehavior = ""; }, 100));
  }
  saveGuide();
}
