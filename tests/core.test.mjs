import test from 'node:test';
import assert from 'node:assert/strict';
import {phaseAt, multiplier, points, rankEntries, dayKey, laneAt, makeScenarios, reactionMedian, precisionHit, advanceCharge,bestCall,callValues,arcadeGrade} from '../src/core.mjs';

test('three rounds each split 5s call and 10s execution',()=>{
 assert.deepEqual(phaseAt(0),{round:0,phase:'call',remaining:5000});
 assert.deepEqual(phaseAt(5000),{round:0,phase:'play',remaining:10000});
 assert.deepEqual(phaseAt(15000),{round:1,phase:'call',remaining:5000});
 assert.deepEqual(phaseAt(35000),{round:2,phase:'play',remaining:10000});
 assert.deepEqual(phaseAt(45000),{round:2,phase:'end',remaining:0});
});
test('macro score doubles only valid correct answers',()=>{
 assert.equal(multiplier(2,2),2);
 assert.equal(multiplier(null,2),1);
 assert.equal(multiplier(-1,-1),1);
 assert.equal(points(50,2),100);
 assert.equal(points(-20,2),0);
});
test('leaderboard filters by local day and excludes attract',()=>{
 const a=[{day:'2026-12-28',score:20,name:'A',at:2},{day:'2026-12-28',score:50,name:'B',at:3},{day:'2026-12-28',score:50,name:'C',at:1},{day:'2026-12-27',score:100,name:'Old',at:1},{day:'2026-12-28',score:999,name:'Bot',at:0,demo:true}];
 assert.deepEqual(rankEntries(a,'2026-12-28').map(x=>x.name),['C','B','A']);
 assert.equal(dayKey(new Date(2026,11,28,12)), '2026-12-28');
});
test('seeded lanes and scenarios are repeatable and valid',()=>{
 assert.deepEqual(makeScenarios(42),makeScenarios(42));
 assert.equal(makeScenarios(42).length,3);
 for(let i=0;i<100;i++){assert.ok(laneAt(42,i)>=0&&laneAt(42,i)<3);}
 for(const s of makeScenarios(42))assert.ok(s.best>=0&&s.best<=2&&s.choices.length===3);
});
test('reaction median omits empty data',()=>{
 assert.equal(reactionMedian([]),null);
 assert.equal(reactionMedian([300,100,200]),200);
 assert.equal(reactionMedian([100,300]),200);
});
test('arcade grade gives a perfect run S with 100 points',()=>{
 assert.deepEqual(arcadeGrade({correct:3,hits:10,attempts:10,charge:100}),{score:100,grade:'S'});
});
test('arcade grade gives a zero run D with zero points',()=>{
 assert.deepEqual(arcadeGrade({correct:0,hits:0,attempts:0,charge:0}),{score:0,grade:'D'});
});
test('arcade grade treats missing and invalid performance values as zero',()=>{
 assert.deepEqual(arcadeGrade({correct:NaN,hits:2,attempts:0,charge:Infinity}),{score:0,grade:'D'});
 assert.deepEqual(arcadeGrade({}),{score:0,grade:'D'});
 assert.deepEqual(arcadeGrade(null),{score:0,grade:'D'});
 assert.deepEqual(arcadeGrade({correct:'3',hits:'1',attempts:'2',charge:'100'}),{score:0,grade:'D'});
 assert.deepEqual(arcadeGrade({correct:3,hits:10,attempts:0,charge:100}),{score:65,grade:'C'});
});
test('arcade grade clamps its inputs and composite to the 0–100 range',()=>{
 assert.deepEqual(arcadeGrade({correct:4,hits:12,attempts:10,charge:150}),{score:100,grade:'S'});
 assert.deepEqual(arcadeGrade({correct:-2,hits:-1,attempts:10,charge:-20}),{score:0,grade:'D'});
});
test('arcade grade assigns the published letter thresholds',()=>{
 assert.equal(arcadeGrade({correct:3,hits:1,attempts:1,charge:60}).grade,'S');
 assert.equal(arcadeGrade({correct:3,hits:1,attempts:1,charge:20}).grade,'A');
 assert.equal(arcadeGrade({correct:3,hits:1,attempts:1,charge:0}).grade,'B');
 assert.equal(arcadeGrade({correct:0,hits:1,attempts:1,charge:100}).grade,'C');
});
test('precision windows are bounded and include the correct endpoints',()=>{assert.equal(precisionHit(0,1,1,.1),true); assert.equal(precisionHit(0,0,1,.1),false); assert.equal(precisionHit(1,0,1,.65),false); assert.equal(precisionHit(1,0,1,.66),true); assert.equal(precisionHit(1,0,1,.9),true); assert.equal(precisionHit(1,0,1,.91),false);});
test('relay charges only in safe center lane and caps at 100',()=>{assert.equal(advanceCharge(20,100,true,1,0),21.8); assert.equal(advanceCharge(20,100,true,1,1),20); assert.equal(advanceCharge(20,100,false,1,0),20); assert.equal(advanceCharge(20,100,true,0,2),20); assert.equal(advanceCharge(99,1000,true,1,2),100);});
test('historical context is descriptive and never used as call win probability',()=>{for(const s of makeScenarios(99)){assert.ok(s.historical.rounds>=20);assert.ok(s.historical.wins<=s.historical.rounds);assert.equal(s.source,'Round-conditioned arcade model');assert.ok(s.historical.rate>=0&&s.historical.rate<=100);}});
test('risk/reward model is explicit and highest expected utility wins',()=>{assert.deepEqual(callValues(0),[20,-12,-80]);assert.equal(bestCall(9.5),0);assert.equal(bestCall(42.3),1);assert.equal(bestCall(87.5),2);for(let seed=0;seed<30;seed++){const s=makeScenarios(seed);assert.equal(new Set(s.map(x=>x.best)).size,3);for(const x of s){assert.equal(x.best,bestCall(x.historical.rate));assert.equal(Math.round(x.historical.wins/x.historical.rounds*1000)/10,x.historical.rate)}}});
