import {contextFor} from './grid-context.mjs?v=3';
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
export function rankEntries(entries,day=dayKey()){return entries.filter(e=>e&&e.day===day&&!e.demo&&Number.isFinite(e.score)).sort((a,b)=>b.score-a.score||a.at-b.at).slice(0,10);}
export function randomAt(seed, index){let n=(seed^Math.imul(index+1,0x9e3779b1))>>>0; n^=n>>>16;n=Math.imul(n,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return ((n^n>>>16)>>>0)/4294967296;}
export function laneAt(seed,index){return Math.floor(randomAt(seed,index)*3);}
export function reactionMedian(values){const a=values.filter(n=>Number.isFinite(n)&&n>=0).sort((x,y)=>x-y);return a.length?Math.round((a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2):null;}
const BANK=[
 [
 {title:'Broken formation',context:'Two allies. Three drones. A safe side lane is open.',choices:['Rush center','Flank together','Wait in cover'],best:1,why:'A coordinated flank reduces isolated engagements.'},
 {title:'Last energy cell',context:'One shield remains. A full-strength enemy patrol guards the center.',choices:['Preserve charge','Chase patrol','Split up'],best:0,why:'Conserve limited resources when the objective is out of reach.'},
 {title:'Signal advantage',context:'Your squad has a clear approach and an isolated sentinel.',choices:['Retreat','Scatter','Push together'],best:2,why:'A coordinated push uses the temporary advantage.'}
 ],
 [
 {title:'Shifting veil',context:'A moving barrier obscures the center. The side aperture is predictable.',choices:['Fire blind','Hold aperture','Rush blindly'],best:1,why:'Waiting at the predictable opening makes the timing easier.'},
 {title:'Open corridor',context:'The sentinel flashes briefly before moving behind cover.',choices:['Time the pulse','Spam pulses','Abandon lane'],best:0,why:'A timed pulse trades speed for accuracy.'},
 {title:'False opening',context:'A bright decoy appears early. The real signal follows.',choices:['React instantly','Move randomly','Wait for confirmation'],best:2,why:'A confirmed signal avoids wasting your pulse on a decoy.'}
 ],
 [
 {title:'Final relay',context:'The center relay is almost powered. Warning pulses sweep adjacent lanes.',choices:['Leave relay','Secure relay','Chase score'],best:1,why:'Finish the objective and respect the warning pulses.'},
 {title:'Unstable core',context:'The relay needs steady energy but lane hazards move predictably.',choices:['Charge then evade','Ignore warnings','Sprint away'],best:0,why:'Alternate steady charging and safe movement.'},
 {title:'Overtime link',context:'The remaining charge is small. The far side is empty.',choices:['Hunt drones','Break connection','Finish safely'],best:2,why:'Complete the objective rather than chasing extra points.'}
 ]
];
export function makeScenarios(seed){return BANK.map((list,i)=>{const historical=contextFor(seed,i);const pressure=historical.rate<50?'Under pressure':historical.rate<60?'Even contest':'Momentum advantage';const index=(Math.floor(randomAt(seed,i+7)*list.length)+(historical.rate<50?1:0))%list.length;return {...list[index],source:'Training simulation',historical,pressure};});}
export function precisionHit(round,lane,target,progress){return round===0?lane===target:round===1&&progress>=.66&&progress<=.90;}
export function advanceCharge(current,dt,held,lane,hazard){if(!held||lane!==1||hazard===1)return current;return Math.min(100,Math.max(0,current)+Math.min(100,Math.max(0,dt))*.018);}
export const MODES=['Drone intercept','Pulse parry','Relay lock'];
