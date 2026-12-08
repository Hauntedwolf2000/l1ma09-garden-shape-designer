/* ==========================================================
   narrator.js – "Pip", the voice-over character.
   Pip slides into the frame, the rest of the screen goes dark so the
   learner focuses on Pip, and each line is spoken aloud (Web Speech
   API) with a caption bubble. Each stage is narrated once; the >> button
   skips it. Sound off = captions only, auto-advancing.
   The words come from narration.js (App.NARRATION). A recorded clip
   vo/<clip id>.mp3 (made with VO Studio) plays when it exists; otherwise
   the browser voice reads the line.
   Nothing is recorded or sent anywhere.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  /* the lines themselves live in narration.js (Output root, read by VO Studio) */
  var SCRIPT = App.NARRATION || {}, IDS = App.NARRATION_IDS || {};
  var clip = null, noClip = {}, curKey = null;   // recorded clip playing now; clips known to be missing

  /* Pip: half-body character image (generated with Codex image generation), rises from above the footer */
  var PIP = '<img class="pip" src="Assets/Images/Characters/pip-half.png" alt="" draggable="false">';
  var SKIP_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l7 6-7 6zM13 6l7 6-7 6z" fill="currentColor"/></svg>';

  var root, bubble, textEl, playBtn, nextBtn, replayBtn, lines = [], idx = 0, onDone = null, timer = null, open = false, needTap = false, voice = null;

  function muted() { return App.State.get().muted; }
  function canSpeak() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function'; }
  function pickVoice() {
    if (!canSpeak()) return null;
    var vs = window.speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    var pref = [/Google UK English Female/i, /Microsoft (Libby|Sonia|Aria|Jenny|Zira)/i, /Samantha|Karen|Moira|Tessa/i, /en-GB/i, /en-IN/i];
    for (var i = 0; i < pref.length; i++) { var v = vs.filter(function (x) { return pref[i].test(x.name) || pref[i].test(x.lang); })[0]; if (v) return v; }
    return vs[0] || null;
  }
  function activated() { return !navigator.userActivation || navigator.userActivation.hasBeenActive; }

  function build() {
    root = document.getElementById('narrator');
    root.innerHTML =
      '<div class="narrator__shade"></div>' +
      '<div class="narrator__pip">' + PIP + '</div>' +
      '<button type="button" class="narrator__skip" aria-label="Skip the voice-over" title="Skip">' + SKIP_ICO + '</button>' +
      '<div class="narrator__bubble" role="dialog" aria-modal="true" aria-label="Pip says">' +
        '<p class="narrator__name">Pip</p>' +
        '<p class="narrator__text" aria-live="polite"></p>' +
        '<div class="narrator__ctrl">' +
          '<button type="button" class="btn btn--accent narrator__play" hidden>' + App.icon('sound') + 'Tap to listen</button>' +
          '<button type="button" class="icon-btn icon-btn--soft narrator__replay" aria-label="Say it again" data-tip="Say it again">' + App.icon('restart') + '</button>' +
          '<button type="button" class="btn btn--primary narrator__next"></button>' +
        '</div>' +
        '<span class="narrator__dots"></span>' +
      '</div>';
    bubble = root.querySelector('.narrator__bubble');
    textEl = root.querySelector('.narrator__text');
    playBtn = root.querySelector('.narrator__play');
    nextBtn = root.querySelector('.narrator__next');
    replayBtn = root.querySelector('.narrator__replay');
    root.querySelector('.narrator__skip').addEventListener('click', function () { App.Sound.play('tap'); close(); });
    playBtn.addEventListener('click', function () { needTap = false; playBtn.hidden = true; speakCurrent(); });
    nextBtn.addEventListener('click', function () { advance(true); });
    replayBtn.addEventListener('click', function () { speakCurrent(); });
    document.addEventListener('keydown', function (e) { if (open && e.key === 'Escape') { e.preventDefault(); close(); } });
    if (canSpeak()) { voice = pickVoice(); window.speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); }; }
  }

  function talking(on) { root.classList.toggle('is-talking', !!on); }
  function stopAudio() { clearTimeout(timer); if (clip) { clip.onended = clip.onerror = null; clip.pause(); clip = null; } if (canSpeak()) window.speechSynthesis.cancel(); talking(false); }

  function paintLine() {
    textEl.textContent = lines[idx];
    nextBtn.textContent = idx < lines.length - 1 ? 'Next' : 'Got it';
    root.querySelector('.narrator__dots').innerHTML = lines.length > 1 ? lines.map(function (l, i) { return '<i class="' + (i === idx ? 'is-on' : '') + '"></i>'; }).join('') : '';
    if (!App.Anim.reduced()) { textEl.classList.remove('is-new'); void textEl.offsetWidth; textEl.classList.add('is-new'); }
  }
  /* speak the current line; when it ends, move on by itself */
  function speakCurrent() {
    stopAudio();
    var line = lines[idx], my = idx;
    var readMs = Math.max(2400, line.split(/\s+/).length * 330 + 900);
    if (muted() || (!canSpeak() && !(IDS[curKey] || [])[my])) { timer = setTimeout(function () { if (open && idx === my) advance(false); }, readMs + 1200); return; }
    if (needTap) { playBtn.hidden = false; return; }
    var id = (IDS[curKey] || [])[my];
    if (id && !noClip[id]) { playClip(id, my, readMs); return; }
    speakLine(line, my, readMs);
  }
  /* recorded voice-over from VO Studio; if the file is missing, the browser voice takes over */
  function playClip(id, my, readMs) {
    var a = clip = new Audio('vo/' + id + '.mp3');
    a.onplaying = function () { talking(true); };
    a.onended = function () { talking(false); clip = null; timer = setTimeout(function () { if (open && idx === my) advance(false); }, 700); };
    a.onerror = function () { if (clip !== a) return; clip = null; noClip[id] = true; if (open && idx === my) speakLine(lines[my], my, readMs); };
    var p = a.play();
    if (p && p.catch) p.catch(function (e) {
      if (clip !== a) return;
      if (e && e.name === 'NotAllowedError') { clip = null; needTap = true; playBtn.hidden = false; }   // browser wants a tap first
    });
  }
  function speakLine(line, my, readMs) {
    if (!canSpeak()) { timer = setTimeout(function () { if (open && idx === my) advance(false); }, readMs + 1200); return; }
    var u = new SpeechSynthesisUtterance(line);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-GB';
    u.rate = .96; u.pitch = 1.15;
    u.onstart = function () { talking(true); };
    u.onend = function () { talking(false); timer = setTimeout(function () { if (open && idx === my) advance(false); }, 700); };
    u.onerror = function (e) {
      talking(false);
      if (e.error === 'not-allowed') { needTap = true; playBtn.hidden = false; return; }   // browser wants a tap first
      if (e.error !== 'interrupted' && e.error !== 'canceled') timer = setTimeout(function () { if (open && idx === my) advance(false); }, readMs);
    };
    // lip-sync fallback for voices that send no start event
    timer = setTimeout(function () { if (open && idx === my && window.speechSynthesis.speaking) talking(true); }, 250);
    window.speechSynthesis.speak(u);
  }
  function advance(byUser) {
    if (!open) return;
    if (byUser) App.Sound.play('tap');
    if (idx < lines.length - 1) { idx++; paintLine(); speakCurrent(); }
    else close();
  }
  function close() {
    if (!open) return;
    open = false;
    stopAudio();
    root.classList.remove('is-open');
    root.classList.add('is-leaving');
    setTimeout(function () { root.classList.remove('is-leaving'); root.hidden = true; }, App.Anim.reduced() ? 0 : 420);
    var fn = onDone; onDone = null;
    if (fn) fn();
    if (App.Nav) App.Nav.refresh();
  }

  App.Narrator = {
    SCRIPT: SCRIPT,
    init: build,
    isOpen: function () { return open; },
    has: function (key) { return !!SCRIPT[key]; },
    /* play a stage's narration; once per stage unless forced (replay button) */
    play: function (key, force, done) {
      var s = App.State.get();
      if (!SCRIPT[key]) { if (done) done(); return; }
      if (!s.narrated) s.narrated = {};
      if (s.narrated[key] && !force) { if (done) done(); return; }
      s.narrated[key] = true; App.State.save();
      if (App.Hints) App.Hints.hide();
      stopAudio();
      lines = SCRIPT[key]; curKey = key; idx = 0; onDone = done || null; open = true;
      needTap = !muted() && !activated();
      playBtn.hidden = !needTap;
      root.hidden = false;
      root.classList.remove('is-leaving');
      void root.offsetWidth;
      root.classList.add('is-open');
      paintLine();
      setTimeout(function () { nextBtn.focus({ preventScroll: true }); if (open) speakCurrent(); }, App.Anim.reduced() ? 0 : 500);
    },
    stop: close
  };
})();
