/* Scroll film: 80 WebP frames (540x960) in media/frames/, scrubbed by scroll.
   Frames load only when the film is near, coarse to fine (every 8th, then 4th, 2nd, all),
   so the film is usable after ~10 small files; on Save-Data or 2G only every 4th frame loads. */
(function () {
  "use strict";
  var FILM = { count: 80, path: "media/frames/f", ext: ".webp", captions: [0, 0.25, 0.5, 0.75] };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var film = document.getElementById("scroll-film");
  if (!film) return;
  var canvas = document.getElementById("x-film-canvas");
  var ctx = canvas.getContext("2d");
  var lines = film.querySelectorAll(".x-film__line");
  var n = FILM.count;
  var conn = navigator.connection || {};
  var lite = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  var frames = [], loaded = 0, drawnSrc = null, ticking = false, p = 0, shownCap = -1, started = false;

  function url(i) { return FILM.path + (i + 1 < 10 ? "0" : "") + (i + 1) + FILM.ext; }
  for (var i = 0; i < n; i++) {
    var im = new Image();
    im.decoding = "async";
    im.onload = function () {
      this.x_ok = true; loaded++;
      if (loaded === 1) film.classList.add("has-frames");
      schedule();
    };
    frames.push(im);
  }
  function want(i) {
    if (i < 0 || i >= n || frames[i].x_req) return;
    if (lite && i % 4 && i !== n - 1) return;
    frames[i].x_req = true;
    frames[i].src = url(i);
  }
  /* Load order: every 8th frame, then 4th, 2nd, then the rest, a few at a time */
  var queue = [];
  [8, 4, 2, 1].forEach(function (step) { for (var k = 0; k < n; k += step) if (queue.indexOf(k) < 0) queue.push(k); });
  if (queue.indexOf(n - 1) < 0) queue.splice(10, 0, n - 1);
  var inflight = 0, MAX = 4;
  function pump() {
    while (inflight < MAX && queue.length) {
      var k = queue.shift();
      if (frames[k].x_req || (lite && k % 4 && k !== n - 1)) continue;
      inflight++;
      (function (img) {
        var done = function () { inflight--; pump(); };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      })(frames[k]);
      want(k);
    }
  }
  function start() {
    if (started) return;
    started = true;
    if (reduce) { want(n - 1); return; }
    want(0);
    pump();
  }
  function progress() {
    var r = film.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }
  function nearest(idx) {
    for (var d = 0; d < n; d++) {
      if (frames[idx - d] && frames[idx - d].x_ok) return frames[idx - d];
      if (frames[idx + d] && frames[idx + d].x_ok) return frames[idx + d];
    }
    return null;
  }
  function draw(idx) {
    var img = nearest(idx);
    if (!img) return;
    /* Never draw more pixels than the 540x960 source has: on phones the cover scale is about 1,
       so a 1x canvas holds every source pixel and costs 4-7x less to repaint than a DPR-sized one. */
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    var cover = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    var dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, 1 / cover));
    var w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (!w || !h) return;
    var resized = canvas.width !== w || canvas.height !== h;
    if (resized) { canvas.width = w; canvas.height = h; }
    if (!resized && img === drawnSrc) return;
    drawnSrc = img;
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight); /* object-fit: cover */
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    film.setAttribute("data-frame", String(frames.indexOf(img)));
  }
  function caption(c) {
    if (c === shownCap) return;
    shownCap = c;
    lines.forEach(function (l, k) { l.classList.toggle("is-on", k === c); });
  }
  function update() {
    ticking = false;
    p = reduce ? 1 : progress();
    film.style.setProperty("--p", p.toFixed(4));
    var c = 0;
    FILM.captions.forEach(function (at, k) { if (p >= at) c = k; });
    caption(c);
    if (!started) return;
    var idx = reduce ? n - 1 : Math.round(p * (n - 1));
    for (var k = idx - 2; k <= idx + 2; k++) want(k);
    draw(idx);
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  /* Start loading after the page itself has loaded. If the visitor is already close to the film,
     start at once; otherwise first let the hero's 3D scene arrive (or wait 3.5 s), then preload
     while the film is within ~1.5 screens, so the frames never compete with the first view. */
  function observe(margin) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); schedule(); }
    }, { rootMargin: margin + " 0px " + margin + " 0px" });
    io.observe(film);
  }
  function watch() {
    observe("50%");
    var gated = false;
    function later() { if (!gated) { gated = true; observe("150%"); } }
    document.addEventListener("gpd:3d", later, { once: true });
    setTimeout(later, 3500);
  }
  if (document.readyState === "complete") watch(); else window.addEventListener("load", watch);
  if (!reduce) window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();
  window.GPD_FILM = { frames: frames, loadedCount: function () { return loaded; } };
})();
