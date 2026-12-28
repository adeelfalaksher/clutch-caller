import {test,expect} from 'vitest';
import {STEP_MS,END_TICK,createMatch,advanceTo,dispatch,buildReplay,verifyReplay} from '../src/booth-engine.mjs';
import {callValues,arcadeGrade,makeScenarios,mulberry32,decisionSwing,combineTier,scenarioDeck} from '../src/core.mjs';
import {signal} from '../src/combat.ts';
test('60Hz ruleset has exact 300/900 tick phase boundaries and deterministic end',()=>{
 const m=createMatch({seed:17});expect(STEP_MS).toBeCloseTo(1000/60,9);expect(END_TICK).toBe(2700);
 advanceTo(m,4999);expect(m.phase).toBe('call');advanceTo(m,5000);expect(m.phase).toBe('play');advanceTo(m,15000);expect(m.round).toBe(1);advanceTo(m,45000);expect(m.phase).toBe('end');
});
test('Mulberry32 is seed-repeatable; scenario deck covers three decision bands',()=>{
 const a=mulberry32(9),b=mulberry32(9);expect(Array.from({length:12},()=>a())).toEqual(Array.from({length:12},()=>b()));
 expect(new Set(makeScenarios(9).map(x=>x.best)).size).toBe(3);expect(scenarioDeck()).toHaveLength(24);expect(scenarioDeck().filter(x=>x.kind==='balance')).toHaveLength(1);
});
test('decision swing is points vs reserve, not counterfactual win probability',()=>{
 expect(decisionSwing(42.3,1)).toBe(11.1);expect(decisionSwing(42.3,0)).toBe(0);expect(decisionSwing(42.3,null)).toBe(null);
 expect(combineTier(arcadeGrade({correct:3,hits:5,attempts:5,charge:100}).score)).toBe('CHAMPIONSHIP CALLER');
});
test('active objective shield intercept is deterministic and reconstructed',async()=>{
 const m=createMatch({seed:28});advanceTo(m,30100);dispatch(m,{p:0,type:'call',value:1});advanceTo(m,35000);
 const before=m.players[0].damage;const s=signal(m.seed,2,0);dispatch(m,{p:0,type:'lane',value:s.hazard});dispatch(m,{p:0,type:'fire'});advanceTo(m,35700);dispatch(m,{p:0,type:'release'});advanceTo(m,36100);
 expect(m.players[0].parries).toBe(1);expect(m.players[0].damage).toBe(before);
 advanceTo(m,45000);expect((await verifyReplay(await buildReplay(m))).ok).toBe(true);
});