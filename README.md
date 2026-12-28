# CLUTCH CALLER

An original 45-second decision-and-execution arcade for esports conventions. Built for a fast booth queue and a crowd watching a second monitor. This is an independent fan-game project, not an official Cloud9 or Riot product.

## Play
- Run `npm run dev` (Python 3 installed), open http://localhost:4173.
- Or run `npm run build` and serve the `dist/` directory over HTTP/HTTPS.
- Solo: choose with 1/2/3; A/D or arrows to move; Space to activate. Mouse/touch: tap a lane or the controls.
- Local duel: P1 A/S/D to choose, A/D + Space to execute. P2 arrows to choose, Left/Right + Enter to execute. Duel is designed for split-keyboard play.
- Bot challenge: compete against a deterministic rule-based opponent; bot/attract runs aren't ranked.
- Round 1: intercept lit drones by lane. Round 2: hit the green parry window. Round 3: hold in center to charge the relay, dodge orange hazards.
- Choose the best tactical answer for a 2x execution multiplier. Three authored tactical scenarios are randomly selected per run.
- Open Spectator in a new tab and drag it onto another monitor. Both tabs must share the same browser origin/profile and storage partition. It does not sync two computers.
- Staff panel: sound, reduced motion, auto-attract, CSV export and confirmed reset of today's leaderboard. No accounts or external tracking.
- Score card: download an original PNG, showing measured arcade performance, not professional esports rankings.
- Offline: after one successful HTTP/HTTPS load and service worker installation, return to the same origin offline. Local static server also works without internet. Browser support/storage policies vary.

## Build and test
```sh
npm test
npm run build
npm run dev
```
Node.js 22+ recommended. No npm runtime dependencies, no keys or network API. Build copies the static assets and executes the core test suite. Zip the contents of dist (index.html at archive root) for itch.io HTML5.

## Data and methodology
The public game uses original, clearly labeled tactical practice simulations alongside four broad, non-reconstructable historical outcome cohorts computed from official GRID metadata. The game selects a descriptive historical pressure context for each practice round. These are observed game-level frequencies, not probabilities of winning after a particular tactical call. No model is trained, no causal inference is performed. See docs/DATA_METHOD.md. GRID is optional for Category 3. The participant-only Python tool reproduces the four cohorts using the authorized local data clone outside this repository. Never redistribute raw or reconstructable data.

## JetBrains
WebStorm supports the ES modules and run configurations in .idea/runConfigurations. .junie/guidelines.md describes safe agent tasks. These configurations are preparation only, not proof that an IDE or agent was used. Actual JetBrains development/testing and a documented human review are required before hackathon submission. See docs/AI_WORKFLOW_STORY.md.

## License
Original source is MIT. No license to third-party brands, proprietary data, artwork or recordings is granted. All artwork is drawn procedurally by original Canvas code and sound effects are simple synthesized signals.

## Verified browser evidence
[Full browser QA run](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621670) · [Screenshots, captions, player/spectator gameplay recordings, exports](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621670/artifacts/18052254242) · [itch-ready build artifact](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621696/artifacts/18053348864). Download the build artifact and use the HTML5 archive it contains (or build and zip dist yourself). GitHub Actions artifact retention is limited. See docs/QA.md for the verification limits.
