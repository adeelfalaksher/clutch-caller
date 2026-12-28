import {phaseAt,multiplier,points,dayKey,randomAt,laneAt,makeScenarios,reactionMedian,MODES,precisionHit,advanceCharge} from './core.mjs?v=4';
import {drawArena} from './arena.js?v=4';
import {saveScores,leaders,today,clearToday,prefs,setPrefs,broadcast,subscribe} from './store.js?v=4';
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
function freshPlayer(name,bot=false){return{name,bot,lane:1,score:0,choice:null,correct:0,mult:1,attempts:0,hits:0,reactions:[],hitSlot:-1,attemptSlot:-1,charge:0,held:false,lastBotAt:0,awarded:0}}
function start(mode,demo=false){
 finished=null;const seed=Math.floor(Math.random()*0x7fffffff);
 const players=mode==='duel'?[freshPlayer('PLAYER 1'),freshPlayer('PLAYER 2')]:mode==='bot'?[freshPlayer('YOU'),freshPlayer('BOT',true)]:[freshPlayer(demo?'AUTO PILOT':'YOU',demo)];
 match={mode,demo,seed,scenarios:makeScenarios(seed),players,start:performance.now(),round:-1,phase:'idle',remaining:5000,slot:0,target:1,progress:0,last:0,roundBase:0};
 playing=true;lastFrame=performance.now();show('game');$('demoBadge').hidden=!demo;$('modeLabel').textContent=demo?'AUTOPILOT / ATTRACT':mode==='duel'?'LOCAL DUEL':mode==='bot'?'BOT CHALLENGE':'SOLO ARCADE';
 $('arena').focus({preventScroll:true});tick(lastFrame);
}
function endEarly(){playing=false;match=null;finished=null;lastInteraction=performance.now();show('home');sendIdle()}
function chosen(i,choice){
 if(!playing||match.phase!=='call'||!match.players[i]||match.players[i].choice!==null||choice<0||choice>2)return;
 match.players[i].choice=choice;beep('call');updateChoices();
}
function move(i,delta){const p=match?.players[i];if(!playing||!p||match.phase!=='play')return;p.lane=Math.max(0,Math.min(2,p.lane+delta))}
function fire(i){
 if(!playing||match.phase!=='play')return;const p=match.players[i];if(!p)return;
 if(match.round===2){p.held=true;return;}
 if(p.attemptSlot===match.slot)return;p.attemptSlot=match.slot;p.attempts++;
 const good=precisionHit(match.round,p.lane,match.target,match.progress);
 if(good){p.hits++;p.hitSlot=match.slot;p.score+=points(match.round===0?100:140,p.mult);p.reactions.push(Math.round(match.progress*(match.round===0?1250:1600)));beep()}else beep('miss');
 }
