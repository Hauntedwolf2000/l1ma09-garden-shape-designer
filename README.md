# Garden Shape Designer (L1MA09)

A simulation-based digital project. The learner plans a garden with 2D and 3D shapes, using slides, turns and flips, and finishes with a project page like the L1MA09 project template.

## Learning objective
Students will tell 2D shapes apart from 3D shapes. They will see how shapes change when flipped, turned (rotated) and slid. They will look at how real buildings are made of 3D shapes. Then they will create a design using these transformations and shapes, applying geometry to a real-world task.

## Target learner
Level 1 maths (about Grade 3–4, ages 8–10). The learner can name basic shapes and count. No reading-heavy content, no typing.

## Project overview
The source storyboard (Trimmed_L1MA09.docx) asks learners to design a garden layout: flower beds, ponds, trees, benches and a sandbox. They sketch it with 2D shapes, add 3D elements (cylinder and cone trees), apply transformations (for example an L-shaped bench seat), then describe the shapes and their properties on the project template (L1MA09_Project_template.pptx, sample in L1MA09_Project_Sample.pdf).

In this project the learner does each of those steps inside a simulation. The steps that needed a facilitator, a camera or paper materials (gathering thermocol, photographing the model, uploading a PDF) became self-guided interactions. The template page is generated from the learner's own garden and can be saved as a PDF.

## Learning stages

| # | Stage | What the learner does | Completion rule (checked in `assessment.js`) |
|---|-------|----------------------|------------------------------------------|
| – | Logo intro + project introduction | Logo starts centred and glides to its top-bar spot. The introduction then says what the project is, what the learner will do and what they will learn | – |
| – | Choose Your Brief | Picks 1 of 3 client problems (see *Branching design brief*) | A brief is locked in |
| 1 | Sort Shapes | Drags 10 unnamed shapes into a "Flat 2D" or "Solid 3D" box. The name appears once it is sorted correctly | All 10 shapes sorted correctly |
| 2 | Shape Lab | Turns a 3D solid (drag or buttons) and taps every face, edge and vertex. Hidden parts only count once turned into view | 5 solids solved, including at least one with a curved surface |
| 3 | Move Lab | Slides, turns and flips the flower-bed tile they chose (L, S or P) onto an outline. Four puzzles: slide only, turn only, flip only, then all three. Then **Name it**: three before/after pictures where the learner says which move (slide, turn or flip) made the change | All 4 puzzles fit exactly (same cells) and all 3 pictures named |
| 4 | Build It | Rebuilds a lighthouse, a city museum and a water tower by dropping the right 3D solid onto each outline | All 9 parts filled with the correct solid |
| 5 | Design Garden | Places the pieces their brief asks for on a 14 × 9 plot, slides, turns and flips them, arranges the seating they chose, and builds it in a realistic 3D garden (three.js) or on the flat Plan (2D) | Every piece in their brief placed (with counts); the 2 benches form the chosen seat (L corner, row or facing pair); at least one slide, one turn and one flip that visibly change an element |
| 6 | Garden Report | For each shape in **their own** garden: picks 2D or 3D and sets sides/corners, or faces/edges/vertices and whether it has a curved surface | Every card correct |
| – | Certificate + My project | Certificate of Completion with the total XP, the brief, the design-path code, the date and an optional name. "My project" shows the learner's unique project page; both can be printed or saved as PDF | Shown only when stages 1–6 are complete |

Each of stages 1–6 opens with its design decision (Garden asks two) before the activity starts.

