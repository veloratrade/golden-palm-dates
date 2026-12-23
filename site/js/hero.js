/* Hero load sequence: once the poster is in, the copy comes in line by line, then the gold sweep.
   (The three.js medallion and orbiting dates were removed in Dec 2026 at the owner's request;
   the hero is now the film, the stamp, the headline and the actions.) */
(function () {
  var root = document.documentElement;
  var hero = document.getElementById("hero");
  if (!hero) return;
  var started = false;
  function go() {
    if (started) return;
    started = true;
    requestAnimationFrame(function () { root.classList.add("x-ready"); hero.classList.add("is-in"); });
  }
  var bg = hero.querySelector(".x-hero__poster");
  if (!bg || bg.complete) go(); else { bg.addEventListener("load", go); bg.addEventListener("error", go); }
  setTimeout(go, 1200);
})();
