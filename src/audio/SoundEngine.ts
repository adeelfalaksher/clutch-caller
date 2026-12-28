/** Original short arcade effects, never a musical composition. WebAudio compressor caps peaks. */
type Cue='hit'|'miss'|'call'|'count'|'parry'|'crowd'|'warning';
export class SoundEngine {
 private context:AudioContext|undefined;
 private bus:GainNode|undefined;
 configure(enabled:boolean,loud:boolean){this.enabled=enabled;this.loud=loud;if(this.bus&&this.context)this.bus.gain.setTargetAtTime(enabled?(loud?.63:.28):0,this.context.currentTime,.012);}
 private enabled=false;private loud=false;
 private init():AudioContext{
  if(this.context)return this.context;
  const c=new AudioContext(),bus=c.createGain(),limit=c.createDynamicsCompressor();
  limit.threshold.value=-18;limit.knee.value=6;limit.ratio.value=10;limit.attack.value=.003;limit.release.value=.1;
  bus.gain.value=this.loud?.63:.28;bus.connect(limit).connect(c.destination);
  this.context=c;this.bus=bus;return c;
 }
 cue(kind:Cue='hit'){if(!this.enabled)return;try{
  const c=this.init(),bus=this.bus!;if(c.state==='suspended')void c.resume().catch(()=>{});
  const t=c.currentTime,osc=c.createOscillator(),gain=c.createGain();let from=880,to=1200,duration=.085,level=.14;
  if(kind==='count'){from=105;to=65;duration=.12;level=.18}
  if(kind==='miss'){from=170;to=70;duration=.16;level=.13}
  if(kind==='call'){from=440;to=660;duration=.12}
  if(kind==='parry'){from=1400;to=500;duration=.19}
  if(kind==='warning'){from=240;to=420;duration=.13;level=.09}
  if(kind==='crowd'){const b=c.createBuffer(1,Math.floor(c.sampleRate*.35),c.sampleRate),samples=b.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/samples.length)*.13;const source=c.createBufferSource(),filter=c.createBiquadFilter();source.buffer=b;filter.type='bandpass';filter.frequency.value=550;source.connect(filter).connect(bus);source.start(t);return;}
  osc.type=kind==='miss'||kind==='warning'?'triangle':'sine';osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.005);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+duration+.01);
 }catch{/* Browser audio may be disabled; silent gameplay remains playable. */}}
}
