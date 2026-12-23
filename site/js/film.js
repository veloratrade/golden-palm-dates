/* Scroll film, eight scenes: grove, ripe dates, three varieties, packaging, port, aircraft, trade map, showroom.
   (The earlier version scrubbed WebP frames at 3-6 fps and blended neighbours; that stuttered, ghosted
   moving subjects and lost detail. It is kept as js/film-frames.js, unused.)

   Now each scene is a short muted video played at its own 24 fps (media/film/sN/d.mp4 for landscape screens
   >= 760 px, m.mp4 for phones, built by tools/build-film-video.py). Scroll decides which scene is on screen:
   a scene starts from its beginning when it comes in and holds its last frame if it ends before you scroll on.
   Between scenes the next one rises from the bottom like a curtain over the current one, which sinks back
   and darkens a little: two pictures are never blended, and there is no colour flash.

   Loading: nothing until the film is near. Then only the scene on screen and the next one get a src;
   scenes further away lose theirs (memory is released). Each scene shows its poster (sN/{d,m}/poster.webp)
   until its video is actually playing, so a slow network, a refused autoplay or a missing file leaves the
   poster, never an empty box. Save-Data / 2G and reduced motion: posters only, scenes switch with a cut. */
(function () {
  "use strict";
  var film = document.getElementById("scroll-film");
  var SCN = window.GPD_SCENES;
  if (!film || !SCN || !SCN.length) return;

  var N = SCN.length;
  var WEIGHT = [1.05, 1.1, 1, 0.9, 0.85, 1, 0.9, 0.9];
  var T = 0.45;      /* curtain length in units */
  var TAIL = 0.45;   /* hold at the end */

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var conn = navigator.connection || {};
  var lite = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  var still = reduce || lite;
  var wideMq = window.matchMedia(film.getAttribute("data-wide-query") || "(min-width: 760px) and (min-aspect-ratio: 1/1)");
  var kind = wideMq.matches ? "d" : "m";
  film.classList.toggle("x-film--wide", kind === "d");
  film.classList.toggle("x-film--still", still);

  var stage = film.querySelector(".x-film__stage");
  var lines = film.querySelectorAll(".x-film__line");
  var edge = document.createElement("span");
  edge.className = "x-film__edge"; edge.setAttribute("aria-hidden", "true");
  stage.appendChild(edge);

  var starts = [], total = 0;
  for (var i = 0; i < N; i++) { starts.push(total); total += WEIGHT[i] || 1; }
  var ALL = total + TAIL;

  /* ---------- layers ---------- */
  var L = [];
  function base(k) { return "media/film/s" + (k + 1) + "/"; }
  for (var k = 0; k < N; k++) {
    var el = document.createElement("div");
    el.className = "x-film__layer";
    var im = document.createElement("img");
    im.alt = ""; im.decoding = "async"; im.setAttribute("aria-hidden", "true");
    el.appendChild(im);
    var v = null;
    if (!still) {
      v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = "none";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
      v.setAttribute("disablepictureinpicture", ""); v.setAttribute("disableremoteplayback", "");
      v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
      el.appendChild(v);
      (function (layer, video) {
        video.addEventListener("playing", function () { layer.classList.add("is-playing"); });
        video.addEventListener("error", function () { layer.classList.remove("is-playing"); layer.dataset.err = "1"; });
      })(el, v);
    }
    stage.appendChild(el);
    L.push({ el: el, img: im, v: v, loaded: false, active: false });
  }
  function poster(k) {
    var l = L[k];
    if (l.img.getAttribute("src")) return;
    l.img.src = base(k) + kind + "/poster.webp";
    /* poster missing: borrow the neighbouring scene's poster rather than show an empty box */
    l.img.onerror = function () {
      l.el.dataset.noposter = "1";
      var n = k > 0 ? k - 1 : k + 1;
      if (l.img.dataset.borrowed || n >= N) return;
      l.img.dataset.borrowed = "1";
      l.img.src = base(n) + kind + "/poster.webp";
    };
  }
  function load(k) {
    if (k < 0 || k >= N) return;
    poster(k);
    var l = L[k];
    if (!l.v || l.loaded) return;
    l.loaded = true;
    l.v.preload = "auto";
    l.v.src = base(k) + kind + ".mp4";
  }
  function unload(k) {
    var l = L[k];
    if (!l.v || !l.loaded) return;
    l.loaded = false; l.active = false;
    l.v.pause(); l.v.removeAttribute("src"); l.v.load();
    l.el.classList.remove("is-playing");
  }
  function start(k) {
    var l = L[k];
    if (!l.v || l.active) return;
    l.active = true;
    load(k);
    try { l.v.currentTime = 0; } catch (e) {}
    var p = l.v.play();
    if (p && p.catch) p.catch(function () { /* autoplay refused: the poster stays */ });
  }
  function stop(k) {
    var l = L[k];
    if (!l.v || !l.active) return;
    l.active = false;
    l.v.pause();
  }
  /* Autoplay refused (some phones in low-power mode): retry on the first touch or click */
  function retry() {
    L.forEach(function (l) { if (l.active && l.v && l.v.paused && !l.v.ended) { var p = l.v.play(); if (p && p.catch) p.catch(function () {}); } });
  }
  window.addEventListener("touchend", retry, { passive: true });
  window.addEventListener("click", retry);

  /* ---------- timeline ---------- */
  function e(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
  function locate(x) {
    var half = T / 2;
    for (var j = 0; j < N - 1; j++) {
      var b = starts[j + 1];
      if (x > b - half && x < b + half) return { join: j, t: (x - (b - half)) / T };
    }
    var s = 0;
    for (var i = 0; i < N; i++) if (x >= starts[i]) s = i;
    return { scene: s };
  }
  function progress() {
    var r = film.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }

  var shownCap = -1, began = false, ticking = false, lastKey = "";
  function caption(c) {
    if (c === shownCap) return;
    shownCap = c;
    film.setAttribute("data-scene", String(c + 1));
    lines.forEach(function (l, i) { l.classList.toggle("is-on", i === c); });
  }
  function paint(on, under, t) {
    /* on: the scene on top; under: the scene below it during a curtain (or -1) */
    for (var k = 0; k < N; k++) {
      var s = L[k].el.style;
      if (k === on) {
        s.visibility = "visible"; s.zIndex = 2;
        s.clipPath = under >= 0 && t < 1 ? "inset(" + ((1 - e(t)) * 100).toFixed(2) + "% 0 0 0)" : "none";
        s.transform = "none"; s.filter = "none";
      } else if (k === under) {
        s.visibility = "visible"; s.zIndex = 1; s.clipPath = "none";
        s.transform = "scale(" + (1 - 0.06 * e(t)).toFixed(4) + ")";
        s.filter = "brightness(" + (1 - 0.45 * e(t)).toFixed(3) + ")";
      } else {
        s.visibility = "hidden"; s.clipPath = "none"; s.transform = "none"; s.filter = "none";
      }
    }
    if (under >= 0 && t > 0 && t < 1) {
      edge.style.opacity = "1";
      edge.style.top = ((1 - e(t)) * 100).toFixed(2) + "%";
    } else edge.style.opacity = "0";
  }
  function update() {
    ticking = false;
    var p = progress();
    film.style.setProperty("--p", p.toFixed(4));
    var x = Math.min(total, p * ALL);
    var at = locate(x);
    var cur = at.scene != null ? at.scene : (at.t < 0.5 ? at.join : at.join + 1);
    caption(cur);
    if (!began) return;
    var on, under = -1, t = 1;
    if (at.scene != null) on = at.scene;
    else if (still) on = cur;                 /* reduced motion / Save-Data: a cut at the middle of the curtain */
    else { on = at.join + 1; under = at.join; t = at.t; }
    var key = on + ":" + under + ":" + t.toFixed(3);
    if (key !== lastKey) { lastKey = key; paint(on, under, t); }
    /* what plays, what is kept, what is released */
    var keep = {}; keep[on] = 1; if (under >= 0) keep[under] = 1; keep[on + 1] = 1; keep[on - 1] = 1;
    for (var k = 0; k < N; k++) {
      if (k === on || k === under) { if (!still) start(k); else poster(k); }
      else stop(k);
      if (keep[k]) { if (still) poster(k); else load(k); }
      else unload(k);
    }
    film.setAttribute("data-pos", at.scene != null ? String(at.scene + 1) : "join" + (at.join + 1) + ":" + at.t.toFixed(2));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  function begin() { if (began) return; began = true; lastKey = ""; update(); }
  function observe(margin) {
    if (!("IntersectionObserver" in window)) { begin(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); begin(); }
    }, { rootMargin: margin + " 0px " + margin + " 0px" });
    io.observe(film);
  }
  function watch() { observe("60%"); }
  if (document.readyState === "complete") watch(); else window.addEventListener("load", watch);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();

  /* Pause everything when the tab is hidden or the film is off screen */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) L.forEach(function (l, k) { if (l.v) l.v.pause(); });
    else { L.forEach(function (l) { l.active = false; }); lastKey = ""; onScroll(); }
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (!vis) L.forEach(function (l) { if (l.v && l.active) { l.v.pause(); l.active = false; } });
      else { lastKey = ""; onScroll(); }
    }).observe(film);
  }

  /* Rotating across the rule switches files */
  if (wideMq.addEventListener) wideMq.addEventListener("change", function () {
    for (var k = 0; k < N; k++) { unload(k); L[k].img.removeAttribute("src"); }
    kind = wideMq.matches ? "d" : "m";
    film.classList.toggle("x-film--wide", kind === "d");
    lastKey = ""; onScroll();
  });

  window.GPD_FILM = {
    kind: function () { return kind; },
    loaded: function () { return L.map(function (l, k) { return l.loaded ? k + 1 : 0; }).filter(Boolean); },
    playing: function () { return L.map(function (l, k) { return l.v && !l.v.paused ? k + 1 : 0; }).filter(Boolean); },
    units: ALL
  };
})();
