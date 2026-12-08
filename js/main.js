/* ==========================================================
   main.js – boot: scale the 16:9 stage to the window, play the
   logo intro (logo starts centred, then glides into the top bar),
   and open the project.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App;

  function fit() {
    var W = 1280, H = 720, vw = window.innerWidth, vh = window.innerHeight;
    var sc = Math.min(vw / W, vh / H);
    App.scale = sc;
    var app = document.getElementById('app');
    app.style.transform = 'translate(' + (-W * sc / 2) + 'px,' + (-H * sc / 2) + 'px) scale(' + sc + ')';
    document.getElementById('rotateMsg').classList.toggle('is-show', vh > vw && vw < 700);
  }

  /* Logo intro: a centred logo moves into its place in the top bar. */
  function logoIntro(done) {
    var target = document.querySelector('.topbar__logo');
    var app = document.getElementById('app');
    if (App.Anim.reduced()) { done(); return; }
    var splash = App.el('div', 'splash');
    var logo = App.el('img', 'splash__logo');
    logo.src = target.getAttribute('src'); logo.alt = '';
    splash.appendChild(logo);
    document.body.appendChild(splash);
    app.classList.add('is-booting');
    var finished = false;
    function finish() {
      if (finished) return; finished = true;
      splash.remove(); app.classList.remove('is-booting'); target.style.visibility = '';
      done();
    }
    target.style.visibility = 'hidden';
    var start = function () {
      // centred size first, then measure where the real logo sits on screen
      var tr = target.getBoundingClientRect(), lr = logo.getBoundingClientRect();
      var dx = (tr.left + tr.width / 2) - (lr.left + lr.width / 2);
      var dy = (tr.top + tr.height / 2) - (lr.top + lr.height / 2);
      var s = tr.height / lr.height;
      logo.animate([
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .3 },
        { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 1 }
      ], { duration: 2000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).onfinish = finish;
      splash.animate([{ backgroundColor: 'rgba(255,255,255,1)' }, { backgroundColor: 'rgba(255,255,255,1)', offset: .55 }, { backgroundColor: 'rgba(255,255,255,0)' }],
        { duration: 2000, easing: 'ease-in-out', fill: 'forwards' });
      setTimeout(finish, 2600); // safety net
    };
    if (logo.complete) start(); else { logo.onload = start; logo.onerror = finish; }
  }

  function boot() {
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    App.Progress.init();
    App.Hints.init();
    // stop the browser's own drag of pictures and links (it is not part of any task)
    document.addEventListener('dragstart', function (e) { e.preventDefault(); });
    App.Nav.init();
    App.Narrator.init();
    var s = App.State.get();
    // returning learners: "Continue" on the intro screen takes them back to where they were
    s.resumeStage = s.stage > 0 && s.stage < App.STAGES.length - 1 ? s.stage : (s.unlocked >= 1 ? Math.min(s.unlocked, App.STAGES.length - 2) : 1);
    s.stage = 0;
    App.State.save();
    logoIntro(function () { App.Nav.mount(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
