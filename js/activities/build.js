/* Stage 4 – Build It: analyse real-world structures by rebuilding them
   from 3D solids. Each dashed outline accepts only the matching solid. */
(function () {
  'use strict';
  var App = window.App;
  var TOKENS = ['cube', 'cuboid', 'cylinder', 'cone', 'sphere', 'pyramid'];
  var CLUE = {
    cuboid: 'This part is a box with rectangle faces.',
    cube: 'This part is a box where every face is the same square.',
    cylinder: 'This part is round and tall, with a flat circle at each end.',
    cone: 'This part has one round flat base and rises to a single point.',
    sphere: 'This part is round all over, like a ball.',
    pyramid: 'This part has triangle faces that meet at a point, on a square base.'
  };
  /* one big build: a castle with 10 solids, in three colour themes (decision: "Which castle will you build?") */
  var THEMES = [
    { name: 'Sandstone fort', stone: '#e3cfa1', tower: '#d3b983', gate: '#b9965a', roof: '#c0504d', beacon: '#f6a800', sky: '#ffe9c7', ground: '#d9c7a0' },
    { name: 'Grey stone castle', stone: '#b9c1c8', tower: '#9aa6b0', gate: '#7d8994', roof: '#4a5fa8', beacon: '#e2558f', sky: '#d6e9ff', ground: '#c5e1a5' },
    { name: 'Red-brick keep', stone: '#c9776a', tower: '#b25f52', gate: '#8d4a40', roof: '#4f4a58', beacon: '#26a9b8', sky: '#e7e0ff', ground: '#cfe3b3' }
  ];
  function castle(k) {
    var t = THEMES[k] || THEMES[0];
    return { id: 'castle' + k, name: t.name, sky: t.sky, ground: t.ground,
      /* slots are listed in building order: walls and keep first, towers, then roofs and the beacon */
      slots: [
        { id: 'wallL', solid: 'cuboid', x: 178, y: 300, w: 112, h: 130, color: t.stone, label: 'Left wall' },
        { id: 'wallR', solid: 'cuboid', x: 450, y: 300, w: 112, h: 130, color: t.stone, label: 'Right wall' },
        { id: 'keep', solid: 'cuboid', x: 285, y: 215, w: 170, h: 215, color: t.stone, label: 'Keep' },
        { id: 'gate', solid: 'cube', x: 335, y: 345, w: 70, h: 85, color: t.gate, label: 'Gatehouse' },
        { id: 'towerL', solid: 'cylinder', x: 78, y: 190, w: 104, h: 240, color: t.tower, label: 'Left tower' },
        { id: 'towerR', solid: 'cylinder', x: 558, y: 190, w: 104, h: 240, color: t.tower, label: 'Right tower' },
        { id: 'coneL', solid: 'cone', x: 70, y: 96, w: 120, h: 96, color: t.roof, label: 'Left tower roof' },
        { id: 'coneR', solid: 'cone', x: 550, y: 96, w: 120, h: 96, color: t.roof, label: 'Right tower roof' },
        { id: 'roof', solid: 'pyramid', x: 290, y: 96, w: 160, h: 120, color: t.roof, label: 'Keep roof' },
        { id: 'beacon', solid: 'sphere', x: 347, y: 48, w: 46, h: 46, color: t.beacon, label: 'Beacon' }
      ] };
  }
  var ALL = [castle(0), castle(1), castle(2)];
  var STRUCTS = [ALL[0]];
  /* decision Q4: which castle theme the learner builds */
  function order() {
    var o = App.Path.pick('landmark'), k = o ? o.key : 0;
    STRUCTS = [ALL[k]];
    /* progress saved by the old three-building version: there is only one build now */
    var x = App.State.data('build');
    if (x.index !== 0) { x.index = 0; App.State.save(); }
  }
  var el, ctx, selected = null;

  function d() { return App.State.data('build'); }
  function S() { return STRUCTS[d().index]; }
  function filled(sid, slot) { return !!(d().filled[sid] && d().filled[sid][slot]); }
  function structDone(st) { return st.slots.every(function (sl) { return filled(st.id, sl.id); }); }

  function num(st, sl) { return st.slots.indexOf(sl) + 1; }
  function badge(st, sl) {
    var cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2;
    return '<g class="slot__num" pointer-events="none"><circle cx="' + cx + '" cy="' + cy + '" r="15" fill="#410099" stroke="#fff" stroke-width="3"/>' +
      '<text x="' + cx + '" y="' + (cy + 5.5) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#fff" font-family="Nunito,sans-serif">' + num(st, sl) + '</text></g>';
  }
  /* the blueprint: a technical drawing of the finished castle, parts numbered like the dashed outlines */
  function blueprint(st) {
    var g = '<rect width="740" height="470" fill="#1d4f9c"/>';
    for (var i = 0; i <= 740; i += 37) g += '<path d="M' + i + ' 0V470" stroke="rgba(255,255,255,.12)" stroke-width="1"/>';
    for (var j = 0; j <= 470; j += 47) g += '<path d="M0 ' + j + 'H740" stroke="rgba(255,255,255,.12)" stroke-width="1"/>';
    g += '<path d="M20 430H720" stroke="#fff" stroke-width="3"/>';
    st.slots.forEach(function (sl) {
      g += App.Shapes.draw(sl.solid, sl.x, sl.y, sl.w, sl.h, { outline: true });
    });
    st.slots.forEach(function (sl) {
      var cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2;
      g += '<circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#ffd77a" stroke="#1d4f9c" stroke-width="3"/>' +
        '<text x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" font-size="18" font-weight="800" fill="#1d4f9c" font-family="Nunito,sans-serif">' + num(st, sl) + '</text>';
    });
    return '<svg class="bp__svg" viewBox="0 0 740 470" role="img" aria-label="Blueprint of the ' + st.name + '">' + g + '</svg>';
  }
  function bpHTML(st) {
    var rows = st.slots.map(function (sl) {
      var on = filled(st.id, sl.id);
      return '<li class="bp__row' + (on ? ' is-done' : '') + '"><b>' + num(st, sl) + '</b><span>' + sl.label + '</span>' + (on ? App.icon('check') : '') + '</li>';
    }).join('');
    return '<p class="build__tray-title">Blueprint</p>' + blueprint(st) + '<ol class="bp__list">' + rows + '</ol>';
  }

  function scene(stIn, full) {
    var st = stIn || S(), g = '';
    g += '<rect x="-600" y="-200" width="1940" height="870" fill="' + st.sky + '"/>';
    g += '<circle cx="640" cy="80" r="38" fill="#fff6c9"/>';
    g += '<rect x="-600" y="430" width="1940" height="240" fill="' + st.ground + '"/>';
    st.slots.forEach(function (sl) {
      var on = full || filled(st.id, sl.id);
      g += '<g class="slot' + (on ? ' is-filled' : '') + '" data-drop="' + sl.id + '" tabindex="' + (on ? -1 : 0) + '" role="button" aria-label="' + sl.label + (on ? ': ' + App.FACTS[sl.solid].name : ': empty, choose a solid') + '">' +
           App.Shapes.draw(sl.solid, sl.x, sl.y, sl.w, sl.h, on ? { color: sl.color } : { outline: true }) +
           '<rect class="slot__hit" x="' + sl.x + '" y="' + sl.y + '" width="' + sl.w + '" height="' + sl.h + '" fill="transparent"/>' +
           (on && !full ? '<g class="slot__tag"><rect x="' + (sl.x + sl.w / 2 - 58) + '" y="' + (sl.y + sl.h / 2 - 15) + '" width="116" height="30" rx="15" fill="rgba(35,31,32,.78)"/><text x="' + (sl.x + sl.w / 2) + '" y="' + (sl.y + sl.h / 2 + 6) + '" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">' + App.FACTS[sl.solid].name.replace('Square p', 'P') + '</text></g>' : '') +
           (!on && !full ? badge(st, sl) : '') +
           '</g>';
    });
    if (full) return '<svg viewBox="0 0 740 470" width="740" height="470" role="img" aria-label="' + st.name + '">' + g + '</svg>';
    return '<svg class="build__scene" viewBox="0 0 740 470" width="740" height="470">' + g + '</svg>';
  }
  /* finished landmark picture + recipe, used by the project output */
  App.Build = {
    preview: function (i) { return scene(ALL[i], true); },
    landmark: function () { var o = App.Path.pick('landmark'), st = ALL[o ? o.key : 0], c = {}; st.slots.forEach(function (sl) { c[sl.solid] = (c[sl.solid] || 0) + 1; }); return { name: st.name, svg: scene(st, true), recipe: c }; }
  };

  function paint() {
    var data = d();
    el.querySelector('.build__stage').innerHTML = scene();
    el.querySelector('.build__bp').innerHTML = bpHTML(S());
    el.querySelectorAll('.slot').forEach(function (g) {
      if (g.classList.contains('is-filled')) return;
      g.addEventListener('click', function () { if (selected) drop(selected, g.dataset.drop); else ctx.feedback('Pick a solid from the tray first, or drag one here.', 'info'); });
      g.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && selected) { e.preventDefault(); drop(selected, g.dataset.drop); } });
    });
    el.querySelectorAll('.st-tab').forEach(function (b, i) {
      b.classList.toggle('is-active', i === data.index);
      b.classList.toggle('is-done', structDone(STRUCTS[i]));
      b.disabled = i > 0 && !structDone(STRUCTS[i - 1]);
      b.setAttribute('aria-pressed', i === data.index ? 'true' : 'false');
    });
    var st = S(), done = structDone(st);
    var rec = el.querySelector('.build__recipe');
    if (done) {
      var c = {};
      st.slots.forEach(function (sl) { c[sl.solid] = (c[sl.solid] || 0) + 1; });
      rec.innerHTML = '<span class="build__recipe-title">' + st.name + ' =</span>' + Object.keys(c).map(function (k) {
        return '<span class="chip">' + App.Shapes.icon(k, 30) + c[k] + ' ' + App.FACTS[k].name.replace('Square ', '').toLowerCase() + (c[k] > 1 ? 's' : '') + '</span>';
      }).join('<span class="build__plus">+</span>');
      rec.classList.add('is-show');
    } else { rec.innerHTML = ''; rec.classList.remove('is-show'); }
    el.querySelector('.build__count').textContent = st.slots.filter(function (sl) { return filled(st.id, sl.id); }).length + ' / ' + st.slots.length;
  }

  function select(k) {
    selected = selected === k ? null : k;
    App.Sound.play('tap');
    el.querySelectorAll('.token').forEach(function (t) {
      var on = t.dataset.solid === selected;
      t.classList.toggle('is-selected', on); t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.querySelector('.build__stage').classList.toggle('is-targeting', !!selected);
    ctx.refresh();
  }

  function drop(solid, slotId) {
    var data = d(), st = S(), sl = st.slots.filter(function (s) { return s.id === slotId; })[0];
    if (!sl || filled(st.id, slotId)) return;
    App.Assess.attempt('build');
    var key = st.id + '.' + slotId;
    if (solid === sl.solid) {
      (data.filled[st.id] = data.filled[st.id] || {})[slotId] = true;
      App.State.save();
      App.Assess.award('build:' + key, App.Assess.pointsFor(data.tries[key] || 0));
      App.Sound.play('ok');
      ctx.feedback('Yes! The ' + sl.label.toLowerCase() + ' is a ' + App.FACTS[solid].name.toLowerCase() + '.', 'ok');
      selected = null;
      el.querySelectorAll('.token').forEach(function (t) { t.classList.remove('is-selected'); t.setAttribute('aria-pressed', 'false'); });
      el.querySelector('.build__stage').classList.remove('is-targeting');
      paint();
      var g = el.querySelector('[data-drop="' + slotId + '"]');
      if (g) g.classList.add('pop-in');
      if (STRUCTS.every(structDone)) App.Assess.complete('build');
    } else {
      data.tries[key] = (data.tries[key] || 0) + 1;
      if (data.tries[key] >= App.Assess.REVEAL_AFTER) {
        // third wrong try: show the correct solid in place
        (data.filled[st.id] = data.filled[st.id] || {})[slotId] = true;
        App.State.save();
        App.Sound.play('tap');
        ctx.feedback('Here is the answer: the ' + sl.label.toLowerCase() + ' is a ' + App.FACTS[sl.solid].name.toLowerCase() + '. ' + CLUE[sl.solid], 'info');
        selected = null;
        el.querySelectorAll('.token').forEach(function (t) { t.classList.remove('is-selected'); t.setAttribute('aria-pressed', 'false'); });
        el.querySelector('.build__stage').classList.remove('is-targeting');
        paint();
        if (STRUCTS.every(structDone)) App.Assess.complete('build');
        ctx.refresh();
        return;
      }
      App.State.save();
      App.Sound.play('bad');
      ctx.feedback('A ' + App.FACTS[solid].name.toLowerCase() + ' does not fit there. ' + CLUE[sl.solid], 'bad');
      var g2 = el.querySelector('[data-drop="' + slotId + '"]');
      if (g2) { g2.classList.add('is-wrong'); setTimeout(function () { g2.classList.remove('is-wrong'); }, 600); }
    }
    ctx.refresh();
  }

  function go(i) {
    if (i > 0 && !structDone(STRUCTS[i - 1])) return;
    d().index = i; App.State.save();
    selected = null;
    ctx.feedback('');
    paint(); ctx.refresh();
  }

  App.Activities.build = {
    mount: function (root, c) {
      el = root; ctx = c; selected = null;
      order();
      var tray = TOKENS.map(function (k) {
        return '<button type="button" class="token" data-solid="' + k + '" aria-pressed="false">' + App.Shapes.icon(k, 64) + '<span>' + App.FACTS[k].name.replace('Square p', 'P') + '</span></button>';
      }).join('');
      el.innerHTML =
        '<div class="build">' +
          '<aside class="build__tray" aria-label="3D solids tray"><p class="build__tray-title">3D solids</p>' + tray + '</aside>' +
          '<div class="build__main">' +
            '<div class="build__top"><span class="build__drop">Build area: drop each solid on its numbered dashed outline</span><span class="build__count tag"></span></div>' +
            '<div class="build__stage"></div>' +
            '<div class="build__bottom"><div class="build__recipe" aria-live="polite"></div>' +
            '</div>' +
          '</div>' +
          '<aside class="build__bp" aria-label="Castle blueprint"></aside>' +
        '</div>';
      el.querySelectorAll('.token').forEach(function (t) {
        App.Drag.attach(t, {
          drop: '[data-drop]',
          onDrop: function (target) { if (target) drop(t.dataset.solid, target.dataset.drop); },
          onClick: function () { select(t.dataset.solid); }
        });
      });
      el.querySelectorAll('.st-tab').forEach(function (b) { b.addEventListener('click', function () { App.Sound.play('tap'); go(+b.dataset.i); }); });
      go(d().index);
    },
    guide: function () {
      var data = d(), st = S(), next = st.slots.filter(function (sl) { return !filled(st.id, sl.id); })[0];
      if (!next) return 'The castle stands! Press Next to design your garden.';
      if (selected) return 'Now tap the dashed outline where your ' + App.FACTS[selected].name.toLowerCase() + ' fits.';
      return 'Blueprint part ' + (S().slots.indexOf(next) + 1) + ', the ' + next.label.toLowerCase() + ': which 3D solid makes it? Drag it from the tray.';
    },
    pointer: function (level) {
      var snap = JSON.stringify([d().index, d().filled, selected]);
      var nextSlot = function () { var st = S(); return st.slots.filter(function (sl) { return !filled(st.id, sl.id); })[0]; };
      return {
        find: function () {
          var st = S(), next = st.slots.filter(function (sl) { return !filled(st.id, sl.id); })[0];
          if (!next) return d().index < STRUCTS.length - 1 ? App.$next() : App.$next();
          if (selected) return el.querySelector('[data-drop="' + next.id + '"]');
          /* last hint: carry the right solid; earlier hints show the gesture from the tray */
          return level >= 2 ? el.querySelector('.token[data-solid="' + next.solid + '"]') : el.querySelector('.build__tray-title');
        },
        to: function () { var n = nextSlot(); return n && !selected ? el.querySelector('[data-drop="' + n.id + '"]') : null; },
        done: function () { return JSON.stringify([d().index, d().filled, selected]) !== snap; }
      };
    },
    cta: function () {
      if (structDone(S()) && d().index < STRUCTS.length - 1) return { label: 'Next structure', enabled: true, action: function () { App.Sound.play('tap'); go(d().index + 1); } };
      return null;
    },
    progress: function () {
      var total = 0, n = 0;
      STRUCTS.forEach(function (st) { st.slots.forEach(function (sl) { total++; if (filled(st.id, sl.id)) n++; }); });
      return n / total;
    },
    hints: function () {
      var st = S(), next = st.slots.filter(function (sl) { return !filled(st.id, sl.id); })[0];
      if (!next) return ['Press Next at the bottom right to design your garden.'];
      return ['Study the outline: round or flat-sided? Does it end in a point?', CLUE[next.solid],
              'Builders use solids: towers are often round, roofs pointed, rooms box-shaped.'];
    }
  };
})();
