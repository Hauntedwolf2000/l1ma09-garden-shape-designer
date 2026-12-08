/* Stage 2 – Shape Lab: turn a 3D solid and tap every face, edge and
   vertex to discover its properties. Hidden parts must be turned into view. */
(function () {
  'use strict';
  var App = window.App;
  var SOLIDS = ['cube', 'cuboid', 'pyramid', 'tripyramid', 'cylinder', 'cone', 'sphere'];
  var MODES = [
    { id: 'faces', label: 'Faces', tip: 'Tap each face' },
    { id: 'edges', label: 'Edges', tip: 'Tap each edge' },
    { id: 'vertices', label: 'Vertices', tip: 'Tap each vertex (corner)' }
  ];
  var el, ctx, viewer, canvas, raf = 0;

  function d() { return App.State.data('lab'); }
  function rec(type) {
    var s = d().shapes;
    if (!s[type]) s[type] = { faces: [], edges: [], vertices: [], done: false, tries: 0 };
    return s[type];
  }

  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () { viewer.render(rec(d().current), d().mode); App.Hints.reposition(); });
  }

  function counts(type) {
    var r = rec(type);
    var flat = r.faces.filter(function (p) { return p !== 'curved'; }).length;
    return { flat: flat, curved: r.faces.indexOf('curved') >= 0 ? 1 : 0, edges: r.edges.length, vertices: r.vertices.length };
  }

  function paintSide() {
    var data = d(), type = data.current, r = rec(type), c = counts(type);
    var cp = App.Path.pick('centre');
    el.querySelector('.lab__name').innerHTML = App.FACTS[type].name + (cp && cp.solid === type ? ' <small class="lab__centre">your ' + cp.title.toLowerCase() + '</small>' : '');
    var t = viewer.totals();
    var rows = '<div class="count-row' + (data.mode === 'faces' ? ' is-mode' : '') + '"><span>Flat faces</span><b>' + c.flat + '</b></div>' +
               '<div class="count-row' + (data.mode === 'faces' ? ' is-mode' : '') + '"><span>Curved surfaces</span><b>' + c.curved + '</b></div>' +
               '<div class="count-row' + (data.mode === 'edges' ? ' is-mode' : '') + '"><span>Edges</span><b>' + c.edges + '</b></div>' +
               '<div class="count-row' + (data.mode === 'vertices' ? ' is-mode' : '') + '"><span>Vertices</span><b>' + c.vertices + '</b></div>';
    el.querySelector('.lab__counts').innerHTML = rows;
    el.querySelector('.lab__state').innerHTML = r.done
      ? '<span class="tag tag--ok">' + App.icon('check') + 'Solved</span>'
      : '<span class="tag">Exploring</span>';
    // tabs
    el.querySelectorAll('.solid-tab').forEach(function (b) {
      var k = b.dataset.type, done = d().shapes[k] && d().shapes[k].done;
      b.classList.toggle('is-active', k === type);
      b.classList.toggle('is-done', !!done);
      b.setAttribute('aria-pressed', k === type ? 'true' : 'false');
      b.setAttribute('aria-label', App.FACTS[k].name + (done ? ', solved' : ''));
    });
    el.querySelectorAll('.mode-btn').forEach(function (b) {
      var on = b.dataset.mode === data.mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var L = App.Assess.labDone(data);
    el.querySelector('.lab__goal').innerHTML = 'Solids solved: <b>' + L.count + '</b> (goal ' + App.Assess.LAB_REQUIRED + ')' +
      (L.curved ? '' : '<span class="muted"> (include one with a curved surface)</span>');
    void t;
  }

  function setType(type) {
    d().current = type; App.State.save();
    viewer.setType(type);
    viewer.rx = .45; viewer.ry = .6;
    App.Sound.play('tap');
    paintSide(); draw();
    ctx.feedback('');
  }
  function setMode(m) { d().mode = m; App.State.save(); App.Sound.play('tap'); paintSide(); draw(); }

  function tapAt(x, y) {
    var data = d(), r = rec(data.current);
    if (r.done) { ctx.feedback('Already solved. Pick another solid, or keep turning this one.', 'info'); return; }
    var part = viewer.pick(x, y, data.mode);
    if (part == null) { App.Sound.play('move'); return; }
    var list = r[data.mode], i = list.indexOf(part);
    if (i >= 0) list.splice(i, 1); else list.push(part);
    App.State.save();
    App.Sound.play(i >= 0 ? 'move' : 'tap');
    paintSide(); draw();
  }

  /* third wrong check: mark every face, edge and vertex and give the counts */
  function reveal(type) {
    var r = rec(type), m = viewer.model, t = viewer.totals();
    r.faces = m.faceParts.slice(); r.edges = m.edgeParts.slice(); r.vertices = m.vertices.slice();
    r.done = true; r.revealed = true; App.State.save();
    App.Sound.play('tap');
    ctx.feedback('Here is the answer. ' + App.FACTS[type].name + ': ' + t.faces + ' flat face' + (t.faces === 1 ? '' : 's') + (t.curved ? ', 1 curved surface' : '') + ', ' + t.edges + ' edge' + (t.edges === 1 ? '' : 's') + ', ' + t.vertices + ' vert' + (t.vertices === 1 ? 'ex' : 'ices') + '. Every part is now marked.', 'info');
    if (App.Assess.labDone(d()).ok) App.Assess.complete('lab');
  }
  function check() {
    var data = d(), type = data.current, r = rec(type);
    if (r.done) return;
    App.Assess.attempt('lab');
    var res = App.Assess.labCompare(viewer.totals(), r);
    if (res.faces && res.edges && res.vertices) {
      r.done = true; App.State.save();
      App.Assess.award('lab:' + type, App.Assess.pointsFor(r.tries, 15));
      App.Sound.play('ok');
      var t = viewer.totals();
      ctx.feedback(App.FACTS[type].name + ': ' + t.faces + ' flat face' + (t.faces === 1 ? '' : 's') + (t.curved ? ', 1 curved surface' : '') + ', ' + t.edges + ' edge' + (t.edges === 1 ? '' : 's') + ', ' + t.vertices + ' vert' + (t.vertices === 1 ? 'ex' : 'ices') + '.', 'ok');
      if (App.Assess.labDone(data).ok) App.Assess.complete('lab');
      if (App.Anim && !App.Anim.reduced()) el.querySelector('.lab__card').classList.add('flash-ok');
      setTimeout(function () { var c = el && el.querySelector('.lab__card'); if (c) c.classList.remove('flash-ok'); }, 900);
    } else {
      r.tries++; App.State.save();
      if (r.tries >= App.Assess.REVEAL_AFTER) { reveal(type); paintSide(); draw(); ctx.refresh(); return; }
      App.Sound.play('bad');
      var miss = [];
      if (!res.faces) miss.push('faces');
      if (!res.edges) miss.push('edges');
      if (!res.vertices) miss.push('vertices');
      ctx.feedback('Check your ' + miss.join(' and ') + '. Some may be hiding at the back or underneath: turn the shape.', 'bad');
    }
    paintSide(); ctx.refresh();
  }

  App.Activities.lab = {
    mount: function (root, c) {
      el = root; ctx = c;
      var cp = App.Path.pick('centre');
      // decision Q2: the lab opens on the learner's centrepiece solid
      if (cp && !d().centreSet) { d().centreSet = true; if (!Object.keys(d().shapes).length) d().current = cp.solid; App.State.save(); }
      var tabs = SOLIDS.map(function (k) {
        var mine = cp && cp.solid === k;
        return '<button type="button" class="solid-tab' + (mine ? ' is-centre' : '') + '" data-type="' + k + '" data-tip="' + App.FACTS[k].name + (mine ? ' (your ' + cp.title.toLowerCase() + ')' : '') + '">' + App.Shapes.icon(k, 54) + '<span class="solid-tab__ok">' + App.icon('check') + '</span></button>';
      }).join('');
      var modes = MODES.map(function (m) { return '<button type="button" class="mode-btn" data-mode="' + m.id + '">' + m.label + '</button>'; }).join('');
      el.innerHTML =
        '<div class="lab">' +
          '<div class="lab__tabs" role="group" aria-label="Choose a solid">' + tabs + '</div>' +
          '<div class="lab__view">' +
            '<div class="lab__modes" role="group" aria-label="What to count">' + modes + '</div>' +
            '<canvas class="lab__canvas" width="640" height="420" tabindex="0" aria-label="3D solid. Drag or use arrow keys to turn. Press Enter to tap the part in the centre."></canvas>' +
            '<div class="lab__turn">' +
              '<button type="button" class="icon-btn icon-btn--soft" data-rot="left" aria-label="Turn left" data-tip="Turn left">' + App.icon('turnCCW') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--soft" data-rot="up" aria-label="Tilt up" data-tip="Tilt up">' + App.icon('up') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--soft" data-rot="down" aria-label="Tilt down" data-tip="Tilt down">' + App.icon('down') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--soft" data-rot="right" aria-label="Turn right" data-tip="Turn right">' + App.icon('turnCW') + '</button>' +
            '</div>' +
          '</div>' +
          '<aside class="lab__card">' +
            '<div class="lab__card-head"><h3 class="lab__name"></h3><span class="lab__state"></span></div>' +
            '<div class="lab__counts"></div>' +
            '<p class="lab__goal"></p>' +
          '</aside>' +
        '</div>';
      canvas = el.querySelector('canvas');
      // match the drawing buffer to the displayed size so solids keep true proportions
      if (canvas.offsetWidth > 50 && canvas.offsetHeight > 50) { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
      viewer = new App.Solid3D.Viewer(canvas, d().current);
      el.querySelectorAll('.solid-tab').forEach(function (b) { b.addEventListener('click', function () { setType(b.dataset.type); }); });
      el.querySelectorAll('.mode-btn').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
      el.querySelectorAll('[data-rot]').forEach(function (b) {
        b.addEventListener('click', function () { turn(b.dataset.rot); });
      });

      // drag to turn, tap to count
      var down = null;
      canvas.addEventListener('pointerdown', function (e) {
        down = { x: e.clientX, y: e.clientY, rx: viewer.rx, ry: viewer.ry, moved: false };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = (e.clientX - down.x) / (App.scale || 1), dy = (e.clientY - down.y) / (App.scale || 1);
        if (Math.hypot(dx, dy) > 6) down.moved = true;
        if (down.moved) {
          viewer.ry = down.ry + dx * .012;
          viewer.rx = Math.max(-1.45, Math.min(1.45, down.rx + dy * .012));
          draw();
        }
      });
      canvas.addEventListener('pointerup', function (e) {
        if (!down) return;
        if (!down.moved) {
          var r = canvas.getBoundingClientRect();
          tapAt((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
        }
        down = null;
      });
      canvas.addEventListener('pointercancel', function () { down = null; });
      canvas.addEventListener('keydown', function (e) {
        var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (map[e.key]) { e.preventDefault(); turn(map[e.key]); }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keyTap(); }
      });
      paintSide(); draw();
    },
    unmount: function () { cancelAnimationFrame(raf); },
    progress: function () { return Math.min(1, App.Assess.labDone(d()).count / App.Assess.LAB_REQUIRED); },
    cta: function () {
      var r = rec(d().current);
      return r.done ? null : { label: 'Check my counts', enabled: true, action: check };
    },
    guide: function () {
      var data = d(), r = rec(data.current), L = App.Assess.labDone(data), name = App.FACTS[data.current].name.toLowerCase();
      if (L.ok && r.done) return 'Explore more solids, or press Next to move shapes.';
      if (r.done) return L.curved || L.count < App.Assess.LAB_REQUIRED - 1 ? 'Pick another solid from the left (' + L.count + ' of ' + App.Assess.LAB_REQUIRED + ' solved).' : 'Now pick a solid with a curved surface.';
      return {
        faces: 'Step 1 of 3: tap every face of the ' + name + '. Then choose Edges.',
        edges: 'Step 2 of 3: tap every edge. Then choose Vertices.',
        vertices: 'Step 3 of 3: tap every vertex. Then press Check my counts.'
      }[data.mode];
    },
    pointer: function () {
      var data = d(), snap = JSON.stringify([data.current, data.mode, rec(data.current)]);
      return {
        find: function () { return nextTarget(); },
        done: function () { var dd = d(); return JSON.stringify([dd.current, dd.mode, rec(dd.current)]) !== snap; }
      };
    },
    hints: function () {
      var data = d(), type = data.current, t = viewer ? viewer.totals() : null;
      var tips = {
        cube: 'A cube is like a dice: count front, back, top, bottom, left and right.',
        cuboid: 'Faces come in pairs: front and back, top and bottom, left and right.',
        pyramid: 'Do not forget the square base underneath. Tilt the shape up to see it.',
        tripyramid: 'This pyramid stands on a triangle. Count the base too.',
        cylinder: 'Tap the top, the bottom and the curved side. Edges are where a flat face meets the curved side.',
        cone: 'A cone has one flat circle, one curved surface and one pointed tip.',
        sphere: 'A sphere is one curved surface all round. Is there any edge or corner to tap?'
      };
      void t;
      return ['Drag the solid to see its back and bottom. Dashed lines are hidden parts.',
              'Tapped a part twice? The second tap un-counts it, so watch the numbers.',
              tips[type]];
    }
  };

  /* where the hand should point next: an uncounted visible part, a turn button, the next step button, or another solid */
  function nextTarget() {
    var data = d(), r = rec(data.current), mode = data.mode, t = viewer.totals();
    if (r.done) return el.querySelector('.solid-tab:not(.is-done)') || App.$next();
    var need = mode === 'faces' ? t.faces + t.curved : t[mode], have = r[mode].length;
    if (have < need) {
      var m = viewer.model, vis = viewer.vis, i, p;
      if (mode === 'faces') { for (i = 0; i < m.polys.length; i++) if (vis[i].front && r.faces.indexOf(m.polys[i].part) < 0) { p = viewer.labelPoint('faces', m.polys[i].part); if (p) return { el: canvas, x: p[0], y: p[1] }; } }
      if (mode === 'edges') { for (i = 0; i < m.edges.length; i++) { var e = m.edges[i]; if ((vis[e.polys[0]].front || vis[e.polys[1]].front) && r.edges.indexOf(e.part) < 0) return { el: canvas, x: (viewer.S[e.a][0] + viewer.S[e.b][0]) / 2, y: (viewer.S[e.a][1] + viewer.S[e.b][1]) / 2 }; } }
      if (mode === 'vertices') { for (i = 0; i < m.vertices.length; i++) { var v = m.vertices[i]; if (viewer.vertexFront(v) && r.vertices.indexOf(v) < 0) return { el: canvas, x: viewer.S[v][0], y: viewer.S[v][1] }; } }
      return el.querySelector('[data-rot="right"]');           // the rest are hidden: turn the solid
    }
    var nextMode = { faces: 'edges', edges: 'vertices' }[mode];
    return nextMode ? el.querySelector('.mode-btn[data-mode="' + nextMode + '"]') : App.$next();
  }

  function turn(dir) {
    if (dir === 'left') viewer.ry -= .3;
    if (dir === 'right') viewer.ry += .3;
    if (dir === 'up') viewer.rx = Math.max(-1.45, viewer.rx - .3);
    if (dir === 'down') viewer.rx = Math.min(1.45, viewer.rx + .3);
    draw();
  }
  /* keyboard tap: picks the part nearest to the centre of the canvas */
  function keyTap() {
    var cx = canvas.width / 2, cy = canvas.height / 2, best = null;
    for (var r = 0; r < 200 && best == null; r += 8) {
      for (var a = 0; a < 6.28 && best == null; a += .4) {
        var p = viewer.pick(cx + Math.cos(a) * r, cy + Math.sin(a) * r, d().mode);
        if (p != null && rec(d().current)[d().mode].indexOf(p) < 0) { best = [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
      }
    }
    if (best) tapAt(best[0], best[1]);
  }
})();
