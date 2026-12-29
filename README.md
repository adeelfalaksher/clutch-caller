# CLUTCH CALLER
Independent Cloud9 × JetBrains Sky's The Limit hackathon event-mini-game entry. Production v6: original 45-second tactical decision and execution arcade for a booth crowd, built with TypeScript combat logic, Vite, Canvas and browser-local persistence.

## Play online
- [Standalone game](https://clutch-caller.vercel.app/)
- [GitHub Pages mirror](https://adeelfalaksher.github.io/clutch-caller/)
- [itch.io HTML5 game](https://adeelfalaksher.itch.io/clutch-caller)
- [Spectator display](https://clutch-caller.vercel.app/?screen=spectator)

For a physical two-monitor booth, use the standalone game and open the spectator in the same browser profile.

## Play
- New to the game? Start **Learn to play**. Choose a tactic with no time limit, review the expected arcade reward, then start each 10-second drill yourself. The three drills use the production engine; guided practice is unranked. Return to the timed daily challenge from the report.
- The title screen previews the real automated game, switching through the three mechanics.
- Install: `npm ci`. Develop: `npm run dev`, then open http://localhost:4173.
- Production: `npm run build`, serve dist over HTTP/HTTPS (or `npm run preview`). Zip the contents of dist with index.html at archive root for itch.io.
- Tactical call: choose 1/2/3 or click/tap during five seconds. Compare the observed post-plant round rate with the displayed fictional win/loss reward tradeoffs. Highest expected arcade utility gives a 2× execution multiplier.
- Round 1: click/tap five spatial holographic drones. Move with pointer or A/D and dodge dashed crimson shockwaves. Keyboard alternative: select the drone's lane and press Space.
- Round 2: align to the sentinel's lane, hold fire, release during its 0.45-second peek. Smoke and charge feedback indicate the action window.
- Round 3: hold the objective relay in the center, move away from incoming disruption pulses and return, or release during the warning to arm your deflection shield.
- Local duel: P1 A/S/D for call, A/D + Space to execute. P2 ←/↓/→ for call, ←/→ + Enter to execute. Same arena and timing split in two.
- Bot: a deterministic local opponent (not a claimed ML model). Demo and bot runs are excluded from the ranked daily leaderboard.
- Spectator: open the top-bar button in another same-origin tab and move to a second monitor. Live score, radar, combo/hype and top ten. Same browser profile/storage partition required; separate computers do not sync.
- Staff: Shift+backquote, Shift+F12 or Staff button. Set a daily event seed and lock ranked solo. Identical round and hazard schedule for the same date/event/ruleset; practice, bot and duel are unranked. Actual starts/completions/exits/unfinished session counts and hourly CSV, sound and moderate loudness, reduced motion, attract, verified winner replay and confirmed leaderboard reset. No tracking of passersby and no account.
- Report: measured response latency (60Hz simulation), precision, call accuracy, pointer-path straightness on successful spatial hits, relay progress, score and S–D grade. Open Match Telemetry for each observed cohort, selected and optimal authored decision values and point gap. Not a professional ranking or causal WPA.
- Gamepad: standard controller Start, X/Y/B to choose, D-pad or left stick to move, A/RT to activate. Two controller slots for local duel; actual hardware support depends on browser/driver. Keyboard/touch remain available.
- Replay integrity: the live game and reconstructed score share a fixed 60Hz simulation. SHA-256 covers the canonical input log and summary; recompute each score, reject modified results, invalid events and wrong seeds. A supervised kiosk is the trust boundary: a local attacker can author another valid input log, so this is not cryptographic identity or cheat-proof authentication. Use the same physical input method for prize rounds.
- Offline: first cached production load required, or serve local dist with no Wi-Fi. Not all embedded browser storage policies support offline caching.

## Verification
```sh
npm ci
npm test
npm run typecheck
npm run build
```
Node 22.18+ (24 recommended). Python 3.12+ with pytest and zstandard for GRID fixtures (Python 3.14 native compression also supported). Vitest and native Node test coverage are dev-only. Self-hosted Barlow Condensed and JetBrains Mono under SIL OFL; licenses are included in public/font-licenses. The game has zero runtime packages; Vite and TypeScript are build dependencies. Production cache is versioned by built asset digest. Browser workflow runs real input with Chromium, offline reload, exports, and capture.

## Real round data, honest arcade model
28/28 authorized Cloud9 candidate VALORANT series; 959 valid post-plant round snapshots joined to finalized outcomes. 23 exact cohorts and six overlapping balance summaries, minimum 20 per aggregate. Data affects which scenario and fictional reward tradeoff wins. The shared historical weight is observational, not an individual decision's win probability. See [methodology](docs/DATA_METHOD.md). Original geometry, names and effects; no proprietary assets or raw data. The reproduction script streams Zstandard and uses only participant-authorized local data outside this repo.

## JetBrains
WebStorm 2026.3.2 installed locally and project opened. Real Junie Lite CLI edits were reviewed in an isolated Git worktree and independently verified and updated after a second read-only Junie Lite audit. The verified v6 suite contains 50 automated checks; no unverified JetBrains Air screenshot is claimed. See [workflow story](docs/AI_WORKFLOW_STORY.md).

## License
Original source is MIT. Third-party brands and data are excluded. All gameplay graphics and audio effects are original and procedural.

### Production v3
Read [the v3 booth upgrades](docs/PRODUCTION_V3.md) for the 60Hz engine, tactical effects, deflection, broadcast design, share image, and measurement boundaries. New WebStorm configs are `Dev_Booth_Kiosk`, `Build_Itch_Bundle`, `Verify_Unit_Tests` (PyCharm `Extract_GRID_Priors` reads `STL_DATA_DIR`).

### Production v5: Stadium edition
See [design and verification notes](docs/PRODUCTION_V5.md). The lobby, briefing, match HUD, results, spectator display and native drawers share one original stadium-broadcast system. Handheld timed choices and execution controls are kept within the tested viewport.

### Production v6: Game-first edition
See [the v6 release notes](docs/PRODUCTION_V6.md). The [CI verification](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52495122640) covers all three guided drills, ranked progression, spectator sync, replay integrity and seven viewport sizes. The 204 KB HTML5 build is generated by the same validated CI run.


## Skyport edition (v7)

Start with **Try a shot** for three real, untimed, unranked practice targets, or choose **Play solo** for the ranked 45-second challenge. Aim with the mouse or touch. For keyboard controls use A/D or arrow keys and Space. The warmup makes no changes to scores or ranked replay data; next, the guided match teaches all three stages without a tactical-choice timer. The shaded Skyport, vehicles, and runway are original procedural Canvas art.

Kiosk attract mode is opt-in under Staff. The public game does not interrupt a visitor reading instructions after 18 seconds. When enabled, the booth still automatically starts the demonstration after 18 seconds of inactivity.

Browser QA: after `npm ci`, install Chromium with `npx playwright install chromium`. Build with `npm run build`, then run `npm run qa:warmup` or `npm run qa:browser`. For installed local Chrome set `CLUTCH_CHROME=1`.
