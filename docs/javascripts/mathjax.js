// MathJax 3 配置：只处理 pymdownx.arithmatex 生成的节点
window.MathJax = {
  tex: {
    inlineMath: [["\\(", "\\)"]],
    displayMath: [["\\[", "\\]"]],
    processEscapes: true,
    processEnvironments: true
  },
  options: {
    // 正文里既有 arithmatex 生成的节点，也有原始 HTML 表格单元格里的公式，
    // 所以让 MathJax 扫描整个 .md-typeset，代码块由 skipHtmlTags 排除。
    skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"],
    processHtmlClass: "md-typeset"
  }
};

// 按需加载（2026-11-24）：tex-svg.js 有 2 MB，而全站只有约 40/118 页有公式。
// 做法与 javascripts/mermaid.js 一致：页面出现 .arithmatex 才拉。
(function () {
  var SRC = "/javascripts/mathjax-tex-svg.js";
  var loading = false;

  function typeset() {
    if (!window.MathJax || !MathJax.startup) return;
    MathJax.typesetClear();
    MathJax.texReset();
    MathJax.typesetPromise();
  }

  function ensure() {
    if (!document.querySelector(".arithmatex")) return;
    if (window.MathJax && MathJax.startup) { typeset(); return; }
    if (loading) return;
    loading = true;
    var s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = function () { loading = false; };
    s.onerror = function () { loading = false; };
    document.head.appendChild(s);
  }

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(ensure);
  } else if (document.readyState !== "loading") {
    ensure();
  } else {
    document.addEventListener("DOMContentLoaded", ensure);
  }
})();
