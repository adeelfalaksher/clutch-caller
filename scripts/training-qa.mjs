import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {bestCall} from '../src/core.mjs';
const out='qa-media';await mkdir(out,{recursive:true});
const port=4181,server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',String(port),'--directory','dist'],{stdio:'ignore'});
const url='http://localhost:'+port;
for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
const browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
try{
 const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.locator('#learn').click();
 await page.waitForFunction(()=>document.querySelector('#clock').textContent==='READY');
 await page.waitForTimeout(5500);
 assert.equal(await page.locator('#roundTitle').innerText(),'ROUND 01');
 assert.equal(await page.locator('#clock').innerText(),'READY');
 for(let r=0;r<3;r++){
  await page.waitForFunction(round=>document.querySelector('#roundTitle').textContent==='ROUND 0'+(round+1)&&document.body.dataset.phase==='call',r);
  const rate=Number(await page.locator('#historical').getAttribute('data-rate'));
  await page.locator('#choices button').nth(bestCall(rate)).click();
  assert.match(await page.locator('#trainingFeedback').innerText(),/expected arcade points.*2×/);
  await page.screenshot({path:out+'/training-call-'+r+'.png'});
  await page.locator('#trainingStart').click();
  await page.waitForFunction(()=>document.body.dataset.phase==='play');
  assert.match(await page.locator('#instruction').innerText(),/Hit the bright drone|RELEASE when the target opens|charge the relay/);
  await page.screenshot({path:out+'/training-execute-'+r+'.png'});
  if(r===0){
    await page.waitForFunction(()=>document.querySelector('#arena').dataset.active==='true');
    const a=page.locator('#arena'),rect=await a.boundingBox();
    const p=await a.evaluate(e=>[Number(e.dataset.targetX),Number(e.dataset.targetY)]);
    await page.mouse.click(rect.x+p[0]*rect.width,rect.y+p[1]*rect.height);
  }else if(r===1){
    await page.keyboard.down('Space');await page.waitForFunction(()=>document.querySelector('#arena').dataset.peek==='true');await page.keyboard.up('Space');
  }else{
    await page.keyboard.down('Space');await page.waitForTimeout(1100);await page.keyboard.up('Space');
  }
 }
 await page.locator('#result').waitFor({timeout:18000});assert.match(await page.locator('#replayStatus').innerText(),/VERIFIED.*UNRANKED/);
 assert.match(await page.locator('#leaderboard').innerText(),/No runs yet/);
 assert.equal(await page.locator('#replayLabel').innerText(),'PLAY RANKED');
 await page.screenshot({path:out+'/training-result.png'});
 await page.locator('#replay').click();assert.equal(await page.locator('#phaseLabel').innerText(),'DECIDE');assert.equal(await page.locator('#trainingStart').isVisible(),false);
 assert.deepEqual(errors,[]);console.log('PASS guided practice, three drill transitions, replay integrity, unranked result, ranked entry');
 await context.close();
}finally{await browser.close();server.kill();}
