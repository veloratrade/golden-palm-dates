/* Scroll film: seven uncut clips, grove to showroom, driven only by the scroll.

   Nothing moves unless you scroll. The scroll position is the camera: each clip is scrubbed (currentTime) at its
   full 24 fps and original quality, backwards when you scroll up, and stops when you stop. The position glides
   a little behind the scroll so a wheel notch never makes the picture jump.

   Joins pass through light. Almost every clip has the sun or a strong glow; tools/build-film-seq.py measured the
   brightest point of each clip's first and last frame (window.GPD_SCENES: in / out, desktop d and phone m).
   At a join the outgoing clip zooms into its last light, the next clip starts zoomed into its first light on the
   same spot of the screen and opens out from it, with a short bloom while the two lights overlap. Both clips run
   whole: the outgoing clip finishes before it is deep in the zoom, the next one starts as it opens.

   Files: media/film/c<N>/{d,m}.mp4 (1280x720 landscape screens >= 760 px; 540x960 phones), posters
   c<N>/{d,m}/poster.webp. Only the clip on screen and its neighbours are loaded; the rest are released. A clip shows
   its poster until its video has a frame (a missing poster borrows the neighbour's). Save-Data / 2G and reduced
   motion: posters only, swapped at the middle of each join, no zoom. Older players: js/film-frames.js (unused). */
