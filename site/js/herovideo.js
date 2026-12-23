/* Hero background film. Plays for every visitor (no connection, data-saver or reduced-motion gating).
   The <video class="x-hero__vid"> is in the HTML (muted autoplay loop playsinline preload=auto) and an
   inline script right after it already gave it its src, so the download starts with the page.
   One file per device, picked with data-wide-query on #x-herofilm:
     landscape screens >= 760 px  -> data-landscape (16:9, media/hero-wide.mp4)
     everything else (phones...)  -> data-portrait  (9:16, media/hero-720.mp4)
   MP4 (H.264 Main, faststart) is used first: every Android phone decodes it in hardware. WebM (VP9) only
   when the browser cannot play H.264. The poster <picture> stays visible until the video fires 'playing',
   then the video fades in. If autoplay is refused, play() is retried on canplay and on the first touch,
   click, key or scroll. The film pauses only once it has played and the hero is scrolled away / tab hidden. */
(function () {
  "use strict";
  var box = document.getElementById("x-herofilm");
  if (!box) return;
  var hero = box.closest(".x-hero");
  var v = box.querySelector("video.x-hero__vid");
  var wideMq = window.matchMedia(box.getAttribute("data-wide-query") || "(min-width: 760px) and (min-aspect-ratio: 1/1)");
  var state = window.GPD_VID = window.GPD_VID || {};
  state.video = !!v; state.playing = false; state.reason = ""; state.firstFrameMs = 0;
  if (!v) return;

  function useWide() { return wideMq.matches && !!box.getAttribute("data-landscape"); }
  function pick() {
    var b = useWide() ? box.getAttribute("data-landscape") : box.getAttribute("data-portrait");
    var mp4 = v.canPlayType('video/mp4; codecs="avc1.4D401F"');
    var webm = v.canPlayType('video/webm; codecs="vp9"');
    return b + (mp4 || !webm ? ".mp4" : ".webm");
  }
  function layout() { hero.classList.toggle("x-hero--wide", useWide()); }   // the poster is picked by <picture>

  /* Keep the attributes as well as the properties: some Android builds read only one of them. */
  v.muted = true; v.defaultMuted = true; v.setAttribute("muted", "");
  v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.preload = "auto";

  function setSrc(force) {
    var want = pick();
    if (force || !v.getAttribute("src") || v.getAttribute("src") !== want) { v.src = want; v.load(); }
    state.src = v.getAttribute("src");
  }

  var playedOnce = false, offscreen = false, wantPause = false;
  function play() {
    if (document.hidden || (playedOnce && offscreen)) return;
    v.muted = true;
    var p;
    try { p = v.play(); } catch (e) { state.reason = "play-threw"; armRetry(); return; }
    if (p && p.catch) p.catch(function (e) { state.reason = "autoplay-" + ((e && e.name) || "rejected"); armRetry(); });
  }
  var armed = false;
  function armRetry() {
    if (armed) return;
    armed = true;
    var evs = ["touchstart", "pointerdown", "click", "keydown", "scroll"];
    function once() { evs.forEach(function (e) { window.removeEventListener(e, once, true); }); armed = false; play(); }
    evs.forEach(function (e) { window.addEventListener(e, once, { capture: true, passive: true }); });
  }

  function onPlaying() {
    if (!state.firstFrameMs) state.firstFrameMs = window.GPD_VID_T || Math.round(performance.now());
    state.playing = true; playedOnce = true; state.reason = "";
    v.classList.add("is-on");
  }
  v.addEventListener("playing", onPlaying);
  /* The inline script may already have started it before this file ran */
  if (!v.paused && v.readyState > 2) onPlaying();
  v.addEventListener("pause", function () { state.playing = false; });
  ["loadedmetadata", "loadeddata", "canplay", "canplaythrough"].forEach(function (e) {
    v.addEventListener(e, function () { if (v.paused && !wantPause) play(); });
  });
  v.addEventListener("error", function () {
    /* One fallback: the other container. The poster stays until something plays. */
    var s = v.getAttribute("src") || "";
    if (/\.mp4$/.test(s) && v.canPlayType('video/webm; codecs="vp9"')) { v.src = s.replace(/\.mp4$/, ".webm"); v.load(); play(); }
    else state.reason = "error";
  });
  /* Stalled on a slow line: nudge it again every few seconds until the first frame plays. */
  var nudge = setInterval(function () { if (playedOnce) { clearInterval(nudge); return; } if (v.paused) play(); }, 2500);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      offscreen = !es[es.length - 1].isIntersecting;
      if (!offscreen) { wantPause = false; play(); }
      else if (playedOnce) { wantPause = true; v.pause(); }      // never blocks the first play
    }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (playedOnce) { wantPause = true; v.pause(); } }
    else { wantPause = false; play(); }
  });
  wideMq.addEventListener && wideMq.addEventListener("change", function () {
    layout(); v.classList.remove("is-on"); setSrc(true); play();
  });

  layout();
  setSrc(false);
  play();
})();
