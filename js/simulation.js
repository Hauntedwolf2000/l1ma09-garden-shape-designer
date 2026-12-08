/* ==========================================================
   simulation.js – simulation engines (no UI flow, no scoring)
   - App.FACTS      : verified properties of every shape
   - App.Shapes     : SVG drawings of 2D shapes and 3D solids
   - App.Solid3D    : rotatable 3D solids on <canvas> with face/edge/vertex picking
   - App.Pose       : grid transformations (slide, turn, flip)
   - App.GARDEN     : garden elements and the shapes they are made of
   - App.Sound      : short synthesised sound effects (Web Audio, no files)
   - App.Drag       : pointer drag-and-drop with tap/keyboard fallback
   - App.Anim       : transform animations that respect reduced motion
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------------- Shape facts (checked against standard primary maths) ----------------
     2D: sides + corners (vertices).  3D: flat faces, curved surfaces, edges, vertices.
     Cylinder: 2 flat faces, 1 curved surface, 2 curved edges, 0 vertices.
     Cone: 1 flat face, 1 curved surface, 1 curved edge, 1 vertex (apex).                 */
  App.FACTS = {
    circle:     { name: 'Circle', dim: 2, sides: 0, corners: 0, color: '#26a9b8' },
    square:     { name: 'Square', dim: 2, sides: 4, corners: 4, color: '#f6a800' },
    rectangle:  { name: 'Rectangle', dim: 2, sides: 4, corners: 4, color: '#ff7a59' },
    triangle:   { name: 'Triangle', dim: 2, sides: 3, corners: 3, color: '#7cb342' },
    cube:       { name: 'Cube', dim: 3, faces: 6, curved: 0, edges: 12, vertices: 8, color: '#f6a800' },
    cuboid:     { name: 'Cuboid', dim: 3, faces: 6, curved: 0, edges: 12, vertices: 8, color: '#ff7a59' },
    cylinder:   { name: 'Cylinder', dim: 3, faces: 2, curved: 1, edges: 2, vertices: 0, color: '#26a9b8' },
    cone:       { name: 'Cone', dim: 3, faces: 1, curved: 1, edges: 1, vertices: 1, color: '#7cb342' },
    sphere:     { name: 'Sphere', dim: 3, faces: 0, curved: 1, edges: 0, vertices: 0, color: '#e2558f' },
    pyramid:    { name: 'Square pyramid', dim: 3, faces: 5, curved: 0, edges: 8, vertices: 5, color: '#e6b422' },
    tripyramid: { name: 'Triangular pyramid', dim: 3, faces: 4, curved: 0, edges: 6, vertices: 4, color: '#9a6ff0' }
  };

  /* ---------------- colour helpers ---------------- */
  function shade(hex, p) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var t = p < 0 ? 0 : 255, a = Math.abs(p);
    r = Math.round((t - r) * a + r); g = Math.round((t - g) * a + g); b = Math.round((t - b) * a + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  var defsEl = null;
  function defs() {
    if (defsEl) return defsEl;
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    defsEl = document.createElementNS(SVGNS, 'defs');
    svg.appendChild(defsEl);
    document.body.appendChild(svg);
    return defsEl;
  }
  function gradient(kind, c) {
    var id = 'g' + kind + c.slice(1);
    if (!document.getElementById(id)) {
      var g;
      if (kind === 'r') {
        g = document.createElementNS(SVGNS, 'radialGradient');
        g.setAttribute('cx', '.36'); g.setAttribute('cy', '.32'); g.setAttribute('r', '.75');
        g.innerHTML = '<stop offset="0" stop-color="' + shade(c, .65) + '"/><stop offset=".45" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -.4) + '"/>';
      } else {
        g = document.createElementNS(SVGNS, 'linearGradient');
        g.setAttribute('x1', '0'); g.setAttribute('x2', '1'); g.setAttribute('y1', '0'); g.setAttribute('y2', '0');
        g.innerHTML = '<stop offset="0" stop-color="' + shade(c, -.28) + '"/><stop offset=".32" stop-color="' + shade(c, .38) + '"/><stop offset=".7" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -.35) + '"/>';
      }
      g.setAttribute('id', id);
      defs().appendChild(g);
    }
    return 'url(#' + id + ')';
  }

  /* ---------------- SVG drawings ---------------- */
  function f(n) { return Math.round(n * 10) / 10; }
  function pts(a) { return a.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' '); }

  /* draw(type, x, y, w, h, opts) -> SVG markup string
     opts.color   override colour
     opts.outline dashed silhouette (used for empty build slots) */
  function draw(type, x, y, w, h, o) {
    o = o || {};
    var c = o.color || (App.FACTS[type] && App.FACTS[type].color) || '#888888';
    var ol = !!o.outline;
    var st = ol ? ' stroke="#410099" stroke-width="2.5" stroke-dasharray="9 7" stroke-linejoin="round"'
                : ' stroke="' + shade(c, -.5) + '" stroke-width="' + (o.sw || 2) + '" stroke-linejoin="round"';
    var fillA = function (v) { return ol ? ' fill="rgba(65,0,153,.06)"' : ' fill="' + v + '"'; };
    var s = '', d, ry, cx, r;
    switch (type) {
      case 'circle':
        r = Math.min(w, h) / 2;
        s = '<circle cx="' + f(x + w / 2) + '" cy="' + f(y + h / 2) + '" r="' + f(r - 1) + '"' + fillA(c) + st + '/>';
        break;
      case 'square':
        d = Math.min(w, h);
        s = '<rect x="' + f(x + (w - d) / 2) + '" y="' + f(y + (h - d) / 2) + '" width="' + f(d) + '" height="' + f(d) + '"' + fillA(c) + st + '/>';
        break;
      case 'rectangle':
        s = '<rect x="' + f(x) + '" y="' + f(y + h * .2) + '" width="' + f(w) + '" height="' + f(h * .6) + '"' + fillA(c) + st + '/>';
        break;
      case 'triangle':
        s = '<polygon points="' + pts([[x + w / 2, y], [x, y + h], [x + w, y + h]]) + '"' + fillA(c) + st + '/>';
        break;
      case 'cube': case 'cuboid':
        d = Math.min(w, h) * .3;
        s = '<polygon points="' + pts([[x, y + d], [x + d, y], [x + w, y], [x + w - d, y + d]]) + '"' + fillA(shade(c, .32)) + st + '/>' +
            '<polygon points="' + pts([[x + w - d, y + d], [x + w, y], [x + w, y + h - d], [x + w - d, y + h]]) + '"' + fillA(shade(c, -.2)) + st + '/>' +
            '<rect x="' + f(x) + '" y="' + f(y + d) + '" width="' + f(w - d) + '" height="' + f(h - d) + '"' + fillA(c) + st + '/>';
        break;
      case 'cylinder':
        ry = Math.min(w * .17, h * .2); cx = x + w / 2;
        s = '<path d="M' + f(x) + ' ' + f(y + ry) + 'L' + f(x) + ' ' + f(y + h - ry) + 'A' + f(w / 2) + ' ' + f(ry) + ' 0 0 0 ' + f(x + w) + ' ' + f(y + h - ry) + 'L' + f(x + w) + ' ' + f(y + ry) + 'Z"' + fillA(gradient('h', c)) + st + '/>' +
            '<ellipse cx="' + f(cx) + '" cy="' + f(y + ry) + '" rx="' + f(w / 2) + '" ry="' + f(ry) + '"' + fillA(shade(c, .3)) + st + '/>';
        break;
      case 'cone':
        ry = Math.min(w * .17, h * .18);
        s = '<path d="M' + f(x + w / 2) + ' ' + f(y) + 'L' + f(x) + ' ' + f(y + h - ry) + 'A' + f(w / 2) + ' ' + f(ry) + ' 0 0 0 ' + f(x + w) + ' ' + f(y + h - ry) + 'Z"' + fillA(gradient('h', c)) + st + '/>';
        break;
      case 'sphere':
        r = Math.min(w, h) / 2;
        s = '<circle cx="' + f(x + w / 2) + '" cy="' + f(y + h / 2) + '" r="' + f(r - 1) + '"' + fillA(gradient('r', c)) + st + '/>';
        if (!ol) s += '<ellipse cx="' + f(x + w / 2) + '" cy="' + f(y + h / 2) + '" rx="' + f(r - 2) + '" ry="' + f(r * .28) + '" fill="none" stroke="' + shade(c, -.3) + '" stroke-width="1" stroke-dasharray="3 4" opacity=".55"/>';
        break;
      case 'pyramid': case 'tripyramid':
        var ap = type === 'pyramid' ? [x + w * .52, y] : [x + w * .48, y];
        var A = [x, y + h * (type === 'pyramid' ? .8 : .84)], B = [x + w * .6, y + h], C = [x + w, y + h * .78];
        s = '<polygon points="' + pts([ap, A, B]) + '"' + fillA(shade(c, .18)) + st + '/>' +
            '<polygon points="' + pts([ap, B, C]) + '"' + fillA(shade(c, -.22)) + st + '/>';
        break;
    }
    return '<g class="solid solid--' + type + '">' + s + '</g>';
  }

  function svgWrap(inner, w, h, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  App.Shapes = { draw: draw, wrap: svgWrap, shade: shade, gradient: gradient,
    /* a single shape centred in a square icon */
    icon: function (type, size, o) {
      var p = size * .12;
      return svgWrap(draw(type, p, p, size - 2 * p, size - 2 * p, o), size, size, 'shape-icon');
    }
  };

  /* ---------------- UI icons (stroke style, matches the top bar) ---------------- */
  var ICONS = {
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    turnCW: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 3.5v4.8h-4.8"/>',
    turnCCW: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 3.5v4.8h4.8"/>',
    flipH: '<path d="M12 3v18" stroke-dasharray="2 3"/><path d="M9 7L3 17h6zM15 7l6 10h-6z"/>',
    flipV: '<path d="M3 12h18" stroke-dasharray="2 3"/><path d="M7 9L17 3v6zM7 15l10 6v-6z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M4 3.5v4.8h4.8"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    plan: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 12h17M12 3.5v17"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v8M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7S5 18.5 4 15l-1-3a1.5 1.5 0 0 1 2.6-1.4L8 13"/>',
    star: '<path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M4 3.5v4.8h4.8"/>',
    pip: '<circle cx="12" cy="13" r="7"/><path d="M3 9.5h18M7 9.5c.5-3 2.5-5 5-5s4.5 2 5 5"/><path d="M9.5 15.5c1.4 1.2 3.6 1.2 5 0"/>',
    sort: '<rect x="3" y="13" width="8" height="8" rx="1"/><path d="M13 21l4-8 4 8z"/><circle cx="7" cy="6" r="3.5"/><path d="M14 3h7v7h-7z"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
    moves: '<path d="M4 15l4-4 4 4M8 11v9"/><path d="M20 9l-4 4-4-4M16 13V4"/>',
    build: '<path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6"/>',
    garden: '<path d="M12 21v-7M12 14c-4 0-6-3-6-7 4 0 6 3 6 7zM12 14c4 0 6-3 6-7-4 0-6 3-6 7z"/><path d="M4 21h16"/>',
    report: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'
  };
  App.icon = function (name, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  };

  /* =====================================================================
     App.Solid3D – a small 3D engine for convex solids.
     Each polygon belongs to a "part" (a face). Polygons of a curved
     surface share one part, so a curved surface counts once. Real edges
     are where two different parts meet; real vertices are listed.
     ===================================================================== */
  function buildModel(type) {
    var P = [], polys = [], V = [], i, N, a;
    function box(sx, sy, sz) {
      [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].forEach(function (p) { P.push([p[0] * sx, p[1] * sy, p[2] * sz]); });
      [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]].forEach(function (q, k) { polys.push({ idx: q, part: 'f' + k }); });
      V = [0, 1, 2, 3, 4, 5, 6, 7];
    }
    switch (type) {
      case 'cube': box(1.05, 1.05, 1.05); break;
      case 'cuboid': box(1.55, .8, .95); break;
      case 'pyramid':
        P = [[-1.15, -.85, -1.15], [1.15, -.85, -1.15], [1.15, -.85, 1.15], [-1.15, -.85, 1.15], [0, 1.2, 0]];
        polys = [{ idx: [0, 1, 2, 3], part: 'base' }, { idx: [0, 1, 4], part: 's1' }, { idx: [1, 2, 4], part: 's2' }, { idx: [2, 3, 4], part: 's3' }, { idx: [3, 0, 4], part: 's4' }];
        V = [0, 1, 2, 3, 4];
        break;
      case 'tripyramid':
        for (i = 0; i < 3; i++) { a = Math.PI / 2 + i * 2 * Math.PI / 3; P.push([Math.cos(a) * 1.35, -.75, Math.sin(a) * 1.35]); }
        P.push([0, 1.15, 0]);
        polys = [{ idx: [0, 1, 2], part: 'base' }, { idx: [0, 1, 3], part: 's1' }, { idx: [1, 2, 3], part: 's2' }, { idx: [2, 0, 3], part: 's3' }];
        V = [0, 1, 2, 3];
        break;
      case 'cylinder':
        N = 40;
        for (i = 0; i < N; i++) { a = i * 2 * Math.PI / N; P.push([Math.cos(a), -1.05, Math.sin(a)]); }
        for (i = 0; i < N; i++) { a = i * 2 * Math.PI / N; P.push([Math.cos(a), 1.05, Math.sin(a)]); }
        polys.push({ idx: range(0, N), part: 'bottom' });
        polys.push({ idx: range(N, 2 * N), part: 'top' });
        for (i = 0; i < N; i++) polys.push({ idx: [i, (i + 1) % N, N + (i + 1) % N, N + i], part: 'curved' });
        V = [];
        break;
      case 'cone':
        N = 40;
        for (i = 0; i < N; i++) { a = i * 2 * Math.PI / N; P.push([Math.cos(a) * 1.2, -.95, Math.sin(a) * 1.2]); }
        P.push([0, 1.25, 0]);
        polys.push({ idx: range(0, N), part: 'base' });
        for (i = 0; i < N; i++) polys.push({ idx: [i, (i + 1) % N, N], part: 'curved' });
        V = [N];
        break;
      case 'sphere':
        var LA = 14, LO = 28, j;
        for (i = 0; i <= LA; i++) {
          var th = i * Math.PI / LA;
          for (j = 0; j < LO; j++) { var ph = j * 2 * Math.PI / LO; P.push([Math.sin(th) * Math.cos(ph) * 1.25, Math.cos(th) * 1.25, Math.sin(th) * Math.sin(ph) * 1.25]); }
        }
        for (i = 0; i < LA; i++) for (j = 0; j < LO; j++) {
          var p0 = i * LO + j, p1 = i * LO + (j + 1) % LO, p2 = (i + 1) * LO + (j + 1) % LO, p3 = (i + 1) * LO + j;
          polys.push({ idx: i === 0 ? [p0, p2, p3] : (i === LA - 1 ? [p0, p1, p3] : [p0, p1, p2, p3]), part: 'curved' });
        }
        V = [];
        break;
    }
    // edges where two different parts meet
    var emap = {};
    polys.forEach(function (pl, pi) {
      for (var k = 0; k < pl.idx.length; k++) {
        var u = pl.idx[k], v = pl.idx[(k + 1) % pl.idx.length], key = u < v ? u + '_' + v : v + '_' + u;
        (emap[key] = emap[key] || { a: Math.min(u, v), b: Math.max(u, v), polys: [] }).polys.push(pi);
      }
    });
    var edges = [];
    Object.keys(emap).forEach(function (k) {
      var e = emap[k];
      if (e.polys.length === 2 && polys[e.polys[0]].part !== polys[e.polys[1]].part) {
        e.part = [polys[e.polys[0]].part, polys[e.polys[1]].part].sort().join('|');
        edges.push(e);
      }
    });
    var faceParts = [], edgeParts = [];
    polys.forEach(function (p) { if (faceParts.indexOf(p.part) < 0) faceParts.push(p.part); });
    edges.forEach(function (e) { if (edgeParts.indexOf(e.part) < 0) edgeParts.push(e.part); });
    return { type: type, P: P, polys: polys, edges: edges, vertices: V, faceParts: faceParts, edgeParts: edgeParts };
  }
  function range(a, b) { var r = []; for (var i = a; i < b; i++) r.push(i); return r; }

  function Viewer(canvas, type) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rx = .45; this.ry = .6;
    this.setType(type);
  }
  Viewer.prototype.setType = function (type) {
    this.model = buildModel(type);
    this.color = App.FACTS[type].color;
  };
  Viewer.prototype.totals = function () {
    var m = this.model;
    return {
      faces: m.faceParts.filter(function (p) { return p !== 'curved'; }).length,
      curved: m.faceParts.indexOf('curved') >= 0 ? 1 : 0,
      edges: m.edgeParts.length,
      vertices: m.vertices.length
    };
  };
  Viewer.prototype.project = function () {
    var cw = this.canvas.width, ch = this.canvas.height, k = Math.min(cw, ch) * .23, D = 9;
    var cx = cw / 2, cy = ch / 2 - ch * .01;
    var cyw = Math.cos(this.ry), syw = Math.sin(this.ry), cp = Math.cos(this.rx), sp = Math.sin(this.rx);
    this.R = this.model.P.map(function (p) {
      var x = p[0] * cyw + p[2] * syw, z = -p[0] * syw + p[2] * cyw;
      var y = p[1] * cp - z * sp, z2 = p[1] * sp + z * cp;
      return [x, y, z2];
    });
    this.S = this.R.map(function (p) { var s = D / (D - p[2]); return [cx + p[0] * k * s, cy - p[1] * k * s]; });
    var R = this.R;
    this.vis = this.model.polys.map(function (pl) {
      // Newell normal, oriented away from the solid's centre (all solids contain the origin)
      var n = [0, 0, 0], c = [0, 0, 0], L = pl.idx.length;
      for (var i = 0; i < L; i++) {
        var a = R[pl.idx[i]], b = R[pl.idx[(i + 1) % L]];
        n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
        c[0] += a[0] / L; c[1] += a[1] / L; c[2] += a[2] / L;
      }
      if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
      var len = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / len, n[1] / len, n[2] / len];
      var toCam = [-c[0], -c[1], D - c[2]];
      return { front: n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2] > 1e-6, n: n, c: c };
    });
  };
  /* found: {faces:[part], edges:[part], vertices:[idx]}, mode: 'faces'|'edges'|'vertices' */
  Viewer.prototype.render = function (found, mode) {
    this.project();
    var ctx = this.ctx, m = this.model, S = this.S, vis = this.vis, self = this;
    var accent = '#9b6bff', base = this.color;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    // ground shadow
    var sh = ctx.createRadialGradient(this.canvas.width / 2, this.canvas.height * .86, 10, this.canvas.width / 2, this.canvas.height * .86, this.canvas.width * .3);
    sh.addColorStop(0, 'rgba(65,0,153,.18)'); sh.addColorStop(1, 'rgba(65,0,153,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(this.canvas.width / 2, this.canvas.height * .86, this.canvas.width * .3, this.canvas.height * .06, 0, 0, 7); ctx.fill();

    var L = [-.45, .6, .66];
    // faces (front only; solids are convex)
    m.polys.forEach(function (pl, i) {
      if (!vis[i].front) return;
      var n = vis[i].n, lum = .58 + .42 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      var isFound = found.faces.indexOf(pl.part) >= 0;
      var col = isFound ? accent : base;
      if (mode !== 'faces' && !isFound) col = App.Shapes.shade(base, .45);
      ctx.fillStyle = App.Shapes.shade(col, lum - 1);
      ctx.beginPath();
      pl.idx.forEach(function (v, k) { k ? ctx.lineTo(S[v][0], S[v][1]) : ctx.moveTo(S[v][0], S[v][1]); });
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke(); // hide seams between curved facets
    });
    // edges
    m.edges.forEach(function (e) {
      var front = vis[e.polys[0]].front || vis[e.polys[1]].front;
      var isFound = found.edges.indexOf(e.part) >= 0;
      ctx.beginPath(); ctx.moveTo(S[e.a][0], S[e.a][1]); ctx.lineTo(S[e.b][0], S[e.b][1]);
      if (!front) { ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(65,0,153,.28)'; ctx.lineWidth = 1.5; }
      else { ctx.setLineDash([]); ctx.strokeStyle = isFound ? '#c2410c' : (mode === 'edges' ? '#410099' : 'rgba(35,31,32,.75)'); ctx.lineWidth = isFound ? 7 : (mode === 'edges' ? 4 : 2.5); }
      ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    });
    // vertices
    m.vertices.forEach(function (v) {
      var front = self.vertexFront(v), isFound = found.vertices.indexOf(v) >= 0;
      ctx.beginPath(); ctx.arc(S[v][0], S[v][1], front ? (mode === 'vertices' || isFound ? 10 : 6) : 4, 0, 7);
      ctx.fillStyle = !front ? 'rgba(65,0,153,.25)' : (isFound ? '#c2410c' : (mode === 'vertices' ? '#410099' : '#231f20'));
      ctx.fill();
      if (front && mode === 'vertices') { ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    });
    // number badges for found parts in the current mode
    var list = found[mode] || [];
    list.forEach(function (part, i) {
      var p = self.labelPoint(mode, part);
      if (!p) return;
      ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fillStyle = '#410099'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 16px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), p[0], p[1] + 1);
    });
  };
  Viewer.prototype.vertexFront = function (v) {
    var vis = this.vis;
    return this.model.polys.some(function (pl, i) { return vis[i].front && pl.idx.indexOf(v) >= 0; });
  };
  Viewer.prototype.labelPoint = function (mode, part) {
    var S = this.S, vis = this.vis, m = this.model, x = 0, y = 0, n = 0;
    if (mode === 'vertices') { if (!this.vertexFront(part)) return null; return [S[part][0] + 18, S[part][1] - 18]; }
    if (mode === 'faces') {
      m.polys.forEach(function (pl, i) {
        if (pl.part !== part || !vis[i].front) return;
        pl.idx.forEach(function (v) { x += S[v][0]; y += S[v][1]; n++; });
      });
      return n ? [x / n, y / n] : null;
    }
    var segs = m.edges.filter(function (e) { return e.part === part && (vis[e.polys[0]].front || vis[e.polys[1]].front); });
    if (!segs.length) return null;
    var e = segs[Math.floor(segs.length / 2)];
    return [(S[e.a][0] + S[e.b][0]) / 2, (S[e.a][1] + S[e.b][1]) / 2 - 16];
  };
  /* returns the part under canvas point (x, y) for the mode, or null */
  Viewer.prototype.pick = function (x, y, mode) {
    var S = this.S, vis = this.vis, m = this.model, self = this, best = null, bd;
    if (mode === 'vertices') {
      bd = 24;
      m.vertices.forEach(function (v) {
        if (!self.vertexFront(v)) return;
        var d = Math.hypot(S[v][0] - x, S[v][1] - y);
        if (d < bd) { bd = d; best = v; }
      });
      return best;
    }
    if (mode === 'edges') {
      bd = 16;
      m.edges.forEach(function (e) {
        if (!(vis[e.polys[0]].front || vis[e.polys[1]].front)) return;
        var d = segDist(x, y, S[e.a], S[e.b]);
        if (d < bd) { bd = d; best = e.part; }
      });
      return best;
    }
    for (var i = 0; i < m.polys.length; i++) {
      if (!vis[i].front) continue;
      if (inPoly(x, y, m.polys[i].idx.map(function (v) { return S[v]; }))) return m.polys[i].part;
    }
    return null;
  };
  function segDist(px, py, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? ((px - a[0]) * dx + (py - a[1]) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
  }
  function inPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  App.Solid3D = { Viewer: Viewer, buildModel: buildModel };

  /* =====================================================================
     App.Pose – transformations on a square grid.
     A pose is {x, y, rot, flip}: cells = turn^rot( flip^flip(base) ),
     moved so the bounding box's top-left corner sits at (x, y).
     ===================================================================== */
  App.Pose = {
    cells: function (base, p) {
      var c = base.map(function (b) {
        var x = b[0], y = b[1], t;
        if (p.flip) x = -x - 1;
        for (var r = 0; r < p.rot; r++) { t = x; x = -y - 1; y = t; }
        return [x, y];
      });
      var mx = Math.min.apply(null, c.map(function (q) { return q[0]; })), my = Math.min.apply(null, c.map(function (q) { return q[1]; }));
      return c.map(function (q) { return [q[0] - mx + p.x, q[1] - my + p.y]; });
    },
    rectCells: function (w, h, p) { // footprint of a w x h item
      var W = p.rot % 2 ? h : w, H = p.rot % 2 ? w : h;
      return { x: p.x, y: p.y, w: W, h: H };
    },
    size: function (w, h, rot) { return rot % 2 ? [h, w] : [w, h]; },
    turn: function (p, dir) { p.rot = (p.rot + (dir > 0 ? 1 : 3)) % 4; return p; },
    flipH: function (p) { p.rot = (4 - p.rot) % 4; p.flip = !p.flip; return p; },  // mirror left-right
    flipV: function (p) { p.rot = (6 - p.rot) % 4; p.flip = !p.flip; return p; },  // mirror top-bottom
    key: function (cells) { return cells.map(function (c) { return c[0] + ',' + c[1]; }).sort().join(';'); },
    /* CSS transform that draws base art (bw x bh cells) in pose p, S px per cell */
    css: function (p, bw, bh, S) {
      var sz = this.size(bw, bh, p.rot);
      return 'translate(' + (p.x * S + sz[0] * S / 2) + 'px,' + (p.y * S + sz[1] * S / 2) + 'px) rotate(' + (p.rot * 90) + 'deg) scale(' + (p.flip ? -1 : 1) + ',1) translate(' + (-bw * S / 2) + 'px,' + (-bh * S / 2) + 'px)';
    }
  };

  /* =====================================================================
     Garden elements: every element is made of real shapes.
     ===================================================================== */
  App.GARDEN = {
    flowerbed: { name: 'Flower bed', w: 3, h: 2, dim: 2, shapes: ['rectangle'] },
    bedRound:  { name: 'Round flower bed', w: 2, h: 2, dim: 2, shapes: ['circle'] },
    bedTri:    { name: 'Triangle flower bed', w: 3, h: 2, dim: 2, shapes: ['triangle'] },
    pond:      { name: 'Pond', w: 2, h: 2, dim: 2, shapes: ['circle'] },
    path:      { name: 'Path tile', w: 1, h: 1, dim: 2, shapes: ['square'] },
    rocks:     { name: 'Rock garden', w: 2, h: 2, dim: 2, shapes: ['triangle'] },
    tree:      { name: 'Tree', w: 1, h: 1, dim: 3, shapes: ['cone', 'cylinder'] },
    bench:     { name: 'Bench', w: 3, h: 1, dim: 3, shapes: ['cuboid'] },
    sandbox:   { name: 'Sandbox', w: 2, h: 2, dim: 3, shapes: ['cuboid'] },
    fountain:  { name: 'Fountain', w: 2, h: 2, dim: 3, shapes: ['cylinder'] },
    statue:    { name: 'Pyramid statue', w: 1, h: 1, dim: 3, shapes: ['pyramid'] },
    lamp:      { name: 'Lamp post', w: 1, h: 1, dim: 3, shapes: ['sphere', 'cylinder'] }
  };
  /* top view (plan) art for an element, W x H px = its base size */
  App.GARDEN_PLAN = function (type, W, H) {
    var s = '';
    switch (type) {
      case 'flowerbed':
        s = '<rect x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '" rx="6" fill="#8d5a3b" stroke="#5f3a22" stroke-width="3"/>';
        for (var i = 0; i < 6; i++) {
          var fx = W * (.17 + (i % 3) * .33), fy = H * (i < 3 ? .32 : .7);
          s += '<circle cx="' + fx + '" cy="' + fy + '" r="' + (H * .13) + '" fill="' + (i % 2 ? '#ff6fa8' : '#ffd23f') + '" stroke="#fff" stroke-width="2"/>';
        }
        break;
      case 'bedRound':
        s = '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (W / 2 - 3) + '" fill="#8d5a3b" stroke="#5f3a22" stroke-width="3"/>';
        for (var j = 0; j < 5; j++) { var a = j * 2 * Math.PI / 5; s += '<circle cx="' + (W / 2 + Math.cos(a) * W * .25) + '" cy="' + (H / 2 + Math.sin(a) * H * .25) + '" r="' + (W * .1) + '" fill="' + (j % 2 ? '#ff6fa8' : '#ffd23f') + '" stroke="#fff" stroke-width="2"/>'; }
        s += '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (W * .09) + '" fill="#b06ee8" stroke="#fff" stroke-width="2"/>';
        break;
      case 'bedTri':
        s = '<polygon points="4,4 4,' + (H - 4) + ' ' + (W - 4) + ',' + (H - 4) + '" fill="#8d5a3b" stroke="#5f3a22" stroke-width="3" stroke-linejoin="round"/>';
        [[.14, .45], [.14, .78], [.38, .78], [.62, .8]].forEach(function (f, k) { s += '<circle cx="' + W * f[0] + '" cy="' + H * f[1] + '" r="' + (H * .11) + '" fill="' + (k % 2 ? '#ff6fa8' : '#ffd23f') + '" stroke="#fff" stroke-width="2"/>'; });
        break;
      case 'pond':
        s = '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (W / 2 - 3) + '" fill="#4fb3e8" stroke="#2878c8" stroke-width="3"/><circle cx="' + W * .42 + '" cy="' + H * .42 + '" r="' + W * .18 + '" fill="none" stroke="#bfe6fb" stroke-width="3"/>';
        break;
      case 'path':
        s = '<rect x="2" y="2" width="' + (W - 4) + '" height="' + (H - 4) + '" rx="3" fill="#e8dcc4" stroke="#a8977a" stroke-width="2"/><rect x="' + W * .25 + '" y="' + H * .25 + '" width="' + W * .5 + '" height="' + H * .5 + '" fill="none" stroke="#c9b897" stroke-width="2"/>';
        break;
      case 'rocks':
        s = '<polygon points="3,3 3,' + (H - 3) + ' ' + (W - 3) + ',' + (H - 3) + '" fill="#cfd4d9" stroke="#7d868f" stroke-width="3" stroke-linejoin="round"/>' +
            '<circle cx="' + W * .2 + '" cy="' + H * .62 + '" r="' + W * .07 + '" fill="#9aa3ac"/><circle cx="' + W * .42 + '" cy="' + H * .8 + '" r="' + W * .09 + '" fill="#8a939c"/><circle cx="' + W * .17 + '" cy="' + H * .85 + '" r="' + W * .05 + '" fill="#a9b1b8"/>';
        break;
      case 'tree':
        s = '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (W / 2 - 2) + '" fill="#4f9a2f" stroke="#2f6b1a" stroke-width="3"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .3 + '" fill="#7cb342"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .09 + '" fill="#6d4423"/>';
        break;
      case 'bench':
        s = '<rect x="2" y="' + H * .08 + '" width="' + (W - 4) + '" height="' + H * .84 + '" rx="4" fill="#c58b52" stroke="#7a4f27" stroke-width="2.5"/>' +
            '<rect x="2" y="' + H * .08 + '" width="' + (W - 4) + '" height="' + H * .26 + '" rx="3" fill="#7a4f27"/>' +
            '<path d="M8 ' + H * .55 + 'H' + (W - 8) + 'M8 ' + H * .76 + 'H' + (W - 8) + '" stroke="#a5713f" stroke-width="2"/>';
        break;
      case 'sandbox':
        s = '<rect x="2" y="2" width="' + (W - 4) + '" height="' + (H - 4) + '" rx="4" fill="#a8743f" stroke="#6e4826" stroke-width="2.5"/><rect x="' + W * .12 + '" y="' + H * .12 + '" width="' + W * .76 + '" height="' + H * .76 + '" fill="#f3d58a"/>' +
            '<circle cx="' + W * .35 + '" cy="' + H * .4 + '" r="3" fill="#d9b25f"/><circle cx="' + W * .62 + '" cy="' + H * .62 + '" r="3" fill="#d9b25f"/>';
        break;
      case 'fountain':
        s = '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + (W / 2 - 3) + '" fill="#b9c1c9" stroke="#76808a" stroke-width="3"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .36 + '" fill="#6cc3ef"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .1 + '" fill="#e9f7ff" stroke="#76808a" stroke-width="2"/>';
        break;
      case 'statue':
        s = '<rect x="4" y="4" width="' + (W - 8) + '" height="' + (H - 8) + '" fill="#f0c94a" stroke="#9c7a12" stroke-width="2.5"/><path d="M4 4L' + (W - 4) + ' ' + (H - 4) + 'M' + (W - 4) + ' 4L4 ' + (H - 4) + '" stroke="#9c7a12" stroke-width="2"/>';
        break;
      case 'lamp':
        s = '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .36 + '" fill="#fff3b0" opacity=".9"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + W * .2 + '" fill="#ffd23f" stroke="#7a6a20" stroke-width="2"/>';
        break;
    }
    return s;
  };
  /* side view (3D) art for elements that are solids: returns {w, h, svg} in px */
  App.GARDEN_SIDE = function (type, footW, S) {
    var D = App.Shapes.draw, w, h, s;
    switch (type) {
      case 'tree': w = S; h = S * 1.9;
        s = D('cylinder', w * .38, h * .62, w * .24, h * .38, { color: '#8a5a32' }) + D('cone', 0, 0, w, h * .72, { color: '#4f9a2f' }); break;
      case 'bench': w = footW; h = S * .95;
        s = '<rect x="' + w * .08 + '" y="' + h * .55 + '" width="6" height="' + h * .45 + '" fill="#5f3a1c"/><rect x="' + (w * .82) + '" y="' + h * .55 + '" width="6" height="' + h * .45 + '" fill="#5f3a1c"/>' +
            D('cuboid', 0, h * .25, w, h * .45, { color: '#c58b52' }); break;
      case 'sandbox': w = footW; h = S * .8;
        s = D('cuboid', 0, h * .2, w, h * .8, { color: '#d8a868' }); break;
      case 'fountain': w = footW * .9; h = S * 1.2;
        s = D('cylinder', 0, h * .35, w, h * .65, { color: '#a7b1bb' }) + '<path d="M' + w / 2 + ' ' + h * .42 + 'C' + w * .4 + ' ' + h * .1 + ' ' + w * .6 + ' ' + h * .05 + ' ' + w / 2 + ' 0" stroke="#4fb3e8" stroke-width="4" fill="none" stroke-linecap="round"/>'; break;
      case 'statue': w = S; h = S * 1.15;
        s = D('pyramid', 0, 0, w, h, { color: '#f0c94a' }); break;
      case 'lamp': w = S * .6; h = S * 2.1;
        s = D('cylinder', w * .4, h * .3, w * .2, h * .7, { color: '#55606b' }) + D('sphere', 0, 0, w, w, { color: '#ffd23f' }); break;
      default: return null;
    }
    return { w: w, h: h, svg: svgWrap(s, Math.ceil(w), Math.ceil(h)) };
  };

  /* =====================================================================
     App.Sound – brief synthesised effects, only after a learner action.
     ===================================================================== */
  var actx = null;
  App.Sound = {
    play: function (kind) {
      if (App.State && App.State.get().muted) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
      } catch (e) { return; }
      var seq = {
        tap: [[660, .05]], move: [[520, .05]], ok: [[660, .08], [880, .12]],
        bad: [[240, .12], [190, .16]], win: [[523, .09], [659, .09], [784, .09], [1046, .22]], open: [[440, .06], [560, .08]]
      }[kind] || [[600, .05]];
      var t = actx.currentTime;
      seq.forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'bad' ? 'triangle' : 'sine';
        o.frequency.value = n[0];
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + n[1]);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + n[1] + .02);
        t += n[1] * .9;
      });
    }
  };

  /* =====================================================================
     App.Anim – transform animations (skipped when reduced motion is on)
     ===================================================================== */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  App.Anim = {
    reduced: function () { return !!(reduce && reduce.matches); },
    from: function (el, fromTransform, ox, oy, ms) {
      if (!el || !el.animate || this.reduced()) return;
      el.style.transformOrigin = ox + 'px ' + oy + 'px';
      el.animate([{ transform: fromTransform }, { transform: 'none' }], { duration: ms || 360, easing: 'cubic-bezier(.2,.8,.2,1)' });
    },
    pop: function (el) {
      if (!el || !el.animate || this.reduced()) return;
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    },
    shake: function (el) {
      if (!el || !el.animate || this.reduced()) return;
      el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }], { duration: 360 });
    }
  };

  /* =====================================================================
     App.Drag – drag a source onto [data-drop] targets.
     Tap / Enter still work as plain clicks (select then place).
     ===================================================================== */
  App.Drag = {
    attach: function (el, opt) {
      el.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || (opt.enabled && !opt.enabled())) return;
        var sx = e.clientX, sy = e.clientY, dragging = false, ghost = null, over = null;
        var rect = el.getBoundingClientRect(), gx = sx - rect.left, gy = sy - rect.top;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        function move(ev) {
          if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
            dragging = true;
            ghost = el.cloneNode(true);
            ghost.removeAttribute('id');
            ghost.classList.add('drag-ghost');
            ghost.style.width = el.offsetWidth + 'px'; ghost.style.height = el.offsetHeight + 'px';
            ghost.style.transform = 'scale(' + (App.scale || 1) + ')';
            document.body.appendChild(ghost);
            el.classList.add('is-dragging');
            if (opt.onStart) opt.onStart();
          }
          if (!dragging) return;
          ev.preventDefault();
          ghost.style.left = (ev.clientX - gx) + 'px'; ghost.style.top = (ev.clientY - gy) + 'px';
          var t = document.elementFromPoint(ev.clientX, ev.clientY);
          t = t && t.closest ? t.closest(opt.drop || '[data-drop]') : null;
          if (t !== over) { if (over) over.classList.remove('is-over'); over = t; if (over) over.classList.add('is-over'); }
        }
        function end(ev, cancelled) {
          el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel);
          if (over) over.classList.remove('is-over');
          if (ghost) ghost.remove();
          el.classList.remove('is-dragging');
          if (dragging) {
            el._suppressClick = true; setTimeout(function () { el._suppressClick = false; }, 0);
            if (!cancelled) opt.onDrop(over, ev);
          }
        }
        function up(ev) { end(ev, false); }
        function cancel(ev) { end(ev, true); }
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
      });
      if (opt.onClick) el.addEventListener('click', function (e) { if (el._suppressClick) return; opt.onClick(e); });
    }
  };

  /* small DOM helper used by all activities */
  App.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
})();