## Branching design brief (unique project per learner)
The flow follows the supplied network diagram: **Start → Brief (1/2/3) → Q1 … Q7 (1/2/3 each)**. Every option links to all three options of the next decision, so there are 3 × 3⁷ = **6,561 different paths**. The path map drawing (`App.Path.mapSVG`, orange line = the learner's path) is kept in `path.js` but not shown on screen. Each path has a code such as `S3-3-1-2-3-3-2-2`, printed on the certificate. Choices are locked in once made, and "Start over" on the certificate screen clears them.

### The three problem statements
| # | Brief | Client | Problem | Must include |
|---|---|---|---|---|
| 1 | Play & Learn Garden | Sunrise Primary School | At break time, children only have a bare, dusty yard. The school wants a safe garden where they can play, dig and rest in the shade. | Sandbox, tree |
| 2 | Calm Corner Park | Greenview Residents' Association | Older residents have nowhere quiet to sit outdoors. They want a peaceful park with water, shade and comfortable seats. | Pond, 2 trees |
| 3 | Butterfly Garden | City Nature Club | Butterflies and birds are disappearing from the city centre. The club needs a garden full of flowers, with water and shelter for wildlife. | 2 flower beds, pond, tree |

### The seven decisions and what each one changes
| Q | Asked at | Question | Options (1 / 2 / 3) | What it changes |
|---|---|---|---|---|
| 1 | Sort Shapes | Which 2D shape will your flower bed be? | Rectangle / Round / Triangle bed | The flower bed in the garden palette and requirements, its turn/flip behaviour, the report cards |
| 2 | Shape Lab | Which 3D solid will be your centrepiece? | Fountain (cylinder) / Pyramid statue / Globe lamp (sphere) | The lab opens on that solid (marked ★); the centrepiece becomes a garden requirement |
| 3 | Move Lab | Which flower-bed tile will you practise moving? | L / S / P tile | The tile used in all four puzzles; the S tile looks the same after a half turn, so its turn puzzle needs a quarter turn |
| 4 | Build It | Which landmark will stand beside your garden? | Lighthouse / City museum / Water tower | That structure is built first (marked ★) and appears with its solid recipe on the project page |
| 5 | Design Garden | How will people sit? | L-shaped corner (turn) / Long bench row (slide) / Facing benches (flip) | The seat rule checked in `assessment.js`, the guided steps and the feedback |
| 6 | Design Garden | Which finishing touch will you add? | 3 path tiles / 2 lamp posts / 2 rock gardens | Extra required pieces |
| 7 | Garden Report | How will you present your solution? | Poster / Blueprint / Brochure | The look and wording of the project page |

### How each learner's output differs
The project page is written from the learner's own path and garden. It covers:
- the client and problem statement;
- the path code and all 7 choices;
- a solution paragraph written from those choices (for example: "My Butterfly Garden brings butterflies and birds back… The flowers grow in a triangle bed, a 2D triangle… Two benches face each other across a gap: I flipped one so it faced the other…");
- the learner's own garden plan, the landmark picture and its recipe;
- the shapes they used with their properties, and their slide/turn/flip counts.

It is shown in the chosen presentation style.

## Simulation mechanisms
- **3D solid engine** (`App.Solid3D`, canvas): 7 convex solids built from polygons. Each polygon belongs to a face. Polygons on a curved surface share one face, so a cylinder counts as 2 flat faces + 1 curved surface. Real edges are where two different faces meet, and real vertices are listed for each solid. Back-face culling decides what can be tapped, so the learner has to turn the solid to find hidden parts. A test that turns every solid to 40 views confirmed that every part can be reached and that the counts match `App.FACTS`.
- **Grid transformation engine** (`App.Pose`): a pose is {x, y, quarter-turns, mirrored}. A flip left-right is turn⁻¹ + mirror, and a flip top-bottom is a half-turn + mirror, so poses always match what you see on screen. This was checked against direct cell mirroring for all 8 orientations. When a check fails, the feedback names the problem: wrong place (slide), mirror image (flip) or wrong direction (turn).
- **Garden simulation**: footprint collision, edge limits, turns that are blocked when there is no room, and symmetry awareness (a circle or square looks the same after a turn or flip, so the learner is told this and the move does not count). Seat detection:
  - L corner: two perpendicular 3 × 1 benches that touch along an edge, fill a 3 × 4 box, and cover 3 of its 4 corners. This rules out T shapes and gaps.
  - Row: two parallel benches with their backrests the same way, in one line, touching end to end.
  - Facing pair: two parallel benches lined up with 1 or 2 empty squares between them and their backrests on the outside. Backrest direction comes from the pose: a left-right mirror keeps it, each quarter turn moves it on.
- **3D garden** (`js/garden3d.js`, three.js r147 bundled locally in `js/vendor/`): the learner builds directly in 3D. A mown lawn shows the 14 × 9 squares; there are soft sun shadows, a hedge, trees and a sky. Each element is built from the solids it teaches (tree = cylinder trunk + cones, lamp = cylinder + sphere, bench = cuboids, statue = square pyramid, fountain = cylinders), and flat 2D elements (beds, pond, path, rocks) lie on the lawn. Tap an element to select it (orange frame), drag it to slide it square by square, and use the tools to turn it (animated quarter turn) or flip it (animated mirror). Dragging empty ground walks around the garden; buttons turn and reset the view. Newly added elements drop in. When the design is submitted, a small picture of the 3D garden is saved locally and printed on the project page. Plan (2D) stays available, and is used automatically if WebGL is not available.
- **Drag and drop** with tap-to-select and tap-to-place, plus keyboard support (Enter/Space, and arrow, R, F, V keys in the labs and the garden).

## Guidance, hints and feedback
- **Next-action line**: the task bar under the title always says the one next thing to do (for example "Step 2 of 3: tap every edge of the cone. Then choose Vertices."). It updates after every action and flashes briefly when it changes. Each stage computes it from its live state (`guide()` in each activity).
- **Pointing-hand hint**: the Hint button opens a short hint in the footer and shows a bouncing 👆 on the exact control or spot to use next: a card, a box, a face on the 3D solid, a move button, an empty building slot, a garden tool or a report field. Each stage gives the target through `pointer()`, and the hand follows it when the solid turns or the window resizes.
- **Drag demonstrations**: where a task is drag-and-drop (Sort, Build It, adding garden elements), the hint hand presses on the item and carries it to where it goes, so the drag gesture is shown, not only the tap. In Sort and Build It the first hints show the gesture only; the last hint carries the right item to the right place. Pictures, logos and links can no longer be dragged by the browser itself, and only real drag items show a grab cursor.
- **Automatic dismissal**: once the learner does what the hint points at, the footer hint and the hand close on their own and the progress bar returns. X still closes it by hand.
- **Guided garden**: the garden walks through numbered steps (add each element, make the L-shaped seat, use a flip, a turn and a slide, submit). For the L-seat it searches for a free spot the bench can actually slide to, so the guidance never points at a blocked square.
- **MISSION PASSED**: finishing any stage for the first time shows a full-width "MISSION PASSED" banner with the stage name and the XP earned in that stage (for example "+100 XP"). It fades after about 3 seconds or on a tap. With reduced motion it appears without animation.
- **Recorded voice-over (VO Studio)**: Pip's words are in `narration.js` at the top of Output, one clip id per line (intro1–intro6, n_brief, n_sort, n_lab, n_moves, n_build, n_garden, n_report, n_done). Open the Output folder in VO Studio (`Digital_project/VO_Studio/Start VO Studio.cmd`) to make each clip in your own VoiceStudio voice; clips are saved to `vo/<clip id>.mp3` and Pip plays them. A line with no clip is read by the browser voice. The project id in `project.json` is `L1MA09-GSD` so VO Studio never pairs it with the other L1MA09 build in `Digital_project/output`. Commit and push `vo/` to put new clips on the live site.
- **Pip, the voice-over guide**: a half-body character image generated with Codex image generation (`Assets/Images/Characters/pip-half.png`). Pip rises from the bottom of the workspace, just above the footer; the shade covers only the top bar and workspace, so the footer is never overlapped. Each line is spoken aloud with the browser's built-in speech (Web Speech API), with a caption bubble. Pip explains the project on the intro in 6 short lines: a greeting, the objective, what you will solve, the journey, what you will learn, and how to start (they replace the old text boxes) and introduces each stage in one line, once per learner. Next / Got it, the replay icon, Esc or the **▸▸** button (bottom-right, icon only) control it. If the browser blocks audio until the first tap, a "Tap to listen" button appears. With sound off or no voice, the captions move on by themselves. No audio files are downloaded and nothing is sent anywhere. The top-bar "Hear Pip again" button was removed.
- **No stale instructions**: the task line never refers to Pip after Pip leaves (the intro line is now "Press Start to begin your garden project."), and no hint refers to tapping the progress bar.
- **Correct answer after 3 wrong tries**: on every checked task, the third wrong try shows the answer (`App.Assess.REVEAL_AFTER = 3`), and that item earns no XP. The second wrong try warns "One more try, then I will show you".
  - Sort: the shape moves itself into the right box.
  - Shape Lab: the right face, edge and vertex counts are filled in and marked on the solid.
  - Move Lab: the shortest solution is played move by move.
  - Build It: the slot is filled with the right solid.
  - Report: the wrong cards are filled in with the right values.
  - Move Lab "Name it": the right move is shown with its explanation.
- **One place for each action**: every Check / Next action is the single button in the footer's bottom-right (Start, Lock in choice, Check my counts, Check fit, Next puzzle, Next structure, Check report, Submit design, Next, Finish). The duplicate in-panel buttons ("Start designing", "Continue designing", the separate Check and Next buttons) were removed. Repeated subtitles on the decision screens were removed too, because Pip says them.
- **No repeated text**: hints explain the idea behind a step (e.g. "Dashed lines are hidden parts") rather than repeating the task line, and success messages appear once (task line or feedback, not both).

## Objective-to-activity mapping
| Objective part | Activities |
|---|---|
| Tell 2D shapes from 3D shapes | Sort Shapes; Shape Lab (faces, edges, vertices, curved surfaces); realistic 3D garden where solids stand and flat shapes lie on the lawn; 2D/3D choice on each report card |
| See flipping, turning and sliding | Move Lab (one transformation per puzzle, then mixed); live move log; feedback that names the needed transformation; "Name it" round where the learner identifies slide, turn or flip from before/after pictures and is told the shape keeps its size and shape; animated turns and mirror flips in the 3D garden |
| Analyse real-world architecture | Build It: three structures rebuilt from solids, each with its "recipe" (e.g. Water tower = 1 cylinder + 1 cube + 1 sphere) |
| Create designs using transformations and shapes | Design Garden (storyboard elements, L-shaped seat, slide/turn/flip required); Garden Report and PDF project page |

## Type hierarchy
One size per role, set as CSS variables in `style.css` and used everywhere (the earlier 21 ad-hoc sizes were replaced):

| Token | Size | Font | Used for |
|---|---|---|---|
| hero | 72 | Baloo 2 | MISSION PASSED banner |
| display | 44 | Baloo 2 | Intro title |
| h1 | 32 | Baloo 2 | The main question/heading of a screen, certificate name, project-page title |
| h2 | 26 | Baloo 2 | App title, panel and card headings, Pip's captions |
| h3 | 20 | Baloo 2 | Sub-headings (bins, report cards, quiz question), big numbers |
| lead | 18 | Nunito 700 | Task line, key buttons and options |
| body | 16 | Nunito | Default text and buttons |
| small | 14 | Nunito | Labels, chips, secondary text |
| caption | 12 | Nunito 700 | Progress labels, tags, fine print |

Headings use Baloo 2; body text and labels use Nunito.

### Text roles (font and colour per kind of text)
| Role | Font | Colour | Examples |
|---|---|---|---|
| Title | Baloo 2 | purple | Top-bar title, card and bin headings |
| Question | Baloo 2 + orange "?" badge | teal | Design decisions, Move Lab "Name it", report field questions |
| Instruction | Nunito 800 + orange dot | dark ink | Task line under the title |
| CTA | Baloo 2 on a button | white on purple / ink on orange | Next, Back, Print certificate |
| Feedback | Nunito 800 | green (right) / red (try again) | Feedback chip, report card messages |
| Hint | Nunito 700 italic | brown on yellow | Footer hint text |
| Label | Nunito 800 capitals | grey-purple | Tray, palette and tool group labels, certificate field names |

## Simulation-to-instruction ratio
Estimated from expected engagement time for a first run (about 30–35 minutes):

| Part | Est. time | Type |
|---|---|---|
| Reading task lines, hints and feedback (about 10 words each, shown while the learner works) | ~2.5 min | Instruction |
| Introduction screen | ~0.5 min | Instruction |
| Brief + 7 design decisions (read 3 short cards, then choose) | ~3 min | Learner choice |
| Sorting, solid exploration, transformation puzzles, building, garden design, report | ~29 min | Simulation |

Counting the decision screens as part of the design work (the learner is making design choices, not reading content), that gives about **91% simulation and 9% instruction**. Counting them as instruction instead gives about 83% / 17%. There are no reading-only screens. Every stage opens with one short design decision, then goes straight into its workspace with one line of instruction. Watching animations and pressing navigation buttons were not counted as simulation.

## Technical architecture
- HTML5, CSS3 and plain JavaScript. No frameworks, no build step, no external requests. It runs offline, and also from `file://`, because it uses classic scripts rather than ES modules.
- The 1280 × 720 stage is scaled to fit any window (letterboxed). On phones in portrait, a "turn your device" message is shown.
- Responsibilities are kept separate:
  - `simulation.js`: engines and drawings, no scoring
  - `assessment.js`: all validation and completion rules
  - `navigation.js`, `progress.js`, `hints.js`: the interface
  - `state.js`: storage
  - `activities/*.js`: one controller per stage
- Progress, including the learner's path choices, is saved in `localStorage` (key `ulipsu_L1MA09_garden_v2`; the key changed with the branching brief, so earlier test saves are not reused). Nothing is sent anywhere. The certificate's name field is optional; if a learner types a name, it stays in that browser's local storage only (max 40 characters, shown as plain text) and is cleared by Restart or by clearing site data.

### File structure
```
Output/
├── index.html
├── narration.js   (every line Pip says, one clip id per line; read by VO Studio)
├── project.json   (project id and voice-over settings for VO Studio)
├── vo/            (recorded clips <clip id>.mp3 made with VO Studio; created when the first clip is made)
├── README.md
├── css/  style.css · components.css · animations.css · responsive.css
├── js/   main.js · simulation.js · path.js · narrator.js (Pip player) · garden3d.js · navigation.js · progress.js · hints.js · assessment.js · state.js
│   └── activities/  intro.js · decide.js · sort.js · lab.js · moves.js · build.js · garden.js · report.js · done.js
│   ├── vendor/  three.min.js (three.js r147, MIT, see three.LICENSE.txt)
└── Assets/
    ├── Logo/ulipsu-logo.svg      (copied unchanged from Design/)
    ├── Fonts/ Nunito 400/700, Baloo 2 700 (WOFF2, SIL OFL licences included)
    └── Images/Characters/pip-half.png (Pip, generated with Codex); Icons/ Animations/ Videos/ Audio/ Simulation/ are empty – see Asset details
```

## How to launch
Open `Output/index.html` in a modern browser. Or serve the folder, for example:

```
npx http-server Output -p 8137
```

and open http://localhost:8137. To start the whole project again, open the certificate screen and press the restart icon twice. You can also clear the site's storage.

## Supported devices and browsers
Current Chrome, Edge, Firefox and Safari on desktops, laptops, tablets and classroom displays (touch, mouse and keyboard). Phones work in landscape. Portrait phones get a rotate message, because the simulations need the width.

## Interface notes (from Design/Design.png)
- **Top bar**: the title on the left. On the right, icon buttons with tooltips and screen-reader labels: Hint, XP score, Sound, Restart (press twice to confirm; clears all saved progress and starts the project from the intro), then a divider and the logo.
- **Footer**:
  - Left: Back.
  - Centre: a small, display-only stage progress bar (it is not clickable: stages are reached with Back and Next). Dots show done (green tick), current (purple with a pulsing ring), open and locked stages, and the fill grows with the current stage's tasks. Opening a hint replaces the bar with a hint panel. The panel has an "Another hint" button and an **X** that brings the progress bar back.
  - Right: the main action button (Start / Check report / Submit design / Next / Finish). It stays disabled until the stage's rule is met.
- **Colours**: purple #410099 and orange #f6a800 from the logo. Fonts: Nunito and Baloo 2.

## Asset details and Higgsfield
- **Pip** was generated with the Codex CLI's image generation (a 1024 × 1536 transparent PNG of an original character), then cropped to the half body and resized to 640 × 562 (≈ 0.5 MB). The generation prompt described only the character; no learner data was involved.
- **three.js** r147 (`js/vendor/three.min.js`, MIT licence in `three.LICENSE.txt`) is bundled so the 3D garden works offline and from `file://`. All 3D textures (grass, lawn squares, wood, soil, sand, stone) are drawn procedurally on canvases; no model or image files are loaded.
- **Spline was not used.** Spline scenes have to be designed in the Spline editor and are loaded by its runtime from Spline's servers, which would break the offline, no-external-requests rule. If a Spline scene is provided later, it can be exported and placed in `Assets/Simulation/`.
- **Higgsfield was not used.** The only Higgsfield connector available in this environment is read-only. It can list workspaces and past generations, but it cannot generate, edit or upload media. No Higgsfield assets were created.
- All visuals are drawn in code as SVG and canvas: the shapes, solids, garden elements, buildings and icons. This keeps the geometry exact (a cube really has square faces, and a cone really has one apex), lets every piece be transformed by the simulation, and keeps the package small (under 0.2 MB without fonts).
- Pip's voice is the browser's own speech synthesis (a UK or other English voice when available). There are no recorded audio files.
- Sounds are short tones made with the Web Audio API. Nothing plays until the learner acts, and sound can be muted from the top bar.
- If generated artwork is wanted later (for example photographic building backdrops), it can go in `Assets/Images/` and be referenced from `build.js` without changing the simulation logic.

## Testing and validation (done in a Chromium browser pane)
- All JS files pass `node --check`. No console errors during a full run.
- Logo intro: the logo was measured at its centred start, while moving, and at its end in the top-bar slot.
- Sort: a wrong drop gives the reason and no progress; all correct completes the stage and unlocks Shape Lab.
- Shape Lab: every face, edge and vertex of all 7 solids can be picked by turning, and counts match the facts.
- Move Lab:
  - Each puzzle's feedback named the missing transformation correctly.
  - Slides that would leave the grid are refused.
  - Fewest-move bonus was confirmed.
- Build It:
  - A real mouse drag from the tray worked.
  - A wrong solid shows a clue.
  - All 3 structures complete the stage.
- Garden:
  - Collision and blocked turns work.
  - Symmetric flips are explained and not counted.
  - L-seat detection works.
  - Submit stays disabled until every requirement is met, then switches to 3D view.
- Report:
  - Wrong cards are flagged with specific tips.
  - Correct answers complete the stage.
  - A bug where an untouched "0" was marked wrong was found and fixed.
- Footer and controls:
  - The hint opens in the footer and X restores the progress bar.
  - Restart (two clicks) starts the whole project over: saved progress, XP, brief choices, name and the 3D picture are cleared, and the intro opens with Pip from the first line.
  - Progress resumes after a reload.
  - The layout was checked at 1024 × 768, at desktop size, and on a 375 × 812 phone (rotate message).
- Guidance round (second request):
  - The 👆 hand landed on the right target on every stage: the Start button, a sort card and then the boxes, a visible face on the 3D canvas, the needed move button, the tray and empty slots, garden palette and tools, report fields, and the certificate name field.
  - The hint closed by itself after the indicated action (selecting a card, placing it, pressing the move button).
  - The garden was finished by following only the guide's targets, from an empty plot to a submitted design. A run where the flower bed blocked the suggested L-seat square exposed a dead end, which was fixed with the free-path search.
  - The report was finished by following the guide card by card. If a stage was somehow left unfinished, the guide names it instead of showing a Finish button that does nothing.
  - The MISSION PASSED banner showed the right stage and XP (Sort Shapes +100 XP, Garden Report +50 XP).
  - The certificate shows the same total as the XP pill. The name saves locally and is kept after a reload.
  - An automatic check for clipped or overflowing text on all 8 screens with the hint open found only the top-bar title clipping its descenders, which was fixed.

- Branching brief round:
  - All 3 briefs × 3 beds × 3 centrepieces × 3 seats × 3 finishing touches (243 garden combinations) were run from an empty plot by following only the guide's 👆 targets. All 243 were completed, in at most 63 guided taps. Early runs got stuck in 14 of 27 cases (elements packed too tightly to turn, a blocker sliding back and forth). This was fixed by spacing new elements, checking for room before a turn, and searching both benches and both flip directions for a reachable seat.
  - Move Lab turn and flip puzzles were checked for every tile (turns needed: L 2, S 1, P 2; flips needed: 1).
  - One full path (Butterfly Garden, triangle bed, fountain, S-tile, water tower, facing benches, lamps, blueprint) was played through to the certificate and project page. Poster and brochure styles were also checked.

- Feedback round (Mission delay, drag hints, text roles, certificate):
  - Finishing Sort: Next was disabled straight after MISSION PASSED (a click 0.3 s later did nothing) and became active after 2 s.
  - Sort hint: the hand carried card 1 toward the boxes; on the last hint it carried the sphere into the 3D box. Build It: the last hint carried the cylinder to the tower outline.
  - Certificate and project page printed to PDF with Edge: no page link, title or date printed at the edges; no "Design path" text; the certificate fits one A4 landscape page in three bands (header, name, skills and footer); the logo keeps its purple and orange on every project-page theme (it sits on a white chip).
- Voice-over and reveal round:
  - Pip slides in with the dark shade on the intro. Before any tap, "Tap to listen" shows; after a tap the speech played and Pip's mouth moved while talking. Esc closed Pip, and the brief screen then played its own one-line narration once.
  - The intro now has only the title, the art and one Start button (in the footer).
  - Third wrong try checked in Sort (the sphere was placed in the 3D box with the reason), Move Lab (the 6-move solution was played, then Next puzzle) and Shape Lab (cylinder counts 2 / 1 / 2 / 0 filled in). No console errors.

- Pip, 3D garden and audit round:
  - Pip (generated image) rises from just above the footer and the footer stays fully visible; Skip closes the narration at once.
  - 3D garden: all 10 palette elements were added and rendered with shadows and no console errors. Tapping a bench selected it (orange frame), the turn moved its backrest to the right (rot 1) and the flip mirrored it to the left (rot 3), matching the plan rules. Dragging the bench in 3D slid it 2 squares and counted 1 slide. Re-opening the stage does not replay the drop-in.
  - A guided run (following only the guide's targets) went from the brief's pieces to "Submit design" in 24 steps; submitting switched to 3D, saved a 52 KB picture and the project page showed it.
  - Move Lab "Name it": a wrong answer gave the explanation, the second wrong answer warned, the third showed the answer; Move Lab completed only after all 3 pictures.
  - An automatic check for clipped or overflowing text on all 9 screens found only the top-bar title clipping its descenders by 3 px, which was fixed.

## Known limitations
- The 3D garden needs WebGL; without it the stage falls back to the flat plan, which has every tool and check.
- Voice quality depends on the voices installed on the device. Without any speech voice, Pip still works with captions.
- Screenshots were taken in an embedded browser. Safari and Firefox were not tested by hand; only standard APIs are used (Pointer Events, Web Animations, CSS 3D, Canvas 2D).
- "Save my project as PDF" uses the browser's print dialog. The learner chooses "Save as PDF". Uploading it to Ulipsu is still the learner's or the platform's job.
- Older browsers without `Element.animate` simply skip the motion. All function remains.

## Assumptions
- Target learner is Level 1 (about Grade 3–4), based on the class code and the sample's language.
- Shape facts follow the usual primary-school conventions:
  - Cylinder: 2 flat faces, 1 curved surface, 2 edges, 0 vertices.
  - Cone: 1 flat face, 1 curved surface, 1 edge, 1 vertex.
  - Sphere: 1 curved surface, 0 edges, 0 vertices.
  - Circle: 0 sides, 0 corners.
- "Rotate" is called "turn", with quarter turns shown as clockwise and anticlockwise. "Slide" and "flip" use the storyboard's words.
- The architecture part of the objective is not in the storyboard. It was added as Build It, with generic structures (lighthouse, museum, water tower), so no real landmark is shown inaccurately.

## Missing or conflicting source items
- The sample PDF says a cylinder has "no edges on the curved part, but the circles have edges". The project uses the standard count of 2 curved edges.
- The sample describes a **triangular** pyramid (4 faces, 6 edges, 4 vertices). The project includes it in the Shape Lab, and uses a **square** pyramid (5, 8, 5) for the museum and the garden statue. Each is always named in full so they are not confused.
- The storyboard mentions "the playground" project, which was not provided. It was not needed.
- `draft.pptx` and `L1MA09_Project_template.pptx` are the same one-slide template ("Add image here / Add description here"). Its layout is reproduced on the printable project page.
