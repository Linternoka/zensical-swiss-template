// mermaid 渲染：页面出现 .bw-mermaid 才加载自托管的 3.5 MB 打包文件，
// 逐个节点用 render() 输出，避免 run() 在重复触发时把已经渲染好的图再解析一遍。
// 主题切成灰阶；切换深浅色时按新配色重画。
(function () {
  var self = document.currentScript;
  var base = self && self.src ? self.src.replace(/mermaid\.js.*$/, "") : "";
  var seq = 0;

  function scheme() {
    return document.body && document.body.getAttribute("data-md-color-scheme") === "slate"
      ? "slate"
      : "default";
  }

  function themeVars(dark) {
    var ink = dark ? "#F2F2F2" : "#121212";
    var paper = dark ? "#0B0B0B" : "#FFFFFF";
    var wash = dark ? "#1C1C1C" : "#F2F2F2";
    return {
      darkMode: dark,
      background: paper,
      fontFamily: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", serif',
      fontSize: "14px",
      primaryColor: wash,
      primaryTextColor: ink,
      primaryBorderColor: ink,
      secondaryColor: paper,
      secondaryTextColor: ink,
      secondaryBorderColor: dark ? "#5A5A5A" : "#8C8C8C",
      tertiaryColor: paper,
      tertiaryTextColor: ink,
      tertiaryBorderColor: dark ? "#5A5A5A" : "#8C8C8C",
      lineColor: ink,
      textColor: ink,
      mainBkg: wash,
      nodeBorder: ink,
      clusterBkg: paper,
      clusterBorder: dark ? "#5A5A5A" : "#8C8C8C",
      edgeLabelBackground: paper,
      noteBkgColor: wash,
      noteTextColor: ink,
      noteBorderColor: ink
    };
  }

  function init() {
    var dark = scheme() === "slate";
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: "base",
      themeVariables: themeVars(dark),
      flowchart: { curve: "basis", nodeSpacing: 34, rankSpacing: 44, padding: 10, htmlLabels: true }
    });
  }

  function renderAll() {
    init();
    var nodes = document.querySelectorAll(".bw-mermaid");
    Array.prototype.forEach.call(nodes, function (el) {
      var src = el.getAttribute("data-bw-src") || el.textContent;
      el.setAttribute("data-bw-src", src);
      if (el.getAttribute("data-bw-scheme") === scheme() && el.querySelector("svg")) return;
      el.setAttribute("data-bw-scheme", scheme());
      el.classList.add("bw-mermaid--busy");
      mermaid
        .render("bw-mermaid-" + ++seq, src)
        .then(function (res) {
          el.innerHTML = res.svg;
          el.classList.remove("bw-mermaid--busy");
        })
        .catch(function () {
          el.textContent = "图表渲染失败";
          el.classList.remove("bw-mermaid--busy");
        });
    });
  }

  function ensure() {
    if (!document.querySelector(".bw-mermaid")) return;
    if (typeof mermaid !== "undefined") {
      renderAll();
      return;
    }
    if (window.__mermaidLoading) return;
    window.__mermaidLoading = true;
    var s = document.createElement("script");
    s.src = base + "mermaid.min.js";
    s.onload = function () {
      window.__mermaidLoading = false;
      // 等字体就位再量标签宽度，否则会按回退字体的宽度画框，标签被裁掉
      var ready = document.fonts && document.fonts.ready ? document.fonts.ready : null;
      Promise.resolve(ready).then(renderAll);
    };
    s.onerror = function () {
      window.__mermaidLoading = false;
    };
    document.head.appendChild(s);
  }

  // 深浅色切换时重画
  var last = scheme();
  new MutationObserver(function () {
    if (scheme() !== last) {
      last = scheme();
      if (typeof mermaid !== "undefined") renderAll();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(ensure);
  } else if (document.readyState !== "loading") {
    ensure();
  } else {
    document.addEventListener("DOMContentLoaded", ensure);
  }
})();