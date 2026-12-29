import {drawBriefing} from './arena-art.js';
// Original procedural tactical broadcast graphics. No borrowed game assets.
const TAU=Math.PI*2, SKY='#00AEEF', GOLD='#F59E0B', MINT='#F4F7FA', WARN='#EF4444';
const backdropCache=new WeakMap();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const range=(a,b,t)=>a+(b-a)*t;
export function drawArena(canvas,state={},now=0,reduced=false){
 const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),dpr=Math.min(devicePixelRatio||1,2);
 const W=Math.round(w*dpr),H=Math.round(h*dpr);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 let c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);const time=reduced?0:now/1000,unit=Math.min(w,h);
 function line(x,y,X,Y,stroke='#2c6688',lw=1){c.strokeStyle=stroke;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function circle(x,y,rad,stroke,fill=null,lw=1){if(rad<=0)return;c.beginPath();c.arc(x,y,rad,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
 function poly(p,stroke,fill,lw=1){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
 function txt(s,x,y,color='#c5e3ef',size=12,align='left',weight='700'){c.fillStyle=color;c.font=weight+' '+size+'px "JetBrains Mono",Consolas,monospace';c.textAlign=align;c.fillText(s,x,y)}
 function glow(x,y,rad,color){circle(x,y,rad,color+'36',null,1)}
 function chevron(x,y,r,col){poly([[x,y-r],[x+r*.64,y+r*.29],[x+r*.40,y+r*.70],[x,y+r*.38],[x-r*.40,y+r*.70],[x-r*.64,y+r*.29]],col,'#172530',2);poly([[x,y-r*.62],[x+r*.25,y+r*.21],[x,y+r*.10],[x-r*.25,y+r*.21]],null,col);line(x-r*.95,y+r*.22,x-r*.95,y+r*.67,col,2);line(x+r*.95,y+r*.22,x+r*.95,y+r*.67,col,2)}
 const preview=!state.players?.length||state.phase==='idle'||state.phase==='call';
 if(preview){drawBriefing(canvas,c,w,h,dpr,state,time,reduced);return}
 const main=c,n0=state.players.length,backdropKey=W+':'+H+':'+n0+':'+state.round;
 let cached=backdropCache.get(canvas);
 if(!cached||cached.key!==backdropKey){
  const layer=document.createElement('canvas');layer.width=W;layer.height=H;c=layer.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  c.fillStyle='#101923';c.fillRect(0,0,w,h);
  for(let i=0;i<n0;i++){
   const left=i*w/n0,fw=w/n0,x=v=>left+fw*v,y=v=>h*v;
   const outline=[[x(.035),y(.09)],[x(.12),y(.045)],[x(.88),y(.045)],[x(.965),y(.09)],[x(.965),y(.90)],[x(.88),y(.955)],[x(.12),y(.955)],[x(.035),y(.90)]];
   poly(outline,'#617E92','#142533',1.3);
   // Each lane is a continuous floor channel with beveled sidewalls.
   for(let j=0;j<3;j++){
    const cx=x([.20,.50,.80][j]),half=fw*.132,side=fw*.105;
    const floor=[[cx-side,y(.13)],[cx+side,y(.13)],[cx+half,y(.20)],[cx+half,y(.80)],[cx+side,y(.87)],[cx-side,y(.87)],[cx-half,y(.80)],[cx-half,y(.20)]];
    poly(floor,'#405F74',j===1?'#203D50':'#172D3D',1.2);
    line(cx-side,y(.14),cx-side,y(.83),'#728B9D',.8);line(cx+side,y(.14),cx+side,y(.83),'#304E61',1.1);
    for(let k=0;k<6;k++){const yy=y(.22+k*.09);line(cx-half+3,yy,cx-half+10,yy,'#6B8DA3',1);line(cx+half-10,yy,cx+half-3,yy,'#6B8DA3',1)}
    const top=y(.15),bot=y(.84),edge=fw*.05;
    line(cx-edge,top,cx+edge,top,'#87A4B7',2);line(cx-edge,bot,cx+edge,bot,'#87A4B7',2);
   }
   for(const v of [.048,.952]){
    const xx=x(v);line(xx,y(.20),xx,y(.78),'#44667D',2);for(let j=0;j<7;j++)line(xx-3,y(.24+j*.08),xx+3,y(.24+j*.08),'#86A1B1',1);
   }
   for(const v of [.12,.88]){const xx=x(v),sgn=v<.5?1:-1;line(xx,y(.055),xx+sgn*fw*.035,y(.055),'#93A0AA',1);line(xx,y(.945),xx+sgn*fw*.035,y(.945),'#93A0AA',1)}
  }
  cached={key:backdropKey,layer};backdropCache.set(canvas,cached);c=main;
 }
 c.drawImage(cached.layer,0,0,w,h);
 if(!reduced&&state.shake!==false){const recent=Date.now()-Math.max(0,...state.players.map(p=>p.missAt||0));if(recent>=0&&recent<100)c.translate(Math.sin(recent*.35)*2*(1-recent/100),0);}
 const n=state.players.length,s0=state.signal||{phase:state.progress||0,slot:state.slot||0,lane:state.target||1,hazard:state.target||1,target:{x:.5,y:.25},open:false,active:true,warning:false};
 const hitAge=Date.now()-Math.max(0,...state.players.map(p=>p.hitAt||0)),s=!reduced&&hitAge>=0&&hitAge<25?{...s0,phase:Math.max(0,s0.phase-hitAge/(state.round===2?1250:2000))}:s0;
 if(n===2){line(w/2,h*.07,w/2,h*.93,'#a6d5ea67',2);txt('VS',w/2,h*.085,'#b1dfef',11,'center','900')}
 state.players.forEach((p,i)=>{
  const left=i*w/n,fw=w/n,col=i===0?SKY:GOLD,px=x=>left+fw*x,py=y=>h*y,laneX=q=>px([.20,.50,.80][q]??.50),cx=laneX(p.lane),cy=py(.76),rs=unit*(n===1?.042:.035);
  c.save();c.beginPath();c.rect(left+2,0,fw-4,h);c.clip();
  // Two side rails and transport pads.
  for(let lane=0;lane<3;lane++){
   const x=laneX(lane);line(x,py(.13),x,py(.85),'#5691aa35',1);
   poly([[x-rs*1.25,cy-rs*.75],[x+rs*1.25,cy-rs*.75],[x+rs*1.55,cy+rs*.45],[x+rs*.9,cy+rs*1.02],[x-rs*.9,cy+rs*1.02],[x-rs*1.55,cy+rs*.45]],p.lane===lane?col:'#31566d',p.lane===lane?col+'15':'#102b3a',p.lane===lane?2:1);
   txt(['L','M','R'][lane],x,py(.90),'#6d9db8',10,'center','850');
  }
  if(state.round!==1){
   const hx=laneX(s.hazard),bl=s.phase>=.73&&s.phase<=.94;
   if(s.warning||bl){
    const alpha=bl?'45':'0C';c.fillStyle=WARN+alpha;c.fillRect(hx-fw*.135,py(.11),fw*.27,h*.77);
    c.save();c.setLineDash([6,5]);c.strokeStyle=WARN;c.strokeRect(hx-fw*.135,py(.11),fw*.27,h*.77);c.restore();for(let y=py(.15);y<py(.8);y+=26)line(hx-fw*.133,y,hx-fw*.133+14,y+7,WARN+'91',1);
    if(bl){const yy=py(.13)+(s.phase-.73)/.21*h*.64;glow(hx,yy,rs*3,WARN);poly([[hx-fw*.13,yy],[hx,yy+rs],[hx+fw*.13,yy],[hx,yy-rs]],WARN,'#ff944d65',2);}
    txt(bl?'SHOCKWAVE':'INCOMING',hx,py(.68),WARN,11,'center','900');
   }
  }
  const tx=px(s.target.x),ty=py(s.target.y);
  if(canvas.id!=='crowd')txt(['ENTRY / TARGET ARRAY','SIGHTLINE / PEEK VECTOR','RELAY / DEFENSE GRID'][state.round]||'',px(.08),py(.11),'#A7BFCE',10);
  if(state.round===0){
   if(s.active&&p.hitSlot!==s.slot){
    const rad=Math.max(15,Math.min(fw,h)*.078);
    c.beginPath();c.ellipse(tx,ty,fw*.082*(p.choice===1?1.12:1),h*.082*(p.choice===1?1.12:1),0,0,TAU);c.strokeStyle=SKY;c.lineWidth=1;c.setLineDash([5,4]);c.stroke();c.setLineDash([]);circle(tx,ty,rad*.70,MINT,'#14242C',1.4);
    poly([[tx,ty-rad*.55],[tx+rad*.44,ty],[tx,ty+rad*.55],[tx-rad*.44,ty]],SKY,'#0E3344',2);
    circle(tx,ty,rad*.16,null,'#f5fffc');line(tx-rad*.18,ty,tx+rad*.18,ty,MINT,3);
    c.beginPath();c.arc(tx,ty,rad*1.35,-Math.PI/2,-Math.PI/2+TAU*(1-s.phase));c.strokeStyle=MINT;c.lineWidth=3;c.stroke();
    txt('DRONE '+(s.slot+1)+'/5',tx,ty-rad*1.5,'#e6fff5',10,'center','900');
   }else if(p.hitSlot===s.slot)txt('INTERCEPTED',tx,ty,MINT,14,'center','900');
   if(p.aim){const ax=px(p.aim.x),ay=py(p.aim.y);circle(ax,ay,9,'#dcf8ffac');line(ax-13,ay,ax+13,ay,'#d9fbffb0');line(ax,ay-13,ax,ay+13,'#d9fbffb0');}
   if(p.hitSlot===s.slot){const e=Date.now()-(p.hitAt||0);if(!reduced&&e>=0&&e<400){const q=1-e/400;line(cx,cy-rs,tx,ty,'#e9fff8'+Math.round(q*255).toString(16).padStart(2,'0'),3);circle(tx,ty,range(rs,rs*3,e/400),MINT,null,2);for(let k=0;k<8;k++){const t=k*TAU/8,rr=rs*(1+e/120);line(tx+Math.cos(t)*rr,ty+Math.sin(t)*rr,tx+Math.cos(t)*(rr+9),ty+Math.sin(t)*(rr+9),SKY+Math.round(q*255).toString(16).padStart(2,'0'),2);}}}
  }else if(state.round===1){
   const sx=laneX(s.lane),sy=py(.27),rad=rs*1.45;
   // Layered moving smoke silhouettes, rather than a generic timing bar.
   const smokeX=px(.18+.64*Math.min(1,s.phase*1.12));for(let k=0;k<4;k++){const dx=(k-1.5)*rs*.75;circle(smokeX+dx,sy+Math.sin(k*2+time)*rs*.4,rs*(1.5+(k%2)*.28),'#7795aa28','#5b809b30',1)}
   const decoy=laneX((s.lane+1)%3);c.save();c.setLineDash([4,4]);circle(decoy,sy,rad*.8,'#A7BFCE',null,1);c.restore();txt('DECOY',decoy,sy+rad*1.22,'#A7BFCE',9,'center');
   const targetColor=s.open?SKY:'#8194a8';glow(sx,sy,rad*2,targetColor);
   if(s.open){circle(sx,sy,rad,targetColor,'#0F2D3D',3);poly([[sx,sy-rad*.55],[sx+rad*.48,sy],[sx,sy+rad*.55],[sx-rad*.48,sy]],MINT,'#00AEEF',2);}
   else{circle(sx,sy,rad,'#6e91a855','#455768a0',1);txt('OBSCURED',sx,sy+4,'#b6c4cf',9,'center','800');}
   if(p.held){line(cx,cy-rs,sx,sy,col+'88',2);circle(cx,cy,rs*1.5,col,null,2);txt('CHARGED',cx,cy+rs*1.75,col,10,'center','900');}
   const bx=px(.13),bw=fw*.74,by=py(.49),bh=12;c.fillStyle='#122b40';c.fillRect(bx,by,bw,bh);c.fillStyle='#00AEEF66';c.fillRect(bx+bw*.6,by,bw*.225,bh);c.fillStyle=col;c.fillRect(bx+bw*s.phase-2,by-5,4,bh+10);c.strokeStyle='#42637b';c.strokeRect(bx,by,bw,bh);
   txt(p.hitSlot===s.slot?'PARRY CONFIRMED':s.open?'RELEASE NOW':'HOLD · TRACK THE PEEK',px(.5),by+35,s.open?MINT:'#e0f0f8',12,'center','900');
  }else{
   const ox=px(.5),oy=py(.32),rad=rs*2.05;glow(ox,oy,rad*2,SKY);circle(ox,oy,rad,'#4ad5f955','#0f2a3b',2);circle(ox,oy,rad*.70,'#60a4c6',null,1);
   c.beginPath();c.arc(ox,oy,rad,-Math.PI/2,-Math.PI/2+TAU*clamp(p.charge/100,0,1));c.strokeStyle=MINT;c.lineWidth=6;c.stroke();
   poly([[ox,oy-rad*.48],[ox+rad*.45,oy-rad*.16],[ox+rad*.42,oy+rad*.30],[ox,oy+rad*.53],[ox-rad*.42,oy+rad*.30],[ox-rad*.45,oy-rad*.16]],MINT,'#1a5a6c',2);
   txt(Math.round(p.charge)+'%',ox,oy+5,'#fff',Math.max(16,rs*.78),'center','950');
   txt(p.charge>=100?'RELAY SECURED':'OBJECTIVE RELAY',ox,oy+rad+23,'#a3effb',11,'center','850');
   if(p.shieldSlot===s.slot){c.beginPath();c.arc(cx,cy,rs*2.0,Math.PI*1.05,Math.PI*1.95);c.strokeStyle=SKY;c.lineWidth=5;c.stroke();txt('SHIELD ARMED',cx,cy-rs*2.2,SKY,10,'center');}else if(s.warning&&p.lane===s.hazard){txt('RELEASE TO DEFLECT',cx,cy-rs*2.3,GOLD,11,'center');}
   if(p.held&&p.lane===1){line(cx,cy-rs,ox,oy+rad,MINT+'99',3);glow(cx,cy,rs*2,MINT)}
  }
  const recent=Date.now()-(p.missAt||0);if(!reduced&&recent>=0&&recent<250){circle(cx,cy,rs*(1.7+recent/250),WARN,null,3);}
  if(p.guard)circle(cx,cy,rs*1.5,GOLD,null,2);chevron(cx,cy,rs,col);circle(cx,cy+rs*.23,rs*.13,null,'#e7fbff');
  txt(p.name,cx,cy+rs*2.1,col,10,'center','900');
  if(p.combo>1){txt(p.combo+'× COMBO',px(.5),py(.11),MINT,Math.max(13,rs*.58),'center','950')}
  c.restore();
 });
 if(state.feedback){const text=state.feedback.length>63?state.feedback.slice(0,60)+'…':state.feedback;const width=Math.min(w-40,Math.max(190,text.length*6.5+24));c.fillStyle='#11161D';c.fillRect((w-width)/2,h*.57,width,29);txt(text,w/2,h*.57+18,MINT,10,'center','850');}
}