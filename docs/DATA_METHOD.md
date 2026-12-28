# GRID round-level scenario methodology
Source: [official hackathon GRID starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter). All 28 Cloud9 candidate VALORANT series in the official manifest were downloaded into a separate licensed local directory and streamed using Python 3.14 Zstandard. `meta/games.csv` was used only to select valid, finished games and match exact Cloud9 team IDs. The extraction joins a full-state objective plant to a finalized round by game/round identity, reads each team's round-side and count of five players with alive flags at plant, drops duplicate/undo snapshots, and requires exactly one winning team at round end. No timeline or coordinates go into the public game.

959 eligible post-plant rounds (486 attacker, 473 defender), 29 aggregate cohorts with at least 20 rounds: 23 exact side × alive-player counts and six summarized balance cohorts. Summary cohorts overlap exact ones and must not be summed with them. Only wins, sample counts, side, alive counts/balance, and rates are published. The v3 deck has 24 selectable cards: 23 exact cohorts plus one explicitly labeled broad outnumbered-defender balance cohort. That broad cohort overlaps the exact ones. Each run samples one card from each preferred risk policy.

| Situation at objective plant | N | Won | Observed round win share |
|---|---:|---:|---:|
| defender, 2v5 | 20 | 0 | 0.0% |
| defender, 3v4 | 29 | 4 | 13.8% |
| attacker, 2v2 | 26 | 11 | 42.3% |
| defender, 3v3 | 28 | 18 | 64.3% |
| attacker, 4v3 | 26 | 23 | 88.5% |
| attacker, 4v2 | 32 | 31 | 96.9% |

## Arcade decision model, not causal estimates
The observed historical rate p is a round-context descriptor, not a calibrated future probability or probability of winning after a specific call. The arcade decision exercise uses p as a **shared illustrative weight** and defines three fictional utility payoffs: Reserve shield (+20 on either result), Dual-vector pinch (+90/-12), Overdrive entry (+150/-80). Expected arcade value = p × win payoff + (1 − p) × loss payoff. The highest value earns a 2× game multiplier. The payoffs are explicitly authored, not measured impact or professional coaching recommendations. Each match samples one of each preferred risk policy, shuffled. Small cohort sizes and selection limit interpretation; zero observed wins does not mean impossible. Original simulated maps and tactical glyphs never reproduce any real match.

## Reproduction
Registered participants may clone licensed data alongside the project outside Git, then run:
`python scripts/extract_clutch_priors.py --data-dir ../stl-hackathon-2026-grid-starter --out src/data/scenarios_aggregate.json`.
Optional `--download` downloads only official manifest, games index and the 28 matching feeds into that separate directory. Requires Python 3.14 or zstandard. No data from the raw logs is written to the project except this non-reconstructable aggregate JSON. Respect the event-only license and no redistribution of raw or reconstructable data. 

## Production v3 verification
On 28 December 2026, the extractor was rerun against the licensed local data using STL_DATA_DIR and a temporary output path. Parsed JSON matched the bundled aggregate exactly: 959 eligible rounds, 29 cohorts. No raw match files were tracked. The report shows expected arcade-value difference from reserve, in points, not causal win-probability added. The game has no verified utility synchronization, economic-tier or remaining-clock conditional effect estimates.
