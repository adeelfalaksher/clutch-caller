import {dayKey,rankEntries} from './core.mjs?v=4';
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
 catch{localWrite(KEY,[...localRead(KEY,[]),...clean].slice(-500));}
}
export async function leaders(){return rankEntries(await all());}
export async function today(){return(await all()).filter(e=>e.day===dayKey()&&!e.demo);}
export async function clearToday(){const ids=(await today()).map(x=>x.id);try{let d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('scores','readwrite');for(const id of ids)tx.objectStore('scores').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}catch{localWrite(KEY,localRead(KEY,[]).filter(e=>e.day!==dayKey()))}}
export function prefs(){return{sound:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,attract:true,...localRead(PREF,{})}}
export function setPrefs(v){localWrite(PREF,v)}
export function broadcast(v){if(channel)channel.postMessage(v);localWrite(SNAP,v)}
export function subscribe(fn){if(channel)channel.onmessage=e=>fn(e.data);window.addEventListener('storage',e=>{if(e.key===SNAP){try{fn(JSON.parse(e.newValue))}catch{}}});const first=localRead(SNAP,null);if(first)fn(first);}
