/* 左下角读数（2026-11-25 重写）
   结构是一个四列网格，两行：

       进度   55  %   ↑
       剩余 2584  字   ↓

   第 1 列标签左对齐，第 2 列数值右对齐（两行数值才对得住），第 3 列单位，
   第 4 列上下两个箭头。

   Material 自带的 .md-top 按钮在这套构建里时灵时不灵，这里直接把它藏掉，
   自己建一个容器，显隐、滚动、读数都自己管。 */
(function () {
  "use strict";

  var native = document.querySelector(".md-top");
  if (native) native.style.setProperty("display", "none", "important");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var UP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="square" aria-hidden="true"><path d="M12 20V4.6"/>' +
    '<path d="M5.4 11.2 12 4.6l6.6 6.6"/></svg>';
  var DOWN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="square" aria-hidden="true"><path d="M12 4v15.4"/>' +
    '<path d="M5.4 12.8 12 19.4l6.6-6.6"/></svg>';

  var box = document.createElement("div");
  box.className = "md-corner";
  box.innerHTML =
    '<span class="cc-lbl">进度</span>' +
    '<span class="cc-num cc-progress"><b>00</b></span>' +
    '<span class="cc-unit">%</span>' +
    '<button type="button" class="cc-arrow cc-up" aria-label="回到顶部" title="回到顶部">' + UP + '</button>' +
    '<span class="cc-lbl">剩余</span>' +
    '<span class="cc-num cc-remain"></span>' +
    '<span class="cc-unit">字</span>' +
    '<button type="button" class="cc-arrow cc-down" aria-label="回到页面底部" title="回到页面底部">' + DOWN + '</button>';
  document.body.appendChild(box);

  var progressEl = box.querySelector(".cc-progress b");
  var upBtn = box.querySelector(".cc-up");
  var downBtn = box.querySelector(".cc-down");

  var lastW = 0;
  var ticking = false;

  function place() {
    lastW = document.documentElement.clientWidth;
    var inset = lastW <= 1220 ? 16 : 40;
    box.style.setProperty("left", inset + "px", "important");
    box.style.setProperty("bottom", inset + "px", "important");
  }

  function progress() {
    var doc = document.documentElement;
    var top = window.scrollY || doc.scrollTop || 0;
    var total = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(100, Math.round((100 * top) / total)));
  }

  function update() {
    if (document.documentElement.clientWidth !== lastW) place();

    var doc = document.documentElement;
    var y = window.scrollY || doc.scrollTop || 0;
    var shown = y > 40;
    var atBottom = y + window.innerHeight >= doc.scrollHeight - 8;

    box.classList.toggle("is-visible", shown);
    downBtn.classList.toggle("is-off", atBottom);

    var p = String(progress()).padStart(2, "0");
    if (progressEl.textContent !== p) progressEl.textContent = p;

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  upBtn.addEventListener("click", function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
  });

  downBtn.addEventListener("click", function (e) {
    e.preventDefault();
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: reduce.matches ? "auto" : "smooth"
    });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { place(); onScroll(); }, { passive: true });

  place();
  update();
})();
