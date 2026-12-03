/* 首页报头那枚标志：把 SVG 内联进来，好让箭头单独动。
   背景图形式的 SVG 内部没法用 CSS 动画，所以要拿文本插进来。
   两套（浅色/深色）都插，靠 body 的 data-md-color-scheme 切换显示。 */
(function () {
  /* 主题给顶栏和抽屉的 logo 链接带了 title 属性，鼠标停一会儿浏览器就弹出一
     个原生气泡。那是浏览器画的，CSS 管不到，只能把属性摘掉。
     aria-label 留着，读屏不受影响。 */
  document.querySelectorAll('.md-header__button.md-logo, .md-nav__button.md-logo')
    .forEach(function (el) { el.removeAttribute('title'); });

  var host = document.querySelector('.home-mark');
  if (!host) return;

  /* 取样式表上的版本串，拼到 SVG 的请求地址后面。
     不带的话浏览器会一直用缓存里那份旧图形，改了箭头大小页面上看不出变化。 */
  function buildTag() {
    var link = document.querySelector('link[href*="swiss.css"]') ||
               document.querySelector('link[href*="extra.css"]');
    var m = link && /[?&]v=([\w.]+)/.exec(link.href);
    return m ? m[1] : '';
  }

  function load(name) {
    var url = new URL('assets/' + name, document.baseURI);
    var tag = buildTag();
    if (tag) url.searchParams.set('v', tag);
    return fetch(url.href, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .catch(function () { return ''; });
  }

  /* 两份 SVG 里的 id 都是 plane / plane-wall，插进同一张页面就撞了：
     深色模式把浅色那份 display:none 掉之后，它的渐变换算不出颜色，
     深色那份引用的 url(#plane-wall) 跟着失效，洞壁整圈消失。
     插进去之前把每份的 id 改成一个唯一的后缀。 */
  function uniqueIds(root, suffix) {
    var map = {};
    root.querySelectorAll('[id]').forEach(function (el) {
      map[el.id] = el.id + suffix;
      el.id = el.id + suffix;
    });
    root.querySelectorAll('*').forEach(function (el) {
      ['fill', 'stroke', 'clip-path', 'mask', 'filter'].forEach(function (attr) {
        var v = el.getAttribute(attr);
        if (v && v.indexOf('url(#') !== -1) {
          el.setAttribute(attr, v.replace(/url\(#([^)]+)\)/g, function (m, id) {
            return 'url(#' + (map[id] || id) + ')';
          }));
        }
      });
    });
  }

  function layer(svg, cls) {
    var span = document.createElement('span');
    span.className = 'home-mark__layer ' + cls;
    span.innerHTML = svg;
    var el = span.querySelector('svg');
    if (el) {
      uniqueIds(el, cls.indexOf('dark') !== -1 ? '-d' : '-l');
      el.setAttribute('width', '100%');
      el.setAttribute('height', '100%');
      el.removeAttribute('role');
      el.setAttribute('aria-hidden', 'true');
    }
    return span;
  }

  Promise.all([load('logo-light.svg'), load('logo-dark.svg')]).then(function (out) {
    /* 两份都拿到才切到内联版。只成功一份时如果照样加 is-ready，静态兜底被关掉，
       而当前配色要用的那份正好缺着，首页右侧就整块空了（深色下丢标志最常见）。 */
    if (!out[0] || !out[1]) return;
    host.appendChild(layer(out[0], 'home-mark__light'));
    host.appendChild(layer(out[1], 'home-mark__dark'));
    host.classList.add('is-ready');
  });
})();
