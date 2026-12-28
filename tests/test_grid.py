"""Synthetic GRID fixtures only. No licensed feed or match identifiers required."""
import importlib.util
import json
import pathlib
import subprocess

ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("extractor",ROOT/"scripts/extract_clutch_priors.py")
extractor=importlib.util.module_from_spec(spec)
spec.loader.exec_module(extractor)

def team(name, ident, side, alive_count, won=False):
    return {"name":name,"id":ident,"side":side,"players":[{"alive":i<alive_count} for i in range(5)],"won":won}

def event(kind, round_id, finished=False):
    return {"type":kind,"includesFullState":True,"seriesState":{"games":[{"id":"fixture-game","segments":[{"id":round_id,"finished":finished,"teams":[team("Cloud9","fixture-team","attacker",3,finished),team("Other","fixture-other","defender",2,False)]}]}]}}

def test_join_only_finalized_and_drop_duplicate_undo(tmp_path):
    path=tmp_path/"fixture.zst"
    plant="player-completed-plantBomb"; end="game-ended-round";undo="player-!completed-plantBomb"
    rows=[event(plant,"a"),event(end,"a",True),event(plant,"b"),event(plant,"b"),event(end,"b",True),event(plant,"c"),event(undo,"c"),event(end,"c",True),event(plant,"d"),event(end,"d",False)]
    with extractor.zstd.open(path,"wt",encoding="utf-8") as f:
        for x in rows:f.write(json.dumps({"events":[x]})+"\n")
    assert extractor.read_file(path,{"fixture-game":"fixture-team"})==[(("attacker",3,2),True)]

def test_cohort_threshold_counts_and_overlap():
    rows=[(("attacker",3,2),i<11) for i in range(20)]+[(("defender",2,3),True)]*19
    result=extractor.summarize(rows,minimum=20)
    assert len(result)==2
    exact=next(x for x in result if x["kind"]=="exact")
    assert exact=={"side":"attacker","kind":"exact","rounds":20,"wins":11,"rate":55.0,"allies":3,"enemies":2}

def test_public_aggregates_have_only_non_reconstructable_fields():
    data=json.loads((ROOT/"src/data/scenarios_aggregate.json").read_text(encoding="utf-8"))
    assert data["eligibleRounds"]==959
    assert all(row["rounds"]>=data["minimumCohort"] and 0<=row["wins"]<=row["rounds"] for row in data["cohorts"])
    assert all(set(row)<=set("side kind rounds wins rate allies enemies balance".split()) for row in data["cohorts"])

def test_git_tracks_no_licensed_feed_or_csv():
    names=subprocess.check_output(["git","ls-files"],cwd=ROOT,text=True).splitlines()
    assert not [n for n in names if n.lower().endswith((".zst",".jsonl",".parquet",".csv",".sqlite",".duckdb")) or n.startswith(("meta/","stl-hackathon-2026-grid-starter/"))]
