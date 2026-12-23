/* 3D showroom: three date products as physical boxes on three pedestals (section #showroom).

   Hover a box (tap on phones): it lifts toward you, its spotlight warms, its lid swings open on a hinge and the
   dates inside show; a ring on the pedestal and an "Enter" tag say it can be entered. Click it (second tap on
   phones): the camera travels into the open box, one date rises out of it and turns, and the product's details
   open beside it. Inside, Back (or Esc) returns to the showroom, and the other two products can be chosen
   directly: the camera flies over to them in the same room. No page loads, no cuts.

   Everything is drawn in code with three.js r160 (self-hosted, mockups/vendor/), loaded only when the section
   is near. The dates use the same procedural variety shapes as the 3D variety explorer; names, regions and
   descriptions are the site's own text (mockups/shared/explorer.js copied them from index.html). The box is a
   modelled gift box with the brand's logo (media/logo-gold-512.webp); it is not a scan of real packaging.
   Package sizes shown are the site's, still marked as awaiting confirmation.

   No WebGL, or the module fails: the section shows the three products as images with the same details.
   Reduced motion: no camera flights (a short fade instead), lids and the date move without travel. */
(function () {
  "use strict";
  var sec = document.getElementById("showroom");
  if (!sec) return;
  var stageEl = sec.querySelector(".sr__stage");
  var canvasBox = sec.querySelector(".sr__gl");
  var labelsEl = sec.querySelector(".sr__labels");
  var tagEl = sec.querySelector(".sr__tag");
  var panel = sec.querySelector(".sr__panel");
  var hintEl = sec.querySelector(".sr__hint");
  var base = document.currentScript ? document.currentScript.src : location.href;
  var THREE_URL = new URL("../mockups/vendor/three.module.min.js", base).href;
  var LOGO = new URL("../media/logo-gold-512.webp", base).href;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

  /* Product text: copied from the site (variety section / explorer). Visual parameters are not claims. */
  var P = [
    { k: "mazafati", form: "Mazafati", fa: "مضافتی", en: "Mazafati", reg: "بم، کرمان", regEn: "Bam, Kerman", type: "نرم (رطب)", typeEn: "Soft (rutab)",
      d: "تیره، نرم و پرآب با پوست نازک؛ پرفروش‌ترین رقم برای خوردن تازه.",
      dEn: "Dark, soft and moist with a thin skin; the best-selling variety for eating fresh.",
      img: "media/hero2/var-mazafati.webp",
      g: { len: 1.18, wid: 0.62, tip: 0.18, col: 0x2a120a, rough: 0.28, coat: 0.9, wr: 0.01, wf: 5, sag: 0.06 }, liner: 0xb8893f },
    { k: "piarom", form: "Piarom", fa: "پیارم", en: "Piarom", reg: "حاجی‌آباد، هرمزگان", regEn: "Hajiabad, Hormozgan", type: "نیمه‌خشک", typeEn: "Semi-dry",
      d: "کشیده و تیره با پوست نازک و طعم شکلاتی؛ از گران‌ترین ارقام ایرانی.",
      dEn: "Long and dark with a thin skin and a chocolatey taste; one of the most valued Iranian varieties.",
      img: "media/hero2/var-piarom.webp",
      g: { len: 1.55, wid: 0.46, tip: 0.34, col: 0x4a2412, rough: 0.55, coat: 0.25, wr: 0.04, wf: 9, sag: 0.02 }, liner: 0xc59a4c },
    { k: "zahedi", form: "Zahedi", fa: "زاهدی", en: "Zahedi", reg: "فارس و بوشهر", regEn: "Fars and Bushehr", type: "خشک", typeEn: "Dry",
      d: "طلایی و سفت با ماندگاری بالا؛ برای شیره، خمیر خرما و فرآوری.",
      dEn: "Golden and firm and keeps well; for syrup, date paste and processing.",
      img: "media/hero2/var-zahedi.webp",
      g: { len: 1.12, wid: 0.6, tip: 0.12, col: 0xa8742e, rough: 0.78, coat: 0.0, wr: 0.014, wf: 6, sag: 0.0 }, liner: 0x8a5a2a }
  ];

  function fa() { return (document.documentElement.lang || "fa").indexOf("en") !== 0; }
  function bi(f, e) { return '<span data-l="fa">' + f + '</span><span data-l="en">' + e + "</span>"; }

  /* ---------- panel (shared by 3D and fallback) ---------- */
  var current = -1;
  function fillPanel(i) {
    var p = P[i];
    panel.querySelector(".sr__type").innerHTML = bi(p.type, p.typeEn);
    panel.querySelector(".sr__name").innerHTML = bi(p.fa, p.en);
    panel.querySelector(".sr__reg").innerHTML = bi(p.reg, p.regEn);
    panel.querySelector(".sr__desc").innerHTML = bi(p.d, p.dEn);
    var cta = panel.querySelector(".sr__cta");
    cta.innerHTML = bi("درخواست قیمت " + p.fa, "Quote for " + p.en);
    cta.setAttribute("data-form-variety", p.form);
    var nav = panel.querySelector(".sr__others");
    nav.innerHTML = "";
    P.forEach(function (q, j) {
      if (j === i) return;
      var b = document.createElement("button");
      b.type = "button"; b.className = "sr__chip"; b.innerHTML = bi(q.fa, q.en);
      b.addEventListener("click", function () { go(j); });
      nav.appendChild(b);
    });
  }
  panel.querySelector(".sr__cta").addEventListener("click", function () {
    var v = this.getAttribute("data-form-variety");
    var box = document.querySelector('#f-varieties input[value="' + v + '"]');
    if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  panel.querySelector(".sr__back").addEventListener("click", function () { leave(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && current >= 0) leave(); });

  /* hero cards and any [data-showroom] link: come here and enter that product */
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-showroom]");
    if (!t) return;
    var i = P.findIndex(function (p) { return p.k === t.getAttribute("data-showroom"); });
    if (i < 0) return;
    e.preventDefault();
    sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    var tries = 0;
    (function wait() {
      if (state === "ready" || state === "fallback") { go(i); return; }
      if (state === "idle") init();
      if (tries++ < 80) setTimeout(wait, 100);
    })();
  });

  /* ---------- fallback ---------- */
  function fallback() {
    state = "fallback";
    sec.classList.add("sr--fallback");
    sec.querySelectorAll(".sr__still").forEach(function (b, i) {
      b.addEventListener("click", function () { go(i); });
    });
  }

  /* ---------- 3D ---------- */
  var state = "idle", T, renderer, scene, camera, raycaster, pointer, clock;
  var items = [], hovered = -1, selected = -1, cam = null, flight = null, running = false, visible = false;
  var drag = null, spinV = 0, spin = 0, tilt = 0;
  var HOME = { pos: null, look: null };

  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  function init() {
    if (state !== "idle") return;
    if (!webgl()) { fallback(); return; }
    state = "loading";
    sec.classList.add("sr--loading");
    import(THREE_URL).then(function (m) { T = m; build(); }).catch(function () { fallback(); });
  }

  function shape(p, src) {
    var a = new Float32Array(src.length);
    for (var i = 0; i < src.length; i += 3) {
      var x = src[i], y = src[i + 1], z = src[i + 2];
      var th = Math.atan2(z, x), t = (y + 1) / 2;
      var w = p.wid * (1 - p.tip * Math.pow(t, 2.2));
      var env = Math.sqrt(Math.max(0, 1 - y * y));
      var n = Math.sin(th * p.wf + Math.sin(y * 2.3 + th) * 1.2) * 0.6 + Math.sin(th * p.wf * 1.7 + y * 4.1) * 0.25 + Math.sin(y * 9 + th * 2) * 0.15;
      var s = 1 + (p.wr * n * env) / Math.max(w, 0.2);
      a[i] = x * w * s + p.sag * (1 - y * y); a[i + 1] = y * p.len; a[i + 2] = z * w * s;
    }
    return a;
  }
  function dateGeo(p, seg) {
    var g = new T.SphereGeometry(1, seg, Math.round(seg * 0.75));
    g.attributes.position.array.set(shape(p, g.attributes.position.array.slice()));
    g.computeVertexNormals();
    return g;
  }
  function dateMat(p) {
    return new T.MeshPhysicalMaterial({ color: p.col, roughness: p.rough, clearcoat: p.coat, clearcoatRoughness: 0.35,
      sheen: 0.35, sheenColor: new T.Color(0x8a5a30) });
  }

  /* canvas textures: marble, lid artwork */
  function marble(size, dark, vein) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d");
    g.fillStyle = dark; g.fillRect(0, 0, size, size);
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = "rgba(255,255,255," + (Math.random() * 0.025) + ")";
      g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    g.strokeStyle = vein; g.lineCap = "round";
    for (var v = 0; v < 9; v++) {
      var x = Math.random() * size, y = Math.random() * size;
      g.lineWidth = 0.6 + Math.random() * 1.6; g.globalAlpha = 0.25 + Math.random() * 0.35;
      g.beginPath(); g.moveTo(x, y);
      for (var s = 0; s < 14; s++) { x += (Math.random() - 0.3) * size * 0.09; y += (Math.random() - 0.5) * size * 0.07; g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  function lidArt(logoImg, name) {
    var W = 1024, H = 680, c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    var grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, "#151210"); grd.addColorStop(1, "#0b0908");
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#c9a052"; g.lineWidth = 6; g.strokeRect(34, 34, W - 68, H - 68);
    g.lineWidth = 2; g.strokeRect(52, 52, W - 104, H - 104);
    /* corner ornaments */
    g.fillStyle = "#c9a052";
    [[52, 52], [W - 52, 52], [52, H - 52], [W - 52, H - 52]].forEach(function (p) {
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore();
    });
    if (logoImg) { var s = 300; g.drawImage(logoImg, W / 2 - s / 2, H / 2 - s / 2 - 46, s, s); }
    g.fillStyle = "#d9b468"; g.textAlign = "center";
    g.font = "600 52px Vazirmatn, Tahoma, sans-serif"; g.fillText(name.fa, W / 2, H - 150);
    g.font = "500 30px Georgia, serif"; g.fillText(name.en.toUpperCase(), W / 2, H - 104);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }

  function envMap() {
    var pm = new T.PMREMGenerator(renderer);
    var es = new T.Scene();
    es.background = new T.Color(0x1a0f08);
    function panelLight(w, h, color, x, y, z, ry, rx) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }));
      m.position.set(x, y, z); m.rotation.y = ry || 0; m.rotation.x = rx || 0; es.add(m);
    }
    panelLight(6, 2, 0xfff0d6, 0, 5, 0, 0, Math.PI / 2);
    panelLight(3, 4, 0xffcf8a, -5, 2, 2, Math.PI / 2);
    panelLight(3, 4, 0x8a6a48, 5, 2, -2, -Math.PI / 2);
    panelLight(8, 1.2, 0x3a2414, 0, -2, -5);
    var rt = pm.fromScene(es, 0.04);
    pm.dispose();
    return rt.texture;
  }

  function makeBox(p, i, logoImg) {
    var W = 1.25, D = 0.82, H = 0.36, t = 0.035;
    var grp = new T.Group();
    var black = new T.MeshPhysicalMaterial({ color: 0x141110, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.5 });
    var gold = new T.MeshStandardMaterial({ color: 0xd6aa55, metalness: 1, roughness: 0.28 });
    var liner = new T.MeshStandardMaterial({ color: p.liner, roughness: 0.55, metalness: 0.35 });
    function part(w, h, d, mat, x, y, z) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m;
    }
    part(W, t, D, black, 0, t / 2, 0);                          // floor
    part(W, H, t, black, 0, H / 2, D / 2 - t / 2);              // front
    part(W, H, t, black, 0, H / 2, -D / 2 + t / 2);             // back
    part(t, H, D, black, W / 2 - t / 2, H / 2, 0);              // right
    part(t, H, D, black, -W / 2 + t / 2, H / 2, 0);             // left
    part(W + 0.006, 0.018, 0.012, gold, 0, H - 0.009, D / 2);   // gold rims
    part(W + 0.006, 0.018, 0.012, gold, 0, H - 0.009, -D / 2);
    part(0.012, 0.018, D, gold, W / 2, H - 0.009, 0);
    part(0.012, 0.018, D, gold, -W / 2, H - 0.009, 0);
    part(W - 2 * t, 0.012, D - 2 * t, liner, 0, H * 0.42, 0);   // tray the dates sit on
    /* dates: one instanced layer plus a few on top */
    var geo = dateGeo(p.g, 40), mat = dateMat(p.g);
    var n = 0, inst = new T.InstancedMesh(geo, mat, 21);
    var m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = 0.098, v = new T.Vector3();
    var cols = 3, rows = 6, cw = (W - 2 * t - 0.06) / cols, rd = (D - 2 * t - 0.04) / rows;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var jx = (Math.random() - 0.5) * 0.03, jz = (Math.random() - 0.5) * 0.015;
      e.set(Math.PI / 2 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.25, Math.PI / 2 + (Math.random() - 0.5) * 0.25);
      q.setFromEuler(e);
      var s = sc * (0.9 + Math.random() * 0.15);
      m4.compose(v.set(-W / 2 + t + 0.03 + cw * (c + 0.5) + jx, H * 0.42 + 0.07, -D / 2 + t + 0.02 + rd * (r + 0.5) + jz), q, new T.Vector3(s, s, s));
      inst.setMatrixAt(n++, m4);
    }
    for (var k = 0; k < 3; k++) {
      e.set(Math.PI / 2 + (Math.random() - 0.5) * 0.4, Math.random() * 3, Math.PI / 2 + (Math.random() - 0.5) * 0.6);
      q.setFromEuler(e);
      m4.compose(v.set(-0.3 + k * 0.3 + (Math.random() - 0.5) * 0.1, H * 0.42 + 0.15, (Math.random() - 0.5) * 0.3), q, new T.Vector3(sc, sc, sc));
      inst.setMatrixAt(n++, m4);
    }
    inst.count = n; inst.castShadow = true; inst.receiveShadow = true;
    grp.add(inst);
    /* lid on a hinge along the back top edge */
    var hinge = new T.Group(); hinge.position.set(0, H, -D / 2); grp.add(hinge);
    var art = lidArt(logoImg, p);
    var lidTop = new T.MeshPhysicalMaterial({ map: art, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.6, metalness: 0.05 });
    var lid = new T.Mesh(new T.BoxGeometry(W + 0.04, 0.06, D + 0.04), [black, black, lidTop, black, black, black]);
    lid.position.set(0, 0.03, (D + 0.04) / 2 - 0.02); lid.castShadow = true; lid.receiveShadow = true;
    hinge.add(lid);
    var rim = new T.Mesh(new T.BoxGeometry(W + 0.05, 0.012, D + 0.05), gold); rim.position.set(0, 0.0, (D + 0.04) / 2 - 0.02); hinge.add(rim);
    /* the date that rises when you enter */
    var hero = new T.Mesh(dateGeo(p.g, 96), dateMat(p.g));
    hero.castShadow = true; hero.scale.setScalar(0.001); hero.visible = false;
    var heroPivot = new T.Group(); heroPivot.add(hero); grp.add(heroPivot);
    heroPivot.position.set(0, H * 0.42 + 0.1, 0);
    /* invisible hit volume covering box and open lid */
    var hit = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 2.0, 24), new T.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 0.35, 0); /* box, open lid and the pedestal below */ hit.userData.i = i; grp.add(hit);
    return { grp: grp, hinge: hinge, hero: hero, heroPivot: heroPivot, hit: hit, inst: inst, H: H };
  }

  function build() {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.8));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    canvasBox.appendChild(renderer.domElement);
    scene = new T.Scene();
    scene.background = new T.Color(0x120a05);
    scene.fog = new T.Fog(0x120a05, 9, 20);
    scene.environment = envMap();
    camera = new T.PerspectiveCamera(36, 1, 0.05, 60);
    raycaster = new T.Raycaster(); pointer = new T.Vector2(-9, -9); clock = new T.Clock();

    scene.add(new T.HemisphereLight(0xffe7c4, 0x1a0e06, 0.55));
    var key = new T.DirectionalLight(0xffe0b0, 0.9); key.position.set(-3, 6, 6); scene.add(key);
    var back = new T.DirectionalLight(0xffc27a, 1.1); back.position.set(0, 4, -8); scene.add(back);

    var floorTex = marble(1024, "#16100c", "#b08a4a"); floorTex.repeat.set(3, 3);
    var floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    /* back wall with a soft warm wash */
    var wall = new T.Mesh(new T.PlaneGeometry(40, 12), new T.MeshStandardMaterial({ color: 0x1d120a, roughness: 0.9 }));
    wall.position.set(0, 6, -6); wall.receiveShadow = true; scene.add(wall);
    /* showroom wall: slim gold light strips and a warm glow behind each pedestal */
    var stripMat = new T.MeshBasicMaterial({ color: 0xf0c47a });
    [-6.1, -3.65, -1.22, 1.22, 3.65, 6.1].forEach(function (x) {
      var st = new T.Mesh(new T.PlaneGeometry(0.035, 4.2), stripMat); st.position.set(x, 2.6, -5.98); scene.add(st);
    });
    var shelf = new T.Mesh(new T.BoxGeometry(14, 0.05, 0.3), new T.MeshStandardMaterial({ color: 0xd6aa55, metalness: 1, roughness: 0.3 }));
    shelf.position.set(0, 4.75, -5.85); scene.add(shelf);
    var gc = document.createElement("canvas"); gc.width = gc.height = 256;
    var gg = gc.getContext("2d"), rg = gg.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, "rgba(255,190,110,0.55)"); rg.addColorStop(0.5, "rgba(200,120,50,0.16)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    gg.fillStyle = rg; gg.fillRect(0, 0, 256, 256);
    var glowTex = new T.CanvasTexture(gc); glowTex.colorSpace = T.SRGBColorSpace;
    [-2.45, 0, 2.45].forEach(function (x) {
      var gl = new T.Mesh(new T.PlaneGeometry(3.6, 3.6), new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      gl.position.set(x, 1.9, -5.9); scene.add(gl);
    });

    var pedTex = marble(512, "#1b1410", "#caa25a");
    var logoImg = new Image(); logoImg.crossOrigin = "anonymous";
    var built = false;
    function finish() {
      if (built) return; built = true;
      P.forEach(function (p, i) {
        var x = (i - 1) * 2.45;
        var ped = new T.Group(); scene.add(ped);
        var col = new T.Mesh(new T.CylinderGeometry(0.98, 1.04, 0.62, 72), new T.MeshStandardMaterial({ map: pedTex, roughness: 0.3, metalness: 0.08 }));
        col.position.y = 0.31; col.castShadow = true; col.receiveShadow = true; ped.add(col);
        var ringMat = new T.MeshStandardMaterial({ color: 0xd6aa55, metalness: 1, roughness: 0.25, emissive: 0xffb54a, emissiveIntensity: 0 });
        var ring = new T.Mesh(new T.TorusGeometry(0.985, 0.014, 12, 120), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.62; ped.add(ring);
        var b = makeBox(p, i, logoImg.complete && logoImg.naturalWidth ? logoImg : null);
        b.grp.position.set(0, 0.62, 0); b.grp.rotation.y = (1 - i) * 0.12; ped.add(b.grp);
        var spot = new T.SpotLight(0xffe2b8, 22, 10, 0.3, 0.85, 2);
        spot.position.set(x + 0.5, 5.4, 2.8); spot.target.position.set(x, 0.85, 0); spot.castShadow = true;
        spot.shadow.mapSize.set(coarse ? 512 : 1024, coarse ? 512 : 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
        scene.add(spot); scene.add(spot.target);
        items.push({ p: p, ped: ped, box: b, ring: ringMat, spot: spot, x: x,
          s: { lift: 0, lid: 0, glow: 0, light: 0, rise: 0 }, g: { lift: 0, lid: 0, glow: 0, light: 0, rise: 0 } });
        var lab = document.createElement("div"); lab.className = "sr__label"; lab.innerHTML = bi(p.fa, p.en);
        labelsEl.appendChild(lab); items[i].label = lab;
      });
      layout(); size(); home(true);
      state = "ready";
      sec.classList.remove("sr--loading"); sec.classList.add("sr--ready");
      bind(); start();
    }
    logoImg.onload = finish; logoImg.onerror = finish; logoImg.src = LOGO;
    setTimeout(finish, 2500);
  }

  /* ---------- layout: a row on wide screens; on tall phone screens a zig-zag going back into the room,
     so all three stay large and visible from a higher camera ---------- */
  function tall() { return wide() < 0.8; }
  function slot(i) {
    if (!tall()) return { x: (i - 1) * 2.45, z: 0, s: 1 };
    return { x: [-0.78, 0.78, -0.78][i], z: [1.9, 0, -1.9][i], s: 0.86 };
  }
  function layout() {
    items.forEach(function (it, i) {
      var q = slot(i);
      it.x = q.x; it.z = q.z;
      it.ped.position.set(q.x, 0, q.z); it.ped.scale.setScalar(q.s);
      it.spot.position.set(q.x + 0.5, 5.4, q.z + 2.8); it.spot.target.position.set(q.x, 0.85, q.z);
    });
  }

  /* ---------- camera ---------- */
  function wide() { var w = canvasBox.clientWidth, h = canvasBox.clientHeight; return w / Math.max(1, h); }
  function homeView() {
    var a = wide();
    /* fit the three pedestals across the screen */
    if (a < 0.8) return { pos: new T.Vector3(0, 7.6, a < 0.55 ? 9.6 : 8.4), look: new T.Vector3(0, 0.3, -0.2) };
    var dist = a >= 1.5 ? 6.4 : a >= 1.2 ? 7.4 : 9.4;
    return { pos: new T.Vector3(0, 2.7, dist), look: new T.Vector3(0, 0.95, 0) };
  }
  function closeView(i) {
    var a = wide(), x = items[i].x, z = items[i].z;
    if (a >= 0.8) return { pos: new T.Vector3(x - 0.55, 2.05, z + 1.95), look: new T.Vector3(x + 0.35, 1.25, z) };
    /* phone: the date sits in the upper half, above the details sheet */
    return { pos: new T.Vector3(x, 2.5, z + 2.5), look: new T.Vector3(x, 0.55, z) };
  }
  function home(now) {
    var v = homeView();
    if (now || !cam) { cam = { pos: v.pos.clone(), look: v.look.clone() }; return; }
    fly(v);
  }
  function fly(v) {
    if (reduce) {
      sec.classList.add("sr--fade");
      setTimeout(function () { cam.pos.copy(v.pos); cam.look.copy(v.look); sec.classList.remove("sr--fade"); }, 220);
      return;
    }
    var from = { pos: cam.pos.clone(), look: cam.look.clone() };
    var mid = from.pos.clone().lerp(v.pos, 0.5); mid.y += 0.6 + from.pos.distanceTo(v.pos) * 0.08;
    flight = { t0: performance.now(), dur: 1500, from: from, to: v, mid: mid };
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ---------- states ---------- */
  function setGoals() {
    items.forEach(function (it, i) {
      var inside = current === i, on = inside || (current < 0 && (hovered === i || selected === i));
      it.g.lift = on && !inside ? 1 : 0;
      it.g.lid = on ? 1 : 0;
      it.g.glow = on && !inside ? 1 : 0;
      it.g.light = current >= 0 ? (inside ? 1.2 : -0.6) : (on ? 1 : 0);
      it.g.rise = inside ? 1 : 0;
      if (reduce) Object.keys(it.g).forEach(function (k) { it.s[k] = it.g[k]; });
    });
    var show = current < 0 && (hovered >= 0 || selected >= 0);
    tagEl.classList.toggle("is-on", show);
    renderer.domElement.style.cursor = current < 0 && hovered >= 0 ? "pointer" : (current >= 0 ? (drag ? "grabbing" : "grab") : "");
  }
  function go(i) {
    if (state === "fallback") { current = i; fillPanel(i); panel.hidden = false; sec.classList.add("sr--inside"); return; }
    if (state !== "ready") return;
    var was = current;
    current = i; selected = -1; hovered = -1;
    fillPanel(i); panel.hidden = false;
    sec.classList.add("sr--inside");
    spin = 0.35; spinV = 0.3; tilt = 0;
    if (was >= 0 && was !== i) {
      /* product to product: the camera travels over the room */
      fly(closeView(i));
    } else fly(closeView(i));
    setGoals();
    panel.querySelector(".sr__back").focus({ preventScroll: true });
  }
  function leave() {
    if (current < 0) return;
    var i = current;
    current = -1;
    sec.classList.remove("sr--inside");
    panel.hidden = true;
    if (state === "ready") { home(); setGoals(); }
    var b = sec.querySelector(".sr__hint"); if (b) b.focus && b.focus({ preventScroll: true });
    return i;
  }

  /* ---------- input ---------- */
  function pick(e) {
    var r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(items.map(function (it) { return it.box.hit; }), false);
    return hits.length ? hits[0].object.userData.i : -1;
  }
  var mouse = { x: 0, y: 0 };
  function bind() {
    var el = renderer.domElement;
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (drag) {
        spinV = (e.clientX - drag.x) * 0.012; tilt = Math.max(-0.6, Math.min(0.6, tilt + (e.clientY - drag.y) * 0.006));
        spin += spinV; drag.x = e.clientX; drag.y = e.clientY; return;
      }
      if (e.pointerType === "mouse" && current < 0 && !flight) {
        var h = pick(e);
        if (h !== hovered) { hovered = h; setGoals(); }
      }
    });
    el.addEventListener("pointerleave", function () { if (hovered >= 0) { hovered = -1; setGoals(); } mouse.x = mouse.y = 0; });
    var down = null;
    el.addEventListener("pointerdown", function (e) {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (current >= 0) { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); setGoals(); }
    });
    el.addEventListener("pointerup", function (e) {
      var tap = down && Math.abs(e.clientX - down.x) < 8 && Math.abs(e.clientY - down.y) < 8;
      if (drag) { drag = null; setGoals(); }
      down = null;
      if (!tap || flight) return;
      if (current >= 0) return;
      var h = pick(e);
      if (e.pointerType === "mouse") { if (h >= 0) go(h); return; }
      /* touch and pen: first tap opens the box, second tap enters */
      if (h < 0) { selected = -1; setGoals(); return; }
      if (selected === h) go(h); else { selected = h; setGoals(); }
    });
    /* keyboard: the hidden buttons in the stage enter each product */
    sec.querySelectorAll(".sr__key").forEach(function (b, i) {
      b.addEventListener("focus", function () { if (current < 0) { selected = i; setGoals(); } });
      b.addEventListener("blur", function () { if (selected === i) { selected = -1; setGoals(); } });
      b.addEventListener("click", function () { go(i); });
    });
    window.addEventListener("resize", size);
  }
  function size() {
    if (!renderer) return;
    var w = canvasBox.clientWidth, h = canvasBox.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (items.length) layout();
    if (cam && !flight) { var v = current < 0 ? homeView() : closeView(current); cam.pos.copy(v.pos); cam.look.copy(v.look); }
  }

  /* ---------- loop ---------- */
  var v3 = null;
  function damp(s, g, k, dt) { return s + (g - s) * (1 - Math.exp(-k * dt)); }
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, clock.getDelta()), now = performance.now();
    if (!v3) v3 = new T.Vector3();
    /* camera */
    if (flight) {
      var t = Math.min(1, (now - flight.t0) / flight.dur), e = ease(t);
      var a = flight.from.pos, b = flight.to.pos, m = flight.mid;
      cam.pos.set(
        (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * m.x + e * e * b.x,
        (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * m.y + e * e * b.y,
        (1 - e) * (1 - e) * a.z + 2 * (1 - e) * e * m.z + e * e * b.z);
      cam.look.copy(flight.from.look).lerp(flight.to.look, e);
      if (t >= 1) flight = null;
    }
    var par = reduce ? 0 : (current < 0 ? 0.28 : 0.08);
    camera.position.set(cam.pos.x + mouse.x * par, cam.pos.y - mouse.y * par * 0.5, cam.pos.z);
    if (current < 0 && (hovered >= 0 || selected >= 0) && !flight) {
      var f = items[hovered >= 0 ? hovered : selected];
      v3.copy(cam.look); v3.x += f.x * 0.12; camera.lookAt(v3);
    } else camera.lookAt(cam.look);
    /* products */
    items.forEach(function (it, i) {
      var s = it.s, g = it.g;
      s.lift = damp(s.lift, g.lift, 7, dt); s.lid = damp(s.lid, g.lid, s.lid < g.lid ? 4.2 : 6, dt);
      s.glow = damp(s.glow, g.glow, 6, dt); s.light = damp(s.light, g.light, 5, dt); s.rise = damp(s.rise, g.rise, 3.2, dt);
      var b = it.box;
      b.grp.position.y = 0.62 + s.lift * 0.14; b.grp.position.z = s.lift * 0.22;
      b.grp.scale.setScalar(1 + s.lift * 0.04);
      /* lid: a quick swing with a soft settle */
      var o = s.lid; b.hinge.rotation.x = -(o * 1.92 + Math.sin(o * Math.PI) * 0.06);
      it.ring.emissiveIntensity = s.glow * 2.2;
      it.spot.intensity = 22 + s.light * 20;
      /* the rising date */
      var r = s.rise;
      b.hero.visible = r > 0.01;
      b.hero.scale.setScalar(0.098 + r * 0.16);
      b.heroPivot.position.y = b.H * 0.42 + 0.1 + r * 0.72;
      if (current === i) {
        if (!drag) { spinV *= 0.95; spin += spinV * dt * 2 + (reduce ? 0 : dt * 0.35); }
        /* lying on its side, turning slowly like on a turntable; drag to turn and tilt it */
        b.hero.rotation.set(0.22 + tilt, spin, Math.PI / 2 - 0.12);
      }
      /* label under the pedestal */
      v3.set(it.x, 0.05, it.z + 1.15 * it.ped.scale.x).project(camera);
      var cw = canvasBox.clientWidth, ch = canvasBox.clientHeight;
      it.label.style.transform = "translate(" + ((v3.x + 1) / 2 * cw).toFixed(1) + "px," + ((1 - v3.y) / 2 * ch).toFixed(1) + "px) translate(-50%, 0)";
      it.label.classList.toggle("is-on", (hovered === i || selected === i) && current < 0);
    });
    /* "Enter" tag above the active box */
    var a = hovered >= 0 ? hovered : selected;
    if (a >= 0 && current < 0) {
      v3.set(items[a].x, 2.45, items[a].z + 0.1).project(camera);
      tagEl.style.transform = "translate(" + ((v3.x + 1) / 2 * canvasBox.clientWidth).toFixed(1) + "px," + ((1 - v3.y) / 2 * canvasBox.clientHeight).toFixed(1) + "px) translate(-50%, -100%)";
    }
    renderer.render(scene, camera);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; clock.getDelta(); requestAnimationFrame(loop); }
  function stop() { running = false; }

  /* load when near; draw only while on screen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) init(); }, { rootMargin: "120% 0px 120% 0px" }).observe(sec);
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && state === "ready") start(); else stop();
    }, { threshold: 0.01 }).observe(stageEl);
  } else { visible = true; init(); }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (state === "ready") start(); });

  window.GPD_SHOWROOM = {
    state: function () { return state; },
    hover: function (i) { hovered = i; if (state === "ready") setGoals(); },
    enter: go, leave: leave,
    current: function () { return current; },
    info: function () { return items.map(function (it) { return { lid: +it.s.lid.toFixed(2), lift: +it.s.lift.toFixed(2), rise: +it.s.rise.toFixed(2) }; }); }
  };
})();
