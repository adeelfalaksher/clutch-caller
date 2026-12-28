# Verification log
- Initial deploy: Vercel ready, 5/5 core checks. GitHub Actions run 52302020182 succeeded.
- Second deploy: Vercel ready, 8/8 core checks. GitHub Actions run 52302889864 succeeded.
- Browser: home, staff dialog, solo call round and 45-second end report observed. Two separate tabs saw the same live timer and result leaderboard. Zero captured error/warning console entries in initial run.
- Bot challenge: selected correct round-one call in a real browser; UI locked it. Observed stale cached JS during update prevented new historical context rendering. Fixed by versioned CSS/module URLs and cache changes; awaiting fresh deploy verification.
- Not claimed: 60 FPS benchmark, physical dual-monitor/arcade hardware, full touch-device test, offline-disconnect simulation, actual JetBrains execution, or live itch build.

- Third deployment: 8/8 Vercel tests, GitHub Actions run 52303533094 succeeded. Fresh browser after cache fix showed real 17/33 (51.5%) cohort annotation and both duel keyboard calls locked. No captured page error/warning. Verified persisted score on reload. Added visible lane and parry status to support clearer gameplay and automated browser tests.

- Automated Chromium QA passed on the supported Ubuntu 24.04 runner: [run 52304621670](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621670). Script completed a 45-second solo run (4,980 points, 100% authored call accuracy), each execution mode, spectator state, historical context display, PNG export, score persistence, both duel calls, CSV export, responsive 390×844 mobile layout, offline reload, and no page errors. [Actual capture artifact](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621670/artifacts/18052254242) contains 17 screenshots with captions, two 720p recordings, score card, and CSV. This is automated QA footage, not final narrated submission media. Physical booth hardware, a measured 60 FPS benchmark, and JetBrains tool execution are still unverified.
- [Passing build and itch-ready package](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52304621696/artifacts/18053348864), 19,790 bytes as zipped Actions artifact.

## Competition edition
Previous results above cover the pre-upgrade build. New evidence must be generated for the TypeScript/Vite, 959-round decision model, spatial aim and hold/release upgrade before claiming current-build QA.

- Competition edition branch first run: 14/14 core tests, TypeScript and production build pass. Browser QA identified the asynchronous staff dialog count readiness; fixed in commit 8416d77. [Passing browser run](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52308839692) scored 6,878 points and captured 17 real screenshots and two 1080p streams; offline reload, exports, persistence, two-player inputs and mobile layout passed. Recording environment sampled 50ms median rAF (about 20 FPS under concurrent capture), not a 60 FPS claim. Static background cache added afterward; separate unrecorded frame benchmark required.
