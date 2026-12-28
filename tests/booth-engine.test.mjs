import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailySeed, normalizeEvent, createMatch, advanceTo, dispatch, resultSummary, buildReplay, verifyReplay, pathEfficiency, gamepadState, padEdges, replayDigest} from '../src/booth-engine.mjs';
import {makeScenarios, rankEntries, callValues} from '../src/core.mjs';
import {signal} from '../src/combat.ts';

test('daily event seed is deterministic and scoped by local date and event',()=>{
 const a=dailySeed('GDC-2027-DAY1','2027-01-12');
 assert.deepEqual(a,dailySeed('gdc-2027-day1','2027-01-12'));
 assert.notEqual(a.seed,dailySeed('GDC-2027-DAY2','2027-01-12').seed);
 assert.notEqual(a.key,dailySeed('GDC-2027-DAY1','2027-01-13').key);
 assert.equal(normalizeEvent('  booth #1  '),'BOOTH-1');
 assert.deepEqual(makeScenarios(a.seed),makeScenarios(a.seed));
});
test('ranked leaderboards isolate the exact seed, mode and verified runs',()=>{
 const a=dailySeed('GDC','2027-01-12');
 const base={day:'2027-01-12',at:1,score:100,mode:'solo',seedKey:a.key,verified:true,ranked:true};
 assert.deepEqual(rankEntries([{...base,name:'A'},{...base,name:'B',score:999,seedKey:'wrong'},{...base,name:'C',score:999,verified:false},{...base,name:'D',score:999,mode:'duel'}],base.day,a.key).map(x=>x.name),['A']);
});
function run(chunks){
 const m=createMatch({seed:123456,mode:'solo',names:['TEST']});let t=0;
 const moveTo=n=>{while(t<n){t=Math.min(n,t+chunks);advanceTo(m,t)}};
 moveTo(50);dispatch(m,{p:0,type:'call',value:m.scenarios[0].best});
 moveTo(5400);const s=signal(m.seed,0,400);dispatch(m,{p:0,type:'aim',point:{x:s.target.x-.10,y:s.target.y},move:true});dispatch(m,{p:0,type:'fire',point:s.target});moveTo(15100);dispatch(m,{p:0,type:'call',value:m.scenarios[1].best});
 moveTo(21200);dispatch(m,{p:0,type:'lane',value:signal(m.seed,1,1200).lane});dispatch(m,{p:0,type:'fire'});moveTo(21500);dispatch(m,{p:0,type:'release'});
 moveTo(30100);dispatch(m,{p:0,type:'call',value:m.scenarios[2].best});moveTo(35000);dispatch(m,{p:0,type:'lane',value:1});dispatch(m,{p:0,type:'fire'});moveTo(45000);return m;
}
test('same inputs produce identical results at 60Hz, 144Hz and coarse frame intervals',()=>{
 const a=run(1000/60),b=run(1000/144),c=run(250);
 assert.deepEqual(resultSummary(a),resultSummary(b));
 assert.deepEqual(resultSummary(a),resultSummary(c));
 assert.equal(a.players[0].correct,3);assert.equal(a.players[0].hits,2);assert.ok(a.players[0].charge>0);
});
test('replay verifies exact deterministic score; payload edits and forged results fail',async()=>{
 const m=run(16.7);const envelope=await buildReplay(m);
 assert.equal((await verifyReplay(envelope)).ok,true);
 const tamper=structuredClone(envelope);tamper.payload.results[0].score+=10000;
 assert.equal((await verifyReplay(tamper)).ok,false);
 tamper.digest=await replayDigest(tamper.payload);
 assert.equal((await verifyReplay(tamper)).ok,false);
 const invalid=structuredClone(envelope);invalid.payload.events[0].tick=99999;invalid.digest=await replayDigest(invalid.payload);
 assert.equal((await verifyReplay(invalid)).ok,false);
});
test('event replay reconstructs deterministic bots and duel independently',async()=>{
 const m=createMatch({seed:22,mode:'bot',names:['A','BOT']});advanceTo(m,45000);
 assert.ok(m.players[1].score>0);
 assert.equal((await verifyReplay(await buildReplay(m))).ok,true);
 const duel=createMatch({seed:22,mode:'duel',names:['A','B']});
 dispatch(duel,{p:0,type:'call',value:0});dispatch(duel,{p:1,type:'call',value:2});
 advanceTo(duel,45000);assert.equal((await verifyReplay(await buildReplay(duel))).ok,true);
});
test('aim path efficiency is a measured bounded ratio and omitted without movement',()=>{
 assert.equal(pathEfficiency([{x:0,y:0},{x:.5,y:0},{x:1,y:0}]),100);
 assert.ok(pathEfficiency([{x:0,y:0},{x:.5,y:.5},{x:1,y:0}])<100);
 assert.equal(pathEfficiency([{x:.5,y:.5}]),null);
});
test('model difference uses authored expected points instead of a fabricated causal probability',()=>{
 const values=callValues(42.3);assert.deepEqual(values,[20,31.1,17.3]);assert.equal(Math.max(...values)-values[0],11.100000000000001);
});
test('controller axes, D-pad and trigger map to edge-only controls',()=>{
 const buttons=Array.from({length:17},()=>({pressed:false,value:0}));buttons[0]={pressed:true,value:1};buttons[15]={pressed:true,value:1};
 const p=gamepadState({axes:[.7,0],buttons});
 assert.equal(p.direction,1);assert.equal(p.fire,true);assert.deepEqual(padEdges({},p),{direction:1,fireDown:true,fireUp:false,call:null,start:false});
 assert.equal(padEdges(p,p).fireDown,false);
 assert.equal(padEdges(p,gamepadState(null)).fireUp,true);
});
