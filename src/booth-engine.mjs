import {phaseAt,makeScenarios,dayKey,randomAt,points,multiplier,reactionMedian,arcadeGrade, decisionSwing, CALLS} from './core.mjs';
import {signal,canStrike,canParry,comboValue,isBlast,laneFromX,RADIUS} from './combat.ts';
import priors from './data/scenarios_aggregate.json' with {type:'json'};
export const STEP_MS=1000/60, END_TICK=2700, MAX_EVENTS=12000;
export const tickMs=tick=>tick*1000/60;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const hash32=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
export const RULESET='CC3.0-'+hash32(JSON.stringify(priors)).toString(16);
export function normalizeEvent(value){return String(value??'').trim().toUpperCase().replace(/[^A-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'C9-GDC-2027';}
export function dailySeed(event,day=dayKey()){const name=normalizeEvent(event),key=day+':'+name+':'+RULESET;return{day,name,key,seed:hash32(key)};}
const pointOf=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1?{x:Math.round(p.x*10000)/10000,y:Math.round(p.y*10000)/10000}:null;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function pathEfficiency(path){if(!Array.isArray(path)||path.length<2)return null;let total=0;for(let i=1;i<path.length;i++)total+=distance(path[i-1],path[i]);return total<.005?null:Math.round(clamp(distance(path[0],path.at(-1))/total*100,0,100));}
function fresh(name,bot){return{name,bot,lane:1,score:0,choice:null,correct:0,mult:1,attempts:0,hits:0,reactions:[],hitSlot:-1,attemptSlot:-1,charge:0,held:false,holdAt:0,combo:0,maxCombo:0,dodges:0,damage:0,parries:0,shieldSlot:-1,guard:false,chargeTicks:0,blastSlot:-1,hitAt:-1,missAt:-1,aim:null,pathSlot:-1,path:[],pathScores:[],calls:[]};}
function cleanName(n){return String(n??'GUEST').toUpperCase().replace(/[^A-Z0-9 _-]/g,'').slice(0,14)||'GUEST';}
export function createMatch({seed,mode='solo',names=['GUEST'],seedKey=null,demo=false}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!['solo','duel','bot'].includes(mode))throw Error('Invalid match configuration');
 const players=mode==='solo'?[fresh(cleanName(names[0]),demo)]:[fresh(cleanName(names[0]),false),fresh(mode==='bot'?'JUNIE BOT':cleanName(names[1]),mode==='bot')];
 const m={seed,mode,seedKey,demo,players,scenarios:makeScenarios(seed),tick:0,round:-1,phase:'idle',remaining:5000,slot:0,target:1,progress:0,signal:null,feedback:'',feedbackUntil:0,events:[],overflow:false,interrupted:false};
 setPhase(m,phaseAt(0));return m;
}
function setPhase(m,p){
 if(p.phase==='end'){m.phase='end';m.remaining=0;return;}
 if(m.round!==p.round){
  m.round=p.round;m.phase='call';m.feedback='';
  for(const q of m.players){q.choice=null;q.mult=1;q.lane=1;q.hitSlot=-1;q.attemptSlot=-1;q.held=false;q.charge=0;q.combo=0;q.blastSlot=-1;q.aim=null;q.holdAt=0;q.path=[];q.pathSlot=-1;q.shieldSlot=-1;q.guard=false;}
 }
 if(m.phase==='call'&&p.phase==='play'){
  const s=m.scenarios[m.round];
  for(const q of m.players){q.mult=multiplier(q.choice,s.best);if(q.mult===2)q.correct++;q.guard=q.choice===0;q.held=false;
   q.calls.push({round:m.round+1,title:s.title,rate:s.historical.rate,wins:s.historical.wins,sample:s.historical.rounds,choice:q.choice,best:s.best,value:q.choice===null?null:s.values[q.choice],bestValue:s.values[s.best],swing:decisionSwing(s.historical.rate,q.choice),gap:q.choice===null?null:Math.round((s.values[s.best]-s.values[q.choice])*10)/10,correct:q.mult===2});}
  m.feedback=m.players[0].mult===2?'2× TACTICAL IQ · '+s.why:'1× BASE · '+s.why;m.feedbackUntil=tickMs(m.tick)+1500;
 }
 m.phase=p.phase;m.remaining=p.remaining;
 const elapsed=tickMs(m.tick)%15000,play=Math.max(0,elapsed-5000);
 const s=signal(m.seed,m.round,play);m.signal=s;m.slot=s.slot;m.progress=s.phase;m.target=m.round===2?s.hazard:s.lane;
}
function feedback(m,msg,time=650){m.feedback=msg;m.feedbackUntil=tickMs(m.tick)+time;}
function award(m,q,base,msg){q.combo++;q.maxCombo=Math.max(q.maxCombo,q.combo);q.score+=points(comboValue(base,q.combo)*(q.choice===2?1.15:1),q.mult);q.hitAt=tickMs(m.tick);feedback(m,msg);}
function miss(m,q){q.combo=0;q.missAt=tickMs(m.tick);feedback(m,'MISSED',400);}
function aim(m,q,p,move=true){
 if(m.round===0){if(q.pathSlot!==m.slot){q.pathSlot=m.slot;q.path=q.aim?[q.aim]:[];}if(q.path.length<250)q.path.push(p);}
 q.aim=p;if(move)q.lane=laneFromX(p.x);
}
function apply(m,e){
 const q=m.players[e.p],s=m.signal;if(!q||m.phase==='end')return false;
 if(e.type==='call'){if(m.phase!=='call'||q.choice!==null)return false;q.choice=e.value;return true;}
 if(m.phase!=='play')return false;
 if(e.type==='lane'){if(q.lane===e.value)return false;q.lane=e.value;return true;}
 if(e.type==='aim'){if(q.aim&&q.aim.x===e.point.x&&q.aim.y===e.point.y&&(!e.move||q.lane===laneFromX(e.point.x)))return false;aim(m,q,e.point,e.move);return true;}
 if(e.type==='fire'){
  if(e.point)aim(m,q,e.point,true);
  if(m.round===0){if(q.attemptSlot===s.slot)return !!e.point;
   q.attemptSlot=s.slot;q.attempts++;
   if(canStrike(s,q.lane,e.point,RADIUS*(q.choice===1?1.12:1))){q.hits++;q.hitSlot=s.slot;q.reactions.push(Math.max(0,Math.round(s.phase*2000-140)));if(e.point){const score=pathEfficiency(q.path);if(score!==null)q.pathScores.push(score);}award(m,q,180,'DRONE INTERCEPTED');}else miss(m,q);
  }else{if(q.held)return !!e.point;q.held=true;q.holdAt=tickMs(m.tick);}
  return true;
 }
 if(e.type==='release'){if(!q.held)return false;q.held=false;const held=tickMs(m.tick)-q.holdAt;
  if(!e.cancel&&m.round===2&&s.phase>=.55&&s.phase<.73&&q.lane===s.hazard&&q.shieldSlot!==s.slot){q.shieldSlot=s.slot;feedback(m,'SHIELD TIMED');}
  if(!e.cancel&&m.round===1&&q.attemptSlot!==s.slot){q.attemptSlot=s.slot;q.attempts++;
   if(canParry(s,held,q.lane)){q.hits++;q.hitSlot=s.slot;q.reactions.push(Math.max(0,Math.round(s.phase*2000-1200)));award(m,q,220,'SIGHTLINE PARRY');}else miss(m,q);}
  return true;
 }
 return false;
}
function normalizeInput(e,n){
 if(!e||!Number.isInteger(e.p)||e.p<0||e.p>=n)return null;
 const x={p:e.p,type:e.type};
 if(e.type==='call'||e.type==='lane'){if(!Number.isInteger(e.value)||e.value<0||e.value>2)return null;x.value=e.value;}
 else if(e.type==='aim'){const p=pointOf(e.point);if(!p)return null;x.point=p;x.move=e.move!==false;}
 else if(e.type==='fire'){if(e.point!==undefined){const p=pointOf(e.point);if(!p)return null;x.point=p;}}
 else if(e.type==='release')x.cancel=!!e.cancel;
 else return null;
 return x;
}
export function dispatch(m,input){
 const e=normalizeInput(input,m.players.length);if(!e||m.players[e.p].bot||!apply(m,e))return false;
 if(m.events.length<MAX_EVENTS)m.events.push({tick:m.tick,...e});else m.overflow=true;
 return true;
}
function botAct(m,q,i){
 if(m.phase==='call'){if(tickMs(m.tick)%15000>=1800&&q.choice===null)apply(m,{p:i,type:'call',value:randomAt(m.seed,i+m.round*13)>.18?m.scenarios[m.round].best:(m.scenarios[m.round].best+1)%3});return;}
 const s=m.signal;
 if(m.round===0){q.lane=isBlast(s)?(s.hazard+1)%3:s.lane;if(s.active&&s.phase>=.30&&s.phase<.50&&q.attemptSlot!==s.slot)apply(m,{p:i,type:'fire'});}
 if(m.round===1){q.lane=s.lane;if(s.phase>=.30&&s.phase<.50&&q.attemptSlot!==s.slot&&!q.held)apply(m,{p:i,type:'fire'});if(s.open&&s.phase>=.70&&q.held)apply(m,{p:i,type:'release',cancel:false});}
 if(m.round===2){q.lane=s.hazard===1&&isBlast(s)?0:1;q.held=true;}
}
function step(m){
 m.tick++;setPhase(m,phaseAt(tickMs(m.tick)));if(m.phase==='end')return;
 const s=m.signal;
 for(let i=0;i<m.players.length;i++){const q=m.players[i];if(q.bot)botAct(m,q,i);
  if(m.phase!=='play')continue;
  if(m.round!==1&&isBlast(s)&&q.blastSlot!==s.slot){
   q.blastSlot=s.slot;if(q.lane===s.hazard){if(q.shieldSlot===s.slot){q.parries++;award(m,q,110,'PULSE DEFLECTED');}else if(q.guard){q.guard=false;feedback(m,'RESERVE SHIELD ABSORBED');}else{q.damage++;q.combo=0;q.missAt=tickMs(m.tick);q.score=Math.max(0,q.score-(q.choice===2?65:45));}}else{q.dodges++;q.score+=points(25,q.mult);}
  }
  if(m.round===2&&q.held&&q.lane===1&&!(s.hazard===1&&isBlast(s))){
   // Integer hundredths avoid floating-point drift across frame rates.
   const prev=q.charge;q.chargeTicks++;q.charge=Math.min(100,Math.round(q.chargeTicks*1450/6)/1000);
   const earned=Math.floor(q.charge/10)-Math.floor(prev/10);if(earned>0)q.score+=points(70*earned,q.mult);
   if(prev<100&&q.charge===100)award(m,q,260,'RELAY SECURED');
  }
 }
}
export function advanceTo(m,elapsed){if(!Number.isFinite(elapsed))return m;const goal=clamp(Math.floor(elapsed*60/1000+1e-7),m.tick,END_TICK);while(m.tick<goal)step(m);return m;}
export function resultSummary(m){return m.players.map(q=>({name:q.name,bot:q.bot,score:q.score,correct:q.correct,hits:q.hits,attempts:q.attempts,charge:Math.round(q.charge*10)/10,dodges:q.dodges,damage:q.damage,parries:q.parries,maxCombo:q.maxCombo,reaction:reactionMedian(q.reactions),path:reactionMedian(q.pathScores),grade:arcadeGrade(q),calls:q.calls.map(c=>({...c}))}));}
export async function replayDigest(payload){const bytes=new TextEncoder().encode(JSON.stringify(payload));const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
export async function buildReplay(m){
 if(m.tick!==END_TICK||m.demo||m.overflow)throw Error('Run is incomplete or log limit exceeded');
 const payload={version:RULESET,seed:m.seed,seedKey:m.seedKey,mode:m.mode,names:m.players.map(p=>p.name),interrupted:m.interrupted,events:m.events.map(e=>({...e})),results:resultSummary(m)};
 return {payload,digest:await replayDigest(payload)};
}
export async function verifyReplay(envelope){
 try{
  if(!envelope||!envelope.payload||typeof envelope.digest!=='string'||!/^[a-f0-9]{64}$/.test(envelope.digest))throw Error('Invalid replay file');
  const p=envelope.payload;if(p.version!==RULESET)throw Error('Replay belongs to another ruleset');
  if(!Number.isInteger(p.seed)||p.seed<0||p.seed>0xffffffff||!['solo','duel','bot'].includes(p.mode)||!Array.isArray(p.names)||p.names.length!==(p.mode==='solo'?1:2)||p.names.some(n=>typeof n!=='string'||n!==cleanName(n))||typeof p.interrupted!=='boolean'||!Array.isArray(p.events)||p.events.length>MAX_EVENTS||!Array.isArray(p.results))throw Error('Malformed replay');
  if(p.seedKey!==null){if(typeof p.seedKey!=='string'||p.seedKey.length>100)throw Error('Invalid event key');const [day,name,version,...rest]=p.seedKey.split(':');const expected=dailySeed(name,day);if(rest.length||!/^\d{4}-\d{2}-\d{2}$/.test(day)||version!==RULESET||expected.key!==p.seedKey||expected.seed!==p.seed)throw Error('Event seed mismatch');}
  if(JSON.stringify(p).length>1700000||await replayDigest(p)!==envelope.digest)throw Error('Checksum mismatch');
  const m=createMatch({seed:p.seed,mode:p.mode,names:p.names,seedKey:p.seedKey});let last=0;
  for(const e of p.events){if(!e||!Number.isInteger(e.tick)||e.tick<last||e.tick>=END_TICK)throw Error('Invalid event order');advanceTo(m,tickMs(e.tick));last=e.tick;const normalized=normalizeInput(e,m.players.length);if(!normalized||JSON.stringify({tick:e.tick,...normalized})!==JSON.stringify(e)||!dispatch(m,normalized))throw Error('Invalid input event');}
  advanceTo(m,tickMs(END_TICK));
  if(JSON.stringify(resultSummary(m))!==JSON.stringify(p.results))throw Error('Score reconstruction mismatch');
  return {ok:true,results:p.results,seedKey:p.seedKey,rankEligible:!!p.seedKey&&!p.interrupted&&p.mode==='solo'};
 }catch(e){return{ok:false,reason:e.message};}
}
export {gamepadState,padEdges} from './input/InputManager.ts';
