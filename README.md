# CLUTCH CALLER
Independent Cloud9 × JetBrains Sky's The Limit hackathon event-mini-game entry. Original 45-second tactical decision and execution arcade for a booth crowd, built with TypeScript combat logic, Vite, Canvas and browser-local persistence.

## Play
- Install: `npm ci`. Develop: `npm run dev`, then open http://localhost:4173.
- Production: `npm run build`, serve dist over HTTP/HTTPS (or `npm run preview`). Zip the contents of dist with index.html at archive root for itch.io.
- Tactical call: choose 1/2/3 or click/tap during five seconds. Compare the observed post-plant round rate with the displayed fictional win/loss reward tradeoffs. Highest expected arcade utility gives a 2× execution multiplier.
- Round 1: click/tap five spatial holographic drones. Move with pointer or A/D and dodge orange shockwaves. Keyboard alternative: select the drone's lane and press Space.
- Round 2: align to the sentinel's lane, hold fire, release during its 0.40-second peek. Smoke and charge feedback indicate the action window.
- Round 3: hold the objective relay in the center, move away from incoming projectile blasts and return.
- Local duel: P1 A/S/D for call, A/D + Space to execute. P2 ←/↓/→ for call, ←/→ + Enter to execute. Same arena and timing split in two.
- Bot: a deterministic local opponent (not a claimed ML model). Demo and bot runs are excluded from the ranked daily leaderboard.
- Spectator: open the top-bar button in another same-origin tab and move to a second monitor. Live score, radar, combo/hype and top ten. Same browser profile/storage partition required; separate computers do not sync.
- Staff: Shift+F12 or Staff button. Actual completed session/player-run counts, sound, reduced motion, attract, CSV, and confirmed reset. No tracking of passersby and no account.
- Share card: measured arcade response, precision, call accuracy, objective progress, score and S–D grade (40% calls, 35% precision, 25% relay). Not a professional ranking.
- Offline: first cached production load required, or serve local dist with no Wi-Fi. Not all embedded browser storage policies support offline caching.

## Verification
```sh
npm ci
npm test
npm run typecheck
npm run build
```
Node 22.18+ (24 recommended). The game has zero runtime packages; Vite and TypeScript are build dependencies. Production cache is versioned by built asset digest. Browser workflow runs real input with Chromium, offline reload, exports, and capture.

## Real round data, honest arcade model
28/28 authorized Cloud9 candidate VALORANT series; 959 valid post-plant round snapshots joined to finalized outcomes. 23 exact cohorts and six overlapping balance summaries, minimum 20 per aggregate. Data affects which scenario and fictional reward tradeoff wins. The shared historical weight is observational, not an individual decision's win probability. See [methodology](docs/DATA_METHOD.md). Original geometry, names and effects; no proprietary assets or raw data. The reproduction script streams Zstandard and uses only participant-authorized local data outside this repo.

## JetBrains
WebStorm 2026.3.2 installed locally and project opened. Real Junie Lite CLI edits were reviewed in an isolated Git worktree and independently verified with 19 passing tests. JetBrains Air execution and authentic submission footage still need verification. See [workflow story](docs/AI_WORKFLOW_STORY.md).

## License
Original source is MIT. Third-party brands and data are excluded. All gameplay graphics and audio effects are original and procedural.
