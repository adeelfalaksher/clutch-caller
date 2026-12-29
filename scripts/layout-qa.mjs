import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const out='qa-media';await mkdir(out,{recursive:true});
const port=4180,server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',String(port),'--directory','dist'],{stdio:'ignore'});
const url='http://localhost:'+port;
for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200))}
const browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
const sizes=[[320,568],[390,844],[768,1024],[1280,720],[1440,900],[1728,1117],[1920,1080]],failures=[];
try{
 for(const [width,height] of sizes){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=680,reducedMotion:'reduce'});
  page.on('pageerror',e=>failures.push(e.message));
  await page.goto(url);await page.evaluate(()=>document.fonts.ready);
  await page.locator('#staff').focus();await page.keyboard.press('Enter');await page.locator('#settings').waitFor();await page.keyboard.press('Escape');assert.equal(await page.locator('#settings').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'staff','Dialog should restore keyboard focus');await page.locator('#staff').click();await page.locator('#attract').uncheck();await page.getByRole('button',{name:'Close',exact:true}).click();
  const overflow=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).slice(0,12).map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right]));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Home horizontal overflow '+width+': '+JSON.stringify(overflow));
  await page.screenshot({path:out+'/layout-home-'+width+'.png'});
  await page.locator('[data-mode=solo]').click();
  await page.locator('#choices button').first().waitFor();
  const info=await page.locator('#callPanel').evaluate(panel=>{const b=panel.getBoundingClientRect();return{panel:{top:b.top,bottom:b.bottom,height:b.height},scroll:panel.scrollHeight,client:panel.clientHeight,buttons:[...panel.querySelectorAll('button:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom}})}});
  assert.ok(info.buttons.every(b=>b.top>=info.panel.top-1&&b.bottom<=info.panel.bottom+1),'Briefing controls clipped at '+width+': '+JSON.stringify(info));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Match horizontal overflow '+width);
  if(width<=680)assert.ok(info.buttons.every(b=>b.top>=0&&b.bottom<=height), 'Timed choices below viewport '+width+': '+JSON.stringify(info));
  if(width<=680){await page.locator('#choices button').first().tap();assert.match(await page.locator('#callHint').innerText(),/Call locked/);}else await page.keyboard.press('1');await page.screenshot({path:out+'/layout-call-'+width+'.png'});
  if(width<=680){await page.waitForFunction(()=>document.body.dataset.phase==='play');const visible=await page.locator('#action').boundingBox();assert.ok(visible&&visible.y>=0&&visible.y+visible.height<=height,'Touch activate below viewport '+width+': '+JSON.stringify(visible));await page.locator('#action').tap();}
  await page.locator('#exit').click();
  await page.close();console.log('PASS viewport',width+'x'+height);
 }
 assert.deepEqual(failures,[]);
}finally{await browser.close();server.kill()}