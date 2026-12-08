/* ==========================================================
   narration.js – every voice-over line Pip says, one clip per line.
   VO Studio (Digital_project/VO_Studio) reads this file: open the
   Output folder there to make a clip for each line in your own voice.
   Clips go to vo/<clip id>.mp3 and Pip plays them; a line with no clip
   is spoken by the browser voice. Edit wording here only; after a
   change, make that clip again in VO Studio.
   NARRATION  clip id -> the words (what VO Studio records)
   SCREENS    stage id -> the clips Pip says on that screen, in order
   ========================================================== */
(function () {
  'use strict';
  var NARRATION = window.NARRATION = {
    intro1: "Hi, I’m Pip, your design partner!",
    intro2: "Your objective: become a garden designer who uses shapes and moves to solve a real problem.",
    intro3: "What will you solve? Three clients each have a problem that only a well-designed garden can fix. You will pick one and design the garden that fixes it.",
    intro4: "On this journey you will make seven design decisions, sort shapes, test solids, move tiles and rebuild buildings. Then you will lay out your own garden.",
    intro5: "What will you learn? How flat 2D shapes differ from solid 3D shapes, how slides, turns and flips move a shape, and how real buildings are made of solids.",
    intro6: "Every choice changes your project, so no two gardens are the same. Press Start when you are ready!",
    n_brief: "Meet your three clients. Read each problem, then pick the one you most want to solve.",
    n_sort: "First, a choice about your flower bed. Then sort ten shapes: flat ones in one box, solid ones in the other.",
    n_lab: "Welcome to the Shape Lab. Choose your centrepiece, then turn each solid to find every face, edge and corner.",
    n_moves: "Time to move tiles! Slide, turn and flip your tile onto its outline. Then look at some pictures and name the move that made each change.",
    n_build: "Real buildings are made of solids. Pick your landmark, then rebuild each structure with the right 3D shapes.",
    n_garden: "Now build your garden in 3D! Choose the seating and a finishing touch, then place every piece your client asked for. Flat 2D shapes lie on the lawn; solids stand up.",
    n_report: "Last step: describe the shapes in your garden. Flat or solid? How many sides, faces, edges and corners?",
    n_done: "You did it! Your certificate shows all the XP you earned. Open My project to see the solution only your choices could create."
  };
  var SCREENS = {
    intro: ['intro1', 'intro2', 'intro3', 'intro4', 'intro5', 'intro6'],
    brief: ['n_brief'],
    sort: ['n_sort'],
    lab: ['n_lab'],
    moves: ['n_moves'],
    build: ['n_build'],
    garden: ['n_garden'],
    report: ['n_report'],
    done: ['n_done']
  };
  /* the app reads App.NARRATION (lines per screen) and App.NARRATION_IDS (clip ids per screen) */
  var App = window.App = window.App || {};
  App.NARRATION = {}; App.NARRATION_IDS = SCREENS;
  Object.keys(SCREENS).forEach(function (k) { App.NARRATION[k] = SCREENS[k].map(function (id) { return NARRATION[id]; }); });
})();
