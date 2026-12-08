/* Intro – the title and art only; Pip (narrator.js) explains the project aloud. */
(function () {
  'use strict';
  var App = window.App;

  function start() {
    var s = App.State.get();
    s.unlocked = Math.max(s.unlocked, 1);
    App.State.save();
    App.Sound.play('open');
    // resume where the learner stopped, otherwise begin with stage 1
    var resume = Math.min(Math.max(1, s.resumeStage || 1), s.unlocked);
    App.Nav.go(resume);
  }

  function scene() {
    var D = App.Shapes.draw;
    var g = '';
    // garden plot on paper (2D plan) on the left
    g += '<rect x="40" y="70" width="330" height="250" rx="14" fill="#fffdf6" stroke="#d9cfb8" stroke-width="3"/>';
    g += '<path d="M40 110h330M40 150h330M40 190h330M40 230h330M40 270h330M80 70v250M120 70v250M160 70v250M200 70v250M240 70v250M280 70v250M320 70v250" stroke="#efe6d2" stroke-width="1.5"/>';
    g += D('rectangle', 70, 90, 120, 90, { color: '#e2558f' });
    g += D('circle', 230, 95, 90, 90, { color: '#4fb3e8' });
    g += D('square', 80, 215, 70, 70, { color: '#f6a800' });
    g += D('triangle', 200, 215, 90, 80, { color: '#7cb342' });
    // arrow
    g += '<path d="M392 195h70M448 180l18 15-18 15" stroke="#410099" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    // 3D garden on the right
    g += '<ellipse cx="660" cy="300" rx="190" ry="40" fill="#bfe3a0"/>';
    g += D('cylinder', 520, 205, 30, 90, { color: '#8a5a32' }) + D('cone', 490, 90, 90, 140, { color: '#4f9a2f' });
    g += D('cuboid', 590, 240, 150, 60, { color: '#c58b52' });
    g += D('cylinder', 750, 230, 80, 70, { color: '#a7b1bb' });
    g += D('pyramid', 690, 150, 70, 80, { color: '#f0c94a' });
    g += D('sphere', 800, 120, 46, 46, { color: '#ffd23f' }) + D('cylinder', 815, 160, 16, 120, { color: '#55606b' });
    return App.Shapes.wrap(g, 880, 360, 'intro__art');
  }

  App.Activities.intro = {
    mount: function (el, ctx) {
      el.innerHTML =
        '<div class="intro">' +
          '<h2 class="intro__title">Design a Garden with 2D and 3D Shapes</h2>' +
          '<div class="intro__art-wrap">' + scene() + '</div>' +
        '</div>';
      void ctx;
    },
    guide: function () { return App.Narrator && App.Narrator.isOpen() ? '' : 'Press Start to begin your garden project.'; },
    pointer: function () { return { find: function () { return App.$next(); }, done: function () { return false; } }; },
    hints: function () { return ['Press the button in the bottom-right corner to begin.']; },
    cta: function () { return { label: 'Start', enabled: true, action: start }; }
  };
})();
