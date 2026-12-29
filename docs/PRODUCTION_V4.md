# Production v4: premium broadcast redesign

The design replaces dashboard-like blocks with a matte slate broadcast hierarchy, a bold editorial title, compact control surfaces and an original tactical schematic. Actual game arenas use the same geometric language. No licensed game art or audio is included.

The rules and the verified GRID aggregate are unchanged. The game uses eligible historical round outcomes for context and a separately identified arcade tactical model for decisions. This is not a causal estimate of selecting a call. No raw GRID data is included.

## Verification (29 December 2026)

- Local production build, strict TypeScript, native and Vitest tests, and Python verification tests passed.
- Five responsive viewports passed: 320x568, 390x844, 768x1024, 1280x720, 1920x1080.
- A real Chromium session completed the three timed rounds with 7,890 points: ranked replay, telemetry, seed lock, simulated controller, mouse targets, hold-release sightline, objective, round-level GRID context, spectator, PNG, leaderboard persistence, duel calls, CSV, mobile, offline reload and no page errors.
- Median sampled browser animation-frame interval was 16.70 ms over 90 samples, not a device-level FPS guarantee.
- Physical controller and actual booth monitor testing remain unverified. The spectator window requires the same origin/browser storage context.
- Itch-ready HTML5 ZIP contains index.html at the root and no raw data. Final upload is a separate publishing step.

The initial 1920x1080 automation run missed the five-second call window while recording screenshots on the laptop. The repaired test selects the call before capturing, then uses a 1280x720 lightweight QA run. This tests the real timer without changing game duration. The 1920x1080 responsive layout is tested separately.

The original Junie contribution is preserved and documented in AI_WORKFLOW_STORY.md; no new Air screenshots or agent session are claimed.
