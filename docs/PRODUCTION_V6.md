# Game-first edition (v6)

The original event game keeps its scoring rules, deterministic seeds, local persistence and replay format. The new interface prioritizes readable objectives, a live game preview, player/target contrast and untimed guided tactical decisions. The new TypeScript renderer is presentation-only; it does not change spatial hit areas. Training pauses only the wall clock while making calls; execution runs using the existing fixed 60Hz simulation. Guided practice has no daily seed key and cannot rank. The basis for tactical points is an authored risk-reward model using observed round share, not a causal estimate.

The new automated checks cover training time, reward explanations, all three drill transitions, replay reconstruction, exclusion from ranked results and viewport accessibility. Browser checks use a production build with real keyboard/mouse inputs.

## Development record
The laptop worktree was prepared in WebStorm's project directory. A Junie CLI 26.12.2 task was attempted; the selected model identifier was rejected and remote connectivity subsequently stopped returning commands. This does not establish successful Junie implementation or Air evidence for v6. The source changes and tests are independent of that attempted task.
