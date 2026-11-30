const root=new URL(self.registration.scope), meta='allmiibo-mobile-local-pointer-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  e.respondWith((async()=>{
    const missing=()=>new Response('Handy-Datei fehlt. Öffne die Allmiibo-Handy-Startseite erneut.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    if(e.request.method!=='GET'&&e.request.method!=='HEAD')return new Response('',{status:405});
    const marker=await (await caches.open(meta)).match(new URL('__local_active__',root).href);
    if(!marker)return missing();
    const name=await marker.text();
    if(!/^allmiibo-mobile-local-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name)||!(await caches.has(name)))return missing();
    url.search='';url.hash='';if(url.pathname.endsWith('/'))url.pathname+='index.html';
    const match=await (await caches.open(name)).match(url.href);
    if(!match)return missing();
    return e.request.method==='HEAD'?new Response(null,{headers:match.headers}):match;
  })().catch(()=>new Response('Lokaler Browserspeicher nicht verfügbar.',{status:503})));
});
