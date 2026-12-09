/* Stage 2 – Shape Lab: count by touching the real parts of a 3D solid.
   Four different solids per learner (seeded), ONE question each: how many
   vertices, edges or flat faces does it have? The learner turns the solid and
   taps EVERY such part right on the 3D model, then presses Check my count.
   Parts hidden at the back must be turned into view. After 3 wrong checks the
   parts are all marked. */
(function () {
  'use strict';
  var App = window.App;
  var TOTAL = 4;
  var POOL = [
    { k: 'cube', m: 'vertices' }, { k: 'cuboid', m: 'edges' }, { k: 'pyramid', m: 'faces' }, { k: 'tripyramid', m: 'vertices' },
    { k: 'cube', m: 'faces' }, { k: 'cuboid', m: 'vertices' }, { k: 'pyramid', m: 'edges' }, { k: 'tripyramid', m: 'edges' },
    { k: 'cone', m: 'vertices' }, { k: 'cuboid', m: 'faces' }, { k: 'tripyramid', m: 'faces' }
  ];
  var MODE = {
    vertices: { word: 'vertex', plural: 'vertices', def: 'A vertex is a corner, a point where edges meet.', tip: 'Tap each dark corner dot.' },
    edges: { word: 'edge', plural: 'edges', def: 'An edge is the line where two faces meet.', tip: 'Tap right on each line of the solid.' },
    faces: { word: 'flat face', plural: 'flat faces', def: 'A flat face is a flat side of a solid.', tip: 'Tap in the middle of each flat side.' }
  };
  var el, ctx, viewer, canvas, raf = 0, hover = false, dragging = false, busy = false;

  function d() { return App.State.data('lab'); }
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  /* four different solids, every kind of question at least once */
  function setup() {
    var x = d();
    if (x.order && x.order.length === TOTAL && x.order[0].m) return;
    var r = rng(App.State.get().seed || 1), a = POOL.slice(), i, j, t, pick = [];
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    var used = function (k) { return pick.some(function (p) { return p.k === k; }); };
    ['faces', 'edges', 'vertices'].forEach(function (m) { var c = a.filter(function (p) { return p.m === m && !used(p.k); })[0]; if (c) pick.push(c); });
    a.forEach(function (p) { if (pick.length < TOTAL && !used(p.k)) pick.push(p); });
    for (i = pick.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
    x.order = pick; x.index = 0; x.found = { edges: [], vertices: [], faces: [] }; x.solved = {}; x.tries = {};
    App.State.save();
  }
  function round() { var x = d(); return x.index < TOTAL ? x.order[x.index] : null; }
  function name(k) { return App.FACTS[k].name; }
  function found() { var x = d(); return { faces: x.found.faces || [], edges: x.found.edges, vertices: x.found.vertices }; }
  function list() { var x = d(), r = round(); if (!x.found[r.m]) x.found[r.m] = []; return x.found[r.m]; }
  function total() { var r = round(); return r.m === 'faces' ? viewer.totals().faces : viewer.totals()[r.m]; }

  function loop() {
    var r = round();
    if (viewer && !dragging && !hover && !(App.Hints && App.Hints.isOpen())) viewer.ry += .008;
    if (viewer && r) viewer.render(found(), r.m);
    raf = requestAnimationFrame(loop);
  }

  function paintSide() {
    var x = d(), r = round(), dots = '', i;
    for (i = 0; i < TOTAL; i++) dots += '<i class="spot__dot' + (x.solved[i] ? ' is-ok' : i === x.index ? ' is-now' : '') + '"></i>';
    if (!r) {
      el.querySelector('.spot__clue').innerHTML = '<p class="spot__kind">Shape Lab</p><h2 class="spot__q">You counted the parts of all four solids.</h2><div class="spot__dots">' + dots + '</div>';
      return;
    }
    var M = MODE[r.m];
    el.querySelector('.spot__clue').innerHTML =
      '<p class="spot__kind">' + name(r.k) + ' &middot; solid ' + (x.index + 1) + ' of ' + TOTAL + '</p>' +
      '<h2 class="spot__q">How many <b>' + M.plural + '</b> does the ' + name(r.k).toLowerCase() + ' have?</h2>' +
      '<p class="spot__count">Tap every one on the solid, then press Check. Marked: <b>' + list().length + '</b></p>' +
      '<div class="spot__dots">' + dots + '</div>';
  }

  function startSolid() {
    var r = round();
    if (!r) { cancelAnimationFrame(raf); paintSide(); return; }
    viewer.setType(r.k);
    viewer.rx = .5; viewer.ry = .6;
    paintSide();
  }

  function advance() {
    var x = d();
    x.index++; x.found = { edges: [], vertices: [], faces: [] };
    App.State.save();
    busy = false;
    startSolid();
    if (App.Assess.labDone(x).ok) App.Assess.complete('lab');
    ctx.refresh();
  }

  function roundDone(revealed) {
    var x = d(), r = round(), M = MODE[r.m], n = x.tries[x.index] || 0, t = App.FACTS[r.k][r.m];
    if (!revealed) App.Assess.award('lab:' + x.index, App.Assess.pointsFor(n, 12));
    ctx.feedback((revealed ? 'Here they all are. ' : 'Yes! ') + M.def + ' A ' + name(r.k).toLowerCase() + ' has ' + t + ' ' + (t === 1 ? M.word : M.plural) + '.', revealed ? 'info' : 'ok');
    App.Sound.play(revealed ? 'tap' : 'ok');
    x.solved[x.index] = true; busy = true; App.State.save(); paintSide(); ctx.refresh();
    setTimeout(function () { if (el && el.isConnected) advance(); }, 1600);
  }

  function reveal() {
    var x = d(), r = round(), m = viewer.model;
    x.found[r.m] = r.m === 'edges' ? m.edgeParts.slice() : r.m === 'vertices' ? m.vertices.slice() : m.faceParts.filter(function (p) { return p !== 'curved'; });
    App.State.save();
    roundDone(true);
  }

  function wrong(msg) {
    var x = d();
    x.tries[x.index] = (x.tries[x.index] || 0) + 1; App.State.save();
    App.Anim.shake(canvas);
    if (x.tries[x.index] >= App.Assess.REVEAL_AFTER) { reveal(); return; }
    App.Sound.play('bad');
    ctx.feedback(msg, 'bad');
    ctx.refresh();
  }

  /* tap on the solid: mark the part under the finger, tap it again to un-mark */
  function tapAt(px, py) {
    var r = round();
    if (!r || busy) return;
    var part = viewer.pick(px, py, r.m);
    if (part != null && part !== 'curved') {
      var l = list(), at = l.indexOf(part);
      if (at >= 0) l.splice(at, 1); else l.push(part);
      App.State.save(); App.Sound.play(at >= 0 ? 'move' : 'tap');
      paintSide(); ctx.refresh();
      return;
    }
    App.Sound.play('move');
    if (r.m === 'edges' && viewer.pick(px, py, 'faces') != null) ctx.feedback('That is a flat face. An edge is a line where two faces meet.', 'info');
    else if (r.m === 'vertices' && viewer.pick(px, py, 'faces') != null) ctx.feedback('That is a flat face. Tap a corner point.', 'info');
  }

  /* Check my count: every part marked, none twice */
  function check() {
    var r = round(), M = r && MODE[r.m];
    if (!r || busy || !list().length) return;
    var n = list().length, t = total();
    App.Assess.attempt('lab');
    if (n === t) { roundDone(false); return; }
    wrong(n < t
      ? 'You marked ' + n + '. Some ' + M.plural + ' are hiding at the back or underneath: turn the solid.'
      : 'You marked ' + n + ', which is too many. Tap a marked one again to un-mark it.');
  }

  /* where the hand points: the next unmarked visible part, else a turn of the solid, else Check */
  function target() {
    var r = round();
    if (!r || busy) return App.$next();
    var m = viewer.model, vis = viewer.vis, S = viewer.S, i, l = list();
    if (!vis) return null;
    if (l.length >= total()) return App.$next();
    if (r.m === 'edges') {
      for (i = 0; i < m.edges.length; i++) { var e = m.edges[i]; if ((vis[e.polys[0]].front || vis[e.polys[1]].front) && l.indexOf(e.part) < 0) return { el: canvas, x: (S[e.a][0] + S[e.b][0]) / 2, y: (S[e.a][1] + S[e.b][1]) / 2 }; }
    } else if (r.m === 'vertices') {
      for (i = 0; i < m.vertices.length; i++) { var v = m.vertices[i]; if (viewer.vertexFront(v) && l.indexOf(v) < 0) return { el: canvas, x: S[v][0], y: S[v][1] }; }
    } else {
      for (i = 0; i < m.polys.length; i++) { if (vis[i].front && l.indexOf(m.polys[i].part) < 0) { var p = viewer.labelPoint('faces', m.polys[i].part); if (p) return { el: canvas, x: p[0], y: p[1] }; } }
    }
    return { el: canvas, x: canvas.width / 2, y: canvas.height / 2 };   // the rest are hidden: turn the solid
  }

  App.Activities.lab = {
    mount: function (root, c) {
      el = root; ctx = c; busy = false; setup();
      el.innerHTML = '<div class="spot spot--3d"><div class="spot__clue"></div>' +
        '<div class="spot__stage"><canvas class="spot__canvas" width="760" height="440" tabindex="0" aria-label="3D solid. Drag to turn it, tap a part to mark it. Press Enter to mark the nearest part."></canvas>' +
        '<p class="spot__tip">Drag to turn the solid. Dashed lines and pale dots are at the back.</p></div></div>';
      canvas = el.querySelector('canvas');
      if (canvas.offsetWidth > 50 && canvas.offsetHeight > 50) { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
      viewer = new App.Solid3D.Viewer(canvas, (round() || d().order[0]).k);
      var down = null;
      canvas.addEventListener('pointerenter', function () { hover = true; });
      canvas.addEventListener('pointerleave', function () { hover = false; });
      canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, rx: viewer.rx, ry: viewer.ry, moved: false }; dragging = true; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = (e.clientX - down.x) / (App.scale || 1), dy = (e.clientY - down.y) / (App.scale || 1);
        if (Math.hypot(dx, dy) > 6) down.moved = true;
        if (down.moved) { viewer.ry = down.ry + dx * .012; viewer.rx = Math.max(-1.45, Math.min(1.45, down.rx + dy * .012)); }
      });
      canvas.addEventListener('pointerup', function (e) {
        var tap = down && !down.moved; down = null; dragging = false;
        if (tap) { var rc = canvas.getBoundingClientRect(); tapAt((e.clientX - rc.left) * canvas.width / rc.width, (e.clientY - rc.top) * canvas.height / rc.height); }
      });
      canvas.addEventListener('pointercancel', function () { down = null; dragging = false; });
      canvas.addEventListener('keydown', function (e) {
        var step = .25;
        if (e.key === 'ArrowLeft') { e.preventDefault(); viewer.ry -= step; }
        if (e.key === 'ArrowRight') { e.preventDefault(); viewer.ry += step; }
        if (e.key === 'ArrowUp') { e.preventDefault(); viewer.rx = Math.max(-1.45, viewer.rx - step); }
        if (e.key === 'ArrowDown') { e.preventDefault(); viewer.rx = Math.min(1.45, viewer.rx + step); }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var t = target(); if (t && t.el) tapAt(t.x, t.y); }
      });
      startSolid();
      cancelAnimationFrame(raf); loop();
    },
    unmount: function () { cancelAnimationFrame(raf); viewer = null; el = null; },
    progress: function () { return Math.min(1, Object.keys(d().solved).length / TOTAL); },
    cta: function () { return round() ? { label: 'Check my count', enabled: !busy && list().length > 0, action: check } : null; },
    guide: function () {
      var r = round();
      if (!r) return 'All four solids done. Press Next.';
      return 'Turn the ' + name(r.k).toLowerCase() + ', tap every ' + MODE[r.m].word + ', then press Check my count.';
    },
    pointer: function () {
      var x = d(), snap = JSON.stringify([x.index, x.tries, x.found]);
      return {
        find: function () { return target(); },
        done: function () { var y = d(); return JSON.stringify([y.index, y.tries, y.found]) !== snap; }
      };
    },
    hints: function () {
      var r = round(); if (!r) return ['Press Next to move shapes.'];
      var M = MODE[r.m];
      return [M.def, M.tip + ' Tap a marked one again to un-mark it.', 'Drag the solid round: dashed lines and pale dots are hidden at the back, so turn it to reach them.'];
    }
  };
})();
