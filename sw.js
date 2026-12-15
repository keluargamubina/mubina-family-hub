const CACHE='mubina-public-v1';
const PUBLIC=['./thumbnail.png','./mubina-header.webp','./favicon.svg','./manifest.webmanifest','./offline.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PUBLIC)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mubina-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match(new URL('./offline.html',self.registration.scope).href)));return;}
if(PUBLIC.some(p=>new URL(p,self.registration.scope).href===u.href)){e.respondWith(caches.match(r).then(c=>c||fetch(r)));}});
