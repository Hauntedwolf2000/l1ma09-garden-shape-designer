/* ==========================================================
   garden3d.js – the realistic 3D garden (three.js, bundled locally).
   The learner builds here: tap an element to select it, drag it to
   slide it, and watch turns and flips happen in 3D. Drag empty ground
   to walk around the garden; scroll or pinch-free buttons zoom.
   Every element is still made of the shapes it teaches:
   tree = cylinder + cones, lamp = cylinder + sphere, bench = cuboids…
   Flat (2D) elements lie on the lawn; solids (3D) stand up.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- procedural textures (no image files, nothing downloaded) ---------- */
  function canvasTex(size, draw, repeat) {
    var T = window.THREE, c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); }
    return t;
  }
  function grassTex() {
    return canvasTex(256, function (g, n) {
      g.fillStyle = '#4a8a2c'; g.fillRect(0, 0, n, n);
      var r = rng(7);
      for (var i = 0; i < 2600; i++) {
        var x = r() * n, y = r() * n, l = 4 + r() * 7, sh = 70 + r() * 70 | 0;
        g.strokeStyle = 'rgba(' + (40 + r() * 50 | 0) + ',' + sh + ',' + (20 + r() * 30 | 0) + ',.7)';
        g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - l); g.stroke();
      }
    }, 24);
  }
  /* mown lawn: one stripe shade per garden square, so the squares can still be counted */
  function lawnTex(cols, rows) {
    var T = window.THREE, c = document.createElement('canvas'), P = 48;
    c.width = cols * P; c.height = rows * P;
    var g = c.getContext('2d'), r = rng(11);
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      g.fillStyle = (x + y) % 2 ? '#5c9e34' : '#4f902b'; g.fillRect(x * P, y * P, P, P);
    }
    for (var i = 0; i < 9000; i++) {
      var px = r() * c.width, py = r() * c.height;
      g.strokeStyle = 'rgba(' + (50 + r() * 60 | 0) + ',' + (110 + r() * 70 | 0) + ',' + (30 + r() * 30 | 0) + ',.55)';
      g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - .5) * 2, py - 3 - r() * 4); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2;
    for (var gx = 1; gx < cols; gx++) { g.beginPath(); g.moveTo(gx * P, 0); g.lineTo(gx * P, c.height); g.stroke(); }
    for (var gy = 1; gy < rows; gy++) { g.beginPath(); g.moveTo(0, gy * P); g.lineTo(c.width, gy * P); g.stroke(); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  }
  function woodTex() {
    return canvasTex(128, function (g, n) {
      g.fillStyle = '#b5814c'; g.fillRect(0, 0, n, n);
      var r = rng(3);
      for (var i = 0; i < 40; i++) { g.strokeStyle = 'rgba(90,55,25,' + (.15 + r() * .25) + ')'; g.lineWidth = 1 + r() * 2; var y = r() * n; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(n * .3, y + (r() - .5) * 8, n * .7, y + (r() - .5) * 8, n, y); g.stroke(); }
    }, 1);
  }
  function soilTex() {
    return canvasTex(128, function (g, n) {
      g.fillStyle = '#5a3a24'; g.fillRect(0, 0, n, n);
      var r = rng(5);
      for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (60 + r() * 60 | 0) + ',' + (35 + r() * 35 | 0) + ',' + (20 + r() * 20 | 0) + ',.8)'; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 3); }
    }, 2);
  }
  function sandTex() {
    return canvasTex(128, function (g, n) {
      g.fillStyle = '#ecd08c'; g.fillRect(0, 0, n, n);
      var r = rng(9);
      for (var i = 0; i < 1400; i++) { g.fillStyle = 'rgba(' + (200 + r() * 55 | 0) + ',' + (170 + r() * 50 | 0) + ',' + (100 + r() * 50 | 0) + ',.7)'; g.fillRect(r() * n, r() * n, 1, 1); }
    }, 2);
  }
  function stoneTex() {
    return canvasTex(128, function (g, n) {
      g.fillStyle = '#d9cfbd'; g.fillRect(0, 0, n, n);
      var r = rng(13);
      for (var i = 0; i < 700; i++) { var v = 170 + r() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + (v - 8) + ',' + (v - 22) + ',.5)'; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 3); }
    }, 1);
  }

  /* ---------- shared materials ---------- */
  var M = null;
  function mats() {
    if (M) return M;
    var T = window.THREE, std = function (o) { return new T.MeshStandardMaterial(o); };
    M = {
      wood: std({ map: woodTex(), roughness: .75 }),
      woodDark: std({ color: 0x6e4826, roughness: .8 }),
      soil: std({ map: soilTex(), roughness: 1 }),
      sand: std({ map: sandTex(), roughness: 1 }),
      stone: std({ map: stoneTex(), roughness: .9 }),
      stoneGrey: std({ color: 0x9aa3ac, roughness: .85, flatShading: true }),
      gravel: std({ color: 0xc9ccd0, roughness: 1 }),
      water: std({ color: 0x1f78b8, roughness: .06, metalness: .3, transparent: true, opacity: .9 }),
      waterLight: std({ color: 0xbfe8ff, roughness: .1, transparent: true, opacity: .7 }),
      leaf: std({ color: 0x3f8a2c, roughness: .8 }),
      leafLight: std({ color: 0x5aa83a, roughness: .8 }),
      lily: std({ color: 0x4f9a2f, roughness: .7, side: T.DoubleSide }),
      bark: std({ color: 0x6d4423, roughness: .95 }),
      stem: std({ color: 0x3d7a26, roughness: .8 }),
      pink: std({ color: 0xff6fa8, roughness: .6 }),
      yellow: std({ color: 0xffd23f, roughness: .6 }),
      purple: std({ color: 0xa25ee8, roughness: .6 }),
      white: std({ color: 0xffffff, roughness: .6 }),
      gold: std({ color: 0xe8b93a, roughness: .35, metalness: .55 }),
      metal: std({ color: 0x2f3438, roughness: .4, metalness: .7 }),
      glow: std({ color: 0xfff1b0, emissive: 0xffd65a, emissiveIntensity: 1.1, roughness: .3 }),
      hedge: std({ color: 0x2f6e22, roughness: 1 })
    };
    return M;
  }

  /* ---------- element models (base pose: x = across, z = down the plan, -z = plan top) ---------- */
  function mesh(geo, mat, x, y, z) { var m = new window.THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; return m; }
  function flower(T, r) {
    var g = new T.Group(), m = mats(), h = .16 + r() * .12;
    g.add(mesh(new T.CylinderGeometry(.012, .012, h, 5), m.stem, 0, h / 2, 0));
    var col = [m.pink, m.yellow, m.purple, m.white][r() * 4 | 0];
    for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2; g.add(mesh(new T.SphereGeometry(.034, 8, 6), col, Math.cos(a) * .04, h, Math.sin(a) * .04)); }
    g.add(mesh(new T.SphereGeometry(.028, 8, 6), m.yellow, 0, h + .01, 0));
    g.rotation.y = r() * 6;
    return g;
  }
  function triShape(T, w, h, inset) {
    var s = new T.Shape(), x0 = -w / 2 + inset, x1 = w / 2 - inset * 2.4, z0 = -h / 2 + inset * 2.4, z1 = h / 2 - inset;
    // plan points (left-top, left-bottom, right-bottom) -> shape (x, -z)
    s.moveTo(x0, -z0); s.lineTo(x0, -z1); s.lineTo(x1, -z1); s.closePath();
    return s;
  }
  function insideTri(x, z, w, h) { var u = (x + w / 2) / w, v = (z + h / 2) / h; return v > u + .08; }
  function build(type, id) {
    var T = window.THREE, m = mats(), g = new T.Group(), c = App.GARDEN[type], w = c.w, h = c.h, r = rng(hash(type) + id * 7919), i;
    switch (type) {
      case 'flowerbed': {
        var bw = w - .12, bh = h - .12, t = .08, H = .22;
        g.add(mesh(new T.BoxGeometry(bw, H, t), m.wood, 0, H / 2, -bh / 2 + t / 2));
        g.add(mesh(new T.BoxGeometry(bw, H, t), m.wood, 0, H / 2, bh / 2 - t / 2));
        g.add(mesh(new T.BoxGeometry(t, H, bh), m.wood, -bw / 2 + t / 2, H / 2, 0));
        g.add(mesh(new T.BoxGeometry(t, H, bh), m.wood, bw / 2 - t / 2, H / 2, 0));
        g.add(mesh(new T.BoxGeometry(bw - t * 2, .04, bh - t * 2), m.soil, 0, H - .04, 0));
        for (i = 0; i < 26; i++) { var f = flower(T, r); f.position.set((r() - .5) * (bw - .3), H - .03, (r() - .5) * (bh - .3)); g.add(f); }
        break;
      }
      case 'bedRound': {
        var R = w / 2 - .08;
        g.add(mesh(new T.CylinderGeometry(R, R, .2, 40, 1, true), m.stone, 0, .1, 0));
        var rim = mesh(new T.TorusGeometry(R, .05, 8, 40), m.stone, 0, .2, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
        g.add(mesh(new T.CylinderGeometry(R - .02, R - .02, .16, 40), m.soil, 0, .08, 0));
        for (i = 0; i < 18; i++) { var a = r() * Math.PI * 2, d = Math.sqrt(r()) * (R - .18), f2 = flower(T, r); f2.position.set(Math.cos(a) * d, .16, Math.sin(a) * d); g.add(f2); }
        break;
      }
      case 'bedTri': case 'rocks': {
        var rocks = type === 'rocks';
        var outer = triShape(T, w, h, .06), geo = new T.ExtrudeGeometry(outer, { depth: rocks ? .06 : .2, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 });
        geo.rotateX(-Math.PI / 2);
        g.add(mesh(geo, rocks ? m.gravel : m.wood));
        if (!rocks) {
          var inner = new T.ExtrudeGeometry(triShape(T, w, h, .16), { depth: .21, bevelEnabled: false }); inner.rotateX(-Math.PI / 2);
          g.add(mesh(inner, m.soil));
          for (i = 0; i < 40 && g.children.length < 18; i++) { var fx = (r() - .5) * w, fz = (r() - .5) * h; if (!insideTri(fx, fz, w * .82, h * .82)) continue; var f3 = flower(T, r); f3.position.set(fx * .82, .2, fz * .82); g.add(f3); }
        } else {
          for (i = 0; i < 60 && g.children.length < 9; i++) {
            var rx = (r() - .5) * w, rz = (r() - .5) * h; if (!insideTri(rx, rz, w * .8, h * .8)) continue;
            var s = .1 + r() * .16, rock = mesh(new T.DodecahedronGeometry(s, 0), m.stoneGrey, rx * .8, s * .55, rz * .8);
            rock.scale.y = .6 + r() * .4; rock.rotation.set(r() * 3, r() * 3, r() * 3); g.add(rock);
          }
        }
        break;
      }
      case 'pond': {
        var PR = w / 2 - .1;
        for (i = 0; i < 22; i++) { var pa = i / 22 * Math.PI * 2, st = mesh(new T.DodecahedronGeometry(.11 + r() * .05, 0), m.stoneGrey, Math.cos(pa) * PR, .05, Math.sin(pa) * PR); st.scale.y = .55; st.rotation.y = r() * 3; g.add(st); }
        var water = mesh(new T.CircleGeometry(PR - .04, 40), m.water, 0, .05, 0); water.rotation.x = -Math.PI / 2; water.castShadow = false; g.add(water);
        for (i = 0; i < 3; i++) { var lp = mesh(new T.CircleGeometry(.12, 16, .4, Math.PI * 1.8), m.lily, (r() - .5) * PR, .062, (r() - .5) * PR); lp.rotation.x = -Math.PI / 2; g.add(lp); }
        var ripple = mesh(new T.RingGeometry(.15, .18, 32), m.waterLight, 0, .056, 0); ripple.rotation.x = -Math.PI / 2; ripple.userData.ripple = true; g.add(ripple);
        break;
      }
      case 'path':
        g.add(mesh(new T.BoxGeometry(.9, .06, .9), m.stone, 0, .03, 0));
        break;
      case 'tree': {
        g.add(mesh(new T.CylinderGeometry(.07, .09, .7, 10), m.bark, 0, .35, 0));
        [[.42, .62, .55], [.34, .55, .9], [.24, .45, 1.2]].forEach(function (l, k) { g.add(mesh(new T.ConeGeometry(l[0], l[1], 14), k % 2 ? m.leafLight : m.leaf, 0, l[2], 0)); });
        g.userData.sway = r() * 6;
        break;
      }
      case 'bench': {
        var L = w - .2, sd = h * .62, sy = .42;
        for (i = 0; i < 3; i++) g.add(mesh(new T.BoxGeometry(L, .05, sd / 3 - .03), m.wood, 0, sy, -sd / 2 + (i + .5) * sd / 3 + .08));
        [-1, 1].forEach(function (sx) {
          g.add(mesh(new T.BoxGeometry(.07, sy, .07), m.metal, sx * (L / 2 - .2), sy / 2, .22));
          g.add(mesh(new T.BoxGeometry(.07, .9, .07), m.metal, sx * (L / 2 - .2), .45, -.24));
          g.add(mesh(new T.BoxGeometry(.06, .05, sd + .02), m.metal, sx * (L / 2 - .2), sy - .04, .06));
        });
        for (i = 0; i < 2; i++) g.add(mesh(new T.BoxGeometry(L, .1, .04), m.wood, 0, .66 + i * .16, -.26));   // backrest: plan top (-z)
        break;
      }
      case 'sandbox': {
        var sw = w - .12, t2 = .1, H2 = .26;
        g.add(mesh(new T.BoxGeometry(sw, H2, t2), m.wood, 0, H2 / 2, -sw / 2 + t2 / 2));
        g.add(mesh(new T.BoxGeometry(sw, H2, t2), m.wood, 0, H2 / 2, sw / 2 - t2 / 2));
        g.add(mesh(new T.BoxGeometry(t2, H2, sw), m.wood, -sw / 2 + t2 / 2, H2 / 2, 0));
        g.add(mesh(new T.BoxGeometry(t2, H2, sw), m.wood, sw / 2 - t2 / 2, H2 / 2, 0));
        g.add(mesh(new T.BoxGeometry(sw - t2 * 2, .18, sw - t2 * 2), m.sand, 0, .09, 0));
        var bucket = mesh(new T.CylinderGeometry(.09, .07, .16, 14), m.pink, .35, .26, .3); g.add(bucket);
        break;
      }
      case 'fountain': {
        g.add(mesh(new T.CylinderGeometry(.92, .96, .3, 40), m.stone, 0, .15, 0));
        g.add(mesh(new T.CylinderGeometry(.8, .8, .04, 40), m.water, 0, .29, 0));
        g.add(mesh(new T.CylinderGeometry(.12, .16, .7, 16), m.stone, 0, .55, 0));
        g.add(mesh(new T.CylinderGeometry(.42, .3, .1, 32), m.stone, 0, .9, 0));
        g.add(mesh(new T.CylinderGeometry(.36, .36, .03, 32), m.water, 0, .95, 0));
        for (i = 0; i < 10; i++) { var dr = mesh(new T.SphereGeometry(.035, 8, 6), m.waterLight, 0, 1, 0); dr.castShadow = false; dr.userData.drop = i / 10; g.add(dr); }
        break;
      }
      case 'statue': {
        var pyr = mesh(new T.ConeGeometry(.42, .8, 4), m.gold, 0, .4, 0); pyr.rotation.y = Math.PI / 4; g.add(pyr);
        break;
      }
      case 'lamp': {
        g.add(mesh(new T.CylinderGeometry(.08, .1, .08, 16), m.metal, 0, .04, 0));
        g.add(mesh(new T.CylinderGeometry(.035, .035, 1.4, 12), m.metal, 0, .74, 0));
        var globe = mesh(new T.SphereGeometry(.16, 24, 16), m.glow, 0, 1.55, 0); globe.castShadow = false; g.add(globe);
        break;
      }
    }
    return g;
  }

  /* ---------- the scene ---------- */
  function Scene(container, opt) {
    var T = window.THREE, self = this;
    this.opt = opt; this.cols = opt.cols; this.rows = opt.rows; this.items = {}; this.sel = null; this.alive = true;
    var W = container.clientWidth || 600, H = container.clientHeight || 400;
    var renderer = this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * (App.scale || 1) + .25));
    renderer.setSize(W, H, false);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.className = 'g3d__canvas';
    renderer.domElement.setAttribute('aria-label', '3D garden. Tap an element to select it, drag it to slide it, drag the ground to look around.');
    renderer.domElement.setAttribute('role', 'img');
    container.appendChild(renderer.domElement);
    this.container = container;

    var scene = this.scene = new T.Scene();
    scene.background = new T.Color(0x9fd0f0);
    scene.fog = new T.Fog(0xcfe9f7, 26, 60);
    // sky dome with a soft gradient
    var sky = new T.Mesh(new T.SphereGeometry(80, 24, 12), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(0x6fb6ef) }, bottom: { value: new T.Color(0xe9f6ff) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6,0.,1.); gl_FragColor = vec4(mix(bottom, top, h),1.); }'
    }));
    scene.add(sky);

    scene.add(new T.HemisphereLight(0xcfe8ff, 0x3f5a28, .55));
    var sun = new T.DirectionalLight(0xfff0d0, 1.6);
    sun.position.set(-8, 11, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
    var sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
    scene.add(sun);

    // meadow, plot (mown lawn squares), stone edging, hedge and trees around
    var meadow = new T.Mesh(new T.PlaneGeometry(140, 140), new T.MeshStandardMaterial({ map: grassTex(), roughness: 1 }));
    meadow.rotation.x = -Math.PI / 2; meadow.position.y = -.02; meadow.receiveShadow = true; scene.add(meadow);
    var cols = this.cols, rows = this.rows;
    var plot = this.plot = new T.Mesh(new T.BoxGeometry(cols, .06, rows), [null, null, new T.MeshStandardMaterial({ map: lawnTex(cols, rows), roughness: .95 }), null, null, null].map(function (x) { return x || new T.MeshStandardMaterial({ color: 0x5a3a24, roughness: 1 }); }));
    plot.position.y = -.03; plot.receiveShadow = true; scene.add(plot);
    var m = mats();
    [[0, -(rows / 2 + .1), cols + .4, .2], [0, rows / 2 + .1, cols + .4, .2], [-(cols / 2 + .1), 0, .2, rows], [cols / 2 + .1, 0, .2, rows]].forEach(function (e) {
      scene.add(mesh(new T.BoxGeometry(e[2], .1, e[3]), m.stone, e[0], .02, e[1]));
    });
    var hr = rng(21);
    for (var hx = -cols / 2 - 1.4; hx <= cols / 2 + 1.4; hx += .7) {
      var bush = mesh(new T.SphereGeometry(.55, 10, 8), m.hedge, hx + (hr() - .5) * .2, .38, -rows / 2 - 1.3); bush.scale.y = .8 + hr() * .3; scene.add(bush);
    }
    for (var hz = -rows / 2 - .7; hz <= rows / 2 + .8; hz += .7) [-1, 1].forEach(function (sd) {
      var b2 = mesh(new T.SphereGeometry(.5, 10, 8), m.hedge, sd * (cols / 2 + 1.3), .34, hz); b2.scale.y = .8 + hr() * .3; scene.add(b2);
    });
    for (var k = 0; k < 14; k++) {
      var tr = build('tree', 900 + k), ang = Math.PI * (1.05 + k / 13 * .9), rad = 13 + hr() * 6;
      tr.scale.setScalar(2.2 + hr() * 1.6); tr.position.set(Math.cos(ang) * rad * 1.15, 0, Math.sin(ang) * rad * .8 - 2); scene.add(tr);
    }

    // selection marker: glowing outline on the lawn
    var ring = this.ring = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xf6a800, transparent: true, opacity: .45, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .012; ring.visible = false; scene.add(ring);
    var edge = this.edge = new T.Group(); edge.visible = false; scene.add(edge);
    this.edgeMat = new T.MeshBasicMaterial({ color: 0xf6a800 });

    // camera that orbits the garden
    var cam = this.camera = new T.PerspectiveCamera(38, W / H, .1, 200);
    this.orbit = { theta: 0, phi: .86, radius: 13.2, tTheta: 0, tPhi: .86, tRadius: 13.2, target: new T.Vector3(0, 0, .4) };

    // anchors: invisible boxes over each element so hints can point at it
    this.anchors = document.createElement('div'); this.anchors.className = 'g3d__anchors'; container.appendChild(this.anchors);

    this.ray = new T.Raycaster(); this.ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.bindPointer();
    this.ro = new ResizeObserver(function () { self.resize(); }); this.ro.observe(container);
    this.clock = new T.Clock();
    (function loop() { if (!self.alive) return; self.raf = requestAnimationFrame(loop); self.frame(); })();
  }

  Scene.prototype = {
    cellCenter: function (it) {
      var r = App.Pose.rectCells(App.GARDEN[it.type].w, App.GARDEN[it.type].h, it);
      return { x: r.x + r.w / 2 - this.cols / 2, z: r.y + r.h / 2 - this.rows / 2, w: r.w, h: r.h };
    },
    resize: function () {
      var W = this.container.clientWidth, H = this.container.clientHeight;
      if (!W || !H) return;
      this.renderer.setSize(W, H, false);
      this.camera.aspect = W / H; this.camera.updateProjectionMatrix();
    },
    /* sync with the garden state; animates slides, turns and flips */
    update: function (items, selId) {
      var T = window.THREE, self = this, seen = {}, reduced = App.Anim && App.Anim.reduced();
      var dropIn = !reduced && this.synced;   // only newly added elements drop in, not the ones already there
      this.synced = true;
      items.forEach(function (it) {
        seen[it.id] = true;
        var rec = self.items[it.id], c = self.cellCenter(it);
        if (!rec || rec.type !== it.type) {
          if (rec) self.scene.remove(rec.holder);
          var holder = new T.Group(), pose = new T.Group(), model = build(it.type, it.id);
          pose.add(model); holder.add(pose); holder.userData.id = it.id;
          holder.position.set(c.x, dropIn ? 2.2 : 0, c.z);
          pose.rotation.y = -it.rot * Math.PI / 2; pose.scale.x = it.flip ? -1 : 1;
          self.scene.add(holder);
          rec = self.items[it.id] = { type: it.type, holder: holder, pose: pose, model: model, rot: it.rot, flip: it.flip, angle: -it.rot * Math.PI / 2, pos: new T.Vector3(c.x, 0, c.z), drop: dropIn, mirror: null };
        } else {
          rec.pos.set(c.x, 0, c.z);
          if (it.flip !== rec.flip) {
            var axis = ((4 - rec.rot) % 4) === it.rot ? 'x' : 'z';     // flipH mirrors left-right, flipV top-bottom
            rec.mirror = reduced ? null : { axis: axis, t: 0 };
            rec.next = { rot: it.rot, flip: it.flip };
            if (reduced) self.applyPose(rec);
          } else if (it.rot !== rec.rot) {
            var d = it.rot - rec.rot; if (d === 3) d = -1; if (d === -3) d = 1;
            rec.angle -= d * Math.PI / 2; rec.rot = it.rot;
            if (reduced) rec.pose.rotation.y = rec.angle;
          }
          if (reduced) rec.holder.position.copy(rec.pos);
        }
        rec.foot = c;
      });
      Object.keys(this.items).forEach(function (id) { if (!seen[id]) { self.scene.remove(self.items[id].holder); delete self.items[id]; var a = self.anchors.querySelector('[data-id="' + id + '"]'); if (a) a.remove(); } });
      this.sel = selId;
      var s = selId != null && this.items[selId];
      this.ring.visible = this.edge.visible = !!s;
      if (s) {
        this.ring.scale.set(s.foot.w - .06, s.foot.h - .06, 1);
        var key = s.foot.w + 'x' + s.foot.h;
        if (this.edgeKey !== key) {   // thick orange frame around the selected element's squares
          this.edgeKey = key;
          while (this.edge.children.length) { var ch = this.edge.children.pop(); ch.geometry.dispose(); }
          var w = s.foot.w, h = s.foot.h, t = .07;
          [[0, -h / 2, w + t, t], [0, h / 2, w + t, t], [-w / 2, 0, t, h + t], [w / 2, 0, t, h + t]].forEach(function (b) {
            var bar = new T.Mesh(new T.BoxGeometry(b[2], .03, b[3]), self.edgeMat); bar.position.set(b[0], .03, b[1]); self.edge.add(bar);
          });
        }
      }
    },
    applyPose: function (rec) {
      rec.rot = rec.next.rot; rec.flip = rec.next.flip; rec.next = null; rec.mirror = null;
      rec.angle = -rec.rot * Math.PI / 2;
      rec.pose.rotation.y = rec.angle; rec.pose.scale.x = rec.flip ? -1 : 1;
      rec.holder.scale.set(1, 1, 1);
    },
    frame: function () {
      var dt = Math.min(.05, this.clock.getDelta()), time = this.clock.elapsedTime, self = this, k = 1 - Math.pow(.0001, dt);
      // camera
      var o = this.orbit;
      o.theta += (o.tTheta - o.theta) * k * .9; o.phi += (o.tPhi - o.phi) * k * .9; o.radius += (o.tRadius - o.radius) * k * .9;
      this.camera.position.set(o.target.x + o.radius * Math.sin(o.phi) * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * Math.sin(o.phi) * Math.cos(o.theta));
      this.camera.lookAt(o.target);
      // elements
      Object.keys(this.items).forEach(function (id) {
        var rec = self.items[id], h = rec.holder;
        if (rec.dragging) return;
        h.position.x += (rec.pos.x - h.position.x) * k * 1.1;
        h.position.z += (rec.pos.z - h.position.z) * k * 1.1;
        if (rec.drop) { h.userData.vy = (h.userData.vy || 0) - 30 * dt; h.position.y += h.userData.vy * dt; if (h.position.y <= 0) { h.position.y = 0; if (Math.abs(h.userData.vy) > 2) h.userData.vy *= -.32; else { h.userData.vy = 0; rec.drop = false; } } }
        rec.pose.rotation.y += (rec.angle - rec.pose.rotation.y) * k * 1.1;
        if (rec.mirror) {
          rec.mirror.t = Math.min(1, rec.mirror.t + dt / .45);
          var sc = Math.cos(rec.mirror.t * Math.PI);
          h.scale.set(rec.mirror.axis === 'x' ? sc : 1, 1 + Math.sin(rec.mirror.t * Math.PI) * .12, rec.mirror.axis === 'z' ? sc : 1);
          if (rec.mirror.t >= 1) self.applyPose(rec);
        }
        rec.model.traverse(function (n) {
          if (n.userData.drop !== undefined) { var p = (time * .9 + n.userData.drop) % 1, a = n.userData.drop * Math.PI * 2; n.position.set(Math.cos(a) * p * .55, 1 + Math.sin(p * Math.PI) * .45 - p * .62, Math.sin(a) * p * .55); }
          if (n.userData.ripple) { var q = (time * .5) % 1; n.scale.setScalar(1 + q * 3.5); n.material.opacity = .7 * (1 - q); }
        });
        if (rec.model.userData.sway !== undefined) rec.model.rotation.z = Math.sin(time * 1.3 + rec.model.userData.sway) * .02;
      });
      var s = this.sel != null && this.items[this.sel];
      if (s) { this.ring.position.x = this.edge.position.x = s.holder.position.x; this.ring.position.z = this.edge.position.z = s.holder.position.z; this.ring.material.opacity = .28 + Math.sin(time * 4) * .12; }
      this.renderer.render(this.scene, this.camera);
      this.placeAnchors();
    },
    /* invisible boxes over each element (same screen area) so hint hands can point at it */
    placeAnchors: function () {
      var T = window.THREE, self = this, W = this.container.clientWidth, H = this.container.clientHeight, v = new T.Vector3();
      Object.keys(this.items).forEach(function (id) {
        var rec = self.items[id], a = self.anchors.querySelector('[data-id="' + id + '"]');
        if (!a) { a = document.createElement('div'); a.className = 'g3d__anchor'; a.dataset.id = id; self.anchors.appendChild(a); }
        var p = rec.holder.position, f = rec.foot, xs = [], ys = [];
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
          v.set(p.x + q[0] * f.w / 2, .3, p.z + q[1] * f.h / 2).project(self.camera);
          xs.push((v.x + 1) / 2 * W); ys.push((1 - v.y) / 2 * H);
        });
        var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
        a.style.left = x0 + 'px'; a.style.top = y0 + 'px';
        a.style.width = (Math.max.apply(null, xs) - x0) + 'px'; a.style.height = (Math.max.apply(null, ys) - y0) + 'px';
      });
    },
    pointerNdc: function (e) {
      var r = this.renderer.domElement.getBoundingClientRect();
      return new window.THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    },
    pick: function (e) {
      this.ray.setFromCamera(this.pointerNdc(e), this.camera);
      var list = Object.keys(this.items).map(function (id) { return this.items[id].holder; }, this);
      var hit = this.ray.intersectObjects(list, true)[0];
      for (var n = hit && hit.object; n; n = n.parent) if (n.userData.id !== undefined) return n.userData.id;
      return null;
    },
    groundAt: function (e) {
      this.ray.setFromCamera(this.pointerNdc(e), this.camera);
      var p = new window.THREE.Vector3();
      return this.ray.ray.intersectPlane(this.ground, p) ? p : null;
    },
    /* the garden square under a screen point (for dropping new elements) */
    cellAt: function (e) {
      var p = this.groundAt(e); if (!p) return null;
      return { x: p.x + this.cols / 2, y: p.z + this.rows / 2 };
    },
    bindPointer: function () {
      var self = this, cv = this.renderer.domElement, st = null;
      cv.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return;
        e.preventDefault(); cv.setPointerCapture(e.pointerId);
        var id = self.pick(e), g0 = self.groundAt(e);
        st = { x: e.clientX, y: e.clientY, id: id, g0: g0, moved: false, th: self.orbit.tTheta, ph: self.orbit.tPhi };
        if (id != null) self.opt.onPick(id);
      });
      cv.addEventListener('pointermove', function (e) {
        if (!st) return;
        var dx = e.clientX - st.x, dy = e.clientY - st.y;
        if (!st.moved && Math.hypot(dx, dy) > 6) st.moved = true;
        if (!st.moved) return;
        if (st.id != null && self.opt.editable() && st.g0) {
          var rec = self.items[st.id], g1 = self.groundAt(e); if (!rec || !g1) return;
          rec.dragging = true;
          st.dc = Math.round(g1.x - st.g0.x); st.dr = Math.round(g1.z - st.g0.z);
          rec.holder.position.set(rec.pos.x + (g1.x - st.g0.x), .15, rec.pos.z + (g1.z - st.g0.z));
          cv.style.cursor = 'grabbing';
        } else {
          var sc = App.scale || 1;
          self.orbit.tTheta = st.th - dx / sc * .008;
          self.orbit.tPhi = Math.max(.35, Math.min(1.25, st.ph - dy / sc * .006));
        }
      });
      function end() {
        if (!st) return;
        var s0 = st; st = null; cv.style.cursor = '';
        var rec = s0.id != null && self.items[s0.id];
        if (rec && rec.dragging) {
          rec.dragging = false; rec.holder.position.y = 0;
          if (s0.dc || s0.dr) self.opt.onMove(s0.id, s0.dc || 0, s0.dr || 0);
        } else if (!s0.moved && s0.id == null) self.opt.onEmpty();
      }
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      cv.addEventListener('wheel', function (e) { e.preventDefault(); self.zoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
    },
    zoom: function (f) { this.orbit.tRadius = Math.max(8, Math.min(24, this.orbit.tRadius * f)); },
    turnView: function (d) { this.orbit.tTheta += d; },
    resetView: function () { this.orbit.tTheta = 0; this.orbit.tPhi = .86; this.orbit.tRadius = 13.2; },
    /* small JPEG of the garden for the project page */
    shot: function (w, h) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      this.renderer.render(this.scene, this.camera);
      var src = this.renderer.domElement, sw = src.width, sh = src.height, r = Math.max(w / sw, h / sh);
      c.getContext('2d').drawImage(src, (w - sw * r) / 2, (h - sh * r) / 2, sw * r, sh * r);
      try { return c.toDataURL('image/jpeg', .78); } catch (e) { return null; }
    },
    dispose: function () {
      this.alive = false; cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect();
      this.scene.traverse(function (n) { if (n.geometry) n.geometry.dispose(); });
      this.renderer.dispose(); if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
      this.container.innerHTML = '';
    }
  };

  App.Garden3D = {
    supported: function () {
      if (!window.THREE) return false;
      try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; }
    },
    create: function (container, opt) { return new Scene(container, opt); }
  };
})();
