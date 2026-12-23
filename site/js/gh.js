/* Dark hero: load sequence, variety rail arrows, card tilt and tap pulse.
   Opening the 3D view is done by mockups/shared/explorer.js (any [data-variety] element). */
(function () {
  "use strict";
  var hero = document.querySelector(".gh");
  if (!hero) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* One entrance on load, once the photo is in (or after 1.2 s) */
  var img = hero.querySelector(".gh__bg img"), went = false;
  function go() { if (went) return; went = true; requestAnimationFrame(function () { hero.classList.add("is-in"); }); }
  if (!img || img.complete) go(); else { img.addEventListener("load", go); img.addEventListener("error", go); }
  setTimeout(go, 1200);

  /* Rail arrows */
  var track = hero.querySelector(".gh__track");
  var prev = hero.querySelector(".gh__nav--prev"), next = hero.querySelector(".gh__nav--next");
  function rtl() { return document.documentElement.dir === "rtl"; }
  function step(d) {
    var card = track.querySelector("li");
    var w = card ? card.getBoundingClientRect().width + 18 : 260;
    track.scrollBy({ left: (rtl() ? -d : d) * w, behavior: reduce ? "auto" : "smooth" });
  }
  function edges() {
    if (!prev || !next) return;
    var max = track.scrollWidth - track.clientWidth;
    var x = Math.abs(track.scrollLeft);
    prev.disabled = x < 4; next.disabled = x > max - 4;
  }
  if (track && prev && next) {
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    track.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", edges);
    edges();
  }

  /* Card tilt follows the pointer; a tap gives a short pulse before the 3D view opens */
  hero.querySelectorAll(".gh-card").forEach(function (c) {
    if (!reduce) {
      c.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = c.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty("--ry", (px * 10).toFixed(2) + "deg");
        c.style.setProperty("--rx", (-py * 8).toFixed(2) + "deg");
      });
      c.addEventListener("pointerleave", function () { c.style.removeProperty("--ry"); c.style.removeProperty("--rx"); });
      c.addEventListener("pointerdown", function () {
        c.classList.remove("is-tap"); void c.offsetWidth; c.classList.add("is-tap");
      });
    }
  });
})();
