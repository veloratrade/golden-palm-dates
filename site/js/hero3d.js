/* Hero: one load sequence, the three.js gold medallion with orbiting dates, pointer and
   gyroscope tilt, and a CSS 3D fallback. three.js r160 is self-hosted in ../vendor/. */
var THREE_URL = new URL("../vendor/three.module.min.js", (document.currentScript && document.currentScript.src) || location.href).href;
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hero = document.getElementById("hero");
  var stage = document.getElementById("x-stage");
  var orb = document.getElementById("x-orb");
  var coin = document.getElementById("x-coin");
  var emblem = document.getElementById("x-emblem");

  /* One load sequence: background, emblem, then copy line by line, then the gold sweep. */
  var started = false;
  function go() {
    if (started) return;
    started = true;
    requestAnimationFrame(function () { root.classList.add("x-ready"); hero.classList.add("is-in"); });
  }
  var bg = hero.querySelector(".x-hero__poster");
  if (!bg || bg.complete) go(); else { bg.addEventListener("load", go); bg.addEventListener("error", go); }
  setTimeout(go, 1200);

  /* Pointer and gyroscope input, shared by the 3D scene and the CSS fallback */
  var input = { x: 0, y: 0 };
  window.GPD_HERO = { input: input, use3D: false, orientEvents: 0 };
  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var r = hero.getBoundingClientRect();
    input.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    input.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  hero.addEventListener("pointerleave", function () { input.x = 0; input.y = 0; });
  function clamp(v) { return Math.max(-1, Math.min(1, v)); }
  function onOrient(e) {
    if (e.gamma == null) return;
    window.GPD_HERO.orientEvents++;
    input.x = clamp(e.gamma / 30);
    input.y = clamp((e.beta - 45) / 30);
  }
  if (!reduce && "DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches) {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      /* iOS asks once, on the first touch of the hero; a refusal just leaves the scene still */
      hero.addEventListener("pointerdown", function ask() {
        hero.removeEventListener("pointerdown", ask);
        DeviceOrientationEvent.requestPermission().then(function (s) {
          if (s === "granted") window.addEventListener("deviceorientation", onOrient);
        }).catch(function () {});
      });
    } else {
      window.addEventListener("deviceorientation", onOrient);
    }
  }

  /* Pause anything animated while the hero is off-screen */
  var heroVisible = true, onVisibility = [];
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting && !document.hidden;
      onVisibility.forEach(function (f) { f(); });
    }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () {
    heroVisible = !document.hidden && hero.getBoundingClientRect().bottom > 0;
    onVisibility.forEach(function (f) { f(); });
  });

  /* CSS 3D fallback: the emblem tilts on layered parallax */
  var cssRaf = 0, cur = { x: 0, y: 0 }, use3D = false;
  function cssLoop() {
    cssRaf = 0;
    if (use3D || reduce || !heroVisible) return;
    cur.x += (input.x - cur.x) * 0.08;
    cur.y += (input.y - cur.y) * 0.08;
    coin.style.setProperty("--ry", (cur.x * 18).toFixed(2) + "deg");
    coin.style.setProperty("--rx", (-cur.y * 14).toFixed(2) + "deg");
    cssRaf = requestAnimationFrame(cssLoop);
  }
  function kickCss() { if (!cssRaf && !use3D && !reduce && heroVisible) cssRaf = requestAnimationFrame(cssLoop); }
  onVisibility.push(kickCss);
  kickCss();

  /* The real-time three.js medallion */
  function hasWebGL() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  if (reduce || !hasWebGL()) { setTimeout(function () { document.dispatchEvent(new Event("gpd:3d")); }, 0); return; }
  var ready = emblem.complete ? Promise.resolve() : new Promise(function (res) { emblem.addEventListener("load", res); emblem.addEventListener("error", res); });
  /* three.js (~165 KB compressed) is fetched only after the page has loaded, so it never
     competes with the first view; the CSS medallion shows until the 3D scene is ready. */
  var afterLoad = new Promise(function (res) { if (document.readyState === "complete") res(); else window.addEventListener("load", res); });
  afterLoad.then(function () {
    var timeout = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, 12000); });
    return Promise.race([import(THREE_URL), timeout]);
  })
    .then(function (THREE) { return ready.then(function () { start3D(THREE); }); })
    .catch(function () { /* the CSS emblem stays */ })
    .then(function () { document.dispatchEvent(new Event("gpd:3d")); });

  function glowTexture(THREE, inner, outer) {
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d"), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, inner); grad.addColorStop(1, outer);
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function start3D(THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    var canvas = renderer.domElement;
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity 1.2s ease";
    stage.appendChild(canvas);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    /* Daylight environment: warm sky, sand ground, a soft window and a palm-green bounce */
    var env = new THREE.Scene();
    var skyGeo = new THREE.SphereGeometry(20, 32, 16);
    var sky = new THREE.Color("#fffaf0"), ground = new THREE.Color("#cdb58a"), colors = [], pos = skyGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var c = ground.clone().lerp(sky, (pos.getY(i) / 20 + 1) / 2);
      colors.push(c.r, c.g, c.b);
    }
    skyGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    env.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    function panel(color, w, h, x, y, z) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    panel("#ffffff", 10, 6, 6, 8, 8);
    panel("#fff3dc", 6, 10, -10, 2, 4);
    panel("#1f4a36", 12, 4, -4, -9, 6);
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.04).texture;

    scene.add(new THREE.HemisphereLight("#fffaf0", "#cdb58a", 0.9));
    var sun = new THREE.DirectionalLight("#fff1d6", 2.2); sun.position.set(4, 6, 8); scene.add(sun);
    var fill = new THREE.DirectionalLight("#e8f0e6", 0.6); fill.position.set(-6, -2, 4); scene.add(fill);

    var rig = new THREE.Group(); scene.add(rig);
    var tilt = new THREE.Group(); rig.add(tilt);

    /* The gold medallion */
    var medal = new THREE.Group(); tilt.add(medal);
    var gold = new THREE.MeshStandardMaterial({ color: "#d4ab55", metalness: 1, roughness: 0.26 });
    var satin = new THREE.MeshStandardMaterial({ color: "#b48d3f", metalness: 1, roughness: 0.5 });
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 96, 1), [gold, satin, satin]);
    disc.rotation.x = Math.PI / 2; medal.add(disc);
    [0.09, -0.09].forEach(function (z) {
      var rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 20, 120), gold); rim.position.z = z; medal.add(rim);
      var line = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.012, 8, 120), gold); line.position.z = z; medal.add(line);
    });
    /* three r160 sizes an <img> texture by its rendered CSS width, which breaks the upload
       (GL_INVALID_VALUE, blank face); hand it a canvas at the image's natural size instead. */
    var ec = document.createElement("canvas");
    ec.width = emblem.naturalWidth || 512; ec.height = emblem.naturalHeight || 512;
    ec.getContext("2d").drawImage(emblem, 0, 0, ec.width, ec.height);
    var tex = new THREE.CanvasTexture(ec);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    var logoMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, metalness: 0.9, roughness: 0.2, emissive: "#6a4a12", emissiveIntensity: 0.18 });
    var front = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), logoMat); front.position.z = 0.092; medal.add(front);
    var back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), logoMat); back.position.z = -0.092; back.rotation.y = Math.PI; medal.add(back);

    /* A warm glow behind it */
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, "rgba(232,196,110,0.55)", "rgba(232,196,110,0)"), depthWrite: false, transparent: true }));
    glow.scale.set(4.4, 4.4, 1); glow.position.z = -0.8; rig.add(glow);

    /* Glossy dates orbiting */
    var orbit = new THREE.Group(); orbit.rotation.set(0.42, 0, -0.18); tilt.add(orbit);
    var dateGeo = new THREE.SphereGeometry(1, 32, 20);
    var tones = ["#6b3214", "#7a3c17", "#5a2a10", "#8a4b1c"];
    var dates = [];
    for (var d = 0; d < 9; d++) {
      var mat = new THREE.MeshPhysicalMaterial({ color: tones[d % tones.length], roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
      var m = new THREE.Mesh(dateGeo, mat);
      var size = 0.85 + Math.random() * 0.35;
      m.scale.set(0.13 * size, 0.13 * size, 0.29 * size);
      orbit.add(m);
      dates.push({ mesh: m, a: (d / 9) * Math.PI * 2, r: 1.75 + (d % 3) * 0.28, speed: 0.16 + (d % 4) * 0.03, y: ((d % 5) - 2) * 0.12, spin: 0.4 + Math.random() * 0.6 });
    }

    /* Fine gold dust */
    var N = 360, dust = new Float32Array(N * 3);
    for (var k = 0; k < N; k++) {
      dust[k * 3] = (Math.random() - 0.5) * 7;
      dust[k * 3 + 1] = (Math.random() - 0.5) * 5;
      dust[k * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
    var points = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      map: glowTexture(THREE, "rgba(184,145,63,1)", "rgba(184,145,63,0)"), color: "#c9a14a",
      size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false
    }));
    rig.add(points);

    /* Place the medallion where the CSS emblem sits, so layout and RTL decide it */
    function layout() {
      var w = hero.clientWidth, h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var hr = hero.getBoundingClientRect(), or = orb.getBoundingClientRect();
      var vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z, vw = vh * camera.aspect;
      var cx = (or.left + or.width / 2 - hr.left) / w, cy = (or.top + or.height / 2 - hr.top) / h;
      rig.position.set((cx - 0.5) * vw, -(cy - 0.5) * vh, 0);
      rig.scale.setScalar(((or.width / 2) / h) * vh * 0.72);
    }
    layout();
    if ("ResizeObserver" in window) new ResizeObserver(layout).observe(hero); else window.addEventListener("resize", layout);
    new MutationObserver(function () { requestAnimationFrame(layout); }).observe(root, { attributes: true, attributeFilter: ["dir"] });

    var raf = 0, t0 = performance.now(), sm = { x: 0, y: 0 };
    function frame(now) {
      raf = 0;
      if (!heroVisible) return;
      var t = (now - t0) / 1000;
      sm.x += (input.x - sm.x) * 0.06;
      sm.y += (input.y - sm.y) * 0.06;
      tilt.rotation.x = sm.y * 0.35;
      tilt.rotation.y = sm.x * 0.5;
      medal.rotation.y = t * 0.32;
      medal.position.y = Math.sin(t * 0.8) * 0.05;
      dates.forEach(function (o) {
        var a = o.a + t * o.speed;
        o.mesh.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.9 + o.a) * 0.06, Math.sin(a) * o.r);
        o.mesh.rotation.set(t * o.spin * 0.5, -a, 0.4 + Math.sin(t * o.spin) * 0.3);
      });
      points.rotation.y = t * 0.025;
      points.position.y = Math.sin(t * 0.3) * 0.08;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && heroVisible) raf = requestAnimationFrame(frame); }
    onVisibility.push(kick);

    try { renderer.render(scene, camera); } catch (e) { canvas.remove(); return; }
    use3D = true;
    window.GPD_HERO.use3D = true;
    hero.classList.add("is-3d");
    canvas.style.opacity = "1";
    kick();
  }
})();
