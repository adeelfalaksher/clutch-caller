export type WarmupState = {hits:number;misses:number;lane:number;last:'ready'|'hit'|'miss'};
type Point = {x:number;y:number};
const TARGETS:ReadonlyArray<Point>=[{x:.2,y:.31},{x:.5,y:.25},{x:.8,y:.40}];
export function initialWarmup():WarmupState{return {hits:0,misses:0,lane:1,last:'ready'}}
export function warmupTarget(s:WarmupState):Point|null{return TARGETS[s.hits]??null}
export function moveWarmup(s:WarmupState,delta:number):WarmupState{
  return {...s,lane:Math.max(0,Math.min(2,s.lane+Math.sign(Number.isFinite(delta)?delta:0)))}
}
export function shootWarmup(s:WarmupState,point?:Point):WarmupState{
  const t=warmupTarget(s);if(!t)return s;
  const hit=point?Number.isFinite(point.x)&&Number.isFinite(point.y)&&Math.hypot((point.x-t.x)/.082,(point.y-t.y)/.082)<=1:s.lane===s.hits;
  return hit?{...s,hits:s.hits+1,last:'hit'}:{...s,misses:s.misses+1,last:'miss'};
}
