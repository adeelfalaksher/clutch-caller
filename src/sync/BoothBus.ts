/** BroadcastChannel fast path with persisted recovery; no network. */
export type BoothSnapshot={ts:number;sentAt?:number;phase?:string;[key:string]:unknown};
const KEY='clutch-caller-live-v3';
const ACTIVE_MAX_AGE=4000;
const END_MAX_AGE=60000;
export function recoverSnapshot(value:BoothSnapshot,now=Date.now()):BoothSnapshot{
 const age=Math.max(0,now-value.ts);
 const expired=(value.phase==='end'&&age>END_MAX_AGE)||
  (value.phase!=='idle'&&value.phase!=='end'&&age>ACTIVE_MAX_AGE);
 const previousDay=new Date(now).toDateString()!==new Date(value.ts).toDateString();
 if(!expired&&!previousDay)return value;
 return {...value,phase:'idle',players:[],remaining:0,round:0,signal:undefined,demo:false,
  ...(previousDay?{leaders:[],event:undefined}:{}),ts:now};
}
export class BoothBus {
 private channel:BroadcastChannel|undefined;private persistedAt=0;
 constructor(){try{this.channel=new BroadcastChannel('c9_booth_bus_v1')}catch{/* storage fallback */}}
 publish(value:BoothSnapshot){const packet={...value,sentAt:performance.timeOrigin+performance.now()};this.channel?.postMessage(packet);
  if(!this.channel||Date.now()-this.persistedAt>800||value.phase==='end'||value.phase==='idle'){this.persistedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(packet))}catch{}}
 }
 subscribe(fn:(snapshot:BoothSnapshot)=>void){let last=-1;
  const accept=(value:BoothSnapshot)=>{if(!value||!Number.isFinite(value.ts)||!Number.isFinite(value.sentAt))return;
   if(value.sentAt!<=last)return;last=value.sentAt!;fn(recoverSnapshot(value));};
  const onMessage=(e:MessageEvent)=>accept(e.data);
  const onStorage=(e:StorageEvent)=>{if(e.key===KEY&&e.newValue)try{accept(JSON.parse(e.newValue))}catch{}};
  this.channel?.addEventListener('message',onMessage);
  window.addEventListener('storage',onStorage);
  try{const initial=localStorage.getItem(KEY);if(initial)accept(JSON.parse(initial))}catch{}
  return ()=>{this.channel?.removeEventListener('message',onMessage);window.removeEventListener('storage',onStorage)};
 }
}
