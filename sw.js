const CACHE='clutch-caller-v3';const FILES=['./','./index.html','./style.css?v=3','./src/app.js?v=3','./src/core.mjs?v=3','./src/arena.js?v=3','./src/store.js?v=3','./src/grid-context.mjs?v=3'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('clutch-caller-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&FILES.some(p=>new URL(p,self.registration.scope).href===e.request.url)){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));}return r}).catch(()=>caches.match(e.request).then(r=>r||Response.error())));});
