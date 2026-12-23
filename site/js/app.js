/* Golden Palm Dates: language, header, menu, quote form and small page behaviours. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = "fa";
  function t(fa, en) { return lang === "en" ? en : fa; }
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || doc).querySelectorAll(s)); }

  /* ---------- Language ---------- */
  function setLang(l) {
    lang = l === "en" ? "en" : "fa";
    root.lang = lang;
    root.dir = lang === "fa" ? "rtl" : "ltr";
    doc.title = lang === "fa" ? "خرمای نخل طلایی | Golden Palm Dates" : "Golden Palm Dates | Iranian dates for retail, wholesale and export";
    $$("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-lang") === lang ? "true" : "false");
    });
    $$("img[data-alt-en]").forEach(function (img) {
      if (!img.hasAttribute("data-alt-fa")) img.setAttribute("data-alt-fa", img.alt);
      img.alt = img.getAttribute("data-alt-" + lang);
    });
    $$("option[data-fa]").forEach(function (o) { o.textContent = o.getAttribute("data-" + lang); });
    try { localStorage.setItem("gpd-lang", lang); } catch (e) {}
    drawContact();
    doc.dispatchEvent(new CustomEvent("gpd:lang", { detail: lang }));
  }
  $$("[data-set-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-set-lang")); });
  });
  $$("[data-toggle-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(lang === "fa" ? "en" : "fa"); });
  });

  /* Mobile table labels in both languages (the header cells hold both spans) */
  $$(".table-wrap table").forEach(function (tb) {
    var heads = $$("thead th", tb).map(function (th) {
      var fa = $('[data-l="fa"]', th), en = $('[data-l="en"]', th);
      return { fa: fa ? fa.textContent.trim() : th.textContent.trim(), en: en ? en.textContent.trim() : th.textContent.trim() };
    });
    $$("tbody tr", tb).forEach(function (tr) {
      [].slice.call(tr.children).forEach(function (c, i) {
        if (c.tagName !== "TD" || !heads[i]) return;
        c.setAttribute("data-label-fa", heads[i].fa);
        c.setAttribute("data-label-en", heads[i].en);
      });
    });
  });

  /* ---------- Header: shrink on scroll, active section ---------- */
  var head = $("#x-head");
  var navLinks = $$('.x-head__nav a[data-for], .x-menu__links a[data-for]');
  var ids = [];
  navLinks.forEach(function (a) { var id = a.getAttribute("data-for"); if (ids.indexOf(id) < 0) ids.push(id); });
  var targets = ids.map(function (id) { return doc.getElementById(id); });
  var active = null, scrolled = null, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var s = y > 40;
    if (s !== scrolled) { scrolled = s; head.classList.toggle("is-scrolled", s); }
    var line = window.innerHeight * 0.32, cur = null;
    targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) cur = ids[i]; });
    if (cur !== active) {
      active = cur;
      navLinks.forEach(function (a) {
        if (a.getAttribute("data-for") === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    }
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Announcement strip ---------- */
  var msgs = $$(".x-ann__msg"), msgAt = 0, annPaused = false;
  if (msgs.length > 1) {
    var ann = $(".x-ann");
    ann.addEventListener("mouseenter", function () { annPaused = true; });
    ann.addEventListener("mouseleave", function () { annPaused = false; });
    setInterval(function () {
      if (annPaused || doc.hidden || (head && head.classList.contains("is-scrolled"))) return;
      msgs[msgAt].classList.remove("is-on"); msgs[msgAt].setAttribute("aria-hidden", "true");
      msgAt = (msgAt + 1) % msgs.length;
      msgs[msgAt].classList.add("is-on"); msgs[msgAt].removeAttribute("aria-hidden");
    }, 5000);
  }

  /* ---------- Full-screen menu ---------- */
  var menu = $("#x-menu"), burger = $("#x-burger"), closeBtn = $("#x-menu-close"), lastFocus = null;
  function focusables() { return $$('a[href], button:not([disabled])', menu).filter(function (el) { return el.offsetParent !== null; }); }
  function openMenu() {
    lastFocus = doc.activeElement;
    menu.hidden = false;
    root.classList.add("x-menu-open");
    burger.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add("is-open"); }); });
    setTimeout(function () { closeBtn.focus(); }, 30);
  }
  function closeMenu(restore) {
    if (menu.hidden) return;
    menu.classList.remove("is-open");
    root.classList.remove("x-menu-open");
    burger.setAttribute("aria-expanded", "false");
    setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 360);
    if (restore !== false && lastFocus) lastFocus.focus();
  }
  if (menu && burger) {
    burger.addEventListener("click", openMenu);
    closeBtn.addEventListener("click", function () { closeMenu(); });
    $$("a[href^='#']", menu).forEach(function (a) { a.addEventListener("click", function () { closeMenu(false); }); });
    doc.addEventListener("keydown", function (e) {
      if (menu.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
      else if (e.key === "Tab") {
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1180) closeMenu(false); });
  }

  /* ---------- Shortcuts into the form ---------- */
  function pick(sel) { var el = $(sel); if (el) el.checked = true; }
  $$("[data-variety]").forEach(function (a) {
    a.addEventListener("click", function () { pick('#f-varieties input[value="' + a.getAttribute("data-variety") + '"]'); });
  });
  $$("[data-buyer]").forEach(function (a) {
    a.addEventListener("click", function () { pick('input[name="buyer_type"][value="' + a.getAttribute("data-buyer") + '"]'); });
  });
  $$("[data-pack]").forEach(function (a) {
    a.addEventListener("click", function () { $("#f-pack").value = a.getAttribute("data-pack"); });
  });

  /* ---------- Quote form (static hosting: JSON endpoint or mailto) ---------- */
  var cfg = (window.GPD_CONFIG && window.GPD_CONFIG.form) || {};
  var form = $("#quote-form"), send = $("#f-send"), status = $("#f-status");
  function say(fa, en, tone) {
    status.textContent = t(fa, en);
    if (tone) status.setAttribute("data-tone", tone); else status.removeAttribute("data-tone");
  }
  function val(id) { return $("#" + id).value.trim(); }
  function newId() {
    var s = "";
    for (var i = 0; i < 24; i++) s += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)];
    return "req-" + Date.now().toString(36) + "-" + s;
  }
  var reqId = newId();
  function collect() {
    var buyer = $('input[name="buyer_type"]:checked');
    return {
      id: reqId, name: val("f-name"), company: val("f-company"), country: val("f-country"), phone: val("f-phone"), email: val("f-email"),
      buyer_type: buyer ? buyer.value : "",
      varieties: $$("#f-varieties input:checked").map(function (c) { return c.value; }),
      grade: val("f-grade"), quantity: val("f-qty"), unit: val("f-qty") ? val("f-unit") : "",
      packaging: val("f-pack"), destination: val("f-dest"), message: val("f-msg"), lang: lang
    };
  }
  function mailBody(d) {
    var rows = [["Name", d.name], ["Company", d.company], ["Country", d.country], ["Phone / WhatsApp", d.phone], ["Email", d.email],
      ["Buyer type", d.buyer_type], ["Varieties", d.varieties.join(", ")], ["Grade", d.grade], ["Quantity", (d.quantity + " " + d.unit).trim()],
      ["Packaging", d.packaging], ["Destination / port", d.destination], ["Notes", d.message], ["Language", d.lang], ["Request id", d.id]];
    return rows.filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ": " + r[1]; }).join("\n");
  }
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect();
      if (!d.name) { say("نام خود را وارد کنید.", "Add your name.", "err"); $("#f-name").focus(); return; }
      if (!d.phone && !d.email) { say("شماره تماس یا ایمیل را وارد کنید.", "Add a phone/WhatsApp number or an email.", "err"); $("#f-phone").focus(); return; }
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { say("ایمیل درست نیست.", "Check the email address.", "err"); $("#f-email").focus(); return; }
      if (form.elements.website && form.elements.website.value) { say("درخواست شما ارسال شد.", "Request sent.", "ok"); return; } /* bot trap */

      if (cfg.endpoint) {
        send.disabled = true;
        say("در حال ارسال…", "Sending…");
        var body = Object.assign({}, cfg.extraFields || {}, d);
        fetch(cfg.endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body) })
          .then(function (res) {
            if (!res.ok) throw new Error("http " + res.status);
            say("درخواست شما ارسال شد. قیمت را به‌زودی برایتان می‌فرستیم.", "Request sent. We will send you a price soon.", "ok");
            reqId = newId();
            $("#f-msg").value = "";
          })
          .catch(function () { say("ارسال انجام نشد. دوباره بفرستید.", "The request did not go through. Send it again.", "err"); })
          .then(function () { send.disabled = false; });
      } else if (cfg.mailto) {
        var subject = (lang === "fa" ? "درخواست قیمت خرما" : "Date price request") + " - " + d.name;
        window.location.href = "mailto:" + cfg.mailto + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(mailBody(d));
        say("برنامه‌ی ایمیل شما باز شد؛ پیام را از همان‌جا بفرستید.", "Your email app has opened; send the message from there.", "ok");
      } else {
        say("ارسال فرم هنوز راه‌اندازی نشده است.", "Sending is not set up yet.", "err");
      }
    });
  }

  /* ---------- Footer contact (from config, once Ravi fills it in) ---------- */
  function drawContact() {
    var c = (window.GPD_CONFIG && window.GPD_CONFIG.contact) || {}, box = $("#x-contact");
    if (!box) return;
    var parts = [];
    function link(href, text, ltr) { var a = doc.createElement("a"); a.href = href; a.textContent = text; if (ltr) a.dir = "ltr"; return a; }
    if (c.phone) parts.push(link("tel:" + c.phone.replace(/[^\d+]/g, ""), c.phone, true));
    if (c.whatsapp) parts.push(link("https://wa.me/" + c.whatsapp.replace(/\D/g, ""), t("واتساپ", "WhatsApp")));
    if (c.email) parts.push(link("mailto:" + c.email, c.email, true));
    var addr = lang === "en" ? c.address_en : c.address_fa;
    if (addr) { var s = doc.createElement("span"); s.textContent = addr; parts.push(s); }
    box.innerHTML = "";
    parts.forEach(function (p) { box.appendChild(p); });
    box.hidden = !parts.length;
  }

  /* ---------- Gold sweep on headings, once ---------- */
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-lit"); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    $$(".head h2, [data-sweep]").forEach(function (h) { io.observe(h); });
  }

  /* ---------- CSS 3D tilt on variety cards and the gift box (mouse only) ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    $$(".x-var, .x-show__frame").forEach(function (el) {
      var max = el.classList.contains("x-show__frame") ? 9 : 6;
      el.classList.add("x-tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add("is-tilting");
        el.style.setProperty("--ry", ((x - 0.5) * max).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * max).toFixed(2) + "deg");
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  var saved = "fa";
  try { saved = localStorage.getItem("gpd-lang") || "fa"; } catch (e) {}
  setLang(saved);
  window.GPD = { setLang: setLang, openMenu: openMenu, closeMenu: closeMenu };
})();
