/* ==========================================================
   progress.js – stage-based progress bar in the footer + XP pill.
   Progress comes only from completed learning milestones and the
   current activity's task progress, never from screen visits.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var stepsEl, fillEl, xpEl, xpPill, taskFrac = 0;

  function barStages() { return App.STAGES.filter(function (s) { return s.inBar; }); }

  var Progress = {
    init: function () {
      stepsEl = document.getElementById('progressSteps');
      fillEl = document.getElementById('progressFill');
      xpEl = document.getElementById('xpValue');
      xpPill = document.getElementById('xpPill');
      stepsEl.innerHTML = '';
      barStages().forEach(function (st, i) {
        var li = App.el('li', 'pstep');
        li.dataset.stage = st.id;
        li.innerHTML =
          '<span class="pstep__dot" aria-hidden="true">' +
            '<span class="pstep__num">' + (i + 1) + '</span>' +
            App.icon('check', 'pstep__ok') + App.icon('lock', 'pstep__lock') +
          '</span><span class="pstep__label" aria-hidden="true">' + st.title + '</span>';
        stepsEl.appendChild(li);
      });
      this.render();
    },
    /* fraction (0-1) of the current activity's tasks that are done */
    setTask: function (frac) { taskFrac = Math.max(0, Math.min(1, frac || 0)); this.render(); },
    render: function () {
      var s = App.State.get(), stages = barStages(), cur = App.STAGES[s.stage];
      var done = 0;
      stages.forEach(function (st, i) {
        var li = stepsEl.children[i], idx = App.STAGES.indexOf(st);
        var state = s.completed[st.id] ? 'done' : (cur && cur.id === st.id ? 'active' : (idx <= s.unlocked ? 'open' : 'locked'));
        if (s.completed[st.id]) done++;
        li.className = 'pstep is-' + state + (cur && cur.id === st.id ? ' is-current' : '');
        // display only: the bar shows progress, it is not a way to jump between stages
        li.setAttribute('aria-label', 'Stage ' + (i + 1) + ', ' + st.title + ': ' + { done: 'completed', active: 'in progress', open: 'open', locked: 'locked' }[state]);
        if (cur && cur.id === st.id) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      // the fill reaches the current dot plus the share of tasks done in this stage
      var curIdx = stages.findIndex(function (st) { return cur && st.id === cur.id; });
      var pos;
      if (curIdx < 0) pos = done >= stages.length ? 1 : 0;
      else {
        var segs = stages.length - 1;
        var frac = s.completed[cur.id] ? 1 : taskFrac;
        pos = Math.min(1, (curIdx + frac) / segs);
      }
      fillEl.style.width = (pos * 100) + '%';
      xpEl.textContent = App.State.xp();
    },
    xpBump: function (pts) {
      this.render();
      if (!pts) return;
      App.Anim.pop(xpPill);
      var f = App.el('span', 'xp-float', '+' + pts);
      xpPill.appendChild(f);
      setTimeout(function () { f.remove(); }, 1100);
    },
    celebrate: function (stageId) {
      this.render();
      var li = stepsEl.querySelector('[data-stage="' + stageId + '"]');
      if (!li) return;
      li.classList.add('is-celebrate');
      setTimeout(function () { li.classList.remove('is-celebrate'); }, 1200);
    }
  };
  App.Progress = Progress;

  /* "MISSION PASSED" banner shown once when a stage is completed */
  var missionTimer = null;
  App.Mission = {
    lockUntil: 0,
    locked: function () { return Date.now() < App.Mission.lockUntil; },
    show: function (stageId) {
      var box = document.getElementById('mission'), st = App.STAGES.filter(function (x) { return x.id === stageId; })[0];
      var s = App.State.get(), xp = 0;
      Object.keys(s.awards).forEach(function (k) { if (k.indexOf(stageId + ':') === 0) xp += s.awards[k]; });
      document.getElementById('missionStage').textContent = st ? st.title : '';
      document.getElementById('missionXp').textContent = '+' + xp + ' XP';
      box.classList.remove('is-show'); void box.offsetWidth;
      box.classList.add('is-show');
      box.setAttribute('aria-hidden', 'false');
      clearTimeout(missionTimer);
      missionTimer = setTimeout(App.Mission.hide, 2800);
      box.onclick = App.Mission.hide;
      // Next stays locked for 2 s so the learner sees the result before moving on
      App.Mission.lockUntil = Date.now() + 2000;
      if (App.Nav) { App.Nav.refresh(); setTimeout(function () { App.Nav.refresh(); }, 2050); }
    },
    hide: function () {
      var box = document.getElementById('mission');
      box.classList.remove('is-show');
      box.setAttribute('aria-hidden', 'true');
    }
  };
})();
