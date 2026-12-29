/**
 * The Skyport: original low-poly, shaded game scenery and vehicles.
 * All gameplay coordinates stay normalized; only presentation changes.
 * Background is cached by arena.js; drawCraft and drawDrone are lightweight.
 */
type Point = readonly [number,number];
type Poly = readonly Point[];
function poly(c:CanvasRenderingContext2D,p:Poly,fill:string|CanvasGradient,stroke?:string,width=1){
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(c:CanvasRenderingContext2D,x:number,y:number,X:number,Y:number,col:string,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function oval(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,fill:string,stroke?:string,w=1){
  c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function noise(i:number){ const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n) }
export function drawField(c:CanvasRenderingContext2D,w:number,h:number,players:number,round:number){
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#b5d0d9');sky.addColorStop(.45,'#789ba9');sky.addColorStop(1,'#314550');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  // Distant ridges and a layer of cloud, drawn from original deterministic geometry.
  for(let i=0;i<3;i++){
    const pts:Point[]=[[0,h*(.27+.09*i)]];
    for(let j=0;j<=18;j++)pts.push([w*j/18,h*(.20+i*.12-noise(j+20*i)*.14)]);
    pts.push([w,h],[0,h]);poly(c,pts,['#819fa9','#69858f','#49646e'][i]);
  }
  for(let i=0;i<24;i++){
    const x=noise(i+90)*w,y=h*(.1+noise(i+130)*.84);
    oval(c,x,y,w*(.032+noise(i+60)*.077),h*.014,'#d6e9eb25');
  }
  for(let i=0;i<players;i++){
    const fw=w/players,l=i*fw,X=(u:number)=>l+u*fw,Y=(v:number)=>v*h;
    const p=(v:Poly)=>v.map(([u,z])=>[X(u),Y(z)] as Point);
    const shape:Poly=[[.065,.075],[.935,.075],[.985,.19],[.985,.86],[.91,.963],[.09,.963],[.015,.86],[.015,.19]];
    // Suspended platform: extrusion, bevel, rim, then matte deck.
    const shadow:Poly=shape.map(([u,v])=>[u,Math.min(.995,v+.032)]);
    poly(c,p(shadow),'#18303b','#162b33',1.5);
    poly(c,p(shape),'#c4d0cd','#263c46',2);
    const floor:Poly=[[.079,.122],[.921,.122],[.964,.216],[.964,.835],[.89,.918],[.11,.918],[.036,.835],[.036,.216]];
    const deck=c.createLinearGradient(0,Y(.12),0,Y(.92));
    deck.addColorStop(0,'#46545a');deck.addColorStop(.5,'#37454b');deck.addColorStop(1,'#273940');
    poly(c,p(floor),deck,'#142730',2);
    c.save();c.beginPath();p(floor).forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
    // Wide continuous travel lanes with pale runway markings, not a wireframe grid.
    for(let lane=0;lane<3;lane++){
      const mid=[.2,.5,.8][lane],u=mid-.135;
      c.fillStyle=lane===1?'#42565e':'#35474e';c.fillRect(X(u),Y(.14),fw*.27,h*.73);
      for(let z=0;z<7;z++){
        const v=.18+z*.102;
        line(c,X(u+.012),Y(v),X(u+.026),Y(v),'#9caeac',2);
        line(c,X(u+.244),Y(v),X(u+.258),Y(v),'#9caeac',2);
      }
      for(const v of [.17,.83]){
        c.fillStyle='#d8e0d9';c.fillRect(X(mid-.034),Y(v),fw*.068,h*.011);
        c.fillStyle='#8eabae';c.fillRect(X(mid-.016),Y(v+.018),fw*.032,h*.005);
      }
      // Landing areas and broad hard-surface panels.
      poly(c,p([[mid-.096,.67],[mid+.096,.67],[mid+.115,.72],[mid+.115,.82],[mid-.115,.82],[mid-.115,.72]]),'#293f48','#a7b9b5',1.2);
      line(c,X(mid-.08),Y(.804),X(mid+.08),Y(.804),'#d5ddd2',2);
      c.fillStyle='#668289';c.fillRect(X(mid-.07),Y(.816),fw*.14,h*.005);
    }
    for(const u of [.35,.65]){
      c.fillStyle='#253840';c.fillRect(X(u-.013),Y(.12),fw*.026,h*.80);
      for(let j=0;j<18;j++){
        const v=.15+j*.041;
        line(c,X(u-.009),Y(v),X(u+.009),Y(v),'#6c8487',1.2);
      }
      c.fillStyle='#dae1d8';for(let j=0;j<5;j++)c.fillRect(X(u-.002),Y(.23+j*.12),fw*.004,h*.035);
    }
    for(let i2=0;i2<90;i2++){const u=.06+noise(i2+300)*.88,v=.13+noise(i2+400)*.78;line(c,X(u),Y(v),X(u+.004+noise(i2+600)*.009),Y(v),'#ced3c512',1)}
    c.restore();
    // Maintenance pylons at the side and safety chevrons on end caps.
    for(const side of [0,1]){
      const f=(u:number)=>side?1-u:u;
      const q=(pts:Poly)=>pts.map(([u,v])=>[X(f(u)),Y(v)] as Point);
      for(let j=0;j<4;j++){
        const v=.24+j*.16;
        poly(c,q([[.022,v+.018],[.055,v+.005],[.056,v+.055],[.022,v+.07]]),'#243d47');
        poly(c,q([[.022,v],[.055,v-.014],[.056,v+.035],[.022,v+.049]]),'#aebebd','#203740',1);
        line(c,X(f(.03)),Y(v+.005),X(f(.045)),Y(v-.002),'#e6eee2',2);
      }
    }
    const accent=round===0?'#a6dce9':round===1?'#d4c597':'#a5cfbf';
    for(let j=0;j<12;j++){
      const u=.115+j*.066;
      poly(c,p([[u,.087],[u+.029,.087],[u+.01,.111],[u-.019,.111]]),j%2?'#243b43':accent);
      poly(c,p([[u,.933],[u+.029,.933],[u+.01,.949],[u-.019,.949]]),j%2?'#243b43':'#e1e5dc');
    }
    // Three numbered runway bays; text avoids the active targeting area.
    c.font='700 '+Math.max(9,Math.min(18,fw*.025))+'px "JetBrains Mono",monospace';c.textAlign='center';
    c.fillStyle='#d4dfdc';for(let j=0;j<3;j++)c.fillText(['LEFT','CENTER','RIGHT'][j],X(.2+.3*j),Y(.908))
  }
}
export function drawCraft(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string,held=false){
  const p=(v:Poly)=>v.map(([u,z])=>[x+r*u,y+r*z] as Point);
  oval(c,x+r*.11,y+r*.50,r*1.31,r*.65,'#08172288');
  const body:Poly=[[-1.24,.42],[-.85,-.22],[-.40,-.24],[0,-1.32],[.40,-.24],[.85,-.22],[1.24,.42],[.82,.99],[.32,.70],[0,.91],[-.32,.70],[-.82,.99]];
  poly(c,p(body.map(([u,v])=>[u,v+.15])),'#091d29','#173340',1.5);
  poly(c,p(body),'#e1e4dc','#102f3b',1.1);
  poly(c,p([[-1.16,.42],[-.85,-.22],[-.44,-.21],[-.38,.55],[-.77,.87]]),'#8eaaa9','#eff5e8',.7);
  poly(c,p([[1.16,.42],[.85,-.22],[.44,-.21],[.38,.55],[.77,.87]]),'#567c86','#b7cccd',.7);
  poly(c,p([[0,-1.25],[.39,-.20],[.29,.58],[0,.82],[-.29,.58],[-.39,-.20]]),'#f0f1e5','#425b61',1);
  poly(c,p([[0,-.83],[.22,-.21],[.16,.22],[0,.40],[-.16,.22],[-.22,-.21]]),'#152f42','#5a8eaa',1);
  poly(c,p([[0,-.69],[.12,-.19],[.06,.10],[-.13,-.20]]),col);
  for(const side of [-1,1]){
    poly(c,p([[side*.54,.58],[side*.92,.66],[side*.76,.90],[side*.43,.72]]),'#173645');
    line(c,x+side*r*.54,y+r*.72,x+side*r*.78,y+r*.83,col,Math.max(2,r*.12));
  }
  if(held){c.beginPath();c.ellipse(x,y,r*1.27,r*1.38,0,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=2.5;c.stroke()}
}
export function drawDrone(c:CanvasRenderingContext2D,x:number,y:number,r:number){
  const p=(v:Poly)=>v.map(([u,z])=>[x+r*u,y+r*z] as Point);
  oval(c,x+r*.11,y+r*.39,r*.81,r*.32,'#101a2599');
  const body:Poly=[[-.92,-.24],[-.62,-.53],[-.28,-.37],[0,-.65],[.28,-.37],[.62,-.53],[.92,-.24],[.74,.32],[.33,.31],[0,.63],[-.33,.31],[-.74,.32]];
  poly(c,p(body.map(([u,v])=>[u,v+.12])),'#442c2a','#17242c',1.1);
  poly(c,p(body),'#d9944e','#ffe8c4',1.2);
  poly(c,p([[-.83,-.24],[-.59,-.43],[-.33,-.29],[-.40,.16],[-.67,.22]]),'#f8d197','#a06b3b',.8);
  poly(c,p([[.83,-.24],[.59,-.43],[.33,-.29],[.40,.16],[.67,.22]]),'#9d6539','#f6c27c',.8);
  poly(c,p([[0,-.56],[.3,-.07],[.22,.31],[0,.54],[-.22,.31],[-.3,-.07]]),'#55332c','#f6d9aa',1);
  oval(c,x,y-r*.04,r*.12,r*.18,'#fff5d5','#fff2bd',1);
}
