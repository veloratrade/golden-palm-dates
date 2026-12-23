/* The three variety cards in the hero open in place.

   Click a card (Mazafati, Piarom, Zahedi): that card's own picture grows out of the card to fill the screen,
   then the camera keeps going into the dates as you scroll, swipe or drag. Nothing moves unless you do; scroll
   back and it comes back. The details sit beside the picture, with Quote and the two other varieties (they
   cross over in place). Close (or Esc) shrinks the picture back into its card. No new section on the page.

   Media per variety, best first:
     media/varieties/<key>/d.mp4 (landscape) and m.mp4 (phone): a real video continuing from the card, scrubbed by
       the same scroll gesture (frame-accurate seeking: keyframe every 6 frames). Not supplied yet.
     media/hero2/wide-<key>.webp: the card's photograph widened to 16:9 (generated from the card image). The
       camera push is a zoom into it until the video exists.
   Reduced motion: no grow animation (fade), the push still follows the gesture. */
(function () {
  "use strict";
  var hero = document.querySelector(".gh");
  if (!hero) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var V = {
    mazafati: { fa: "مضافتی", en: "Mazafati", form: "Mazafati", reg: "بم، کرمان", regEn: "Bam, Kerman", type: "نرم (رطب)", typeEn: "Soft (rutab)",
      d: "تیره، نرم و پرآب با پوست نازک؛ پرفروش‌ترین رقم برای خوردن تازه.", dEn: "Dark, soft and moist with a thin skin; the best-selling variety for eating fresh.",
      focus: [0.5, 0.52] },
    piarom: { fa: "پیارم", en: "Piarom", form: "Piarom", reg: "حاجی‌آباد، هرمزگان", regEn: "Hajiabad, Hormozgan", type: "نیمه‌خشک", typeEn: "Semi-dry",
      d: "کشیده و تیره با پوست نازک و طعم شکلاتی؛ از گران‌ترین ارقام ایرانی.", dEn: "Long and dark with a thin skin and a chocolatey taste; one of the most valued Iranian varieties.",
      focus: [0.5, 0.48] },
    zahedi: { fa: "زاهدی", en: "Zahedi", form: "Zahedi", reg: "فارس و بوشهر", regEn: "Fars and Bushehr", type: "خشک", typeEn: "Dry",
      d: "طلایی و سفت با ماندگاری بالا؛ برای شیره، خمیر خرما و فرآوری.", dEn: "Golden and firm and keeps well; for syrup, date paste and processing.",
      focus: [0.5, 0.55] }
  };
  var KEYS = ["mazafati", "piarom", "zahedi"];
  function bi(f, e) { return '<span data-l="fa">' + f + '</span><span data-l="en">' + e + "</span>"; }
  function phone() { return window.matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)").matches; }

  /* ---------- overlay (built once, on first open) ---------- */
  var cx, media, img, vid, info, bar, hint, closeBtn, others, cta;
  function build() {
    cx = document.createElement("div");
    cx.className = "cx"; cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.hidden = true;
    cx.innerHTML =
      '<div class="cx__media"><img class="cx__card" alt="" decoding="async"/><img class="cx__img" alt="" decoding="async"/>' +
      '<video class="cx__vid" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video></div>' +
      '<div class="cx__shade" aria-hidden="true"></div>' +
      '<button class="cx__close" type="button">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '<span class="cx__sr">' + bi("بستن", "Close") + "</span></button>" +
      '<div class="cx__info"><p class="cx__type"></p><h2 class="cx__name"></h2><p class="cx__reg"></p><p class="cx__desc"></p>' +
      '<a class="cx__cta" href="#quote"></a><div class="cx__others"></div></div>' +
      '<p class="cx__hint" aria-hidden="true">' + bi("برای نزدیک‌تر شدن اسکرول کنید", "Scroll to move closer") + "</p>" +
      '<div class="cx__bar" aria-hidden="true"><span></span></div>';
    document.body.appendChild(cx);
    media = cx.querySelector(".cx__media"); img = cx.querySelector(".cx__img"); vid = cx.querySelector(".cx__vid");
    info = cx.querySelector(".cx__info"); bar = cx.querySelector(".cx__bar span"); hint = cx.querySelector(".cx__hint");
    closeBtn = cx.querySelector(".cx__close"); others = cx.querySelector(".cx__others"); cta = cx.querySelector(".cx__cta");
    closeBtn.addEventListener("click", close);
    cta.addEventListener("click", function () {
      var v = cta.getAttribute("data-form-variety");
      var box = document.querySelector('#f-varieties input[value="' + v + '"]');
      if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event("change", { bubbles: true })); }
      close(true);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) close(); });
    /* the gesture: wheel, touch drag, mouse drag, arrow keys */
    cx.addEventListener("wheel", function (e) { if (!open) return; e.preventDefault(); nudge(e.deltaY * (e.deltaMode === 1 ? 0.03 : 0.0009)); }, { passive: false });
    var ty = null;
    cx.addEventListener("touchstart", function (e) { if (e.target.closest(".cx__info")) { ty = null; return; } ty = e.touches[0].clientY; }, { passive: true });
    cx.addEventListener("touchmove", function (e) {
      if (ty == null) return; e.preventDefault();
      var y = e.touches[0].clientY; nudge((ty - y) * 0.0022); ty = y;
    }, { passive: false });
    cx.addEventListener("touchend", function () { ty = null; });
    var my = null;
    media.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") { my = e.clientY; media.setPointerCapture(e.pointerId); } });
    media.addEventListener("pointermove", function (e) { if (my != null) { nudge((my - e.clientY) * 0.002); my = e.clientY; } });
    media.addEventListener("pointerup", function () { my = null; });
    cx.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "PageDown") { nudge(0.08); e.preventDefault(); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { nudge(-0.08); e.preventDefault(); }
    });
    vid.addEventListener("loadeddata", function () {
      var p = vid.play(); var done = function () { vid.pause(); hasVid = true; cx.classList.add("cx--video"); seek(); };
      if (p && p.then) p.then(done, done); else done();
    });
    vid.addEventListener("error", function () { hasVid = false; cx.classList.remove("cx--video"); });
    vid.addEventListener("seeked", seek);
    window.addEventListener("resize", function () { if (open) layout(); });
  }

  /* ---------- state ---------- */
  var open = false, key = null, card = null, goal = 0, pos = 0, raf = 0, last = 0, hasVid = false, lastFocus = null;
  function nudge(d) { goal = Math.max(0, Math.min(1, goal + d)); if (!raf) raf = requestAnimationFrame(tick); hint.classList.add("is-gone"); }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now;
    pos += (goal - pos) * (1 - Math.exp(-dt * 9));
    if (Math.abs(goal - pos) < 0.0005) pos = goal;
    draw();
    if (pos !== goal) raf = requestAnimationFrame(tick); else last = 0;
  }
  function seek() {
    if (!hasVid || vid.seeking) return;
    var d = vid.duration || 0, t = Math.min(Math.max(pos * d, 0), Math.max(0, d - 0.04));
    if (Math.abs(vid.currentTime - t) > 0.02) { try { vid.currentTime = t; } catch (e) {} }
  }
  /* push into the dates: from where the card framed them to a close look */
  function draw() {
    var v = V[key], s0 = phone() ? 1.15 : 1.5, s1 = phone() ? 2.1 : 2.4;
    var e = pos * pos * (3 - 2 * pos), s = s0 + (s1 - s0) * e;
    img.style.transformOrigin = (v.focus[0] * 100) + "% " + (v.focus[1] * 100) + "%";
    img.style.transform = "scale(" + s.toFixed(4) + ")";
    bar.style.transform = "scaleX(" + pos.toFixed(4) + ")";
    if (hasVid) seek();
  }

  function rectOf(el) { var r = el.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; }
  function place(r, radius) {
    media.style.left = r.l + "px"; media.style.top = r.t + "px"; media.style.width = r.w + "px"; media.style.height = r.h + "px";
    media.style.borderRadius = radius;
  }
  function layout() { place({ l: 0, t: 0, w: window.innerWidth, h: window.innerHeight }, "0px"); draw(); }

  function fill(k) {
    var v = V[k];
    key = k;
    cx.setAttribute("aria-label", v.fa + " / " + v.en);
    cx.querySelector(".cx__type").innerHTML = bi(v.type, v.typeEn);
    cx.querySelector(".cx__name").innerHTML = bi(v.fa, v.en);
    cx.querySelector(".cx__reg").innerHTML = bi(v.reg, v.regEn);
    cx.querySelector(".cx__desc").innerHTML = bi(v.d, v.dEn);
    cta.innerHTML = bi("درخواست قیمت " + v.fa, "Quote for " + v.en);
    cta.setAttribute("data-form-variety", v.form);
    others.innerHTML = "";
    KEYS.forEach(function (j) {
      if (j === k) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "cx__chip";
      b.innerHTML = '<img src="media/hero2/var-' + j + '.webp" alt="" width="40" height="40"/>' + bi(V[j].fa, V[j].en);
      b.addEventListener("click", function () { swap(j); });
      others.appendChild(b);
    });
    img.src = "media/hero2/wide-" + k + ".webp";
    cx.querySelector(".cx__card").src = "media/hero2/var-" + k + ".webp";
    hasVid = false; cx.classList.remove("cx--video");
    vid.src = "media/varieties/" + k + "/" + (phone() ? "m" : "d") + ".mp4";
  }

  function openCard(btn) {
    if (!cx) build();
    var k = btn.getAttribute("data-variety");
    if (!V[k]) return;
    lastFocus = btn; card = btn;
    fill(k);
    goal = pos = 0; draw();
    open = true;
    cx.hidden = false;
    document.documentElement.classList.add("cx-open");
    cx.classList.remove("is-full");
    /* grow out of the card */
    var cr = rectOf(btn.querySelector("img") || btn);
    place(cr, getComputedStyle(btn).borderRadius || "22px");
    cx.classList.add("is-grow");
    btn.classList.add("is-lifted");
    void media.offsetWidth;
    requestAnimationFrame(function () {
      cx.classList.add("is-on");
      layout();
      setTimeout(function () { cx.classList.add("is-full"); closeBtn.focus({ preventScroll: true }); }, reduce ? 0 : 720);
    });
  }
  function swap(k) {
    if (k === key) return;
    cx.classList.add("is-swap");
    setTimeout(function () {
      var c = hero.querySelector('.gh-card[data-variety="' + k + '"]');
      if (c) { card.classList.remove("is-lifted"); card = c; c.classList.add("is-lifted"); lastFocus = c; }
      fill(k); goal = pos = 0; draw();
      var done = function () { cx.classList.remove("is-swap"); };
      if (img.complete) done(); else { img.onload = done; img.onerror = done; }
    }, reduce ? 0 : 380);
  }
  function close(toQuote) {
    if (!open) return;
    open = false;
    cx.classList.remove("is-full");
    goal = pos = 0; draw();
    var target = card && (card.querySelector("img") || card);
    if (target && toQuote !== true) {
      card.scrollIntoView({ block: "nearest", inline: "nearest" });
      place(rectOf(target), getComputedStyle(card).borderRadius || "22px");
    }
    cx.classList.remove("is-on");
    setTimeout(function () {
      cx.hidden = true; cx.classList.remove("is-grow");
      document.documentElement.classList.remove("cx-open");
      if (card) card.classList.remove("is-lifted");
      vid.removeAttribute("src"); vid.load();
      if (toQuote !== true && lastFocus) lastFocus.focus({ preventScroll: true });
    }, reduce ? 0 : 680);
  }

  /* the cards: open here instead of any other viewer */
  hero.addEventListener("click", function (e) {
    var b = e.target.closest(".gh-card[data-variety]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    openCard(b);
  }, true);

  window.GPD_CARDX = { open: function (k) { var b = hero.querySelector('.gh-card[data-variety="' + k + '"]'); if (b) openCard(b); },
    close: close, nudge: nudge, state: function () { return { open: open, key: key, pos: +pos.toFixed(3), video: hasVid }; } };
})();
