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
 function glow(x,y,rad,color){circle(x,y,rad,color+'25',null,1)}
 function chevron(x,y,r,col){poly([[x,y-r],[x+r*.72,y+r*.57],[x,y+r*.23],[x-r*.72,y+r*.57]],col,col+'35',2)}
 const main=c;let layer=backdropCache.get(canvas);if(!layer||layer.width!==W||layer.height!==H){layer=document.createElement('canvas');layer.width=W;layer.height=H;c=layer.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
 c.fillStyle='#090C10';c.fillRect(0,0,w,h);
 c.save();c.globalAlpha=.65;
 const spacing=Math.max(25,unit*.085);for(let x=0;x<w+spacing;x+=spacing)line(x,0,x,h,'#232E3C');for(let y=0;y<h;y+=spacing)line(0,y,w,y,'#232E3C');c.restore();
 // Angled perimeter and disconnected architecture, unique geometric arena.
 const border=[ [.035*w,.08*h],[.19*w,.035*h],[.84*w,.035*h],[.965*w,.15*h],[.965*w,.89*h],[.81*w,.96*h],[.12*w,.96*h],[.035*w,.80*h] ];
 poly(border,'#465666','#11161D',2);
 for(let i=0;i<4;i++){const X=w*(i%2?.91:.09),Y=h*(i>=2?.88:.12);const sx=i%2?-1:1,sy=i>=2?-1:1;line(X,Y,X+sx*unit*.06,Y,SKY,2);line(X,Y,X,Y+sy*unit*.06,SKY,2);}
 backdropCache.set(canvas,layer);c=main;}
 c.drawImage(layer,0,0,w,h);
 if(!reduced&&state.shake!==false){const recent=Date.now()-Math.max(0,...(state.players||[]).map(p=>p.missAt||0));if(recent>=0&&recent<100)c.translate(Math.sin(recent*.35)*2*(1-recent/100),0);}
 const preview=!state.players?.length||state.phase==='idle'||state.phase==='call';
 if(preview){
  const hist=state.scenario?.historical;const cy=state.phase==='call'?h*.26:h*.43,cx=w*.50,r0=unit*(state.phase==='call'?.19:.32);
  for(let i=1;i<=4;i++)circle(cx,cy,r0*i/4,'#334A5D',null,1);for(let j=0;j<12;j++){const ang=j*TAU/12;line(cx+Math.cos(ang)*r0*.92,cy+Math.sin(ang)*r0*.92,cx+Math.cos(ang)*r0,cy+Math.sin(ang)*r0,'#8cdcf6aa',2);}
  const scan=time*.65;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r0,scan-.28,scan);c.closePath();c.fillStyle='#00AEEF19';c.fill();
  line(cx,cy,cx+r0*Math.cos(scan),cy+r0*Math.sin(scan),'#63d8ffaf',1);
  const broad=hist?.kind==='balance',allies=broad?0:hist?.allies??3,enemies=broad?0:hist?.enemies??3;
  for(let i=0;i<allies;i++){const x=cx-r0*(.68+((i%2)*.22)),y=cy+(i-(allies-1)/2)*r0*.29;glow(x,y,18,SKY);circle(x,y,7,SKY,'#1e729c',2);line(x+8,y,cx-14,cy,'#56dfff44',1);}
  for(let i=0;i<enemies;i++){const x=cx+r0*(.58+((i%2)*.22)),y=cy+(i-(enemies-1)/2)*r0*.29;glow(x,y,16,WARN);poly([[x,y-8],[x+8,y],[x,y+8],[x-8,y]],WARN,'#9b4f37',2);line(cx+14,cy,x-9,y,'#ff986b35');}
  glow(cx,cy,r0*.45,SKY);poly([[cx,cy-14],[cx+12,cy-7],[cx+12,cy+7],[cx,cy+14],[cx-12,cy+7],[cx-12,cy-7]],SKY,'#164864',2);
  txt(state.phase==='call'?(broad?'OUTNUMBERED COHORT / NO EXACT COUNT':allies+' ALLIES / '+enemies+' RIVALS'):'TACTICAL RADAR',cx,cy-r0-12,'#a0def2',11,'center','850');
  if(state.phase!=='call')txt('INTERCEPT  ·  PARRY  ·  SECURE',cx,cy+r0+35,'#8dc8e4',12,'center','750');
  return;
 }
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
    const alpha=bl?'45':'12';c.fillStyle=WARN+alpha;c.fillRect(hx-fw*.135,py(.11),fw*.27,h*.77);
    c.save();c.setLineDash([6,5]);c.strokeStyle=WARN;c.strokeRect(hx-fw*.135,py(.11),fw*.27,h*.77);c.restore();for(let y=py(.15);y<py(.8);y+=26)line(hx-fw*.133,y,hx-fw*.133+14,y+7,WARN+'91',1);
    if(bl){const yy=py(.13)+(s.phase-.73)/.21*h*.64;glow(hx,yy,rs*3,WARN);poly([[hx-fw*.13,yy],[hx,yy+rs],[hx+fw*.13,yy],[hx,yy-rs]],WARN,'#ff944d65',2);}
    txt(bl?'SHOCKWAVE':'INCOMING',hx,py(.68),WARN,11,'center','900');
   }
  }
  const tx=px(s.target.x),ty=py(s.target.y);
  txt(['ENTRY / TARGET ARRAY','SIGHTLINE / PEEK VECTOR','RELAY / DEFENSE GRID'][state.round]||'',px(.08),py(.11),'#7D8B9E',10);
  if(state.round===0){
   if(s.active&&p.hitSlot!==s.slot){
    const rad=Math.max(15,Math.min(fw,h)*.078);glow(tx,ty,rad*1.8,MINT);
    c.beginPath();c.ellipse(tx,ty,fw*.082*(p.choice===1?1.12:1),h*.082*(p.choice===1?1.12:1),0,0,TAU);c.strokeStyle=SKY;c.lineWidth=1;c.setLineDash([5,4]);c.stroke();c.setLineDash([]);circle(tx,ty,rad*.70,MINT,'#0c394daa',2);
    poly([[tx-rad*.7,ty],[tx-rad*.36,ty-rad*.38],[tx,ty-rad*.21],[tx+rad*.36,ty-rad*.38],[tx+rad*.70,ty],[tx+rad*.34,ty+rad*.34],[tx,ty+rad*.16],[tx-rad*.34,ty+rad*.34]],'#b7fff0','#197b90',2);
    circle(tx,ty,rad*.16,null,'#f5fffc');line(tx-rad*.18,ty,tx+rad*.18,ty,MINT,3);
    c.beginPath();c.arc(tx,ty,rad*1.35,-Math.PI/2,-Math.PI/2+TAU*(1-s.phase));c.strokeStyle=MINT;c.lineWidth=3;c.stroke();
    txt('DRONE '+(s.slot+1)+'/5',tx,ty-rad*1.5,'#e6fff5',10,'center','900');
   }else if(p.hitSlot===s.slot)txt('INTERCEPTED',tx,ty,'#9dffd5',14,'center','900');
   if(p.aim){const ax=px(p.aim.x),ay=py(p.aim.y);circle(ax,ay,9,'#dcf8ffac');line(ax-13,ay,ax+13,ay,'#d9fbffb0');line(ax,ay-13,ax,ay+13,'#d9fbffb0');}
   if(p.hitSlot===s.slot){const e=Date.now()-(p.hitAt||0);if(!reduced&&e>=0&&e<400){const q=1-e/400;line(cx,cy-rs,tx,ty,'#e9fff8'+Math.round(q*255).toString(16).padStart(2,'0'),3);circle(tx,ty,range(rs,rs*3,e/400),MINT,null,2);for(let k=0;k<8;k++){const t=k*TAU/8,rr=rs*(1+e/120);line(tx+Math.cos(t)*rr,ty+Math.sin(t)*rr,tx+Math.cos(t)*(rr+9),ty+Math.sin(t)*(rr+9),SKY+Math.round(q*255).toString(16).padStart(2,'0'),2);}}}
  }else if(state.round===1){
   const sx=laneX(s.lane),sy=py(.27),rad=rs*1.45;
   // Layered moving smoke silhouettes, rather than a generic timing bar.
   const smokeX=px(.18+.64*Math.min(1,s.phase*1.12));for(let k=0;k<4;k++){const dx=(k-1.5)*rs*.75;circle(smokeX+dx,sy+Math.sin(k*2+time)*rs*.4,rs*(1.5+(k%2)*.28),'#7795aa28','#5b809b30',1)}
   const decoy=laneX((s.lane+1)%3);c.save();c.setLineDash([4,4]);circle(decoy,sy,rad*.8,'#7D8B9E',null,1);c.restore();txt('DECOY',decoy,sy+rad*1.22,'#7D8B9E',9,'center');
   const targetColor=s.open?SKY:'#8194a8';glow(sx,sy,rad*2,targetColor);
   if(s.open){circle(sx,sy,rad,targetColor,'#136c5e62',3);poly([[sx,sy-rad*.55],[sx+rad*.48,sy],[sx,sy+rad*.55],[sx-rad*.48,sy]],MINT,'#79e5c2',2);}
   else{circle(sx,sy,rad,'#6e91a855','#455768a0',1);txt('OBSCURED',sx,sy+4,'#b6c4cf',9,'center','800');}
   if(p.held){line(cx,cy-rs,sx,sy,col+'88',2);circle(cx,cy,rs*1.5,col,null,2);txt('CHARGED',cx,cy+rs*1.75,col,10,'center','900');}
   const bx=px(.13),bw=fw*.74,by=py(.49),bh=12;c.fillStyle='#122b40';c.fillRect(bx,by,bw,bh);c.fillStyle='#82f9c05f';c.fillRect(bx+bw*.6,by,bw*.225,bh);c.fillStyle=col;c.fillRect(bx+bw*s.phase-2,by-5,4,bh+10);c.strokeStyle='#42637b';c.strokeRect(bx,by,bw,bh);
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
  if(p.guard)circle(cx,cy,rs*1.5,GOLD,null,2);glow(cx,cy,rs*2,col);chevron(cx,cy,rs,col);circle(cx,cy+rs*.23,rs*.13,null,'#e7fbff');
  txt(p.name,cx,cy+rs*2.1,col,10,'center','900');
  if(p.combo>1){txt(p.combo+'× COMBO',px(.5),py(.11),MINT,Math.max(13,rs*.58),'center','950')}
  c.restore();
 });
 if(state.feedback){const text=state.feedback.length>63?state.feedback.slice(0,60)+'…':state.feedback;const width=Math.min(w-40,Math.max(190,text.length*6.5+24));c.fillStyle='#11161D';c.fillRect((w-width)/2,h*.57,width,29);txt(text,w/2,h*.57+18,MINT,10,'center','850');}
}
