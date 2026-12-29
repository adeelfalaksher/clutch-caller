import {describe,it,expect} from 'vitest';
import {initialWarmup,moveWarmup,shootWarmup,warmupTarget} from '../src/ui/Warmup.ts';
describe('unranked first-shot tutorial',()=>{
 it('requires three real hits, ignores misses and never overcounts',()=>{
  let s=initialWarmup();s=shootWarmup(s,{x:.9,y:.9});expect(s.hits).toBe(0);expect(s.misses).toBe(1);
  for(let i=0;i<3;i++){const t=warmupTarget(s);expect(t).not.toBeNull();s=shootWarmup(s,t!);}
  expect(s.hits).toBe(3);expect(warmupTarget(s)).toBeNull();expect(shootWarmup(s,{x:0,y:0})).toEqual(s);
 });
 it('supports keyboard aiming, bounds movement, and detects invalid input',()=>{
  let s=initialWarmup();expect(shootWarmup(s).hits).toBe(0);
  s=moveWarmup(s,-1);expect(s.lane).toBe(0);expect(moveWarmup(s,-1).lane).toBe(0);
  expect(shootWarmup(s).hits).toBe(1);expect(shootWarmup(s,{x:NaN,y:.3}).hits).toBe(0);
 });
});
