/**
 * Procedural arena materials and vector spacecraft.
 * Render-only: all normalized hit targets, lane positions and collision rules
 * remain owned by booth-engine.mjs / combat.ts. Cached per size/round.
 */
type Point = readonly [number, number];
type Poly = readonly Point[];

function polygon(c: CanvasRenderingContext2D, p: Poly, fill: string, stroke?: string, width = 1) {
  c.beginPath();
  p.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath(); c.fillStyle=fill; c.fill();
  if(stroke){ c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function segment(c:CanvasRenderingContext2D,x:number,y:number,X:number,Y:number,color:string,width=1){
  c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function disc(c:CanvasRenderingContext2D,x:number,y:number,r:number,fill:string,stroke?:string,width=1){
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=fill; c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
const PALE='#8AB6CD',CYAN='#4BD3FF',INK='#07121E';
/** Polished original broadcast arena, drawn once for each size / round. */
export function drawField(c:CanvasRenderingContext2D,w:number,h:number,players:number,round:number) {
  const ambient=c.createLinearGradient(0,0,0,h);
  ambient.addColorStop(0,'#050C17'); ambient.addColorStop(.5,'#0C1A2B');ambient.addColorStop(1,'#030811');
  c.fillStyle=ambient;c.fillRect(0,0,w,h);
  const accent=round===2?'#479F9B':round===1?'#7B9FC2':'#4187A9';
  for(let i=0;i<players;i++){
    const fw=w/players,left=i*fw,x=(v:number)=>left+fw*v,y=(v:number)=>h*v;
    const p=(coords:Poly):Point[]=>coords.map(([u,v])=>[x(u),y(v)]);
    const hull:Poly=[[.055,.145],[.16,.055],[.84,.055],[.945,.145],[.977,.84],[.89,.967],[.11,.967],[.023,.84]];
    polygon(c,p([[.03,.18],[.15,.085],[.85,.085],[.97,.18],[.995,.88],[.90,.996],[.10,.996],[.005,.88]]),'#02070E','#1C3449',2);
    polygon(c,p(hull),'#172C40','#60849D',1.35);
    const deck:Poly=[[.08,.18],[.19,.09],[.81,.09],[.92,.18],[.946,.81],[.866,.924],[.134,.924],[.054,.81]];
    const material=c.createLinearGradient(0,y(.10),0,y(.94));
    material.addColorStop(0,'#243A4D');material.addColorStop(.42,'#172E43');material.addColorStop(1,'#0D1E30');
    c.save();c.beginPath();p(deck).forEach(([X,Y],k)=>k?c.lineTo(X,Y):c.moveTo(X,Y));c.closePath();c.clip();
    c.fillStyle=material;c.fillRect(left,0,fw,h);
    for(let j=0;j<13;j++){const v=.12+j*.065;segment(c,x(.047),y(v),x(.953),y(v),'#739BB31A',1)}
    for(let j=0;j<21;j++){const u=.05+j*.045;segment(c,x(u),y(.07),x(u),y(.95),'#719AB318',1)}
    // Three continuous inset lanes. The edges are angled while all gameplay
    // objects stay in the engine's untransformed normalized coordinates.
    for(let j=0;j<3;j++){
      const mid=[.20,.50,.80][j],wide=.129,narrow=.104;
      const trench:Poly=[[mid-narrow,.155],[mid+narrow,.155],[mid+wide,.24],[mid+wide,.80],[mid+narrow,.885],[mid-narrow,.885],[mid-wide,.80],[mid-wide,.24]];
      polygon(c,p(trench),'#061321','#6585A05B',1.2);
      const inner:Poly=[[mid-narrow+.012,.177],[mid+narrow-.012,.177],[mid+wide-.012,.252],[mid+wide-.012,.785],[mid+narrow-.012,.860],[mid-narrow+.012,.860],[mid-wide+.012,.785],[mid-wide+.012,.252]];
      polygon(c,p(inner),j===1?'#1A3D54':'#142C40','#51728C',1);
      segment(c,x(mid-narrow+.013),y(.185),x(mid+narrow-.013),y(.185),'#A7C3D5',2);
      segment(c,x(mid-narrow+.013),y(.850),x(mid+narrow-.013),y(.850),accent,3);
      for(let k=0;k<5;k++){
        const v=.26+k*.12;
        segment(c,x(mid-wide+.016),y(v),x(mid-wide+.035),y(v),'#7195AE',1.5);
        segment(c,x(mid+wide-.016),y(v),x(mid+wide-.035),y(v),'#7195AE',1.5);
      }
      c.save();c.setLineDash([3,10]);segment(c,x(mid),y(.21),x(mid),y(.81),'#648DA733',1);c.restore();
    }
    // Industrial divider rails, heat grilles and narrow deck lights.
    for(const u of [.35,.65]){
      polygon(c,p([[u-.014,.15],[u+.014,.15],[u+.017,.85],[u-.017,.85]]),'#0B1825','#53748B',1);
      for(let j=0;j<15;j++){
        const v=.18+j*.043;segment(c,x(u-.011),y(v),x(u+.011),y(v),'#40617B',1.2);
      }
      segment(c,x(u),y(.17),x(u),y(.23),CYAN,2);
      segment(c,x(u),y(.78),x(u),y(.84),CYAN,2);
    }
    c.restore();
    // Angled sidewalls and fan-out hint at physical depth.
    for(const side of [0,1]){
      const flip=(u:number)=>side?1-u:u;
      const q=(v:Poly):Point[]=>v.map(([u,V])=>[x(flip(u)),y(V)]);
      polygon(c,q([[.055,.145],[.08,.18],[.054,.81],[.023,.84]]),'#243F56','#6B8BA1',1);
      polygon(c,q([[.08,.18],[.105,.21],[.08,.78],[.054,.81]]),'#0C1927','#34546A',1);
      for(let k=0;k<4;k++){
        const v=.26+k*.15;
        polygon(c,q([[.036,v],[.061,v-.022],[.060,v+.014],[.035,v+.033]]),'#B8D3DD','#1A3547',.75);
        segment(c,x(flip(.047)),y(v+.005),x(flip(.057)),y(v-.008),CYAN,1.8);
      }
      segment(c,x(flip(.065)),y(.19),x(flip(.041)),y(.77),accent,2);
    }
    polygon(c,p([[.11,.967],[.134,.924],[.866,.924],[.89,.967]]),'#304B61','#6D8BA1',1.2);
    for(let j=0;j<11;j++){const u=.18+j*.064;segment(c,x(u),y(.946),x(u+.018),y(.946),j===5?CYAN:'#698399',2);}
    segment(c,x(.19),y(.09),x(.81),y(.09),accent,3);
    // Divide left and right headings with registration ticks, no decorative copy.
    for(const u of [.16,.84]){segment(c,x(u-.026),y(.06),x(u+.026),y(.06),PALE,2);segment(c,x(u-.026),y(.96),x(u+.026),y(.96),PALE,2);}
  }
}
/** Player craft: angular armored silhouette, emissive central cockpit. */
export function drawCraft(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,held=false){
  const p=(coords:Poly):Point[]=>coords.map(([u,v])=>[x+r*u,y+r*v]);
  polygon(c,p([[-1.15,.12],[-.7,-.10],[-.36,-.68],[0,-1.2],[.36,-.68],[.7,-.1],[1.15,.12],[.94,.84],[.43,.58],[0,.87],[-.43,.58],[-.94,.84]]),'#020B14',color,1.3);
  polygon(c,p([[-.94,.18],[-.55,-.19],[-.42,.64],[-.83,.55]]),'#6C91A7','#A9C7D6',.8);
  polygon(c,p([[.94,.18],[.55,-.19],[.42,.64],[.83,.55]]),'#6C91A7','#A9C7D6',.8);
  polygon(c,p([[0,-1.14],[.42,-.36],[.40,.50],[0,.76],[-.40,.50],[-.42,-.36]]),'#28495F','#C7E0EB',1.1);
  polygon(c,p([[0,-.74],[.22,-.23],[.16,.30],[0,.43],[-.16,.30],[-.22,-.23]]),color,'#C8F4FF',1);
  segment(c,x-r*.82,y+r*.47,x-r*.55,y+r*.58,color,2.5);
  segment(c,x+r*.82,y+r*.47,x+r*.55,y+r*.58,color,2.5);
  if(held){disc(c,x,y,r*1.22,'#2ED8FF12',color,2);}
}
/** Orange winged target, cyan/white aiming bracket is drawn by caller. */
export function drawDrone(c:CanvasRenderingContext2D,x:number,y:number,r:number){
  const p=(coords:Poly):Point[]=>coords.map(([u,v])=>[x+r*u,y+r*v]);
  polygon(c,p([[-.78,-.29],[-.47,-.52],[-.24,-.29],[.24,-.29],[.47,-.52],[.78,-.29],[.65,.38],[.33,.25],[0,.64],[-.33,.25],[-.65,.38]]),'#152333','#EFCB94',1.3);
  polygon(c,p([[-.67,-.25],[-.47,-.40],[-.31,-.11],[-.44,.25],[-.59,.22]]),'#A36F36','#FFE6BC',.8);
  polygon(c,p([[.67,-.25],[.47,-.40],[.31,-.11],[.44,.25],[.59,.22]]),'#A36F36','#FFE6BC',.8);
  polygon(c,p([[0,-.41],[.3,0],[0,.46],[-.3,0]]),'#51321F','#FFC477',1.8);
  disc(c,x,y,r*.14,'#FFF4D1','#FFC477',1.6);
}
