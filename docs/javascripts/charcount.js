/* 剩余字数（2026-11-25 重写）
   数字写进左下角那个四列网格的「剩余」格里，自己不再建容器。

   ① 计数只在初始化时算一次：遍历正文文本节点，用所在元素的文档坐标当位置，
      按位置累加字数做前缀和。滚动时二分出视野底部所在位置，不碰 DOM。
   ② 数字是一列 0–9 的竖条，靠 translateY 滚到目标位。 */
(function () {
  "use strict";

  var host = document.querySelector(".md-corner .cc-remain");
  if (!host) return;

  var article = document.querySelector(".md-content__inner") || document.querySelector("article");
  if (!article) return;

  /* 首页是满幅排版，不是拿来读的长文 */
  if (document.querySelector(".home")) {
    var corner = document.querySelector(".md-corner");
    if (corner) corner.style.setProperty("display", "none", "important");
    return;
  }

  var SKIP = "script,style,mjx-container,noscript,.md-source-file,.md-nav,.md-clipboard";
  var marks = [];
  var prefix = [];
  var total = 0;
  var digits = 0;
  var slots = [];

  function buildSlots(n) {
    host.textContent = "";
    slots = [];
    for (var i = 0; i < n; i++) {
      var slot = document.createElement("span");
      slot.className = "cc-slot";
      var strip = document.createElement("span");
      strip.className = "cc-strip";
      for (var d = 0; d < 10; d++) {
        var cell = document.createElement("span");
        cell.textContent = String(d);
        strip.appendChild(cell);
      }
      slot.appendChild(strip);
      host.appendChild(slot);
      slots.push({ slot: slot, strip: strip, digit: -1 });
    }
  }

  function measure() {
    marks = [];
    prefix = [];
    total = 0;

    var cache = new Map();
    var walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, null);
    var node;

    while ((node = walker.nextNode())) {
      var text = node.nodeValue;
      if (!text || !text.trim()) continue;
      var pe = node.parentElement;
      if (!pe || pe.closest(SKIP)) continue;

      var top = cache.get(pe);
      if (top === undefined) {
        var r = pe.getBoundingClientRect();
        top = r.top + window.scrollY;
        cache.set(pe, top);
      }
      if (!isFinite(top)) continue;

      var len = text.replace(/\s+/g, "").length;
      if (!len) continue;
      marks.push({ top: top, chars: len });
      total += len;
    }

    if (!total) {
      var shy = document.querySelector(".md-corner .cc-line--shy");
      if (shy) shy.style.setProperty("display", "none", "important");
      return;
    }

    marks.sort(function (a, b) { return a.top - b.top; });
    var acc = 0;
    for (var i = 0; i < marks.length; i++) {
      prefix.push(acc);
      acc += marks[i].chars;
    }

    digits = Math.max(3, String(total).length);
    if (slots.length !== digits) buildSlots(digits);
    render(total, true);
  }

  function remainingAt(cutoff) {
    var lo = 0, hi = marks.length;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (marks[mid].top < cutoff) lo = mid + 1;
      else hi = mid;
    }
    if (lo >= marks.length) return 0;
    return total - prefix[lo];
  }

  function render(value) {
    var str = String(value);
    var pad = digits - str.length;
    for (var i = 0; i < slots.length; i++) {
      var d = i - pad;
      var ch = d < 0 ? "0" : str.charAt(d);
      var n = ch.charCodeAt(0) - 48;
      var s = slots[i];
      if (s.digit !== n) {
        s.digit = n;
        s.strip.style.setProperty("--d", n);
      }
      s.slot.classList.toggle("is-empty", d < 0);
    }
  }

  var last = -1;
  var ticking = false;

  function update() {
    ticking = false;
    /* 早先这里有个「正文不足 400 字就不更新」的短路，结果是短页面上数字
       停在初始值不动——比不显示更糟。只有当页面确实没有正文（total = 0）
       才跳过。 */
    if (total <= 0) return;

    var doc = document.documentElement;
    var y = window.scrollY || doc.scrollTop || 0;
    var left = remainingAt(y + doc.clientHeight);
    if (left !== last) {
      last = left;
      render(left);
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  /* 有的页面（阅读进度面板）内容是脚本异步填进去的，加载那一刻正文还是空的，
     量出来的位置全挤在顶部，滚下去就变成「剩余 0」。正文一变就重新量一次。 */
  var pending = 0;
  function scheduleMeasure() {
    clearTimeout(pending);
    pending = setTimeout(function () { measure(); onScroll(); }, 250);
  }

  if (window.MutationObserver) {
    new MutationObserver(scheduleMeasure).observe(article, { childList: true, subtree: true });
  }

  measure();
  update();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); }, { passive: true });
  window.addEventListener("load", function () { measure(); onScroll(); });
})();
