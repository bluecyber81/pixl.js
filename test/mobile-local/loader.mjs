// Import pins are release inputs. Nulls deliberately refuse unpublished packages.
const APP = "/pixl.js/test/mobile-local/app/";
const VERSION = "3.70.0-beta.2";
const HASH = "94b62f1e7d705c75e1e326e16f80cd8e9d2c68c1e3f975d6c5ec1e75a4f9e0c6";
const SIZE = 21794587;
const FILE_COUNT = 518;
const PACKAGE_SCHEMA = 3;
const WEB_SOURCE_ID = "bef69bb1e46dfcbaeeb8bb12fbfab99d7e899c9ed6a4f5ddb69517cf897c239e";
const PREVIOUS_PACKAGES = {"0287d27dae86811e72ffd409a70ff4cd13a09f36398fadb2a3596684b14ae844":"3.69.0-beta.19","0ae5d30e12e36bf0173ba21406b621466ca1debec5b60c768b43085f4346f08a":"3.69.0-beta.23.5","14b20334cc5d171b32986612dca4b1bc9eb9863c091a5820ef9be675092d4f5c":"3.69.0-beta.10","19b28aa4c1f2408f9bd4c370a176215f74e6ff039f654f3585351e2b6df0cb85":"3.69.0-beta.21","405e93c4e28c6b056cb9cb60ca46991ac5be8eaa28a888000b070eba284aec0f":"3.69.0-beta.22","47a37d1bc3c2896ede9600549fe8f9b8c40de3f9d93338e631a60a7ed93d37ed":"3.69.1-dev.2","5609cdf07df04fcf9567bba57cce2fd2309dc5d75ab3350289944110ddf1c42f":"3.69.0-beta.23.5","57389190a012dafee12ab2dc350f8d9d91d7a4a6e45d0e73254a7938cbda6d1d":"3.69.0-beta.8","5e4a4de188369d4c8e6b19eeba8f52228d6455d70f67926737507ade4a348468":"3.69.0-beta.13","638d62c4ead057e98f01657080384752f1c6bf599d2fd6363b139913a54b7c97":"3.70.0-beta.2","63de4d699a216273907d9f8b1fef840014c1424ce650b95d422aa9cd84b58623":"3.69.0-beta.7","69d1c805a410476d0f2f864579ed19495babaf6ce7f91049448149625eaee99a":"3.69.0-beta.12","7022192605543105a172f9495ca623182a433be2bc86ffaf4136df66b6f38a95":"3.70.0-beta.1","72aec9bffc16163b0a0503472516808d08e6c249bae4e9edd8613f4cce021fbb":"3.69.0-beta.18","7af09f854a14913602b45b5e6931af63b1e90579da823afaa8a57599820732c8":"3.69.0-beta.5","7f73426be5243fbe643d56e86b6be04e1e280f1476a2f32c1cb09c1b2b88097c":"3.69.0-beta.9","8287422e2e813d3e72323b645ec9202f9b161daf6bc964c60dc4958dde9e9bc4":"3.69.0-beta.15","9dacd435956fc5670a8f2af5b3114f051127956630811512f95a2baf4779b1c8":"3.69.0-beta.14","a2b9409fdd3ae77c612175fd5086d1c9c55137fa6eea676d1c2647b0d0c1b741":"3.69.0-beta.23.4","b0d2b285a857a06a211a5a4118b3281c5c7d5f56c492cf654a2dc2e4f484e75e":"3.69.0-beta.6","b846e57e39b976cae639c2558630cf7bcc77feb47c8a6773cb5e904cfbcf4286":"3.69.0-beta.17","bc1aeaf5e4893303ca474e5c3849903afa48ef40833436e4bf26d626c58e9608":"3.69.0-beta.23.8","c106a6fd1d2f4e74626f5fa33aca1a4a04befdad91bb5b9107b2e8c245372c0c":"3.69.0-beta.22","c3a9c3056c23df302b5fce6ca401a5de916ab75cbd1f078bcae4c99a07ed446b":"3.69.0-beta.20","c8e77f7066cfb54a7090e3fbd7342415b88d79eb2e6ea59c46366d3af6cbb061":"3.70.0-beta.1","cefb6f318388457c0d90d795b2571ccf9a784964c643cdba31be4906f3fd40ea":"3.70.0-beta.1","e34ce0e2e136628544bbce7a07c34331d4765e67f5cbf575a319a5401e4775a9":"3.69.0-beta.23.10","e428a4128762c9e6c989468cfed1041eedfd592c9082820be259b723a85b19cf":"3.69.0-beta.16","f14b7f94f11e273d5132f61dcc35f90a1ad80866c0f8a65de8a947ae8a843eb5":"3.69.0-beta.22.1","f7f45e76085f44e93370cc6537786d560a36321acbc25504cad23d7e385ca3ae":"3.69.0-beta.23.6","fd15b2096587c9be65b217daea6fcc63a526cd04a0176523fd2436de83e0cd93":"3.69.0-beta.23.7","fd9b0c0f2f7d78ca80b3b9fbeea5dda6717db9f32ab058280c02db6a3949ba5b":"3.69.1-dev.1","ff35bfdf16f83cd3bb7dc5d447b32dcff3bf4ad2c051073109795d26620416f6":"3.69.0-beta.23.6"};
export const packageRelease = Object.freeze({version:VERSION,sha256:HASH,bytes:SIZE,files:FILE_COUNT,schema:PACKAGE_SCHEMA,sourceId:WEB_SOURCE_ID});
export const MAX_JSON_BYTES = 32 * 1024 * 1024;
const META = 'allmiibo-mobile-local-pointer-v1';
const PREFIX = 'allmiibo-mobile-local-app-';
const LOCK = 'allmiibo-mobile-local-packages-v2';
const ORIGIN = globalThis.location?.origin;
const pointer = origin => new URL(APP + '__local_active__', origin).href;
const catalogKey = (origin,name) => new URL(APP + '__local_package__/' + encodeURIComponent(name), origin).href;
const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const validCache = name => typeof name === 'string' && /^allmiibo-mobile-local-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name);
const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const validName = name => typeof name === 'string' && name.length <= 1024 && /^[A-Za-z0-9._@+/-]+$/.test(name) && name.split('/').every(p=>p && p!=='.' && p!=='..' && !p.startsWith('__local_')) && name!=='sw.js';
const mime = name => ({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.zip':'application/zip','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'})[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream';
let localTail=Promise.resolve();
function locked(action, locks=globalThis.navigator?.locks) {
  if (typeof locks?.request==='function') return locks.request(LOCK,{mode:'exclusive'},action);
  // Without a cross-context lock, only imports are allowed; Worker deletion
  // remains unavailable. Serializing this document still prevents double clicks.
  const task=localTail.then(action,action);localTail=task.catch(()=>{});return task;
}
function pinReady(pin) { return pin && hex(pin.sha256) && Number.isSafeInteger(pin.bytes) && pin.bytes>0 && Number.isSafeInteger(pin.files) && pin.files>=2 && pin.files<=8192 && [1,2,3].includes(pin.schema) && hex(pin.sourceId); }
function packageVersion(name) {
  if (!validCache(name)) return null;
  const hash=name.slice(PREFIX.length,PREFIX.length+64);
  return hex(HASH)&&hash===HASH ? VERSION : PREVIOUS_PACKAGES[hash] || null;
}
async function inflatedText(packed) {
  const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let total=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();if(done)break;
      total+=value.byteLength;
      assert(total<=MAX_JSON_BYTES,'Paket ist zu groß (32 MiB entpackt).');
      parts.push(decoder.decode(value,{stream:true}));
    }
    parts.push(decoder.decode());return parts.join('');
  } catch(error) { try{await reader.cancel();}catch{} throw error; }
  finally { reader.releaseLock(); }
}
function base64Bytes(content) {
  assert(content && hex(content.sha256) && Number.isSafeInteger(content.bytes) && content.bytes>=0 && content.bytes<=MAX_JSON_BYTES && typeof content.data==='string','Ungültiger Paketinhalt.');
  assert(content.data.length===4*Math.ceil(content.bytes/3) && /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(content.data),'Ungültige Base64-Daten.');
  const bytes=Uint8Array.from(atob(content.data),c=>c.charCodeAt(0));
  assert(bytes.length===content.bytes,'Inhaltslänge stimmt nicht.');return bytes;
}
// A schema-3 content may carry a gzip representation. The old schema-2 path
// continues to decode ordinary base64 with the same validator and limits.
async function mobileContentBytes(row, schema) {
  if (!Object.hasOwn(row, 'encoding')) return base64Bytes(row);
  assert(schema === 3 && row.encoding === 'gzip' && Number.isSafeInteger(row.bytes) && row.bytes >= 0 && row.bytes <= MAX_JSON_BYTES && Number.isSafeInteger(row.compressedBytes) && row.compressedBytes > 0 && row.compressedBytes < row.bytes, 'Ungültige komprimierte Paketdatei.');
  const compressed = base64Bytes({...row, bytes:row.compressedBytes});
  const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const result = new Uint8Array(row.bytes);
  let length = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      assert(length + value.byteLength <= result.byteLength, 'Entpackte Datei überschreitet ihre deklarierte Länge.');
      result.set(value, length);
      length += value.byteLength;
    }
    assert(length === result.byteLength, 'Entpackte Dateilänge stimmt nicht.');
    return result;
  } catch (error) {
    try { await reader.cancel(); } catch {}
    throw error;
  } finally { reader.releaseLock(); }
}

