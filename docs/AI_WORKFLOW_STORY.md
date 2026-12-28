# AI workflow story: inspectable changes, verified results

## Why this workflow
Keeping track of agent changes is a real difficulty for a solo developer. We used an isolated Git worktree so an AI proposal could not silently replace the release. The arcade report originally exposed several separate measurements but had no consistent grade across the on-screen report and downloaded scorecard.

## Actual JetBrains session (28 December 2026)
- WebStorm 2026.3.2 installed on the author's Windows laptop and the project opened in the IDE.
- Junie CLI 26.12.2 (build 4327.12), signed-in JetBrains account, Junie Lite selected. The agent was invoked on the separate `jetbrains-scorecard` worktree from baseline `135aa85bcbbf6407cd5b56bbe4eba215bf0e45f0`. No paid model or API key in the repository.
- Task: add a pure bounded deterministic arcade grade, tests, and consistent report/PNG metrics. Explicitly prohibit raw GRID access, outside directories, commits and external services.
- Observed agent diff: three files, 39 insertions and four deletions, five additional tests. Added a 40% tactical call, 35% precision, 25% relay-completion grade with S/A/B/C/D thresholds and a common reportMetrics function. Missing, invalid and out-of-bounds input is covered. The score is arcade-only, not a professional comparison.
- The CLI wrapper exited with code 1 after a PowerShell native-stderr diagnostic. The modified files were preserved and reviewed. An independent local command subsequently passed all 19 tests, TypeScript checking, Vite production build and git diff --check (exit 0). The earlier release had 14 tests. No claim of a clean CLI exit or a successful JetBrains Air session.
- Reviewed exact agent-authored diff before incorporating it. Release validation includes automated Chromium gameplay. The author still needs a genuine short screen capture of WebStorm/Air, the reviewed diff and test run for the bonus submission; do not use fabricated screenshots.

## Guardrails and reproducibility
`.junie/guidelines.md`, `AGENTS.md` and the committed WebStorm run configurations describe source boundaries, raw data exclusions and build/test commands. Run `npm test`, `npm run typecheck`, and `npm run build`. No raw match files, prompts containing credentials, or session logs are redistributed. The optional Junie GitHub workflow remains unexecuted.
