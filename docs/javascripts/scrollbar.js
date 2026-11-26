// 自定义滚动条：原生滚动条隐藏，右侧画一条会跟随、会缓动的墨线。
// 滚动时出现，停手 1.2 秒后淡出；鼠标靠到右边缘也会出现；可以拖。
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var bar, thumb;
  var target = 0, current = 0, raf = 0;
  var hideTimer = 0;
  var dragging = false;
  var dragStartY = 0, dragStartScroll = 0;

  function maxScroll() {
    return Math.max(0, doc.scrollHeight - window.innerHeight);
  }

  function thumbHeight() {
    var total = doc.scrollHeight;
    if (total <= window.innerHeight) return 0;
    return Math.max(40, Math.round((window.innerHeight / total) * window.innerHeight));
  }

  function targetFor() {
    var max = maxScroll();
    var h = thumbHeight();
    var room = window.innerHeight - h;
    if (!max || room <= 0) return 0;
    return (doc.scrollTop / max) * room;
  }

  function apply(y) {
    if (!thumb) return;
    thumb.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
  }

  function frame() {
    var goal = targetFor();
    var ease = reduce.matches ? 1 : 0.24;
    current += (goal - current) * ease;
    if (Math.abs(goal - current) < 0.4) {
      current = goal;
      apply(current);
      raf = 0;
      return;
    }
    apply(current);
    raf = requestAnimationFrame(frame);
  }

  function kick() {
    /* 触屏设备 init() 会提前 return，不会 build()，bar / thumb 一直是 undefined；
       但滚动监听是照样挂上的，于是每次滚动都在这里抛 TypeError。缺一个判空。 */
    if (!bar || !thumb) return;
    var h = thumbHeight();
    if (!h) {
      if (bar) bar.setAttribute("hidden", "");
      return;
    }
    bar.removeAttribute("hidden");
    thumb.style.height = h + "px";
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function show() {
    if (!bar) return;
    bar.classList.add("is-visible");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (!dragging) bar.classList.remove("is-visible");
    }, 1200);
  }

  function onScroll() {
    kick();
    show();
  }

  function onDown(ev) {
    dragging = true;
    dragStartY = ev.clientY;
    dragStartScroll = doc.scrollTop;
    bar.classList.add("is-dragging", "is-visible");
    thumb.setPointerCapture && thumb.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  }

  function onMove(ev) {
    if (!dragging) return;
    var room = window.innerHeight - thumbHeight();
    if (room <= 0) return;
    var delta = ev.clientY - dragStartY;
    doc.scrollTop = dragStartScroll + (delta / room) * maxScroll();
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    bar.classList.remove("is-dragging");
    show();
  }

  function onEdge(ev) {
    if (ev.clientX > window.innerWidth - 18) show();
  }

  function build() {
    if (document.querySelector(".bw-scrollbar")) {
      bar = document.querySelector(".bw-scrollbar");
      thumb = bar.querySelector(".bw-scrollbar__thumb");
      return;
    }
    bar = document.createElement("div");
    bar.className = "bw-scrollbar";
    bar.setAttribute("aria-hidden", "true");
    thumb = document.createElement("div");
    thumb.className = "bw-scrollbar__thumb";
    bar.appendChild(thumb);
    document.body.appendChild(bar);
    thumb.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function init() {
    // 触屏设备用系统自己的浮层滚动条，别叠一条
    if (window.matchMedia("(pointer: coarse)").matches) return;
    build();
    current = targetFor();
    apply(current);
    kick();
    show();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    kick();
    apply(targetFor());
  }, { passive: true });
  window.addEventListener("pointermove", onEdge, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  }

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(init);
  } else if (document.readyState !== "loading") {
    init();
  } else {
    document.addEventListener("DOMContentLoaded", init);
  }
})();