(function () {
  "use strict";
  var film = document.getElementById("scroll-film");
  var SCN = window.GPD_SCENES;
  if (!film || !SCN || !SCN.length) return;

  var N = SCN.length;
  var WEIGHT = [1, 1.05, 1.2, 0.9, 0.95, 0.9, 0.85];
  var T = 0.45;     /* join length, units */
  var TAIL = 0.25;  /* hold at the end */
  var Z = 3;        /* zoom into the light */
  /* Joins whose subject carries across are aimed at the subject, not the sun (the sun sits high in these
     frames, so aiming at it made the camera rise to the sky and drop back down):
     1 grove -> ripe dates: the frames already match, a straight push from bunch to bunch.
     2 ripe dates -> varieties: into the last close-up date, out of the dates in the middle bowl. */
  var JOINS = {
    0: { z: 1.7, bloom: 0.12, d: { out: [0.48, 0.45], in: [0.47, 0.42] }, m: { out: [0.45, 0.45], in: [0.5, 0.4] } },
    1: { z: 3, bloom: 0.2, d: { out: [0.62, 0.38], in: [0.6, 0.36] }, m: { out: [0.48, 0.45], in: [0.68, 0.45] } }
  };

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
  function base(k) { return "media/film/c" + (k + 1) + "/"; }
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
    }
    stage.appendChild(el);
    L.push({ el: el, img: im, v: v, loaded: false, ready: false, want: 0 });
  }
  L.forEach(function (l) {
    if (!l.v) return;
    l.v.addEventListener("loadeddata", function () {
      /* some mobile browsers paint nothing for a video that never played: play a frame, pause */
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
  function clamp(x) { return Math.min(1, Math.max(0, x)); }
  function sm(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  function easeIn(t) { t = clamp(t); return t * t * t; }
  function easeOut(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
  function bell(t) { return Math.sin(Math.PI * clamp(t)); }
  /* clip k's own time: starts as it opens out of the light, ends just after the next join begins */
  function local(k, x) {
    var a = k === 0 ? 0 : starts[k];
    var b = k === N - 1 ? total : starts[k + 1] - 0.3 * T;
    return clamp((x - a) / (b - a));
  }
  function locate(x) {
    for (var j = 0; j < N - 1; j++) {
      var m = starts[j + 1];
      if (x > m - T / 2 && x < m + T / 2) return { join: j, t: (x - (m - T / 2)) / T };
    }
    var s = 0;
    for (var i = 0; i < N; i++) if (x >= starts[i]) s = i;
    return { clip: s };
  }
  function target() {
    var r = film.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = span > 0 ? clamp(-r.top / span) : 0;
    return Math.min(total, p * ALL);
  }

  var shownCap = -1, began = false, pos = -1, raf = 0, last = 0;
  function caption(clip, u) {
    var caps = SCN[clip].caps || [clip];
    var c = caps[Math.min(caps.length - 1, Math.max(0, Math.floor((u - 0.06) * caps.length)))];
    if (c === shownCap) return;
    shownCap = c;
    film.setAttribute("data-scene", String(c + 1));
    lines.forEach(function (l, i) { l.classList.toggle("is-on", i === c); });
  }
  function focus(k, which, j) {
    var o = JOINS[j] && JOINS[j][kind];
    var f = (o && o[which]) || (SCN[k][kind] || {})[which] || [0.5, 0.4];
    /* a light on the very edge would make a lopsided zoom: keep the anchor a little inside the frame */
    return [Math.min(0.85, Math.max(0.15, f[0])), Math.min(0.85, Math.max(0.12, f[1]))];
  }
  function set(k, vis, z, origin, tx, ty, scale, blur, bright, op) {
    var s = L[k].el.style;
    s.visibility = vis ? "visible" : "hidden";
    if (!vis) return;
    s.zIndex = z;
    s.transformOrigin = (origin[0] * 100).toFixed(2) + "% " + (origin[1] * 100).toFixed(2) + "%";
    s.transform = scale === 1 && !tx && !ty ? "none"
      : "translate(" + (tx * 100).toFixed(3) + "%," + (ty * 100).toFixed(3) + "%) scale(" + scale.toFixed(4) + ")";
    var f = "";
    if (blur > 0.05) f += "blur(" + blur.toFixed(2) + "px) ";
    if (bright > 1.005) f += "brightness(" + bright.toFixed(3) + ")";
    s.filter = f || "none";
    s.opacity = op >= 0.999 ? "1" : op.toFixed(3);
  }
  function cover(t, f, sc) { return Math.min(f * sc - f, Math.max(1 - f - (1 - f) * sc, t)); }
  function render(x) {
    var at = locate(x);
    var clip = at.clip != null ? at.clip : (at.t < 0.5 ? at.join : at.join + 1);
    caption(clip, local(clip, x));
    film.style.setProperty("--p", (x / total).toFixed(4));
    film.setAttribute("data-pos", at.clip != null ? String(at.clip + 1) : "join" + (at.join + 1) + ":" + at.t.toFixed(2));
    var a = -1, b = -1;
    if (at.clip != null || still) a = clip;
    else { a = at.join; b = at.join + 1; }
    var B = kind === "d" ? 5 : 3;
    for (var k = 0; k < N; k++) {
      if (k === a && b < 0) { set(k, true, 1, [0.5, 0.5], 0, 0, 1, 0, 1, 1); continue; }
      if (b < 0 || (k !== a && k !== b)) { set(k, false); continue; }
      var t = at.t, fo = focus(a, "out", at.join), fi = focus(b, "in", at.join);
      var J = JOINS[at.join] || {}, Zj = J.z || Z, BL = J.bloom != null ? J.bloom : 0.45;
      if (k === a) {
        /* outgoing: dives into its last light */
        var zi = sm(t / 0.6);
        set(k, true, 1, fo, 0, 0, 1 + (Zj - 1) * zi, B * sm((t - 0.3) / 0.4), 1 + BL * bell((t - 0.2) / 0.6), 1);
      } else {
        /* incoming: starts deep in its first light, placed on the outgoing light, opens out */
        var n = easeOut((t - 0.38) / 0.62);
        var op = sm((t - 0.36) / 0.26);
        var sc = Zj - (Zj - 1) * n;
        /* never let the shifted layer uncover the screen edge */
        var tx = cover((fo[0] - fi[0]) * (1 - n), fi[0], sc), ty = cover((fo[1] - fi[1]) * (1 - n), fi[1], sc);
        set(k, true, 2, fi, tx, ty, sc,
            B * (1 - sm((t - 0.4) / 0.35)), 1 + BL * bell((t - 0.2) / 0.6) * (1 - n), op);
      }
    }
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
    else pos += (goal - pos) * (1 - Math.exp(-dt * 10));
    if (Math.abs(goal - pos) < 0.0003) pos = goal;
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
  caption(0, 0);

  if (wideMq.addEventListener) wideMq.addEventListener("change", function () {
    for (var k = 0; k < N; k++) { unload(k); L[k].img.removeAttribute("src"); delete L[k].img.dataset.borrowed; }
    kind = wideMq.matches ? "d" : "m";
    film.classList.toggle("x-film--wide", kind === "d");
    pos = -1; kick();
  });

  window.GPD_FILM = {
    kind: function () { return kind; },
    loaded: function () { return L.map(function (l, k) { return l.loaded ? k + 1 : 0; }).filter(Boolean); },
    playing: function () { return L.map(function (l, k) { return l.v && !l.v.paused ? k + 1 : 0; }).filter(Boolean); },
    times: function () { return L.map(function (l) { return l.v && l.ready ? +l.v.currentTime.toFixed(2) : null; }); },
    units: ALL, weights: WEIGHT, join: T
  };
})();
