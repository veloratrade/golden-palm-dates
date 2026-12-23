/* Hero film for the mockups. Same rules as the main site:
   16:9 film on landscape screens >= 760 px, 9:16 everywhere else; MP4 first, WebM only if H.264 is missing;
   plays for every visitor (no reduced-motion or slow-connection poster mode); poster stays until 'playing'. */
(function () {
  "use strict";
  var box = document.querySelector("[data-herofilm]");
  if (!box) return;
  var v = box.querySelector("video");
  var mq = window.matchMedia("(min-width: 760px) and (min-aspect-ratio: 1/1)");
  var M = box.getAttribute("data-media") || "../../media/";
  function src() {
    var b = mq.matches ? "hero-wide" : "hero-720";
    var mp4 = v.canPlayType('video/mp4; codecs="avc1.4D401F"'), webm = v.canPlayType('video/webm; codecs="vp9"');
    return M + b + (mp4 || !webm ? ".mp4" : ".webm");
  }
  v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
  function set() { var s = src(); if (v.getAttribute("src") !== s) { v.src = s; v.load(); } play(); }
  function play() {
    var p; try { p = v.play(); } catch (e) { arm(); return; }
    if (p && p.catch) p.catch(arm);
  }
  var armed = false;
  function arm() {
    if (armed) return; armed = true;
    var ev = ["touchstart", "pointerdown", "click", "keydown", "scroll"];
    function once() { ev.forEach(function (e) { window.removeEventListener(e, once, true); }); armed = false; play(); }
    ev.forEach(function (e) { window.addEventListener(e, once, { capture: true, passive: true }); });
  }
  v.addEventListener("playing", function () { box.classList.add("is-playing"); });
  v.addEventListener("canplay", play);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) play(); });
  (mq.addEventListener ? mq.addEventListener("change", set) : mq.addListener(set));
  set();
})();
