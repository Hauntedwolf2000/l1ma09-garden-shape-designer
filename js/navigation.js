/* ==========================================================
   navigation.js – stage routing, header icon buttons, footer CTAs,
   task line, feedback chip and tooltips.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  App.STAGES = [
    { id: 'intro',  title: 'Garden Shape Designer', inBar: false },
    { id: 'brief',  title: 'Choose Your Brief', inBar: false },
    { id: 'sort',   title: 'Sort Shapes',  inBar: true, icon: 'sort' },
    { id: 'lab',    title: 'Shape Lab',    inBar: true, icon: 'lab' },
    { id: 'moves',  title: 'Move Lab',     inBar: true, icon: 'moves' },
    { id: 'build',  title: 'Build It',     inBar: true, icon: 'build' },
    { id: 'garden', title: 'Design Garden', inBar: true, icon: 'garden' },
    { id: 'report', title: 'Garden Report', inBar: true, icon: 'report' },
    { id: 'done',   title: 'Project Complete', inBar: false }
  ];
  App.Activities = App.Activities || {};

  var host, titleEl, taskEl, fbEl, btnBack, btnNext, btnNextLabel, btnRestart, btnHint, btnSound;
  var current = null, fbTimer = null, restartArmed = false, restartTimer = null;

  var ctx = {
    task: function (t) { taskEl.textContent = t || ''; },
    feedback: function (msg, kind) {
      clearTimeout(fbTimer);
      fbEl.className = 'feedback' + (msg ? ' is-show is-' + (kind || 'info') : '');
      fbEl.innerHTML = msg ? (kind === 'ok' ? App.icon('check') : kind === 'bad' ? '<span class="feedback__mark" aria-hidden="true">!</span>' : '') + '<span>' + msg + '</span>' : '';
      if (msg && kind === 'bad') App.Anim.shake(fbEl);
      if (msg) fbTimer = setTimeout(function () { fbEl.classList.remove('is-show'); }, kind === 'bad' ? 7000 : 5000);
    },
    refresh: function () { Nav.refresh(); },
    complete: function (id) { App.Assess.complete(id); },
    next: function () { Nav.go(App.State.get().stage + 1); }
  };

  var Nav = {
    init: function () {
      host = document.getElementById('stageHost');
      titleEl = document.getElementById('stageTitle');
      taskEl = document.getElementById('taskText');
      fbEl = document.getElementById('feedback');
      btnBack = document.getElementById('btnBack');
      btnNext = document.getElementById('btnNext');
      btnNextLabel = document.getElementById('btnNextLabel');
      btnRestart = document.getElementById('btnRestart');
      btnHint = document.getElementById('btnHint');
      btnSound = document.getElementById('btnSound');

      btnBack.addEventListener('click', function () { Nav.go(App.State.get().stage - 1); });
      btnNext.addEventListener('click', function () {
        if (btnNext.disabled || btnNext._busy || (App.Mission && App.Mission.locked())) return;
        btnNext._busy = true; setTimeout(function () { btnNext._busy = false; }, 350); // no double actions
        var c = Nav.cta();
        if (c && c.action) c.action();
      });
      btnRestart.addEventListener('click', Nav.restart);
      btnSound.addEventListener('click', function () {
        var s = App.State.get(); s.muted = !s.muted; App.State.save(); Nav.paintSound();
        if (s.muted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
        if (!s.muted) App.Sound.play('tap');
      });
      this.paintSound();
      initTooltips();
      // every saved learner action refreshes the guide line, CTA and hint state
      var queued = false;
      App.State.onChange(function () {
        if (queued) return; queued = true;
        Promise.resolve().then(function () { queued = false; if (current) Nav.refresh(); });
      });
    },
    paintSound: function () {
      var m = App.State.get().muted;
      btnSound.classList.toggle('is-muted', m);
      btnSound.setAttribute('aria-pressed', m ? 'true' : 'false');
      btnSound.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound');
      btnSound.setAttribute('data-tip', m ? 'Sound off' : 'Sound on');
    },
    activity: function () { return current; },
    goId: function (id) { this.go(App.STAGES.findIndex(function (s) { return s.id === id; })); },
    go: function (i) {
      var s = App.State.get();
      if (i < 0 || i >= App.STAGES.length || i > s.unlocked) return;
      if (App.STAGES[i].id === 'done' && !App.Assess.allLearningDone()) return;
      s.stage = i; App.State.save();
      this.mount();
    },
    mount: function () {
      var s = App.State.get(), st = App.STAGES[s.stage];
      if (current && current.unmount) current.unmount();
      App.Hints.hide();
      ctx.feedback('');
      host.innerHTML = '';
      titleEl.textContent = st.id === 'intro' || st.id === 'done' ? 'Garden Shape Designer' : st.title;
      // branching brief: an unanswered decision for this stage is shown before the stage itself
      var dq = st.id === 'brief' ? -1 : App.Path.pending(st.id);
      if (dq > -2) { App.Activities.decide.q = dq; current = App.Activities.decide; }
      else current = App.Activities[st.id];
      var wrap = App.el('section', 'stage stage--' + st.id);
      wrap.setAttribute('aria-label', st.title);
      host.appendChild(wrap);
      if (!App.Anim.reduced()) wrap.classList.add('stage-enter');
      ctx.task('');
      current.mount(wrap, ctx);
      disarmRestart();
      this.refresh();
      // Pip explains each screen the first time it opens
      if (App.Narrator) App.Narrator.play(st.id);
    },
    cta: function () {
      var s = App.State.get(), st = App.STAGES[s.stage];
      var c = current && current.cta ? current.cta() : null;
      if (c) return c;
      if (st.id === 'done') return null;
      var isLast = s.stage === App.STAGES.length - 2;
      return { label: isLast ? 'Finish' : 'Next', enabled: !!s.completed[st.id], action: function () { Nav.go(s.stage + 1); }, primary: true };
    },
    refresh: function () {
      var s = App.State.get(), st = App.STAGES[s.stage];
      var c = this.cta();
      btnNext.hidden = !c;
      if (c) {
        btnNextLabel.textContent = c.label;
        var held = App.Mission && App.Mission.locked();
        btnNext.disabled = !c.enabled || held;
        btnNext.classList.toggle("is-held", !!held);
        btnNext.classList.toggle('is-ready', !!c.enabled && !held && (/^Next/.test(c.label) || c.label === 'Finish' || c.label === 'Start' || c.label === 'Lock in choice'));
      }
      btnBack.disabled = s.stage === 0;
      btnBack.hidden = st.id === 'intro';
      btnHint.disabled = !(current && current.hints);
      btnRestart.disabled = st.id === 'intro' && s.unlocked === 0 && !Object.keys(s.awards).length;   // nothing to clear yet
      btnRestart.setAttribute('aria-label', 'Start the whole project again');
      if (!restartArmed) btnRestart.setAttribute('data-tip', 'Start over');
      App.Progress.setTask(current && current.progress ? current.progress() : 0);
      if (current && current.guide) { var g = ''; try { g = current.guide(); } catch (e) { g = ''; } if (g && taskEl.textContent !== g) { taskEl.textContent = g; taskEl.classList.remove('is-new'); void taskEl.offsetWidth; taskEl.classList.add('is-new'); } }
      App.Hints.check();
    },
    /* first click arms the restart button, second click within 3 s resets */
    restart: function () {
      var s = App.State.get(), st = App.STAGES[s.stage];
      if (!restartArmed) {
        restartArmed = true;
        btnRestart.classList.add('is-armed');
        btnRestart.setAttribute('data-tip', 'Click again to start the whole project over');
        showTip(btnRestart);
        restartTimer = setTimeout(disarmRestart, 3000);
        return;
      }
      disarmRestart();
      // the whole project starts over from the intro: saved progress, XP, choices and name are cleared
      if (App.Narrator) App.Narrator.stop();
      App.Hints.hide();
      if (App.Mission) { App.Mission.lockUntil = 0; App.Mission.hide(); }
      App.State.resetAll();
      App.Progress.render();
      Nav.go(0);
    }
  };
  function disarmRestart() {
    restartArmed = false; clearTimeout(restartTimer);
    if (btnRestart) { btnRestart.classList.remove('is-armed'); hideTip(); }
  }

  /* ---------- tooltips for icon buttons (hover + keyboard focus) ---------- */
  var tipEl, tipFor = null;
  function initTooltips() {
    tipEl = document.getElementById('tooltip');
    document.addEventListener('pointerover', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && e.pointerType === 'mouse') showTip(t); });
    document.addEventListener('pointerout', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && t === tipFor) hideTip(); });
    document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && t.matches(':focus-visible')) showTip(t); });
    document.addEventListener('focusout', hideTip);
  }
  function showTip(t) {
    tipFor = t;
    tipEl.textContent = t.getAttribute('data-tip');
    tipEl.classList.add('is-show');
    var r = t.getBoundingClientRect(), tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
    var below = r.top < 120;
    var left = Math.max(6, Math.min(window.innerWidth - tw - 6, r.left + r.width / 2 - tw / 2));
    tipEl.style.left = left + 'px';
    tipEl.style.top = (below ? r.bottom + 8 : r.top - th - 8) + 'px';
  }
  function hideTip() { tipFor = null; if (tipEl) tipEl.classList.remove('is-show'); }

  App.Nav = Nav;
  App.$next = function () { return document.getElementById('btnNext'); };
  App.ctx = ctx;
})();
