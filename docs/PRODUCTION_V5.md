# Production v5: Stadium edition

## Design decisions
- One connected editorial console: ice-white player control surface, dark arena, compact stage strip and restrained cyan action cue.
- Existing required matte colors remain semantic tokens. Deep navy surfaces, cool neutral paper, accessible dark text, cyan friendly signals and amber countdown retain visual meaning. Crimson hazards remain dashed.
- Original geometric CC monogram and procedural tactical map; no game or league broadcast assets copied. The arena's cached static layer uses richer blue slate architecture while preserving target positions and original mechanics.
- The decision panel is light for fast reading. Execution clears it completely; score HUD, touch controls and spectator timers remain dark. The report highlights real score before secondary actions, and native drawers have sticky close controls.
- Locally bundled fonts and Canvas assets; no new runtime dependency, font request or network service.

## Verification
- 29 native tests, 12 Vitest tests, 4 pytest fixtures; strict TypeScript and production build.
- Responsive browser regression at 320 × 568, 390 × 844, 768 × 1024, 1280 × 720, 1440 × 900, 1728 × 1117 and 1920 × 1080. Checks document width, decision controls inside their panel, and on small viewports the timed choices within the visible viewport.
- The full browser QA walks through an actual ranked solo match with spatial mouse targets, hold/release, objective charge, all three calls, replay integrity, two-tab spectator sync, verified leaderboard persistence, PNG/CSV export, replay import, local duel, simulated gamepad and an offline reload.
- No raw GRID data redistributed. Observed cohort share is still descriptive; score utility is authored. Replay reconstruction checks integrity, not cheat-proof authentication.
- Physical 55-inch TV/arcade controller verification still depends on event hardware. Browser timing is measured on the test device, not a guaranteed 60 FPS.

## Distribution
The same relative-path Vite output is served on the standalone site, GitHub Pages, and itch.io. For dual-screen setup use the standalone same-origin site. Devpost gallery, thumbnail and demo video are separate deliverables.
