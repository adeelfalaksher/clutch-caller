"""Optional local-only aggregate, run only as an eligible registered participant.
Never upload the underlying dataset, rows, identifiers or extracts.
Computes game-level outcome counts, NOT tactical action or causal win probabilities.
"""
import argparse
import csv
import json
import os
from collections import defaultdict
from pathlib import Path

def aggregate(path, minimum=20):
    groups = defaultdict(lambda: [0, 0])
    with path.open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            if row.get("finished") != "True" or row.get("session_valid") != "True":
                continue
            for team in (1, 2):
                title = row.get("title", "")
                side = row.get(f"team{team}_side", "")
                name = row.get(f"team{team}_name", "")
                if title not in {"val", "lol"} or not side or name not in {"Cloud9", "Cloud9 GC", "Cloud9 Kia"}:
                    continue
                key = (title, side)
                groups[key][0] += 1
                groups[key][1] += row.get("winner_team_id") == row.get(f"team{team}_id")
    return [{"game": title, "side": side, "games": n, "wins": w, "observed_win_rate": round(w/n, 4)}
            for (title, side), (n, w) in sorted(groups.items()) if n >= minimum]

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", default=os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
    parser.add_argument("--minimum", type=int, default=20)
    args = parser.parse_args()
    if args.minimum < 20:
        parser.error("minimum cohort size is 20")
    data = Path(args.data_dir).resolve() / "meta" / "games.csv"
    if not data.is_file():
        parser.error("Locate the licensed data clone outside this repository and set STL_DATA_DIR.")
    print(json.dumps({"method": "valid completed games; observed outcome by title and initial side; no causal inference", "cohorts": aggregate(data, args.minimum)}, indent=2))
