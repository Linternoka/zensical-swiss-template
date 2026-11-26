/* 首页空缺补位（2026-11-25）
   卡片是写死跨度的错位布局，行尾 / 行首会留出空格。这些空格原来是由栅格
   底下的斜线网显示的——但相邻两行的空位一竖排连起来，就成了一大片跨行的
   斜线，读起来像一块空洞。

   这里改成逐格生成补位方块：按行的实际坐标把缺口算出来，每个缺口放一个
   绝对定位的格子（斜线 + 1px 描边），互不相连，也不会跨行。
   绝对定位的元素不参与栅格排布，不会挤动卡片。 */
(function () {
  "use strict";

  var grid = document.querySelector(".home .home-index");
  if (!grid) return;

  var nodes = [];

  function clear() {
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
    nodes = [];
  }

  function addGap(gr, left, top, right, bottom) {
    var d = document.createElement("div");
    d.className = "home-gap";
    d.setAttribute("aria-hidden", "true");
    d.style.left = (left - gr.left) + "px";
    d.style.top = (top - gr.top) + "px";
    d.style.width = (right - left) + "px";
    d.style.height = (bottom - top) + "px";
    grid.appendChild(d);
    nodes.push(d);
  }

  function build() {
    clear();

    var gr = grid.getBoundingClientRect();
    if (!gr.width) return;

    var cards = grid.querySelectorAll(".home-row");
    var rows = [];
    var map = {};

    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      var key = Math.round(r.top);
      if (!map[key]) {
        map[key] = [];
        rows.push(key);
      }
      map[key].push(r);
    }

    rows.sort(function (a, b) { return a - b; });

    rows.forEach(function (key) {
      var list = map[key].slice().sort(function (a, b) { return a.left - b.left; });
      var x = gr.left;
      var top = list[0].top;
      var bottom = list[0].bottom;

      for (var k = 0; k < list.length; k++) {
        var c = list[k];
        if (c.left - x > 2) addGap(gr, x, top, c.left, bottom);
        if (c.right > x) x = c.right;
      }
      if (gr.right - x > 2) addGap(gr, x, top, gr.right, bottom);
    });
  }

  function rebuild() {
    clear();
    requestAnimationFrame(build);
  }

  rebuild();
  window.addEventListener("load", rebuild);
  window.addEventListener("resize", function () {
    clearTimeout(rebuild._t);
    rebuild._t = setTimeout(rebuild, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
})();
