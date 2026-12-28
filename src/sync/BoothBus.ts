/** BroadcastChannel fast path with persisted recovery; no network. */
export type BoothSnapshot={ts:number;sentAt?:number;[key:string]:unknown};
const KEY='clutch-caller-live-v3';
export class BoothBus {
 private channel:BroadcastChannel|undefined;private persistedAt=0;
 constructor(){try{this.channel=new BroadcastChannel('c9_booth_bus_v1')}catch{/* storage fallback */}}
 publish(value:BoothSnapshot){const packet={...value,sentAt:performance.timeOrigin+performance.now()};this.channel?.postMessage(packet);
  if(!this.channel||Date.now()-this.persistedAt>800||value.phase==='end'||value.phase==='idle'){this.persistedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(packet))}catch{}}
 }
 subscribe(fn:(snapshot:BoothSnapshot)=>void){let last=-1;
  const accept=(value:BoothSnapshot,initial=false)=>{if(!value||!Number.isFinite(value.ts)||!Number.isFinite(value.sentAt))return;if(!initial&&value.sentAt!<=last)return;last=value.sentAt!;fn(value);};
  if(this.channel)this.channel.onmessage=e=>accept(e.data);
  window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)try{accept(JSON.parse(e.newValue))}catch{}});
  try{const initial=localStorage.getItem(KEY);if(initial)accept(JSON.parse(initial),true)}catch{}
 }
}
