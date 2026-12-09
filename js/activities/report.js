/* Stage 6 – Garden Report: for every shape in the learner's own garden,
   decide 2D or 3D and set its properties. This is the final check of the
   learning objective, based on the learner's design. */
(function () {
  'use strict';
  var App = window.App;
  var LABEL = { sides: 'Sides', corners: 'Corners', faces: 'Flat faces', edges: 'Edges', vertices: 'Vertices' };
  var el, ctx, results = {};

  function d() { return App.State.data('report'); }
  function shapes() { return App.Assess.gardenShapes(App.State.data('garden').items); }
  function ans(k) { var a = d().answers; if (!a[k]) a[k] = {}; return a[k]; }

  function cardHTML(row) {
    var k = row.shape, a = ans(k), r = results[k];
    var fields = a.dim === 2 ? ['sides', 'corners'] : a.dim === 3 ? ['faces', 'edges', 'vertices'] : [];
    var locked = r && r.ok;
    var steppers = fields.map(function (f) {
      var v = a[f] || 0, bad = r && !r.ok && r.wrong.indexOf(f) >= 0;
      return '<div class="stepper' + (bad ? ' is-bad' : '') + '"><span class="stepper__label">' + LABEL[f] + '</span>' +
        '<button type="button" class="stepper__btn" data-k="' + k + '" data-f="' + f + '" data-d="-1" aria-label="Fewer ' + LABEL[f].toLowerCase() + '"' + (locked ? ' disabled' : '') + '>&minus;</button>' +
        '<output class="stepper__val" aria-live="polite">' + v + '</output>' +
        '<button type="button" class="stepper__btn" data-k="' + k + '" data-f="' + f + '" data-d="1" aria-label="More ' + LABEL[f].toLowerCase() + '"' + (locked ? ' disabled' : '') + '>+</button></div>';
    }).join('');
    var curved = a.dim === 3 ? '<div class="yesno' + (r && !r.ok && r.wrong.indexOf('curvedSurface') >= 0 ? ' is-bad' : '') + '"><span>Curved surface?</span>' +
      '<button type="button" class="seg' + (a.curvedSurface === true ? ' is-on' : '') + '" data-k="' + k + '" data-curved="1"' + (locked ? ' disabled' : '') + ' aria-pressed="' + (a.curvedSurface === true) + '">Yes</button>' +
      '<button type="button" class="seg' + (a.curvedSurface === false ? ' is-on' : '') + '" data-k="' + k + '" data-curved="0"' + (locked ? ' disabled' : '') + ' aria-pressed="' + (a.curvedSurface === false) + '">No</button></div>' : '';
    var msg = '';
    if (r && !r.ok) msg = '<p class="rcard__msg">' + feedbackFor(k, r) + '</p>';
    if (locked) msg = '<p class="rcard__msg rcard__msg--ok">' + App.icon('check') + 'Correct</p>';
    return '<article class="rcard' + (locked ? ' is-ok' : r ? ' is-bad' : '') + '" data-shape="' + k + '">' +
      '<div class="rcard__head">' + App.Shapes.icon(k, 46) + '<div><h3>' + App.FACTS[k].name + '</h3><p class="rcard__where">In my garden: ' + row.where.join(', ') + '</p></div></div>' +
      '<div class="dimpick' + (r && !r.ok && r.wrong.indexOf('dim') >= 0 ? ' is-bad' : '') + '" role="group" aria-label="2D or 3D">' +
        '<button type="button" class="seg' + (a.dim === 2 ? ' is-on' : '') + '" data-k="' + k + '" data-dim="2"' + (locked ? ' disabled' : '') + ' aria-pressed="' + (a.dim === 2) + '">2D flat</button>' +
        '<button type="button" class="seg' + (a.dim === 3 ? ' is-on' : '') + '" data-k="' + k + '" data-dim="3"' + (locked ? ' disabled' : '') + ' aria-pressed="' + (a.dim === 3) + '">3D solid</button>' +
      '</div>' +
      '<div class="rcard__fields">' + steppers + curved + '</div>' + msg + '</article>';
  }
  function feedbackFor(k, r) {
    var w = r.wrong[0];
    if (w === 'dim') return 'Think again: could you hold a ' + App.FACTS[k].name.toLowerCase() + ' in your hand?';
    var tips = {
      sides: 'Count the straight sides once more.', corners: 'Count the corners where two sides meet.',
      faces: 'Count only the flat faces. Remember the faces at the back and bottom.',
      edges: 'An edge is where two faces meet. Count those at the back too.',
      vertices: 'A vertex is a corner or point where edges meet.',
      curvedSurface: 'Does any part of this solid curve round, like a can or a ball?'
    };
    return tips[w];
  }

  function paint() {
    var list = shapes();
    var cards = el.querySelector('.report__cards');
    if (!list.length) {
      cards.innerHTML = '<div class="empty-note"><p>Your garden is empty. Add elements in Design Garden first.</p><button type="button" class="btn btn--secondary" id="goGarden">Back to my garden</button></div>';
      cards.querySelector('#goGarden').addEventListener('click', function () { App.Nav.goId('garden'); });
      return;
    }
    cards.innerHTML = list.map(cardHTML).join('');
    cards.querySelectorAll('[data-dim]').forEach(function (b) {
      b.addEventListener('click', function () { var a = ans(b.dataset.k); a.dim = +b.dataset.dim; delete results[b.dataset.k]; App.State.save(); App.Sound.play('tap'); paint(); ctx.refresh(); });
    });
    cards.querySelectorAll('[data-curved]').forEach(function (b) {
      b.addEventListener('click', function () { ans(b.dataset.k).curvedSurface = b.dataset.curved === '1'; delete results[b.dataset.k]; App.State.save(); App.Sound.play('tap'); paint(); ctx.refresh(); });
    });
    cards.querySelectorAll('.stepper__btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = ans(b.dataset.k), f = b.dataset.f;
        a[f] = Math.max(0, Math.min(20, (a[f] || 0) + (+b.dataset.d)));
        delete results[b.dataset.k];
        App.State.save(); App.Sound.play('tap');
        b.parentNode.querySelector('output').textContent = a[f];
        b.closest('.stepper').classList.remove('is-bad');
        ctx.refresh();
      });
    });
    var moves = App.State.data('garden').counts;
    el.querySelector('.report__moves').innerHTML =
      '<span class="mv-chip is-on">' + App.icon('right') + 'Slides <b>' + moves.slide + '</b></span>' +
      '<span class="mv-chip is-on">' + App.icon('turnCW') + 'Turns <b>' + moves.turn + '</b></span>' +
      '<span class="mv-chip is-on">' + App.icon('flipH') + 'Flips <b>' + moves.flip + '</b></span>';
  }

  /* next guided step on the report */
  function rstep() {
    var list = shapes(), card = function (k, sel) { return function () { var c = el.querySelector('.rcard[data-shape="' + k + '"]'); return c && (c.querySelector(sel) || c); }; };
    if (App.State.get().completed.report) {
      if (left) return { text: 'Report checked! Press Back to return to ' + left.title + ' and finish it, then come back for your certificate.', target: function () { return document.getElementById('btnBack'); } };
      if (left) return { text: 'Report checked! Finish ' + left.title + ' to unlock your certificate.', target: function () { return document.querySelector('.pstep__dot[aria-label="' + left.title + '"]'); } };
      return { text: 'Report checked! Press Finish to receive your certificate.', target: function () { return App.$next(); } };
    }
    if (!list.length) return { text: 'Your garden is empty: go back and add elements first.', target: function () { return el.querySelector('#goGarden'); } };
    var bad = list.filter(function (r) { return results[r.shape] && !results[r.shape].ok; })[0];
    if (bad) {
      var w = results[bad.shape].wrong[0];
      var sel = w === 'dim' ? '.dimpick' : w === 'curvedSurface' ? '.yesno' : '.stepper.is-bad';
      return { text: 'Fix the red ' + App.FACTS[bad.shape].name.toLowerCase() + ' card, then press Check report again.', target: card(bad.shape, sel) };
    }
    var nFilled = list.filter(function (r) { return filled(r.shape); }).length;
    for (var i = 0; i < list.length && nFilled < need(); i++) {
      if (filled(list[i].shape)) continue;
      var k = list[i].shape, a = ans(k), nm = App.FACTS[k].name.toLowerCase();
      if (!a.dim) return { text: 'Card ' + (i + 1) + ' of ' + list.length + ': is the ' + nm + ' flat (2D) or solid (3D)?', target: card(k, '.dimpick') };
      if (a.dim === 3 && a.curvedSurface == null) return { text: 'Card ' + (i + 1) + ' of ' + list.length + ': does the ' + nm + ' have a curved surface?', target: card(k, '.yesno') };
    }
    return { text: 'Set the numbers on your cards with + and −, then press Check report. Any ' + need() + ' right cards pass.', target: function () { return App.$next(); } };
  }

  /* the report passes when any 3 shapes are answered correctly (or all of them if the garden has fewer) */
  function need() { return Math.min(3, shapes().length); }
  function filled(k) { var a = ans(k); return !!(a.dim && (a.dim === 2 || a.curvedSurface != null)); }
  function okCount() { return shapes().filter(function (r) { return results[r.shape] && results[r.shape].ok; }).length; }
  function ready() {
    var list = shapes();
    return list.length > 0 && list.filter(function (r) { return filled(r.shape); }).length >= need();
  }

  function check() {
    var list = shapes().filter(function (r) { return filled(r.shape); }), data = d(), allOk = true;
    App.Assess.attempt('report');
    data.tries = (data.tries || 0) + 1;
    list.forEach(function (row) {
      var r = App.Assess.reportCheck(row.shape, ans(row.shape));
      results[row.shape] = r;
      if (r.ok) App.Assess.award('report:' + row.shape, App.Assess.pointsFor(data.tries - 1, 10));
      else allOk = false;
    });
    data.checked = true;
    App.State.save();
    paint();
    if (okCount() >= need()) {
      App.Sound.play('ok');
      ctx.feedback('');
      App.Assess.complete('report');
    } else if (data.tries >= App.Assess.REVEAL_AFTER) {
      // third wrong check: fill in the correct values on the red cards
      list.forEach(function (row) {
        if (results[row.shape].ok) return;
        var f = App.FACTS[row.shape], a = ans(row.shape);
        a.dim = f.dim;
        App.Assess.reportFields(row.shape).forEach(function (fl) { a[fl] = f[fl]; });
        if (f.dim === 3) a.curvedSurface = f.curved > 0;
        a.revealed = true;
        results[row.shape] = { ok: true, wrong: [], revealed: true };
      });
      App.State.save();
      paint();
      App.Sound.play('tap');
      ctx.feedback('Here are the answers: the cards that were red now show the correct values.', 'info');
      App.Assess.complete('report');
    } else {
      App.Sound.play('bad');
      var left = need() - okCount();
      ctx.feedback('Get ' + left + ' more card' + (left > 1 ? 's' : '') + ' right to pass. Read the tip on each red card.', 'bad');
    }
    ctx.refresh();
  }

  App.Activities.report = {
    mount: function (root, c) {
      el = root; ctx = c; results = {};
      // a completed report shows every card as correct
      if (App.State.get().completed.report) shapes().forEach(function (row) { if (filled(row.shape)) results[row.shape] = App.Assess.reportCheck(row.shape, ans(row.shape)); });
      el.innerHTML =
        '<div class="report">' +
          '<aside class="report__left">' +
            '<div class="report__snap">' + App.Garden.snapshot(App.State.data('garden').items, 22) + '</div>' +
            '<p class="report__sub">Moves I used</p><div class="report__moves"></div>' +
          '</aside>' +
          '<div class="report__cards"></div>' +
        '</div>';
      paint();
    },
    cta: function () {
      if (App.State.get().completed.report) return null;
      return { label: 'Check report', enabled: ready(), action: check };
    },
    progress: function () {
      if (!shapes().length) return 0;
      return Math.min(1, okCount() / need());
    },
    guide: function () { return rstep().text; },
    pointer: function () {
      var snap = JSON.stringify([d().answers, results]);
      return { find: function () { return rstep().target(); }, done: function () { return JSON.stringify([d().answers, results]) !== snap; } };
    },
    hints: function () {
      var list = shapes();
      var bad = list.filter(function (r) { return results[r.shape] && !results[r.shape].ok; })[0];
      var h = ['Look at the small picture on each card: shading and side faces show a 3D solid.'];
      if (bad) h.push(feedbackFor(bad.shape, results[bad.shape]));
      h.push('Unsure about a solid? Think about the Shape Lab: count its flat faces, edges and corners one at a time.');
      return h;
    }
  };
})();
