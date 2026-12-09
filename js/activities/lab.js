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
  var el, ctx;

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
    var x = d(), r = round(), dots = '';
    for (var i = 0; i < TOTAL; i++) dots += '<i class="spot__dot' + (x.solved[i] ? ' is-ok' : i === x.index ? ' is-now' : '') + '"></i>';
    if (!r) {
      el.innerHTML = '<div class="spot"><div class="spot__clue"><p class="spot__kind">All solids spotted</p><h2 class="spot__q">You matched every clue.</h2><div class="spot__dots">' + dots + '</div></div></div>';
      return;
    }
    var opts = x.opts[x.order[x.index]].map(function (k) {
      return '<button type="button" class="spot__card" data-k="' + k + '" aria-label="' + App.FACTS[k].name + '">' + App.Shapes.icon(k, 120) + '<span>' + App.FACTS[k].name + '</span></button>';
    }).join('');
    el.innerHTML = '<div class="spot">' +
      '<div class="spot__clue"><p class="spot__kind">' + KIND[r.k] + ' &middot; round ' + (x.index + 1) + ' of ' + TOTAL + '</p><h2 class="spot__q">' + r.q + '</h2><div class="spot__dots">' + dots + '</div></div>' +
      '<div class="spot__grid">' + opts + '</div></div>';
    el.querySelectorAll('.spot__card').forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.k, b); }); });
  }

  function solve(r, tries, revealed) {
    var x = d(), idx = x.index;
    x.solved[idx] = true; x.index++;
    if (!revealed) App.Assess.award('lab:' + idx, App.Assess.pointsFor(tries, 15));
    App.State.save();
    ctx.feedback((revealed ? 'Here is the answer. ' : 'Yes! ') + facts(r.a), revealed ? 'info' : 'ok');
    App.Sound.play(revealed ? 'tap' : 'ok');
    setTimeout(function () { if (!el || !el.isConnected) return; paint(); if (App.Assess.labDone(d()).ok) App.Assess.complete('lab'); ctx.refresh(); }, 1100);
    if (el) el.querySelectorAll('.spot__card').forEach(function (b) { b.disabled = true; b.classList.toggle('is-right', b.dataset.k === r.a); });
  }
  function pick(k, btn) {
    var x = d(), r = round();
    if (!r || x.busy) return;
    App.Assess.attempt('lab');
    var n = x.tries[x.index] || 0;
    if (k === r.a) { solve(r, n, false); return; }
    n++; x.tries[x.index] = n; App.State.save();
    App.Anim.shake(btn); btn.classList.add('is-wrong'); btn.disabled = true;
    if (n >= App.Assess.REVEAL_AFTER) { solve(r, n, true); return; }
    App.Sound.play('bad');
    ctx.feedback(facts(k) + ' Not a match: try another solid.', 'bad');
    ctx.refresh();
  }

  App.Activities.lab = {
    mount: function (root, c) { el = root; ctx = c; setup(); paint(); },
    unmount: function () { el = null; },
    progress: function () { return Math.min(1, App.Assess.labDone(d()).count / TOTAL); },
    guide: function () {
      var r = round();
      if (!r) return 'All five solids spotted. Press Next.';
      return 'Read the clue, then tap the one solid that matches.';
    },
    pointer: function () {
      var snap = JSON.stringify([d().index, d().tries]);
      return {
        find: function () { var r = round(); return r ? el.querySelector('.spot__card[data-k="' + r.a + '"]:not(:disabled)') : App.$next(); },
        done: function () { return JSON.stringify([d().index, d().tries]) !== snap; }
      };
    },
    hints: function () {
      var r = round();
      if (!r) return ['Press Next to move shapes.'];
      var tip = { faces: 'Count only the flat faces. A face is a flat side you could put a hand on.', edges: 'An edge is where two faces meet.', vertices: 'A vertex is a corner: a point where edges meet.' }[r.k];
      return [tip, 'Cross out the solids that do not fit the number in the clue.'];
    }
  };
})();
