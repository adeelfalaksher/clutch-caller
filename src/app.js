import {initialWarmup,warmupTarget,moveWarmup,shootWarmup} from './ui/Warmup.ts';
import {trainingElapsed,drillStartMs,trainingFeedback} from './ui/Training.ts';
import {SoundEngine} from './audio/SoundEngine.ts';
import {cleanCallsign,actionPlayer} from './input/InputManager.ts';
import {interpolationAlpha,visualPhase} from './engine/GameLoop.ts';
import {dayKey,MODES,rankEntries,CALLS} from './core.mjs';
import {drawArena} from './arena.js';
import {recoverSnapshot} from './sync/BoothBus.ts';
import {dailySeed,normalizeEvent,createMatch,advanceTo,dispatch,resultSummary,buildReplay,verifyReplay,gamepadState,padEdges,STEP_MS} from './booth-engine.mjs';
import {renderTelemetry,reportMetrics} from './telemetry.mjs';
import {saveScores,leaders,today,clearToday,prefs,setPrefs,broadcast,subscribe,beginSession,finishSession,sessionSummary} from './store.js';
const $=id=>document.getElementById(id);
const isViewer=new URLSearchParams(location.search).get('screen')==='spectator';
let settings=prefs(),playing=false,match=null,lastInteraction=performance.now(),lastSent=0,lastFrame=0,board=[],latest=null,finished=null;
const audio=new SoundEngine();let lastPulse='',lastWarning='',viewerReceived=0;
let viewerState=null,finishing=false,finishedReplay=null,padPrevious=[],lastSound='',padLabel='';
let warmupState=initialWarmup();
function renderWarmup(){
 const t=warmupTarget(warmupState),complete=!t;
 $('warmupCount').textContent=warmupState.hits+' / 3 targets';
 const lane=['Left','Center','Right'][warmupState.hits];
 $('warmupFeedback').textContent=complete?'All 3 targets hit. You are ready.':(warmupState.last==='hit'?'Nice shot. ':warmupState.last==='miss'?'Missed. ':'')+'Target '+(warmupState.hits+1)+' of 3: '+lane+' lane.';
 $('warmupArena').setAttribute('aria-label',complete?'Practice complete. Continue to a guided match.':'Practice, target '+(warmupState.hits+1)+' of 3, '+lane+' lane. Move with arrows and press Space to shoot.');
 $('warmupContinue').hidden=!complete;
 $('warmupLeft').disabled=complete;$('warmupFire').disabled=complete;$('warmupRight').disabled=complete;
 drawArena($('warmupArena'),{phase:'play',warmup:true,round:0,signal:{phase:0,slot:warmupState.hits,active:!complete,warning:false,hazard:4,target:t||{x:.5,y:.31}},players:[{name:'YOU',lane:warmupState.lane,choice:0,hitSlot:-1,combo:0,held:false}],shake:false},performance.now(),true);
}
function warmupMove(delta){warmupState=moveWarmup(warmupState,delta);renderWarmup()}
function warmupFire(point){const previous=warmupState.hits;warmupState=shootWarmup(warmupState,point);if(warmupState.hits>previous)beep('hit');renderWarmup();if(!warmupTarget(warmupState))$('warmupContinue').focus();}
function openWarmup(){warmupState=initialWarmup();$('warmup').showModal();requestAnimationFrame(()=>{renderWarmup();$('warmupArena').focus()});}
const activeEvent=()=>dailySeed(settings.eventName);
const fmt=n=>Number(n).toFixed(0).toString().padStart(2,'0');
const seconds=n=>(Math.max(0,n)/1000).toFixed(2).padStart(5,'0');
function show(panel){document.body.dataset.screen=panel;for(const id of ['home','game','result'])$(id).hidden=id!==panel;$('leaderSection').hidden=panel==='game';$('stageStrip').hidden=panel!=='home';window.scrollTo({top:0,behavior:'instant'});}
function beep(kind='hit'){audio.cue(kind);}
function start(mode,demo=false,training=false){
 if(finishing)return;finished=null;finishedReplay=null;
 const event=activeEvent(),locked=!!settings.lockSeed&&!demo&&!training,seed=locked?event.seed:Math.floor(Math.random()*0x100000000);
 const name=cleanCallsign($('callSign')?.value||'');$('callSign').value=name;
 const names=mode==='duel'?[name,'RIVAL']:mode==='bot'?[name,'JUNIE BOT']:[demo?'AUTO PILOT':name];
 match=createMatch({mode,demo,seed,seedKey:locked?event.key:null,names});match.training=training;match.start=performance.now();match.wall=Date.now();match.sessionId=demo?null:beginSession(event.name,mode);match.uiRound=-1;match.uiPhase='idle';
 playing=true;document.body.dataset.training=String(training);lastSound='';lastPulse='';lastWarning='';show('game');$('demoBadge').hidden=!demo;
 $('modeLabel').textContent=(training?'GUIDED PRACTICE':demo?'AUTOPILOT / ATTRACT':mode==='duel'?'LOCAL DUEL':mode==='bot'?'JUNIE BOT CHALLENGE':locked?'RANKED SOLO':'PRACTICE SOLO')+' / '+(locked?event.name:'FREE PLAY');
 $('arena').focus({preventScroll:true});tick(match.start);
}
function endEarly(){document.body.dataset.training='false';if(playing&&match?.sessionId)finishSession(match.sessionId,'exited');playing=false;match=null;finished=null;finishedReplay=null;lastInteraction=performance.now();show('home');sendIdle();}
function sync(now=performance.now()){
 if(!playing||!match)return false;
 const elapsed=match.training?trainingElapsed(now-match.start,match.tick*STEP_MS,match.round,match.phase):now-match.start;
 advanceTo(match,elapsed);if(match.training&&match.phase==='call')match.start=now-match.tick*STEP_MS;if(match.phase==='end'){finish();return false;}
 if(match.uiRound!==match.round){displayRound(match.round);match.uiRound=match.round;match.uiPhase='call';}
 if(match.uiPhase!==match.phase&&match.phase==='play'){playPhase();match.uiPhase='play';}return true;
}
function startDrill(){if(!playing||!match?.training||match.phase!=='call'||match.players[0].choice===null)return;const t=drillStartMs(match.round);match.start=performance.now()-t;advanceTo(match,t);tick(performance.now());}
function sendInput(e){if(!sync())return false;const changed=dispatch(match,e);if(changed&&e.type==='call'){beep('call');updateChoices();}return changed;}
function chosen(i,choice){sendInput({p:i,type:'call',value:choice});}
function move(i,delta){if(!sync()||!match.players[i])return;dispatch(match,{p:i,type:'lane',value:Math.max(0,Math.min(2,match.players[i].lane+delta))});}
function fire(i,point){sendInput(point?{p:i,type:'fire',point}:{p:i,type:'fire'});}
function release(i,cancel=false){if(playing)sendInput({p:i,type:'release',cancel});}
function aim(i,point,move=true){sendInput({p:i,type:'aim',point,move});}
function updateChoices(){
 if(!match)return;
 const p=match.players[0],s=match.scenarios[match.round];if(!s)return;
 $('scenarioTitle').textContent=s.historical.kind==='balance'?'Outnumbered retake':s.historical.allies+' vs '+s.historical.enemies+' · '+(s.historical.side==='defender'?'Retake':'Defend');$('scenarioContext').textContent=s.historical.side==='defender'?'Take back the relay. Pick a safe, balanced or risky call.':'Protect the relay. Pick a safe, balanced or risky call.';
 const h=s.historical,history=$('historical');history.dataset.rate=String(h.rate);
 const top=document.createElement('div');top.className='hist-top';
 const rate=document.createElement('strong');rate.textContent=h.rate.toFixed(1)+'%';
 const label=document.createElement('span');label.textContent=h.wins+' wins in '+h.rounds+' comparable pro rounds';
 top.append(rate,label);
 const track=document.createElement('div');track.className='hist-track';track.setAttribute('aria-hidden','true');
 const fill=document.createElement('span');fill.style.width=h.rate+'%';track.append(fill);
 const help=document.createElement('span');help.textContent=s.pressure+' · Historical win rate, not a prediction of your shot.';
 history.replaceChildren(top,track,help);
 const box=$('choices');box.replaceChildren();
 CALLS.forEach((call,i)=>{
  const btn=document.createElement('button');btn.type='button';
  const key=document.createElement('b');key.textContent=String(i+1);
  const name=document.createElement('span');name.className='choice-name';name.textContent=['Safe','Balanced','High risk'][i];
  const payoff=document.createElement('span');payoff.className='choice-payoff';payoff.textContent=call.win===call.loss?'+'+call.win+' guaranteed':'Win +'+call.win+' / lose '+call.loss;
  const trait=document.createElement('small');trait.textContent=['Protect yourself from the first blast','Larger target hit area','More action points, more damage'][i];
  btn.append(key,name,payoff,trait);btn.classList.toggle('selected',p.choice===i);btn.disabled=p.choice!==null;
  btn.setAttribute('aria-pressed',String(p.choice===i));btn.addEventListener('click',()=>chosen(0,i));box.append(btn);
 });
 $('callHint').textContent=match.mode==='duel'?'P1: A / S / D. P2: Left / Down / Right. Choices lock.':p.choice===null?'Choose 1, 2 or 3. Best risk/reward doubles action points.':'Call locked. Get ready to execute.';
 if(match.mode==='duel'&&match.players[1].choice!==null)$('callHint').textContent+=' / P2 locked';
 $('trainingStart').hidden=!match.training;$('trainingStart').disabled=p.choice===null;$('trainingFeedback').hidden=!match.training||p.choice===null;
 if(match.training){$('callHint').textContent=p.choice===null?'No timer. Pick a call to see why it scores well.':'Ready? Start the 10-second drill.';if(p.choice!==null)$('trainingFeedback').textContent=trainingFeedback(p.choice,s.best,s.values[p.choice],s.values[s.best]);}
}
function displayRound(round){document.body.dataset.phase='call';window.scrollTo({top:0,behavior:'instant'});$('arenaHud').textContent='';
 $('roundTitle').textContent='ROUND '+fmt(round+1);$('challenge').textContent=['Target strike','Precision timing','Relay defense'][round];$('callHeading').textContent=match.training?'LEARN THE CALL':'CHOOSE YOUR TACTIC';$('callPanel').hidden=false;
 [...$('rounds').children].forEach((s,i)=>{s.className=i===round?'active':i<round?'done':''});
 updateChoices();$('instruction').textContent=match.training?'Take your time. Choose a tactic and learn why it scores well.':'Use the historic win rate to choose the best risk/reward. Then play.';
}
function playPhase(){
 document.body.dataset.phase='play';$('callPanel').hidden=true;window.scrollTo({top:0,behavior:'instant'});
 const s=match.scenarios[match.round];
 const duel=match.mode==='duel';
 $('instruction').textContent=[
 'Hit the bright drone. Avoid the dashed red lanes. '+(duel?'P1: A/D + F or Space. P2: ←/→ + K or Enter.':'Mouse/tap the drone, A/D or arrows to dodge. Keyboard: select drone lane, Space.'),
 'Aim at the target lane. Hold fire and RELEASE when the target opens. '+(duel?'P1: A/D + F or Space. P2: ←/→ + K or Enter.':'Move to its lane; hold and release Space or drag on the arena.'),
 'Hold fire in the center to charge the relay. Dodge red lanes or release during a warning to shield. '+(duel?'P1: A/D + F or Space. P2: ←/→ + K or Enter.':'A/D or arrows; hold Space or drag on the arena.')
 ][match.round];
 $('arenaHud').textContent=s.why;$('action').textContent=['STRIKE','HOLD / RELEASE','HOLD RELAY'][match.round];beep('call');
}
function snapshot(){
 if(!match)return {phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()};
 return {phase:match.phase,round:match.round,remaining:match.remaining,slot:match.slot,target:match.target,progress:match.progress,signal:match.signal,scenario:match.scenarios[match.round],feedback:match.tick*STEP_MS<match.feedbackUntil?match.feedback:'',mode:match.mode,tick:match.tick,seedKey:match.seedKey,event:match.seedKey?match.seedKey.split(':')[1]:'PRACTICE',demo:match.demo,training:!!match.training,players:match.players.map(p=>({name:p.name,score:p.score,lane:p.lane,mult:p.mult,correct:p.correct,charge:p.charge,hitSlot:p.hitSlot,attempts:p.attempts,hits:p.hits,held:p.held,combo:p.combo,maxCombo:p.maxCombo,dodges:p.dodges,damage:p.damage,parries:p.parries,shieldSlot:p.shieldSlot,guard:p.guard,choice:p.choice,hitAt:p.hitAt<0?0:match.wall+p.hitAt,missAt:p.missAt<0?0:match.wall+p.missAt,aim:p.aim})),leaders:board,ts:Date.now()};
}
function sendIdle(){broadcast({phase:'idle',players:[],round:0,remaining:0,event:activeEvent().name,leaders:board,ts:Date.now()})}
const scoreViewKey=new WeakMap();
function renderScores(container,players){const key=(players||[]).map(p=>[p.name,p.score,p.mult,p.correct,p.combo,p.dodges].join('|')).join(';');if(scoreViewKey.get(container)===key)return;scoreViewKey.set(container,key);container.replaceChildren();for(const p of players||[]){
 const wrap=document.createElement('div');wrap.className='score-panel';const row=document.createElement('div'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=p.name;score.textContent=Math.round(p.score).toLocaleString('en-US');row.append(name,score);const small=document.createElement('small');small.textContent=(p.mult===2?'2× TACTICAL BONUS':'1× BASE')+' · '+(p.correct||0)+'/3 calls · '+(p.combo||0)+'× combo · '+(p.dodges||0)+' dodges';wrap.append(row,small);container.append(wrap)
 }}
function renderLeaders(container,rows){container.replaceChildren();if(!rows?.length){const el=document.createElement('div');el.className='empty';el.textContent='No runs yet. Set the first score.';container.append(el);return}
 rows.forEach((p,i)=>{const div=document.createElement('div');div.className='leader-row';const rank=document.createElement('span');rank.className='rank';rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.textContent=p.name;const val=document.createElement('strong');val.textContent=Number(p.score).toLocaleString('en-US');div.append(rank,name,val);container.append(div)})
}
async function refresh(){board=await leaders(activeEvent().key);renderLeaders($('leaderboard'),board);if(!playing)sendIdle();}
function tick(now){
 if(!sync(now))return;
 const p=match,s=p.signal,state=snapshot(),arena=$('arena');state.shake=settings.shake!==false;
 Object.assign(arena.dataset,{slot:String(s.slot),lane:String(s.lane),hazard:String(s.hazard),targetX:String(s.target.x),targetY:String(s.target.y),active:String(s.active),peek:String(s.open),phase:String(s.phase)});
 const alpha=interpolationAlpha(now-p.start,p.tick,STEP_MS);const period=p.round===2?1250:2000;const display={...state,signal:{...s,phase:visualPhase(s.phase,period,alpha*STEP_MS)}};drawArena(arena,display,now,settings.reduced);
 if(p.phase==='play'){const lane=['LEFT','MID','RIGHT'][p.target];$('arenaHud').textContent=p.round===0?'DRONE '+(p.slot+1)+'/5 · '+lane:p.round===1?(s.open?'RELEASE NOW':'AIM / CHARGE · '+lane):'HAZARD LANE: '+lane;}
 $('clock').textContent=p.training&&p.phase==='call'?'READY':seconds(p.remaining);$('clock').style.color=p.phase==='call'?'var(--signal-amber)':'var(--c9-white)';$('phaseLabel').textContent=p.phase==='call'?(p.training?'PRACTICE':'DECIDE'):'EXECUTE';
 if(p.phase==='call'&&!p.training){const id=p.round+':'+Math.ceil(p.remaining/1000);if(id!==lastPulse){lastPulse=id;beep('count')}}else if(s.warning&&lastWarning!==p.round+':'+s.slot){lastWarning=p.round+':'+s.slot;beep('warning');}
 const sound=state.feedback+'|'+p.feedbackUntil;if(state.feedback&&lastSound!==sound){lastSound=sound;beep(state.feedback==='MISSED'?'miss':state.feedback.includes('TACTICAL')?'call':state.feedback.includes('PARRY')||state.feedback.includes('DEFLECT')?'parry':state.feedback.includes('SECURED')?'crowd':'hit');}
 if(now-lastSent>50){renderScores($('scorePanels'),state.players);broadcast(state);lastSent=now;}
}
async function finish(){
 if(finishing||!playing||!match)return;playing=false;finishing=true;const m=match;
 if(m.demo){finishing=false;endEarly();lastInteraction=performance.now()-18000;return;}
 m.phase='end';m.remaining=0;if(m.sessionId)finishSession(m.sessionId,'completed');finished=m;finishedReplay=null;
 $('replayStatus').textContent='Reconstructing input replay…';$('saveReplay').disabled=true;
 let verification={ok:false,reason:'Replay unavailable'};
 try{finishedReplay=await buildReplay(m);verification=await verifyReplay(finishedReplay);}catch(e){verification={ok:false,reason:e.message};}
 const date=m.seedKey?m.seedKey.split(':')[0]:dayKey(),at=Date.now(),ranked=verification.ok&&verification.rankEligible;
 const entries=m.players.filter(p=>!p.bot).map((p,i)=>({id:crypto.randomUUID?.()||at+'-'+i+'-'+Math.random(),day:date,at:at+i,name:p.name,score:p.score,demo:false,mode:m.mode,seedKey:m.seedKey,ranked,verified:verification.ok,replayDigest:finishedReplay?.digest||'',replay:ranked&&i===0?finishedReplay:undefined,matchId:String(at),calls:p.correct,hits:p.hits,attempts:p.attempts,dodges:p.dodges,charge:Math.round(p.charge)}));
 await saveScores(entries);board=await leaders(activeEvent().key);renderLeaders($('leaderboard'),board);broadcast(snapshot());
 const sorted=[...m.players].sort((a,b)=>b.score-a.score);
 $('resultNote').textContent=m.training?'Practice complete. You are ready for the timed daily challenge.':m.players.length>1?(sorted[0].score===sorted[1].score?'Draw. Both players tied.':sorted[0].name+' wins the arena.'):'Your 45-second session is complete.';
 $('replayLabel').textContent=m.training?(settings.lockSeed?'PLAY RANKED':'PLAY SOLO'):'PLAY AGAIN';$('retryPractice').hidden=!m.training;
 $('replayStatus').textContent=verification.ok?(ranked?'VERIFIED · DAILY RANKED':m.interrupted?'VERIFIED · INTERRUPTED / UNRANKED':'VERIFIED · UNRANKED MODE'):'UNVERIFIED · '+verification.reason;
 $('saveReplay').disabled=!finishedReplay;
 $('resultStats').replaceChildren();
 for(const p of m.players){const box=document.createElement('div');box.className='report-player';const name=document.createElement('h3');name.textContent=p.name;const big=document.createElement('div');big.className='report-big';big.textContent=p.score.toLocaleString('en-US')+' PTS';const metrics=document.createElement('div');metrics.className='metric-grid';
  for(const [l,v]of reportMetrics(p)){const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=l;b.textContent=v;d.append(a,b);metrics.append(d);}
  const note=document.createElement('p');note.textContent=p.hits+' precision actions · '+p.damage+' shockwave hits · Arcade metrics, not professional benchmarks.';box.append(name,big,metrics,note);$('resultStats').append(box);}
 renderTelemetry($('telemetryContent'),resultSummary(m));show('result');lastInteraction=performance.now();finishing=false;
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function saveCard(){if(!finished)return;const m=finished;void document.fonts.ready.then(()=>{if(!m)return;const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d');x.fillStyle='#090C10';x.fillRect(0,0,1200,630);x.fillStyle='#00AEEF';x.fillRect(0,0,1200,8);x.font='700 58px "Barlow Condensed",Arial';x.fillStyle='#F4F7FA';x.fillText('CLUTCH CALLER / ARCADE COMBINE',40,77);x.font='500 17px "JetBrains Mono",monospace';x.fillStyle='#ABB7C5';x.fillText('45 SECONDS  /  03 ROUNDS  /  '+dayKey(),43,108);const num=m.players.length;const w=(1120-(num-1)*16)/num;for(let i=0;i<num;i++){const p=m.players[i],metrics=reportMetrics(p),left=40+i*(w+16),yy=135;x.fillStyle='#11161D';x.fillRect(left,yy,w,430);x.fillStyle=i?'#F59E0B':'#00AEEF';x.fillRect(left,yy,w,3);x.font='700 28px "Barlow Condensed",Arial';x.fillText(p.name,left+20,yy+36);x.font='700 48px "JetBrains Mono",monospace';x.fillText(p.score.toLocaleString('en-US')+' PTS',left+20,yy+87,w-40);const cols=2,col=(w-44)/cols;metrics.forEach(([label,value],j)=>{const px=left+20+(j%cols)*col,py=yy+119+Math.floor(j/cols)*56;x.fillStyle='#7D8B9E';x.font='500 12px "JetBrains Mono",monospace';x.fillText(label,px,py,col-8);x.fillStyle='#F4F7FA';x.font='700 20px "JetBrains Mono",monospace';x.fillText(value,px,py+24,col-12);});}x.font='500 13px "JetBrains Mono",monospace';x.fillStyle='#ABB7C5';x.fillText('ARCADE METRICS / LOCAL EVENT SCORE / NOT A PROFESSIONAL PLAYER RATING',40,605);c.toBlob(b=>{if(b)download(b,'clutch-caller-score.png')},'image/png');});}
async function openStaff(){if(!$('settings').open){$('settings').showModal();$('settings').scrollTop=0;}lastInteraction=performance.now();$('eventName').value=normalizeEvent(settings.eventName);$('lockSeed').checked=settings.lockSeed;$('applyEvent').disabled=playing||finishing;$('eventName').disabled=playing||finishing;$('lockSeed').disabled=playing||finishing;$('sessionStats').textContent='Loading today’s local runs…';const entries=await today();const total=new Set(entries.map(e=>e.matchId||e.id)).size;const analytics=sessionSummary(activeEvent().name);$('sessionStats').textContent='Today: '+total+' completed sessions · '+entries.length+' player runs';$('eventStats').textContent=activeEvent().name+': '+analytics.started+' starts · '+analytics.completed+' completed · '+analytics.exited+' exits · '+analytics.unfinished+' unfinished';}
function updateSettings(){
 audio.configure(!!settings.sound,!!settings.loud);$('sound').textContent=settings.sound?'Sound on':'Sound off';$('toggleSound').checked=settings.sound;$('reduceMotion').checked=settings.reduced;$('shake').checked=settings.shake!==false;$('attract').checked=settings.attract;$('loudMode').checked=!!settings.loud;$('eventBadge').textContent=activeEvent().name+' / '+(settings.lockSeed?'RANKED':'PRACTICE');$('eventDescription').textContent=settings.lockSeed?'Daily challenge: everyone faces the same scenarios.':'Practice settings: random scenarios, unranked.';$('leaderTitle').textContent=activeEvent().name+' · TOP 10';setPrefs(settings);
}
function interact(){lastInteraction=performance.now();if(playing&&match?.demo){start('solo');return true}return false}
function keydown(e){
 if(e.shiftKey&&(e.key==='F12'||e.code==='Backquote')){e.preventDefault();openStaff();return}
 if($('warmup').open){if(e.repeat)return;const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a'){e.preventDefault();warmupMove(-1)}else if(k==='arrowright'||k==='d'){e.preventDefault();warmupMove(1)}else if(k===' '&&e.target.id==='warmupArena'){e.preventDefault();warmupFire()}return;}
 if($('settings').open||$('telemetryDrawer').open)return;const k=e.key.toLowerCase();if(e.repeat)return;
 if(playing&&match?.demo){if([' ','enter','1','2','3'].includes(k)){e.preventDefault();interact()}return}
 if(!playing){lastInteraction=performance.now();if(k===' '&&!$('home').hidden&&(e.target===document.body||e.target.tagName==='CANVAS')){e.preventDefault();start('solo')}return}
 if([' ','enter','arrowleft','arrowright','arrowdown','arrowup','a','d','s','w','f','g','k','l','1','2','3'].includes(k))e.preventDefault();
 if(k==='escape'){endEarly();return}
 if(match.phase==='call'){
  if(match.training&&k==='enter'&&match.players[0].choice!==null){startDrill();return}
  if(['1','2','3'].includes(k))chosen(0,Number(k)-1);
  if(match.mode==='duel'){if(['a','s','d'].includes(k))chosen(0,['a','s','d'].indexOf(k));if(['arrowleft','arrowdown','arrowright'].includes(k))chosen(1,['arrowleft','arrowdown','arrowright'].indexOf(k))}
  return;
 }
 if(k==='a'||k==='arrowleft')move(match.mode==='duel'&&k==='arrowleft'?1:0,-1);
 if(k==='d'||k==='arrowright')move(match.mode==='duel'&&k==='arrowright'?1:0,1);
 if(k==='w'||k==='s'||k==='arrowup'||k==='arrowdown')sendInput({p:match.mode==='duel'&&k.startsWith('arrow')?1:0,type:'lane',value:1});
 const player=actionPlayer(k,match.mode==='duel');if(player!==null)fire(player);
}
function keyup(e){const player=actionPlayer(e.key.toLowerCase(),match?.mode==='duel');if(player!==null)release(player)}
function viewerLoop(now){
 if(viewerState){const next=recoverSnapshot(viewerState);if(next!==viewerState){viewerState=next;renderScores($('viewerScores'),next.players);renderLeaders($('viewerLeaders'),next.leaders);$('syncLatency').textContent='LOCAL';}}
 const s=viewerState||{phase:'idle',players:[]};$('viewerEvent').textContent=s.event||'WAITING FOR EVENT';
 const lag=s.phase==='play'?Math.min(110,Math.max(0,now-viewerReceived)):0;const display=s.signal?{...s,signal:{...s.signal,phase:visualPhase(s.signal.phase,s.round===2?1250:2000,lag)}}:s;drawArena($('crowd'),display,now,settings.reduced);
 $('viewerStatus').textContent=s.phase==='idle'?'WAITING FOR KIOSK':s.training&&s.phase==='call'?'GUIDED PRACTICE':s.demo?'ATTRACT MODE':s.phase==='end'?'MATCH COMPLETE':'ROUND '+fmt(s.round+1)+' · '+s.phase.toUpperCase();
 const hype=s.players?.length?Math.min(100,Math.round(Math.max(...s.players.map(p=>p.combo*14+p.charge*.5+(p.mult===2?15:0))))):0;$('hypeValue').textContent=hype+'%';$('hypeFill').style.width=hype+'%';const scores=s.players||[];const duel=scores.length===2,total=scores.reduce((n,p)=>n+p.score,0);const balance=duel?(total?Math.round(scores[0].score/total*100):50):hype;$('balanceLabel').textContent=duel?'SCORE SHARE':'ARCADE MOMENTUM';$('balanceValue').textContent=duel?balance+' / '+(100-balance):balance+'%';$('balanceTrack').classList.toggle('duel',duel);$('balanceFill').style.width=balance+'%';$('viewerClock').textContent=s.training&&s.phase==='call'?'READY':seconds(Math.max(0,(s.remaining||0)-(s.phase==='end'||s.phase==='idle'?0:Math.min(100,Math.max(0,now-viewerReceived)))));$('viewerOverlay').textContent=s.phase==='idle'?'Open a player tab on this origin.':s.phase==='end'?'NEXT CHALLENGER UP':(MODES[s.round]||'Arena')+' · '+(s.mode||'').toUpperCase();
 requestAnimationFrame(viewerLoop);
}
function pollPads(){
 let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean).slice(0,2);}catch{}
 const label=pads.length?pads.length+' controller'+(pads.length>1?'s':'')+' connected':'Keyboard / mouse / touch';if(label!==padLabel){$('controllerStatus').textContent=label;padLabel=label;}
 for(let i=0;i<2;i++){const current=gamepadState(pads[i]),edge=padEdges(padPrevious[i],current);padPrevious[i]=current;
  if($('warmup').open){if(i===0){if(edge.direction)warmupMove(edge.direction);if(edge.fireDown)warmupFire();}continue;}if($('settings').open||$('telemetryDrawer').open)continue;
  if(!playing){if(i===0&&edge.start&&!$('home').hidden)start('solo');continue;}
  if(match.demo){if(edge.start||edge.fireDown)interact();continue;}
  if(i>=match.players.length||match.players[i].bot)continue;
  if(match.phase==='call'){if(match.training&&match.players[0].choice!==null&&(edge.start||edge.fireDown)){startDrill();continue;}if(edge.call!==null)chosen(i,edge.call);else if(edge.direction)chosen(i,edge.direction<0?0:2);}
  else if(match.phase==='play'){if(edge.direction)move(i,edge.direction);if(edge.fireDown)fire(i);if(edge.fireUp)release(i);}
 }
}
let previewMatch=null,previewOrigin=0,previewRound=-1;
function drawPreview(now){
 if(!previewMatch||now-previewOrigin>=30000){previewMatch=createMatch({mode:'solo',demo:true,seed:0xc105c9,names:['STRIKER']});previewOrigin=now;previewRound=-1;}
 const age=(settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)?700:Math.max(0,now-previewOrigin),r=Math.min(2,Math.floor(age/10000));
 if(age===700&&previewMatch.tick>342){previewMatch=createMatch({mode:'solo',demo:true,seed:0xc105c9,names:['STRIKER']});previewRound=-1;}
 advanceTo(previewMatch,r*15000+5000+age%10000);
 if(previewRound!==r){$('previewRound').textContent=fmt(r+1)+' / 03';$('previewMode').textContent=['Target strike','Precision timing','Relay defense'][r];$('previewTip').textContent=['Hit the active drone','Release during the target opening','Charge the relay, dodge hazards'][r];previewRound=r;}
 drawArena($('preview'),{...previewMatch,shake:false,feedback:'',players:previewMatch.players.map(p=>({...p,hitAt:0,missAt:0}))},now,settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function loop(now){pollPads();if(playing)tick(now);else if(!$('home').hidden){if(!$('warmup').open)drawPreview(now);if(settings.attract&&!$('settings').open&&!$('warmup').open&&now-lastInteraction>18000)start('solo',true);}else if(!$('result').hidden&&settings.attract&&!$('settings').open&&!$('telemetryDrawer').open&&now-lastInteraction>30000){start('solo',true);}
 requestAnimationFrame(loop);
}
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{});};
if(isViewer){
 $('player').hidden=true;$('viewer').hidden=false;$('staff').hidden=true;$('sound').hidden=true;$('stageStrip').hidden=true;$('spectate').textContent='Player screen';$('footerStaff').hidden=true;$('spectate').onclick=()=>window.open('./','_blank','noopener');
 subscribe(s=>{if(!s||!Number.isFinite(s.ts))return;viewerState=s;viewerReceived=performance.now();$('eventBadge').textContent=(s.event||'WAITING')+' / SPECTATOR';const transit=performance.timeOrigin+viewerReceived-(s.sentAt||0);$('syncLatency').textContent=transit>=0&&transit<500?transit.toFixed(1)+' ms':'LOCAL';renderScores($('viewerScores'),s.players);renderLeaders($('viewerLeaders'),s.leaders)});
 requestAnimationFrame(viewerLoop);
}else{
 show('home');updateSettings();refresh();
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.mode)));
 $('quickShot').onclick=openWarmup;$('warmupClose').onclick=()=>$('warmup').close();
 $('warmup').addEventListener('close',()=>{lastInteraction=performance.now()});
 $('warmupArena').addEventListener('pointerdown',e=>{e.preventDefault();const r=$('warmupArena').getBoundingClientRect();warmupFire({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height})});
 $('warmupLeft').onclick=()=>warmupMove(-1);$('warmupRight').onclick=()=>warmupMove(1);$('warmupFire').onclick=()=>warmupFire();
 $('warmupContinue').onclick=()=>{$('warmup').close();start('solo',false,true)};
 new ResizeObserver(()=>{if($('warmup').open)renderWarmup()}).observe($('warmupArena'));
 $('learn').onclick=()=>start('solo',false,true);$('trainingStart').onclick=startDrill;$('retryPractice').onclick=()=>start('solo',false,true);
 $('exit').onclick=endEarly;$('back').onclick=endEarly;$('replay').onclick=()=>start(finished?.training?'solo':finished?.mode||'solo');$('saveCard').onclick=saveCard;
 $('spectate').onclick=()=>window.open('./?screen=spectator','_blank','noopener');$('staff').onclick=openStaff;$('footerStaff').onclick=openStaff;
 $('telemetryOpen').onclick=()=>{if(finished){$('telemetryDrawer').showModal();$('telemetryDrawer').scrollTop=0;lastInteraction=performance.now();}};
 $('saveReplay').onclick=()=>{if(finishedReplay)download(new Blob([JSON.stringify(finishedReplay,null,2)],{type:'application/json'}),'clutch-caller-replay.json');};
 $('applyEvent').onclick=async()=>{if(playing||finishing)return;const name=normalizeEvent($('eventName').value),locked=$('lockSeed').checked;settings.eventName=name;settings.lockSeed=locked;updateSettings();$('eventName').value=name;await refresh();$('verifyStatus').textContent='Event settings saved.';const stats=sessionSummary(activeEvent().name);$('eventStats').textContent=activeEvent().name+': '+stats.started+' starts · '+stats.completed+' completed · '+stats.exited+' exits · '+stats.unfinished+' unfinished';};
 $('loudMode').onchange=e=>{settings.loud=e.target.checked;updateSettings();};
 $('verifyReplay').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;$('verifyStatus').textContent='Checking replay…';try{if(file.size>2000000)throw Error('Replay exceeds 2 MB');const report=await verifyReplay(JSON.parse(await file.text()));$('verifyStatus').textContent=report.ok?'VALID · '+report.results.map(p=>p.name+': '+p.score+' pts').join(' / ')+' · '+(report.rankEligible?'rank-eligible inputs':'unranked'):'INVALID · '+report.reason;}catch(err){$('verifyStatus').textContent='INVALID · '+err.message;}e.target.value='';};
 $('exportAnalytics').onclick=()=>{const event=activeEvent(),data=sessionSummary(event.name),rows=['date,event,hour,started,completed,exited,unfinished',...data.hours.map(x=>[event.day,event.name,x.hour,x.started,x.completed,x.exited,x.unfinished].join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-booth-analytics-'+event.day+'.csv');};
 $('exportWinner').onclick=async()=>{const rows=rankEntries(await today(),dayKey(),activeEvent().key);const envelope=rows[0]?.replay;if(!envelope){$('verifyStatus').textContent='No stored ranked replay for this event.';return;}download(new Blob([JSON.stringify(envelope,null,2)],{type:'application/json'}),'clutch-caller-winner-replay.json');};
 $('sound').onclick=()=>{settings.sound=!settings.sound;updateSettings();beep('call')};
 $('toggleSound').onchange=e=>{settings.sound=e.target.checked;updateSettings();beep('call')};
 $('reduceMotion').onchange=e=>{settings.reduced=e.target.checked;updateSettings()};$('shake').onchange=e=>{settings.shake=e.target.checked;updateSettings()};$('attract').onchange=e=>{settings.attract=e.target.checked;settings.attractOptIn=true;lastInteraction=performance.now();updateSettings()};
 $('resetScores').onclick=async()=>{if(confirm('Clear today’s scores for '+activeEvent().name+'?')){await clearToday(activeEvent().key);await refresh();broadcast(snapshot())}};
 $('exportScores').onclick=async()=>{const entries=await today();const rows=['date,mode,player,score,match_id,correct_calls,hits,attempts,dodges,relay_percent,ranked,event_seed,verified,replay_sha256',...entries.map(e=>[e.day,e.mode,e.name,e.score,e.matchId||'',e.calls??'',e.hits??'',e.attempts??'',e.dodges??'',e.charge??'',e.ranked!==false,e.seedKey??'',e.verified===true,e.replayDigest??''].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-'+dayKey()+'.csv')};
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);window.addEventListener('blur',()=>{release(0,true);release(1,true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&match&&!match.demo){match.interrupted=true;release(0,true);release(1,true);}});
 document.addEventListener('pointerdown',()=>{lastInteraction=performance.now()},{passive:true});document.addEventListener('pointermove',()=>{if(!playing)lastInteraction=performance.now()},{passive:true});document.addEventListener('focusin',()=>{lastInteraction=performance.now()});
 $('left').onclick=()=>move(0,-1);$('right').onclick=()=>move(0,1);
 $('action').addEventListener('pointerdown',e=>{e.preventDefault();$('action').setPointerCapture(e.pointerId);fire(0)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('action').addEventListener(k,()=>release(0,k!=='pointerup')));
 const arenaPoint=e=>{const r=$('arena').getBoundingClientRect();return{x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}};
 $('arena').addEventListener('pointerdown',e=>{if(!playing)return;if(match.demo){start('solo');return;}if(match.phase!=='play'||match.mode==='duel')return;e.preventDefault();const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}if(match.mode==='solo'||match.mode==='bot'){fire(0,p);$('arena').setPointerCapture(e.pointerId)}});
 $('arena').addEventListener('pointermove',e=>{if(playing&&match.phase==='play'&&match.mode!=='duel'){const p=arenaPoint(e);if(match.mode==='bot'){if(p.x>.5)return;p.x*=2;}aim(0,p,!!e.buttons||e.pointerType==='mouse')}});
 $('arena').addEventListener('pointerup',()=>release(0));['pointercancel','lostpointercapture'].forEach(k=>$('arena').addEventListener(k,()=>release(0,true)));
 requestAnimationFrame(loop);
}
if(import.meta.env?.PROD&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
