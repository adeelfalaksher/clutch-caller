# AI workflow story: inspectable changes, verified results

## Why this workflow
Keeping track of agent changes is a real difficulty for a solo developer. We used an isolated Git worktree so an AI proposal could not silently replace the release. The arcade report originally exposed several separate measurements but had no consistent grade across the on-screen report and downloaded scorecard.

## Actual JetBrains session (28 December 2026)
- WebStorm 2026.3.2 installed on the author's Windows laptop and the project opened in the IDE.
- Junie CLI 26.12.2 (build 4327.12), signed-in JetBrains account, Junie Lite selected. The agent was invoked on the separate `jetbrains-scorecard` worktree from baseline `135aa85bcbbf6407cd5b56bbe4eba215bf0e45f0`. No paid model or API key in the repository.
- Task: add a pure bounded deterministic arcade grade, tests, and consistent report/PNG metrics. Explicitly prohibit raw GRID access, outside directories, commits and external services.
- Observed agent diff: three files, 39 insertions and four deletions, five additional tests. Added a 40% tactical call, 35% precision, 25% relay-completion grade with S/A/B/C/D thresholds and a common reportMetrics function. Missing, invalid and out-of-bounds input is covered. The score is arcade-only, not a professional comparison.
- The CLI wrapper exited with code 1 after a PowerShell native-stderr diagnostic. The modified files were preserved and reviewed. An independent local command subsequently passed all 19 tests, TypeScript checking, Vite production build and git diff --check (exit 0). The earlier release had 14 tests. No claim of a clean CLI exit or a successful JetBrains Air session.
- Reviewed exact agent-authored diff before incorporating it. Release validation passed [CI core checks](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52312371075), [Chromium gameplay QA](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52312371065) and a local Chrome capture scoring 4,257 points (17 screenshots, offline reload, spectator, duel inputs, PNG/CSV and no uncaught errors). The reviewed snapshot was integrated in PR #2; a subsequent agent revision expanded the report by two metrics. We kept the more compact reviewed snapshot to preserve the tested layout. The author confirmed WebStorm/Air was ready and reported a completed read-only Air verification task covering the noncausal data model and tests. A genuine window-only WebStorm project screenshot was captured; the Air result screenshot itself has not yet been independently inspected. Do not use fabricated screenshots.

## Guardrails and reproducibility
`.junie/guidelines.md`, `AGENTS.md` and the committed WebStorm run configurations describe source boundaries, raw data exclusions and build/test commands. Run `npm test`, `npm run typecheck`, and `npm run build`. No raw match files, prompts containing credentials, or session logs are redistributed. The optional Junie GitHub workflow remains unexecuted.

## Final production v3 review
The broadcast HUD and fixed-step engine were developed in a separate worktree and reviewed in [PR #4](https://github.com/adeelfalaksher/clutch-caller/pull/4), retaining the reviewed Junie grading function. Final independent verification: 29 native tests, 9 Vitest checks, 4 pytest checks; strict TypeScript and build passed. [Core CI](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52361247365), [browser CI](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52361247409), and [Pages deployment](https://github.com/adeelfalaksher/clutch-caller/actions/runs/52361247329) passed. Final local browser capture reached 4,935 points with 19 screenshots and recorded both screens. The original JetBrains CLI contribution is documented above; no new v3 Air result screenshot is available, no v3 Air review is claimed, and personal Air session files are excluded rather than fabricated or published.


## Premium broadcast v4
The existing reviewed Junie grade and deterministic game systems were retained. The premium layout and original arena artwork were independently checked at five viewports and the browser session completed all three rounds. See [Production v4 verification](PRODUCTION_V4.md). No new JetBrains Air session is claimed.
