import priors from './clutch-priors.json' with {type:'json'};
// Deterministic, browser-independent game rules.
export const ROUND_MS=15000, CALL_MS=5000, MATCH_MS=45000;
export function phaseAt(ms){
 const elapsed=Math.max(0,Number.isFinite(ms)?ms:0);
 if(elapsed>=MATCH_MS)return {round:2,phase:'end',remaining:0};
 const round=Math.floor(elapsed/ROUND_MS), local=elapsed%ROUND_MS;
 return local<CALL_MS?{round,phase:'call',remaining:CALL_MS-local}:{round,phase:'play',remaining:ROUND_MS-local};
}
export function multiplier(choice,best){return Number.isInteger(choice)&&choice>=0&&choice<3&&choice===best?2:1;}
export function points(base,mult=1){return Math.round(Math.max(0,Number.isFinite(base)?base:0)*(mult===2?2:1));}
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function rankEntries(entries,day=dayKey(),seedKey){return entries.filter(e=>e&&e.day===day&&!e.demo&&e.ranked!==false&&Number.isFinite(e.score)&&(seedKey===undefined||(e.seedKey===seedKey&&e.verified===true&&e.mode==='solo'))).sort((a,b)=>b.score-a.score||a.at-b.at).slice(0,10);}
export function randomAt(seed, index){let n=(seed^Math.imul(index+1,0x9e3779b1))>>>0; n^=n>>>16;n=Math.imul(n,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return ((n^n>>>16)>>>0)/4294967296;}
export function laneAt(seed,index){return Math.floor(randomAt(seed,index)*3);}
export function reactionMedian(values){const a=values.filter(n=>Number.isFinite(n)&&n>=0).sort((x,y)=>x-y);return a.length?Math.round((a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2):null;}
export function arcadeGrade(input={}){
 const {correct=0,hits=0,attempts=0,charge=0}=input&&typeof input==='object'?input:{};
 const bounded=value=>Math.max(0,Math.min(100,Number.isFinite(value)?value:0));
 const calls=bounded(Number.isFinite(correct)?correct/3*100:0),precision=Number.isFinite(attempts)&&attempts>0&&Number.isFinite(hits)?bounded(hits/attempts*100):0,relay=bounded(charge);
 // Calls, precision, and relay contribute 40%, 35%, and 25%; grades are S≥90, A≥80, B≥70, C≥60, else D.
 const score=Math.round((calls*.4)+(precision*.35)+(relay*.25));
 return {score,grade:score>=90?'S':score>=80?'A':score>=70?'B':score>=60?'C':'D'};
}
// Authored decision utilities. The same observed cohort rate is used across simulated calls.
export const CALLS=[
 {name:'Save reserve',short:'SAFE',win:20,loss:20},
 {name:'Crossfire pinch',short:'BALANCED',win:90,loss:-12},
 {name:'Flash-swing entry',short:'HIGH RISK',win:150,loss:-80}
];
export function callValues(rate){const p=Math.max(0,Math.min(1,rate/100));return CALLS.map(x=>Math.round((p*x.win+(1-p)*x.loss)*10)/10);}
export function bestCall(rate){const v=callValues(rate);return v.indexOf(Math.max(...v));}
export function makeScenarios(seed){
 const exact=priors.cohorts.filter(x=>x.kind==='exact'&&x.rounds>=priors.minimumCohort);
 const bands=[0,1,2].map(b=>exact.filter(x=>bestCall(x.rate)===b));
 const offset=Math.floor(randomAt(seed,101)*3),reverse=randomAt(seed,102)>.5;
 return [0,1,2].map(i=>{
   const b=(offset+(reverse?2*i:i))%3,list=bands[b].length?bands[b]:exact;
   const h=list[Math.floor(randomAt(seed,90+i)*list.length)];
   const best=bestCall(h.rate),values=callValues(h.rate);
   const title=h.allies+'v'+h.enemies+(h.side==='defender'?' RETAKE':' POST-PLANT HOLD');
   return {title,context:h.side==='defender'?'Objective armed. Choose the best risk/reward call.':'Protect the armed relay. Choose the best risk/reward call.',historical:h,best,values,
   choices:CALLS.map(x=>x.name+' · '+(x.win===x.loss?'+'+x.win+' safe':'+'+x.win+' / '+x.loss)),
   why:CALLS[best].name+' · '+values[best].toFixed(1)+' expected arcade value',
   pressure:h.rate<32?'Under pressure':h.rate<55?'Contested':'Momentum advantage',source:'Round-conditioned arcade model'};
 });
}
export function precisionHit(round,lane,target,progress){return round===0?lane===target:round===1&&progress>=.66&&progress<=.90;}
export function advanceCharge(current,dt,held,lane,hazard){if(!held||lane!==1||hazard===1)return current;return Math.min(100,Math.max(0,current)+Math.min(100,Math.max(0,dt))*.018);}
export const MODES=['Entry flick & dodge','Sightline parry','Objective relay'];
