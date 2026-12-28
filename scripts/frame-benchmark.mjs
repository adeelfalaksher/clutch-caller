import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
const port=4181;
const server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',String(port),'--directory','dist'],{stdio:'ignore'});
const url='http://localhost:'+port;let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 await page.goto(url);await page.locator('[data-mode=solo]').click();
 await page.waitForTimeout(5250);
 const r=await page.evaluate(()=>new Promise(resolve=>{let prev=0,intervals=[];function loop(t){if(prev)intervals.push(t-prev);prev=t;if(intervals.length<120)requestAnimationFrame(loop);else{const sorted=intervals.slice().sort((a,b)=>a-b);resolve({samples:sorted.length,medianMs:sorted[Math.floor(sorted.length/2)],p95Ms:sorted[Math.floor(sorted.length*.95)],meanMs:sorted.reduce((a,b)=>a+b,0)/sorted.length})}}requestAnimationFrame(loop)}));
 console.log(JSON.stringify({...r,approxMedianFPS:Math.round(1000/r.medianMs),configuration:'1280x720, single Chromium page, no recording, real gameplay'},null,2));
}finally{await browser?.close();server.kill()}
