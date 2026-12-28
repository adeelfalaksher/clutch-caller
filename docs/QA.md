# Verification log
- Initial deploy: Vercel ready, 5/5 core checks. GitHub Actions run 52302020182 succeeded.
- Second deploy: Vercel ready, 8/8 core checks. GitHub Actions run 52302889864 succeeded.
- Browser: home, staff dialog, solo call round and 45-second end report observed. Two separate tabs saw the same live timer and result leaderboard. Zero captured error/warning console entries in initial run.
- Bot challenge: selected correct round-one call in a real browser; UI locked it. Observed stale cached JS during update prevented new historical context rendering. Fixed by versioned CSS/module URLs and cache changes; awaiting fresh deploy verification.
- Not claimed: 60 FPS benchmark, physical dual-monitor/arcade hardware, full touch-device test, offline-disconnect simulation, actual JetBrains execution, or live itch build.
