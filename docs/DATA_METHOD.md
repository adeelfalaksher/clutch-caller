# GRID context methodology

Source: official [GRID starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter), metadata games.csv blob SHA b4161bb5b31ef47bce33b02bb1603a06e0ae7f2b.

Read 3,823 records, kept 3,680 valid completed games (finished=True and session_valid=True), filtered to the official Cloud9 team identities, and aggregated observed wins by game title and starting side. Minimum publication cohort: 20 games. No match rows, dates, identifiers, player information, event coordinates or source feeds were published. Cohort definitions are deliberately broad. The four result counts are non-reconstructable aggregate results.

| Game cohort | Initial side | Valid Cloud9 games | Wins | Observed share |
|---|---|---:|---:|---:|
| lol | red | 73 | 40 | 54.8% |
| lol | blue | 69 | 50 | 72.5% |
| val | defender | 33 | 16 | 48.5% |
| val | attacker | 33 | 17 | 51.5% |

## Interpretation
The game uses a historical cohort as a pressure-context annotation and influences the selection of an independently authored training scenario. The tactical choices and scoring are designed arcade mechanics. The rate is NOT a causal or calibrated conditional win probability for an individual decision, clutch situation, player or matchup. Game outcomes are observational and affected by opponents, rosters, maps, patch and selection. No match footage or copied game assets is included. The aggregate is not intended for prediction or betting.

## Reproduction
Registered participants with authorized access may clone the data repository outside the project, then run `python scripts/aggregate_grid.py --data-dir ../stl-hackathon-2026-grid-starter`. The script applies the same filters and minimum cohort. No raw data is written or committed. Respect the [data license](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md), including event-only use and no redistribution of reconstructable content.
