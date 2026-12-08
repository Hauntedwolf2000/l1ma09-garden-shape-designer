/* Decision screens of the branching brief.
   q = -1: choose 1 of 3 scenarios (problem statements).
   q = 0..6: a design decision with 3 options, asked at the start of
   the stage it changes. A locked-in choice stays for the whole project. */
(function () {
  'use strict';
  var App = window.App;
  var NODE = ['n1', 'n2', 'n3'];
  var el, ctx, sel = null;

  function q() { return App.Activities.decide.q; }
  function Q() { return App.Path.QUESTIONS[q()]; }
  function options() { return q() < 0 ? App.Path.SCENARIOS : Q().options; }
  function locked() { return App.Path.answered(q()); }
  function chosenIndex() { var p = App.State.get().path; return q() < 0 ? p.s : p.q[q()]; }

  /* ---------- option art (all drawn from the project's own shapes) ---------- */
  function plan(type, x, y, cell, rot, flip) {
    var c = App.GARDEN[type], w = c.w * cell, h = c.h * cell, sz = App.Pose.size(c.w, c.h, rot || 0);
    var tr = 'translate(' + (x + sz[0] * cell / 2) + ' ' + (y + sz[1] * cell / 2) + ') rotate(' + (rot || 0) * 90 + ') scale(' + (flip ? -1 : 1) + ' 1) translate(' + (-w / 2) + ' ' + (-h / 2) + ')';
    return '<g transform="' + tr + '">' + App.GARDEN_PLAN(type, w, h) + '</g>';
  }
  function lawn(w, h) { return '<rect width="' + w + '" height="' + h + '" rx="10" fill="#e3f2d3"/>'; }
  function art(i) {
    var W = 220, H = 120, s = '', k = q() < 0 ? 'scenario' : Q().key, o = options()[i], D = App.Shapes.draw;
    switch (k) {
      case 'scenario':
        s = lawn(W, H);
        if (i === 0) s += plan('sandbox', 20, 30, 30) + plan('tree', 100, 20, 30) + plan('tree', 140, 66, 30) + plan('bench', 90, 82, 26);
        if (i === 1) s += plan('pond', 24, 26, 34) + plan('tree', 120, 16, 30) + plan('tree', 170, 16, 30) + plan('bench', 110, 76, 28);
        if (i === 2) s += plan('flowerbed', 14, 18, 26) + plan('flowerbed', 14, 70, 26) + plan('pond', 120, 30, 30) + plan('tree', 184, 70, 26) +
          '<g transform="translate(176 22)"><ellipse cx="-7" cy="0" rx="8" ry="11" fill="#ff8fc0"/><ellipse cx="7" cy="0" rx="8" ry="11" fill="#ffb347"/><rect x="-1.5" y="-10" width="3" height="20" rx="1.5" fill="#410099"/></g>';
        break;
      case 'bed':
        s = lawn(W, H) + plan(o.key, o.key === 'bedRound' ? 70 : 50, 15, o.key === 'bedRound' ? 45 : 40);
        break;
      case 'centre':
        s = lawn(W, H);
        if (o.key === 'lamp') s += D('cylinder', 104, 46, 12, 70, { color: '#55606b' }) + D('sphere', 86, 8, 48, 48, { color: '#ffd23f' });
        else s += D(o.solid, 62, 14, 96, 96, { color: o.key === 'fountain' ? '#a7b1bb' : '#f0c94a' });
        break;
      case 'tile':
        var cells = { L: [[0, 0], [0, 1], [0, 2], [1, 2]], S: [[0, 0], [0, 1], [1, 1], [1, 2]], P: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]] }[o.key];
        s = lawn(W, H);
        cells.forEach(function (c) { s += '<rect x="' + (82 + c[0] * 30) + '" y="' + (14 + c[1] * 30) + '" width="28" height="28" rx="6" fill="#8d5a3b" stroke="#5f3a22" stroke-width="2.5"/>'; });
        break;
      case 'landmark':
        return '<div class="opt__art opt__art--scene">' + App.Build.preview(o.key) + '</div>';
      case 'seat':
        s = lawn(W, H);
        if (o.key === 'L') s += plan('bench', 66, 18, 28) + plan('bench', 66, 46, 28, 1);
        if (o.key === 'row') s += plan('bench', 26, 46, 28) + plan('bench', 110, 46, 28);
        if (o.key === 'face') s += plan('bench', 68, 16, 28) + plan('bench', 68, 76, 28, 2, true) + '<rect x="80" y="50" width="60" height="20" rx="6" fill="#f3d58a" opacity=".8"/>';
        break;
      case 'touch':
        s = lawn(W, H);
        if (o.key === 'path') s += plan('path', 50, 44, 36) + plan('path', 92, 44, 36) + plan('path', 134, 44, 36);
        if (o.key === 'lamp') s += plan('lamp', 60, 40, 40) + plan('lamp', 120, 40, 40);
        if (o.key === 'rocks') s += plan('rocks', 30, 22, 38) + plan('rocks', 116, 22, 38, 1);
        break;
      case 'present':
        if (o.key === 'poster') s = '<rect x="58" y="6" width="104" height="108" rx="6" fill="#fff" stroke="#f6a800" stroke-width="3"/><rect x="58" y="6" width="104" height="26" rx="6" fill="#f6a800"/><rect x="72" y="40" width="76" height="44" rx="4" fill="#dff0cf"/><rect x="72" y="92" width="76" height="6" rx="3" fill="#410099"/><rect x="72" y="102" width="50" height="5" rx="2.5" fill="#c9b8e6"/>';
        if (o.key === 'blueprint') { s = '<rect x="30" y="10" width="160" height="100" rx="6" fill="#1f4e99"/>'; for (var g = 1; g < 8; g++) s += '<line x1="' + (30 + g * 20) + '" y1="10" x2="' + (30 + g * 20) + '" y2="110" stroke="#4a78c2" stroke-width="1"/>'; for (g = 1; g < 5; g++) s += '<line x1="30" y1="' + (10 + g * 20) + '" x2="190" y2="' + (10 + g * 20) + '" stroke="#4a78c2" stroke-width="1"/>'; s += '<rect x="56" y="30" width="60" height="40" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="148" cy="60" r="18" fill="none" stroke="#fff" stroke-width="2.5"/>'; }
        if (o.key === 'brochure') s = '<rect x="28" y="14" width="54" height="92" fill="#fff4e0" stroke="#e2b36a" stroke-width="2"/><rect x="83" y="14" width="54" height="92" fill="#fff" stroke="#e2b36a" stroke-width="2"/><rect x="138" y="14" width="54" height="92" fill="#fff4e0" stroke="#e2b36a" stroke-width="2"/><circle cx="110" cy="44" r="16" fill="#7cb342"/><rect x="92" y="70" width="36" height="5" rx="2.5" fill="#410099"/><rect x="38" y="30" width="34" height="5" rx="2.5" fill="#e2558f"/><rect x="148" y="30" width="34" height="5" rx="2.5" fill="#e2558f"/>';
        break;
    }
    return '<div class="opt__art">' + App.Shapes.wrap(s, W, H) + '</div>';
  }

  function needChips(sc) {
    return sc.need.map(function (r) {
      var name = r.type === 'bed' ? 'Flower bed' : App.GARDEN[r.type].name;
      return '<span class="chip chip--sm">' + name + (r.n > 1 ? ' ×' + r.n : '') + '</span>';
    }).join('');
  }

  function card(o, i) {
    var mine = locked() && chosenIndex() === i, dim = locked() && !mine;
    var body = q() < 0
      ? '<h3 class="opt__title">' + o.title + '</h3><p class="opt__client">Client: ' + o.client + '</p><p class="opt__text">' + o.problem + '</p><div class="opt__need"><span class="opt__need-label">Must include</span>' + needChips(o) + '</div>'
      : '<h3 class="opt__title">' + o.title + '</h3><p class="opt__text">' + o.text + '</p>';
    return '<button type="button" class="opt opt--' + NODE[i] + (q() < 0 ? ' opt--brief' : '') + (sel === i || mine ? ' is-on' : '') + (dim ? ' is-dim' : '') + '" data-i="' + i + '" aria-pressed="' + (sel === i || mine) + '"' + (locked() ? ' disabled' : '') + '>' +
      '<span class="opt__num">' + (i + 1) + '</span>' + art(i) + body + '</button>';
  }

  function paint() {
    var head = q() < 0
      ? { kicker: 'Your design brief', ask: 'Choose the problem you will solve', sub: 'Three clients need a garden. Pick one: your choices from here on make your project unique.' }
      : { kicker: 'Design decision ' + (q() + 1) + ' of 7', ask: Q().ask, sub: 'Each option changes what you do next and what your final project shows. Your choice stays for this project.' };
    if (locked()) head.sub = 'You chose this brief. Your next decisions build on it.';
    el.innerHTML =
      '<div class="decide' + (q() < 0 ? ' decide--brief' : '') + '">' +
        '<div class="decide__head"><p class="decide__kicker">' + head.kicker + '</p><h2 class="decide__ask">' + head.ask + '</h2></div>' +
        '<div class="decide__opts" role="group" aria-label="Options">' + options().map(card).join('') + '</div>' +
      '</div>';
    el.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () { if (locked()) return; sel = +b.dataset.i; App.Sound.play('tap'); paint(); ctx.refresh(); });
    });
  }

  function lockIn() {
    if (sel == null || locked()) return;
    var i = q();
    App.Path.choose(i, sel);
    App.Sound.play('ok');
    sel = null;
    if (i < 0) {
      var s = App.State.get();
      s.completed.brief = true;
      s.unlocked = Math.max(s.unlocked, 2);
      App.State.save();
      App.Nav.go(2);
    } else App.Nav.mount();     // next decision of this stage, or the stage itself
  }

  App.Activities.decide = {
    q: -1,
    mount: function (root, c) { el = root; ctx = c; sel = null; paint(); },
    cta: function () {
      if (locked()) return q() < 0 ? { label: 'Next', enabled: true, action: function () { App.Nav.go(2); } } : null;
      return { label: 'Lock in choice', enabled: sel != null, action: lockIn };
    },
    guide: function () {
      if (locked()) return 'Your brief: ' + App.Path.scenario().title + '. Press Next to start solving it.';
      var what = q() < 0 ? 'problem' : 'option';
      if (sel == null) return (q() < 0 ? 'Read the three problems and tap the one you want to solve.' : 'Decision ' + (q() + 1) + ' of 7: tap the ' + what + ' you want.');
      return 'You picked ' + options()[sel].title + '. Press Lock in choice, or tap another ' + what + '.';
    },
    pointer: function () {
      var snap = sel;
      return {
        find: function () { return sel == null && !locked() ? el.querySelector('.decide__opts') : App.$next(); },
        done: function () { return sel !== snap; }
      };
    },
    hints: function () {
      if (q() < 0) return ['There is no wrong choice. Each brief asks for different garden pieces, so every learner solves a different problem.'];
      return ['There is no wrong choice. Each option leads to a different project.',
        'Read the small text on each card: it tells you what the option changes.'];
    }
  };
})();
