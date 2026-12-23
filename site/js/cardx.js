/* Showroom on the hero's three variety cards (Mazafati, Piarom, Zahedi).

   No new section: the three cards already in the hero are the showroom floor.
   - Hover (mouse) or keyboard focus on a card: it steps forward and grows a little, a warm light falls on it,
     the other two dim, and "Enter showroom" appears on it. Leaving restores the row. Hover never enters.
   - Touch: first tap focuses a card the same way; a tap on its "Enter showroom" (or a second tap) enters.
   - Enter: that card's own photograph grows out of the card to fill the screen (the camera moving in), and the
     product's room opens around it: name, description, characteristics, grades, packaging and weight, and
     retail / wholesale actions. Scroll, swipe up/down or drag moves the camera closer; it never moves on its
     own. Previous / next, the compact selector, arrow keys and a sideways swipe move between the three products
     in place; the grade and pack chosen for each product are kept. Back (or Esc) shrinks the photo back into
     its card.
   Honest about what it is: real photographs with depth, light and camera moves (2.5D). There are no 3D models
   of these products; the room is ready to take a model or a video later (see media()).
   Product facts are the site's own: names, regions, descriptions (varieties section), grades A+, A, B (grades
   table), pack sizes (packaging section, still marked as awaiting confirmation). No prices. */
