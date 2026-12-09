/* ==========================================================
   state.js – single source of truth for learner progress.
   Saved to localStorage so the learner can resume after reload.
   No personal information is stored or transmitted.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var KEY = 'ulipsu_L1MA09_garden_v2';

  function freshData() {
    return {
      sort: { placed: {}, tries: {} },              // shapeId -> bin, wrong tries per shape
      lab: { order: null, index: 0, found: { edges: [], vertices: [], faces: [] }, solved: {}, tries: {} }, // Shape Lab: 4 solids, one question each
      moves: { index: 0, solved: {}, poses: {} },    // puzzle progress
      build: { index: 0, filled: {}, tries: {} },    // structure slots filled
      garden: { items: [], counts: { slide: 0, turn: 0, flip: 0 }, log: [], uid: 1, view: '3d', submitted: false },
      report: { answers: {}, checked: false, tries: 0 }
    };
  }

  function defaults() {
    return {
      version: 2,
      stage: 0,             // index into App.STAGES
      unlocked: 0,          // highest stage index the learner may open
      completed: {},        // stageId -> true (set only by assessment rules)
      awards: {},           // awardKey -> points (each key awarded once)
      hints: {},            // stageId -> number of hints opened
      attempts: {},         // stageId -> number of checks made
      muted: false,
      path: { s: null, q: [null, null, null, null, null, null, null] }, // branching brief: scenario + 7 decisions (option index 0-2)
      data: freshData(),
      finishedAt: null
    };
  }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && raw.version === 2) {
        var d = defaults();
        Object.keys(d).forEach(function (k) { if (!(k in raw)) raw[k] = d[k]; });
        var fd = freshData();
        Object.keys(fd).forEach(function (k) { if (!raw.data[k]) raw.data[k] = fd[k]; });
        return raw;
      }
    } catch (e) { /* storage unavailable or corrupt – start fresh */ }
    return defaults();
  }

  var s = load();
  var listeners = [];

  App.State = {
    get: function () { return s; },
    data: function (id) { return s.data[id]; },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore quota / private mode */ }
      listeners.forEach(function (fn) { fn(s); });
    },
    onChange: function (fn) { listeners.push(fn); },
    xp: function () {
      return Object.keys(s.awards).reduce(function (t, k) { return t + s.awards[k]; }, 0);
    },
    /* reset only one activity: its data, its completion and the XP earned inside it */
    resetStage: function (id) {
      s.data[id] = freshData()[id];
      delete s.completed[id];
      Object.keys(s.awards).forEach(function (k) { if (k.indexOf(id + ':') === 0) delete s.awards[k]; });
      s.finishedAt = null;
      this.save();
    },
    /* start the whole project over: every saved trace of this project is removed
       (the current save and any older saves of it); only the sound setting is kept */
    resetAll: function () {
      var muted = s.muted;
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ulipsu_L1MA09_garden') === 0) localStorage.removeItem(k); });
      } catch (e) { /* storage blocked: the fresh state below still applies */ }
      s = defaults();
      s.muted = muted;
      this.save();
    }
  };
})();
