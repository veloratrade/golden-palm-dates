/* 3D variety explorer (shared by mockups A-D).
   Any element with [data-variety="mazafati|rabbi|piarom|zahedi|kabkab"] opens the explorer on that variety.
   three.js (r160, MIT, self-hosted in ../vendor/) is imported only when the explorer first opens.
   The date is a procedural model; each variety differs only in look (shape, colour, gloss, wrinkles).
   Without WebGL the dialog shows the sample photo instead. */
(function () {
  "use strict";
  var base = (document.currentScript && document.currentScript.src) || location.href;
  var THREE_URL = new URL("../vendor/three.module.min.js", base).href;
  var MEDIA = new URL("../media/", base).href;
  /* Quote link: the form on this page if there is one, else the main site's form. */
  var QUOTE = document.getElementById("quote") ? "#quote" : new URL("../../index.html#quote", base).href;

  /* Names, regions and descriptions are copied from site/index.html. Visual params are not claims. */
  var V = {
    mazafati: { fa: "مضافتی", en: "Mazafati", reg: "بم، کرمان", type: "نرم (رطب)",
      d: "تیره، نرم و پرآب با پوست نازک؛ پرفروش‌ترین رقم برای خوردن تازه.",
      img: "v-soft.webp", len: 1.18, wid: 0.62, tip: 0.18, col: 0x2a120a, rough: 0.28, coat: 0.9, wr: 0.01, wf: 5, sag: 0.06 },
    rabbi: { fa: "ربی", en: "Rabbi", reg: "سراوان، سیستان و بلوچستان", type: "نیمه‌خشک",
      d: "کشیده، قهوه‌ای تیره و کم‌آب؛ برای صادرات به‌صرفه است.",
      img: "v-wrinkled.webp", len: 1.42, wid: 0.5, tip: 0.3, col: 0x3a1a0c, rough: 0.5, coat: 0.35, wr: 0.03, wf: 7, sag: 0.03 },
    piarom: { fa: "پیارم", en: "Piarom", reg: "حاجی‌آباد، هرمزگان", type: "نیمه‌خشک",
      d: "کشیده و تیره با پوست نازک و طعم شکلاتی؛ از گران‌ترین ارقام ایرانی.",
      img: "v-wrinkled.webp", flip: true, len: 1.55, wid: 0.46, tip: 0.34, col: 0x4a2412, rough: 0.55, coat: 0.25, wr: 0.04, wf: 9, sag: 0.02 },
    zahedi: { fa: "زاهدی", en: "Zahedi", reg: "فارس و بوشهر", type: "خشک",
      d: "طلایی و سفت با ماندگاری بالا؛ برای شیره، خمیر خرما و فرآوری.",
      img: "v-golden.webp", len: 1.12, wid: 0.6, tip: 0.12, col: 0xa8742e, rough: 0.78, coat: 0.0, wr: 0.014, wf: 6, sag: 0.0 },
    kabkab: { fa: "کبکاب", en: "Kabkab", reg: "بوشهر و خوزستان", type: "نرم (رطب)",
      d: "کهربایی تا قهوه‌ای، درشت و بسیار شیرین؛ مناسب مصرف روزانه و شیره.",
      img: "v-amber.webp", len: 1.22, wid: 0.7, tip: 0.1, col: 0x7a3a14, rough: 0.34, coat: 0.7, wr: 0.012, wf: 5, sag: 0.08 }
  };
  var ORDER = ["mazafati", "rabbi", "piarom", "zahedi", "kabkab"];

  var dlg, stage, canvasBox, fallback, nameFa, nameEn, regEl, typeEl, descEl, chips = {};
  var T = null, renderer, scene, camera, mesh, cap, mat, geo, targets = {}, current = null;
  var morph = null, raf = 0, glOK = null, lastFocus = null;
  var rotY = 0.6, rotX = 0.25, velY = 0, velX = 0, dragging = false, lastX = 0, lastY = 0, idleT = 0;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function build() {
    dlg = el("dialog", "vx");
    dlg.setAttribute("aria-labelledby", "vx-name");
    dlg.innerHTML =
      '<div class="vx__wrap">' +
      '<button class="vx__close" type="button" aria-label="بستن">×</button>' +
      '<div class="vx__stage"><div class="vx__canvas"></div><img class="vx__fallback" alt="" hidden>' +
      '<p class="vx__hint" aria-hidden="true">برای چرخاندن بکشید</p></div>' +
      '<div class="vx__info">' +
      '<p class="vx__type"></p><h2 class="vx__name" id="vx-name"></h2><p class="vx__en" lang="en" dir="ltr"></p>' +
      '<p class="vx__reg"></p><p class="vx__desc"></p>' +
      '<div class="vx__chips" role="tablist" aria-label="ارقام"></div>' +
      '<p class="vx__note">مدل سه‌بعدی و عکس‌ها نمونه‌اند.</p>' +
      '<a class="vx__cta" href="' + QUOTE + '">درخواست قیمت</a>' +
      '</div></div>';
    document.body.appendChild(dlg);
    stage = dlg.querySelector(".vx__stage");
    canvasBox = dlg.querySelector(".vx__canvas");
    fallback = dlg.querySelector(".vx__fallback");
    nameFa = dlg.querySelector(".vx__name"); nameEn = dlg.querySelector(".vx__en");
    regEl = dlg.querySelector(".vx__reg"); typeEl = dlg.querySelector(".vx__type"); descEl = dlg.querySelector(".vx__desc");
    var cw = dlg.querySelector(".vx__chips");
    ORDER.forEach(function (k) {
      var b = el("button", "vx__chip", V[k].fa);
      b.type = "button"; b.setAttribute("role", "tab");
      b.addEventListener("click", function () { show(k); });
      cw.appendChild(b); chips[k] = b;
    });
    dlg.querySelector(".vx__close").addEventListener("click", close);
    dlg.querySelector(".vx__cta").addEventListener("click", function () { close(); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });

    stage.addEventListener("pointerdown", function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY; velX = velY = 0;
      stage.setPointerCapture(e.pointerId); stage.classList.add("is-drag");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
      velY = dx * 0.012; velX = dy * 0.008; rotY += velY; rotX += velX;
      rotX = Math.max(-1.2, Math.min(1.2, rotX)); idleT = 0;
    });
    function up() { dragging = false; stage.classList.remove("is-drag"); }
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  }

  function webgl() {
    if (glOK !== null) return glOK;
    try { var c = document.createElement("canvas"); glOK = !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { glOK = false; }
    return glOK;
  }

  /* Procedural date: a sphere stretched along Y with a rounder base, a narrower stem end, a slight bend and
     wrinkles. Every variety uses the same vertex grid, so switching can blend positions. */
  function shape(p, src) {
    var a = new Float32Array(src.length);
    for (var i = 0; i < src.length; i += 3) {
      var x = src[i], y = src[i + 1], z = src[i + 2];
      var r = Math.sqrt(x * x + z * z) || 1e-6, th = Math.atan2(z, x);
      var t = (y + 1) / 2;                                    // 0 bottom .. 1 stem end
      var taper = 1 - p.tip * Math.pow(t, 2.2);               // stem end narrower
      var w = p.wid * taper;
      var f = p.wf, env = Math.sqrt(Math.max(0, 1 - y * y));
      var n = Math.sin(th * f + Math.sin(y * 2.3 + th) * 1.2) * 0.6 + Math.sin(th * f * 1.7 + y * 4.1) * 0.25
            + Math.sin(y * 9.0 + th * 2.0) * 0.15;
      var wr = p.wr * n * env;
      var s = 1 + wr / Math.max(w, 0.2);
      var nx = x * w * s, nz = z * w * s;
      var ny = y * p.len;
      nx += p.sag * (1 - y * y);                              // gentle curve
      a[i] = nx; a[i + 1] = ny; a[i + 2] = nz;
    }
    return a;
  }

  function initGL() {
    var THREE = T;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    canvasBox.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50); camera.position.set(0, 0, 5.4);
    scene.add(new THREE.HemisphereLight(0xfff4e2, 0x3a2614, 0.9));
    var key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-2.5, 3, 4); scene.add(key);
    var rim = new THREE.DirectionalLight(0xffd9a0, 1.6); rim.position.set(3, 1, -3); scene.add(rim);
    var fill = new THREE.DirectionalLight(0xe8f0ff, 0.5); fill.position.set(2, -2, 3); scene.add(fill);

    geo = new THREE.SphereGeometry(1, 128, 96);
    var src = geo.attributes.position.array.slice();
    ORDER.forEach(function (k) { targets[k] = shape(V[k], src); });
    mat = new THREE.MeshPhysicalMaterial({ color: 0x2a120a, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0x8a5a30) });
    mesh = new THREE.Mesh(geo, mat);
    var grp = new THREE.Group(); grp.add(mesh);
    var capGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.08, 24);
    cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xc9a26a, roughness: 0.9 }));
    mesh.add(cap);
    scene.add(grp);
    window.addEventListener("resize", size);
  }

  function size() {
    if (!renderer) return;
    var w = canvasBox.clientWidth, h = canvasBox.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.z = w / h < 0.8 ? 7.2 : 6.6;
  }

  function apply(k, f) {
    var p = V[k], pos = geo.attributes.position.array, from = morph && morph.from, to = targets[k];
    for (var i = 0; i < pos.length; i++) pos[i] = from ? from[i] + (to[i] - from[i]) * f : to[i];
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    cap.position.set(0, p.len + 0.01, 0);
  }

  function setMat(k, f) {
    var p = V[k], c = new T.Color(p.col);
    if (morph && f < 1) {
      mat.color.copy(morph.col).lerp(c, f);
      mat.roughness = morph.rough + (p.rough - morph.rough) * f;
      mat.clearcoat = morph.coat + (p.coat - morph.coat) * f;
    } else { mat.color.copy(c); mat.roughness = p.rough; mat.clearcoat = p.coat; }
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (morph) {
      var f = Math.min(1, (t - morph.t0) / 700); f = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      apply(current, f); setMat(current, f);
      if (f >= 1) morph = null;
    }
    if (!dragging) {
      idleT++;
      velY *= 0.94; velX *= 0.9; rotY += velY; rotX += velX;
      if (Math.abs(velY) < 0.002) rotY += 0.006;           // slow auto-turn
      if (idleT > 90) rotX += (0.25 - rotX) * 0.02;
    }
    mesh.parent.rotation.set(rotX, rotY, -0.35);
    renderer.render(scene, camera);
  }

  function text(k) {
    var p = V[k];
    nameFa.textContent = p.fa; nameEn.textContent = p.en; regEl.textContent = p.reg; typeEl.textContent = p.type;
    descEl.textContent = p.d;
    ORDER.forEach(function (j) { chips[j].setAttribute("aria-selected", j === k ? "true" : "false"); });
    fallback.src = MEDIA + p.img; fallback.style.transform = p.flip ? "scaleX(-1)" : "";
    dlg.setAttribute("data-v", k);
  }

  function show(k) {
    if (!V[k]) return;
    text(k);
    if (!T || !geo) { current = k; return; }
    if (current && current !== k) {
      morph = { from: geo.attributes.position.array.slice(), col: mat.color.clone(), rough: mat.roughness, coat: mat.clearcoat, t0: performance.now() };
    }
    current = k;
    if (!morph) { apply(k, 1); setMat(k, 1); }
  }

  function open(k) {
    if (!dlg) build();
    lastFocus = document.activeElement;
    text(k); current = current || k;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    document.documentElement.classList.add("vx-open");
    if (!webgl()) { dlg.classList.add("vx--nogl"); fallback.hidden = false; return; }
    if (T) { size(); show(k); if (!raf) raf = requestAnimationFrame(loop); return; }
    dlg.classList.add("vx--loading");
    import(THREE_URL).then(function (m) {
      T = m; initGL(); size(); current = null; show(k);
      dlg.classList.remove("vx--loading");
      raf = requestAnimationFrame(loop);
      window.GPD_VX = { ready: true };
    }).catch(function () { dlg.classList.remove("vx--loading"); dlg.classList.add("vx--nogl"); fallback.hidden = false; });
  }

  function close() {
    if (dlg.close) dlg.close(); else dlg.removeAttribute("open");
    document.documentElement.classList.remove("vx-open");
    cancelAnimationFrame(raf); raf = 0;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-variety]");
    /* only our lowercase keys; the main page's quote buttons use data-variety="Mazafati" etc. for the form */
    if (!t || !V[t.getAttribute("data-variety")]) return;
    e.preventDefault(); open(t.getAttribute("data-variety"));
  });
  window.GPD_openVariety = open;
})();
