/* Stage 1 – Sort Shapes: tell flat (2D) shapes from solid (3D) shapes. */
(function () {
  'use strict';
  var App = window.App;
  var ITEMS = ['sphere', 'square', 'cone', 'rectangle', 'cuboid', 'circle', 'cylinder', 'triangle', 'cube', 'pyramid'];
  var WHY = {
    circle: 'A circle is flat like a drawing on paper. It has length and width, but no thickness.',
    square: 'A square is flat: four equal sides drawn on paper, with no thickness.',
    rectangle: 'A rectangle is flat. You can draw it, but you cannot hold it like a box.',
    triangle: 'A triangle is flat: three sides on paper, nothing sticking out.',
    cube: 'A cube has length, width and height. It is solid, like a dice.',
    cuboid: 'A cuboid is solid like a brick or a box. It has height too.',
    sphere: 'A sphere is round all over, like a ball. You can hold it, so it is solid.',
    cylinder: 'A cylinder can stand up like a tin can. It has thickness, so it is solid.',
    cone: 'A cone is solid like an ice-cream cone. It has a round base and a point.',
    pyramid: 'A pyramid is solid. Its triangle faces rise up to a point.'
  };
  var el, ctx, selected = null;

  function d() { return App.State.data('sort'); }

  function card(id) {
    var placed = d().placed[id];
    var b = App.el('button', 'shape-card' + (placed ? ' is-placed' : ''));
    b.type = 'button';
    b.dataset.shape = id;
    b.innerHTML = App.Shapes.icon(id, 96) + '<span class="shape-card__name">' + (placed ? App.FACTS[id].name : '?') + '</span>';
    b.setAttribute('aria-label', placed ? App.FACTS[id].name + ', sorted as ' + (App.FACTS[id].dim === 3 ? '3D' : '2D') : 'Unsorted shape ' + (ITEMS.indexOf(id) + 1));
    if (placed) { b.disabled = true; return b; }
    App.Drag.attach(b, {
      drop: '[data-drop]',
      onDrop: function (target) { if (target) place(id, target.dataset.drop, b); },
      onClick: function () { select(id); }
    });
    return b;
  }

  function select(id) {
    selected = selected === id ? null : id;
    App.Sound.play('tap');
    el.querySelectorAll('.shape-card').forEach(function (c) {
      var on = c.dataset.shape === selected;
      c.classList.toggle('is-selected', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.querySelectorAll('.bin').forEach(function (b) { b.classList.toggle('is-target', !!selected); });
    ctx.refresh();
  }

  function place(id, bin, cardEl) {
    var data = d();
    if (data.placed[id]) return;
    App.Assess.attempt('sort');
    if (App.Assess.sortCorrect(id, bin)) {
      data.placed[id] = bin;
      App.State.save();
      App.Assess.award('sort:' + id, App.Assess.pointsFor(data.tries[id] || 0));
      App.Sound.play('ok');
      ctx.feedback(App.FACTS[id].name + (bin === '3d' ? ' is a solid (3D) shape.' : ' is a flat (2D) shape.'), 'ok');
      selected = null;
      render();
      var dropped = el.querySelector('.bin [data-shape="' + id + '"]');
      if (dropped) dropped.classList.add('pop-in');
      if (App.Assess.sortDone(data, ITEMS)) App.Assess.complete('sort');
    } else {
      data.tries[id] = (data.tries[id] || 0) + 1;
      if (data.tries[id] >= App.Assess.REVEAL_AFTER) {
        // third wrong try: show the correct answer by placing it in the right box
        var right = App.FACTS[id].dim === 3 ? '3d' : '2d';
        data.placed[id] = right;
        App.State.save();
        App.Sound.play('tap');
        ctx.feedback('Here is the answer: the ' + App.FACTS[id].name.toLowerCase() + ' goes in the ' + (right === '3d' ? '3D' : '2D') + ' box. ' + WHY[id], 'info');
        selected = null;
        render();
        var shown = el.querySelector('.bin [data-shape="' + id + '"]');
        if (shown) shown.classList.add('pop-in', 'is-revealed');
        if (App.Assess.sortDone(data, ITEMS)) App.Assess.complete('sort');
        ctx.refresh();
        return;
      }
      App.State.save();
      App.Sound.play('bad');
      ctx.feedback('Not quite. ' + WHY[id] + (data.tries[id] === App.Assess.REVEAL_AFTER - 1 ? ' One more try, then I will show you.' : ''), 'bad');
      if (cardEl) App.Anim.shake(cardEl);
    }
    ctx.refresh();
  }

  function render() {
    var data = d();
    var pile = el.querySelector('.pile'), b2 = el.querySelector('[data-drop="2d"] .bin__items'), b3 = el.querySelector('[data-drop="3d"] .bin__items');
    pile.innerHTML = ''; b2.innerHTML = ''; b3.innerHTML = '';
    ITEMS.forEach(function (id) {
      var c = card(id);
      if (!data.placed[id]) pile.appendChild(c);
      else (data.placed[id] === '3d' ? b3 : b2).appendChild(c);
    });
    if (!pile.children.length) pile.innerHTML = '<p class="pile__done">' + App.icon('check') + 'All shapes sorted!</p>';
    el.querySelectorAll('.bin').forEach(function (b) { b.classList.remove('is-target'); });
    el.querySelector('[data-drop="2d"] .bin__count').textContent = b2.children.length;
    el.querySelector('[data-drop="3d"] .bin__count').textContent = b3.children.length;
  }

  App.Activities.sort = {
    mount: function (root, c) {
      el = root; ctx = c; selected = null;
      el.innerHTML =
        '<div class="sort">' +
          '<div class="pile" aria-label="Shapes to sort"></div>' +
          '<div class="bins">' +
            '<div class="bin bin--2d" data-drop="2d" role="button" tabindex="0" aria-label="Flat shapes, 2D box">' +
              '<div class="bin__head"><span class="bin__badge">2D</span><span class="bin__title">Flat shapes</span><span class="bin__sub">length + width</span><span class="bin__count">0</span></div>' +
              '<div class="bin__items"></div>' +
            '</div>' +
            '<div class="bin bin--3d" data-drop="3d" role="button" tabindex="0" aria-label="Solid shapes, 3D box">' +
              '<div class="bin__head"><span class="bin__badge">3D</span><span class="bin__title">Solid shapes</span><span class="bin__sub">length + width + height</span><span class="bin__count">0</span></div>' +
              '<div class="bin__items"></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      el.querySelectorAll('.bin').forEach(function (b) {
        var go = function () { if (selected) place(selected, b.dataset.drop, el.querySelector('.pile [data-shape="' + selected + '"]')); };
        b.addEventListener('click', function (e) { if (!e.target.closest('.shape-card')) go(); });
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
      render();
    },
    progress: function () { var p = d().placed; return Object.keys(p).length / ITEMS.length; },
    guide: function () {
      var n = Object.keys(d().placed).length;
      if (n >= ITEMS.length) return 'Every shape is sorted. Press Next to explore solids.';
      if (selected) return 'Now tap the box where this shape belongs.';
      return 'Drag a shape into the 2D box or the 3D box (' + n + ' of ' + ITEMS.length + ' sorted).';
    },
    pointer: function (level) {
      var before = Object.keys(d().placed).length, sel = selected;
      return {
        find: function () { return selected ? el.querySelector('.bins') : el.querySelector('.pile .shape-card'); },
        /* the hand acts out the drag; only the last hint shows the right box */
        to: function () {
          if (selected) return null;
          var c = el.querySelector('.pile .shape-card');
          if (!c) return null;
          return level >= 2 ? el.querySelector('[data-drop="' + App.FACTS[c.dataset.shape].dim + 'd"]') : el.querySelector('.bins');
        },
        done: function () { return Object.keys(d().placed).length > before || (!sel && !!selected); }
      };
    },
    hints: function () {
      var next = ITEMS.filter(function (k) { return !d().placed[k]; })[0];
      var h = ['Ask yourself: could I hold it like a toy? Solids have height; flat shapes do not.',
               'Shading and side faces mean a solid. One plain face means a flat shape.'];
      if (next) h.push('Card ' + (ITEMS.indexOf(next) + 1) + ' is like ' + (App.FACTS[next].dim === 3 ? 'a box, ball, can or party hat.' : 'a drawing on paper.'));
      return h;
    }
  };
})();
