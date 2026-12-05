// Import pins are release inputs. Nulls deliberately refuse unpublished packages.
const APP = "/pixl.js/downloads/web3.70.0-beta.2/mobile/app/";
const VERSION = "3.70.0-beta.2";
const HASH = "d0c803080efb549cacfefe84b1aaa5d9e5c3ac1e6ad1843393ebfa1aba701e7f";
const SIZE = 19079197;
const FILE_COUNT = 497;
const PACKAGE_SCHEMA = 3;
const WEB_SOURCE_ID = "79110e7970e013ade2c3271834c5ac5d62e5644ace294b0f71b1d64f8a1df018";
const PREVIOUS_PACKAGES = {"86422b7ba80fb6fc95ca9c191c1794395ddd77d1ccd7ca874a2e6de120b56636":"3.70.0-beta.2"};
export const packageRelease = Object.freeze({version:VERSION,sha256:HASH,bytes:SIZE,files:FILE_COUNT,schema:PACKAGE_SCHEMA,sourceId:WEB_SOURCE_ID});
export const MAX_JSON_BYTES = 32 * 1024 * 1024;
const META = 'allmiibo-public-mobile-1b08c5cadfa119cf-pointer-v1';
const PREFIX = 'allmiibo-public-mobile-1b08c5cadfa119cf-app-';
const LOCK = 'allmiibo-public-mobile-1b08c5cadfa119cf-packages-v2';
const ORIGIN = globalThis.location?.origin;
const pointer = origin => new URL(APP + '__local_active__', origin).href;
const catalogKey = (origin,name) => new URL(APP + '__local_package__/' + encodeURIComponent(name), origin).href;
const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const validCache = name => typeof name === 'string' && /^allmiibo-public-mobile-1b08c5cadfa119cf-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name);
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
const additionalPackages = [{"bytes":5811182,"files":448,"schema":3,"sha256":"86422b7ba80fb6fc95ca9c191c1794395ddd77d1ccd7ca874a2e6de120b56636","sourceId":"79110e7970e013ade2c3271834c5ac5d62e5644ace294b0f71b1d64f8a1df018","version":"3.70.0-beta.2"}];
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
export async function workerReady() {
  assert(isSecureContext&&'serviceWorker'in navigator&&'caches'in globalThis,'Bitte HTTPS in Chrome verwenden.');
  const script=APP+'sw.js?v=370beta1',reg=await navigator.serviceWorker.register(script,{scope:APP,updateViaCache:'none'}).catch(()=>navigator.serviceWorker.getRegistration(APP)),expected=new URL(script,ORIGIN).href;
  for(let i=0;i<100;i++){if(reg?.scope===new URL(APP,ORIGIN).href&&reg.active?.state==='activated'&&reg.active.scriptURL===expected)return reg;await new Promise(r=>setTimeout(r,150));}
  throw new Error('Browserstart noch nicht bereit. Bitte Seite erneut laden.');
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
