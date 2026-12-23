/* Scroll film, eight scenes: grove, ripe dates, three varieties, packaging, port, aircraft, trade map, showroom.

   Nothing moves unless you scroll. The scroll position is the camera: each scene's video is scrubbed
   (currentTime) from the scroll, at its full 24 fps and original quality, and stops the moment you stop.
   Scrolling back plays it backwards. The position is smoothed (a short ease toward where you scrolled),
   so a flick of the wheel glides instead of jumping.

   Scenes overlap at each join: both keep moving while the outgoing one pushes forward (scales up and
   softens) and the next one settles in from slightly closer, fading up over it. It reads as one camera
   move from shot to shot; there is no wipe, frame or line between them.

   Files: media/film/sN/d.mp4 (1280x720, landscape screens >= 760 px) and m.mp4 (540x960, phones), built by
   tools/build-film-video.py with a keyframe every 6 frames so seeking is instant. Only the scene on screen and
   its neighbours are loaded; the rest are released. Each scene shows its poster until its video has a frame,
   so a slow network or a missing file never leaves an empty box (a missing poster borrows the neighbour's).
   Save-Data / 2G and reduced motion: posters only, swapped at the middle of each join.
   (Earlier players kept, unused: js/film-frames.js.) */
(function () {
  "use strict";
  var film = document.getElementById("scroll-film");
  var SCN = window.GPD_SCENES;
  if (!film || !SCN || !SCN.length) return;

  var N = SCN.length;
  var WEIGHT = [1.05, 1.1, 0.8, 0.75, 0.95, 1, 0.95, 0.95];
  var T = 0.5;       /* join length in units */
  var TAIL = 0.35;   /* hold at the end */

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
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = "none"; v.loop = false;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
      v.setAttribute("disablepictureinpicture", ""); v.setAttribute("disableremoteplayback", "");
      v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
      el.appendChild(v);
    }
    stage.appendChild(el);
    L.push({ el: el, img: im, v: v, loaded: false, ready: false, want: 0 });
  }
  L.forEach(function (l, k) {
    if (!l.v) return;
    l.v.addEventListener("loadeddata", function () {
      /* Some mobile browsers paint nothing for a never-played video: play one frame, pause */
      var p = l.v.play();
      var done = function () { l.v.pause(); l.ready = true; l.el.classList.add("is-ready"); seek(l); };
      if (p && p.then) p.then(done, done); else done();
    });
    l.v.addEventListener("seeked", function () { seek(l); });
    l.v.addEventListener("error", function () { l.ready = false; l.el.classList.remove("is-ready"); l.el.dataset.err = "1"; });
  });
  function seek(l) {
    if (!l.v || !l.ready || l.v.seeking) return;
    var d = l.v.duration || 0;
    var t = Math.min(Math.max(l.want * d, 0), Math.max(0, d - 0.04));
    if (Math.abs(l.v.currentTime - t) > 0.02) { try { l.v.currentTime = t; } catch (e) {} }
  }
  function poster(k) {
    var l = L[k];
    if (l.img.getAttribute("src")) return;
    l.img.src = base(k) + kind + "/poster.webp";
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
    l.loaded = false; l.ready = false;
    l.v.pause(); l.v.removeAttribute("src"); l.v.load();
    l.el.classList.remove("is-ready");
  }

  /* ---------- timeline ---------- */
  function e(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
  /* where scene k's own clip is at position x: it runs from half a join before its start to half a join after its end */
  function local(k, x) {
    var a = k === 0 ? 0 : starts[k] - T / 2;
    var b = k === N - 1 ? total : starts[k] + (WEIGHT[k] || 1) + T / 2;
    return Math.min(1, Math.max(0, (x - a) / (b - a)));
  }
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
  function target() {
    var r = film.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    return Math.min(total, p * ALL);
  }

  var shownCap = -1, began = false, pos = -1, raf = 0, last = 0, lastKey = "";
  var desk = kind === "d";
  function caption(c) {
    if (c === shownCap) return;
    shownCap = c;
    film.setAttribute("data-scene", String(c + 1));
    lines.forEach(function (l, i) { l.classList.toggle("is-on", i === c); });
  }
  function style(k, vis, z, scale, blur, op) {
    var s = L[k].el.style;
    s.visibility = vis ? "visible" : "hidden";
    if (!vis) return;
    s.zIndex = z;
    s.transform = scale === 1 ? "none" : "scale(" + scale.toFixed(4) + ")";
    s.filter = blur > 0.05 ? "blur(" + blur.toFixed(2) + "px)" : "none";
    s.opacity = op >= 0.999 ? "1" : op.toFixed(3);
  }
  function render(x) {
    var at = locate(x);
    var cur = at.scene != null ? at.scene : (at.t < 0.5 ? at.join : at.join + 1);
    caption(cur);
    film.style.setProperty("--p", (x / total).toFixed(4));
    film.setAttribute("data-pos", at.scene != null ? String(at.scene + 1) : "join" + (at.join + 1) + ":" + at.t.toFixed(2));
    var a = -1, b = -1, t = 0;
    if (at.scene != null) a = at.scene;
    else if (still) a = cur;
    else { a = at.join; b = at.join + 1; t = at.t; }
    var B = desk ? 10 : 6;   /* blur in px at the height of a join */
    for (var k = 0; k < N; k++) {
      if (k === a && b < 0) style(k, true, 1, 1, 0, 1);
      else if (k === a) {
        /* outgoing: keeps moving, pushes forward and softens */
        var o = e(t);
        style(k, true, 1, 1 + 0.32 * o, B * o, 1);
      } else if (k === b) {
        /* incoming: settles from slightly closer, sharpens, fades up over the outgoing scene */
        var n = e(t);
        style(k, true, 2, 1.16 - 0.16 * n, B * (1 - n) * 0.9, e(Math.min(1, t * 1.25)));
      } else style(k, false);
    }
    /* scrub what is visible; keep neighbours loaded, release the rest */
    var keep = {};
    (b >= 0 ? [a - 1, a, a + 1, b, b + 1] : [a - 1, a, a + 1]).forEach(function (k) { if (k >= 0 && k < N) keep[k] = 1; });
    for (var m = 0; m < N; m++) {
      if (keep[m]) { if (still) poster(m); else load(m); } else unload(m);
      if (m === a || m === b) { L[m].want = local(m, x); seek(L[m]); }
    }
  }
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    var goal = target();
    if (pos < 0 || still) pos = goal;
    else pos += (goal - pos) * (1 - Math.exp(-dt * 9));
    if (Math.abs(goal - pos) < 0.0004) pos = goal;
    render(pos);
    if (pos !== goal) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (began && !raf) raf = requestAnimationFrame(frame); }

  function begin() { if (began) return; began = true; kick(); }
  function watch() {
    if (!("IntersectionObserver" in window)) { begin(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); begin(); }
    }, { rootMargin: "60% 0px 60% 0px" });
    io.observe(film);
  }
  if (document.readyState === "complete") watch(); else window.addEventListener("load", watch);
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  caption(0);

  if (wideMq.addEventListener) wideMq.addEventListener("change", function () {
    for (var k = 0; k < N; k++) { unload(k); L[k].img.removeAttribute("src"); delete L[k].img.dataset.borrowed; }
    kind = wideMq.matches ? "d" : "m"; desk = kind === "d";
    film.classList.toggle("x-film--wide", desk);
    pos = -1; kick();
  });

  window.GPD_FILM = {
    kind: function () { return kind; },
    loaded: function () { return L.map(function (l, k) { return l.loaded ? k + 1 : 0; }).filter(Boolean); },
    playing: function () { return L.map(function (l, k) { return l.v && !l.v.paused ? k + 1 : 0; }).filter(Boolean); },
    times: function () { return L.map(function (l) { return l.v && l.ready ? +l.v.currentTime.toFixed(2) : null; }); },
    units: ALL
  };
})();
