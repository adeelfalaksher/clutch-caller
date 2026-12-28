import test from 'node:test';
import assert from 'node:assert/strict';
import {phaseAt, multiplier, points, rankEntries, dayKey, laneAt, makeScenarios, reactionMedian} from '../src/core.mjs';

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