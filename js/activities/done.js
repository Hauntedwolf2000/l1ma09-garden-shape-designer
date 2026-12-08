/* Completion – shown only after every learning milestone is met.
   Shows a certificate with the learner's total XP, and builds the
   project page (like the L1MA09 template) from their own garden. */
(function () {
  'use strict';
  var App = window.App;
  var SKILLS = [
    { icon: 'sort', text: '2D and 3D shapes' },
    { icon: 'moves', text: 'Slides, turns and flips' },
    { icon: 'build', text: 'Solids in buildings' },
    { icon: 'garden', text: 'Garden design' }
  ];

  function describe(row) {
    var f = App.FACTS[row.shape], t;
    if (f.dim === 2) t = 'a 2D shape with ' + (f.sides ? f.sides + ' sides and ' + f.corners + ' corners' : 'no sides and no corners');
    else t = 'a 3D shape with ' + f.faces + ' flat face' + (f.faces === 1 ? '' : 's') + (f.curved ? ', 1 curved surface' : '') + ', ' + f.edges + ' edge' + (f.edges === 1 ? '' : 's') + ' and ' + f.vertices + ' vert' + (f.vertices === 1 ? 'ex' : 'ices');
    return '<li><b>' + f.name + '</b> – ' + t + '. In my garden: ' + row.where.join(', ') + '.</li>';
  }
  function moveLine() {
    var c = App.State.data('garden').counts;
    return 'I used ' + c.slide + ' slide' + (c.slide === 1 ? '' : 's') + ', ' + c.turn + ' turn' + (c.turn === 1 ? '' : 's') + ' and ' + c.flip + ' flip' + (c.flip === 1 ? '' : 's') + ' to arrange my garden.';
  }
  var SEAT_LINE = {
    L: 'Two benches form an L-shaped corner: I turned one bench a quarter turn and slid it to meet the other.',
    row: 'Two benches sit end to end in a long row: I slid one along until their ends met.',
    face: 'Two benches face each other across a gap: I flipped one so it faced the other.'
  };
  var TOUCH_LINE = {
    path: 'Three square path tiles lead visitors through the garden.',
    lamp: 'Two lamp posts, each a sphere on a cylinder, light it in the evening.',
    rocks: 'Two triangle rock gardens fill the corners.'
  };
  function recipeText(r) {
    var parts = Object.keys(r).map(function (k) { var n = App.FACTS[k].name.replace('Square ', '').toLowerCase(); return r[k] + ' ' + n + (r[k] > 1 ? 's' : ''); });
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0];
  }
  /* the learner's own solution, written from their path and their garden */
  function solution() {
    var P = App.Path, sc = P.scenario(), bed = P.pick('bed'), c = P.pick('centre'), lm = App.Build.landmark();
    var bedShape = App.FACTS[App.GARDEN[bed.key].shapes[0]].name.toLowerCase();
    return 'My ' + sc.title + ' ' + sc.solves + '. The flowers grow in a ' + bed.title.toLowerCase() + ', a 2D ' + bedShape + '. At the centre stands a ' + c.title.toLowerCase() + ', a 3D ' + App.FACTS[c.solid].name.toLowerCase() + '. ' +
      SEAT_LINE[P.pick('seat').key] + ' ' + TOUCH_LINE[P.pick('touch').key] + ' Beside the garden stands a ' + lm.name.toLowerCase() + ', built from ' + recipeText(lm.recipe) + '.';
  }
  /* the learner's garden as rendered in 3D when the design was submitted (made locally, never sent) */
  function shot3d() {
    var src = App.State.data('garden').shot;
    return typeof src === 'string' && src.indexOf('data:image/jpeg;base64,') === 0 ? '<figure class="pp__3d"><img src="' + src + '" alt="My garden in 3D"><figcaption>My garden in 3D</figcaption></figure>' : '';
  }
  function decisionsList() {
    var p = App.State.get().path;
    return '<ol class="pp__dec">' + App.Path.QUESTIONS.map(function (q, i) { return '<li><span>' + q.ask + '</span><b>' + q.options[p.q[i]].title + '</b></li>'; }).join('') + '</ol>';
  }
  function projectHTML() {
    var items = App.State.data('garden').items, rows = App.Assess.gardenShapes(items), sc = App.Path.scenario(), lm = App.Build.landmark();
    var theme = App.Path.pick('present').key;
    return '<div class="pp pp--' + theme + '">' +
      '<div class="pp__top"><div><p class="pp__kicker">L1MA09 Project \u00b7 ' + App.Path.pick('present').title + '</p><h1>' + sc.title + '</h1></div><span class="pp__logo"><img src="Assets/Logo/ulipsu-logo.svg" alt="Ulipsu"></span></div>' +
      '<section class="pp__box"><h2>The problem</h2><p><b>Client: ' + sc.client + '.</b> ' + sc.problem + '</p></section>' +
      '<section class="pp__box"><h2>My design decisions</h2>' + decisionsList() + '</section>' +
      '<section class="pp__box"><h2>My solution</h2><p>' + solution() + '</p><div class="pp__pics"><div class="pp__img">' + App.Garden.snapshot(items, 40) + '</div><div class="pp__img pp__img--lm">' + lm.svg + '</div></div>' + shot3d() + '</section>' +
      '<section class="pp__box"><h2>Shapes I used and their properties</h2><ul>' + rows.map(describe).join('') + '</ul><p>' + moveLine() + '</p></section>' +
    '</div>';
  }
  function dateText() {
    var s = App.State.get(), d = s.finishedAt ? new Date(s.finishedAt) : new Date();
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function esc(t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function certHTML(forPrint) {
    var s = App.State.get(), name = s.learnerName || '', sc = App.Path.scenario();
    return '<div class="cert' + (forPrint ? ' cert--print' : '') + '">' +
      '<div class="cert__inner">' +
        '<header class="cert__head"><img class="cert__logo" src="Assets/Logo/ulipsu-logo.svg" alt="Ulipsu">' +
        '<p class="cert__kicker">Certificate of Completion</p></header>' +
        '<div class="cert__body">' +
          '<p class="cert__small">This certifies that</p>' +
          (forPrint ? '<p class="cert__name-print">' + (esc(name) || '&nbsp;') + '</p>'
                    : '<input class="cert__name" id="certName" type="text" maxlength="40" autocomplete="off" placeholder="Type your name" aria-label="Your name for the certificate" value="' + esc(name) + '">') +
          '<p class="cert__small">has completed the project</p>' +
          '<h2 class="cert__title">Garden Shape Designer</h2>' +
          '<p class="cert__brief">' + sc.title + ' for ' + sc.client + '</p>' +
        '</div>' +
        '<ul class="cert__skills">' + SKILLS.map(function (k) { return '<li>' + App.icon(k.icon) + '<span>' + k.text + '</span></li>'; }).join('') + '</ul>' +
        '<div class="cert__foot">' +
          '<div class="cert__meta"><b>' + dateText() + '</b><span>Date</span></div>' +
          '<div class="cert__xp">' + App.icon('star') + '<b>' + App.State.xp() + '</b><span>XP earned</span></div>' +
          '<div class="cert__meta"><b>L1MA09</b><span>Project</span></div>' +
        '</div>' +
      '</div></div>';
  }

  function printCert() {
    var area = document.getElementById('printArea');
    area.className = 'print-area print-area--cert';
    area.innerHTML = certHTML(true);
    window.print();
  }
  function printProject() {
    var area = document.getElementById('printArea');
    area.className = 'print-area';
    // a spacer row that repeats on every printed page keeps a white edge (the page itself has no margin)
    var pad = '<table class="print-pad"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>';
    area.innerHTML = projectHTML().replace(/^(<div class="pp[^"]*">)/, '$1' + pad).replace(/<\/div>$/,'</td></tr></tbody></table></div>');
    window.print();
  }
  var view = 'cert';
  function paintView(el) {
    var box = el.querySelector('.done__main');
    box.innerHTML = view === 'cert' ? certHTML(false) : '<div class="done__project">' + projectHTML() + '</div>';
    el.querySelectorAll('.done__tab').forEach(function (b) { var on = b.dataset.view === view; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var nameIn = el.querySelector('#certName');
    if (nameIn) nameIn.addEventListener('input', function () { App.State.get().learnerName = nameIn.value.slice(0, 40); App.State.save(); });
  }

  App.Activities.done = {
    mount: function (el) {
      if (!App.Assess.allLearningDone()) { App.Nav.goId('intro'); return; }
      var s = App.State.get();
      if (!s.finishedAt) { s.finishedAt = new Date().toISOString(); App.State.save(); }
      var items = App.State.data('garden').items;
      el.innerHTML =
        '<div class="done">' +
          '<div class="done__left"><div class="done__main"></div></div>' +
          '<aside class="done__side">' +
            '<div class="done__tabs" role="group" aria-label="Show">' +
              '<button type="button" class="done__tab" data-view="cert">' + App.icon('star') + 'Certificate</button>' +
              '<button type="button" class="done__tab" data-view="project">' + App.icon('report') + 'My project</button>' +
            '</div>' +
            '<div class="done__snap">' + App.Garden.snapshot(items, 18) + '</div>' +
            '<button type="button" class="btn btn--primary btn--block" id="donePrint">' + App.icon('print') + 'Print certificate</button>' +
            '<button type="button" class="btn btn--accent btn--block" id="doneProject">' + App.icon('report') + 'Save project page</button>' +
            '<button type="button" class="btn btn--secondary btn--block" id="doneGarden">' + App.icon('garden') + 'Visit my garden</button>' +
          '</aside>' +
        '</div>';
      view = 'cert';
      paintView(el);
      el.querySelectorAll('.done__tab').forEach(function (b) { b.addEventListener('click', function () { view = b.dataset.view; App.Sound.play('tap'); paintView(el); App.State.get().sawProject = App.State.get().sawProject || view === 'project'; App.State.save(); }); });
      el.querySelector('#donePrint').addEventListener('click', printCert);
      el.querySelector('#doneProject').addEventListener('click', printProject);
      el.querySelector('#doneGarden').addEventListener('click', function () { App.Nav.goId('garden'); });
      if (!App.Anim.reduced()) confetti(el);
    },
    guide: function () {
      var s = App.State.get();
      if (!s.learnerName && view === 'cert') return 'You did it! Type your name on the certificate.';
      if (!s.sawProject) return 'Open My project to read the solution only your path creates.';
      return 'Print your certificate, or save your project page as a PDF.';
    },
    pointer: function () {
      var s0 = App.State.get(), snap = [!!s0.learnerName, !!s0.sawProject, view].join();
      return {
        find: function () {
          var s = App.State.get();
          if (!s.learnerName && view === 'cert') return document.getElementById('certName');
          if (!s.sawProject) return document.querySelector('.done__tab[data-view="project"]');
          return document.getElementById(view === 'cert' ? 'donePrint' : 'doneProject');
        },
        done: function () { var s = App.State.get(); return [!!s.learnerName, !!s.sawProject, view].join() !== snap; }
      };
    },
    hints: function () { return ['Your project page tells the client\u2019s problem, your 7 decisions and your solution. No two paths give the same page. Choose "Save as PDF" in the print window.']; },
    cta: function () { return null; }
  };

  function confetti(el) {
    var box = App.el('div', 'confetti');
    var cols = ['#410099', '#f6a800', '#26a9b8', '#e2558f', '#7cb342'];
    for (var i = 0; i < 40; i++) {
      var p = App.el('i');
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * .6) + 's';
      box.appendChild(p);
    }
    el.appendChild(box);
    setTimeout(function () { box.remove(); }, 3200);
  }
})();
