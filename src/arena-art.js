// Original Clutch Caller floor plan. Only static architecture is cached.
// Coordinates are schematic, not a recreation of any external match map.
const SKY='#00AEEF',INK='#101923',SLATE='#152330',LINE='#2B4355',WHITE='#F4F7FA',MUTED='#A3B9CA',RED='#EF4444';
const cache=new WeakMap();
const OUTLINE=[[36,105],[111,105],[111,57],[237,57],[264,29],[506,29],[535,58],[674,58],[674,106],[764,106],[764,377],[682,377],[682,426],[546,426],[521,451],[279,451],[254,426],[111,426],[111,377],[36,377]];
const WALLS=[
 [[77,127],[162,127],[162,199],[116,199],[116,232],[76,232]],
 [[77,248],[116,248],[116,281],[162,281],[162,355],[77,355]],
 [[638,127],[723,127],[723,232],[684,232],[684,199],[638,199]],
 [[638,281],[684,281],[684,248],[723,248],[723,355],[638,355]],
 [[146,95],[240,95],[262,73],[326,73],[326,127],[281,127],[245,161],[192,161],[192,127],[146,127]],
 [[146,355],[192,355],[192,321],[245,321],[281,355],[326,355],[326,409],[262,409],[240,387],[146,387]],
 [[654,95],[560,95],[538,73],[474,73],[474,127],[519,127],[555,161],[608,161],[608,127],[654,127]],
 [[654,355],[608,355],[608,321],[555,321],[519,355],[474,355],[474,409],[538,409],[560,387],[654,387]],
 [[358,55],[443,55],[443,139],[427,153],[373,153],[358,139]],
 [[358,343],[373,329],[427,329],[443,343],[443,425],[358,425]],
 [[235,206],[274,206],[291,187],[313,187],[313,221],[291,240],[313,259],[313,293],[291,293],[274,274],[235,274]],
 [[565,206],[526,206],[509,187],[487,187],[487,221],[509,240],[487,259],[487,293],[509,293],[526,274],[565,274]]
];
function path(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function polygon(c,points,fill,stroke=null,width=1){path(c,points);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function line(c,x,y,X,Y,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function circle(c,x,y,r,stroke,fill=null,lw=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function text(c,s,x,y,color=MUTED,size=12,align='center',weight='500'){c.fillStyle=color;c.font=weight+' '+size+'px "JetBrains Mono",Consolas,monospace';c.textAlign=align;c.fillText(s,x,y)}
function block(c,p){polygon(c,p.map(([x,y])=>[x,y+10]),'#0C1620','#263A4A',1);polygon(c,p,'#324B60','#7892A5',1.15);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(b[0]<a[0]||a[1]>b[1])line(c,a[0],a[1],b[0],b[1],'#A2B5C4',.9)}}
function layout(canvas,w,h,state){
 const playerCall=canvas.id==='arena'&&state.phase==='call',mobile=w<600;
 if(playerCall&&mobile)return {x:8,y:h*.70,width:w-16,height:h*.28,top:4,bottom:0};
 if(playerCall)return {x:10,y:35,width:w*.55-20,height:h-65,top:4,bottom:20};
 if(canvas.id==='preview')return {x:12,y:48,width:w-24,height:h-132,top:0,bottom:15};
 return {x:16,y:32,width:w-32,height:h-62,top:0,bottom:18};
}
function transform(r){const scale=Math.max(.05,Math.min(r.width/805,r.height/490));return {scale,x:r.x+(r.width-800*scale)/2,y:r.y+(r.height-480*scale)/2}}
function staticMap(c,w,h,r){
 c.fillStyle=INK;c.fillRect(0,0,w,h);
 // Fine registration ticks mark the same map coordinate system, without a decorative grid.
 const margin=15;for(let i=0;i<=12;i++){const x=margin+(w-margin*2)*i/12;line(c,x,0,x,i%3===0?9:4,LINE);line(c,x,h,x,h-(i%3===0?9:4),LINE)}
 const p=transform(r);c.save();c.translate(p.x,p.y);c.scale(p.scale,p.scale);
 polygon(c,OUTLINE.map(([x,y])=>[x,y+14]),'#0A121B','#355166',1.8);
 polygon(c,OUTLINE,'#203446','#8DA5B8',1.5);
 c.save();path(c,OUTLINE);c.clip();
 for(let y=40;y<460;y+=40)line(c,35,y,765,y,'#2B465A',.7);
 for(let x=40;x<770;x+=40)line(c,x,30,x,451,'#2B465A',.7);
 c.fillStyle='#112431';c.fillRect(164,163,472,155);
 c.fillStyle='#243F50';c.fillRect(38,232,724,16);
 c.strokeStyle='#55778D';c.lineWidth=1;c.strokeRect(165,164,470,152);
 for(let i=0;i<10;i++){line(c,178+i*12,168,165+i*12,181,'#52616D',1);line(c,635-i*12,300,622-i*12,313,'#52616D',1)}
 // Cross-axis routes and structural slabs.
 for(const p0 of WALLS)block(c,p0);
 for(const [x,y] of [[198,183],[198,299],[602,183],[602,299]]){polygon(c,[[x-9,y-7],[x+9,y-7],[x+9,y+7],[x-9,y+7]],'#536271','#89949D',.6);line(c,x-6,y,x+6,y,'#141C24',1)}
 const center=[[400,166],[455,194],[458,283],[400,315],[342,283],[345,194]];
 polygon(c,center,'#162F40','#A0B9C9',1.8);
 const inner=[[400,189],[433,206],[433,274],[400,292],[367,274],[367,206]];
 polygon(c,inner,'#24465A','#73B0CE',1.4);
 line(c,400,179,400,301,'#678D9F',.8);line(c,350,240,450,240,'#678D9F',.8);
 c.restore();
 // Exterior coordinate marks.
 for(const [x,y] of [[36,97],[764,97],[36,385],[764,385]]){line(c,x-7,y,x+7,y,'#667681',1);line(c,x,y-7,x,y+7,'#667681',1)}
 c.restore();return p;
}
function route(c,points,color,time,reduced){c.save();c.setLineDash([9,8]);c.lineDashOffset=reduced?0:-time*22;c.strokeStyle=color;c.lineWidth=2;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore()}
function friendly(c,x,y,num){circle(c,x,y,12,SKY,'#0C2634',2);circle(c,x,y,4,null,SKY);text(c,String(num),x,y-18,WHITE,10,'center','700')}
function hostile(c,x,y,num){polygon(c,[[x,y-13],[x+13,y],[x,y+13],[x-13,y]],'#331A20',RED,2);line(c,x-4,y,x+4,y,RED,1.5);line(c,x,y-4,x,y+4,RED,1.5);text(c,String(num),x,y-18,WHITE,10,'center','700')}
export function drawBriefing(canvas,c,w,h,dpr,state,time,reduced){
 const r=layout(canvas,w,h,state),key=[canvas.width,canvas.height,canvas.id,state.phase==='call'].join(':');let entry=cache.get(canvas);
 if(!entry||entry.key!==key){const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;const context=layer.getContext('2d');context.setTransform(dpr,0,0,dpr,0,0);const t=staticMap(context,w,h,r);entry={key,layer,t};cache.set(canvas,entry)}
 c.drawImage(entry.layer,0,0,w,h);
 const {x,y,scale}=entry.t;c.save();c.translate(x,y);c.scale(scale,scale);
 const hist=state.scenario?.historical,broad=hist?.kind==='balance';
 const left=[[178,240],[305,240],[350,207],[400,240]],right=[[622,240],[495,240],[450,273],[400,240]];
 route(c,left,SKY,time,reduced);route(c,right,RED,time,reduced);
 if(!broad){
  const allied=[[185,240],[212,193],[212,288],[303,239],[294,169]],enemy=[[615,240],[588,193],[588,288],[497,241],[506,311]];
  const allies=hist?.allies??3,enemies=hist?.enemies??3;
  for(let i=0;i<allies;i++)friendly(c,...allied[i],i+1);for(let i=0;i<enemies;i++)hostile(c,...enemy[i],i+1);
 }
 const wave=reduced?0:(Math.sin(time*2)+1)/2;
 circle(c,400,240,24+wave*4,'#00AEEF77',null,1);
 polygon(c,[[400,223],[417,240],[400,257],[383,240]],'#0A1820',SKY,2);
 c.fillStyle=WHITE;c.fillRect(395,235,10,10);
 text(c,'RELAY',400,321,WHITE,13,'center','700');
 if(canvas.id!=='preview')text(c,broad?'OUTNUMBERED / AGGREGATE':(hist?hist.allies+'v'+hist.enemies+' / '+(hist.side==='defender'?'RETAKE':'HOLD'):'TRAINING FORMATION'),400,18,WHITE,12,'center','700');
 text(c,'ALLY',94,470,'#69D7FF',12,'left','700');text(c,'HOSTILE',706,470,'#FF7979',12,'right','700');
 c.restore();
}