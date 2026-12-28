import {phaseAt,multiplier,points,dayKey,randomAt,laneAt,makeScenarios,reactionMedian,arcadeGrade,MODES,precisionHit,advanceCharge} from './core.mjs';
import {drawArena} from './arena.js';
import {signal,canStrike,canParry,comboValue,isBlast,safeCharge,laneFromX} from './combat.ts';
import {saveScores,leaders,today,clearToday,prefs,setPrefs,broadcast,subscribe} from './store.js';
const $=id=>document.getElementById(id);
const isViewer=new URLSearchParams(location.search).get('screen')==='spectator';
let settings=prefs(),playing=false,match=null,lastInteraction=performance.now(),lastSent=0,lastFrame=0,board=[],latest=null,finished=null,audioCtx;
let viewerState=null;
const fmt=n=>Number(n).toFixed(0).toString().padStart(2,'0');
const seconds=n=>(Math.max(0,n)/1000).toFixed(2).padStart(5,'0');
function show(panel){for(const id of ['home','game','result'])$(id).hidden=id!==panel;$('leaderSection').hidden=panel==='game';window.scrollTo({top:0,behavior:'instant'});}
function beep(kind='hit'){
 if(!settings.sound)return;
 try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();
 const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type=kind==='miss'?'triangle':'sine';o.frequency.setValueAtTime(kind==='miss'?150:kind==='call'?480:800,t);o.frequency.exponentialRampToValueAtTime(kind==='miss'?80:kind==='call'?660:1180,t+.10);g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.15)}catch{}
}
function freshPlayer(name,bot=false){return{name,bot,lane:1,score:0,choice:null,correct:0,mult:1,attempts:0,hits:0,reactions:[],hitSlot:-1,attemptSlot:-1,charge:0,held:false,lastBotAt:0,awarded:0,combo:0,maxCombo:0,dodges:0,damage:0,blastSlot:-1,holdAt:0,hitAt:0,missAt:0,aim:null}}
function start(mode,demo=false){
 finished=null;const seed=Math.floor(Math.random()*0x7fffffff);
 const name=($('callSign')?.value||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,10)||'GUEST';const players=mode==='duel'?[freshPlayer(name+' 1'),freshPlayer('GUEST 2')]:mode==='bot'?[freshPlayer(name),freshPlayer('BOT',true)]:[freshPlayer(demo?'AUTO PILOT':name,demo)];
 match={mode,demo,seed,scenarios:makeScenarios(seed),players,start:performance.now(),round:-1,phase:'idle',remaining:5000,slot:0,target:1,progress:0,last:0,roundBase:0,signal:null,feedback:'',feedbackUntil:0};
 playing=true;lastFrame=performance.now();show('game');$('demoBadge').hidden=!demo;$('modeLabel').textContent=demo?'AUTOPILOT / ATTRACT':mode==='duel'?'LOCAL DUEL':mode==='bot'?'BOT CHALLENGE':'SOLO ARCADE';
 $('arena').focus({preventScroll:true});tick(lastFrame);
}
function endEarly(){playing=false;match=null;finished=null;lastInteraction=performance.now();show('home');sendIdle()}
function chosen(i,choice){
 if(!playing||match.phase!=='call'||!match.players[i]||match.players[i].choice!==null||choice<0||choice>2)return;
 match.players[i].choice=choice;beep('call');updateChoices();
}
function move(i,delta){const p=match?.players[i];if(!playing||!p||match.phase!=='play')return;p.lane=Math.max(0,Math.min(2,p.lane+delta))}
function award(p,base,msg){p.combo++;p.maxCombo=Math.max(p.maxCombo,p.combo);p.score+=points(comboValue(base,p.combo),p.mult);p.hitAt=Date.now();match.feedback=msg;match.feedbackUntil=performance.now()+650;beep();}
function miss(p){p.combo=0;p.missAt=Date.now();match.feedback='MISSED';match.feedbackUntil=performance.now()+400;beep('miss');}
function strike(i,point){const p=match?.players[i],s=match?.signal;if(!playing||match.phase!=='play'||!p||!s)return;if(p.attemptSlot===s.slot)return;p.attemptSlot=s.slot;p.attempts++;
 if(canStrike(s,p.lane,point)){p.hits++;p.hitSlot=s.slot;p.reactions.push(Math.max(0,Math.round(s.phase*2000-140)));award(p,180,'DRONE INTERCEPTED')}else miss(p);
}
function fire(i,point){
 if(!playing||match.phase!=='play')return;const p=match.players[i];if(!p)return;
 if(point){p.aim=point;if(match.round!==0)p.lane=laneFromX(point.x);}
 if(match.round===0){strike(i,point);return;}
 if(!p.held){p.held=true;p.holdAt=performance.now();}
}
function release(i,cancel=false){
 const p=match?.players[i];if(!p||!p.held)return;const s=match.signal;const held=performance.now()-p.holdAt;p.held=false;
 if(cancel||!playing||match.phase!=='play'||match.round!==1||!s||p.attemptSlot===s.slot)return;
 p.attemptSlot=s.slot;p.attempts++;
 if(canParry(s,held,p.lane)){p.hits++;p.hitSlot=s.slot;p.reactions.push(Math.max(0,Math.round(s.phase*2000-1200)));award(p,220,'SIGHTLINE PARRY')}else miss(p);
}
function updateChoices(){
 if(!match)return;const p=match.players[0], s=match.scenarios[match.round];
 if(!s)return;
 $('scenarioTitle').textContent=s.title;$('scenarioContext').textContent=s.context;const h=s.historical;$('historical').dataset.rate=String(h.rate);$('historical').textContent='GRID · '+h.wins+'/'+h.rounds+' observed round wins ('+h.rate.toFixed(1)+'%) · '+s.pressure+'. Choose highest arcade value (win/loss points).';
 const box=$('choices');box.replaceChildren();
 s.choices.forEach((v,i)=>{const btn=document.createElement('button');btn.type='button';const key=document.createElement('b');key.textContent=String(i+1);btn.append(key,document.createTextNode(v));if(p.choice===i)btn.classList.add('selected');btn.disabled=p.choice!==null;btn.addEventListener('click',()=>chosen(0,i));box.append(btn)});
 $('callHint').textContent=match.mode==='duel'?'P1 selects with A / S / D · P2 selects with ← / ↓ / →. Both choices lock after selection.':p.choice===null?'Press 1, 2 or 3, or tap a call. Highest model value doubles execution points.':'Call locked. Get ready to execute.';
 if(match.mode==='duel'&&match.players[1].choice!==null)$('callHint').textContent+=' · P2 locked';
}
function setRound(round){
 match.round=round;match.phase='call';match.slot=0;match.target=1;match.progress=0;match.signal=null;match.feedback='';$('arenaHud').textContent='';
 for(const p of match.players){p.choice=null;p.mult=1;p.lane=1;p.hitSlot=-1;p.attemptSlot=-1;p.held=false;p.charge=0;p.awarded=0;p.lastBotAt=0;p.combo=0;p.blastSlot=-1;p.aim=null;p.holdAt=0}
 $('roundTitle').textContent='ROUND '+fmt(round+1);$('challenge').textContent=MODES[round];$('callPanel').hidden=false;
 [...$('rounds').children].forEach((s,i)=>{s.className=i===round?'active':i<round?'done':''});
 updateChoices();$('instruction').textContent='Choose the best tactical call before the five-second decision window closes.';
}
function playPhase(){
 match.phase='play';$('callPanel').hidden=true;
 const s=match.scenarios[match.round];
 for(const p of match.players){p.mult=multiplier(p.choice,s.best);if(p.mult===2)p.correct++;p.held=false;}
 const duel=match.mode==='duel';match.feedback=pCallText(match.players[0],s);match.feedbackUntil=performance.now()+1500;
 $('instruction').textContent=[
 'Flick-click each of five drones. Dodge orange shockwaves with lane movement. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'Mouse/tap the drone, A/D or arrows to dodge. Keyboard: select drone lane, Space.'),
 'Line up the emerging sentinel. Hold fire, then release during the 0.40s green peek. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'Move to its lane; hold and release Space or drag on the arena.'),
 'Hold the relay in the middle. Move away from each orange projectile blast, then return. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'A/D or arrows; hold Space or drag on the arena.')
 ][match.round];
 $('arenaHud').textContent=s.why;beep('call');
}
function pCallText(p,s){return p.mult===2?'2× TACTICAL IQ · '+s.why:'1× BASE · '+s.why;}
function reportMetrics(p){
 const grade=arcadeGrade(p),reaction=reactionMedian(p.reactions);
 return [['ARCADE GRADE',grade.grade+' · '+grade.score+'/100'],['TACTICAL IQ',Math.round(p.correct/3*100)+'%'],['PRECISION',(p.attempts?Math.round(p.hits/p.attempts*100):0)+'%'],['MEDIAN REACTION',reaction===null?'N/A':reaction+' ms'],['MAX COMBO',p.maxCombo+'×'],['DODGES',String(p.dodges)],['RELAY COMPLETION',Math.round(p.charge)+'%']];
}
function snapshot(){
 if(!match)return {phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()};
 return {phase:match.phase,round:match.round,remaining:match.remaining,slot:match.slot,target:match.target,progress:match.progress,signal:match.signal,scenario:match.scenarios[match.round],feedback:performance.now()<match.feedbackUntil?match.feedback:'',mode:match.mode,demo:match.demo,players:match.players.map(p=>({name:p.name,score:p.score,lane:p.lane,mult:p.mult,correct:p.correct,charge:p.charge,hitSlot:p.hitSlot,attempts:p.attempts,hits:p.hits,held:p.held,combo:p.combo,maxCombo:p.maxCombo,dodges:p.dodges,damage:p.damage,hitAt:p.hitAt,missAt:p.missAt,aim:p.aim})),leaders:board,ts:Date.now()};
}
function sendIdle(){broadcast({phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()})}
function renderScores(container,players){container.replaceChildren();for(const p of players||[]){
 const wrap=document.createElement('div');wrap.className='score-panel';const row=document.createElement('div'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=p.name;score.textContent=Math.round(p.score).toLocaleString('en-US');row.append(name,score);const small=document.createElement('small');small.textContent=(p.mult===2?'2× TACTICAL BONUS':'1× BASE')+' · '+(p.correct||0)+'/3 calls · '+(p.combo||0)+'× combo · '+(p.dodges||0)+' dodges';wrap.append(row,small);container.append(wrap)
 }}
function renderLeaders(container,rows){container.replaceChildren();if(!rows?.length){const el=document.createElement('div');el.className='empty';el.textContent='No runs yet. Set the first score.';container.append(el);return}
 rows.forEach((p,i)=>{const div=document.createElement('div');div.className='leader-row';const rank=document.createElement('span');rank.className='rank';rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.textContent=p.name;const val=document.createElement('strong');val.textContent=Number(p.score).toLocaleString('en-US');div.append(rank,name,val);container.append(div)})
}
async function refresh(){board=await leaders();renderLeaders($('leaderboard'),board);if(!playing)sendIdle();}
function botAct(p,i,local){
 if(match.phase==='call'){if(local>1800&&p.choice===null)chosen(i,randomAt(match.seed,i+match.round*13)>.18?match.scenarios[match.round].best:(match.scenarios[match.round].best+1)%3);return;}
 const s=match.signal;if(!s)return;
 if(match.round===0){p.lane=isBlast(s)?(s.hazard+1)%3:s.lane;if(s.active&&s.phase>.25&&s.phase<.50&&p.attemptSlot!==s.slot)fire(i)}
 if(match.round===1){p.lane=s.lane;if(s.phase>.28&&s.phase<.50&&p.attemptSlot!==s.slot&&!p.held)fire(i);if(s.open&&s.phase>.65&&p.held)release(i)}
 if(match.round===2){p.lane=s.hazard===1&&isBlast(s)?0:1;p.held=true;}
}
function tick(now){
 if(!playing||!match)return;
 const dt=Math.min(100,Math.max(0,now-lastFrame));lastFrame=now;const elapsed=now-match.start;const p=phaseAt(elapsed);
 if(p.phase==='end'){finish();return}
 if(match.round!==p.round)setRound(p.round);
 if(match.phase!==p.phase&&p.phase==='play')playPhase();
 match.remaining=p.remaining;
 const local=elapsed%15000,play=Math.max(0,local-5000);
 const s=signal(match.seed,match.round,play);match.signal=s;match.slot=s.slot;match.progress=s.phase;match.target=match.round===2?s.hazard:s.lane;const arena=$('arena');Object.assign(arena.dataset,{slot:String(s.slot),lane:String(s.lane),hazard:String(s.hazard),targetX:String(s.target.x),targetY:String(s.target.y),active:String(s.active),peek:String(s.open),phase:String(s.phase)});
 for(let i=0;i<match.players.length;i++){
  const q=match.players[i];if(q.bot)botAct(q,i,local);
  if(match.phase==='play'&&match.round!==1&&isBlast(s)&&q.blastSlot!==s.slot){
   q.blastSlot=s.slot;if(q.lane===s.hazard){q.damage++;q.combo=0;q.missAt=Date.now();q.score=Math.max(0,q.score-45);beep('miss')}else{q.dodges++;q.score+=points(25,q.mult);}
  }
  if(match.phase==='play'&&match.round===2){
   const prev=q.charge;q.charge=safeCharge(q.charge,dt,q.held,q.lane,s);
   const earn=Math.floor(q.charge/10)-Math.floor(prev/10);if(earn>0){q.score+=points(70*earn,q.mult);q.awarded+=earn;beep()}
   if(prev<100&&q.charge>=100){award(q,260,'RELAY SECURED');}
  }
 }
 const state=snapshot();drawArena($('arena'),state,now,settings.reduced);if(p.phase==='play'){const lane=['LEFT','MID','RIGHT'][match.target];const hint=match.round===0?'DRONE '+(match.slot+1)+'/5 · '+lane:match.round===1?(s.open?'PARRY NOW':'AIM / CHARGE · '+lane):'HAZARD LANE: '+lane; $('arenaHud').textContent=hint;}
 $('clock').textContent=seconds(p.remaining);$('phaseLabel').textContent=p.phase==='call'?'DECIDE':'EXECUTE';
 if(now-lastSent>110){renderScores($('scorePanels'),state.players);broadcast(state);lastSent=now;}
}
async function finish(){
 playing=false;const m=match;if(!m)return;
 if(m.demo){endEarly();lastInteraction=performance.now()-15000;return;}
 m.phase='end';m.remaining=0;finished=m;
 const date=dayKey(),at=Date.now();const entries=m.players.filter(p=>!p.bot).map((p,i)=>({id:crypto.randomUUID?.()||at+'-'+i+'-'+Math.random(),day:date,at:at+i,name:p.name,score:p.score,demo:false,mode:m.mode,ranked:m.mode!=='bot',matchId:String(at),calls:p.correct,hits:p.hits,attempts:p.attempts,dodges:p.dodges,charge:Math.round(p.charge)}));
 await saveScores(entries);board=await leaders();renderLeaders($('leaderboard'),board);broadcast(snapshot());
 const sorted=[...m.players].sort((a,b)=>b.score-a.score);
 $('resultNote').textContent=m.players.length>1?(sorted[0].score===sorted[1].score?'Draw. Both players tied.':sorted[0].name+' wins the arena.'):'Your 45-second session is complete.';
 $('resultStats').replaceChildren();
 for(const p of m.players){
  const box=document.createElement('div');box.className='report-player';const name=document.createElement('h3');name.textContent=p.name;const big=document.createElement('div');big.className='report-big';big.textContent=p.score.toLocaleString('en-US')+' PTS';const metrics=document.createElement('div');metrics.className='metric-grid';
  const stats=reportMetrics(p);
  for(const [l,v]of stats){const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=l;b.textContent=v;d.append(a,b);metrics.append(d)}
  const note=document.createElement('p');note.textContent=p.hits+' precision actions · '+p.damage+' shockwave hits · Local arcade metrics, not professional benchmarks.';
  box.append(name,big,metrics,note);$('resultStats').append(box);
 }
 show('result');lastInteraction=performance.now();
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function saveCard(){
 if(!finished)return;const c=document.createElement('canvas');c.width=1200;c.height=800;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,1200,800);g.addColorStop(0,'#071a2e');g.addColorStop(1,'#143f55');x.fillStyle=g;x.fillRect(0,0,1200,800);x.strokeStyle='#45d7ff';x.lineWidth=4;x.strokeRect(35,35,1130,730);x.fillStyle='#50dcff';x.font='bold 42px system-ui';x.fillText('CLUTCH CALLER',75,120);x.fillStyle='#e8f7ff';x.font='bold 31px system-ui';x.fillText('45-SECOND ARENA REPORT',75,176);
 finished.players.forEach((p,i)=>{const y=230+i*240,metrics=reportMetrics(p),line=items=>items.map(([label,value])=>label+' '+value).join('  |  ');x.fillStyle=i?'#ffc47a':'#63defe';x.font='bold 25px system-ui';x.fillText(p.name,75,y,1050);x.font='bold 64px system-ui';x.fillText(p.score.toLocaleString('en-US')+' PTS',75,y+65,1050);x.fillStyle='#f0f7fa';x.font='20px system-ui';x.fillText(line([...metrics.slice(0,3),metrics[6]]),75,y+107,1050);x.fillText(line(metrics.slice(3,6)),75,y+142,1050)});
 x.font='18px system-ui';x.fillStyle='#aac5d7';x.fillText('Original arcade • Local score • '+dayKey(),75,725);c.toBlob(b=>{if(b)download(b,'clutch-caller-score.png')},'image/png');
}
async function openStaff(){if(!$('settings').open)$('settings').showModal();lastInteraction=performance.now();$('sessionStats').textContent='Loading today’s local runs…';const entries=await today();const total=new Set(entries.map(e=>e.matchId||e.id)).size;$('sessionStats').textContent='Today: '+total+' completed sessions · '+entries.length+' player runs';}
function updateSettings(){
 $('sound').textContent=settings.sound?'Sound on':'Sound off';$('toggleSound').checked=settings.sound;$('reduceMotion').checked=settings.reduced;$('attract').checked=settings.attract;setPrefs(settings);
}
function interact(){lastInteraction=performance.now();if(playing&&match?.demo){start('solo');return true}return false}
function keydown(e){
 if(e.shiftKey&&e.key==='F12'){e.preventDefault();openStaff();return}
 if($('settings').open)return;const k=e.key.toLowerCase();if(e.repeat)return;
 if(playing&&match?.demo){if([' ','enter','1','2','3'].includes(k)){e.preventDefault();interact()}return}
 if(!playing){if(k===' '&&!$('home').hidden&&(e.target===document.body||e.target.tagName==='CANVAS')){e.preventDefault();start('solo')}return}
 if([' ','enter','arrowleft','arrowright','arrowdown','arrowup','a','d','s','w','1','2','3'].includes(k))e.preventDefault();
 if(k==='escape'){endEarly();return}
 if(match.phase==='call'){
  if(['1','2','3'].includes(k))chosen(0,Number(k)-1);
  if(match.mode==='duel'){if(['a','s','d'].includes(k))chosen(0,['a','s','d'].indexOf(k));if(['arrowleft','arrowdown','arrowright'].includes(k))chosen(1,['arrowleft','arrowdown','arrowright'].indexOf(k))}
  return;
 }
 if(k==='a'||k==='arrowleft')move(match.mode==='duel'&&k==='arrowleft'?1:0,-1);
 if(k==='d'||k==='arrowright')move(match.mode==='duel'&&k==='arrowright'?1:0,1);
 if(k===' ')fire(0);if(k==='enter')fire(match.mode==='duel'?1:0);
}
function keyup(e){if(e.key===' ')release(0);if(e.key==='Enter')release(match?.mode==='duel'?1:0)}
function viewerLoop(now){
 if(viewerState&&Date.now()-viewerState.ts>4000&&viewerState.phase!=='end')viewerState=null;
 const s=viewerState||{phase:'idle',players:[]};
 drawArena($('crowd'),s,now,settings.reduced);
 $('viewerStatus').textContent=s.phase==='idle'?'WAITING FOR KIOSK':s.demo?'ATTRACT MODE':s.phase==='end'?'MATCH COMPLETE':'ROUND '+fmt(s.round+1)+' · '+s.phase.toUpperCase();
 const hype=s.players?.length?Math.min(100,Math.round(Math.max(...s.players.map(p=>p.combo*14+p.charge*.5+(p.mult===2?15:0))))):0;$('hypeValue').textContent=hype+'%';$('hypeFill').style.width=hype+'%';$('viewerClock').textContent=seconds(s.remaining||0);$('viewerOverlay').textContent=s.phase==='idle'?'Open a player tab on this origin.':s.phase==='end'?'NEXT CHALLENGER UP':(MODES[s.round]||'Arena')+' · '+(s.mode||'').toUpperCase();
 requestAnimationFrame(viewerLoop);
}
function loop(now){if(playing)tick(now);else if(!$('home').hidden){drawArena($('preview'),{},now,settings.reduced);if(settings.attract&&!$('settings').open&&now-lastInteraction>15000)start('solo',true);}else if(!$('result').hidden&&settings.attract&&!$('settings').open&&now-lastInteraction>15000){start('solo',true);}
 requestAnimationFrame(loop);
}
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{});};
if(isViewer){
 $('player').hidden=true;$('viewer').hidden=false;$('staff').hidden=true;$('sound').hidden=true;$('spectate').textContent='Player ↗';$('spectate').onclick=()=>window.open('./','_blank','noopener');
 subscribe(s=>{if(!s||!Number.isFinite(s.ts))return;viewerState=s;renderScores($('viewerScores'),s.players);renderLeaders($('viewerLeaders'),s.leaders)});
 requestAnimationFrame(viewerLoop);
}else{
 show('home');updateSettings();refresh();
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.mode)));
 $('exit').onclick=endEarly;$('back').onclick=endEarly;$('replay').onclick=()=>start(finished?.mode||'solo');$('saveCard').onclick=saveCard;
 $('spectate').onclick=()=>window.open('./?screen=spectator','_blank','noopener');$('staff').onclick=openStaff;
 $('sound').onclick=()=>{settings.sound=!settings.sound;updateSettings();beep('call')};
 $('toggleSound').onchange=e=>{settings.sound=e.target.checked;updateSettings();beep('call')};
 $('reduceMotion').onchange=e=>{settings.reduced=e.target.checked;updateSettings()};$('attract').onchange=e=>{settings.attract=e.target.checked;lastInteraction=performance.now();updateSettings()};
 $('resetScores').onclick=async()=>{if(confirm("Clear today's local scores?")){await clearToday();await refresh();broadcast(snapshot())}};
 $('exportScores').onclick=async()=>{const entries=await today();const rows=['date,mode,player,score,match_id,correct_calls,hits,attempts,dodges,relay_percent,ranked',...entries.map(e=>[e.day,e.mode,e.name,e.score,e.matchId||'',e.calls??'',e.hits??'',e.attempts??'',e.dodges??'',e.charge??'',e.ranked!==false].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-'+dayKey()+'.csv')};
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);window.addEventListener('blur',()=>{release(0,true);release(1,true)});
 document.addEventListener('pointerdown',()=>{lastInteraction=performance.now()},{passive:true});
 $('left').onclick=()=>move(0,-1);$('right').onclick=()=>move(0,1);
 $('action').addEventListener('pointerdown',e=>{e.preventDefault();$('action').setPointerCapture(e.pointerId);fire(0)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('action').addEventListener(k,()=>release(0)));
 const arenaPoint=e=>{const r=$('arena').getBoundingClientRect();return{x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}};
 $('arena').addEventListener('pointerdown',e=>{if(!playing)return;if(match.demo){start('solo');return;}if(match.phase!=='play'||match.mode==='duel')return;e.preventDefault();const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}if(match.mode==='solo'||match.mode==='bot'){match.players[0].lane=laneFromX(p.x);fire(0,p);$('arena').setPointerCapture(e.pointerId)}});
 $('arena').addEventListener('pointermove',e=>{if(playing&&match.phase==='play'&&match.mode!=='duel'){const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}match.players[0].aim=p;if(e.buttons||e.pointerType==='mouse')match.players[0].lane=laneFromX(p.x)}});
 $('arena').addEventListener('pointerup',()=>release(0));['pointercancel','lostpointercapture'].forEach(k=>$('arena').addEventListener(k,()=>release(0,true)));
 requestAnimationFrame(loop);
}
if(import.meta.env.PROD&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
