/* Smooth wheel scrolling for mouse and trackpad (desktop only).
   The page glides to where the wheel sends it instead of stepping, which is what makes the scroll film feel
   like one camera move. Touch screens keep their own native momentum; reduced motion keeps native scrolling.
   Wheel events inside anything that scrolls on its own (the 3D dialog, the variety rail) are left alone. */
(function () {
  "use strict";
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var root = document.scrollingElement || document.documentElement;
  var y = window.scrollY, goal = y, raf = 0, last = 0, mine = false;
  function max() { return root.scrollHeight - window.innerHeight; }
  function ownScroller(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.tagName === "DIALOG") return true;
      var cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    y += (goal - y) * (1 - Math.exp(-dt * 11));
    if (Math.abs(goal - y) < 0.5) y = goal;
    mine = true; window.scrollTo({ top: y, behavior: "instant" });
    if (y !== goal) raf = requestAnimationFrame(tick); else last = 0;
  }
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.defaultPrevented || document.documentElement.classList.contains("vx-open")) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (ownScroller(e.target)) return;
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    if (!raf) { y = window.scrollY; goal = y; }
    goal = Math.max(0, Math.min(max(), goal + d));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
  /* keyboard, scrollbar, anchor links: follow them */
  window.addEventListener("scroll", function () {
    if (mine) { mine = false; return; }
    if (!raf) { y = goal = window.scrollY; }
  }, { passive: true });
})();
