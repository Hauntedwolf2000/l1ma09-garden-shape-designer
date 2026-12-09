/* ==========================================================
   path.js – branching design brief.
   The learner picks 1 of 3 scenarios (problem statements), then makes
   7 design decisions with 3 options each, spread over the stages.
   Every option links to all three options of the next decision, so
   3 x 3^7 = 6,561 different paths are possible. Each choice really
   changes the stage it belongs to and the final project output.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  var SCENARIOS = [
    { key: 'school', title: 'Play & Learn Garden', client: 'Sunrise Primary School', site: 'school yard',
      problem: 'At break time, children only have a bare, dusty yard. The school wants a safe garden where they can play, dig and rest in the shade.',
      solves: 'gives children a safe place to play, dig and rest',
      need: [{ type: 'sandbox', n: 1 }, { type: 'tree', n: 1 }] },
    { key: 'park', title: 'Calm Corner Park', client: 'Greenview Residents’ Association', site: 'neighbourhood corner',
      problem: 'Older residents have nowhere quiet to sit outdoors. They want a peaceful park with water, shade and comfortable seats.',
      solves: 'gives older residents a quiet, shady place to sit by the water',
      need: [{ type: 'pond', n: 1 }, { type: 'tree', n: 2 }] },
    { key: 'wild', title: 'Butterfly Garden', client: 'City Nature Club', site: 'city centre plot',
      problem: 'Butterflies and birds are disappearing from the city centre. The club needs a garden full of flowers, with water and shelter for wildlife.',
      solves: 'brings butterflies and birds back with flowers, water and shelter',
      need: [{ type: 'bed', n: 2 }, { type: 'pond', n: 1 }, { type: 'tree', n: 1 }] }
  ];

  /* stage: where the decision is asked. Each option says what it changes. */
  var QUESTIONS = [
    { key: 'bed', stage: 'sort', ask: 'Which 2D shape will your flower bed be?',
      options: [
        { key: 'flowerbed', title: 'Rectangle bed', text: '4 sides, 4 corners. Lines up neatly along paths.' },
        { key: 'bedRound', title: 'Round bed', text: 'A circle: no sides, no corners. A turn leaves it unchanged.' },
        { key: 'bedTri', title: 'Triangle bed', text: '3 sides, 3 corners. Fits corners; a flip makes its mirror image.' }
      ] },
    { key: 'centre', stage: 'lab', ask: 'Which 3D solid will be your centrepiece?',
      options: [
        { key: 'fountain', solid: 'cylinder', title: 'Fountain', text: 'A cylinder: 2 flat faces and 1 curved surface.' },
        { key: 'statue', solid: 'pyramid', title: 'Pyramid statue', text: 'A square pyramid: 5 flat faces that meet at a point.' },
        { key: 'lamp', solid: 'sphere', title: 'Globe lamp', text: 'A sphere on a pole: one curved surface, no edges.' }
      ] },
    { key: 'tile', stage: 'moves', ask: 'Which flower-bed tile will you practise moving?',
      options: [
        { key: 'L', title: 'L-tile', text: '4 squares in an L. Its flip is a backwards L.' },
        { key: 'S', title: 'S-tile', text: '4 squares in a zig-zag. A half turn looks the same!' },
        { key: 'P', title: 'P-tile', text: '5 squares shaped like a P. Its flip is a backwards P.' }
      ] },
    { key: 'landmark', stage: 'build', ask: 'Which castle will you build to stand beside your garden?',
      options: [
        { key: 0, title: 'Sandstone fort', text: 'Warm sand walls, round towers and red pointed roofs.' },
        { key: 1, title: 'Grey stone castle', text: 'Cool grey walls with blue pointed roofs.' },
        { key: 2, title: 'Red-brick keep', text: 'Red-brick walls with dark pointed roofs.' }
      ] },
    { key: 'seat', stage: 'garden', ask: 'How will people sit in your garden?',
      options: [
        { key: 'L', title: 'L-shaped corner', text: '2 benches meeting at a corner. Needs a turn.' },
        { key: 'row', title: 'Long bench row', text: '2 benches end to end, facing the same way. Needs a slide.' },
        { key: 'face', title: 'Facing benches', text: '2 benches facing each other across a gap. Needs a flip.' }
      ] },
    { key: 'touch', stage: 'garden', ask: 'Which finishing touch will you add?',
      options: [
        { key: 'path', n: 3, title: 'Stepping path', text: '3 square path tiles for visitors to walk on.' },
        { key: 'lamp', n: 2, title: 'Evening lights', text: '2 lamp posts: spheres on cylinders.' },
        { key: 'rocks', n: 2, title: 'Rock corners', text: '2 triangle rock gardens for the corners.' }
      ] },
    { key: 'present', stage: 'report', ask: 'How will you present your solution to the client?',
      options: [
        { key: 'poster', title: 'Notice-board poster', text: 'Bold and colourful, for everyone to see.' },
        { key: 'blueprint', title: 'Builder’s blueprint', text: 'A blue technical sheet for the builders.' },
        { key: 'brochure', title: 'Visitor brochure', text: 'A friendly leaflet that welcomes visitors.' }
      ] }
  ];

  function st() {
    var s = App.State.get();
    if (!s.path) s.path = { s: null, q: [null, null, null, null, null, null, null] };
    return s.path;
  }

  var Path = {
    SCENARIOS: SCENARIOS,
    QUESTIONS: QUESTIONS,
    scenario: function () { var p = st(); return p.s == null ? null : SCENARIOS[p.s]; },
    /* chosen option object for a decision key (or null) */
    pick: function (key) {
      var p = st();
      for (var i = 0; i < QUESTIONS.length; i++) if (QUESTIONS[i].key === key) return p.q[i] == null ? null : QUESTIONS[i].options[p.q[i]];
      return null;
    },
    answered: function (i) { var p = st(); return i < 0 ? p.s != null : p.q[i] != null; },
    /* index of the first unanswered decision asked at this stage, or -2 if none.
       -1 means the scenario itself (asked on the brief stage). */
    pending: function (stageId) {
      if (stageId === 'brief') return st().s == null ? -1 : -2;
      for (var i = 0; i < QUESTIONS.length; i++) if (QUESTIONS[i].stage === stageId && st().q[i] == null) return i;
      return -2;
    },
    choose: function (i, opt) {
      var p = st();
      if (i < 0) p.s = opt; else p.q[i] = opt;
      App.State.save();
    },
    /* e.g. "S2-3-1-2-1-3-2-2": unique code of this learner's path */
    code: function () {
      var p = st();
      return 'S' + (p.s == null ? '?' : p.s + 1) + '-' + p.q.map(function (v) { return v == null ? '?' : v + 1; }).join('-');
    },
    bedType: function () { var o = this.pick('bed'); return o ? o.key : 'flowerbed'; },
    /* garden requirements: scenario needs + centrepiece + seating + finishing touch */
    needs: function () {
      var sc = this.scenario(), map = {}, order = [];
      var add = function (type, n) { if (!map[type]) { map[type] = 0; order.push(type); } map[type] += n; };
      var bed = this.bedType();
      add(bed, 1);
      if (sc) sc.need.forEach(function (r) { var t = r.type === 'bed' ? bed : r.type; if (t === bed) map[bed] = Math.max(map[bed], r.n); else add(t, r.n); });
      var c = this.pick('centre'); if (c) add(c.key, 1);
      add('bench', 2);
      var t = this.pick('touch'); if (t) add(t.key, t.n);
      return order.map(function (k) { return { type: k, n: map[k] }; });
    },

    /* the decision network, drawn like the brief diagram:
       Start -> Scenario (3) -> Q1..Q7 (3 each), every node linked to all
       three of the next column. The learner's path is highlighted. */
    mapSVG: function (opts) {
      opts = opts || {};
      var W = opts.w || 980, H = opts.h || 118, p = st(), cols = 8;
      var cur = opts.current == null ? -9 : opts.current;     // -1 scenario, 0..6 question
      var left = 70, right = 20, top = 26, bot = 14;
      var dx = (W - left - right) / (cols - 1), dy = (H - top - bot) / 2;
      var cx = function (c) { return left + c * dx; }, cy = function (r) { return top + r * dy; };
      var chosen = function (c) { return c === 0 ? p.s : p.q[c - 1]; };
      var COL = ['#2f80d1', '#46a832', '#8e44c9'];
      var nr = Math.min(11, dy * .36), s = '';
      // all links, faint
      for (var c = 0; c < cols - 1; c++) for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++)
        s += '<line x1="' + cx(c) + '" y1="' + cy(a) + '" x2="' + cx(c + 1) + '" y2="' + cy(b) + '" stroke="#d9d2ea" stroke-width="1.2"/>';
      // start links
      for (a = 0; a < 3; a++) s += '<line x1="24" y1="' + cy(1) + '" x2="' + cx(0) + '" y2="' + cy(a) + '" stroke="#d9d2ea" stroke-width="1.2"/>';
      // the learner's path
      var px = 24, py = cy(1);
      for (c = 0; c < cols; c++) {
        var v = chosen(c);
        if (v == null) break;
        s += '<line x1="' + px + '" y1="' + py + '" x2="' + cx(c) + '" y2="' + cy(v) + '" stroke="#f6a800" stroke-width="4" stroke-linecap="round"/>';
        px = cx(c); py = cy(v);
      }
      s += '<circle cx="24" cy="' + cy(1) + '" r="' + (nr + 2) + '" fill="#410099"/><path d="M' + (21) + ' ' + (cy(1) - 5) + 'l8 5-8 5z" fill="#fff"/>';
      for (c = 0; c < cols; c++) {
        var label = c === 0 ? 'Brief' : 'Q' + c, isCur = (c - 1) === cur;
        s += '<text x="' + cx(c) + '" y="12" text-anchor="middle" font-size="12" font-weight="800" fill="' + (isCur ? '#f6a800' : '#410099') + '">' + label + '</text>';
        for (var r = 0; r < 3; r++) {
          var on = chosen(c) === r, future = chosen(c) == null;
          s += '<circle cx="' + cx(c) + '" cy="' + cy(r) + '" r="' + nr + '" fill="' + (on ? COL[r] : '#fff') + '" stroke="' + COL[r] + '" stroke-width="' + (on ? 3 : 2) + '" opacity="' + (future && !isCur ? .45 : 1) + '"/>' +
               '<text x="' + cx(c) + '" y="' + (cy(r) + 4) + '" text-anchor="middle" font-size="' + Math.round(nr * 1.05) + '" font-weight="800" fill="' + (on ? '#fff' : COL[r]) + '" opacity="' + (future && !isCur ? .55 : 1) + '">' + (r + 1) + '</text>';
        }
        if (isCur) s += '<rect class="pmap__cur" x="' + (cx(c) - nr - 6) + '" y="' + (top - nr - 6) + '" width="' + (2 * nr + 12) + '" height="' + (2 * dy + 2 * nr + 12) + '" rx="' + (nr + 6) + '" fill="none" stroke="#f6a800" stroke-width="2.5" stroke-dasharray="5 4"/>';
      }
      return '<svg class="pmap" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Your decision path: ' + this.code() + '">' + s + '</svg>';
    }
  };

  App.Path = Path;
})();