// Pure format reader. Import authorization is checked separately against the
// static compressed-package pin before decompression or cache changes.
export async function validatePackageDocument(p,pin) {
  assert(p && [1,2,3].includes(p.schema) && p.schema===pin.schema && p.application==='allmiibo-dateimanager' && p.version===pin.version && p.base===APP && Array.isArray(p.files) && p.files.length===pin.files && p.files.length<=8192,'Falsches Handy-Paket.');
  const files=[],paths=new Set(),contentRows=new Map(),used=new Set();
  if (p.schema>=2) {
    assert(Array.isArray(p.contents)&&p.contents.length>0&&p.contents.length<=p.files.length,'Ungültige Inhaltstabelle.');
    for(const row of p.contents){assert(row&&hex(row.sha256)&&!contentRows.has(row.sha256),'Doppelter oder ungültiger Inhaltsschlüssel.');contentRows.set(row.sha256,row);}
  }
  for(const f of p.files) {
    assert(f && validName(f.path) && !paths.has(f.path) && Number.isSafeInteger(f.bytes) && f.bytes>=0 && hex(f.sha256),'Ungültige Paketdatei.');
    paths.add(f.path);files.push({path:f.path,bytes:f.bytes,sha256:f.sha256});used.add(f.sha256);
    if(p.schema===1){const existing=contentRows.get(f.sha256);assert(!existing||(existing.bytes===f.bytes&&existing.data===f.data),'Widersprüchliche gleiche Inhalte.');if(!existing)contentRows.set(f.sha256,f);}
    else assert(!Object.hasOwn(f,'data'),'Schema 2 erwartet eine getrennte Inhaltstabelle.');
    assert(contentRows.has(f.sha256)&&contentRows.get(f.sha256).bytes===f.bytes,'Fehlender oder widersprüchlicher Pfadinhalt.');
  }
  assert(paths.has('index.html')&&paths.has('release.json')&&contentRows.size===used.size,'Startdatei fehlt oder unbenutzter Inhalt vorhanden.');
  const contents=new Map();let total=0;
  for(const [hash,row] of contentRows){assert(total+row.bytes<=MAX_JSON_BYTES,'Paketinhalt zu groß.');const bytes=await mobileContentBytes(row,p.schema);total+=bytes.length;assert(total<=MAX_JSON_BYTES,'Paketinhalt zu groß.');assert(await digest(bytes)===hash,'Integritätsprüfung fehlgeschlagen.');contents.set(hash,bytes);}
  const releaseRow=files.find(f=>f.path==='release.json');
  const release=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(contents.get(releaseRow.sha256)));
  assert(release.version===pin.version&&release.base===APP&&release.webBuildIdentity?.status==='compiled'&&release.webBuildIdentity.sourceId===pin.sourceId&&release.webBuildIdentity.applicationVersion===pin.version&&release.webBuildIdentity.basePath===APP,'Buildkennung falsch.');
  return {files,contents,payloadBytes:files.reduce((sum,f)=>sum+f.bytes,0),uniquePayloadBytes:total};
}
async function cachedMatches(storage,name,files,origin) {
  if(!(await storage.has(name)))return false;
  const cache=await storage.open(name),keys=await cache.keys();
  if(keys.length!==files.length)return false;
  for(const f of files){const response=await cache.match(new URL(APP+f.path,origin).href);if(!response||response.headers.get('Content-Type')!==mime(f.path)||response.headers.get('X-Content-Type-Options')!=='nosniff')return false;const b=await response.arrayBuffer();if(b.byteLength!==f.bytes||await digest(b)!==f.sha256)return false;}
  return true;
}
async function readActiveState(storage,origin) {
  if(!(await storage.has(META)))return {name:null,known:true};
  const entry=await(await storage.open(META)).match(pointer(origin));
  if(!entry)return {name:null,known:true};
  const name=await entry.text();
  return validCache(name)?{name,known:await storage.has(name)}:{name:null,known:false};
}
async function readActive(storage,origin) { return (await readActiveState(storage,origin)).name; }
const additionalPackages = [{"bytes":6346520,"files":461,"schema":3,"sha256":"638d62c4ead057e98f01657080384752f1c6bf599d2fd6363b139913a54b7c97","sourceId":"bef69bb1e46dfcbaeeb8bb12fbfab99d7e899c9ed6a4f5ddb69517cf897c239e","version":"3.70.0-beta.2"},{"bytes":21385735,"files":514,"schema":3,"sha256":"cefb6f318388457c0d90d795b2571ccf9a784964c643cdba31be4906f3fd40ea","sourceId":"08369d1342df28f882378e8aba0e0e1c7fa684b6778402e42f23dc4aa880b426","version":"3.70.0-beta.1"},{"bytes":21121320,"files":504,"schema":2,"sha256":"47a37d1bc3c2896ede9600549fe8f9b8c40de3f9d93338e631a60a7ed93d37ed","sourceId":"9ebfa70cadba02dc12fc6ce9d003c7c55ecae7e7abe6b77284d5e0e8072c8a1e","version":"3.69.1-dev.2"}];
export async function importPackage(file,{origin=ORIGIN,storage=globalThis.caches,progress=()=>{},locks=globalThis.navigator?.locks}={}) {
  const allowed = [packageRelease, ...additionalPackages];
  assert(file && allowed.some(pin => pinReady(pin) && pin.bytes === file.size), 'Dateigröße passt nicht. Eine zum Starter gehörende Voll- oder Kompaktdatei auswählen.');
  const packed = await file.arrayBuffer();
  const hash = await digest(packed);
  const selected = allowed.find(pin => pin.sha256 === hash && pin.bytes === file.size);
  assert(selected, 'Datei beschädigt oder falscher Startpfad (SHA-256). Die aktive Version bleibt erhalten.');
  const prepared = await validatePackageDocument(JSON.parse(await inflatedText(packed)),selected);
  return locked(async()=>{
    const beforeState=await readActiveState(storage,origin),before=beforeState.name,candidates=(await storage.keys()).filter(name=>name.startsWith(PREFIX+selected.sha256+'-')&&validCache(name));
    candidates.sort((a,b)=>a===before?-1:b===before?1:a.localeCompare(b));
    let name=null,reused=false,created=false,committed=false;
    for(const candidate of candidates)if(await cachedMatches(storage,candidate,prepared.files,origin)){name=candidate;reused=true;break;}
    if(!name){name=PREFIX+selected.sha256+'-'+crypto.randomUUID();assert(!(await storage.has(name)),'Paketkennung bereits belegt. Bitte erneut versuchen.');created=true;}
    try {
      if(!reused){const cache=await storage.open(name);let done=0;for(const f of prepared.files){await cache.put(new URL(APP+f.path,origin).href,new Response(prepared.contents.get(f.sha256),{headers:{'Content-Type':mime(f.path),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}));if(++done%20===0||done===prepared.files.length)progress(done,prepared.files.length);}}
      else progress(prepared.files.length,prepared.files.length);
      const meta=await storage.open(META),key=catalogKey(origin,name);
      const previousEntry=await meta.match(key);let previous=null;try{previous=previousEntry?await previousEntry.json():null;}catch{}
      const record={schema:2,cacheName:name,published:true,package:{...selected},payloadBytes:prepared.payloadBytes,uniquePayloadBytes:prepared.uniquePayloadBytes,files:prepared.files,
        importedAt:reused&&typeof previous?.importedAt==='string'?previous.importedAt:new Date().toISOString(),
        previousActive:before===name?(validCache(previous?.previousActive)?previous.previousActive:null):before,
        rollbackKnown:before===name?previous?.rollbackKnown===true:beforeState.known};
      // Publishing the catalogue first cannot switch any live document. Its
      // predecessor remains protected by the eventual single active pointer.
      const serialized=JSON.stringify(record);
      if(JSON.stringify(previous)!==serialized)await meta.put(key,new Response(serialized,{headers:{'Content-Type':'application/json'}}));
      if(before!==name)await meta.put(pointer(origin),new Response(name));
      committed=true;return {name,version:selected.version,reused,files:prepared.files.length,payloadBytes:prepared.payloadBytes};
    } finally {
      if(created&&!committed){try{await storage.delete(name);}finally{try{if(await storage.has(META))await(await storage.open(META)).delete(catalogKey(origin,name));}catch{}}}
    }
  },locks);
}
export async function activePackage({origin=ORIGIN,storage=globalThis.caches}={}) {
  const name=await readActive(storage,origin),version=packageVersion(name);
  if(!version||!(await storage.has(name)))return false;
  const cache=await storage.open(name),response=await cache.match(new URL(APP+'release.json',origin).href);
  if(!response||!(await cache.match(new URL(APP+'index.html',origin).href)))return false;
  const release=await response.json();return release.version===version&&release.base===APP?version:false;
}
let verifiedRegistration=null,verifiedWorker=null,workerReadyTask=null;
function managementReady(worker) {
  return new Promise(resolve=>{
    const channel=new MessageChannel();let finished=false;
    const finish=ready=>{if(finished)return;finished=true;clearTimeout(timer);channel.port1.close();resolve(ready);};
    const timer=setTimeout(()=>finish(false),5000);
    channel.port1.onmessage=({data})=>finish(data?.ok===true&&data.result?.protocol===2&&Array.isArray(data.result.packages));
    channel.port1.onmessageerror=()=>finish(false);
    try{worker.postMessage({scope:'allmiibo-local-package-management',protocol:2,action:'list'},[channel.port2]);}
    catch{finish(false);}
  });
}
export async function workerReady() {
  assert(isSecureContext&&'serviceWorker'in navigator&&'caches'in globalThis,'Bitte HTTPS in Chrome verwenden.');
  const script=APP+'sw.js?v=369beta236private',expected=new URL(script,ORIGIN).href,scope=new URL(APP,ORIGIN).href;
  // Reuse only the exact worker whose management capability this page proved.
  // This also keeps an already open importer usable without network access.
  if(verifiedRegistration?.active===verifiedWorker&&verifiedWorker?.state==='activated'&&verifiedWorker.scriptURL===expected)return verifiedRegistration;
  if(workerReadyTask)return workerReadyTask;
  const task=(async()=>{
    let reg;
    try{reg=await navigator.serviceWorker.register(script,{scope:APP,updateViaCache:'none'});}
    catch{reg=await navigator.serviceWorker.getRegistration(APP);}
    assert(reg?.scope===scope,'Handy-Startseite noch nicht bereit. Bitte Seite erneut laden.');
    // register() can resolve with an older active worker at the same URL.
    // Await its update, then activation and an actual management round trip.
    // Offline reuse is permitted only after the same capability check below.
    try{await reg.update();}catch{}
    const until=Date.now()+30000;
    while(Date.now()<until){
      const worker=reg.active;
      if(!reg.installing&&!reg.waiting&&worker?.state==='activated'&&worker.scriptURL===expected&&await managementReady(worker)){
        if(reg.active===worker&&worker.state==='activated'&&!reg.installing&&!reg.waiting){
          verifiedRegistration=reg;verifiedWorker=worker;return reg;
        }
      }
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    throw new Error('Handy-Startseite noch nicht bereit. Bitte Seite erneut laden.');
  })();
  workerReadyTask=task;
  try{return await task;}finally{if(workerReadyTask===task)workerReadyTask=null;}
}
async function workerRequest(action,values={}) {
  const reg=await workerReady();return new Promise((resolve,reject)=>{
    const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(new Error('Speicherübersicht nicht erreichbar. Pakete bleiben erhalten.'));},20000);
    channel.port1.onmessage=({data})=>{clearTimeout(timer);channel.port1.close();if(data?.ok)resolve(data.result);else reject(new Error(data?.error||'Speicheraktion nicht verfügbar.'));};
    reg.active.postMessage({scope:'allmiibo-local-package-management',protocol:2,action,...values},[channel.port2]);
  });
}
export async function originStorageState(storage=globalThis.navigator?.storage) {
  const result={usage:null,quota:null,persistent:null};
  try{const estimate=await storage?.estimate?.();if(Number.isFinite(estimate?.usage))result.usage=estimate.usage;if(Number.isFinite(estimate?.quota))result.quota=estimate.quota;}catch{}
  try{if(typeof storage?.persisted==='function')result.persistent=await storage.persisted();}catch{}
  return result;
}
if(typeof document!=='undefined') {
  const status=document.getElementById('status'),file=document.getElementById('package'),open=document.getElementById('open'),storageStatus=document.getElementById('storage-status'),list=document.getElementById('packages'),refresh=document.getElementById('storage-refresh'),persist=document.getElementById('storage-persist');
  const show=text=>status.textContent=text;let busy=false;
  const bytes=value=>Number.isFinite(value)?new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(value/1048576)+' MiB':'nicht verfügbar';
  const check = async () => {
    file.disabled = true;
    try {
      await workerReady();
      const active = await activePackage();
      open.disabled = !active;
      const name = active && await readActive(caches, ORIGIN);
      const profile = name && name.startsWith(PREFIX + HASH + '-') ? 'Vollpaket' :
        name && name.startsWith(PREFIX + additionalPackages[0].sha256 + '-') ? 'Kompaktpaket' : null;
      show(!active ? 'Voll- oder Kompaktdatei auswählen.' : profile ? active + ' · ' + profile + ' ist bereit.' :
        'Früherer Paketstand ' + active + ' verfügbar. Für das Update die aktuelle Voll- oder Kompaktdatei auswählen.');
    } finally { file.disabled = busy; }
  };
  async function overview(){
    if(!storageStatus)return;refresh.disabled=true;
    try {
      const [state,packages]=await Promise.all([originStorageState(),workerRequest('list')]);
      storageStatus.textContent='Gesamte Herkunft: '+bytes(state.usage)+' von geschätzt '+bytes(state.quota)+' · Dauerhafter Speicher: '+(state.persistent===null?'unbekannt':state.persistent?'zugesagt':'nicht zugesagt')+(packages.canDelete?'':' · Sichere Bereinigung hier nicht verfügbar; Pakete bleiben erhalten.');
      list.replaceChildren();
      if(!packages.packages.length){const p=document.createElement('p');p.textContent='Noch keine lokalen Handy-Pakete.';list.append(p);}
      for(const row of packages.packages){
        const item=document.createElement('section'),title=document.createElement('h3'),details=document.createElement('p');
        title.textContent=row.version||'Nicht zugeordneter Paketstand';details.textContent=(row.payloadBytes===null?'Größe nicht vollständig erfasst':bytes(row.payloadBytes))+' · '+row.hash.slice(0,12)+'… · '+row.reason;item.append(title,details);
        if(row.removable){const button=document.createElement('button');button.type='button';button.textContent='Diesen alten Paketstand entfernen';button.disabled=busy;button.addEventListener('click',async()=>{
          if(busy||!confirm('Nur diesen unbenutzten lokalen Paketstand entfernen? '+(row.version||row.hash.slice(0,12))+'\nGespeicherte Backups, Uploadaufträge und Gerätedateien bleiben erhalten.'))return;
          busy=true;button.disabled=true;file.disabled=true;open.disabled=true;
          try{const result=await workerRequest('delete',{cacheName:row.name,expectedActive:packages.active,expectedRollback:packages.rollback});show(result.warnings?.length?'Paket entfernt. Eine alte Verwaltungszuordnung konnte noch nicht bereinigt werden.':'Alter lokaler Paketstand entfernt.');}
          catch(error){show(error.message);}finally{busy=false;file.disabled=false;try{open.disabled=!(await activePackage());}catch{open.disabled=true;}await overview();}
        });item.append(button);}
        list.append(item);
      }
    }catch(error){storageStatus.textContent=error.message;list.replaceChildren();}finally{refresh.disabled=false;}
  }
  check().catch(error=>show(error.message));
  file.addEventListener('change',async()=>{const f=file.files[0];if(!f||busy)return;busy=true;file.disabled=true;open.disabled=true;try{await workerReady();const result=await importPackage(f,{progress:(i,n)=>show(`Lokal geprüft: ${i} von ${n} Dateien`)});show(result.version!==VERSION?'Vorgängerversion '+result.version+' ist jetzt aktiv. Für das Update '+VERSION+' auswählen.':result.reused?'Dieses vollständige Paket ist bereits vorhanden und wird wiederverwendet.':'Import erfolgreich. Jetzt Dateimanager öffnen.');open.disabled=false;}catch(error){show(error.message);try{open.disabled=!(await activePackage());}catch{}}finally{busy=false;file.disabled=false;file.value='';if(document.getElementById('storage-details')?.open)await overview();}});
  open.addEventListener('click',async()=>{if(busy)return;try{await workerReady();assert(await activePackage(),'Handy-Datei zuerst auswählen.');location.href=APP;}catch(error){show(error.message);}});
  refresh?.addEventListener('click',()=>{if(!busy)void overview();});
  document.getElementById('storage-details')?.addEventListener('toggle',event=>{if(event.target.open&&!busy)void overview();});
  persist?.addEventListener('click',async()=>{if(busy)return;persist.disabled=true;try{const granted=await navigator.storage?.persist?.();storageStatus.textContent=granted?'Dauerhafter Browserspeicher wurde zugesagt.':'Der Browser hat dauerhaften Speicher nicht zugesagt. Wichtige Backups weiterhin als Datei speichern.';}catch{storageStatus.textContent='Dauerhafter Speicher konnte nicht angefragt werden.';}finally{persist.disabled=false;}});
  const diag=document.getElementById('diag');diag.textContent=`Sicherer Kontext: ${isSecureContext?'ja':'nein'} · Web Bluetooth: ${navigator.bluetooth?'verfügbar':'nicht verfügbar'} · Browserspeicher: ${'caches'in globalThis?'verfügbar':'nicht verfügbar'}`;
}
