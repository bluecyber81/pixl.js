import {activePackage,cacheKeys,offlineFirmware,publicAsset,supportedPaths} from './offline-core.mjs';
const base=new URL(self.registration.scope);
const keys=supportedPaths.includes(base.pathname)?cacheKeys(base):null;
const pointerLock=(mode,action)=>navigator.locks.request(keys.lock+'-pointer',{mode},action);
const indexFor=name=>name===''||name.endsWith('/')?name+'index.html':name;
const pendingBinding=name=>new Response(name,{headers:{'X-Pending-Navigation':String(Date.now())}});

async function serve(event, file) {
  const request=event.request;
  if(!await caches.has(keys.meta))return fetch(request);
  const meta=await caches.open(keys.meta);
  let name;
  if(request.mode==='navigate'){
    name=await pointerLock('shared',async()=>{
      const active=await activePackage(keys);
      if(!active)return null;
      if(event.resultingClientId)await meta.put(keys.client(event.resultingClientId),pendingBinding(active.name));
      return active.name;
    });
  }else if(event.clientId){
    const binding=await meta.match(keys.client(event.clientId));
    name=await binding?.text();
    if(name&&binding.headers.has('X-Pending-Navigation')&&await self.clients.get(event.clientId))
      await meta.put(keys.client(event.clientId),new Response(name));
  }else if(offlineFirmware(file)){
    // Browser-managed downloads can arrive without a page ID. These named
    // release images have immutable bytes across builds.
    name=(await activePackage(keys))?.name;
  }
  if(!name||!name.startsWith(keys.prefix+'build-'))return fetch(request);
  if(await caches.has(name)){
    const response=await (await caches.open(name)).match(new URL(file,base).href);
    if(response){
      if(event.resultingClientId&&['worker','sharedworker'].includes(request.destination))
        await meta.put(keys.client(event.resultingClientId),pendingBinding(name));
      return response;
    }
  }
  // An evicted pinned file cannot be silently replaced with a different build.
  return new Response('Offline-Datei fehlt. / Offline file missing.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain;charset=utf-8'}});
}

self.addEventListener('fetch',event=>{
  const r=event.request,url=new URL(r.url);
  if(!keys||r.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname)||
    r.headers.has('X-Allmiibo-Offline-Prepare')||r.headers.has('Range'))return;
  let file;
  try{file=indexFor(decodeURI(url.pathname.slice(base.pathname.length)))}catch{return}
  if(!publicAsset(file))return;
  const response=serve(event,file);
  event.respondWith(response);
  if(event.request.mode==='navigate'&&file==='index.html')
    event.waitUntil(response.then(async()=>{if(!await activePackage(keys))await cleanup()}).catch(()=>{}));
});

// Never claim existing tabs, replace a private worker, or reload a running app.
// Retired caches may still supply a live app, guide or module worker.
async function cleanup(){
  if(!await caches.has(keys.meta))return;
  await navigator.locks.request(keys.lock,{ifAvailable:true},async writer=>{
    if(!writer)return;
    await pointerLock('exclusive',async()=>{
      const current=await activePackage(keys),keep=new Set(current?[current.name]:[]);
      const clients=await self.clients.matchAll({includeUncontrolled:true,type:'all'});
      if(await caches.has(keys.meta)){
        const meta=await caches.open(keys.meta),live=new Set(clients.map(c=>keys.client(c.id)));
        for(const row of await meta.keys()){
          if(row.url===keys.active)continue;
          const entry=await meta.match(row);
          if(!entry)continue;
          const name=await entry.text();
          // A fresh resultingClientId may not be listed until its document commits.
          const pending=Number(entry.headers.get('X-Pending-Navigation'));
          if(live.has(row.url)||pending>0&&Date.now()-pending<60000)keep.add(name);
          else if(name!==current?.name)await meta.delete(row);
        }
      }
      for(const name of await caches.keys())if(name.startsWith(keys.prefix+'build-')&&!keep.has(name))await caches.delete(name);
    });
  });
}
self.addEventListener('message',event=>{
  const sender=event.source?.url&&new URL(event.source.url);
  if(!keys||!sender||sender.origin!==base.origin||![base.pathname,base.pathname+'index.html'].includes(sender.pathname)||
     event.data?.type!=='public-offline-cleanup'||!event.ports[0])return;
  event.waitUntil(cleanup().then(()=>event.ports[0].postMessage(true),()=>event.ports[0].postMessage(false)));
});
