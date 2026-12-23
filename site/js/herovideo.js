/* Hero background film.
   The poster image is in the HTML (it is the phone LCP). The <video> is only created after the
   load event, when the browser is idle, and only when motion is welcome and the connection is not
   slow or in data-saver mode. Sources come from data attributes on #x-herofilm:
     data-portrait="media/hero-720"   -> hero-720.webm (VP9), hero-720.mp4 (H.264)
     data-landscape="media/hero-wide" -> 16:9 film for screens matching data-wide-query
   (landscape and >= 760 px). Only the matching film is downloaded; on rotation it switches. */
(function () {
  "use strict";
  var box = document.getElementById("x-herofilm");
  if (!box) return;
  var hero = box.closest(".x-hero");
  var reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wideMq = window.matchMedia(box.getAttribute("data-wide-query") || "(min-width: 760px) and (min-aspect-ratio: 1/1)");
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
  var state = { video: false, reason: "", playing: false, src: "" };
  window.GPD_VID = state;

  function landscape() { return (box.getAttribute("data-landscape") || "").trim(); }
  function useWide() { return !!landscape() && wideMq.matches; }
  function base() { return useWide() ? landscape() : box.getAttribute("data-portrait"); }
  function slowNet() {
    if (conn.saveData) return "save-data";
    if (/(^|-)2g$|^3g$/.test(conn.effectiveType || "")) return "slow-" + conn.effectiveType;
    if (conn.downlink && conn.downlink < 2) return "slow-downlink";   // e.g. "slow 4G" (~1.5 Mbps): poster only
    return "";
  }
  function layout() {
    hero.classList.toggle("x-hero--wide", useWide());   // the poster itself is picked by <picture> media queries
  }

  var v = null, visible = true;
  function play() { if (!v || !visible || document.hidden) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function pause() { if (v) v.pause(); }

  function setSources() {
    var b = base();
    while (v.firstChild) v.removeChild(v.firstChild);
    [["webm", 'video/webm; codecs="vp9"'], ["mp4", 'video/mp4; codecs="avc1.640028"']].forEach(function (t) {
      var s = document.createElement("source"); s.src = b + "." + t[0]; s.type = t[1]; v.appendChild(s);
    });
    state.src = b;
  }

  function start() {
    var why = reduceMq.matches ? "reduced-motion" : slowNet();
    if (why) { state.reason = why; box.classList.add("is-still"); return; }
    v = document.createElement("video");
    v.className = "x-hero__vid";
    v.muted = true; v.defaultMuted = true; v.setAttribute("muted", "");
    v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    v.preload = "auto"; v.disablePictureInPicture = true; v.setAttribute("disableremoteplayback", "");
    v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
    setSources();
    v.addEventListener("playing", function () { state.playing = true; v.classList.add("is-on"); });
    v.addEventListener("pause", function () { state.playing = false; });
    v.addEventListener("error", function () { state.reason = "error"; box.classList.add("is-still"); }, true);
    box.appendChild(v);
    state.video = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? play() : pause(); }).observe(hero);
    }
    document.addEventListener("visibilitychange", function () { document.hidden ? pause() : play(); });
    reduceMq.addEventListener && reduceMq.addEventListener("change", function () { if (reduceMq.matches) { pause(); v.classList.remove("is-on"); } else { play(); } });
    if (landscape()) wideMq.addEventListener && wideMq.addEventListener("change", function () { layout(); v.classList.remove("is-on"); setSources(); v.load(); play(); });
    play();
  }

  layout();
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(start, { timeout: 1500 }); }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
})();
