/* Stage 3 – Move Lab: slide, turn and flip the flower-bed tile the learner chose (L, S or P)
   onto its outline. Each puzzle isolates one transformation; the last
   one needs all three. */
(function () {
  'use strict';
  var App = window.App;
  var COLS = 10, ROWS = 6, S = 58;
  /* the three tiles of decision Q3; all fit a 2 x 3 box and none is mirror-symmetric */
  var TILES = {
    L: { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], turnRot: 2, turnBest: 2 },
    S: { cells: [[0, 0], [0, 1], [1, 1], [1, 2]], turnRot: 1, turnBest: 1 },   // a half turn looks the same, so the outline needs a quarter turn
    P: { cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], turnRot: 2, turnBest: 2 }
  };
  var BASE = TILES.L.cells, BW = 2, BH = 3;
  function useTile() {
    var o = App.Path.pick('tile'), t = TILES[o ? o.key : 'L'];
    BASE = t.cells;
    PUZZLES[1].target.rot = t.turnRot; PUZZLES[1].best = t.turnBest;
  }
  var PUZZLES = [
    { name: 'Slide', tools: ['slide'], start: { x: 1, y: 1, rot: 0, flip: false }, target: { x: 6, y: 2, rot: 0, flip: false }, best: 6,
      task: 'Slide the flower bed onto the outline.' },
    { name: 'Turn', tools: ['turn'], start: { x: 4, y: 1, rot: 0, flip: false }, target: { x: 4, y: 1, rot: 2, flip: false }, best: 2,
      task: 'Turn the flower bed until it matches the outline.' },
    { name: 'Flip', tools: ['flip'], start: { x: 4, y: 1, rot: 0, flip: false }, target: { x: 4, y: 1, rot: 0, flip: true }, best: 1,
      task: 'Flip the flower bed to make its mirror image.' },
    { name: 'Mix', tools: ['slide', 'turn', 'flip'], start: { x: 1, y: 1, rot: 0, flip: false }, target: { x: 6, y: 3, rot: 1, flip: true }, best: 9,
      task: 'Use slides, turns and flips to fit the outline.' }
  ];
  /* round 5 – "Name the move": before/after pictures; the learner says which move made the change */
  var QUIZ = [
    { ans: 'slide', before: { x: 1, y: 2, rot: 0, flip: false }, after: { x: 6, y: 1, rot: 0, flip: false } },
    { ans: 'flip', before: { x: 2, y: 1.5, rot: 0, flip: false }, after: { x: 5, y: 1.5, rot: 0, flip: true }, mirror: 4.5 },
    { ans: 'turn', before: { x: 2, y: 1.5, rot: 0, flip: false }, after: { x: 5.5, y: 2, rot: 1, flip: false } }
  ];
  var QUIZ_OK = {
    slide: 'Slide! Same size, same shape, same way round: it only moved to a new place.',
    turn: 'Turn! Same size and shape, but it spun round and now faces a different way.',
    flip: 'Flip! Same size and shape, but now it is a mirror image.'
  };
  var QUIZ_NO = {
    slide: 'A slide only moves it: it would still face the same way. Look at the big flower.',
    turn: 'A turn spins it round, but it never makes a mirror image. Look at the big flower.',
    flip: 'A flip makes a mirror image. Is this one a mirror image? Look at the big flower.'
  };
  var QI = PUZZLES.length;   // the quiz is the step after the four puzzles
  var el, ctx, pose, history = [], log = [];
  function isQuiz() { return d().index === QI; }
  function quiz() { var q = d().quiz; if (!q) q = d().quiz = { i: 0, done: {}, tries: {} }; return q; }
  function quizDone() { var q = d().quiz; return !!q && QUIZ.every(function (x, i) { return q.done[i]; }); }
  function puzzlesDone() { return PUZZLES.every(function (x, i) { return d().solved[i]; }); }
  function maybeComplete() { if (puzzlesDone() && quizDone()) App.Assess.complete('moves'); }
  function quizBoard() {
    var q = QUIZ[quiz().i], g = '<rect width="' + COLS * S + '" height="' + ROWS * S + '" fill="#e6f4d7" rx="10"/>';
    for (var x = 0; x <= COLS; x++) g += '<line x1="' + x * S + '" y1="0" x2="' + x * S + '" y2="' + ROWS * S + '" stroke="#c4e0aa" stroke-width="1.5"/>';
    for (var y = 0; y <= ROWS; y++) g += '<line x1="0" y1="' + y * S + '" x2="' + COLS * S + '" y2="' + y * S + '" stroke="#c4e0aa" stroke-width="1.5"/>';
    if (q.mirror) g += '<line x1="' + q.mirror * S + '" y1="12" x2="' + q.mirror * S + '" y2="' + (ROWS * S - 12) + '" stroke="#2878c8" stroke-width="3" stroke-dasharray="10 8"/>';
    var bc = center(q.before), ac = center(q.after);
    g += '<g opacity=".38" style="transform:' + App.Pose.css(q.before, BW, BH, S) + '">' + art(false) + '</g>';
    g += '<g style="transform:' + App.Pose.css(q.after, BW, BH, S) + '">' + art(false) + '</g>';
    if (q.ans === 'slide') g += '<path d="M' + (bc[0] + 40) + ' ' + bc[1] + 'L' + (ac[0] - 50) + ' ' + ac[1] + '" stroke="#410099" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>';
    var tag = function (cx, y, t, strong) { return '<g><rect x="' + (cx - 40) + '" y="' + (y - 15) + '" width="80" height="28" rx="14" fill="' + (strong ? '#410099' : '#fff') + '" stroke="#410099" stroke-width="2"/><text x="' + cx + '" y="' + (y + 5) + '" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="700" font-size="14" fill="' + (strong ? '#fff' : '#410099') + '">' + t + '</text></g>'; };
    if (q.ans === 'turn') g += '<path d="M' + (bc[0] + 45) + ' ' + (bc[1] - 70) + 'Q' + ((bc[0] + ac[0]) / 2) + ' ' + (bc[1] - 150) + ' ' + (ac[0] - 40) + ' ' + (ac[1] - 70) + '" stroke="#410099" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/><path d="M' + (ac[0] - 40) + ' ' + (ac[1] - 70) + 'l-16 -4 7 14z" fill="#410099"/>';
    var tb = bc[1] - 3 * S / 2 - 18 < 16 ? bc[1] + 3 * S / 2 + 22 : bc[1] - 3 * S / 2 - 18;
    var ta = ac[1] - 3 * S / 2 - 18 < 16 ? ac[1] + 3 * S / 2 + 22 : ac[1] - 3 * S / 2 - 18;
    g += tag(bc[0], tb, 'Before', false) + tag(ac[0], ta, 'After', true);
    return '<svg class="mv-board" viewBox="0 0 ' + COLS * S + ' ' + ROWS * S + '" width="' + COLS * S + '" height="' + ROWS * S + '" role="img" aria-label="The flower bed before (faded) and after a move">' + g + '</svg>';
  }
  function answer(kind) {
    var q = quiz(), i = q.i, item = QUIZ[i];
    if (q.done[i]) return;
    App.Assess.attempt('moves');
    if (kind === item.ans) {
      q.done[i] = { tries: q.tries[i] || 0 }; App.State.save();
      App.Assess.award('moves:name' + i, (q.tries[i] || 0) === 0 ? 10 : 5);
      App.Sound.play('ok');
      ctx.feedback(QUIZ_OK[item.ans], 'ok');
      maybeComplete();
    } else {
      q.tries[i] = (q.tries[i] || 0) + 1; App.State.save();
      if (q.tries[i] >= App.Assess.REVEAL_AFTER) {
        q.done[i] = { tries: q.tries[i], revealed: true }; App.State.save();
        App.Sound.play('tap');
        ctx.feedback('Here is the answer: it is a ' + item.ans + '. ' + QUIZ_OK[item.ans].replace(/^[A-Za-z]+! /, ''), 'info');
        maybeComplete();
      } else {
        App.Sound.play('bad');
        ctx.feedback(QUIZ_NO[kind] + (q.tries[i] === App.Assess.REVEAL_AFTER - 1 ? ' One more try, then I will show you.' : ''), 'bad');
      }
    }
    paint(); ctx.refresh();
  }

  function d() { return App.State.data('moves'); }
  function P() { return PUZZLES[d().index]; }
  function clone(p) { return { x: p.x, y: p.y, rot: p.rot, flip: p.flip }; }
  function center(p) { var sz = App.Pose.size(BW, BH, p.rot); return [(p.x + sz[0] / 2) * S, (p.y + sz[1] / 2) * S]; }
  function clamp(p) {
    var sz = App.Pose.size(BW, BH, p.rot);
    p.x = Math.max(0, Math.min(COLS - sz[0], p.x));
    p.y = Math.max(0, Math.min(ROWS - sz[1], p.y));
    return p;
  }

  function art(ghost) {
    var s = '';
    BASE.forEach(function (c, i) {
      var x = c[0] * S, y = c[1] * S;
      if (ghost) s += '<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (S - 6) + '" height="' + (S - 6) + '" rx="8" fill="rgba(65,0,153,.07)" stroke="#410099" stroke-width="2.5" stroke-dasharray="8 6"/>';
      else {
        s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (S - 4) + '" height="' + (S - 4) + '" rx="8" fill="#8d5a3b" stroke="#5f3a22" stroke-width="3"/>';
        s += '<circle cx="' + (x + S * .3) + '" cy="' + (y + S * .35) + '" r="5" fill="#7cb342"/><circle cx="' + (x + S * .68) + '" cy="' + (y + S * .66) + '" r="5" fill="#7cb342"/>';
      }
      if (i === BASE.length - 1) s += flower(x + S / 2, y + S / 2, ghost);          // the foot holds a big flower
      if (i === 0) s += '<circle cx="' + (x + S / 2) + '" cy="' + (y + S / 2) + '" r="7" fill="' + (ghost ? 'none' : '#ffd23f') + '" stroke="' + (ghost ? '#410099' : '#b8860b') + '" stroke-width="2"' + (ghost ? ' stroke-dasharray="3 3"' : '') + '/>';
    });
    return s;
  }
  function flower(cx, cy, ghost) {
    var s = '', i;
    for (i = 0; i < 5; i++) {
      var a = i * 2 * Math.PI / 5;
      s += '<circle cx="' + (cx + Math.cos(a) * 10) + '" cy="' + (cy + Math.sin(a) * 10) + '" r="8" fill="' + (ghost ? 'none' : '#ff6fa8') + '" stroke="' + (ghost ? '#410099' : '#fff') + '" stroke-width="2"' + (ghost ? ' stroke-dasharray="3 3"' : '') + '/>';
    }
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + (ghost ? 'none' : '#ffd23f') + '" stroke="' + (ghost ? '#410099' : '#fff') + '" stroke-width="2"/>';
  }

  function board() {
    var g = '<rect width="' + COLS * S + '" height="' + ROWS * S + '" fill="#e6f4d7" rx="10"/>';
    for (var x = 0; x <= COLS; x++) g += '<line x1="' + x * S + '" y1="0" x2="' + x * S + '" y2="' + ROWS * S + '" stroke="#c4e0aa" stroke-width="1.5"/>';
    for (var y = 0; y <= ROWS; y++) g += '<line x1="0" y1="' + y * S + '" x2="' + COLS * S + '" y2="' + y * S + '" stroke="#c4e0aa" stroke-width="1.5"/>';
    g += '<g class="mv-target" style="transform:' + App.Pose.css(P().target, BW, BH, S) + '">' + art(true) + '</g>';
    g += '<g class="mv-anim"><g class="mv-piece" style="transform:' + App.Pose.css(pose, BW, BH, S) + '">' + art(false) + '</g></g>';
    return '<svg class="mv-board" viewBox="0 0 ' + COLS * S + ' ' + ROWS * S + '" width="' + COLS * S + '" height="' + ROWS * S + '" role="img" aria-label="Grid with the flower bed and its outline">' + g + '</svg>';
  }

  function apply(op, auto) {
    if (isQuiz()) return;
    var pz = P(), data = d();
    if (data.solved[data.index]) { ctx.feedback('Solved! Move on to the next puzzle.', 'info'); return; }
    if (revealing && !auto) return;
    var kind = op.indexOf('slide') === 0 ? 'slide' : op.indexOf('turn') === 0 ? 'turn' : 'flip';
    if (pz.tools.indexOf(kind) < 0) return;
    var old = clone(pose), np = clone(pose), oc = center(old), from;
    if (kind === 'slide') {
      var dx = { slideL: -1, slideR: 1 }[op] || 0, dy = { slideU: -1, slideD: 1 }[op] || 0;
      np.x += dx; np.y += dy;
      var sz = App.Pose.size(BW, BH, np.rot);
      if (np.x < 0 || np.y < 0 || np.x + sz[0] > COLS || np.y + sz[1] > ROWS) {
        App.Sound.play('bad'); App.Anim.shake(el.querySelector('.mv-board')); ctx.feedback('That slide would push it off the grid.', 'info'); return;
      }
    } else if (op === 'turnCW') App.Pose.turn(np, 1);
    else if (op === 'turnCCW') App.Pose.turn(np, -1);
    else if (op === 'flipH') App.Pose.flipH(np);
    else if (op === 'flipV') App.Pose.flipV(np);
    clamp(np);
    history.push(old);
    pose = np;
    log.push(op);
    data.poses[data.index] = clone(pose); App.State.save();
    var nc = center(pose);
    from = 'translate(' + (oc[0] - nc[0]) + 'px,' + (oc[1] - nc[1]) + 'px)';
    if (op === 'turnCW') from += ' rotate(-90deg)';
    if (op === 'turnCCW') from += ' rotate(90deg)';
    if (op === 'flipH') from += ' scale(-1,1)';
    if (op === 'flipV') from += ' scale(1,-1)';
    App.Sound.play('move');
    paint();
    App.Anim.from(el.querySelector('.mv-anim'), from, nc[0], nc[1]);
  }

  function undo() {
    if (!history.length || d().solved[d().index]) return;
    pose = history.pop(); log.pop();
    d().poses[d().index] = clone(pose); App.State.save();
    App.Sound.play('tap'); paint();
  }
  function resetPuzzle() {
    if (d().solved[d().index]) return;
    pose = clone(P().start); history = []; log = [];
    delete d().poses[d().index]; App.State.save();
    App.Sound.play('tap'); paint(); ctx.feedback('');
  }

  function check() {
    var data = d(), pz = P();
    if (data.solved[data.index]) return;
    App.Assess.attempt('moves');
    var r = App.Assess.movesDiagnose(pose, pz.target, BASE);
    if (r === 'match') {
      var n = log.length;
      data.solved[data.index] = { moves: n };
      App.State.save();
      var pts = App.Assess.award('moves:' + data.index, n <= pz.best ? 15 : 10);
      App.Sound.play('ok');
      ctx.feedback('It fits! ' + summary() + (n <= pz.best ? ' Fewest moves possible!' : ''), 'ok');
      void pts;
      maybeComplete();
    } else {
      data.tries = data.tries || {};
      data.tries[data.index] = (data.tries[data.index] || 0) + 1;
      App.State.save();
      if (data.tries[data.index] >= App.Assess.REVEAL_AFTER) { showAnswer(); return; }
      App.Sound.play('bad');
      var msg = {
        slide: 'It is facing the right way. Now slide it onto the outline.',
        flip: 'Look closely: it is a mirror image of the outline. A turn alone cannot fix that.',
        turn: 'It is pointing a different way. Try turning it.'
      }[r];
      if (pz.tools.indexOf(r) < 0) msg = 'Keep going: it does not match the outline yet.';
      ctx.feedback(msg, 'bad');
    }
    paint(); ctx.refresh();
  }
  /* third wrong check: work out the shortest set of moves and play it */
  var revealing = false;
  function step(p, op) {
    var np = clone(p);
    if (op.indexOf('slide') === 0) {
      np.x += { slideL: -1, slideR: 1 }[op] || 0; np.y += { slideU: -1, slideD: 1 }[op] || 0;
      var sz = App.Pose.size(BW, BH, np.rot);
      if (np.x < 0 || np.y < 0 || np.x + sz[0] > COLS || np.y + sz[1] > ROWS) return null;
      return np;
    }
    if (op === 'turnCW') App.Pose.turn(np, 1); else if (op === 'turnCCW') App.Pose.turn(np, -1);
    else if (op === 'flipH') App.Pose.flipH(np); else App.Pose.flipV(np);
    return clamp(np);
  }
  function solution() {
    var pz = P(), ops = [];
    if (pz.tools.indexOf('slide') >= 0) ops.push('slideL', 'slideR', 'slideU', 'slideD');
    if (pz.tools.indexOf('turn') >= 0) ops.push('turnCW', 'turnCCW');
    if (pz.tools.indexOf('flip') >= 0) ops.push('flipH', 'flipV');
    var key = function (p) { return [p.x, p.y, p.rot, p.flip].join(); };
    var seen = {}, queue = [{ p: clone(pose), path: [] }];
    seen[key(pose)] = true;
    while (queue.length) {
      var n = queue.shift();
      if (App.Assess.movesDiagnose(n.p, pz.target, BASE) === 'match') return n.path;
      for (var i = 0; i < ops.length; i++) {
        var q = step(n.p, ops[i]);
        if (!q || seen[key(q)]) continue;
        seen[key(q)] = true;
        queue.push({ p: q, path: n.path.concat(ops[i]) });
      }
    }
    return [];
  }
  function showAnswer() {
    var data = d(), idx = data.index, seq = solution();
    revealing = true;
    ctx.feedback('Watch: here is the answer, one move at a time.', 'info');
    ctx.refresh();
    var i = 0;
    (function next() {
      if (!el || d().index !== idx) { revealing = false; return; }
      if (i < seq.length) { apply(seq[i++], true); setTimeout(next, App.Anim.reduced() ? 120 : 520); return; }
      revealing = false;
      data.solved[idx] = { moves: log.length, revealed: true };
      App.State.save();
      var c = { slide: 0, turn: 0, flip: 0 };
      seq.forEach(function (op) { c[op.indexOf('slide') === 0 ? 'slide' : op.indexOf('turn') === 0 ? 'turn' : 'flip']++; });
      var parts = [];
      if (c.flip) parts.push(c.flip + ' flip' + (c.flip > 1 ? 's' : ''));
      if (c.turn) parts.push(c.turn + ' turn' + (c.turn > 1 ? 's' : ''));
      if (c.slide) parts.push(c.slide + ' slide' + (c.slide > 1 ? 's' : ''));
      ctx.feedback('That is the answer: ' + parts.join(', ') + '. Try the next puzzle yourself!', 'info');
      maybeComplete();
      paint(); ctx.refresh();
    })();
  }
  function summary() {
    var c = { slide: 0, turn: 0, flip: 0 };
    log.forEach(function (op) { c[op.indexOf('slide') === 0 ? 'slide' : op.indexOf('turn') === 0 ? 'turn' : 'flip']++; });
    var parts = [];
    if (c.slide) parts.push(c.slide + ' slide' + (c.slide > 1 ? 's' : ''));
    if (c.turn) parts.push(c.turn + ' turn' + (c.turn > 1 ? 's' : ''));
    if (c.flip) parts.push(c.flip + ' flip' + (c.flip > 1 ? 's' : ''));
    return parts.length ? 'You used ' + parts.join(', ') + '.' : '';
  }

  function go(i) {
    var data = d();
    if (i < 0 || i > QI) return;
    if (i > 0 && !data.solved[i - 1] && !data.solved[i]) { if (pose) return; i = 0; }   // locked puzzle: start at the first one
    data.index = i; App.State.save();
    if (i === QI) { pose = pose || clone(PUZZLES[0].start); history = []; log = []; ctx.feedback(''); paint(); ctx.refresh(); return; }
    pose = clone(data.poses[i] || PUZZLES[i].start);
    if (data.solved[i]) pose = clone(PUZZLES[i].target);
    history = []; log = [];
    ctx.feedback('');
    paint(); ctx.refresh();
  }

  var LOGICON = { slideL: 'left', slideR: 'right', slideU: 'up', slideD: 'down', turnCW: 'turnCW', turnCCW: 'turnCCW', flipH: 'flipH', flipV: 'flipV' };

  function paint() {
    var data = d();
    el.querySelector('.moves').classList.toggle('is-quiz', isQuiz());
    el.querySelectorAll('.pz-dot').forEach(function (b, i) {
      b.classList.toggle('is-active', i === data.index);
      b.classList.toggle('is-done', i === QI ? quizDone() : !!data.solved[i]);
      b.disabled = i > 0 && !data.solved[i - 1] && !data.solved[i];
      b.setAttribute('aria-pressed', i === data.index ? 'true' : 'false');
    });
    if (isQuiz()) {
      var q = quiz(), item = QUIZ[q.i], done = q.done[q.i];
      el.querySelector('.mv-board-wrap').innerHTML = quizBoard();
      el.querySelector('.mv-board-wrap').classList.toggle('is-solved', !!done);
      el.querySelector('.mv-qnum').textContent = 'Picture ' + (q.i + 1) + ' of ' + QUIZ.length;
      el.querySelectorAll('[data-ans]').forEach(function (b) {
        b.disabled = !!done;
        b.classList.toggle('is-right', !!done && b.dataset.ans === item.ans);
      });
      return;
    }
    var pz = P(), solved = !!data.solved[data.index];
    el.querySelector('.mv-board-wrap').innerHTML = board();
    el.querySelector('.mv-board-wrap').classList.toggle('is-solved', solved);
    el.querySelectorAll('[data-tool]').forEach(function (g) {
      var on = pz.tools.indexOf(g.dataset.tool) >= 0;
      g.classList.toggle('is-off', !on);
      g.querySelectorAll('button').forEach(function (b) { b.disabled = !on || solved; });
    });
    var logEl = el.querySelector('.mv-log');
    logEl.innerHTML = log.length ? log.map(function (op) { return '<span class="mv-log__item">' + App.icon(LOGICON[op]) + '</span>'; }).join('') : '<span class="muted">Your moves appear here</span>';
    el.querySelector('.mv-count').textContent = solved ? data.solved[data.index].moves : log.length;
    el.querySelector('#mvUndo').disabled = solved || !history.length;
    el.querySelector('#mvReset').disabled = solved;
  }

  App.Activities.moves = {
    mount: function (root, c) {
      el = root; ctx = c; pose = null;
      useTile();
      var dots = PUZZLES.map(function (p, i) { return '<button type="button" class="pz-dot" data-i="' + i + '">' + (i + 1) + '<span>' + p.name + '</span></button>'; }).join('') +
        '<button type="button" class="pz-dot" data-i="' + QI + '">' + (QI + 1) + '<span>Name it</span></button>';
      el.innerHTML =
        '<div class="moves">' +
          '<div class="mv-left"><div class="mv-board-wrap"></div></div>' +
          '<aside class="mv-panel">' +
            '<div class="pz-dots" role="group" aria-label="Puzzles">' + dots + '</div>' +
            '<div class="tool-group" data-tool="slide"><span class="tool-group__label">Slide</span><div class="dpad">' +
              '<button type="button" class="icon-btn icon-btn--tool dpad__u" data-op="slideU" aria-label="Slide up" data-tip="Slide up">' + App.icon('up') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--tool dpad__l" data-op="slideL" aria-label="Slide left" data-tip="Slide left">' + App.icon('left') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--tool dpad__r" data-op="slideR" aria-label="Slide right" data-tip="Slide right">' + App.icon('right') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--tool dpad__d" data-op="slideD" aria-label="Slide down" data-tip="Slide down">' + App.icon('down') + '</button>' +
            '</div></div>' +
            '<div class="tool-row">' +
              '<div class="tool-group" data-tool="turn"><span class="tool-group__label">Turn</span><div class="tool-pair">' +
                '<button type="button" class="icon-btn icon-btn--tool" data-op="turnCCW" aria-label="Quarter turn anticlockwise" data-tip="Turn anticlockwise">' + App.icon('turnCCW') + '</button>' +
                '<button type="button" class="icon-btn icon-btn--tool" data-op="turnCW" aria-label="Quarter turn clockwise" data-tip="Turn clockwise">' + App.icon('turnCW') + '</button>' +
              '</div></div>' +
              '<div class="tool-group" data-tool="flip"><span class="tool-group__label">Flip</span><div class="tool-pair">' +
                '<button type="button" class="icon-btn icon-btn--tool" data-op="flipH" aria-label="Flip left to right" data-tip="Flip left-right">' + App.icon('flipH') + '</button>' +
                '<button type="button" class="icon-btn icon-btn--tool" data-op="flipV" aria-label="Flip top to bottom" data-tip="Flip top-bottom">' + App.icon('flipV') + '</button>' +
              '</div></div>' +
            '</div>' +
            '<div class="mv-logbox"><div class="mv-logbox__head"><span>Moves</span><b class="mv-count">0</b>' +
              '<button type="button" class="icon-btn icon-btn--soft icon-btn--sm" id="mvUndo" aria-label="Undo last move" data-tip="Undo">' + App.icon('undo') + '</button>' +
              '<button type="button" class="icon-btn icon-btn--soft icon-btn--sm" id="mvReset" aria-label="Reset this puzzle" data-tip="Reset puzzle">' + App.icon('reset') + '</button>' +
            '</div><div class="mv-log" aria-live="polite"></div></div>' +
            '<div class="mv-quiz" role="group" aria-label="Which move was it?"><p class="mv-quiz__q">Which move changed the flower bed?</p><p class="mv-qnum"></p>' +
              '<button type="button" class="mv-ans" data-ans="slide">' + App.icon('right') + 'Slide</button>' +
              '<button type="button" class="mv-ans" data-ans="turn">' + App.icon('turnCW') + 'Turn</button>' +
              '<button type="button" class="mv-ans" data-ans="flip">' + App.icon('flipH') + 'Flip</button>' +
            '</div>' +
          '</aside>' +
        '</div>';
      el.querySelectorAll('[data-op]').forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.op); }); });
      el.querySelectorAll('.pz-dot').forEach(function (b) { b.addEventListener('click', function () { App.Sound.play('tap'); go(+b.dataset.i); }); });
      el.querySelectorAll('[data-ans]').forEach(function (b) { b.addEventListener('click', function () { answer(b.dataset.ans); }); });
      el.querySelector('#mvUndo').addEventListener('click', undo);
      el.querySelector('#mvReset').addEventListener('click', resetPuzzle);
      el.addEventListener('keydown', keys);
      go(d().index);
    },
    unmount: function () { if (el) el.removeEventListener('keydown', keys); },
    progress: function () { var s = d().solved, q = d().quiz, n = q ? Object.keys(q.done).length : 0; return (Object.keys(s).length + n / QUIZ.length) / (PUZZLES.length + 1); },
    cta: function () {
      var data = d();
      if (isQuiz()) {
        var q = quiz();
        if (q.done[q.i] && q.i < QUIZ.length - 1) return { label: 'Next picture', enabled: true, action: function () { App.Sound.play('tap'); q.i++; App.State.save(); ctx.feedback(''); paint(); ctx.refresh(); } };
        return null;
      }
      if (revealing) return { label: 'Check fit', enabled: false, action: function () {} };
      if (!data.solved[data.index]) return { label: 'Check fit', enabled: true, action: check };
      if (data.index < PUZZLES.length - 1) return { label: 'Next puzzle', enabled: true, action: function () { App.Sound.play('tap'); go(data.index + 1); } };
      if (!quizDone()) return { label: 'Name the moves', enabled: true, action: function () { App.Sound.play('tap'); go(QI); } };
      return null;
    },
    guide: function () {
      var data = d(), i = data.index, last = i === PUZZLES.length - 1;
      if (isQuiz()) {
        var q = quiz();
        if (quizDone()) return 'Press Next to start building with solids.';
        if (q.done[q.i]) return 'Press Next picture.';
        return 'Picture ' + (q.i + 1) + ' of ' + QUIZ.length + ': was the flower bed slid, turned or flipped?';
      }
      if (data.solved[i]) return last ? (quizDone() ? 'Press Next to start building with solids.' : 'Press Name the moves for the last round.') : 'Press Next puzzle to try puzzle ' + (i + 2) + '.';
      if (App.Assess.movesDiagnose(pose, P().target, BASE) === 'match') return 'It matches the outline. Press Check fit.';
      return 'Puzzle ' + (i + 1) + ' of ' + PUZZLES.length + ': ' + P().task;
    },
    pointer: function () {
      var snap = JSON.stringify([d().index, pose, d().solved, d().quiz]);
      return {
        find: function () { if (isQuiz()) { var q = quiz(); return q.done[q.i] ? App.$next() : el.querySelector('.mv-quiz'); } return nextTarget(); },
        done: function () { return JSON.stringify([d().index, pose, d().solved, d().quiz]) !== snap; }
      };
    },
    hints: function () {
      if (isQuiz()) return ['Compare the faded bed (before) with the bright one (after).', 'Same way round but in a new place: slide. Spun round: turn. A mirror image: flip.'];
      var pz = P(), r = App.Assess.movesDiagnose(pose, pz.target, BASE);
      var base = {
        Slide: ['Count the squares: how far right and how far down is the outline?', 'Line up the big pink flower with the dashed flower in the outline.'],
        Turn: ['Each quarter turn spins the bed a quarter of the way round.', 'Watch the big flower: in the outline it points to the other side. Two quarter turns make a half turn.'],
        Flip: ['A flip makes a mirror image, like looking in a mirror.', 'Use the flip that swaps left and right. The flower moves to the other side.'],
        Mix: ['Get the direction right first with flips and turns, then slide it into place.', 'The outline is a mirror image, so you need one flip. Then one quarter turn.']
      }[pz.name];
      void r;
      return base;
    }
  };

  /* the single move that brings the bed closer to the outline */
  function nextTarget() {
    var data = d(), pz = P();
    if (data.solved[data.index]) return data.index < PUZZLES.length - 1 ? App.$next() : App.$next();
    var r = App.Assess.movesDiagnose(pose, pz.target, BASE), op;
    if (r === 'match') return App.$next();
    var orient = function (p) { return App.Pose.key(App.Pose.cells(BASE, { x: 0, y: 0, rot: p.rot, flip: p.flip })); };
    var goal = orient(pz.target);
    if (r === 'slide' || (pz.tools.indexOf(r) < 0 && pz.tools.length === 1 && pz.tools[0] === 'slide')) {
      op = pose.x < pz.target.x ? 'slideR' : pose.x > pz.target.x ? 'slideL' : pose.y < pz.target.y ? 'slideD' : 'slideU';
    } else if (r === 'flip' || pz.tools.indexOf('turn') < 0) {
      op = orient(App.Pose.flipV(clone(pose))) === goal ? 'flipV' : 'flipH';
    } else {
      op = orient(App.Pose.turn(clone(pose), -1)) === goal ? 'turnCCW' : 'turnCW';
    }
    return el.querySelector('[data-op="' + op + '"]');
  }

  function keys(e) {
    if (e.target.closest('input') || isQuiz()) return;
    var map = { ArrowLeft: 'slideL', ArrowRight: 'slideR', ArrowUp: 'slideU', ArrowDown: 'slideD', r: 'turnCW', R: 'turnCCW', f: 'flipH', v: 'flipV' };
    if (map[e.key] && !e.target.closest('.pz-dot')) { e.preventDefault(); apply(map[e.key]); }
  }
})();
