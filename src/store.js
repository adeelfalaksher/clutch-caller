import {dayKey,rankEntries} from './core.mjs';
import {summarizeSessions,updateSession} from './booth-analytics.mjs';
const VISITS='clutch-caller-sessions-v2';
const KEY='clutch-caller-ranks-v1',PREF='clutch-caller-settings-v1',SNAP='clutch-caller-live-v1';
let channel;try{channel=new BroadcastChannel('clutch-caller-arena-v1')}catch{}
let dbPromise;
function db(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  if(!('indexedDB'in window)){reject(Error('No IndexedDB'));return;}
  const req=indexedDB.open('clutch-caller',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('scores',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });return dbPromise;
}
function localRead(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function localWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
async function all(){try{const d=await db();return await new Promise((resolve,reject)=>{let q=d.transaction('scores').objectStore('scores').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}catch{return localRead(KEY,[])}}
export async function saveScores(entries){const clean=entries.filter(e=>!e.demo);if(!clean.length)return;
 try{let d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('scores','readwrite');for(const row of clean)tx.objectStore('scores').put(row);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
 catch{localWrite(KEY,[...localRead(KEY,[]),...clean.map(({replay,...row})=>row)].slice(-500));}
}
export async function leaders(seedKey){return rankEntries(await all(),dayKey(),seedKey).map(({replay,...row})=>row);}
export async function today(){return(await all()).filter(e=>e.day===dayKey()&&!e.demo);}
export async function clearToday(){const ids=(await today()).map(x=>x.id);try{let d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('scores','readwrite');for(const id of ids)tx.objectStore('scores').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}catch{localWrite(KEY,localRead(KEY,[]).filter(e=>e.day!==dayKey()))}}
export function prefs(){return{sound:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,attract:true,eventName:'DAILY-CLUTCH',lockSeed:true,loud:false,...localRead(PREF,{})}}
export function setPrefs(v){localWrite(PREF,v)}
export function broadcast(v){if(channel)channel.postMessage(v);localWrite(SNAP,v)}
export function subscribe(fn){if(channel)channel.onmessage=e=>fn(e.data);window.addEventListener('storage',e=>{if(e.key===SNAP){try{fn(JSON.parse(e.newValue))}catch{}}});const first=localRead(SNAP,null);if(first)fn(first);}

export function beginSession(event,mode){const d=new Date(),id=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random();localWrite(VISITS,[...localRead(VISITS,[]),{id,day:dayKey(d),hour:d.getHours(),event,mode,status:'started'}].slice(-2000));return id;}
export function finishSession(id,status){localWrite(VISITS,updateSession(localRead(VISITS,[]),id,status));}
export function sessionSummary(event){return summarizeSessions(localRead(VISITS,[]),dayKey(),event);}
