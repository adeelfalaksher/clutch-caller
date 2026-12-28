import {dayKey,MODES,rankEntries} from './core.mjs';
import {drawArena} from './arena.js';
import {dailySeed,normalizeEvent,createMatch,advanceTo,dispatch,resultSummary,buildReplay,verifyReplay,gamepadState,padEdges,STEP_MS} from './booth-engine.mjs';
import {renderTelemetry,reportMetrics} from './telemetry.mjs';
import {saveScores,leaders,today,clearToday,prefs,setPrefs,broadcast,subscribe,beginSession,finishSession,sessionSummary} from './store.js';
const $=id=>document.getElementById(id);
const isViewer=new URLSearchParams(location.search).get('screen')==='spectator';
let settings=prefs(),playing=false,match=null,lastInteraction=performance.now(),lastSent=0,lastFrame=0,board=[],latest=null,finished=null,audioCtx;
let viewerState=null,finishing=false,finishedReplay=null,padPrevious=[],lastSound='',padLabel='';
const activeEvent=()=>dailySeed(settings.eventName);
const fmt=n=>Number(n).toFixed(0).toString().padStart(2,'0');
const seconds=n=>(Math.max(0,n)/1000).toFixed(2).padStart(5,'0');
function show(panel){for(const id of ['home','game','result'])$(id).hidden=id!==panel;$('leaderSection').hidden=panel==='game';window.scrollTo({top:0,behavior:'instant'});}
function beep(kind='hit'){
 if(!settings.sound)return;
 try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();
 const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type=kind==='miss'?'triangle':'sine';o.frequency.setValueAtTime(kind==='miss'?150:kind==='call'?480:800,t);o.frequency.exponentialRampToValueAtTime(kind==='miss'?80:kind==='call'?660:1180,t+.10);g.gain.setValueAtTime(settings.loud ? .14 : .055,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.15)}catch{}
}
function start(mode,demo=false){
 if(finishing)return;finished=null;finishedReplay=null;
 const event=activeEvent(),locked=!!settings.lockSeed&&!demo,seed=locked?event.seed:Math.floor(Math.random()*0x100000000);
 const name=($('callSign')?.value||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,10)||'GUEST';
 const names=mode==='duel'?[name+' 1','GUEST 2']:mode==='bot'?[name,'BOT']:[demo?'AUTO PILOT':name];
 match=createMatch({mode,demo,seed,seedKey:locked?event.key:null,names});match.start=performance.now();match.wall=Date.now();match.sessionId=demo?null:beginSession(event.name,mode);match.uiRound=-1;match.uiPhase='idle';
 playing=true;lastSound='';show('game');$('demoBadge').hidden=!demo;
 $('modeLabel').textContent=(demo?'AUTOPILOT / ATTRACT':mode==='duel'?'LOCAL DUEL':mode==='bot'?'BOT CHALLENGE':locked?'RANKED SOLO':'PRACTICE SOLO')+' / '+(locked?event.name:'FREE PLAY');
 $('arena').focus({preventScroll:true});tick(match.start);
}
function endEarly(){if(playing&&match?.sessionId)finishSession(match.sessionId,'exited');playing=false;match=null;finished=null;finishedReplay=null;lastInteraction=performance.now();show('home');sendIdle();}
function sync(now=performance.now()){
 if(!playing||!match)return false;advanceTo(match,now-match.start);if(match.phase==='end'){finish();return false;}
 if(match.uiRound!==match.round){displayRound(match.round);match.uiRound=match.round;match.uiPhase='call';}
 if(match.uiPhase!==match.phase&&match.phase==='play'){playPhase();match.uiPhase='play';}return true;
}
function sendInput(e){if(!sync())return false;const changed=dispatch(match,e);if(changed&&e.type==='call'){beep('call');updateChoices();}return changed;}
function chosen(i,choice){sendInput({p:i,type:'call',value:choice});}
function move(i,delta){if(!sync()||!match.players[i])return;dispatch(match,{p:i,type:'lane',value:Math.max(0,Math.min(2,match.players[i].lane+delta))});}
function fire(i,point){sendInput(point?{p:i,type:'fire',point}:{p:i,type:'fire'});}
function release(i,cancel=false){if(playing)sendInput({p:i,type:'release',cancel});}
function aim(i,point,move=true){sendInput({p:i,type:'aim',point,move});}
function updateChoices(){
 if(!match)return;const p=match.players[0], s=match.scenarios[match.round];
 if(!s)return;
 $('scenarioTitle').textContent=s.title;$('scenarioContext').textContent=s.context;const h=s.historical;$('historical').dataset.rate=String(h.rate);$('historical').textContent='GRID · '+h.wins+'/'+h.rounds+' observed round wins ('+h.rate.toFixed(1)+'%) · '+s.pressure+'. Choose highest arcade value (win/loss points).';
 const box=$('choices');box.replaceChildren();
 s.choices.forEach((v,i)=>{const btn=document.createElement('button');btn.type='button';const key=document.createElement('b');key.textContent=String(i+1);btn.append(key,document.createTextNode(v));if(p.choice===i)btn.classList.add('selected');btn.disabled=p.choice!==null;btn.addEventListener('click',()=>chosen(0,i));box.append(btn)});
 $('callHint').textContent=match.mode==='duel'?'P1 selects with A / S / D · P2 selects with ← / ↓ / →. Both choices lock after selection.':p.choice===null?'Press 1, 2 or 3, or tap a call. Highest model value doubles execution points.':'Call locked. Get ready to execute.';
 if(match.mode==='duel'&&match.players[1].choice!==null)$('callHint').textContent+=' · P2 locked';
}
function displayRound(round){ $('arenaHud').textContent='';
 $('roundTitle').textContent='ROUND '+fmt(round+1);$('challenge').textContent=MODES[round];$('callPanel').hidden=false;
 [...$('rounds').children].forEach((s,i)=>{s.className=i===round?'active':i<round?'done':''});
 updateChoices();$('instruction').textContent='Choose the best tactical call before the five-second decision window closes.';
}
function playPhase(){
 $('callPanel').hidden=true;
 const s=match.scenarios[match.round];
 const duel=match.mode==='duel';
 $('instruction').textContent=[
 'Flick-click each of five drones. Dodge orange shockwaves with lane movement. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'Mouse/tap the drone, A/D or arrows to dodge. Keyboard: select drone lane, Space.'),
 'Line up the emerging sentinel. Hold fire, then release during the 0.40s green peek. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'Move to its lane; hold and release Space or drag on the arena.'),
 'Hold the relay in the middle. Move away from each orange projectile blast, then return. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'A/D or arrows; hold Space or drag on the arena.')
 ][match.round];
 $('arenaHud').textContent=s.why;beep('call');
}
function snapshot(){
 if(!match)return {phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()};
 return {phase:match.phase,round:match.round,remaining:match.remaining,slot:match.slot,target:match.target,progress:match.progress,signal:match.signal,scenario:match.scenarios[match.round],feedback:match.tick*STEP_MS<match.feedbackUntil?match.feedback:'',mode:match.mode,seedKey:match.seedKey,event:match.seedKey?match.seedKey.split(':')[1]:'PRACTICE',demo:match.demo,players:match.players.map(p=>({name:p.name,score:p.score,lane:p.lane,mult:p.mult,correct:p.correct,charge:p.charge,hitSlot:p.hitSlot,attempts:p.attempts,hits:p.hits,held:p.held,combo:p.combo,maxCombo:p.maxCombo,dodges:p.dodges,damage:p.damage,hitAt:p.hitAt<0?0:match.wall+p.hitAt,missAt:p.missAt<0?0:match.wall+p.missAt,aim:p.aim})),leaders:board,ts:Date.now()};
}
function sendIdle(){broadcast({phase:'idle',players:[],round:0,remaining:0,event:activeEvent().name,leaders:board,ts:Date.now()})}
function renderScores(container,players){container.replaceChildren();for(const p of players||[]){
 const wrap=document.createElement('div');wrap.className='score-panel';const row=document.createElement('div'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=p.name;score.textContent=Math.round(p.score).toLocaleString('en-US');row.append(name,score);const small=document.createElement('small');small.textContent=(p.mult===2?'2× TACTICAL BONUS':'1× BASE')+' · '+(p.correct||0)+'/3 calls · '+(p.combo||0)+'× combo · '+(p.dodges||0)+' dodges';wrap.append(row,small);container.append(wrap)
 }}
function renderLeaders(container,rows){container.replaceChildren();if(!rows?.length){const el=document.createElement('div');el.className='empty';el.textContent='No runs yet. Set the first score.';container.append(el);return}
 rows.forEach((p,i)=>{const div=document.createElement('div');div.className='leader-row';const rank=document.createElement('span');rank.className='rank';rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.textContent=p.name;const val=document.createElement('strong');val.textContent=Number(p.score).toLocaleString('en-US');div.append(rank,name,val);container.append(div)})
}
async function refresh(){board=await leaders(activeEvent().key);renderLeaders($('leaderboard'),board);if(!playing)sendIdle();}
function tick(now){
 if(!sync(now))return;
 const p=match,s=p.signal,state=snapshot(),arena=$('arena');
 Object.assign(arena.dataset,{slot:String(s.slot),lane:String(s.lane),hazard:String(s.hazard),targetX:String(s.target.x),targetY:String(s.target.y),active:String(s.active),peek:String(s.open),phase:String(s.phase)});
 drawArena(arena,state,now,settings.reduced);
 if(p.phase==='play'){const lane=['LEFT','MID','RIGHT'][p.target];$('arenaHud').textContent=p.round===0?'DRONE '+(p.slot+1)+'/5 · '+lane:p.round===1?(s.open?'PARRY NOW':'AIM / CHARGE · '+lane):'HAZARD LANE: '+lane;}
 $('clock').textContent=seconds(p.remaining);$('phaseLabel').textContent=p.phase==='call'?'DECIDE':'EXECUTE';
 const sound=state.feedback+'|'+p.feedbackUntil;if(state.feedback&&lastSound!==sound){lastSound=sound;beep(state.feedback==='MISSED'?'miss':state.feedback.includes('TACTICAL')?'call':'hit');}
 if(now-lastSent>110){renderScores($('scorePanels'),state.players);broadcast(state);lastSent=now;}
}
async function finish(){
 if(finishing||!playing||!match)return;playing=false;finishing=true;const m=match;
 if(m.demo){finishing=false;endEarly();lastInteraction=performance.now()-15000;return;}
 m.phase='end';m.remaining=0;if(m.sessionId)finishSession(m.sessionId,'completed');finished=m;finishedReplay=null;
 $('replayStatus').textContent='Reconstructing input replay…';$('saveReplay').disabled=true;
 let verification={ok:false,reason:'Replay unavailable'};
 try{finishedReplay=await buildReplay(m);verification=await verifyReplay(finishedReplay);}catch(e){verification={ok:false,reason:e.message};}
 const date=m.seedKey?m.seedKey.split(':')[0]:dayKey(),at=Date.now(),ranked=verification.ok&&verification.rankEligible;
 const entries=m.players.filter(p=>!p.bot).map((p,i)=>({id:crypto.randomUUID?.()||at+'-'+i+'-'+Math.random(),day:date,at:at+i,name:p.name,score:p.score,demo:false,mode:m.mode,seedKey:m.seedKey,ranked,verified:verification.ok,replayDigest:finishedReplay?.digest||'',replay:ranked&&i===0?finishedReplay:undefined,matchId:String(at),calls:p.correct,hits:p.hits,attempts:p.attempts,dodges:p.dodges,charge:Math.round(p.charge)}));
 await saveScores(entries);board=await leaders(activeEvent().key);renderLeaders($('leaderboard'),board);broadcast(snapshot());
 const sorted=[...m.players].sort((a,b)=>b.score-a.score);
 $('resultNote').textContent=m.players.length>1?(sorted[0].score===sorted[1].score?'Draw. Both players tied.':sorted[0].name+' wins the arena.'):'Your 45-second session is complete.';
 $('replayStatus').textContent=verification.ok?(ranked?'VERIFIED · DAILY RANKED':m.interrupted?'VERIFIED · INTERRUPTED / UNRANKED':'VERIFIED · UNRANKED MODE'):'UNVERIFIED · '+verification.reason;
 $('saveReplay').disabled=!finishedReplay;
 $('resultStats').replaceChildren();
 for(const p of m.players){const box=document.createElement('div');box.className='report-player';const name=document.createElement('h3');name.textContent=p.name;const big=document.createElement('div');big.className='report-big';big.textContent=p.score.toLocaleString('en-US')+' PTS';const metrics=document.createElement('div');metrics.className='metric-grid';
  for(const [l,v]of reportMetrics(p)){const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=l;b.textContent=v;d.append(a,b);metrics.append(d);}
  const note=document.createElement('p');note.textContent=p.hits+' precision actions · '+p.damage+' shockwave hits · Arcade metrics, not professional benchmarks.';box.append(name,big,metrics,note);$('resultStats').append(box);}
 renderTelemetry($('telemetryContent'),resultSummary(m));show('result');lastInteraction=performance.now();finishing=false;
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function saveCard(){
 if(!finished)return;const c=document.createElement('canvas');c.width=1200;c.height=800;const x=c.getContext('2d');
 x.fillStyle='#0A0D12';x.fillRect(0,0,1200,800);x.strokeStyle='#45d7ff';x.lineWidth=4;x.strokeRect(35,35,1130,730);x.fillStyle='#50dcff';x.font='bold 42px system-ui';x.fillText('CLUTCH CALLER',75,120);x.fillStyle='#e8f7ff';x.font='bold 31px system-ui';x.fillText('45-SECOND ARENA REPORT',75,176);
 finished.players.forEach((p,i)=>{const y=230+i*240,metrics=reportMetrics(p),line=items=>items.map(([label,value])=>label+' '+value).join('  |  ');x.fillStyle=i?'#ffc47a':'#63defe';x.font='bold 25px system-ui';x.fillText(p.name,75,y,1050);x.font='bold 64px system-ui';x.fillText(p.score.toLocaleString('en-US')+' PTS',75,y+65,1050);x.fillStyle='#f0f7fa';x.font='20px system-ui';x.fillText(line(metrics.slice(0,3)),75,y+104,1050);x.fillText(line(metrics.slice(3,6)),75,y+136,1050);x.fillText(line(metrics.slice(6)),75,y+168,1050)});
 x.font='18px system-ui';x.fillStyle='#aac5d7';x.fillText('Original arcade • Local score • '+dayKey(),75,725);c.toBlob(b=>{if(b)download(b,'clutch-caller-score.png')},'image/png');
}
async function openStaff(){if(!$('settings').open)$('settings').showModal();lastInteraction=performance.now();$('eventName').value=normalizeEvent(settings.eventName);$('lockSeed').checked=settings.lockSeed;$('applyEvent').disabled=playing||finishing;$('eventName').disabled=playing||finishing;$('lockSeed').disabled=playing||finishing;$('sessionStats').textContent='Loading today’s local runs…';const entries=await today();const total=new Set(entries.map(e=>e.matchId||e.id)).size;const analytics=sessionSummary(activeEvent().name);$('sessionStats').textContent='Today: '+total+' completed sessions · '+entries.length+' player runs';$('eventStats').textContent=activeEvent().name+': '+analytics.started+' starts · '+analytics.completed+' completed · '+analytics.exited+' exits · '+analytics.unfinished+' unfinished';}
function updateSettings(){
 $('sound').textContent=settings.sound?'Sound on':'Sound off';$('toggleSound').checked=settings.sound;$('reduceMotion').checked=settings.reduced;$('attract').checked=settings.attract;$('loudMode').checked=!!settings.loud;$('eventBadge').textContent=activeEvent().name+' / '+(settings.lockSeed?'RANKED':'PRACTICE');$('eventDescription').textContent=settings.lockSeed?'Same scenarios and timings for everyone today. Solo runs rank only after replay verification.':'Random scenarios · practice runs do not enter the ranked board.';$('leaderTitle').textContent=activeEvent().name+' · TOP 10';setPrefs(settings);
}
function interact(){lastInteraction=performance.now();if(playing&&match?.demo){start('solo');return true}return false}
function keydown(e){
 if(e.shiftKey&&e.key==='F12'){e.preventDefault();openStaff();return}
 if($('settings').open||$('telemetryDrawer').open)return;const k=e.key.toLowerCase();if(e.repeat)return;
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
 const s=viewerState||{phase:'idle',players:[]};$('viewerEvent').textContent=s.event||'WAITING FOR EVENT';
 drawArena($('crowd'),s,now,settings.reduced);
 $('viewerStatus').textContent=s.phase==='idle'?'WAITING FOR KIOSK':s.demo?'ATTRACT MODE':s.phase==='end'?'MATCH COMPLETE':'ROUND '+fmt(s.round+1)+' · '+s.phase.toUpperCase();
 const hype=s.players?.length?Math.min(100,Math.round(Math.max(...s.players.map(p=>p.combo*14+p.charge*.5+(p.mult===2?15:0))))):0;$('hypeValue').textContent=hype+'%';$('hypeFill').style.width=hype+'%';$('viewerClock').textContent=seconds(s.remaining||0);$('viewerOverlay').textContent=s.phase==='idle'?'Open a player tab on this origin.':s.phase==='end'?'NEXT CHALLENGER UP':(MODES[s.round]||'Arena')+' · '+(s.mode||'').toUpperCase();
 requestAnimationFrame(viewerLoop);
}
function pollPads(){
 let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean).slice(0,2);}catch{}
 const label=pads.length?pads.length+' controller'+(pads.length>1?'s':'')+' connected':'Keyboard / mouse / touch';if(label!==padLabel){$('controllerStatus').textContent=label;padLabel=label;}
 for(let i=0;i<2;i++){const current=gamepadState(pads[i]),edge=padEdges(padPrevious[i],current);padPrevious[i]=current;
  if($('settings').open||$('telemetryDrawer').open)continue;
  if(!playing){if(i===0&&edge.start&&!$('home').hidden)start('solo');continue;}
  if(match.demo){if(edge.start||edge.fireDown)interact();continue;}
  if(i>=match.players.length||match.players[i].bot)continue;
  if(match.phase==='call'){if(edge.call!==null)chosen(i,edge.call);else if(edge.direction)chosen(i,edge.direction<0?0:2);}
  else if(match.phase==='play'){if(edge.direction)move(i,edge.direction);if(edge.fireDown)fire(i);if(edge.fireUp)release(i);}
 }
}
function loop(now){pollPads();if(playing)tick(now);else if(!$('home').hidden){drawArena($('preview'),{},now,settings.reduced);if(settings.attract&&!$('settings').open&&now-lastInteraction>15000)start('solo',true);}else if(!$('result').hidden&&settings.attract&&!$('settings').open&&!$('telemetryDrawer').open&&now-lastInteraction>30000){start('solo',true);}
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
 $('telemetryOpen').onclick=()=>{if(finished){$('telemetryDrawer').showModal();lastInteraction=performance.now();}};
 $('saveReplay').onclick=()=>{if(finishedReplay)download(new Blob([JSON.stringify(finishedReplay,null,2)],{type:'application/json'}),'clutch-caller-replay.json');};
 $('applyEvent').onclick=async()=>{if(playing||finishing)return;const name=normalizeEvent($('eventName').value),locked=$('lockSeed').checked;settings.eventName=name;settings.lockSeed=locked;updateSettings();$('eventName').value=name;await refresh();$('verifyStatus').textContent='Event settings saved.';const stats=sessionSummary(activeEvent().name);$('eventStats').textContent=activeEvent().name+': '+stats.started+' starts · '+stats.completed+' completed · '+stats.exited+' exits · '+stats.unfinished+' unfinished';};
 $('loudMode').onchange=e=>{settings.loud=e.target.checked;updateSettings();};
 $('verifyReplay').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;$('verifyStatus').textContent='Checking replay…';try{if(file.size>2000000)throw Error('Replay exceeds 2 MB');const report=await verifyReplay(JSON.parse(await file.text()));$('verifyStatus').textContent=report.ok?'VALID · '+report.results.map(p=>p.name+': '+p.score+' pts').join(' / ')+' · '+(report.rankEligible?'rank-eligible inputs':'unranked'):'INVALID · '+report.reason;}catch(err){$('verifyStatus').textContent='INVALID · '+err.message;}e.target.value='';};
 $('exportAnalytics').onclick=()=>{const event=activeEvent(),data=sessionSummary(event.name),rows=['date,event,hour,started,completed,exited,unfinished',...data.hours.map(x=>[event.day,event.name,x.hour,x.started,x.completed,x.exited,x.unfinished].join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-booth-analytics-'+event.day+'.csv');};
 $('exportWinner').onclick=async()=>{const rows=rankEntries(await today(),dayKey(),activeEvent().key);const envelope=rows[0]?.replay;if(!envelope){$('verifyStatus').textContent='No stored ranked replay for this event.';return;}download(new Blob([JSON.stringify(envelope,null,2)],{type:'application/json'}),'clutch-caller-winner-replay.json');};
 $('sound').onclick=()=>{settings.sound=!settings.sound;updateSettings();beep('call')};
 $('toggleSound').onchange=e=>{settings.sound=e.target.checked;updateSettings();beep('call')};
 $('reduceMotion').onchange=e=>{settings.reduced=e.target.checked;updateSettings()};$('attract').onchange=e=>{settings.attract=e.target.checked;lastInteraction=performance.now();updateSettings()};
 $('resetScores').onclick=async()=>{if(confirm("Clear today's local scores?")){await clearToday();await refresh();broadcast(snapshot())}};
 $('exportScores').onclick=async()=>{const entries=await today();const rows=['date,mode,player,score,match_id,correct_calls,hits,attempts,dodges,relay_percent,ranked,event_seed,verified,replay_sha256',...entries.map(e=>[e.day,e.mode,e.name,e.score,e.matchId||'',e.calls??'',e.hits??'',e.attempts??'',e.dodges??'',e.charge??'',e.ranked!==false,e.seedKey??'',e.verified===true,e.replayDigest??''].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-'+dayKey()+'.csv')};
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);window.addEventListener('blur',()=>{release(0,true);release(1,true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&match&&!match.demo){match.interrupted=true;release(0,true);release(1,true);}});
 document.addEventListener('pointerdown',()=>{lastInteraction=performance.now()},{passive:true});
 $('left').onclick=()=>move(0,-1);$('right').onclick=()=>move(0,1);
 $('action').addEventListener('pointerdown',e=>{e.preventDefault();$('action').setPointerCapture(e.pointerId);fire(0)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('action').addEventListener(k,()=>release(0,k!=='pointerup')));
 const arenaPoint=e=>{const r=$('arena').getBoundingClientRect();return{x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}};
 $('arena').addEventListener('pointerdown',e=>{if(!playing)return;if(match.demo){start('solo');return;}if(match.phase!=='play'||match.mode==='duel')return;e.preventDefault();const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}if(match.mode==='solo'||match.mode==='bot'){fire(0,p);$('arena').setPointerCapture(e.pointerId)}});
 $('arena').addEventListener('pointermove',e=>{if(playing&&match.phase==='play'&&match.mode!=='duel'){const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}aim(0,p,!!e.buttons||e.pointerType==='mouse')}});
 $('arena').addEventListener('pointerup',()=>release(0));['pointercancel','lostpointercapture'].forEach(k=>$('arena').addEventListener(k,()=>release(0,true)));
 requestAnimationFrame(loop);
}
if(import.meta.env.PROD&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
