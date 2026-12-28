// Vector-only arena, no third-party artwork.
const palette=['#4ee1ff','#ffc47a'];
const TAU=Math.PI*2;
export function drawArena(canvas,state={},now=0,reduced=false){
 const rect=canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height),dpr=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
 const w=width,h=height,t=reduced?0:now/1000;
 let g=c.createRadialGradient(w*.5,h*.38,0,w*.5,h*.5,Math.max(w,h)*.65);g.addColorStop(0,'#16435a');g.addColorStop(.55,'#0b2538');g.addColorStop(1,'#061523');c.fillStyle=g;c.fillRect(0,0,w,h);
 const line=(x1,y1,x2,y2,color,lw=1)=>{c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
 const circle=(x,y,r,color,lw=1)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=lw;c.stroke();};
 const polygon=(verts,stroke,fill)=>{c.beginPath();verts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.7;c.stroke()}};
 const centerX=w*.5,cy=h*.49,unit=Math.min(w,h)*.105;
 c.save();c.globalAlpha=.45;
 for(let i=-18;i<19;i++){const x=centerX+i*42;line(x,0,x,h,'#27576d55');}
 for(let y=0;y<h;y+=35)line(0,y,w,y,'#27576d55');
 c.restore();
 for(let i=1;i<=5;i++)circle(centerX,cy,unit*(i*.82),i%2?'#3c748b55':'#3c748b30');
 for(let i=0;i<12;i++){let a=i*TAU/12;line(centerX+Math.cos(a)*unit*3.5,cy+Math.sin(a)*unit*3.5,centerX+Math.cos(a)*unit*3.7,cy+Math.sin(a)*unit*3.7,'#60acc780',2);}
 // Original isometric floating arena tiles.
 const diamond=(x,y,s,accent='#25536a',fill='#0f2c3e')=>{polygon([[x,y-s*.48],[x+s,y],[x,y+s*.48],[x-s,y]],accent,fill);};
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let x=centerX+(i-j)*unit*.83,y=cy+(i+j)*unit*.4;diamond(x,y,unit*.77,'#2c6177','#143346');}
 const preview=!state.players?.length||state.phase==='idle'||state.phase==='call';
 const ring=(x,y,color,r)=>{c.save();c.shadowBlur=17;c.shadowColor=color;circle(x,y,r,color,2);c.fillStyle=color+'20';c.beginPath();c.arc(x,y,r*.72,0,TAU);c.fill();c.restore();circle(x,y,r*.52,color+'88',1);};
 if(preview){
  let a=t*.52; c.save();c.translate(centerX,cy);c.rotate(a);c.strokeStyle='#4ee1ff77';c.lineWidth=2;c.beginPath();c.arc(0,0,unit*2.8,0,Math.PI*.8);c.stroke();c.restore();
  const points=[[-1.9,-.7],[1.7,-.8],[.1,1.5]];
  points.forEach(([dx,dy],i)=>{const x=centerX+dx*unit,y=cy+dy*unit;ring(x,y,'#51d7ff',unit*.4);diamond(x,y,unit*.26,'#9de9ff','#166379');line(centerX,cy,x,y,'#4ad9ff44');});
  ring(centerX,cy,'#67e8ff',unit*.55);diamond(centerX,cy,unit*.4,'#d9faff','#266e89');
  c.fillStyle='#87bbcf';c.font='700 10px system-ui';c.fillText('SYSTEM READY',Math.max(10,w*.08),h*.78);
  return;
 }
 const n=state.players.length;const lx=(lane,player)=>n===1?w*(.25+.25*lane):w*((player===0?.09:.59)+.16*lane);const y0=h*.73;
 if(n===2)line(w/2,h*.09,w/2,h*.93,'#6f95a26b',2);
 state.players.forEach((p,i)=>{
  let color=palette[i],px=lx(p.lane,i);
  for(let l=0;l<3;l++){
   const x=lx(l,i);line(x,h*.18,x,h*.82,'#5690a044');circle(x,y0,unit*.31,p.lane===l?color:'#3d6176',p.lane===l?3:1);
   c.fillStyle='#85adbf';c.font='700 10px system-ui';c.textAlign='center';c.fillText(['LEFT','MID','RIGHT'][l],x,y0+unit*.56);
  }
  // Player glyph.
  c.save();c.shadowColor=color;c.shadowBlur=16;polygon([[px,y0-unit*.37],[px+unit*.29,y0+unit*.22],[px,y0+unit*.09],[px-unit*.29,y0+unit*.22]],color,color+'88');c.restore();
  if(state.round===0){
   let x=lx(state.target,i),y=h*.30;
   if(p.hitSlot!==state.slot){ring(x,y,'#6effdb',unit*.45);polygon([[x,y-unit*.30],[x+unit*.27,y],[x,y+unit*.30],[x-unit*.27,y]],'#e0fff8','#137868');}
   else {circle(x,y,unit*.46,'#6effdb44');c.fillStyle='#6effdb';c.font='800 16px system-ui';c.fillText('CLEAR',x,y+4);}
   line(px,y0-unit*.4,x,y+unit*.47,p.lane===state.target?color+'99':color+'27',p.lane===state.target?2:1);
  } else if(state.round===1){
   const start=n===1?w*.16:w*(i*.5+.07),barw=n===1?w*.68:w*.36,by=h*.34,bh=28;
   c.fillStyle='#112d42';c.fillRect(start,by,barw,bh);c.strokeStyle='#49798f';c.strokeRect(start,by,barw,bh);
   c.fillStyle='#56f1a65c';c.fillRect(start+barw*.66,by,barw*.24,bh);
   const q=Math.min(1,state.progress||0);c.fillStyle=color;c.fillRect(start+q*barw-2,by-6,4,bh+12);
   c.fillStyle='#bbecff';c.font='800 12px system-ui';c.fillText(p.hitSlot===state.slot?'PARRY CONFIRMED':'PULSE IN GREEN ZONE',start+barw/2,by-14);
  } else {
   const hazard=lx(state.target,i);c.fillStyle='#ff8b5955';c.fillRect(hazard-unit*.38,h*.14,unit*.76,h*.62);line(hazard,h*.14,hazard,y0,'#ffb180',3);
   let x=lx(1,i),y=h*.32;ring(x,y,'#79e5ff',unit*.62);
   c.beginPath();c.arc(x,y,unit*.62,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,p.charge/100));c.strokeStyle='#40ffd0';c.lineWidth=7;c.stroke();
   c.font='900 21px system-ui';c.fillStyle='#f6fcff';c.fillText(Math.round(p.charge)+'%',x,y+7);
   c.font='800 11px system-ui';c.fillStyle='#9ed5e7';c.fillText('RELAY CHARGE',x,y+unit*.95);
  }
  c.fillStyle=color;c.font='800 12px system-ui';c.fillText(p.name,px,y0+unit*.97);
 });
 c.textAlign='left';
}
