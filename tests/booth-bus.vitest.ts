import {test,expect,vi} from 'vitest';
import {BoothBus,recoverSnapshot} from '../src/sync/BoothBus';
import {interpolationAlpha,visualPhase} from '../src/engine/GameLoop';
test('stale live recovery keeps today ranks but never displays old active arena',()=>{
 const ts=new Date(2026,11,29,10).getTime();
 const packet={ts,sentAt:ts,phase:'play',players:[{score:9}],signal:{slot:1},leaders:[{name:'ACE'}],remaining:900};
 expect(recoverSnapshot(packet,ts+3999)).toBe(packet);
 expect(recoverSnapshot(packet,ts+4001)).toMatchObject({phase:'idle',players:[],remaining:0,leaders:[{name:'ACE'}]});
 expect(recoverSnapshot(packet,ts+86400000)).toMatchObject({phase:'idle',players:[],leaders:[]});
 expect(recoverSnapshot({...packet,phase:'end'},ts+59999).phase).toBe('end');
 expect(recoverSnapshot({...packet,phase:'end'},ts+60001).phase).toBe('idle');
});
test('spectator subscriptions deduplicate storage/channel packets and clean up independently',()=>{
 const channel=new EventTarget(); const windowEvents=new EventTarget();
 const now=Date.now(),cached={ts:now-8000,sentAt:now-8000,phase:'play',players:[1]};
 vi.stubGlobal('window',windowEvents);vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(cached)});
 vi.stubGlobal('BroadcastChannel',class {constructor(){return channel}});
 try{
  const bus=new BoothBus(),a=vi.fn(),b=vi.fn(),offA=bus.subscribe(a),offB=bus.subscribe(b);
  expect(a.mock.calls[0][0].phase).toBe('idle');expect(b).toHaveBeenCalledTimes(1);
  const p={ts:now,sentAt:now,phase:'play',players:[]};
  channel.dispatchEvent(new MessageEvent('message',{data:p}));
  const ev=new Event('storage');Object.defineProperties(ev,{key:{value:'clutch-caller-live-v3'},newValue:{value:JSON.stringify(p)}});
  windowEvents.dispatchEvent(ev);expect(a).toHaveBeenCalledTimes(2);expect(b).toHaveBeenCalledTimes(2);
  offA();channel.dispatchEvent(new MessageEvent('message',{data:{...p,sentAt:now+1}}));
  expect(a).toHaveBeenCalledTimes(2);expect(b).toHaveBeenCalledTimes(3);offB();
 }finally{vi.unstubAllGlobals()}
});
test('interpolation is bounded and visual delta clamps to 100 milliseconds',()=>{
 expect(interpolationAlpha(100,6,1000/60)).toBeCloseTo(0);
 expect(interpolationAlpha(200,6,1000/60)).toBe(1);
 expect(interpolationAlpha(0,6,1000/60)).toBe(0);
 expect(visualPhase(.2,1000,1000)).toBeCloseTo(.3);
 expect(visualPhase(.95,1000,1000)).toBe(.9999);
});
