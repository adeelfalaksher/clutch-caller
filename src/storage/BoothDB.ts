/** IndexedDB transaction boundary. Local storage fallback remains in store.js. */
let connection:Promise<IDBDatabase>|undefined;
export function boothDb():Promise<IDBDatabase>{
 if(!connection)connection=new Promise((resolve,reject)=>{
  if(!('indexedDB'in window)){reject(Error('No IndexedDB'));return;}
  const request=indexedDB.open('clutch-caller',1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('scores'))request.result.createObjectStore('scores',{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('IndexedDB blocked'));
 });
 return connection;
}
