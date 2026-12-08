/* ==========================================================
   narration.js – every voice-over line Pip says, by screen.
   Edit the wording here; narrator.js only plays these lines.
   One short narration per screen (each fact said once); it replaces
   on-screen explanation text and never repeats the task line.
   Keys are stage ids from navigation.js.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  /* one short narration per screen; it replaces on-screen explanation text */
  App.NARRATION = {
    intro: [
      'Hi, I’m Pip, your design partner!',
      'Three clients each have a problem that only a well-designed garden can solve. You will pick one and become its designer.',
      'On the way, you will make seven design decisions, sort shapes, test solids, move tiles and build a landmark. Then you will lay out your own garden.',
      'You will learn how 2D and 3D shapes differ, how slides, turns and flips move a shape, and how solids make real buildings.',
      'No two designers end up with the same project. Press Start when you are ready!'
    ],
    brief: ['Meet your three clients. Read each problem, then pick the one you most want to solve.'],
    sort: ['First, a choice about your flower bed. Then sort ten shapes: flat ones in one box, solid ones in the other.'],
    lab: ['Welcome to the Shape Lab. Choose your centrepiece, then turn each solid to find every face, edge and corner.'],
    moves: ['Time to move tiles! Slide, turn and flip your tile onto its outline. Then look at some pictures and name the move that made each change.'],
    build: ['Real buildings are made of solids. Pick your landmark, then rebuild each structure with the right 3D shapes.'],
    garden: ['Now build your garden in 3D! Choose the seating and a finishing touch, then place every piece your client asked for. Flat 2D shapes lie on the lawn; solids stand up.'],
    report: ['Last step: describe the shapes in your garden. Flat or solid? How many sides, faces, edges and corners?'],
    done: ['You did it! Your certificate shows all the XP you earned. Open My project to see the solution only your choices could create.']
  };
})();
