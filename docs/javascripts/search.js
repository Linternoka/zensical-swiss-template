/* 站内搜索（2026-11-24 蓝）
   Zensical 0.0.74 的 .md-search__button 是个死按钮：模板给了 button，
   bundle 里没有对应的行为，点了不弹任何东西。这里自己接一层：
   读 search.json，本地过滤，键盘上下选、回车跳。
   索引 1.7 MB，只在第一次打开时才拉。 */
(function () {
  "use strict";

  var INDEX_URL = "/search.json";
  var MAX = 20;
  var index = null;
  var pending = null;
  var pageTitles = null;
  var pagesPending = null;
  var root = null;
  var input = null;
  var list = null;
  var rows = [];
  var active = -1;
  var inited = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function loadPages() {
    if (pagesPending) return pagesPending;
    pagesPending = fetch("/pages.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var map = {};
        ((d && d.pages) || []).forEach(function (p) {
          var k = p.path || "";
          if (k.charAt(0) !== "/") k = "/" + k;
          map[k] = p.title || "";
        });
        pageTitles = map;
        return map;
      })
      .catch(function () {
        pageTitles = {};
        return pageTitles;
      });
    return pagesPending;
  }

  function load() {
    if (index) return Promise.resolve(index);
    if (pending) return pending;
    pending = Promise.all([
      fetch(INDEX_URL).then(function (r) { return r.json(); }),
      loadPages()
    ])
      .then(function (res) {
        var d = res[0] || {};
        index = (d.items || []).map(function (it) {
          return {
            loc: it.location || "",
            title: it.title || "",
            text: (it.text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
          };
        });
        return index;
      })
      .catch(function () {
        index = [];
        return index;
      });
    return pending;
  }

  function terms(q) {
    return q.toLowerCase().split(/\s+/).filter(Boolean);
  }

  function search(q) {
    var ts = terms(q);
    if (!ts.length) return [];
    var out = [];
    for (var i = 0; i < index.length; i++) {
      var it = index[i];
      var t = it.title.toLowerCase();
      var x = it.text.toLowerCase();
      var score = 0;
      var ok = true;
      for (var j = 0; j < ts.length; j++) {
        var w = ts[j];
        var inT = t.indexOf(w);
        var inX = x.indexOf(w);
        if (inT < 0 && inX < 0) { ok = false; break; }
        if (inT >= 0) score += 12;
        if (inX >= 0) score += x.split(w).length - 1;
      }
      if (!ok) continue;
      out.push({ it: it, score: score });
    }
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.it.title.length - b.it.title.length;
    });
    return out.slice(0, MAX).map(function (o) { return o.it; });
  }

  function snippet(text, q) {
    var t = text.toLowerCase();
    var ts = terms(q);
    var pos = -1;
    for (var i = 0; i < ts.length; i++) {
      var p = t.indexOf(ts[i]);
      if (p >= 0 && (pos < 0 || p < pos)) pos = p;
    }
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 40);
    var s = text.slice(start, start + 150);
    return (start > 0 ? "…" : "") + s + (start + 150 < text.length ? "…" : "");
  }

  function pageOf(loc) {
    var p = String(loc || "").split("#")[0];
    if (p.charAt(0) !== "/") p = "/" + p;
    if (p === "/") return "";
    if (p.charAt(p.length - 1) !== "/") p += "/";
    var t = (pageTitles && pageTitles[p]) || "";
    if (t) return t;
    return p.replace(/^\/|\/$/g, "");
  }

  function label(it) {
    var page = pageOf(it.loc);
    var sec = it.title || "";
    if (page && sec && page !== sec) return page + " · " + sec;
    if (sec) return sec;
    return page || "/";
  }

  function render(q) {
    if (!index) {
      list.innerHTML = '<div class="bw-search__empty">正在载入索引…</div>';
      return;
    }
    if (!q.trim()) {
      list.innerHTML = '<div class="bw-search__empty">输入关键词。多个词用空格分开，全部命中才算结果。</div>';
      rows = [];
      active = -1;
      return;
    }
    var res = search(q);
    rows = [];
    active = -1;
    if (!res.length) {
      list.innerHTML = '<div class="bw-search__empty">没有匹配的结果。</div>';
      return;
    }
    list.innerHTML = res.map(function (it) {
      var p = it.loc === "" ? "/" : "/" + it.loc;
      return '<a class="bw-search__row" href="' + esc(p) + '">' +
        '<span class="bw-search__t">' + esc(label(it)) + '</span>' +
        '<span class="bw-search__p">' + esc(p) + '</span>' +
        (it.text ? '<span class="bw-search__x">' + esc(snippet(it.text, q)) + '</span>' : '') +
        '</a>';
    }).join("");
    rows = Array.prototype.slice.call(list.querySelectorAll(".bw-search__row"));
  }

  function paint() {
    rows.forEach(function (r, i) {
      r.classList.toggle("is-active", i === active);
    });
    if (active >= 0 && rows[active]) {
      rows[active].scrollIntoView({ block: "nearest" });
    }
  }

  function build() {
    root = document.createElement("div");
    root.className = "bw-search";
    root.hidden = true;
    root.innerHTML =
      '<div class="bw-search__bar">' +
      '<input class="bw-search__input" type="search" autocomplete="off" spellcheck="false" placeholder="搜索本站" aria-label="搜索">' +
      '<span class="bw-search__hint">ESC 关闭</span>' +
      '</div>' +
      '<div class="bw-search__list"></div>';
    document.body.appendChild(root);
    input = root.querySelector(".bw-search__input");
    list = root.querySelector(".bw-search__list");

    var timer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      var v = input.value;
      timer = setTimeout(function () { render(v); }, 110);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { close(); return; }
      if (!rows.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        active = (active + 1) % rows.length;
        paint();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        active = (active - 1 + rows.length) % rows.length;
        paint();
      } else if (e.key === "Enter") {
        e.preventDefault();
        var r = rows[active >= 0 ? active : 0];
        if (r) window.location.href = r.getAttribute("href");
      }
    });
    list.addEventListener("click", function (e) {
      var a = e.target.closest(".bw-search__row");
      if (a) window.location.href = a.getAttribute("href");
    });
    root.addEventListener("click", function (e) {
      if (e.target === root) close();
    });
  }

  function open() {
    if (!root) build();
    root.hidden = false;
    document.documentElement.style.overflow = "hidden";
    input.value = "";
    input.focus();
    if (!index) {
      list.innerHTML = '<div class="bw-search__empty">正在载入索引…</div>';
      load().then(function () { render(""); });
    } else {
      render("");
    }
  }

  function close() {
    if (!root) return;
    root.hidden = true;
    document.documentElement.style.overflow = "";
  }

  function init() {
    if (inited) return;
    var btn = document.querySelector(".md-search__button");
    var mbtn = document.querySelector('.md-header__button[for="__search"]');
    if (!btn && !mbtn) return;
    inited = true;
    var handler = function (e) {
      e.preventDefault();
      e.stopPropagation();
      open();
    };
    if (btn) btn.addEventListener("click", handler, true);
    if (mbtn) mbtn.addEventListener("click", handler, true);
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        open();
      }
    });
  }

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(init);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();