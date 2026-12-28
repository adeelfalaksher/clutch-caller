import priors from './data/scenarios_aggregate.json' with {type:'json'};
import {mulberry32,randomAt} from './engine/Random.ts';
export {mulberry32,randomAt};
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
 {name:'Reserve shield',short:'GUARD',win:20,loss:20,trait:'First blast absorbed'},
 {name:'Dual-vector pinch',short:'CONTROL',win:90,loss:-12,trait:'12% wider spatial hit radius'},
 {name:'Overdrive entry',short:'SURGE',win:150,loss:-80,trait:'15% action bonus; 65-point damage'}
];
export function callValues(rate){const p=Math.max(0,Math.min(1,rate/100));return CALLS.map(x=>Math.round((p*x.win+(1-p)*x.loss)*10)/10);}
export function decisionSwing(rate,choice){return Number.isInteger(choice)&&choice>=0&&choice<3?Math.round((callValues(rate)[choice]-callValues(rate)[0])*10)/10:null;}
export function combineTier(score){return score>=90?'CHAMPIONSHIP CALLER':score>=80?'VARSITY CALLER':score>=65?'CONTENDER IGL':'ACADEMY PROSPECT';}
export function bestCall(rate){const v=callValues(rate);return v.indexOf(Math.max(...v));}
export function scenarioDeck(){const exact=priors.cohorts.filter(x=>x.kind==='exact'&&x.rounds>=priors.minimumCohort);const broad=priors.cohorts.find(x=>x.kind==='balance'&&x.side==='defender'&&x.balance==='behind'&&x.rounds>=priors.minimumCohort);return broad?[...exact,broad]:exact;}
export function makeScenarios(seed){
 const exact=scenarioDeck();
 const bands=[0,1,2].map(b=>exact.filter(x=>bestCall(x.rate)===b));
 const offset=Math.floor(randomAt(seed,101)*3),reverse=randomAt(seed,102)>.5;
 return [0,1,2].map(i=>{
   const b=(offset+(reverse?2*i:i))%3,list=bands[b].length?bands[b]:exact;
   const h=list[Math.floor(randomAt(seed,90+i)*list.length)];
   const best=bestCall(h.rate),values=callValues(h.rate);
   const title=h.kind==='balance'?'OUTNUMBERED RETAKE / BALANCE':h.allies+'v'+h.enemies+(h.side==='defender'?' RETAKE':' POST-PLANT HOLD');
   return {title,context:h.side==='defender'?'Objective armed. Choose the best risk/reward call.':'Protect the armed relay. Choose the best risk/reward call.',historical:h,best,values,
   choices:CALLS.map(x=>x.name+' · '+(x.win===x.loss?'+'+x.win+' safe':'+'+x.win+' / '+x.loss)),traits:CALLS.map(x=>x.trait),
   why:CALLS[best].name+' · '+values[best].toFixed(1)+' expected arcade value',
   pressure:h.rate<32?'Under pressure':h.rate<55?'Contested':'Momentum advantage',source:'Round-conditioned arcade model'};
 });
}
export function precisionHit(round,lane,target,progress){return round===0?lane===target:round===1&&progress>=.66&&progress<=.90;}
export function advanceCharge(current,dt,held,lane,hazard){if(!held||lane!==1||hazard===1)return current;return Math.min(100,Math.max(0,current)+Math.min(100,Math.max(0,dt))*.018);}
export const MODES=['Entry vector','Sightline intercept','Objective lockdown'];
