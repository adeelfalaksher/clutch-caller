import {dayKey,rankEntries} from './core.mjs';
import {boothDb as db} from './storage/BoothDB.ts';
import {BoothBus} from './sync/BoothBus.ts';
import {summarizeSessions,updateSession} from './booth-analytics.mjs';
const VISITS='clutch-caller-sessions-v2';
const KEY='clutch-caller-ranks-v1',PREF='clutch-caller-settings-v1';
const bus=new BoothBus();
function localRead(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function localWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
async function all(){try{const d=await db();return await new Promise((resolve,reject)=>{let q=d.transaction('scores').objectStore('scores').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}catch{return localRead(KEY,[])}}
export async function saveScores(entries){const clean=entries.filter(e=>!e.demo);if(!clean.length)return;
 try{let d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('scores','readwrite');for(const row of clean)tx.objectStore('scores').put(row);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
 catch{localWrite(KEY,[...localRead(KEY,[]),...clean.map(({replay,...row})=>row)].slice(-500));}
}
export async function leaders(seedKey){return rankEntries(await all(),dayKey(),seedKey).map(({replay,...row})=>row);}
export async function today(){return(await all()).filter(e=>e.day===dayKey()&&!e.demo);}
export async function clearToday(seedKey){const ids=(await today()).filter(x=>seedKey===undefined||x.seedKey===seedKey).map(x=>x.id);try{let d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('scores','readwrite');for(const id of ids)tx.objectStore('scores').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}catch{localWrite(KEY,localRead(KEY,[]).filter(e=>!ids.includes(e.id)))}}
export function prefs(){const saved=localRead(PREF,{});return{sound:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,eventName:'C9-GDC-2027',lockSeed:true,loud:false,shake:true,...saved,attract:saved.attractOptIn===true&&saved.attract===true}}
export function setPrefs(v){localWrite(PREF,v)}
export function broadcast(v){bus.publish(v)}
export function subscribe(fn){return bus.subscribe(fn)}

export function beginSession(event,mode){const d=new Date(),id=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random();localWrite(VISITS,[...localRead(VISITS,[]),{id,day:dayKey(d),hour:d.getHours(),event,mode,status:'started'}].slice(-2000));return id;}
export function finishSession(id,status){localWrite(VISITS,updateSession(localRead(VISITS,[]),id,status));}
export function sessionSummary(event){return summarizeSessions(localRead(VISITS,[]),dayKey(),event);}

