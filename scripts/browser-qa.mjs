import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import {bestCall} from '../src/core.mjs';
const out='qa-media';await mkdir(out,{recursive:true});
const port=process.env.CLUTCH_QA_PORT||'4173';
const server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',port,'--directory','dist'],{stdio:'ignore'});
const url='http://localhost:'+port;
for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
const browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
const light=process.env.CLUTCH_QA_LIGHT==='1';const viewport=light?{width:1280,height:720}:{width:1920,height:1080};const context=await browser.newContext({viewport,...(light?{}:{recordVideo:{dir:out,size:viewport}}),reducedMotion:'reduce'});
const player=await context.newPage(),spectator=await context.newPage();let errors=[];
for(const p of [player,spectator])p.on('pageerror',e=>errors.push(e.message));
let captions=[];async function shot(p,n,caption){await p.screenshot({path:out+'/'+n+'.png',fullPage:false});captions.push(n+': '+caption)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await player.goto(url);await player.locator('#staff').click();await player.locator('#attract').uncheck();await player.locator('#eventName').fill('QA-DAILY');await player.locator('#lockSeed').check();await player.locator('#applyEvent').click();await player.waitForFunction(()=>document.getElementById('eventBadge').textContent.includes('QA-DAILY'));
 await shot(player,'01-staff','Local staff panel: session counts, sound, reduced motion, attract and exports.');
 await player.getByRole('button',{name:'Close',exact:true}).click();await player.locator('#callSign').fill('TEST');await shot(player,'02-home','Original tactical arcade home screen with optional callsign.');
 await spectator.goto(url+'/?screen=spectator');await player.bringToFront();
 await player.locator('[data-mode=solo]').click();
 const frames=player.evaluate(()=>new Promise(resolve=>{let last=0,intervals=[];function frame(t){if(last)intervals.push(t-last);last=t;if(intervals.length<90)requestAnimationFrame(frame);else resolve({medianMs:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length/2)],samples:intervals.length});}requestAnimationFrame(frame)})).catch(e=>({error:e.message}));
 let previous='',lane=1,holding=false,lastSlot=-1,parrySlot=-1,ptrHits=0;
 const start=Date.now(),seen=new Set();
 const arena=player.locator('#arena');let rect=await arena.boundingBox();
 while(Date.now()-start<51000){
  if(await player.locator('#result').isVisible())break;
  const round=await player.locator('#roundTitle').innerText(),phase=await player.locator('#phaseLabel').innerText();
  if(phase==='DECIDE'&&previous!==round){
   previous=round;const h=await player.locator('#historical');const rate=Number(await h.getAttribute('data-rate'));assert.ok(rate>=0&&rate<=100);
   assert.match(await h.innerText(),/wins in \d+ comparable pro rounds/);
   await player.keyboard.press(String(bestCall(rate)+1));
   await shot(player,'03-call-'+round.slice(-2),'Historical sample and explicit tactical reward model: '+round+'.');lane=1;holding=false;lastSlot=-1;parrySlot=-1;
  }
  if(phase==='EXECUTE'){
   let s=await arena.evaluate(e=>({slot:Number(e.dataset.slot),lane:Number(e.dataset.lane),hazard:Number(e.dataset.hazard),x:Number(e.dataset.targetX),y:Number(e.dataset.targetY),active:e.dataset.active==='true',peek:e.dataset.peek==='true',phase:Number(e.dataset.phase)}));
   if(!seen.has(round)){rect=await arena.boundingBox();seen.add(round);await shot(player,'04-execute-'+round.slice(-2),'Original execution arena '+round+'.');await shot(spectator,'05-crowd-'+round.slice(-2),'Synchronized spectator feed '+round+'.');}
   async function move(target){while(lane<target){await player.keyboard.press('d');lane++}while(lane>target){await player.keyboard.press('a');lane--}}
   if(round.endsWith('01')){
    if(s.active&&s.phase>.14&&s.phase<.57&&lastSlot!==s.slot){await player.mouse.click(rect.x+s.x*rect.width,rect.y+s.y*rect.height);lane=s.x<.35?0:s.x>.65?2:1;lastSlot=s.slot;ptrHits++}
    if(s.phase>.60&&s.hazard===lane){await move((lane+1)%3)}
   }else if(round.endsWith('02')){
    if(holding&&s.slot!==parrySlot){await player.keyboard.up('Space');holding=false;}
    if(!holding&&s.phase>.24&&s.phase<.45&&lastSlot!==s.slot){await move(s.lane);await player.keyboard.down('Space');holding=true;parrySlot=s.slot;}
    if(holding&&s.peek&&s.phase>.64&&s.phase<.79){await player.keyboard.up('Space');holding=false;lastSlot=s.slot}
   }else if(round.endsWith('03')){
    const hazard=s.hazard===1&&s.phase>.66&&s.phase<.98;
    if(hazard){if(lane===1)await move(0)}
    else {if(lane!==1)await move(1)}
    if(!holding){await player.keyboard.down('Space');holding=true}
   }
  }
  await wait(48);
 }
 if(holding)await player.keyboard.up('Space');
 await player.locator('#result').waitFor({state:'visible',timeout:8000});assert.equal(seen.size,3);assert.ok(ptrHits>=3,'Actual spatial mouse clicks');
 const score=await player.locator('.report-big').first().innerText();assert.ok(Number(score.replace(/[^0-9]/g,''))>1000);
 assert.match(await player.locator('#resultStats').innerText(),/100%/);assert.match(await player.locator('#resultStats').innerText(),/ARCADE GRADE\s+[SABCD] · \d+\/100/);await shot(player,'06-results','Measured arcade play: calls, precision, response, combo, dodges and objective charge.');
 assert.match(await player.locator('#replayStatus').innerText(),/VERIFIED · DAILY RANKED/);const replayEvent=player.waitForEvent('download');await player.locator('#saveReplay').click();const replay=await replayEvent;await replay.saveAs(out+'/verified-replay.json');await player.locator('#telemetryOpen').click();assert.match(await player.locator('#telemetryContent').innerText(),/Observed round wins/);await shot(player,'06b-telemetry','Per-round observed share, authored decision value, path measurement and honest scope.');assert.match(await player.locator('#telemetryContent').innerText(),/CUMULATIVE EXPECTED ARCADE VALUE VS RESERVE/i);await player.locator('#telemetryDrawer').getByRole('button',{name:'Close'}).click();
 await spectator.waitForFunction(()=>document.querySelector('#viewerStatus').textContent==='MATCH COMPLETE',null,{timeout:5000});await shot(spectator,'07-crowd-result','Completed match and shared daily leaderboard.');
 const cardEvent=player.waitForEvent('download');await player.locator('#saveCard').click();const png=await cardEvent;await png.saveAs(out+'/score-card.png');const cardBytes=await (await import('node:fs/promises')).readFile(out+'/score-card.png');assert.equal(cardBytes.readUInt32BE(16),1200);assert.equal(cardBytes.readUInt32BE(20),630);
 await player.reload();await player.locator('#leaderboard .leader-row').first().waitFor();assert.ok(await player.locator('#leaderboard .leader-row').count()>0);await shot(player,'08-persistence','Leaderboard survives page reload.');
 await player.locator('[data-mode=duel]').click();await player.keyboard.press('a');await player.keyboard.press('ArrowDown');assert.match(await player.locator('#callHint').innerText(),/P2 locked/);await shot(player,'09-duel','Two-player split-keyboard decision controls.');await player.locator('#exit').click();
 await player.locator('#staff').click();await player.waitForFunction(()=>document.getElementById('sessionStats').textContent.includes('completed sessions'));assert.match(await player.locator('#sessionStats').innerText(),/completed sessions/);await player.locator('#verifyReplay').setInputFiles(out+'/verified-replay.json');await player.waitForFunction(()=>document.getElementById('verifyStatus').textContent.startsWith('VALID'));const win=player.waitForEvent('download');await player.locator('#exportWinner').click();await (await win).saveAs(out+'/winner-replay.json');await shot(player,'09b-replay','Staff verified a reconstructed score and exported the ranked winner proof.');assert.match(await player.locator('#eventStats').innerText(),/2 starts · 1 completed · 1 exits/);const analyticsEvent=player.waitForEvent('download');await player.locator('#exportAnalytics').click();await (await analyticsEvent).saveAs(out+'/booth-analytics.csv');const csvEvent=player.waitForEvent('download');await player.locator('#exportScores').click();const csv=await csvEvent;await csv.saveAs(out+'/daily-scores.csv');await player.getByRole('button',{name:'Close',exact:true}).click();
 const pad=await browser.newPage({viewport:{width:1280,height:720}});pad.on('pageerror',e=>errors.push(e.message));await pad.addInitScript(()=>{const state={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__qaPad=state;Object.defineProperty(navigator,'getGamepads',{value:()=>[state]});});await pad.goto(url);await pad.waitForFunction(()=>document.getElementById('controllerStatus').textContent.includes('controller connected'));await pad.evaluate(()=>{window.__qaPad.buttons[9]={pressed:true,value:1};});await pad.locator('#game').waitFor({state:'visible'});await pad.evaluate(()=>{window.__qaPad.buttons[9]={pressed:false,value:0};window.__qaPad.buttons[2]={pressed:true,value:1};});await pad.waitForFunction(()=>document.getElementById('callHint').textContent.includes('Call locked'));await pad.locator('#exit').click();await pad.close();
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(url);await shot(mobile,'10-mobile','Responsive 390px mobile layout.');assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await mobile.close();
 await player.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await player.reload({waitUntil:'domcontentloaded'});await player.locator('[data-mode=solo]').waitFor({timeout:7000});await shot(player,'11-offline','Cached home returned with the network disabled.');await context.setOffline(false);
 assert.deepEqual(errors,[]);
 const timing=await frames;assert.ok(!timing.error,'Frame timing sample failed: '+timing.error);
 await writeFile(out+'/CAPTIONS.txt',captions.join('\n'));await writeFile(out+'/VERIFICATION.txt','PASS: ranked replay, telemetry, seed lock, simulated controller, session CSV, spatial mouse targets, hold-release sightline, objective, 3 rounds, macro accuracy, round-level GRID, spectator, PNG, persistence, duel calls, CSV, mobile, offline reload, no page errors. Score: '+score+'; sampled browser rAF median '+timing.medianMs.toFixed(2)+'ms over '+timing.samples+' samples. This measures the test environment, not guaranteed device FPS.');
 console.log('PASS',score,captions.length,'screenshots',JSON.stringify(timing));
}catch(e){await shot(player,'failure','Failure screenshot');throw e}
finally{const a=player.video(),b=spectator.video();await context.close();if(a)await rename(await a.path(),out+'/player-gameplay.webm');if(b)await rename(await b.path(),out+'/spectator-gameplay.webm');await browser.close();server.kill();}
