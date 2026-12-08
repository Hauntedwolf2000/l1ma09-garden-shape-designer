/* Stage 5 – Design Garden: the learner places 2D and 3D garden elements,
   slides, turns and flips them, builds the seating their brief asks for and
   views the garden as a flat plan or in 3D. */
(function () {
  'use strict';
  var App = window.App;
  var COLS = 14, ROWS = 9, S = 44;
  var TURN_SAME = ['bedRound', 'pond', 'path', 'tree', 'sandbox', 'fountain', 'statue', 'lamp']; // look the same after a quarter turn
  var FLIP_DIFF = ['bench', 'rocks', 'bedTri'];                                              // only these change when flipped
  var EXTRAS = ['pond', 'path', 'rocks', 'tree', 'bench', 'sandbox', 'fountain', 'statue', 'lamp'];
  function order() { return [App.Path.bedType()].concat(EXTRAS); }
  var el, ctx, selectedId = null, scene3d = null;
  function is3d() { return g().view === '3d' && !!scene3d; }
  /* the element's on-screen node: the plan tile, or its anchor box over the 3D scene */
  function node(id) { return el.querySelector(is3d() ? '.g3d__anchor[data-id="' + id + '"]' : '.g-item[data-id="' + id + '"]'); }
  function sync3d() { if (scene3d) scene3d.update(g().items, selectedId); }

  function g() { return App.State.data('garden'); }
  function item(id) { return g().items.filter(function (i) { return i.id === id; })[0]; }
  function foot(it) { var c = App.GARDEN[it.type]; return App.Pose.rectCells(c.w, c.h, it); }
  function fits(it, ignoreId) {
    var r = foot(it);
    if (r.x < 0 || r.y < 0 || r.x + r.w > COLS || r.y + r.h > ROWS) return false;
    return g().items.every(function (o) {
      if (o.id === ignoreId || o.id === it.id) return true;
      var q = foot(o);
      return r.x >= q.x + q.w || q.x >= r.x + r.w || r.y >= q.y + q.h || q.y >= r.y + r.h;
    });
  }
  /* ---------- seat guidance: search for a reachable seat arrangement ---------- */
  var MOVES = [['slideR', 1, 0], ['slideL', -1, 0], ['slideD', 0, 1], ['slideU', 0, -1]];
  function apart(r, q) { return r.x >= q.x + q.w || q.x >= r.x + r.w || r.y >= q.y + q.h || q.y >= r.y + r.h; }
  /* like fits(), but only the listed items count as obstacles */
  function fitsAmong(it, ids) {
    var r = foot(it);
    if (r.x < 0 || r.y < 0 || r.x + r.w > COLS || r.y + r.h > ROWS) return false;
    return g().items.every(function (o) { return o.id === it.id || ids.indexOf(o.id) < 0 || apart(r, foot(o)); });
  }
  function flipOpFor(b) { return b.rot % 2 === 0 ? 'flipV' : 'flipH'; }   // the flip that moves the backrest
  /* first op that brings bench M into the chosen seat with bench O.
     Tries M as it is, then (row/facing) M flipped. loose = ignore other elements. */
  function seatSearch(M, O, kind, flipped, loose) {
    var t0 = { id: M.id, type: M.type, x: M.x, y: M.y, rot: M.rot, flip: M.flip };
    if (flipped) { if (kind === 'L') return null; App.Pose[flipOpFor(M)](t0); }
    var ok = function (t) { return loose ? fitsAmong(t, [O.id]) : fits(t); };
    if (!ok(t0)) return null;
    var key = function (x, y) { return x + ',' + y; }, seen = {}, queue = [{ x: t0.x, y: t0.y, op: null, prev: null }];
    seen[key(t0.x, t0.y)] = true;
    while (queue.length) {
      var p = queue.shift(), t = { id: M.id, type: M.type, x: p.x, y: p.y, rot: t0.rot, flip: t0.flip };
      if ((p.op || flipped) && App.Assess.seatOK(O, t, kind)) {
        var path = [];
        for (var q = p; q; q = q.prev) path.unshift({ id: M.id, type: M.type, x: q.x, y: q.y, rot: t0.rot, flip: t0.flip });
        return { mover: M, op: flipped ? flipOpFor(M) : p.op, goal: t, path: path, flipped: flipped };
      }
      for (var m = 0; m < MOVES.length; m++) {
        var n = { id: M.id, type: M.type, x: p.x + MOVES[m][1], y: p.y + MOVES[m][2], rot: t0.rot, flip: t0.flip };
        if (seen[key(n.x, n.y)] || !ok(n)) continue;
        seen[key(n.x, n.y)] = true;
        queue.push({ x: n.x, y: n.y, op: p.op || MOVES[m][0], prev: p });
      }
    }
    return null;
  }
  /* the next seat move: which bench, which op; or which element is in the way */
  function seatPlan(A, B, kind) {
    var tries = [[B, A, false], [A, B, false], [B, A, true], [A, B, true]], i, r;
    for (i = 0; i < tries.length; i++) { r = seatSearch(tries[i][0], tries[i][1], kind, tries[i][2], false); if (r) return r; }
    for (i = 0; i < tries.length; i++) {
      r = seatSearch(tries[i][0], tries[i][1], kind, tries[i][2], true);
      if (!r) continue;
      // the element sitting on the seat squares, or else the first one in the way along the route
      var spots = [r.goal].concat(r.path.slice(1).reverse()), block = null, at = null;
      for (var k = 0; k < spots.length && !block; k++) {
        var sf = foot(spots[k]);
        block = g().items.filter(function (o) { return o.id !== r.mover.id && o.type !== 'bench' && !apart(sf, foot(o)); })[0];
        at = spots[k];
      }
      if (block) return { blocker: block, goal: at, route: spots };
    }
    return null;
  }
  /* would a quarter turn fit where the element stands? (same rule as op()) */
  function canTurn(it) {
    var nx = { id: it.id, type: it.type, x: it.x, y: it.y, rot: it.rot, flip: it.flip };
    App.Pose.turn(nx, 1);
    var r = foot(nx);
    nx.x = Math.max(0, Math.min(COLS - r.w, nx.x)); nx.y = Math.max(0, Math.min(ROWS - r.h, nx.y));
    return fits(nx, it.id);
  }
  /* first slide towards a spot where the element has room to turn */
  function turnRoute(it) {
    var key = function (x, y) { return x + ',' + y; }, seen = {}, queue = [{ x: it.x, y: it.y, op: null }];
    seen[key(it.x, it.y)] = true;
    while (queue.length) {
      var p = queue.shift(), t = { id: it.id, type: it.type, x: p.x, y: p.y, rot: it.rot, flip: it.flip };
      if (p.op && canTurn(t)) return p.op;
      for (var m = 0; m < MOVES.length; m++) {
        var n = { id: it.id, type: it.type, x: p.x + MOVES[m][1], y: p.y + MOVES[m][2], rot: it.rot, flip: it.flip };
        if (seen[key(n.x, n.y)] || !fits(n)) continue;
        seen[key(n.x, n.y)] = true;
        queue.push({ x: n.x, y: n.y, op: p.op || MOVES[m][0] });
      }
    }
    return null;
  }
  /* first slide that moves an element off the planned seat squares */
  function clearOp(it, goal, route) {
    var away = function (t) { var f = foot(t); return (route || [goal]).every(function (sp) { return apart(f, foot(sp)); }); };
    var r = clearSearch(it, away);
    return r || (route ? clearOp(it, goal, null) : null);
  }
  function clearSearch(it, away) {
    var key = function (x, y) { return x + ',' + y; }, seen = {}, queue = [{ x: it.x, y: it.y, op: null }];
    seen[key(it.x, it.y)] = true;
    while (queue.length) {
      var p = queue.shift(), t = { id: it.id, type: it.type, x: p.x, y: p.y, rot: it.rot, flip: it.flip };
      if (p.op && away(t)) return p.op;
      for (var m = 0; m < MOVES.length; m++) {
        var n = { id: it.id, type: it.type, x: p.x + MOVES[m][1], y: p.y + MOVES[m][2], rot: it.rot, flip: it.flip };
        if (seen[key(n.x, n.y)] || !fits(n)) continue;
        seen[key(n.x, n.y)] = true;
        queue.push({ x: n.x, y: n.y, op: p.op || MOVES[m][0] });
      }
    }
    return null;
  }
  /* a free spot for a new element: near the centre, but with a clear square
     around it where possible, so elements keep room to slide and turn */
  function freeSpot(type) {
    var c = App.GARDEN[type], best = null, bd = 1e9;
    for (var y = 0; y <= ROWS - c.h; y++) for (var x = 0; x <= COLS - c.w; x++) {
      var t = { id: -1, type: type, x: x, y: y, rot: 0, flip: false };
      if (!fits(t)) continue;
      var dd = Math.hypot(x + c.w / 2 - COLS / 2, y + c.h / 2 - ROWS / 2);
      if (!roomy(t)) dd += 100;
      if (dd < bd) { bd = dd; best = t; }
    }
    return best;
  }
  function roomy(t) {
    var r = foot(t), m = { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 };
    return g().items.every(function (o) { return apart(m, foot(o)); });
  }

  /* ---------- rendering ---------- */
  function itemHTML(it) {
    var c = App.GARDEN[it.type];
    var css = App.Pose.css({ x: 0, y: 0, rot: it.rot, flip: it.flip }, c.w, c.h, S);
    var plan = '<svg viewBox="0 0 ' + c.w * S + ' ' + c.h * S + '" width="' + c.w * S + '" height="' + c.h * S + '">' + App.GARDEN_PLAN(it.type, c.w * S, c.h * S) + '</svg>';
    return '<div class="g-plan" style="width:' + c.w * S + 'px;height:' + c.h * S + 'px;transform:' + css + '">' + plan + '</div>';
  }
  function paintBoard() {
    var board = el.querySelector('.g-board');
    board.querySelectorAll('.g-item').forEach(function (n) { n.remove(); });
    g().items.forEach(function (it) {
      var r = foot(it), c = App.GARDEN[it.type];
      var n = App.el('div', 'g-item g-item--' + c.dim + 'd' + (it.id === selectedId ? ' is-selected' : ''));
      n.dataset.id = it.id;
      n.setAttribute('role', 'button');
      n.tabIndex = 0;
      n.setAttribute('aria-label', c.name + ' (' + c.dim + 'D), column ' + (r.x + 1) + ', row ' + (r.y + 1) + (it.id === selectedId ? ', selected' : ''));
      n.style.left = r.x * S + 'px'; n.style.top = r.y * S + 'px';
      n.style.width = r.w * S + 'px'; n.style.height = r.h * S + 'px';
      n.innerHTML = itemHTML(it);
      board.appendChild(n);
      bindItem(n, it.id);
    });
    sync3d();
    paintTools();
    paintChecklist();
  }
  function paintTools() {
    var it = item(selectedId);
    var panel = el.querySelector('.g-tools');
    panel.classList.toggle('is-empty', !it);
    el.querySelector('.g-tools__name').innerHTML = it
      ? App.GARDEN[it.type].name + ' <span class="tag tag--' + App.GARDEN[it.type].dim + 'd">' + App.GARDEN[it.type].dim + 'D</span>'
      : 'Tap an element to move it';
    panel.querySelectorAll('button').forEach(function (b) { b.disabled = !it; });
    var c = g().counts;
    el.querySelector('.g-moves').innerHTML =
      '<span class="mv-chip' + (c.slide ? ' is-on' : '') + '">' + App.icon('right') + 'Slides <b>' + c.slide + '</b></span>' +
      '<span class="mv-chip' + (c.turn ? ' is-on' : '') + '">' + App.icon('turnCW') + 'Turns <b>' + c.turn + '</b></span>' +
      '<span class="mv-chip' + (c.flip ? ' is-on' : '') + '">' + App.icon('flipH') + 'Flips <b>' + c.flip + '</b></span>';
  }
  function paintChecklist() {
    var ev = App.Assess.gardenEval(g());
    var row = function (ok, label) { return '<li class="ck' + (ok ? ' is-ok' : '') + '"><span class="ck__box">' + (ok ? App.icon('check') : '') + '</span><span>' + label + '</span></li>'; };
    var els = Object.keys(ev.elements).map(function (k) { return '<span class="el-chip' + (ev.elements[k] ? ' is-ok' : '') + '">' + (ev.elements[k] ? App.icon('check') : '') + App.GARDEN[k].name + (ev.need[k] > 1 ? ' \u00d7' + ev.need[k] : '') + '</span>'; }).join('');
    el.querySelector('.g-check').innerHTML =
      '<li class="ck' + (Object.keys(ev.elements).every(function (k) { return ev.elements[k]; }) ? ' is-ok' : '') + '"><span class="ck__box">' + (Object.keys(ev.elements).every(function (k) { return ev.elements[k]; }) ? App.icon('check') : '') + '</span><span>Add every element</span></li>' +
      '<li class="ck-els">' + els + '</li>' +
      row(ev.lseat, App.Assess.SEAT_TEXT[ev.seat]) +
      row(ev.used.slide && ev.used.turn && ev.used.flip, 'Use a slide, a turn and a flip');
  }

  /* ---------- actions ---------- */
  function select(id) {
    selectedId = id;
    el.querySelectorAll('.g-item').forEach(function (n) { n.classList.toggle('is-selected', +n.dataset.id === id); });
    sync3d();
    paintTools();
    ctx.refresh();
  }
  function add(type, at) {
    var t = at || freeSpot(type);
    if (!t) { App.Sound.play('bad'); ctx.feedback('No space left. Move or remove something first.', 'bad'); return; }
    var it = { id: g().uid++, type: type, x: t.x, y: t.y, rot: 0, flip: false };
    if (!fits(it)) { App.Sound.play('bad'); ctx.feedback('That spot is taken. Try an empty space.', 'bad'); return; }
    g().items.push(it);
    App.State.save();
    App.Sound.play('ok');
    selectedId = it.id;
    paintBoard();
    var n = el.querySelector('.g-item[data-id="' + it.id + '"]');
    if (n) n.classList.add('pop-in');
    var c = App.GARDEN[type];
    ctx.feedback(c.name + ' added: ' + c.shapes.map(function (s) { return App.FACTS[s].name.toLowerCase(); }).join(' + ') + ' (' + c.dim + 'D).', 'ok');
    after();
  }
  function count(kind, it) {
    var type = it.type;
    if (kind === 'turn' && TURN_SAME.indexOf(type) >= 0) {
      ctx.feedback('The ' + App.GARDEN[type].name.toLowerCase() + ' looks the same after a quarter turn. Try turning a bench or flower bed.', 'info');
      return;
    }
    if (kind === 'flip' && FLIP_DIFF.indexOf(type) < 0) {
      ctx.feedback('The ' + App.GARDEN[type].name.toLowerCase() + ' looks the same when flipped: its two halves match. Try flipping a bench or the rock garden.', 'info');
      return;
    }
    g().counts[kind]++;
    g().log.push({ k: kind, t: type });
    if (g().log.length > 200) g().log.shift();
  }
  function op(name) {
    var it = item(selectedId);
    if (!it) return;
    var c = App.GARDEN[it.type], old = { x: it.x, y: it.y, rot: it.rot, flip: it.flip };
    var nx = { id: it.id, type: it.type, x: it.x, y: it.y, rot: it.rot, flip: it.flip }, kind;
    if (name.indexOf('slide') === 0) {
      kind = 'slide';
      nx.x += { slideL: -1, slideR: 1 }[name] || 0; nx.y += { slideU: -1, slideD: 1 }[name] || 0;
    } else if (name.indexOf('turn') === 0) { kind = 'turn'; App.Pose.turn(nx, name === 'turnCW' ? 1 : -1); }
    else { kind = 'flip'; name === 'flipH' ? App.Pose.flipH(nx) : App.Pose.flipV(nx); }
    if (kind === 'turn') { // keep it on the board if possible
      var r = foot(nx);
      nx.x = Math.max(0, Math.min(COLS - r.w, nx.x)); nx.y = Math.max(0, Math.min(ROWS - r.h, nx.y));
    }
    if (!fits(nx, it.id)) {
      App.Sound.play('bad');
      ctx.feedback(kind === 'slide' ? 'Blocked: something is in the way, or it is the edge of the garden.' : 'No room to turn here. Slide it to an open space first.', 'bad');
      App.Anim.shake(is3d() ? el.querySelector('.g3d') : el.querySelector('.g-item[data-id="' + it.id + '"]'));
      return;
    }
    var oldR = foot(it);
    it.x = nx.x; it.y = nx.y; it.rot = nx.rot; it.flip = nx.flip;
    count(kind, it);
    App.State.save();
    App.Sound.play('move');
    paintBoard();
    // animate from the old pose (in board pixels)
    var nr = foot(it), n = el.querySelector('.g-item[data-id="' + it.id + '"]');
    if (n) {
      var ocx = (oldR.x + oldR.w / 2) * S, ocy = (oldR.y + oldR.h / 2) * S, ncx = (nr.x + nr.w / 2) * S, ncy = (nr.y + nr.h / 2) * S;
      var from = 'translate(' + (ocx - ncx) + 'px,' + (ocy - ncy) + 'px)';
      if (name === 'turnCW') from += ' rotate(-90deg)';
      if (name === 'turnCCW') from += ' rotate(90deg)';
      if (name === 'flipH') from += ' scale(-1,1)';
      if (name === 'flipV') from += ' scale(1,-1)';
      App.Anim.from(n, from, nr.w * S / 2, nr.h * S / 2, 320);
    }
    void old; void c;
    after();
  }
  function remove() {
    var it = item(selectedId);
    if (!it) return;
    g().items = g().items.filter(function (o) { return o.id !== it.id; });
    selectedId = null;
    App.State.save(); App.Sound.play('tap');
    ctx.feedback(App.GARDEN[it.type].name + ' removed.', 'info');
    paintBoard(); after();
  }
  function setView(v, quiet) {
    if (v === '3d' && !App.Garden3D.supported()) v = 'plan';
    g().view = v; App.State.save();
    if (!quiet) App.Sound.play('tap');
    var vp = el.querySelector('.g-viewport');
    vp.classList.toggle('is-3d', v === '3d');
    if (v === '3d' && !scene3d) {
      scene3d = App.Garden3D.create(el.querySelector('.g3d'), {
        cols: COLS, rows: ROWS,
        editable: function () { return true; },
        onPick: function (id) { if (selectedId !== id) select(id); },
        onEmpty: function () { select(null); },
        onMove: function (id, dx, dy) { slideBy(id, dx, dy); }
      });
    }
    el.querySelectorAll('.view-btn').forEach(function (b) { var on = b.dataset.view === v; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (!quiet) ctx.feedback(v === '3d' ? 'Solids stand up; flat 2D shapes lie flat on the lawn.' : 'Plan view: the garden seen from straight above, like a map.', 'info');
    sync3d();
    paintTools();
    ctx.refresh();
  }
  /* slide by whole squares (dragging in 3D or on the plan) */
  function slideBy(id, dx, dy) {
    var it = item(id); if (!it) return false;
    var t = { id: id, type: it.type, x: it.x + dx, y: it.y + dy, rot: it.rot, flip: it.flip };
    if (!fits(t, id)) { App.Sound.play('bad'); ctx.feedback('That spot is taken or outside the garden.', 'bad'); sync3d(); return false; }
    it.x = t.x; it.y = t.y;
    count('slide', it);
    App.State.save(); App.Sound.play('move');
    paintBoard(); after();
    return true;
  }
  function after() {
    var ev = App.Assess.gardenEval(g());
    if (ev.lseat && !g()._lseatShown) { g()._lseatShown = true; App.State.save(); ctx.feedback({ L: 'L-shaped corner made: one bench turned and slid to meet the other.', row: 'Bench row made: same direction, slid end to end.', face: 'Facing benches made: one bench flipped to face the other.' }[ev.seat], 'ok'); App.Sound.play('ok'); }
    if (!ev.lseat) g()._lseatShown = false;
    ctx.refresh();
  }
  function submit() {
    var ev = App.Assess.gardenEval(g());
    App.Assess.attempt('garden');
    if (!ev.all) { App.Sound.play('bad'); ctx.feedback('Your design is missing something. Check the list on the right.', 'bad'); return; }
    g().submitted = true; App.State.save();
    App.Assess.award('garden:design', 40);
    if (App.Garden3D.supported()) {
      setView('3d', true);
      selectedId = null; sync3d(); paintTools();
      scene3d.resetView();
      setTimeout(function () { if (scene3d) { g().shot = scene3d.shot(640, 360); App.State.save(); } }, 900);
    }
    ctx.feedback('');
    App.Assess.complete('garden');
  }

  /* ---------- dragging items on the board (slide) ---------- */
  function bindItem(n, id) {
    n.addEventListener('pointerdown', function (e) {
      if (g().view === '3d' || e.button > 0) return;
      e.preventDefault();
      select(id);
      var it = item(id), sx = e.clientX, sy = e.clientY, moved = false, dx = 0, dy = 0;
      n.setPointerCapture(e.pointerId);
      function mv(ev) {
        var sc = App.scale || 1;
        var px = (ev.clientX - sx) / sc, py = (ev.clientY - sy) / sc;
        if (!moved && Math.hypot(px, py) > 5) { moved = true; n.classList.add('is-dragging'); }
        if (!moved) return;
        dx = Math.round(px / S); dy = Math.round(py / S);
        n.style.transform = 'translate(' + px + 'px,' + py + 'px)';
        var t = { id: id, type: it.type, x: it.x + dx, y: it.y + dy, rot: it.rot, flip: it.flip };
        n.classList.toggle('is-blocked', !fits(t, id));
      }
      function up() {
        n.removeEventListener('pointermove', mv); n.removeEventListener('pointerup', up); n.removeEventListener('pointercancel', up);
        n.classList.remove('is-dragging', 'is-blocked');
        n.style.transform = '';
        if (!moved || (!dx && !dy)) return;
        if (!slideBy(id, dx, dy)) App.Anim.shake(n);
      }
      n.addEventListener('pointermove', mv); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
    });
    n.addEventListener('focus', function () { if (selectedId !== id) select(id); });
  }

  function keys(e) {
    if (!item(selectedId) || !e.target.closest('.g-board, .g-tools, .g3d')) return;
    var map = { ArrowLeft: 'slideL', ArrowRight: 'slideR', ArrowUp: 'slideU', ArrowDown: 'slideD', r: 'turnCW', R: 'turnCCW', f: 'flipH', v: 'flipV' };
    if (map[e.key] && e.target.closest('.g-board, .g3d')) { e.preventDefault(); op(map[e.key]); refocus(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && e.target.closest('.g-board, .g3d')) { e.preventDefault(); remove(); }
  }
  function refocus() { if (is3d()) return; var n = el.querySelector('.g-item[data-id="' + selectedId + '"]'); if (n) n.focus({ preventScroll: true }); }

  /* plan snapshot as one SVG, used by the report and the printout */
  App.Garden = {
    COLS: COLS, ROWS: ROWS,
    snapshot: function (items, cell) {
      var C = cell || 30, s = '<rect width="' + COLS * C + '" height="' + ROWS * C + '" fill="#dff0cf" rx="8"/>';
      for (var x = 1; x < COLS; x++) s += '<line x1="' + x * C + '" y1="0" x2="' + x * C + '" y2="' + ROWS * C + '" stroke="#c9e3b2"/>';
      for (var y = 1; y < ROWS; y++) s += '<line x1="0" y1="' + y * C + '" x2="' + COLS * C + '" y2="' + y * C + '" stroke="#c9e3b2"/>';
      items.forEach(function (it) {
        var c = App.GARDEN[it.type], sz = App.Pose.size(c.w, c.h, it.rot);
        var tr = 'translate(' + (it.x * C + sz[0] * C / 2) + ' ' + (it.y * C + sz[1] * C / 2) + ') rotate(' + it.rot * 90 + ') scale(' + (it.flip ? -1 : 1) + ' 1) translate(' + (-c.w * C / 2) + ' ' + (-c.h * C / 2) + ')';
        s += '<g transform="' + tr + '">' + App.GARDEN_PLAN(it.type, c.w * C, c.h * C) + '</g>';
      });
      return '<svg viewBox="0 0 ' + COLS * C + ' ' + ROWS * C + '" width="' + COLS * C + '" height="' + ROWS * C + '" role="img" aria-label="Garden plan">' + s + '</svg>';
    }
  };

  App.Activities.garden = {
    mount: function (root, c) {
      el = root; ctx = c; selectedId = null;
      var needSet = App.Path.needs().map(function (r) { return r.type; });
      var pal = order().map(function (k) {
        var it = App.GARDEN[k], w = it.w * 22, h = it.h * 22;
        return '<button type="button" class="pal-item" data-type="' + k + '" aria-label="Add ' + it.name + ', ' + it.dim + 'D">' +
          '<span class="pal-item__art"><svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + App.GARDEN_PLAN(k, w, h) + '</svg></span>' +
          '<span class="pal-item__name">' + it.name + '</span><span class="tag tag--' + it.dim + 'd">' + it.dim + 'D</span>' +
          (needSet.indexOf(k) >= 0 ? '<span class="pal-item__req" aria-hidden="true"></span>' : '') + '</button>';
      }).join('');
      el.innerHTML =
        '<div class="garden">' +
          '<aside class="g-palette" aria-label="Garden elements"><p class="g-palette__title">Tap or drag to add</p><div class="g-palette__grid">' + pal + '</div></aside>' +
          '<div class="g-center">' +
            '<div class="g-viewbar" role="group" aria-label="View">' +
              '<button type="button" class="view-btn" data-view="3d">' + App.icon('cube') + '3D garden</button>' +
              '<button type="button" class="view-btn" data-view="plan">' + App.icon('plan') + 'Plan (2D)</button>' +
            '</div>' +
            '<div class="g-viewport">' +
              '<div class="g-board" data-drop="board" style="width:' + COLS * S + 'px;height:' + ROWS * S + 'px" aria-label="Garden plot, ' + COLS + ' by ' + ROWS + ' squares"></div>' +
              '<div class="g3d" data-drop="board" tabindex="0" aria-label="3D garden: use the tools on the right, arrow keys slide, R turns, F flips"></div>' +
              '<div class="g3d__cam" role="group" aria-label="Camera">' +
                '<button type="button" class="icon-btn icon-btn--soft" data-cam="left" aria-label="Walk around to the left" data-tip="Look from the left">' + App.icon('turnCCW') + '</button>' +
                '<button type="button" class="icon-btn icon-btn--soft" data-cam="reset" aria-label="Reset the view" data-tip="Reset view">' + App.icon('restart') + '</button>' +
                '<button type="button" class="icon-btn icon-btn--soft" data-cam="right" aria-label="Walk around to the right" data-tip="Look from the right">' + App.icon('turnCW') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<aside class="g-side">' +
            '<div class="g-tools is-empty">' +
              '<p class="g-tools__name"></p>' +
              '<div class="g-tools__row">' +
                '<div class="dpad dpad--sm">' +
                  '<button type="button" class="icon-btn icon-btn--tool dpad__u" data-op="slideU" aria-label="Slide up" data-tip="Slide up">' + App.icon('up') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool dpad__l" data-op="slideL" aria-label="Slide left" data-tip="Slide left">' + App.icon('left') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool dpad__r" data-op="slideR" aria-label="Slide right" data-tip="Slide right">' + App.icon('right') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool dpad__d" data-op="slideD" aria-label="Slide down" data-tip="Slide down">' + App.icon('down') + '</button>' +
                '</div>' +
                '<div class="g-tools__grid">' +
                  '<button type="button" class="icon-btn icon-btn--tool" data-op="turnCCW" aria-label="Turn anticlockwise" data-tip="Turn anticlockwise">' + App.icon('turnCCW') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool" data-op="turnCW" aria-label="Turn clockwise" data-tip="Turn clockwise">' + App.icon('turnCW') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool" data-op="flipH" aria-label="Flip left to right" data-tip="Flip left-right">' + App.icon('flipH') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool" data-op="flipV" aria-label="Flip top to bottom" data-tip="Flip top-bottom">' + App.icon('flipV') + '</button>' +
                  '<button type="button" class="icon-btn icon-btn--tool icon-btn--danger" data-op="remove" aria-label="Remove element" data-tip="Remove">' + App.icon('trash') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="g-moves"></div>' +
            '<ul class="g-check" aria-live="polite"></ul>' +
          '</aside>' +
        '</div>';

      var board = el.querySelector('.g-board');
      board.addEventListener('pointerdown', function (e) { if (e.target === board) select(null); });
      el.querySelectorAll('.pal-item').forEach(function (b) {
        App.Drag.attach(b, {
          drop: '[data-drop="board"]',
          onDrop: function (target, ev) {
            if (!target) return;
            var c2 = App.GARDEN[b.dataset.type], cx, cy;
            if (target.classList.contains('g3d')) {
              var cell = scene3d && scene3d.cellAt(ev); if (!cell) { add(b.dataset.type); return; }
              cx = Math.floor(cell.x - c2.w / 2 + .5); cy = Math.floor(cell.y - c2.h / 2 + .5);
            } else {
              var r = board.getBoundingClientRect(), sc = App.scale || 1;
              cx = Math.floor((ev.clientX - r.left) / sc / S - c2.w / 2 + .5); cy = Math.floor((ev.clientY - r.top) / sc / S - c2.h / 2 + .5);
            }
            cx = Math.max(0, Math.min(COLS - c2.w, cx)); cy = Math.max(0, Math.min(ROWS - c2.h, cy));
            add(b.dataset.type, { x: cx, y: cy });
          },
          onClick: function () { add(b.dataset.type); }
        });
      });
      el.querySelectorAll('[data-op]').forEach(function (b) {
        b.addEventListener('click', function () { if (b.dataset.op === 'remove') remove(); else op(b.dataset.op); });
      });
      el.querySelectorAll('.view-btn').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
      el.querySelectorAll('[data-cam]').forEach(function (b) { b.addEventListener('click', function () { if (!scene3d) return; App.Sound.play('tap'); if (b.dataset.cam === 'reset') scene3d.resetView(); else scene3d.turnView(b.dataset.cam === 'left' ? .6 : -.6); }); });
      el.addEventListener('keydown', keys);
      if (!App.Garden3D.supported()) { el.querySelector('.view-btn[data-view="3d"]').hidden = true; g().view = 'plan'; }
      paintBoard();
      setView(g().view || '3d', true);
    },
    unmount: function () { if (el) el.removeEventListener('keydown', keys); if (scene3d) { scene3d.dispose(); scene3d = null; } },
    cta: function () {
      var s = App.State.get();
      if (s.completed.garden) return null;
      return { label: 'Submit design', enabled: App.Assess.gardenEval(g()).all, action: submit };
    },
    progress: function () {
      var ev = App.Assess.gardenEval(g()), n = 0, t = 0;
      Object.keys(ev.elements).forEach(function (k) { t++; if (ev.elements[k]) n++; });
      t += 4; n += (ev.lseat ? 1 : 0) + (ev.used.slide ? 1 : 0) + (ev.used.turn ? 1 : 0) + (ev.used.flip ? 1 : 0);
      return n / t;
    },
    guide: function () { return step().text; },
    pointer: function () {
      var snap = JSON.stringify([g().items, g().counts, selectedId, g().view]);
      return {
        find: function () { return step().target(); },
        /* adding from the list: the hand carries the element onto the plot */
        to: function () {
          var t = step().target();
          if (!t || !t.classList || !t.classList.contains('pal-item')) return null;
          return el.querySelector(is3d() ? '.g3d' : '.g-board');
        },
        done: function () { return JSON.stringify([g().items, g().counts, selectedId, g().view]) !== snap; }
      };
    },
    hints: function () {
      var ev = App.Assess.gardenEval(g()), h = [];
      if (!ev.lseat) h.push({ L: 'An L has one bench lying across and one standing up and down, meeting at a corner.', row: 'In a row, both benches lie the same way, backrests on the same side, ends touching.', face: 'Facing benches are parallel, with the backrests on the outside and 1 or 2 empty squares between them.' }[ev.seat]);
      if (!ev.used.turn) h.push('A quarter turn makes a bench that lies across stand up and down.');
      if (!ev.used.flip) h.push('A flip makes a mirror image: the bench backrest jumps to the other side.');
      if (!ev.used.slide) h.push('A slide moves an element to a new square without turning it.');
      h.push('Elements with an orange dot are in your brief: ' + App.Path.scenario().client + ' asked for them. The rest are extras.');
      return h;
    }
  };

  /* the next guided step: its instruction and where the hand points */
  function step() {
    var G = g(), ev = App.Assess.gardenEval(G), sel = item(selectedId);
    var pal = function (t) { return function () { return el.querySelector('.pal-item[data-type="' + t + '"]'); }; };
    var tool = function (o) { return function () { return el.querySelector('[data-op="' + o + '"]'); }; };
    var onBoard = function (types) { return function () { var it = G.items.filter(function (i) { return types.indexOf(i.type) >= 0; })[0]; return it ? node(it.id) : null; }; };
    var benches = G.items.filter(function (i) { return i.type === 'bench'; });
    var itemEl = function (it) { return function () { return node(it.id); }; };
    if (App.State.get().completed.garden) {
      var other = G.view === '3d' ? 'plan' : '3d';
      return { text: 'Design submitted! Look at your garden in ' + (other === 'plan' ? 'the flat plan' : '3D') + ' too, then press Next.', target: function () { return el.querySelector('.view-btn[data-view="' + other + '"]'); } };
    }
    var needs = App.Path.needs(), total = 0, placed = 0;
    needs.forEach(function (r) { total += r.n; placed += Math.min(r.n, ev.has[r.type] || 0); });
    for (var i = 0; i < needs.length; i++) if (!ev.elements[needs[i].type]) {
      return { text: 'Step 1: add a ' + App.GARDEN[needs[i].type].name.toLowerCase() + ' from the list (' + placed + ' of ' + total + ' pieces in your brief).', target: pal(needs[i].type) };
    }
    if (!ev.lseat) {
      if (benches.length < 2) return { text: 'Step 2: add a second bench for your seating.', target: pal('bench') };
      var kind = ev.seat, A, B;
      /* turn one of these benches; if it has no room, slide it somewhere it can turn */
      var benchTurn = function (list, text) {
        for (var bi = 0; bi < list.length; bi++) {
          var b = list[bi], ok = canTurn(b), rt = ok ? 'turnCW' : turnRoute(b);
          if (!rt) continue;
          if (!sel || sel.id !== b.id) return { text: 'Step 2: tap this bench to select it.', target: itemEl(b) };
          return rt === 'turnCW' ? { text: text, target: tool('turnCW') } : { text: 'Step 2: this bench has no room to turn. Slide it to an open space first.', target: tool(rt) };
        }
        return { text: 'Step 2: make space around a bench so it can turn.', target: tool('remove') };
      };
      var benchEl = function (b) { return function () { return node(b.id); }; };
      if (kind === 'L') {
        var across = benches.filter(function (b) { return b.rot % 2 === 0; }), upright = benches.filter(function (b) { return b.rot % 2 === 1; });
        if (!upright.length || !across.length) return benchTurn(benches, 'Step 2: turn this bench a quarter turn so it stands up and down.');
        A = across[0]; B = upright[0];
      } else {
        A = benches[0]; B = benches[1];
        if (A.rot % 2 !== B.rot % 2) return benchTurn([B, A], 'Step 2: turn this bench a quarter turn so both benches lie the same way.');
      }
      var plan = seatPlan(A, B, kind);
      if (!plan) return { text: 'Step 2: there is no room for this seat yet. Remove an element near the benches to make space.', target: tool('remove') };
      if (plan.blocker) {
        var bName = App.GARDEN[plan.blocker.type].name.toLowerCase();
        if (!sel || sel.id !== plan.blocker.id) return { text: 'Step 2: the ' + bName + ' is in the way of your seat. Tap it to select it.', target: benchEl(plan.blocker) };
        var cop = clearOp(plan.blocker, plan.goal, plan.route);
        return cop ? { text: 'Step 2: slide the ' + bName + ' out of the way.', target: tool(cop) } : { text: 'Step 2: remove the ' + bName + ' for now; you can add it back in a free spot.', target: tool('remove') };
      }
      if (!sel || sel.id !== plan.mover.id) return { text: 'Step 2: tap this bench to select it.', target: benchEl(plan.mover) };
      if (plan.flipped) return { text: { row: 'Step 2: flip this bench so both backrests are on the same side.', face: 'Step 2: flip this bench so the two benches face each other.' }[kind], target: tool(plan.op) };
      return { text: { L: 'Step 2: slide this bench until its end meets the end of the other bench, like an L.', row: 'Step 2: slide this bench until it lines up end to end with the other bench.', face: 'Step 2: slide this bench opposite the other one, leaving a 1-square gap.' }[kind], target: tool(plan.op) };
    }
    var asym = ['bench', 'rocks', 'bedTri'], turnable = ['bench', 'flowerbed', 'bedTri', 'rocks'];
    if (!ev.used.flip) {
      if (sel && asym.indexOf(sel.type) >= 0) return { text: 'Step 3: flip the selected element and watch it swap sides.', target: tool(sel.type === 'bench' && sel.rot % 2 ? 'flipV' : 'flipH') };
      return { text: 'Step 3: select a bench to try a flip.', target: onBoard(['bench']) };
    }
    if (!ev.used.turn) {
      // prefer a flower bed or rock garden (turning a bench would undo the seat); it must have room to turn
      var cands = G.items.filter(function (i) { return ['flowerbed', 'bedTri', 'rocks'].indexOf(i.type) >= 0; })
        .concat(G.items.filter(function (i) { return i.type === 'bench'; }));
      var pick = null, route = null;
      for (var ci = 0; ci < cands.length && !pick; ci++) {
        if (canTurn(cands[ci])) { pick = cands[ci]; route = 'turnCW'; }
        else { var r2 = turnRoute(cands[ci]); if (r2) { pick = cands[ci]; route = r2; } }
      }
      if (!pick) return { text: 'Step 3: make space, then turn an element a quarter turn.', target: tool('remove') };
      var pName = App.GARDEN[pick.type].name.toLowerCase();
      if (!sel || sel.id !== pick.id) return { text: 'Step 3: select this ' + pName + ' to try a turn.', target: itemEl(pick) };
      if (route !== 'turnCW') return { text: 'Step 3: the ' + pName + ' has no room to turn here. Slide it to an open space.', target: tool(route) };
      return { text: 'Step 3: give the ' + pName + ' a quarter turn.', target: tool('turnCW') };
    }
    if (!ev.used.slide) {
      if (sel) return { text: 'Step 3: slide the selected element to a new square.', target: tool('slideR') };
      return { text: 'Step 3: select any element to slide it.', target: function () { return G.items[0] ? node(G.items[0].id) : null; } };
    }
    return { text: 'Your garden meets every goal. Add extras if you like, then press Submit design.', target: function () { return App.$next(); } };
  }
})();
