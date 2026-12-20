const V='dapter-10',F=['./','app.css','app.js','latin.woff2','cyrillic.woff2','cyrillic-ext.woff2','caveat-latin.woff2','caveat-cyrillic.woff2','caveat-cyrillic-ext.woff2','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dapter-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* алдымен желіден жаңасы, желі болмаса сақталғаны */
addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.url.endsWith('v.txt')||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
