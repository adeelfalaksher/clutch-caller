import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const out=process.env.CLUTCH_MEDIA_DIR||'qa-media';await mkdir(out,{recursive:true});
const port=4181,server=spawn(process.platform==='win32'?'python':'python3',['-m','http.server',String(port)],{stdio:'ignore'});
const url='http://localhost:'+port;
for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200))}
const browser=await chromium.launch({headless:true,...(process.env.CLUTCH_CHROME==='1'?{channel:'chrome'}:{})});
try{
 for(const [width,height,file] of [[630,500,'Itch_Cover_630x500.jpg'],[1500,1000,'Clutch_Caller_V4_Thumbnail_3x2.jpg']]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  await page.goto(url+'/src/arena-art.js');
  await page.setContent('<!doctype html><html><head><style>@font-face{font-family:Barlow;src:url("/fonts/barlow-condensed-700.woff2")}@font-face{font-family:Mono;src:url("/fonts/jetbrains-mono.woff2")}*{box-sizing:border-box}body{margin:0;background:#090C10;color:#F4F7FA;overflow:hidden;font-family:Barlow,Arial,sans-serif}main{width:100vw;height:100vh;position:relative;border:1px solid #232E3C}.eyebrow{position:absolute;left:5.7%;top:6%;font:500 2.1vw Mono,monospace;color:#00AEEF;letter-spacing:.035em}h1{position:absolute;left:5.7%;top:10%;margin:0;font:700 15vw/.84 Barlow,Arial,sans-serif;letter-spacing:-.01em}h1 i{font-style:normal;color:#00AEEF}canvas{position:absolute;left:3%;top:43%;width:94%;height:48%;display:block}footer{position:absolute;left:5.7%;right:5.7%;bottom:3%;display:flex;align-items:center;justify-content:space-between;border-top:1px solid #232E3C;padding-top:10px;font:500 2vw Mono,monospace;color:#B5BEC9}footer b{color:#F4F7FA;font-weight:700}@media(min-width:900px){.eyebrow{font-size:1.2vw;top:8%}h1{font-size:12vw;top:20%}canvas{left:43%;top:8%;width:54%;height:79%}footer{font-size:1.15vw;bottom:5%;padding-top:17px}}</style></head><body><main><span class="eyebrow">C9 / TACTICAL ARCADE</span><h1>CLUTCH<br>CALLER<i>.</i></h1><canvas id="cover"></canvas><footer><span>3 ROUNDS / SOLO OR DUEL</span><b>00:45.00</b></footer></main></body></html>');
  await page.evaluate(async()=>{await document.fonts.ready;const canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width);canvas.height=Math.round(r.height);const {drawBriefing}=await import('/src/arena-art.js');drawBriefing(canvas,canvas.getContext('2d'),r.width,r.height,1,{},0,true)});
  await page.screenshot({path:out+'/'+file,type:'jpeg',quality:95});await page.close();console.log('Created',file,width,height)
 }
}finally{await browser.close();server.kill()}
