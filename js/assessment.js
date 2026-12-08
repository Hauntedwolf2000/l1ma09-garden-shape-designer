/* ==========================================================
   assessment.js – learning validation and scoring rules.
   Activities report learner actions here; only these rules can
   mark a stage complete, so progress cannot be faked by navigation.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var F = function () { return App.FACTS; };

  var Assess = {
    /* XP: each key is awarded once. Fewer tries = more points. */
    award: function (key, pts) {
      var s = App.State.get();
      if (s.awards[key] != null) return 0;
      s.awards[key] = pts;
      App.State.save();
      if (App.Progress) App.Progress.xpBump(pts);
      return pts;
    },
    pointsFor: function (wrongTries, full) {
      full = full || 10;
      return wrongTries <= 0 ? full : wrongTries === 1 ? Math.round(full * .6) : Math.round(full * .3);
    },
    attempt: function (stageId) {
      var s = App.State.get();
      s.attempts[stageId] = (s.attempts[stageId] || 0) + 1;
    },

    /* ---------- Stage 1: 2D or 3D ---------- */
    sortCorrect: function (shape, bin) { return F()[shape].dim === (bin === '3d' ? 3 : 2); },
    sortDone: function (d, items) { return items.every(function (k) { return d.placed[k]; }); },

    /* ---------- Stage 2: Shape Lab ---------- */
    labCompare: function (totals, found) {
      var flat = found.faces.filter(function (p) { return p !== 'curved'; }).length;
      var curved = found.faces.indexOf('curved') >= 0 ? 1 : 0;
      return {
        faces: flat === totals.faces && curved === totals.curved,
        edges: found.edges.length === totals.edges,
        vertices: found.vertices.length === totals.vertices
      };
    },
    LAB_REQUIRED: 5,
    REVEAL_AFTER: 3,   // wrong tries before the correct answer is shown
    labDone: function (d) {
      var done = Object.keys(d.shapes).filter(function (k) { return d.shapes[k].done; });
      var curved = done.some(function (k) { return F()[k].curved > 0; });
      return { count: done.length, curved: curved, ok: done.length >= this.LAB_REQUIRED && curved };
    },

    /* ---------- Stage 3: Move Lab ---------- */
    movesDiagnose: function (cur, target, base) {
      var P = App.Pose;
      if (P.key(P.cells(base, cur)) === P.key(P.cells(base, target))) return 'match';
      var curShape = P.key(P.cells(base, { x: 0, y: 0, rot: cur.rot, flip: cur.flip }));
      var tgtShape = P.key(P.cells(base, { x: 0, y: 0, rot: target.rot, flip: target.flip }));
      if (curShape === tgtShape) return 'slide';           // right way round, wrong place
      if (cur.flip !== target.flip) return 'flip';          // a mirror image: only a flip fixes it
      return 'turn';                                        // same hand, wrong direction
    },

    /* ---------- Stage 5: Garden design requirements ---------- */
    seatKind: function () { var o = App.Path && App.Path.pick('seat'); return o ? o.key : 'L'; },
    SEAT_TEXT: {
      L: 'Make an L-shaped corner with 2 benches',
      row: 'Put 2 benches end to end, facing the same way',
      face: 'Make 2 benches face each other across a gap'
    },
    gardenEval: function (g) {
      var items = g.items, has = {};
      items.forEach(function (it) { has[it.type] = (has[it.type] || 0) + 1; });
      // what the learner's own brief asks for (scenario + decisions)
      var elements = {}, need = {};
      App.Path.needs().forEach(function (r) { need[r.type] = r.n; elements[r.type] = (has[r.type] || 0) >= r.n; });
      var benches = items.filter(function (i) { return i.type === 'bench'; });
      var kind = Assess.seatKind(), lseat = false;
      for (var a = 0; a < benches.length && !lseat; a++)
        for (var b = a + 1; b < benches.length && !lseat; b++) lseat = seatOK(benches[a], benches[b], kind);
      var used = { slide: g.counts.slide > 0, turn: g.counts.turn > 0, flip: g.counts.flip > 0 };
      var all = Object.keys(elements).every(function (k) { return elements[k]; }) && lseat && used.slide && used.turn && used.flip;
      return { elements: elements, need: need, has: has, lseat: lseat, seat: kind, used: used, all: all };
    },

    /* shapes used in a garden, grouped: [{shape, where:[names]}] */
    gardenShapes: function (items) {
      var map = {}, order = [];
      items.forEach(function (it) {
        App.GARDEN[it.type].shapes.forEach(function (sh) {
          if (!map[sh]) { map[sh] = []; order.push(sh); }
          var n = App.GARDEN[it.type].name;
          if (map[sh].indexOf(n) < 0) map[sh].push(n);
        });
      });
      order.sort(function (a, b) { return F()[a].dim - F()[b].dim; });
      return order.map(function (k) { return { shape: k, where: map[k] }; });
    },

    /* ---------- Stage 6: report – learner's property answers ---------- */
    reportFields: function (shape) {
      return F()[shape].dim === 2 ? ['sides', 'corners'] : ['faces', 'edges', 'vertices'];
    },
    reportCheck: function (shape, ans) {
      var fct = F()[shape], wrong = [];
      if (!ans || ans.dim == null) return { ok: false, wrong: ['dim'] };
      if (ans.dim !== fct.dim) return { ok: false, wrong: ['dim'] };
      this.reportFields(shape).forEach(function (fl) { if ((ans[fl] || 0) !== fct[fl]) wrong.push(fl); });
      if (fct.dim === 3 && !!ans.curvedSurface !== fct.curved > 0) wrong.push('curvedSurface');
      return { ok: wrong.length === 0, wrong: wrong };
    },

    /* ---------- completion ---------- */
    complete: function (stageId) {
      var s = App.State.get();
      var idx = App.STAGES.findIndex(function (st) { return st.id === stageId; });
      var first = !s.completed[stageId];
      s.completed[stageId] = true;
      s.unlocked = Math.max(s.unlocked, idx + 1);
      App.State.save();
      if (first) {
        App.Sound.play('win');
        if (App.Progress) App.Progress.celebrate(stageId);
        if (App.Mission) App.Mission.show(stageId);
        if (App.Hints) App.Hints.hide();
      }
      if (App.Nav) App.Nav.refresh();
    },
    allLearningDone: function () {
      var s = App.State.get();
      return App.STAGES.filter(function (st) { return st.inBar; }).every(function (st) { return s.completed[st.id]; });
    }
  };

  /* Two benches (3 x 1) form an L when one lies across and one lies down,
     they touch along an edge without overlapping, and together they cover
     exactly 3 of the 4 corner cells of a 3 x 4 (or 4 x 3) box. */
  function isL(a, b) {
    var A = App.Pose.rectCells(3, 1, a), B = App.Pose.rectCells(3, 1, b);
    if ((A.w === 3) === (B.w === 3)) return false;              // must be perpendicular
    var overlapX = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
    var overlapY = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    if (overlapX > 0 && overlapY > 0) return false;             // overlapping
    var touch = (overlapX > 0 && overlapY === 0) || (overlapY > 0 && overlapX === 0);
    if (!touch) return false;
    var x0 = Math.min(A.x, B.x), y0 = Math.min(A.y, B.y);
    var W = Math.max(A.x + A.w, B.x + B.w) - x0, H = Math.max(A.y + A.h, B.y + B.h) - y0;
    if (!((W === 3 && H === 4) || (W === 4 && H === 3))) return false;
    var corners = [[x0, y0], [x0 + W - 1, y0], [x0, y0 + H - 1], [x0 + W - 1, y0 + H - 1]];
    var inR = function (r, c) { return c[0] >= r.x && c[0] < r.x + r.w && c[1] >= r.y && c[1] < r.y + r.h; };
    var covered = corners.filter(function (c) { return inR(A, c) || inR(B, c); }).length;
    return covered === 3;
  }
  Assess.isL = isL;

  /* which way a bench's backrest points: the plan art has it at the top,
     a mirror (left-right) keeps it there, each quarter turn moves it on. */
  function back(it) { return ['up', 'right', 'down', 'left'][it.rot % 4]; }
  /* row: same direction, in one line, touching end to end */
  function isRow(a, b) {
    var A = App.Pose.rectCells(3, 1, a), B = App.Pose.rectCells(3, 1, b);
    if (back(a) !== back(b)) return false;
    if (A.w === 3) return A.y === B.y && (A.x + 3 === B.x || B.x + 3 === A.x);
    return A.x === B.x && (A.y + 3 === B.y || B.y + 3 === A.y);
  }
  /* facing: parallel, lined up, 1 or 2 empty squares between, backrests outside */
  function isFacing(a, b) {
    var A = App.Pose.rectCells(3, 1, a), B = App.Pose.rectCells(3, 1, b);
    if ((A.w === 3) !== (B.w === 3)) return false;
    var first, second, gap;
    if (A.w === 3) {
      if (A.x !== B.x) return false;
      first = A.y < B.y ? a : b; second = first === a ? b : a; gap = Math.abs(A.y - B.y) - 1;
      return (gap === 1 || gap === 2) && back(first) === 'up' && back(second) === 'down';
    }
    if (A.y !== B.y) return false;
    first = A.x < B.x ? a : b; second = first === a ? b : a; gap = Math.abs(A.x - B.x) - 1;
    return (gap === 1 || gap === 2) && back(first) === 'left' && back(second) === 'right';
  }
  function seatOK(a, b, kind) { return kind === 'row' ? isRow(a, b) : kind === 'face' ? isFacing(a, b) : isL(a, b); }
  Assess.seatOK = seatOK;
  Assess.benchBack = back;

  App.Assess = Assess;
})();