(function () {
  "use strict";
  var hero = document.querySelector(".gh");
  if (!hero) return;
  var track = hero.querySelector(".gh__track") || hero;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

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
  var GRADES = [
    { v: "A+", fa: "ممتاز، دست‌چین", en: "Premium, hand-picked" },
    { v: "A", fa: "درجه یک", en: "First grade" },
    { v: "B", fa: "درجه دو", en: "Second grade" }
  ];
  var PACKS = [
    { v: "box-500g", fa: "جعبه ۵۰۰ گرمی", en: "500 g box" },
    { v: "box-1kg", fa: "جعبه ۱ کیلوگرمی", en: "1 kg box" },
    { v: "carton-5", fa: "کارتن ۵ کیلوگرمی", en: "5 kg carton" },
    { v: "carton-10", fa: "کارتن ۱۰ کیلوگرمی", en: "10 kg carton" },
    { v: "bulk", fa: "فله", en: "Bulk" }
  ];
  var pick = {}; KEYS.forEach(function (k) { pick[k] = { grade: null, pack: null }; });
  function bi(f, e) { return '<span data-l="fa">' + f + '</span><span data-l="en">' + e + "</span>"; }
  function phone() { return window.matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)").matches; }
  function cards() { return Array.prototype.slice.call(hero.querySelectorAll(".gh-card[data-variety]")); }
  function cardOf(k) { return hero.querySelector('.gh-card[data-variety="' + k + '"]'); }
  /* the picture used inside the room; a model or a video can replace it here later */
  function media(k) { return "media/hero2/wide-" + k + ".webp"; }

  /* ---------- the row: focus a card ---------- */
  var focused = null;
  function focusCard(c) {
    if (focused === c) return;
    focused = c;
    track.classList.toggle("cx-row--focus", !!c);
    cards().forEach(function (x) { x.classList.toggle("is-focus", x === c); });
  }
  cards().forEach(function (c) {
    c.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") focusCard(c); });
    c.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && focused === c) focusCard(null); });
    c.addEventListener("focus", function () { if (c.matches(":focus-visible")) focusCard(c); });
    c.addEventListener("blur", function () { setTimeout(function () { if (!hero.contains(document.activeElement) || !document.activeElement.classList.contains("gh-card")) focusCard(null); }, 0); });
  });
  var lastPointer = coarse ? "touch" : "mouse";
  document.addEventListener("pointerdown", function (e) {
    lastPointer = e.pointerType || lastPointer;
    if (lastPointer !== "mouse" && focused && !e.target.closest(".gh-card")) focusCard(null);
  }, true);

  /* clicks on the cards open the room here (and stop any other viewer) */
  hero.addEventListener("click", function (e) {
    var c = e.target.closest(".gh-card[data-variety]");
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    var onEnter = !!e.target.closest(".gh-card__enter");
    /* touch: the first tap only focuses; entering takes the Enter tag or a second tap */
    if (lastPointer === "touch" && focused !== c && !onEnter) { focusCard(c); return; }
    enter(c);
  }, true);

  /* ---------- the room ---------- */
  var cx, mediaEl, img, info, bar, hint, sel, prevB, nextB;
  function build() {
    cx = document.createElement("div");
    cx.className = "cx"; cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.hidden = true;
    cx.innerHTML =
      '<div class="cx__media"><img class="cx__card" alt="" decoding="async"/><img class="cx__img" alt="" decoding="async"/><div class="cx__light"></div></div>' +
      '<div class="cx__shade" aria-hidden="true"></div>' +
      '<button class="cx__back" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>' +
        bi("بازگشت به ارقام", "Back to the varieties") + "</button>" +
      '<button class="cx__nav cx__nav--prev" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span class="cx__sr"></span></button>' +
      '<button class="cx__nav cx__nav--next" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><span class="cx__sr"></span></button>' +
      '<div class="cx__info">' +
        '<p class="cx__type"></p><h2 class="cx__name"></h2><p class="cx__desc"></p>' +
        '<dl class="cx__facts"><div><dt>' + bi("نوع", "Type") + '</dt><dd class="f-type"></dd></div><div><dt>' + bi("منطقه", "Region") + '</dt><dd class="f-reg"></dd></div></dl>' +
        '<p class="cx__label">' + bi("درجه", "Grade") + '</p><div class="cx__opts cx__opts--grade" role="radiogroup"></div>' +
        '<p class="cx__label">' + bi("بسته و وزن", "Pack and weight") + '</p><div class="cx__opts cx__opts--pack" role="radiogroup"></div>' +
        '<p class="cx__note">' + bi("اندازه‌ی بسته‌ها در انتظار تأیید است. قیمت با درخواست شما اعلام می‌شود.", "Pack sizes await confirmation. Prices are quoted on request.") + "</p>" +
        '<div class="cx__acts"><a class="cx__buy cx__buy--retail" href="#quote">' + bi("خرید خرده", "Retail order") + '</a><a class="cx__buy cx__buy--whole" href="#quote">' + bi("عمده و صادرات", "Wholesale and export") + "</a></div>" +
      "</div>" +
      '<div class="cx__sel" role="tablist"></div>' +
      '<p class="cx__hint" aria-hidden="true">' + bi("برای نزدیک‌تر شدن اسکرول کنید", "Scroll to move closer") + "</p>" +
      '<div class="cx__bar" aria-hidden="true"><span></span></div>';
    document.body.appendChild(cx);
    mediaEl = cx.querySelector(".cx__media"); img = cx.querySelector(".cx__img"); info = cx.querySelector(".cx__info");
    bar = cx.querySelector(".cx__bar span"); hint = cx.querySelector(".cx__hint"); sel = cx.querySelector(".cx__sel");
    prevB = cx.querySelector(".cx__nav--prev"); nextB = cx.querySelector(".cx__nav--next");
    cx.querySelector(".cx__back").addEventListener("click", function () { leave(); });
    prevB.addEventListener("click", function () { step(-1); });
    nextB.addEventListener("click", function () { step(1); });
    KEYS.forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "cx__pick"; b.setAttribute("role", "tab"); b.dataset.k = k;
      b.innerHTML = '<img src="media/hero2/var-' + k + '.webp" alt="" width="36" height="36"/>' + bi(V[k].fa, V[k].en);
      b.addEventListener("click", function () { go(k); });
      sel.appendChild(b);
    });
    var g = cx.querySelector(".cx__opts--grade"), pk = cx.querySelector(".cx__opts--pack");
    GRADES.forEach(function (o) { g.appendChild(opt("grade", o.v, '<bdi dir="ltr">' + o.v + "</bdi><small>" + bi(o.fa, o.en) + "</small>")); });
    PACKS.forEach(function (o) { pk.appendChild(opt("pack", o.v, bi(o.fa, o.en))); });
    cx.querySelector(".cx__buy--retail").addEventListener("click", function (e) { e.preventDefault(); toForm("retail"); });
    cx.querySelector(".cx__buy--whole").addEventListener("click", function (e) { e.preventDefault(); toForm("wholesale"); });
    document.addEventListener("keydown", function (e) {
      if (!open) return;
      if (e.key === "Escape") { leave(); return; }
      if (e.target.closest && e.target.closest(".cx__opts")) return;
      var rtl = document.documentElement.dir === "rtl";
      if (e.key === "ArrowRight") { step(rtl ? -1 : 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { step(rtl ? 1 : -1); e.preventDefault(); }
      if (e.key === "ArrowDown" || e.key === "PageDown") { nudge(0.08); e.preventDefault(); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { nudge(-0.08); e.preventDefault(); }
      if (e.key === "Tab") trap(e);
    });
    /* camera gesture: wheel, vertical swipe, mouse drag. Sideways swipe changes product. */
    cx.addEventListener("wheel", function (e) {
      if (!open || e.target.closest(".cx__info")) return;
      e.preventDefault(); nudge(e.deltaY * (e.deltaMode === 1 ? 0.03 : 0.0009));
    }, { passive: false });
    var t0 = null;
    cx.addEventListener("touchstart", function (e) {
      if (e.target.closest(".cx__info, .cx__sel, button, a")) { t0 = null; return; }
      t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, lx: e.touches[0].clientX, ly: e.touches[0].clientY, axis: null };
    }, { passive: true });
    cx.addEventListener("touchmove", function (e) {
      if (!t0) return;
      var x = e.touches[0].clientX, y = e.touches[0].clientY;
      if (!t0.axis && (Math.abs(x - t0.x) > 10 || Math.abs(y - t0.y) > 10)) t0.axis = Math.abs(x - t0.x) > Math.abs(y - t0.y) ? "x" : "y";
      e.preventDefault();
      if (t0.axis === "y") nudge((t0.ly - y) * 0.0022);
      t0.lx = x; t0.ly = y;
    }, { passive: false });
    cx.addEventListener("touchend", function () {
      if (t0 && t0.axis === "x" && Math.abs(t0.lx - t0.x) > 50) {
        var rtl = document.documentElement.dir === "rtl", left = t0.lx < t0.x;
        step(left !== rtl ? 1 : -1);
      }
      t0 = null;
    });
    var my = null;
    mediaEl.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") { my = e.clientY; mediaEl.setPointerCapture(e.pointerId); } });
    mediaEl.addEventListener("pointermove", function (e) {
      if (my != null) { nudge((my - e.clientY) * 0.002); my = e.clientY; }
      if (e.pointerType === "mouse" && !reduce) {
        /* the light follows the pointer a little */
        var r = mediaEl.getBoundingClientRect();
        mediaEl.style.setProperty("--lx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        mediaEl.style.setProperty("--ly", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      }
    });
    mediaEl.addEventListener("pointerup", function () { my = null; });
    window.addEventListener("resize", function () { if (open) layout(); });
  }
  function opt(kind, v, html) {
    var b = document.createElement("button"); b.type = "button"; b.className = "cx__opt"; b.dataset.kind = kind; b.dataset.v = v;
    b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.innerHTML = html;
    b.addEventListener("click", function () {
      var cur = pick[key][kind];
      pick[key][kind] = cur === v ? null : v;
      marks();
    });
    return b;
  }
  function marks() {
    cx.querySelectorAll(".cx__opt").forEach(function (b) {
      var on = pick[key][b.dataset.kind] === b.dataset.v;
      b.setAttribute("aria-checked", on ? "true" : "false"); b.classList.toggle("is-on", on);
    });
  }
  function toForm(buyer) {
    var p = pick[key];
    var box = document.querySelector('#f-varieties input[value="' + V[key].form + '"]');
    if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event("change", { bubbles: true })); }
    var b = document.querySelector('input[name="buyer_type"][value="' + buyer + '"]'); if (b) b.checked = true;
    var g = document.getElementById("f-grade"); if (g && p.grade) g.value = p.grade;
    var pk = document.getElementById("f-pack"); if (pk && p.pack) pk.value = p.pack;
    leave(true);
  }
  function trap(e) {
    var f = Array.prototype.slice.call(cx.querySelectorAll("button, a[href]")).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
  }

  /* ---------- camera ---------- */
  var open = false, key = null, card = null, goal = 0, pos = 0, raf = 0, last = 0;
  function nudge(d) { goal = Math.max(0, Math.min(1, goal + d)); if (!raf) raf = requestAnimationFrame(tick); hint.classList.add("is-gone"); }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now;
    pos += (goal - pos) * (1 - Math.exp(-dt * 9));
    if (Math.abs(goal - pos) < 0.0005) pos = goal;
    draw();
    if (pos !== goal) raf = requestAnimationFrame(tick); else last = 0;
  }
  function draw() {
    var v = V[key], s0 = phone() ? 1.15 : 1.5, s1 = phone() ? 2.1 : 2.4;
    var e = pos * pos * (3 - 2 * pos), s = s0 + (s1 - s0) * e;
    img.style.transformOrigin = (v.focus[0] * 100) + "% " + (v.focus[1] * 100) + "%";
    img.style.transform = "scale(" + s.toFixed(4) + ")";
    bar.style.transform = "scaleX(" + pos.toFixed(4) + ")";
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; }
  function place(r, radius) {
    mediaEl.style.left = r.l + "px"; mediaEl.style.top = r.t + "px"; mediaEl.style.width = r.w + "px"; mediaEl.style.height = r.h + "px";
    mediaEl.style.borderRadius = radius;
  }
  function layout() { place({ l: 0, t: 0, w: window.innerWidth, h: window.innerHeight }, "0px"); draw(); }

  function fill(k) {
    var v = V[k], i = KEYS.indexOf(k);
    key = k;
    cx.setAttribute("aria-label", v.fa + " / " + v.en);
    cx.querySelector(".cx__type").innerHTML = bi("رقم " + (i + 1) + " از ۳", "Variety " + (i + 1) + " of 3");
    cx.querySelector(".cx__name").innerHTML = bi(v.fa, v.en);
    cx.querySelector(".cx__desc").innerHTML = bi(v.d, v.dEn);
    cx.querySelector(".f-type").innerHTML = bi(v.type, v.typeEn);
    cx.querySelector(".f-reg").innerHTML = bi(v.reg, v.regEn);
    var p = V[KEYS[(i + 2) % 3]], n = V[KEYS[(i + 1) % 3]];
    prevB.querySelector(".cx__sr").innerHTML = bi("قبلی: " + p.fa, "Previous: " + p.en);
    nextB.querySelector(".cx__sr").innerHTML = bi("بعدی: " + n.fa, "Next: " + n.en);
    sel.querySelectorAll(".cx__pick").forEach(function (b) { var on = b.dataset.k === k; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    img.src = media(k);
    cx.querySelector(".cx__card").src = "media/hero2/var-" + k + ".webp";
    marks();
  }

  function enter(c) {
    if (!cx) build();
    var k = c.getAttribute("data-variety");
    if (!V[k]) return;
    focusCard(null);
    card = c; fill(k);
    goal = pos = 0; draw();
    open = true; cx.hidden = false;
    document.documentElement.classList.add("cx-open");
    cx.classList.remove("is-full");
    place(rectOf(c.querySelector("img") || c), getComputedStyle(c).borderRadius || "22px");
    c.classList.add("is-lifted");
    void mediaEl.offsetWidth;
    requestAnimationFrame(function () {
      cx.classList.add("is-on");
      layout();
      setTimeout(function () { cx.classList.add("is-full"); cx.querySelector(".cx__back").focus({ preventScroll: true }); }, reduce ? 0 : 720);
    });
  }
  function step(d) { go(KEYS[(KEYS.indexOf(key) + d + 3) % 3], d); }
  function go(k, d) {
    if (k === key) return;
    if (d == null) d = KEYS.indexOf(k) > KEYS.indexOf(key) ? 1 : -1;
    cx.classList.remove("is-from-prev", "is-from-next");
    cx.classList.add("is-swap", d > 0 ? "to-next" : "to-prev");
    setTimeout(function () {
      var c = cardOf(k);
      if (c) { card.classList.remove("is-lifted"); card = c; c.classList.add("is-lifted"); }
      fill(k); goal = pos = 0; draw();
      var done = function () { cx.classList.remove("is-swap", "to-next", "to-prev"); };
      if (img.complete) requestAnimationFrame(done); else { img.onload = done; img.onerror = done; }
    }, reduce ? 0 : 360);
  }
  function leave(toQuote) {
    if (!open) return;
    open = false;
    cx.classList.remove("is-full");
    goal = pos = 0; draw();
    if (card && toQuote !== true) {
      card.scrollIntoView({ block: "nearest", inline: "nearest" });
      place(rectOf(card.querySelector("img") || card), getComputedStyle(card).borderRadius || "22px");
    }
    cx.classList.remove("is-on");
    setTimeout(function () {
      cx.hidden = true;
      document.documentElement.classList.remove("cx-open");
      if (card) card.classList.remove("is-lifted");
      if (toQuote === true) { var q = document.getElementById("quote"); if (q) q.scrollIntoView({ behavior: "auto" }); }
      else if (card) card.focus({ preventScroll: true });
    }, reduce ? 0 : 680);
  }

  window.GPD_CARDX = {
    open: function (k) { var c = cardOf(k); if (c) enter(c); }, focus: function (k) { focusCard(k ? cardOf(k) : null); },
    leave: leave, nudge: nudge, step: step,
    state: function () { return { open: open, key: key, pos: +pos.toFixed(3), focused: focused && focused.dataset.variety, pick: key && pick[key] }; }
  };
})();
