# Clutch Caller: product specification

Audience: convention fans, event staff and solo judges. Goal: one competitive turn in 45 seconds with under-15-second player onboarding. No login, external assets, paid backend, or internet dependence after offline cache installation.

## Capability map and build order
- core: deterministic scenario, scoring, phase clocks and inputs.
- arcade: core + three distinct reaction/decision challenges, local duel and bot opponent.
- kiosk: arcade + daily scoreboard, read-only same-origin spectator tab, idle attract, settings, export, result card.
- data: licensed, local-only aggregation from official GRID data if eligible; no raw data in the repository. Synthetic practice scenarios distinguish simulations from observed data.
- shipping: tests, build, offline cache, accessible keyboard controls, judge instructions and actual JetBrains evidence.

## Acceptance
- Three fixed 15-second rounds: 5s tactical decision, 10s execution. Incorrect or absent answers do not grant multiplier.
- Each execution mode has distinct rules, touch and keyboard input. Duel is local with equal rules and seed; attract scores never enter rankings.
- Timing uses monotonic elapsed time, not frame counts. Scoring is bounded and no negative score.
- Spectator reflects live stage, scores and rankings without controlling player. Same origin + browser profile storage partition required.
- Staff can export daily CSV and reset with confirmation, mute sound, reduce motion. No personal information required.
- Result card shows measured accuracy/reaction/time, no unsupported pro-percentile labels.
- Public demo uses clearly labeled authored simulation alongside verified broad historical outcome cohorts. Observational correlations never presented as action-level causal estimates.
- Web build, source and instructions, MIT license, no copyrighted artwork or audio. Original procedural SFX only.
- Real JetBrains use, actual test execution, external browser verification and public YouTube video must precede submission.

## Commands
npm test
npm run build
npm run dev

## Boundaries
Always test deterministic core and verify browser flows. Never commit GRID data, credentials, fake evidence, licensed assets or invented benchmarks. Ask before paid services. Use vanilla ES modules/Canvas for a small zero-dependency release, compatible with WebStorm.