function release(i){if(match?.players[i])match.players[i].held=false}
function updateChoices(){
 if(!match)return;const p=match.players[0], s=match.scenarios[match.round];
 if(!s)return;
 $('scenarioTitle').textContent=s.title;$('scenarioContext').textContent=s.context;const h=s.historical;$('historical').textContent='GRID CONTEXT · '+s.pressure+' · '+h.wins+'/'+h.games+' observed wins ('+h.rate.toFixed(1)+'%). Game-level cohort, not call odds.';
 const box=$('choices');box.replaceChildren();
 s.choices.forEach((v,i)=>{const btn=document.createElement('button');btn.type='button';const key=document.createElement('b');key.textContent=String(i+1);btn.append(key,document.createTextNode(v));if(p.choice===i)btn.classList.add('selected');btn.disabled=p.choice!==null;btn.addEventListener('click',()=>chosen(0,i));box.append(btn)});
 $('callHint').textContent=match.mode==='duel'?'P1 selects with A / S / D · P2 selects with ← / ↓ / →. Both choices lock after selection.':p.choice===null?'Press 1, 2 or 3, or tap a call. Best call doubles execution points.':'Call locked. Get ready to execute.';
 if(match.mode==='duel'&&match.players[1].choice!==null)$('callHint').textContent+=' · P2 locked';
}
function setRound(round){
 match.round=round;match.phase='call';match.slot=0;match.target=1;match.progress=0;$('arenaHud').textContent='';
 for(const p of match.players){p.choice=null;p.mult=1;p.lane=1;p.hitSlot=-1;p.attemptSlot=-1;p.held=false;p.charge=0;p.awarded=0;p.lastBotAt=0}
 $('roundTitle').textContent='ROUND '+fmt(round+1);$('challenge').textContent=MODES[round];$('callPanel').hidden=false;
 [...$('rounds').children].forEach((s,i)=>{s.className=i===round?'active':i<round?'done':''});
 updateChoices();$('instruction').textContent='Choose the best tactical call before the five-second decision window closes.';
}
function playPhase(){
 match.phase='play';$('callPanel').hidden=true;
 const s=match.scenarios[match.round];
 for(const p of match.players){p.mult=multiplier(p.choice,s.best);if(p.mult===2)p.correct++;p.held=false;}
 const duel=match.mode==='duel';
 $('instruction').textContent=[
 'Move to the lit drone lane and activate once per signal. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'A/D or ←/→, then Space. Tap a lane to intercept.'),
 'Activate precisely inside the green window. One attempt per pulse. '+(duel?'P1: Space. P2: Enter.':'Space or tap Activate.'),
 'Hold activate in the middle lane to charge the relay. Move away when the orange hazard sweeps the center. '+(duel?'P1: A/D + Space. P2: ←/→ + Enter.':'A/D or arrows; hold Space or Activate.')
 ][match.round];
 $('arenaHud').textContent=s.why;beep('call');
}
function snapshot(){
 if(!match)return {phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()};
 return {phase:match.phase,round:match.round,remaining:match.remaining,slot:match.slot,target:match.target,progress:match.progress,mode:match.mode,demo:match.demo,players:match.players.map(p=>({name:p.name,score:p.score,lane:p.lane,mult:p.mult,correct:p.correct,charge:p.charge,hitSlot:p.hitSlot,attempts:p.attempts,hits:p.hits})),leaders:board,ts:Date.now()};
}
function sendIdle(){broadcast({phase:'idle',players:[],round:0,remaining:0,leaders:board,ts:Date.now()})}
function renderScores(container,players){container.replaceChildren();for(const p of players||[]){
 const wrap=document.createElement('div');wrap.className='score-panel';const row=document.createElement('div'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=p.name;score.textContent=Math.round(p.score).toLocaleString('en-US');row.append(name,score);const small=document.createElement('small');small.textContent=(p.mult===2?'2× TACTICAL BONUS':'1× BASE')+' · '+(p.correct||0)+'/3 calls';wrap.append(row,small);container.append(wrap)
 }}
function renderLeaders(container,rows){container.replaceChildren();if(!rows?.length){const el=document.createElement('div');el.className='empty';el.textContent='No runs yet. Set the first score.';container.append(el);return}
 rows.forEach((p,i)=>{const div=document.createElement('div');div.className='leader-row';const rank=document.createElement('span');rank.className='rank';rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.textContent=p.name;const val=document.createElement('strong');val.textContent=Number(p.score).toLocaleString('en-US');div.append(rank,name,val);container.append(div)})
}
async function refresh(){board=await leaders();renderLeaders($('leaderboard'),board);if(!playing)sendIdle();}
function botAct(p,i,local){
 if(match.phase==='call'){if(local>1800&&p.choice===null)chosen(i,randomAt(match.seed,i+match.round*13)>.18?match.scenarios[match.round].best:(match.scenarios[match.round].best+1)%3);return;}
 if(match.round===0){p.lane=match.target;if(match.progress>.25&&p.attemptSlot!==match.slot)fire(i)}
 if(match.round===1&&match.progress>.74&&match.progress<.87&&p.attemptSlot!==match.slot)fire(i);
 if(match.round===2){p.lane=match.target===1?0:1;p.held=match.target!==1;}
}
function tick(now){
 if(!playing||!match)return;
 const dt=Math.min(100,Math.max(0,now-lastFrame));lastFrame=now;const elapsed=now-match.start;const p=phaseAt(elapsed);
 if(p.phase==='end'){finish();return}
 if(match.round!==p.round)setRound(p.round);
 if(match.phase!==p.phase&&p.phase==='play')playPhase();
 match.remaining=p.remaining;
 const local=elapsed%15000,play=Math.max(0,local-5000);
 const period=match.round===0?1250:match.round===1?1600:1300;
 match.slot=Math.floor(play/period);match.progress=(play%period)/period;match.target=laneAt(match.seed+match.round*871,match.slot);
 for(let i=0;i<match.players.length;i++){
  const q=match.players[i];if(q.bot)botAct(q,i,local);
  if(match.phase==='play'&&match.round===2&&q.held&&q.lane===1&&match.target!==1){
   const prev=q.charge;q.charge=advanceCharge(q.charge,dt,q.held,q.lane,match.target);
   const earn=Math.floor(q.charge/10)-Math.floor(prev/10);if(earn>0){q.score+=points(85*earn,q.mult);q.awarded+=earn;beep()}
  }
 }
 const state=snapshot();drawArena($('arena'),state,now,settings.reduced);if(p.phase==='play'){const lane=['LEFT','MID','RIGHT'][match.target];const hint=match.round===0?'DRONE SIGNAL: '+lane:match.round===1?(match.progress>=.66&&match.progress<=.90?'PARRY NOW':'WAIT FOR GREEN'):'HAZARD LANE: '+lane; $('arenaHud').textContent=hint;}
 $('clock').textContent=seconds(p.remaining);$('phaseLabel').textContent=p.phase==='call'?'DECIDE':'EXECUTE';
 if(now-lastSent>110){renderScores($('scorePanels'),state.players);broadcast(state);lastSent=now;}
}
async function finish(){
 playing=false;const m=match;if(!m)return;
 if(m.demo){endEarly();lastInteraction=performance.now()-15000;return;}
 m.phase='end';m.remaining=0;finished=m;
 const date=dayKey(),at=Date.now();const entries=m.players.filter(p=>!p.bot).map((p,i)=>({id:crypto.randomUUID?.()||at+'-'+i+'-'+Math.random(),day:date,at:at+i,name:m.mode==='duel'?'DUEL P'+(i+1):'SOLO RUN',score:p.score,demo:false,mode:m.mode}));
 await saveScores(entries);board=await leaders();renderLeaders($('leaderboard'),board);broadcast(snapshot());
 const sorted=[...m.players].sort((a,b)=>b.score-a.score);
 $('resultNote').textContent=m.players.length>1?(sorted[0].score===sorted[1].score?'Draw. Both players tied.':sorted[0].name+' wins the arena.'):'Your 45-second session is complete.';
 $('resultStats').replaceChildren();
 for(const p of m.players){
  const box=document.createElement('div');box.className='report-player';const name=document.createElement('h3');name.textContent=p.name;const big=document.createElement('div');big.className='report-big';big.textContent=p.score.toLocaleString('en-US')+' PTS';const metrics=document.createElement('div');metrics.className='metric-grid';
  const reaction=reactionMedian(p.reactions);const stats=[['TACTICAL IQ',Math.round(p.correct/3*100)+'%'],['PRECISION',p.attempts?Math.round(p.hits/p.attempts*100)+'%':'N/A'],['MEDIAN RESPONSE',reaction===null?'N/A':reaction+' ms']];
  for(const [l,v]of stats){const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=l;b.textContent=v;d.append(a,b);metrics.append(d)}
  const note=document.createElement('p');note.textContent='Relay completion: '+Math.round(p.charge)+'% · '+p.hits+' successful precision actions · Personal arcade metrics, not professional benchmarks.';
  box.append(name,big,metrics,note);$('resultStats').append(box);
 }
 show('result');lastInteraction=performance.now();
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function saveCard(){
 if(!finished)return;const c=document.createElement('canvas');c.width=1200;c.height=800;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,1200,800);g.addColorStop(0,'#071a2e');g.addColorStop(1,'#143f55');x.fillStyle=g;x.fillRect(0,0,1200,800);x.strokeStyle='#45d7ff';x.lineWidth=4;x.strokeRect(35,35,1130,730);x.fillStyle='#50dcff';x.font='bold 42px system-ui';x.fillText('CLUTCH CALLER',75,120);x.fillStyle='#e8f7ff';x.font='bold 31px system-ui';x.fillText('45-SECOND ARENA REPORT',75,176);
 finished.players.forEach((p,i)=>{let y=280+i*220;x.fillStyle=i?'#ffc47a':'#63defe';x.font='bold 25px system-ui';x.fillText(p.name,75,y);x.font='bold 76px system-ui';x.fillText(p.score.toLocaleString('en-US')+' PTS',75,y+85);x.fillStyle='#f0f7fa';x.font='24px system-ui';x.fillText('Calls '+p.correct+'/3  |  Precision '+(p.attempts?Math.round(p.hits/p.attempts*100)+'%':'N/A')+'  |  Relay '+Math.round(p.charge)+'%',75,y+130)});
 x.font='18px system-ui';x.fillStyle='#aac5d7';x.fillText('Original arcade • Local score • '+dayKey(),75,725);c.toBlob(b=>{if(b)download(b,'clutch-caller-score.png')},'image/png');
}
function updateSettings(){
 $('sound').textContent=settings.sound?'Sound on':'Sound off';$('toggleSound').checked=settings.sound;$('reduceMotion').checked=settings.reduced;$('attract').checked=settings.attract;setPrefs(settings);
}
function interact(){lastInteraction=performance.now();if(playing&&match?.demo){start('solo');return true}return false}
function keydown(e){
 if(e.shiftKey&&e.key==='F12'){e.preventDefault();$('settings').showModal();return}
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
 $('viewerClock').textContent=seconds(s.remaining||0);$('viewerOverlay').textContent=s.phase==='idle'?'Open a player tab on this origin.':s.phase==='end'?'NEXT CHALLENGER UP':(MODES[s.round]||'Arena')+' · '+(s.mode||'').toUpperCase();
 requestAnimationFrame(viewerLoop);
}
function loop(now){if(playing)tick(now);else if(!$('home').hidden){drawArena($('preview'),{},now,settings.reduced);if(settings.attract&&!$('settings').open&&now-lastInteraction>15000)start('solo',true);}else if(!$('result').hidden&&settings.attract&&!$('settings').open&&now-lastInteraction>15000){start('solo',true);}
 requestAnimationFrame(loop);
}
if(isViewer){
 $('player').hidden=true;$('viewer').hidden=false;$('staff').hidden=true;$('sound').hidden=true;$('spectate').textContent='Player ↗';$('spectate').onclick=()=>window.open('./','_blank','noopener');
 subscribe(s=>{if(!s||!Number.isFinite(s.ts))return;viewerState=s;renderScores($('viewerScores'),s.players);renderLeaders($('viewerLeaders'),s.leaders)});
 requestAnimationFrame(viewerLoop);
}else{
 show('home');updateSettings();refresh();
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.mode)));
 $('exit').onclick=endEarly;$('back').onclick=endEarly;$('replay').onclick=()=>start(finished?.mode||'solo');$('saveCard').onclick=saveCard;
 $('spectate').onclick=()=>window.open('./?screen=spectator','_blank','noopener');$('staff').onclick=()=>{$('settings').showModal();lastInteraction=performance.now()};
 $('sound').onclick=()=>{settings.sound=!settings.sound;updateSettings();beep('call')};
 $('toggleSound').onchange=e=>{settings.sound=e.target.checked;updateSettings();beep('call')};
 $('reduceMotion').onchange=e=>{settings.reduced=e.target.checked;updateSettings()};$('attract').onchange=e=>{settings.attract=e.target.checked;lastInteraction=performance.now();updateSettings()};
 $('resetScores').onclick=async()=>{if(confirm("Clear today's local scores?")){await clearToday();await refresh();broadcast(snapshot())}};
 $('exportScores').onclick=async()=>{const entries=await today();const rows=['date,mode,player,score',...entries.map(e=>[e.day,e.mode,e.name,e.score].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))];download(new Blob([rows.join('\n')],{type:'text/csv'}),'clutch-caller-'+dayKey()+'.csv')};
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);window.addEventListener('blur',()=>{release(0);release(1)});
 document.addEventListener('pointerdown',()=>{lastInteraction=performance.now()},{passive:true});
 $('left').onclick=()=>move(0,-1);$('right').onclick=()=>move(0,1);
 $('action').addEventListener('pointerdown',e=>{e.preventDefault();$('action').setPointerCapture(e.pointerId);fire(0)});['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('action').addEventListener(k,()=>release(0)));
 $('arena').addEventListener('pointerdown',e=>{if(!playing)return;if(match.demo){start('solo');return;}if(match.phase!=='play'||match.mode==='duel')return;const r=$('arena').getBoundingClientRect();const x=(e.clientX-r.left)/r.width;match.players[0].lane=x<.375?0:x>.625?2:1;fire(0);$('arena').setPointerCapture(e.pointerId)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('arena').addEventListener(k,()=>release(0)));
 requestAnimationFrame(loop);
}
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
