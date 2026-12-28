/** Pure deterministic combat primitives. Same normalized field on every screen. */
export type Point={x:number;y:number};
export type Signal={slot:number;phase:number;target:Point;lane:number;hazard:number;open:boolean;active:boolean;warning:boolean};
export const RADIUS=0.082;
export const PERIOD=[2000,2000,1250] as const;
export const LANE_X=[.20,.50,.80] as const;
function rand(seed:number,n:number):number {
  let x=(seed^Math.imul(n+1,0x9e3779b1))>>>0;
  x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;
  return (x>>>0)/4294967296;
}
export function signal(seed:number,round:number,elapsed:number):Signal{
  const period=PERIOD[Math.max(0,Math.min(2,round))]!;
  const ms=Math.max(0,Math.min(9999.999,elapsed));
  const slot=Math.floor(ms/period),phase=(ms%period)/period;
  const lane=Math.floor(rand(seed+round*817,slot)*3);
  const hazard=Math.floor(rand(seed+1673+round*111,slot)*3);
  return {slot,phase,lane,hazard,target:{x:LANE_X[lane]!+(rand(seed,slot*7+5)-.5)*.15,y:.24+(rand(seed+round,slot*13+1)-.5)*.25},open:round===1&&phase>=.6&&phase<=.8,active:round===0?phase>=.07&&phase<=.94:round===1?phase>=.6&&phase<=.8:true,warning:phase>=.38&&phase<=.72};
}
export function hitTest(point:Point,target:Point):boolean {
  if (![point.x,point.y,target.x,target.y].every(Number.isFinite))return false;
  return Math.hypot(point.x-target.x,point.y-target.y)<=RADIUS;
}
export function canStrike(s:Signal,lane:number,point?:Point):boolean {
 return s.active&&(point?hitTest(point,s.target):lane===s.lane);
}
export function canParry(s:Signal,holdMs:number,lane:number):boolean {
 return s.open&&holdMs>=160&&lane===s.lane;
}
export function comboValue(base:number,combo:number):number {
 return Math.round(Math.max(0,base)*(1+Math.min(5,Math.max(0,combo-1))*.12));
}
export function isBlast(s:Signal):boolean{return s.phase>=.73&&s.phase<=.94;}
export function safeCharge(current:number,dt:number,holding:boolean,lane:number,s:Signal):number {
  if(!holding||lane!==1||(s.hazard===1&&isBlast(s)))return current;
  return Math.max(0,Math.min(100,current+Math.min(100,Math.max(dt,0))*.0145));
}
export function laneFromX(x:number):number{return x<.35?0:x>.65?2:1;}
