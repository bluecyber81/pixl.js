import {activePackage,cacheKeys,digestHex,manifestName,verifyManifest} from '../../public/offline-core.mjs';
const request = signal=>({credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,headers:{'X-Allmiibo-Offline-Prepare':'1'}});
export async function fetchManifest(base,signal){
  const res=await fetch(new URL(manifestName,base),request(signal));
  if(!res.ok)throw new Error('network');
  return verifyManifest(await res.json(),base);
}
async function registration(base, create){
  const url=new URL('offline-worker.mjs',base).href;
  let reg=await navigator.serviceWorker.getRegistration(base);
  if(reg?.scope!==base)reg=null;
  if(reg&&[reg.installing,reg.waiting,reg.active].some(worker=>worker&&worker.scriptURL!==url))throw new Error('scope');
  if(!reg&&create)reg=await navigator.serviceWorker.register(url,{type:'module',scope:base,updateViaCache:'none'});
  if(!reg||reg.active?.state==='activated')return reg;
  const worker=reg.installing||reg.waiting||reg.active;
  if(!worker||!create)return null;
  await new Promise((resolve,reject)=>{
    const done=()=>{clearTimeout(timer);worker.removeEventListener('statechange',changed)};
    const changed=()=>{
      if(worker.state==='activated'){done();resolve()}
      else if(worker.state==='redundant'){done();reject(new Error('worker'))}
    };
    const timer=setTimeout(()=>{done();reject(new Error('worker'))},20000);
    worker.addEventListener('statechange',changed);changed();
  });
  return reg;
}
export async function offlineStatus(base){
  const keys=cacheKeys(base);
  const pkg=await activePackage(keys);
  if(!pkg)return null;
  if(!(await registration(base,false))?.active)throw new Error('incomplete');
  const files=await (await caches.open(pkg.name)).keys();
  if(files.length!==pkg.count)throw new Error('incomplete');
  return pkg;
}
async function prune(reg){
  if(!reg?.active)return;
  const channel=new MessageChannel();
  const timer=setTimeout(()=>channel.port1.close(),5000);
  channel.port1.onmessage=()=>{clearTimeout(timer);channel.port1.close()};
  reg.active.postMessage({type:'public-offline-cleanup'},[channel.port2]);
}
function idleCommit(keys,action){
  return navigator.locks.request(keys.lock+'-activity',{ifAvailable:true},lock=>{
    if(!lock)throw new Error('busy');
    return navigator.locks.request(keys.lock+'-pointer',action);
  });
}
export async function prepareOffline(base, expected, signal, progress, blocked){
  const keys=cacheKeys(base);
  let reg;
  const result=await navigator.locks.request(keys.lock,{ifAvailable:true},async lock=>{
    if(!lock||blocked())throw new Error('busy');
    const manifest=await fetchManifest(base,signal);
    if(manifest.sourceId!==expected)throw new Error('changed');
    reg=await registration(base,true);
    signal.throwIfAborted();
    const name=keys.prefix+'build-'+manifest.sourceId+'-'+crypto.randomUUID();
    const cache=await caches.open(name);
    let next=0,done=0,bytes=0;
    const controller=new AbortController(),cancel=()=>controller.abort();
    signal.addEventListener('abort',cancel,{once:true});
    if(signal.aborted)cancel();
    try{
      const pump=async()=>{
        while(next<manifest.files.length){
          controller.signal.throwIfAborted();
          const item=manifest.files[next++],url=new URL(item.path,base).href;
          const response=await fetch(url,request(controller.signal));
          if(!response.ok)throw new Error('network');
          const body=await response.arrayBuffer();
          if(body.byteLength!==item.bytes||await digestHex(body)!==item.sha256)throw new Error('integrity');
          if(item.path==='web-build-identity.json'){
            const identity=JSON.parse(new TextDecoder().decode(body));
            if(identity.sourceId!==manifest.sourceId||identity.applicationVersion!==manifest.version||identity.basePath!==manifest.basePath)throw new Error('integrity');
          }
          // Store only verified bytes and representation type; request-specific headers stay out of storage.
          await cache.put(url,new Response(body,{headers:{'Content-Type':response.headers.get('Content-Type')||'application/octet-stream'}}));
          progress({done:++done,total:manifest.files.length,bytes:bytes+=item.bytes});
        }
      };
      let failure;
      await Promise.all(Array.from({length:6},()=>pump().catch(error=>{if(!failure)failure=error;cancel()})));
      if(failure)throw failure;
      signal.throwIfAborted();
      const record={name,version:manifest.version,sourceId:manifest.sourceId,bytes:manifest.bytes,count:manifest.files.length};
      await idleCommit(keys,async()=>{
        signal.throwIfAborted();
        if(blocked())throw new Error('busy');
        await (await caches.open(keys.meta)).put(keys.active,new Response(JSON.stringify(record)));
      });
      return record;
    }catch(error){await caches.delete(name);throw error}
    finally{signal.removeEventListener('abort',cancel)}
  });
  await prune(reg);
  return result;
}
export async function disableOffline(base,blocked){
  const keys=cacheKeys(base);
  await navigator.locks.request(keys.lock,{ifAvailable:true},async lock=>{
    if(!lock||blocked())throw new Error('busy');
    await idleCommit(keys,async()=>{
      if(await caches.has(keys.meta))await (await caches.open(keys.meta)).delete(keys.active);
    });
  });
  await prune(await registration(base,false));
}
