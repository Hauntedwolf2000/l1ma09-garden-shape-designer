/* Stage 2 – Shape Lab: Spot the Solid.
   Each round gives one clue about faces, edges or vertices and four solids.
   Exactly one solid fits the clue: the learner taps it. Rounds are picked and
   shuffled per learner (seeded), so every learner gets their own set.
   Five rounds, three wrong taps on a round reveal the answer. */
(function () {
  'use strict';
  var App = window.App;
  var ROUNDS = [
    { k: 'edges', q: 'Tap the solid with exactly 2 edges.', a: 'cylinder', o: ['cylinder', 'cube', 'pyramid', 'sphere'] },
    { k: 'vertices', q: 'Tap the solid with no edges and no vertices.', a: 'sphere', o: ['sphere', 'cube', 'cone', 'cylinder'] },
    { k: 'vertices', q: 'Tap the solid with 5 vertices (corners).', a: 'pyramid', o: ['pyramid', 'cube', 'tripyramid', 'cone'] },
    { k: 'faces', q: 'Tap the solid with exactly 4 flat faces.', a: 'tripyramid', o: ['tripyramid', 'cube', 'cylinder', 'pyramid'] },
    { k: 'edges', q: 'Tap the solid with 12 edges.', a: 'cuboid', o: ['cuboid', 'cone', 'sphere', 'tripyramid'] },
    { k: 'vertices', q: 'Tap the solid with exactly 1 vertex (a pointed tip).', a: 'cone', o: ['cone', 'cube', 'cylinder', 'tripyramid'] },
    { k: 'edges', q: 'Tap the solid with 8 edges.', a: 'pyramid', o: ['pyramid', 'cylinder', 'cone', 'sphere'] },
    { k: 'faces', q: 'Tap the solid with 6 flat faces.', a: 'cube', o: ['cube', 'cylinder', 'cone', 'tripyramid'] }
  ];
  var TOTAL = 5;
  var KIND = { faces: 'Faces', edges: 'Edges', vertices: 'Vertices' };
  var el, ctx, views = [], raf = 0, mode = 'faces';
  var EMPTY = { faces: [], edges: [], vertices: [] };
  function stopLoop() { cancelAnimationFrame(raf); views = []; }
  function loop() {
    views.forEach(function (w) { if (!w.drag) w.v.ry += .012; w.v.render(EMPTY, mode); });
    raf = requestAnimationFrame(loop);
  }

  function d() { return App.State.data('lab'); }
  /* a repeatable shuffle from the learner's seed */
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function shuffle(list, r) { var a = list.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function setup() {
    var x = d();
    if (x.order && x.order.length === TOTAL) return;
    var r = rng(App.State.get().seed || 1);
    x.order = shuffle(ROUNDS.map(function (_, i) { return i; }), r).slice(0, TOTAL);
    x.opts = {}; x.order.forEach(function (i) { x.opts[i] = shuffle(ROUNDS[i].o, r); });
    x.index = 0; x.solved = {}; x.tries = {};
    App.State.save();
  }
  function round() { var x = d(); return x.index < TOTAL ? ROUNDS[x.order[x.index]] : null; }
  function facts(k) {
    var f = App.FACTS[k], s = f.name + ': ' + f.faces + ' flat face' + (f.faces === 1 ? '' : 's');
    if (f.curved) s += ', 1 curved surface';
    return s + ', ' + f.edges + ' edge' + (f.edges === 1 ? '' : 's') + ', ' + f.vertices + ' vert' + (f.vertices === 1 ? 'ex' : 'ices') + '.';
  }

  function paint() {
    stopLoop();
    var x = d(), r = round(), dots = '';
    for (var i = 0; i < TOTAL; i++) dots += '<i class="spot__dot' + (x.solved[i] ? ' is-ok' : i === x.index ? ' is-now' : '') + '"></i>';
    if (!r) {
      el.innerHTML = '<div class="spot"><div class="spot__clue"><p class="spot__kind">All solids spotted</p><h2 class="spot__q">You matched every clue.</h2><div class="spot__dots">' + dots + '</div></div></div>';
      return;
    }
    var opts = x.opts[x.order[x.index]].map(function (k) {
      return '<div class="spot__card" role="button" tabindex="0" data-k="' + k + '" aria-label="' + App.FACTS[k].name + '. Drag to turn, tap to choose.' + '"><canvas width="400" height="210"></canvas><span>' + App.FACTS[k].name + '</span></div>';
    }).join('');
    el.innerHTML = '<div class="spot">' +
      '<div class="spot__clue"><p class="spot__kind">' + KIND[r.k] + ' &middot; round ' + (x.index + 1) + ' of ' + TOTAL + '</p><h2 class="spot__q">' + r.q + '</h2><div class="spot__dots">' + dots + '</div></div>' +
      '<div class="spot__grid">' + opts + '</div></div>';
    mode = r.k;
    el.querySelectorAll('.spot__card').forEach(function (b, i) { bind3d(b, i); });
    loop();
  }
  /* every card is a small 3D scene: drag to turn the solid, tap (no drag) to choose it */
  function bind3d(card, i) {
    var cv = card.querySelector('canvas');
    if (cv.offsetWidth > 50 && cv.offsetHeight > 50) { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; }
    var v = new App.Solid3D.Viewer(cv, card.dataset.k), w = { v: v, drag: false };
    v.rx = .45; v.ry = .6 + i * 1.3; views.push(w);
    var down = null;
    cv.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, rx: v.rx, ry: v.ry, moved: false }; w.drag = true; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = (e.clientX - down.x) / (App.scale || 1), dy = (e.clientY - down.y) / (App.scale || 1);
      if (Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved) { v.ry = down.ry + dx * .014; v.rx = Math.max(-1.45, Math.min(1.45, down.rx + dy * .014)); }
    });
    cv.addEventListener('pointerup', function () { var tap = down && !down.moved; down = null; w.drag = false; if (tap) pick(card.dataset.k, card); });
    cv.addEventListener('pointercancel', function () { down = null; w.drag = false; });
    card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(card.dataset.k, card); } });
  }

  function solve(r, tries, revealed) {
    var x = d(), idx = x.index;
    x.solved[idx] = true; x.index++;
    if (!revealed) App.Assess.award('lab:' + idx, App.Assess.pointsFor(tries, 15));
    App.State.save();
    ctx.feedback((revealed ? 'Here is the answer. ' : 'Yes! ') + facts(r.a), revealed ? 'info' : 'ok');
    App.Sound.play(revealed ? 'tap' : 'ok');
    setTimeout(function () { if (!el || !el.isConnected) return; paint(); if (App.Assess.labDone(d()).ok) App.Assess.complete('lab'); ctx.refresh(); }, 1100);
    if (el) el.querySelectorAll('.spot__card').forEach(function (b) { b.classList.add('is-locked'); b.classList.toggle('is-right', b.dataset.k === r.a); });
  }
  function pick(k, btn) {
    var x = d(), r = round();
    if (!r || btn.classList.contains('is-locked')) return;
    App.Assess.attempt('lab');
    var n = x.tries[x.index] || 0;
    if (k === r.a) { solve(r, n, false); return; }
    n++; x.tries[x.index] = n; App.State.save();
    App.Anim.shake(btn); btn.classList.add('is-wrong', 'is-locked');
    if (n >= App.Assess.REVEAL_AFTER) { solve(r, n, true); return; }
    App.Sound.play('bad');
    ctx.feedback(facts(k) + ' Not a match: try another solid.', 'bad');
    ctx.refresh();
  }

  App.Activities.lab = {
    mount: function (root, c) { el = root; ctx = c; setup(); paint(); },
    unmount: function () { stopLoop(); el = null; },
    progress: function () { return Math.min(1, App.Assess.labDone(d()).count / TOTAL); },
    guide: function () {
      var r = round();
      if (!r) return 'All five solids spotted. Press Next.';
      return 'Read the clue, turn the solids to check, then tap the one that matches.';
    },
    pointer: function () {
      var snap = JSON.stringify([d().index, d().tries]);
      return {
        find: function () { var r = round(); return r ? el.querySelector('.spot__card[data-k="' + r.a + '"]:not(.is-locked)') : App.$next(); },
        done: function () { return JSON.stringify([d().index, d().tries]) !== snap; }
      };
    },
    hints: function () {
      var r = round();
      if (!r) return ['Press Next to move shapes.'];
      var tip = { faces: 'Count only the flat faces. A face is a flat side you could put a hand on.', edges: 'An edge is where two faces meet.', vertices: 'A vertex is a corner: a point where edges meet.' }[r.k];
      return [tip, 'Drag a solid to turn it: dashed lines show the edges and corners at the back.'];
    }
  };
})();
