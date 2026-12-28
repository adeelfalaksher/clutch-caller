import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { spawn } from 'node:child_process';
const out='qa-media';await mkdir(out,{recursive:true});
const server=spawn('python3',['-m','http.server','4173','--directory','dist'],{stdio:'ignore'});
const url='http://localhost:4173';
for(let i=0;i<40;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:out,size:{width:1280,height:720}},reducedMotion:'reduce'});
const player=await context.newPage(),spectator=await context.newPage();let errors=[];
for(const p of [player,spectator])p.on('pageerror',e=>errors.push(e.message));
let captions=[];async function shot(p,n,caption){await p.screenshot({path:out+'/'+n+'.png',fullPage:false});captions.push(n+': '+caption)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const answers={'Broken formation':1,'Last energy cell':0,'Signal advantage':2,'Shifting veil':1,'Open corridor':0,'False opening':2,'Final relay':1,'Unstable core':0,'Overtime link':2};
try{
 await player.goto(url);await player.locator('#staff').click();
 await player.locator('#attract').uncheck();
 await shot(player,'01-staff','Local staff panel: volume, reduced motion, attract mode, export and reset.');
 await player.getByRole('button',{name:'Close',exact:true}).click();await shot(player,'02-home','Game home screen; three playable modes.');
 await spectator.goto(url+'/?screen=spectator');
 await player.getByRole('button',{name:'PLAY SOLO'}).click();
 let previous='',lane=1,holding=false,lastFire=0;
 const start=Date.now(),seen=new Set();
 while(Date.now()-start<50000){
  if(await player.locator('#result').isVisible())break;
  const round=await player.locator('#roundTitle').innerText();
  const phase=await player.locator('#phaseLabel').innerText();
  if(phase==='DECIDE'&&previous!==round){
   previous=round;const title=await player.locator('#scenarioTitle').innerText();assert.ok(title in answers);
   assert.match(await player.locator('#historical').innerText(),/observed wins/);
   await shot(player,'03-call-'+round.slice(-2),'Tactical scenario '+round+' with historical game-level context.');
   await player.locator('#choices button').nth(answers[title]).click();lane=1;holding=false;
  }
  if(phase==='EXECUTE'){
   const h=await player.locator('#arenaHud').innerText();
   if(!seen.has(round)){seen.add(round);await shot(player,'04-execute-'+round.slice(-2),'Original execution arena '+round+'.');await shot(spectator,'05-crowd-'+round.slice(-2),'Synchronized spectator view '+round+'.');}
   if(round.endsWith('01')){
    const target=['LEFT','MID','RIGHT'].findIndex(x=>h.endsWith(x));if(target>=0){while(lane<target){await player.keyboard.press('d');lane++}while(lane>target){await player.keyboard.press('a');lane--}if(Date.now()-lastFire>240){await player.keyboard.press('Space');lastFire=Date.now()}}
   }else if(round.endsWith('02')&&h.includes('PARRY NOW')&&Date.now()-lastFire>450){await player.keyboard.press('Space');lastFire=Date.now();}
   else if(round.endsWith('03')){
    const hazard=h.endsWith('MID');
    if(hazard){if(holding){await player.keyboard.up('Space');holding=false}if(lane===1){await player.keyboard.press('a');lane=0}}
    else {if(lane!==1){await player.keyboard.press('d');lane=1}if(!holding){await player.keyboard.down('Space');holding=true}}
   }
  }
  await wait(85);
 }
 if(holding)await player.keyboard.up('Space');
 await player.locator('#result').waitFor({state:'visible',timeout:6000});
 assert.equal(seen.size,3);const score=await player.locator('.report-big').first().innerText();assert.ok(Number(score.replace(/[^0-9]/g,''))>0);
 assert.match(await player.locator('#resultStats').innerText(),/100%/);await shot(player,'06-results','Complete run and actual local performance metrics.');
 await spectator.getByText('MATCH COMPLETE',{exact:true}).waitFor({timeout:5000});await shot(spectator,'07-crowd-result','Completed match and shared daily leaderboard.');
 const pngDownload=player.waitForEvent('download');await player.locator('#saveCard').click();const png=await pngDownload;await png.saveAs(out+'/score-card.png');
 await player.reload();assert.ok(await player.locator('#leaderboard .leader-row').count()>0);await shot(player,'08-persistence','Leaderboard survives a page reload.');
 await player.locator('[data-mode=duel]').click();await player.keyboard.press('a');await player.keyboard.press('ArrowDown');assert.match(await player.locator('#callHint').innerText(),/P2 locked/);await shot(player,'09-duel','Two-player split-keyboard decision controls.');await player.locator('#exit').click();
 await player.locator('#staff').click();const csvDownload=player.waitForEvent('download');await player.locator('#exportScores').click();const csv=await csvDownload;await csv.saveAs(out+'/daily-scores.csv');await player.getByRole('button',{name:'Close',exact:true}).click();
 // Separate phone-size browser page, no gameplay required for layout check.
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(url);await shot(mobile,'10-mobile','Responsive phone layout.');assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await mobile.close();
 // Wait for service worker and check actual disconnected reload.
 await player.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await player.reload({waitUntil:'domcontentloaded'});await player.locator('[data-mode=solo]').waitFor({timeout:7000});await shot(player,'11-offline','Home returned with network disabled after cache installation.');await context.setOffline(false);
 assert.deepEqual(errors,[]);
 await writeFile(out+'/CAPTIONS.txt',captions.join('\n'));await writeFile(out+'/VERIFICATION.txt','PASS: browser solo scoring, 3 rounds, macro accuracy, GRID context, spectator, saved PNG, daily persistence, duel calls, CSV export, responsive mobile, offline reload, no page errors. Score: '+score);
 console.log('PASS',score,captions.length,'screenshots');
}catch(e){await shot(player,'failure','Failure screenshot');throw e}
finally{const a=player.video(),b=spectator.video();await context.close();if(a)await rename(await a.path(),out+'/player-gameplay.webm');if(b)await rename(await b.path(),out+'/spectator-gameplay.webm');await browser.close();server.kill();}
