"""Aggregate post-plant round outcomes from authorized local GRID feeds.
Python 3.14+ (or pip install zstandard for older Python).
No raw state, IDs, coordinates, or source rows are emitted.
"""
import argparse, csv, json, pathlib, urllib.request, concurrent.futures, collections, time, os, io
try:
    from compression import zstd
except ImportError:
    import zstandard as zstd
BASE='https://raw.githubusercontent.com/cloud9esports/stl-hackathon-2026-grid-starter/main/'
C9={'Cloud9','Cloud9 GC','Cloud9 Kia'}
def fetch(root, rel, download):
    p=root/rel
    if not p.exists() and download:
        p.parent.mkdir(parents=True,exist_ok=True)
        tmp=p.with_suffix(p.suffix+'.partial')
        for attempt in range(4):
            try:
                with urllib.request.urlopen(BASE+rel,timeout=120) as src, tmp.open('wb') as out:
                    while b:=src.read(1024*128): out.write(b)
                tmp.replace(p); break
            except (OSError,TimeoutError):
                if attempt==3:raise
                time.sleep(2**attempt)
        print('Downloaded one licensed feed/index',flush=True)
    return p
def rows(p):
    with p.open(encoding='utf-8',newline='') as f: return list(csv.DictReader(f))
def alive(team):
    ps=team.get('players',[])
    if len(ps)!=5 or any(type(p.get('alive')) is not bool for p in ps): return None
    return sum(p['alive'] for p in ps)
def read_file(p, valid):
    plants={}; ends={}; bad=set()
    with p.open('rb') as compressed:
        stream = zstd.ZstdDecompressor().stream_reader(compressed) if hasattr(zstd.ZstdDecompressor, 'stream_reader') else zstd.open(compressed, 'rb')
        with io.TextIOWrapper(stream, encoding='utf-8') as f:
            for line in f:
                if not any(t in line for t in ('"player-completed-plantBomb"','"game-ended-round"','"player-!completed-plantBomb"','"series-!started-game"')): continue
                env=json.loads(line)
                for e in env.get('events',[]):
                    t=e.get('type')
                    if t not in ('player-completed-plantBomb','game-ended-round','player-!completed-plantBomb','series-!started-game'): continue
                    if not e.get('includesFullState'): continue
                    gs=(e.get('seriesState') or {}).get('games') or []
                    if not gs: continue
                    g=gs[-1]; gid=str(g.get('id'));
                    if gid not in valid: continue
                    rs=g.get('segments') or []
                    if not rs: continue
                    r=rs[-1]; key=(gid,str(r.get('id')))
                    ts=r.get('teams') or []
                    if len(ts)!=2: continue
                    mine=[x for x in ts if x.get('name') in C9 and str(x.get('id'))==valid[gid]]
                    if len(mine)!=1: continue
                    a=mine[0]; b=next(x for x in ts if x is not a)
                    if t.startswith('player-!') or t.startswith('series-!'): bad.add(key); continue
                    if t=='player-completed-plantBomb':
                        m,n=alive(a),alive(b)
                        if m is None or n is None or not (1<=m<=5 and 1<=n<=5): continue
                        side=a.get('side')
                        if side not in ('attacker','defender'): continue
                        if key in plants: bad.add(key)
                        plants[key]=(side,m,n)
                    elif t=='game-ended-round':
                        if r.get('finished') is not True or sum(x.get('won') is True for x in ts)!=1: continue
                        ends[key]=a.get('won') is True
    return [(v,ends[k]) for k,v in plants.items() if k in ends and k not in bad]
def summarize(outcomes,minimum=20):
    counts=collections.defaultdict(lambda:[0,0])
    for (side,m,n),won in outcomes:
        for key in [(side,'exact',m,n),(side,'balance','behind' if m<n else 'even' if m==n else 'ahead')]:
            counts[key][0]+=1; counts[key][1]+=int(won)
    result=[]
    for key,(n,w) in sorted(counts.items()):
        if n<minimum: continue
        side,kind,*v=key
        row={'side':side,'kind':kind,'rounds':n,'wins':w,'rate':round(100*w/n,1)}
        if kind=='exact':row.update(allies=v[0],enemies=v[1])
        else:row['balance']=v[0]
        result.append(row)
    return result
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--data-dir',type=pathlib.Path,default=os.environ.get('STL_DATA_DIR'),help='Authorized local GRID directory; defaults to STL_DATA_DIR')
    cli.add_argument('--out',type=pathlib.Path,default=pathlib.Path('src/data/scenarios_aggregate.json'))
    cli.add_argument('--download',action='store_true',help='Fetch only licensed Cloud9 series and two indexes into data directory outside project')
    args=cli.parse_args();
    if not args.data_dir: cli.error('Set STL_DATA_DIR or pass --data-dir; raw data stays outside the repository')
    root=args.data_dir.resolve()
    manifest=rows(fetch(root,'val/series.csv',args.download))
    games=rows(fetch(root,'meta/games.csv',args.download))
    valid={}
    for g in games:
        if g['title']!='val' or g['finished'].lower()!='true' or g['session_valid'].lower()!='true':continue
        ids=[g[f'team{i}_id'] for i in (1,2) if g[f'team{i}_name'] in C9]
        if len(ids)==1:valid[g['game_id']]=str(ids[0])
    selected=[x for x in manifest if 'Cloud9' in x['teams']]
    files=[r['file'] for r in selected]
    if args.download:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(lambda p:fetch(root,p,True), files))
    outcomes=[]; read=0
    for rel in files:
        p=root/rel
        if not p.exists():continue
        outcomes.extend(read_file(p,valid));read+=1
        print(f'Processed {read}/{len(files)} feeds Â· {len(outcomes)} eligible rounds',flush=True)
    if read!=len(files): raise SystemExit('Incomplete candidate series coverage; no published output')
    result={'method':'post-plant snapshot joined to finalized round','candidateSeries':len(files),'seriesRead':read,'eligibleRounds':len(outcomes),'minimumCohort':20,'cohorts':summarize(outcomes)}
    if not result['cohorts']:raise SystemExit('No eligible cohorts')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result),flush=True)
if __name__=='__main__':main()
