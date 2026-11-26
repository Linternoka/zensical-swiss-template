// 把标题开头的编号（1.0 / 1.1 / 2 / 3.2.1）拆出来，挂到正文左侧的编号列里。
// 只在 h2 上做：二级标题是整页的骨架，三四级留在行内，不然编号列会挤成一片。
(function () {
  var RE = /^(\d+(?:\.\d+)*)\s+/;

  function wrap(heading) {
    if (heading.classList.contains("is-numbered")) return;
    var first = heading.firstChild;
    if (!first || first.nodeType !== 3) return;
    var m = first.nodeValue.match(RE);
    if (!m) return;
    var span = document.createElement("span");
    span.className = "secnum";
    span.textContent = m[1];
    first.nodeValue = first.nodeValue.slice(m[0].length);
    heading.insertBefore(span, first);
    heading.classList.add("is-numbered");
  }

  function run() {
    var nodes = document.querySelectorAll(".md-typeset h2");
    Array.prototype.forEach.call(nodes, wrap);
    // 只有真的显示了左侧导航的页面才画正文左边的脊线（首页没有导航，画一条悬空线很难看）
    var links = document.querySelectorAll(".md-sidebar--primary .md-nav__link");
    var visible = Array.prototype.some.call(links, function (el) {
      return el.offsetParent !== null;
    });
    document.body.classList.toggle("has-sidenav", visible);
  }

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(run);
  } else if (document.readyState !== "loading") {
    run();
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();