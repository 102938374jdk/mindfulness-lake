// 離線使用：有網路時拿最新版，沒網路時用上次存的
const NAME='mindlake-v4',FILES=['./','index.html','style.css','data.js','app.js','icon.svg','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)))});
// 同一網域還有其他網站，只清自己的快取
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mindlake-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const font=/fonts\.(googleapis|gstatic)\.com$/.test(new URL(r.url).hostname);if(!font&&!r.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(NAME);if(font){const h=await c.match(r);if(h)return h}
  try{const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r,n.clone());return n}catch(x){const h=await c.match(r,{ignoreSearch:true});if(h)return h;throw x}})())});
