import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const out='qa-media';await mkdir(out,{recursive:true});
const port=4182,server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',String(port),'--directory','dist'],{stdio:'ignore'});
const url='http://localhost:'+port;
for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
const browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
try{
 for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(url);await page.evaluate(()=>document.fonts.ready);
  if(!touch){await page.waitForTimeout(19000);assert.equal(await page.locator('#home').isVisible(),true,'Public home must not be interrupted by attract mode');}
  await page.locator('#quickShot').click();
  const canvas=page.locator('#warmupArena');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('#warmupFeedback').textContent.includes('Left lane'));
  await page.screenshot({path:out+'/first-shot-'+width+'.png'});
  if(touch){
   const r=await canvas.boundingBox();
   for(const [x,y] of [[.2,.31],[.5,.25],[.8,.40]])await page.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);
  }else{
   await page.keyboard.press('Space');assert.equal(await page.locator('#warmupCount').innerText(),'0 / 3 targets');
   assert.match(await page.locator('#warmupFeedback').innerText(),/Missed/);
   await page.keyboard.press('ArrowLeft');await page.keyboard.press('Space');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');
  }
  assert.equal(await page.locator('#warmupCount').innerText(),'3 / 3 targets');
  assert.match(await page.locator('#warmupFeedback').innerText(),/All 3 targets hit/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('clutch-caller-sessions-v2')||'[]').length),0,'Tutorial does not start a match or enter the leaderboard');
  await page.locator('#warmupContinue').click();
  assert.equal(await page.locator('#clock').innerText(),'READY');
  assert.equal(await page.locator('#warmup').isVisible(),false);
  if(!touch){await page.locator('#exit').click();await page.locator('#staff').click();await page.locator('#attract').check();await page.getByRole('button',{name:'Close',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#modeLabel').textContent.includes('AUTOPILOT'),null,{timeout:22000});assert.equal(await page.locator('#demoBadge').isVisible(),true);await page.locator('#exit').click();}
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS first shot',width,touch?'touch':'keyboard');
 }
}finally{await browser.close();server.kill()}
