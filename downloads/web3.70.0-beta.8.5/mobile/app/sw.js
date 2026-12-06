// A document and its module Workers retain their own package. Publication and
// explicit cleanup share a Web Lock with the importer; no automatic deletion.
const root = new URL(self.registration.scope);
const META = 'allmiibo-public-mobile-0a735ba118d27596-pointer-v1';
const CLIENTS = 'allmiibo-public-mobile-0a735ba118d27596-clients-v1';
const LOCK = 'allmiibo-public-mobile-0a735ba118d27596-packages-v2';
const PREFIX = 'allmiibo-public-mobile-0a735ba118d27596-app-';
const validCache = name => typeof name==='string' && /^allmiibo-public-mobile-0a735ba118d27596-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name);
const clientKey = id => new URL('__local_client__/' + encodeURIComponent(id), root).href;
const clientInfoKey = id => new URL('__local_client_info__/' + encodeURIComponent(id), root).href;
const packageKey = name => new URL('__local_package__/' + encodeURIComponent(name),root).href;
const activeKey = new URL('__local_active__',root).href;
const locks = () => globalThis.navigator?.locks;
const locked = action => typeof locks()?.request==='function' ? locks().request(LOCK,{mode:'exclusive'},action) : Promise.resolve().then(action);
const text = (message,status=503) => new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const missing = () => text('Handy-Datei fehlt. Öffne die Allmiibo-Handy-Startseite erneut. / Local package missing. Reopen the Allmiibo phone start page.');
const unbound = () => text('Dieser ältere Tab hat noch keine feste Paketbindung. Dateimanager nach dem laufenden Vorgang einmal neu laden. / This older tab has no package binding. Reload after the current operation.',409);
async function readJson(response,limit=2*1024*1024) {
  if(!response)return null;try{const bytes=await response.arrayBuffer();if(bytes.byteLength>limit)return null;return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return null;}
}
async function catalog(meta,name) {
  const value=await readJson(await meta.match(packageKey(name)));
  return value?.schema===2 && value.cacheName===name && value.published===true && value.package?.sha256===name.slice(PREFIX.length,PREFIX.length+64) &&
    typeof value.package.version==='string' && Number.isSafeInteger(value.payloadBytes) && value.payloadBytes>=0 &&
    (value.previousActive===null||validCache(value.previousActive)&&value.previousActive!==name) ? value : null;
}
async function packageSnapshot() {
  const meta=await caches.open(META),marker=await meta.match(activeKey),activeText=marker?await marker.text():null;
  const active=validCache(activeText)?activeText:null,activeRecord=active?await catalog(meta,active):null;
  const rollback=activeRecord?.previousActive??null;
  const blocking=[];
  if(typeof locks()?.request!=='function')blocking.push('shared-lock-unavailable');
  if(typeof self.clients.matchAll!=='function'||typeof self.clients.get!=='function')blocking.push('client-enumeration-unavailable');
  if(!activeRecord||activeRecord.rollbackKnown!==true)blocking.push('rollback-not-confirmed');
  let clients=[];
  if(!blocking.includes('client-enumeration-unavailable'))try{clients=await self.clients.matchAll({type:'all',includeUncontrolled:true});}catch{blocking.push('client-enumeration-failed');}
  const live=new Map(clients.map(client=>[client.id,client])),bindings=await caches.open(CLIENTS),bound=new Map(),unknownPins=new Set();
  const pinPrefix=new URL('__local_client__/',root).href;
  for(const key of await bindings.keys()) {
    const url=typeof key==='string'?key:key.url;if(!url.startsWith(pinPrefix))continue;
    let id;try{id=decodeURIComponent(url.slice(pinPrefix.length));}catch{blocking.push('invalid-client-binding');continue;}
    const response=await bindings.match(url),name=response?await response.text():null;
    if(!validCache(name)){blocking.push('invalid-client-binding');continue;}
    bound.set(id,name);
    if(!live.has(id)&&typeof self.clients.get==='function')try{const client=await self.clients.get(id);if(client)live.set(id,client);}catch{blocking.push('client-lookup-failed');}
    const info=await readJson(await bindings.match(clientInfoKey(id)),4096);
    // Old Workers did not record client kinds. A stale-looking legacy pin may
    // be a Worker the current browser cannot enumerate: keep its package.
    if(!live.has(id)&&!(info?.schema===2&&info.cacheName===name&&['window','worker','sharedworker'].includes(info.kind)))unknownPins.add(name);
  }
  for(const client of live.values()) {
    if(typeof client.url!=='string'||!client.url){blocking.push('unknown-live-client');continue;}
    if(client.url.startsWith(root.href)&&!bound.has(client.id))blocking.push('unbound-live-application-client');
  }
  const livePackages=new Set([...live.keys()].map(id=>bound.get(id)).filter(Boolean));
  const packages=[];
  for(const name of (await caches.keys()).filter(validCache).sort()) {
    const record=await catalog(meta,name),cache=await caches.open(name),release=await readJson(await cache.match(new URL('release.json',root).href));
    const version=typeof release?.version==='string'&&release.base===root.pathname?release.version:null;
    const managed=!!record&&record.package.version===version;
    let reason='Unbenutzter, vollständig importierter Paketstand',removable=true;
    if(name===active){reason='Aktiver Paketstand';removable=false;}
    else if(name===rollback){reason='Vorheriger Stand bleibt als Rückfall erhalten';removable=false;}
    else if(livePackages.has(name)){reason='In einem offenen Fenster oder Worker verwendet';removable=false;}
    else if(unknownPins.has(name)){reason='Ältere Sitzungszuordnung nicht sicher auflösbar; bleibt erhalten';removable=false;}
    else if(!managed){reason='Älterer oder nicht vollständig zugeordneter Stand; bleibt erhalten';removable=false;}
    else if(blocking.length){reason='Nutzung oder Rückfallstand nicht sicher bestimmbar; bleibt erhalten';removable=false;}
    packages.push({name,hash:name.slice(PREFIX.length,PREFIX.length+64),version,payloadBytes:managed?record.payloadBytes:null,
      importedAt:managed?record.importedAt:null,removable,reason});
  }
  return {protocol:2,active,rollback,canDelete:blocking.length===0,blockingReasons:[...new Set(blocking)],packages};
}
async function deletePackage(request) {
  if(!validCache(request.cacheName))throw new Error('Ungültiger Paketstand.');
  // Re-evaluate under the same exclusive lock as document pinning and import.
  const state=await packageSnapshot(),entry=state.packages.find(row=>row.name===request.cacheName);
  if(request.expectedActive!==state.active||request.expectedRollback!==state.rollback)throw new Error('Der aktive Stand hat sich geändert. Übersicht erneut laden.');
  if(!state.canDelete||!entry?.removable)throw new Error('Dieser Paketstand wird verwendet oder ist nicht sicher freigegeben. Er bleibt erhalten.');
  const deleted=await caches.delete(entry.name);
  if(!deleted)throw new Error('Der Paketstand wurde inzwischen entfernt. Übersicht erneut laden.');
  const warnings=[];
  try{await(await caches.open(META)).delete(packageKey(entry.name));}catch{warnings.push('catalogue-cleanup-pending');}
  try {
    const bindings=await caches.open(CLIENTS),prefix=new URL('__local_client__/',root).href;
    for(const key of await bindings.keys()){
      const url=typeof key==='string'?key:key.url;if(!url.startsWith(prefix))continue;
      const response=await bindings.match(url);if(!response||await response.text()!==entry.name)continue;
      const id=decodeURIComponent(url.slice(prefix.length));await bindings.delete(url);await bindings.delete(clientInfoKey(id));
    }
  }catch{warnings.push('closed-client-metadata-retained');}
  return {deleted:true,name:entry.name,warnings};
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
  const request=event.data,port=event.ports?.[0];
  if(!port||request?.scope!=='allmiibo-local-package-management'||request.protocol!==2)return;
  let allowed=false;
  try{const source=new URL(event.source?.url),starter=new URL('../',root);allowed=source.origin===root.origin&&[starter.pathname,starter.pathname+'index.html'].includes(source.pathname);}catch{}
  if(!allowed){port.postMessage({ok:false,error:'Speicherverwaltung nur über die Handy-Startseite.'});return;}
  event.waitUntil(locked(async()=>{
    try{const result=request.action==='list'?await packageSnapshot():request.action==='delete'?await deletePackage(request):null;if(!result)throw new Error('Unbekannte Speicheraktion.');port.postMessage({ok:true,result});}
    catch(error){port.postMessage({ok:false,error:String(error?.message||error)});}
  }));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  event.respondWith(locked(async()=>{
    if(event.request.method!=='GET'&&event.request.method!=='HEAD')return text('',405);
    url.search='';url.hash='';if(url.pathname.endsWith('/'))url.pathname+='index.html';
    if(url.pathname.slice(root.pathname.length).split('/').some(part=>part.startsWith('__local_')))return missing();
    const navigation=event.request.mode==='navigate',worker=['worker','sharedworker'].includes(event.request.destination);
    const id=navigation?event.resultingClientId:event.clientId;if(!id)return unbound();
    const bindings=await caches.open(CLIENTS);let name;
    if(navigation){const marker=await(await caches.open(META)).match(activeKey);name=marker?await marker.text():'';}
    else{const entry=await bindings.match(clientKey(id));if(!entry)return unbound();name=await entry.text();}
    if(!validCache(name)||!(await caches.has(name)))return missing();
    const match=await(await caches.open(name)).match(url.href);if(!match)return missing();
    if(navigation){await bindings.put(clientKey(id),new Response(name));await bindings.put(clientInfoKey(id),new Response(JSON.stringify({schema:2,cacheName:name,kind:'window'})));}
    if(worker&&event.resultingClientId){await bindings.put(clientKey(event.resultingClientId),new Response(name));await bindings.put(clientInfoKey(event.resultingClientId),new Response(JSON.stringify({schema:2,cacheName:name,kind:event.request.destination,parentId:event.clientId})));}
    return event.request.method==='HEAD'?new Response(null,{headers:match.headers}):match;
  }).catch(()=>text('Lokaler Browserspeicher nicht verfügbar. / Local browser storage is unavailable.')));
});
