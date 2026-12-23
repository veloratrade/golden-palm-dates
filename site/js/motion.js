/* Scroll motion for the sections below the film. No library: IntersectionObserver for the
   reveals (CSS transitions on opacity + translate), one rAF loop for the photo parallax and the
   export-steps line. Only things below the fold at load are hidden, so nothing flashes; nothing
   runs with prefers-reduced-motion. Transform/opacity only. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  var doc = document, root = doc.documentElement;
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  var vh = window.innerHeight;

  /* ---------- Reveals ---------- */
  // [selector, kind, stagger ms, group selector (stagger restarts per group)]
  var plan = [
    [".section .head > *", "rise", 90, ".head"],
    ["#collection .x-show__frame", "rise", 0],
    ["#collection .x-show__text > *", "rise", 90, ".x-show__text"],
    ["#buy .x-way", "rise", 120, ".x-ways"],
    ["#varieties .band", "soft", 0],
    ["#varieties .x-cat__label", "rise", 0],
    ["#varieties .x-var", "rise", 70, "ul"],
    ["#grades thead", "fade", 0],
    ["#grades tbody tr", "side", 110, "tbody"],
    ["#grades .fineprint", "fade", 0],
    ["#export .step", "step", 0],
    ["#packaging .band", "zoom", 0],
    ["#packaging .x-pack li", "side", 90, ".x-pack"],
    ["#packaging .aside", "rise", 0],
    ["#why .x-why > div", "rise", 80, ".x-why"],
    ["#quote .x-form", "rise", 0]
  ];
  var targets = [];
  plan.forEach(function (row) {
    var groups = new Map();
    $$(row[0]).forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.98) return;   // already on screen: leave it be
      var g = row[3] ? el.closest(row[3]) || el.parentNode : null;
      var i = g ? (groups.get(g) || 0) : 0;
      if (g) groups.set(g, i + 1);
      el.setAttribute("data-rv", row[1]);
      el.style.setProperty("--rvd", Math.min(i * (row[2] || 0), 700) + "ms");
      targets.push(el);
    });
  });

  function done(el) {
    // Drop the reveal attribute once settled, so hover tilts etc. get their own transitions back.
    el.removeAttribute("data-rv"); el.style.removeProperty("--rvd");
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      el.classList.add("is-rv");
      var ms = parseFloat(el.style.getPropertyValue("--rvd")) || 0;
      setTimeout(function () { done(el); }, ms + (el.getAttribute("data-rv") === "zoom" ? 2600 : 1200));
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.01 });
  targets.forEach(function (el) { io.observe(el); });

  /* ---------- Scroll-linked: parallax photos + export line ---------- */
  var par = $$(".x-par img, #collection .x-show__frame img").map(function (img) {
    img.classList.add("x-par__img"); return { el: img, box: img.parentNode, on: false, y: null };
  });
  var steps = doc.querySelector("#export .steps");
  var stepEls = steps ? $$(".step", steps) : [];
  var line = null, lineOn = false;
  if (steps) {
    steps.classList.add("x-steps--line");
    line = doc.createElement("span"); line.className = "x-steps__line"; line.setAttribute("aria-hidden", "true");
    line.innerHTML = '<span class="x-steps__fill"></span>';
    steps.insertBefore(line, steps.firstChild);
    stepEls.forEach(function (s) { var d = doc.createElement("span"); d.className = "x-steps__dot"; d.setAttribute("aria-hidden", "true"); var n = s.querySelector(".step__num"); (n ? n.parentNode : s).insertBefore(d, n || null); });
  }
  var fill = line && line.firstChild;

  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      par.forEach(function (p) { if (p.box === e.target) p.on = e.isIntersecting; });
      if (steps && e.target === steps) lineOn = e.isIntersecting;
    });
    kick();
  }, { rootMargin: "20% 0px 20% 0px" });
  par.forEach(function (p) { watch.observe(p.box); });
  if (steps) watch.observe(steps);

  var ticking = false;
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    par.forEach(function (p) {
      if (!p.on) return;
      var r = p.box.getBoundingClientRect();
      // -1 when the photo enters at the bottom, +1 when it leaves at the top
      var t = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
      t = Math.max(-1, Math.min(1, t));
      var y = (t * r.height * 0.05).toFixed(1);
      if (y !== p.y) { p.y = y; p.el.style.transform = "translate3d(0," + y + "px,0) scale(1.12)"; }
    });
    if (steps && lineOn) {
      var sr = steps.getBoundingClientRect();
      var head = vh * 0.62 - sr.top;                       // where the "pen" is, in steps coordinates
      var prog = Math.max(0, Math.min(1, head / sr.height));
      fill.style.transform = "scaleY(" + prog.toFixed(4) + ")";
      stepEls.forEach(function (s) {
        var lit = s.getBoundingClientRect().top - sr.top + 34 <= head;
        if (lit && !s.classList.contains("is-lit-step")) {
          s.classList.add("is-lit-step");
        }
      });
    }
  }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", function () { vh = window.innerHeight; kick(); }, { passive: true });
  kick();
  window.GPD_MOTION = { targets: targets.length, parallax: par.length, steps: stepEls.length };
})();
