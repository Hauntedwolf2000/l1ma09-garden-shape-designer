/* ==========================================================
   hints.js – progressive, context-sensitive hints in the footer
   plus a pointing hand (👆) that shows where to act.
   - Opening a hint swaps the progress bar for the hint text.
   - The X button swaps the progress bar back.
   - As soon as the learner performs the pointed action, the hint
     and the hand disappear on their own.
   Activities provide:
     hints()   -> [text, text, ...]  (each level adds help)
     pointer(level) -> { find: () => Element | {el, x, y}, to?: () => Element, done: () => bool }
       (when to() gives an element the hand acts out a drag from find() to it)
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var panel, prog, textEl, levelEl, moreBtn, closeBtn, hintBtn, hand;
  var list = [], level = 0, open = false, ptr = null;

  var Hints = {
    init: function () {
      panel = document.getElementById('hintPanel');
      prog = document.getElementById('progressPanel');
      textEl = document.getElementById('hintText');
      levelEl = document.getElementById('hintLevel');
      moreBtn = document.getElementById('btnHintMore');
      closeBtn = document.getElementById('btnHintClose');
      hintBtn = document.getElementById('btnHint');
      hand = document.getElementById('hintHand');
      hintBtn.addEventListener('click', function () { open ? Hints.more() : Hints.show(); });
      moreBtn.addEventListener('click', function () { Hints.more(); });
      closeBtn.addEventListener('click', function () { Hints.hide(); hintBtn.focus(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) Hints.hide(); });
      window.addEventListener('resize', function () { Hints.reposition(); });
    },
    show: function () {
      var a = App.Nav.activity();
      list = (a && a.hints && a.hints()) || [];
      if (!list.length) return;
      level = 0;
      open = true;
      ptr = a.pointer ? a.pointer(0) : null;
      var s = App.State.get(), id = App.STAGES[s.stage].id;
      s.hints[id] = (s.hints[id] || 0) + 1;
      App.State.save();
      this.paint();
      panel.classList.add('is-open'); prog.classList.add('is-hidden');
      panel.setAttribute('aria-hidden', 'false'); prog.setAttribute('aria-hidden', 'true');
      hintBtn.classList.add('is-active');
      App.Sound.play('open');
      this.reposition();
    },
    more: function () {
      var a = App.Nav.activity();
      list = (a && a.hints && a.hints()) || list;
      level = Math.min(level + 1, list.length - 1);
      if (a && a.pointer) ptr = a.pointer(level);          // point at the newest next step
      this.paint();
      this.reposition();
      App.Anim.pop(textEl);
    },
    paint: function () {
      textEl.textContent = list[level] || '';
      levelEl.textContent = 'Hint ' + (level + 1) + '/' + list.length;
      moreBtn.hidden = list.length < 2;
      moreBtn.disabled = level >= list.length - 1;
    },
    hide: function () {
      ptr = null;
      hand.classList.remove('is-show', 'is-drag');
      if (!open) return;
      open = false;
      panel.classList.remove('is-open'); prog.classList.remove('is-hidden');
      panel.setAttribute('aria-hidden', 'true'); prog.setAttribute('aria-hidden', 'false');
      hintBtn.classList.remove('is-active');
    },
    /* called after every learner action (state change or redraw) */
    check: function () {
      if (!open || !ptr) return;
      var ok = false;
      try { ok = ptr.done(); } catch (e) { ok = false; }
      if (ok) { this.hide(); return; }
      this.reposition();
    },
    /* places the hand so its fingertip touches the target */
    reposition: function () {
      if (!open || !ptr) { hand.classList.remove('is-show', 'is-drag'); return; }
      var t = null;
      try { t = ptr.find(); } catch (e) { t = null; }
      var app = document.getElementById('app'), ar = app.getBoundingClientRect(), sc = App.scale || 1, x, y;
      if (!t) { hand.classList.remove('is-show'); return; }
      if (t.el) { // a point inside a canvas or svg, in that element's own units
        var r = t.el.getBoundingClientRect(), cv = t.el.tagName === 'CANVAS', vb = !cv && t.el.viewBox && t.el.viewBox.baseVal;
        var w = cv ? t.el.width : (vb && vb.width) || r.width, h = cv ? t.el.height : (vb && vb.height) || r.height;
        x = r.left + t.x * r.width / w; y = r.top + t.y * r.height / h;
      } else {
        if (!t.isConnected || !t.getClientRects().length) { hand.classList.remove('is-show'); return; }
        var b = t.getBoundingClientRect();
        x = b.left + b.width / 2; y = b.top + b.height / 2;
      }
      var fresh = !hand.classList.contains('is-show');
      if (fresh) hand.style.transition = 'none';          // appear at the target, glide only between targets
      hand.style.left = ((x - ar.left) / sc) + 'px';
      hand.style.top = ((y - ar.top) / sc) + 'px';
      if (fresh) { void hand.offsetWidth; hand.style.transition = ''; }
      // drag demo: the hand presses on the item and glides to where it goes
      var to = null;
      try { to = ptr.to ? ptr.to() : null; } catch (e2) { to = null; }
      if (to && to.isConnected && to.getClientRects().length) {
        var tb = to.getBoundingClientRect();
        hand.style.setProperty('--dx', ((tb.left + tb.width / 2 - x) / sc) + 'px');
        hand.style.setProperty('--dy', ((tb.top + tb.height / 2 - y) / sc) + 'px');
        hand.classList.add('is-drag');
      } else hand.classList.remove('is-drag');
      hand.classList.add('is-show');
    },
    isOpen: function () { return open; }
  };
  App.Hints = Hints;
})();
