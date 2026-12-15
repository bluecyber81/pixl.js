const english = typeof document !== 'undefined' && new URL(location.href).searchParams.get('lang') === 'en';
const labels = {"Öffentliche Handy-Pakete":"Public mobile packages","Vollpaket herunterladen":"Download full package","Kompaktpaket herunterladen":"Download compact package","Die gewünschte Datei auswählen. Für ältere Firmware im Kompaktprofil kannst du jederzeit das Vollpaket importieren. Speichere die anschließend geöffnete Anwendung als Lesezeichen für den Offlinebetrieb.":"Select your download. For older firmware, import the full package at any time. Bookmark the opened application for offline use.","Handy-Datei auswählen":"Select mobile package","Dateimanager öffnen":"Open file manager","Browser wird geprüft…":"Checking browser…","Lokale Pakete und Browserspeicher":"Local packages and browser storage","Die Gesamtschätzung umfasst alle Daten dieser Herkunft, auch Backups, Uploadaufträge und andere Seiten. Paketgrößen sind Nutzdaten und keine genaue Belegung auf dem Datenträger.":"The estimate includes all data for this site, including backups and upload jobs. Package sizes describe their contents. Actual disk use can differ.","Übersicht aktualisieren":"Refresh storage overview","Dauerhaften Browserspeicher anfragen":"Request persistent storage","Übersicht beim Öffnen lesen.":"Open to check storage.","Aktiver Stand, vorheriger Rückfallstand und Pakete offener Fenster oder Worker bleiben geschützt. Bei unklarer Zuordnung wird nichts entfernt. Die Bereinigung betrifft nur ausdrücklich ausgewählte lokale Anwendungspakete; gespeicherte Backups, Uploadaufträge und Gerätedateien bleiben erhalten.":"The active version, previous rollback version and packages in use stay protected. Only selected, unused application packages can be removed. Backups, upload jobs and device files are preserved.","Eine Zusage für dauerhaften Browserspeicher ersetzt keine heruntergeladene Sicherung. Gelöschte Websitedaten oder ein neues Browserprofil können weiterhin eine erneute Einfuhr erfordern.":"Keep a downloaded backup. Clearing site data or using a new browser profile can require importing the package again.","Vollpaket":"Full package","Kompaktpaket":"Compact package","Voll- oder Kompaktdatei auswählen.":"Select a full or compact package."," ist bereit.":" is ready.","Früherer Paketstand ":"Previous package "," verfügbar. Für das Update die aktuelle Voll- oder Kompaktdatei auswählen.":" is available. Select a current full or compact package to update.","Bitte HTTPS in Chrome verwenden.":"Open an HTTPS address in Chrome.","Browserstart noch nicht bereit. Bitte Seite erneut laden.":"The browser is still starting. Reload this page.","Speicherübersicht nicht erreichbar. Pakete bleiben erhalten.":"Storage information is unavailable. Your packages are preserved.","Speicheraktion nicht verfügbar.":"Storage action unavailable.","Gesamte Herkunft: ":"Site storage: "," von geschätzt ":" of approximately "," · Dauerhafter Speicher: ":" · Persistent storage: ","unbekannt":"unknown","zugesagt":"granted","nicht zugesagt":"not granted","nicht verfügbar":"unavailable"," · Sichere Bereinigung hier nicht verfügbar; Pakete bleiben erhalten.":" · Cleanup is unavailable. Your packages are preserved.","Noch keine lokalen Handy-Pakete.":"No local mobile packages yet.","Nicht zugeordneter Paketstand":"Unidentified package version","Größe nicht vollständig erfasst":"Size unavailable","Diesen alten Paketstand entfernen":"Remove this old package","Nur diesen unbenutzten lokalen Paketstand entfernen? ":"Remove this unused local package? ","\\nGespeicherte Backups, Uploadaufträge und Gerätedateien bleiben erhalten.":"\nBackups, upload jobs and device files will be preserved.","Paket entfernt. Eine alte Verwaltungszuordnung konnte noch nicht bereinigt werden.":"Package removed. Some old storage records are still present.","Alter lokaler Paketstand entfernt.":"Old local package removed.","Vorgängerversion ":"Previous version "," ist jetzt aktiv. Für das Update ":" is active. To update, select "," auswählen.":".","Dieses vollständige Paket ist bereits vorhanden und wird wiederverwendet.":"This verified package is already stored and will be reused.","Import erfolgreich. Jetzt Dateimanager öffnen.":"Import complete. Open the file manager.","Handy-Datei zuerst auswählen.":"Select a mobile package first.","Dauerhafter Browserspeicher wurde zugesagt.":"Persistent storage was granted.","Der Browser hat dauerhaften Speicher nicht zugesagt. Wichtige Backups weiterhin als Datei speichern.":"Persistent storage was not granted. Save important backups as files.","Dauerhafter Speicher konnte nicht angefragt werden.":"The browser could not request persistent storage.","Paket ist zu groß (32 MiB entpackt).":"Package exceeds the 32 MiB decompression limit.","Ungültiger Paketinhalt.":"Invalid package contents.","Ungültige Base64-Daten.":"Invalid Base64 data.","Inhaltslänge stimmt nicht.":"Content length mismatch.","Ungültige komprimierte Paketdatei.":"Invalid compressed content.","Entpackte Datei überschreitet ihre deklarierte Länge.":"Decompressed file exceeds its stated length.","Entpackte Dateilänge stimmt nicht.":"Decompressed file length mismatch.","Falsches Handy-Paket.":"Unexpected mobile package.","Ungültige Inhaltstabelle.":"Invalid contents table.","Doppelter oder ungültiger Inhaltsschlüssel.":"Duplicate or invalid content key.","Ungültige Paketdatei.":"Invalid package file.","Widersprüchliche gleiche Inhalte.":"Conflicting duplicate contents.","Schema 2 erwartet eine getrennte Inhaltstabelle.":"Schema 2 requires a separate contents table.","Fehlender oder widersprüchlicher Pfadinhalt.":"Missing or conflicting file content.","Startdatei fehlt oder unbenutzter Inhalt vorhanden.":"The start file is missing or the package contains unused content.","Paketinhalt zu groß.":"Package contents exceed the size limit.","Integritätsprüfung fehlgeschlagen.":"File integrity check failed.","Buildkennung falsch.":"Wrong build identity.","Dateigröße passt nicht. Eine zum Starter gehörende Voll- oder Kompaktdatei auswählen.":"File size mismatch. Select a full or compact download for this installer.","Datei beschädigt oder falscher Startpfad (SHA-256). Die aktive Version bleibt erhalten.":"Damaged file or wrong installer (SHA-256). The active version is preserved.","Paketkennung bereits belegt. Bitte erneut versuchen.":"Package identifier already exists. Try again.","Unbenutzter, vollständig importierter Paketstand":"Unused, fully imported package","Aktiver Paketstand":"Active package","Vorheriger Stand bleibt als Rückfall erhalten":"Previous version kept for rollback","In einem offenen Fenster oder Worker verwendet":"In use in an open window or worker","Ältere Sitzungszuordnung nicht sicher auflösbar; bleibt erhalten":"Kept because an older session could still use it","Älterer oder nicht vollständig zugeordneter Stand; bleibt erhalten":"Older or unidentified package, kept","Nutzung oder Rückfallstand nicht sicher bestimmbar; bleibt erhalten":"Kept because usage or rollback is uncertain","Ungültiger Paketstand.":"Invalid package.","Der aktive Stand hat sich geändert. Übersicht erneut laden.":"The active package changed. Refresh the overview.","Dieser Paketstand wird verwendet oder ist nicht sicher freigegeben. Er bleibt erhalten.":"This package is in use or its status is uncertain. It will be kept.","Der Paketstand wurde inzwischen entfernt. Übersicht erneut laden.":"This package was already removed. Refresh the overview.","Speicherverwaltung nur über die Handy-Startseite.":"Open the mobile installer to manage storage.","Unbekannte Speicheraktion.":"Unknown storage action."};
function tr(label) { return english && Object.hasOwn(labels, label) ? labels[label] : label; }
if (english) {
  document.documentElement.lang = 'en';
  document.title = tr(document.title);
  for (const link of document.querySelectorAll('a[href^="../../../guide/index.html#"]'))
    link.href=link.href.replace('/guide/index.html#','/guide/en.html#');
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const label = node.nodeValue.trim();
    if (Object.hasOwn(labels, label)) node.nodeValue = node.nodeValue.replace(label, tr(label));
  }
  for (const element of document.querySelectorAll('[data-en]')) element.textContent = element.dataset.en;
}
// Import pins are release inputs. Nulls deliberately refuse unpublished packages.
const APP = "/pixl.js/downloads/web3.70.3-beta.1/mobile/app/";
const VERSION = "3.70.3-beta.1";
const HASH = "618ca5662e60bb379c5202e69ce70fb3e630a84fc53590d2a5ca53b11d6419dd";
const SIZE = 21826027;
const FILE_COUNT = 570;
const PACKAGE_SCHEMA = 3;
const WEB_SOURCE_ID = "9b613757d7827cbbb950e6ec9bb2c4d2ef84ee1862476140dedcc2a537c83fcf";
const PREVIOUS_PACKAGES = {"27d7a181bf698d91ffeb952ed2784c442f936edf9add0dee7d6b25c82a3f6eda":"3.70.3-beta.1"};
export const packageRelease = Object.freeze({version:VERSION,sha256:HASH,bytes:SIZE,files:FILE_COUNT,schema:PACKAGE_SCHEMA,sourceId:WEB_SOURCE_ID});
export const MAX_JSON_BYTES = 32 * 1024 * 1024;
const META = 'allmiibo-public-mobile-c0662e6ed0755839-pointer-v1';
const PREFIX = 'allmiibo-public-mobile-c0662e6ed0755839-app-';
const LOCK = 'allmiibo-public-mobile-c0662e6ed0755839-packages-v2';
const ORIGIN = globalThis.location?.origin;
const pointer = origin => new URL(APP + '__local_active__', origin).href;
const catalogKey = (origin,name) => new URL(APP + '__local_package__/' + encodeURIComponent(name), origin).href;
const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const validCache = name => typeof name === 'string' && /^allmiibo-public-mobile-c0662e6ed0755839-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name);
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
      assert(total<=MAX_JSON_BYTES,tr('Paket ist zu groß (32 MiB entpackt).'));
      parts.push(decoder.decode(value,{stream:true}));
    }
    parts.push(decoder.decode());return parts.join('');
  } catch(error) { try{await reader.cancel();}catch{} throw error; }
  finally { reader.releaseLock(); }
}
function base64Bytes(content) {
  assert(content && hex(content.sha256) && Number.isSafeInteger(content.bytes) && content.bytes>=0 && content.bytes<=MAX_JSON_BYTES && typeof content.data==='string',tr('Ungültiger Paketinhalt.'));
  assert(content.data.length===4*Math.ceil(content.bytes/3) && /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(content.data),tr('Ungültige Base64-Daten.'));
  const bytes=Uint8Array.from(atob(content.data),c=>c.charCodeAt(0));
  assert(bytes.length===content.bytes,tr('Inhaltslänge stimmt nicht.'));return bytes;
}
// A schema-3 content may carry a gzip representation. The old schema-2 path
// continues to decode ordinary base64 with the same validator and limits.
async function mobileContentBytes(row, schema) {
  if (!Object.hasOwn(row, 'encoding')) return base64Bytes(row);
  assert(schema === 3 && row.encoding === 'gzip' && Number.isSafeInteger(row.bytes) && row.bytes >= 0 && row.bytes <= MAX_JSON_BYTES && Number.isSafeInteger(row.compressedBytes) && row.compressedBytes > 0 && row.compressedBytes < row.bytes, tr('Ungültige komprimierte Paketdatei.'));
  const compressed = base64Bytes({...row, bytes:row.compressedBytes});
  const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const result = new Uint8Array(row.bytes);
  let length = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      assert(length + value.byteLength <= result.byteLength, tr('Entpackte Datei überschreitet ihre deklarierte Länge.'));
      result.set(value, length);
      length += value.byteLength;
    }
    assert(length === result.byteLength, tr('Entpackte Dateilänge stimmt nicht.'));
    return result;
  } catch (error) {
    try { await reader.cancel(); } catch {}
    throw error;
  } finally { reader.releaseLock(); }
}

// Pure format reader. Import authorization is checked separately against the
// static compressed-package pin before decompression or cache changes.
export async function validatePackageDocument(p,pin) {
  assert(p && [1,2,3].includes(p.schema) && p.schema===pin.schema && p.application==='allmiibo-dateimanager' && p.version===pin.version && p.base===APP && Array.isArray(p.files) && p.files.length===pin.files && p.files.length<=8192,tr('Falsches Handy-Paket.'));
  const files=[],paths=new Set(),contentRows=new Map(),used=new Set();
  if (p.schema>=2) {
    assert(Array.isArray(p.contents)&&p.contents.length>0&&p.contents.length<=p.files.length,tr('Ungültige Inhaltstabelle.'));
    for(const row of p.contents){assert(row&&hex(row.sha256)&&!contentRows.has(row.sha256),tr('Doppelter oder ungültiger Inhaltsschlüssel.'));contentRows.set(row.sha256,row);}
  }
  for(const f of p.files) {
    assert(f && validName(f.path) && !paths.has(f.path) && Number.isSafeInteger(f.bytes) && f.bytes>=0 && hex(f.sha256),tr('Ungültige Paketdatei.'));
    paths.add(f.path);files.push({path:f.path,bytes:f.bytes,sha256:f.sha256});used.add(f.sha256);
    if(p.schema===1){const existing=contentRows.get(f.sha256);assert(!existing||(existing.bytes===f.bytes&&existing.data===f.data),tr('Widersprüchliche gleiche Inhalte.'));if(!existing)contentRows.set(f.sha256,f);}
    else assert(!Object.hasOwn(f,'data'),tr('Schema 2 erwartet eine getrennte Inhaltstabelle.'));
    assert(contentRows.has(f.sha256)&&contentRows.get(f.sha256).bytes===f.bytes,tr('Fehlender oder widersprüchlicher Pfadinhalt.'));
  }
  assert(paths.has('index.html')&&paths.has('release.json')&&contentRows.size===used.size,tr('Startdatei fehlt oder unbenutzter Inhalt vorhanden.'));
  const contents=new Map();let total=0;
  for(const [hash,row] of contentRows){assert(total+row.bytes<=MAX_JSON_BYTES,tr('Paketinhalt zu groß.'));const bytes=await mobileContentBytes(row,p.schema);total+=bytes.length;assert(total<=MAX_JSON_BYTES,tr('Paketinhalt zu groß.'));assert(await digest(bytes)===hash,tr('Integritätsprüfung fehlgeschlagen.'));contents.set(hash,bytes);}
  const releaseRow=files.find(f=>f.path==='release.json');
  const release=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(contents.get(releaseRow.sha256)));
  assert(release.version===pin.version&&release.base===APP&&release.webBuildIdentity?.status==='compiled'&&release.webBuildIdentity.sourceId===pin.sourceId&&release.webBuildIdentity.applicationVersion===pin.version&&release.webBuildIdentity.basePath===APP,tr('Buildkennung falsch.'));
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
const additionalPackages = [{"bytes":7771715,"files":517,"schema":3,"sha256":"27d7a181bf698d91ffeb952ed2784c442f936edf9add0dee7d6b25c82a3f6eda","sourceId":"9b613757d7827cbbb950e6ec9bb2c4d2ef84ee1862476140dedcc2a537c83fcf","version":"3.70.3-beta.1"}];
export async function importPackage(file,{origin=ORIGIN,storage=globalThis.caches,progress=()=>{},locks=globalThis.navigator?.locks}={}) {
  const allowed = [packageRelease, ...additionalPackages];
  assert(file && allowed.some(pin => pinReady(pin) && pin.bytes === file.size), tr('Dateigröße passt nicht. Eine zum Starter gehörende Voll- oder Kompaktdatei auswählen.'));
  const packed = await file.arrayBuffer();
  const hash = await digest(packed);
  const selected = allowed.find(pin => pin.sha256 === hash && pin.bytes === file.size);
  assert(selected, tr('Datei beschädigt oder falscher Startpfad (SHA-256). Die aktive Version bleibt erhalten.'));
  const prepared = await validatePackageDocument(JSON.parse(await inflatedText(packed)),selected);
  return locked(async()=>{
    const beforeState=await readActiveState(storage,origin),before=beforeState.name,candidates=(await storage.keys()).filter(name=>name.startsWith(PREFIX+selected.sha256+'-')&&validCache(name));
    candidates.sort((a,b)=>a===before?-1:b===before?1:a.localeCompare(b));
    let name=null,reused=false,created=false,committed=false;
    for(const candidate of candidates)if(await cachedMatches(storage,candidate,prepared.files,origin)){name=candidate;reused=true;break;}
    if(!name){name=PREFIX+selected.sha256+'-'+crypto.randomUUID();assert(!(await storage.has(name)),tr('Paketkennung bereits belegt. Bitte erneut versuchen.'));created=true;}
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
  assert(isSecureContext&&'serviceWorker'in navigator&&'caches'in globalThis,tr('Bitte HTTPS in Chrome verwenden.'));
  const script=APP+'sw.js?v=370beta1',reg=await navigator.serviceWorker.register(script,{scope:APP,updateViaCache:'none'}).catch(()=>navigator.serviceWorker.getRegistration(APP)),expected=new URL(script,ORIGIN).href;
  for(let i=0;i<100;i++){if(reg?.scope===new URL(APP,ORIGIN).href&&reg.active?.state==='activated'&&reg.active.scriptURL===expected)return reg;await new Promise(r=>setTimeout(r,150));}
  throw new Error(tr('Browserstart noch nicht bereit. Bitte Seite erneut laden.'));
}
async function workerRequest(action,values={}) {
  const reg=await workerReady();return new Promise((resolve,reject)=>{
    const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(new Error(tr('Speicherübersicht nicht erreichbar. Pakete bleiben erhalten.')));},20000);
    channel.port1.onmessage=({data})=>{clearTimeout(timer);channel.port1.close();if(data?.ok)resolve(data.result);else reject(new Error(tr(data?.error)||tr('Speicheraktion nicht verfügbar.')));};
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
  const bytes=value=>Number.isFinite(value)?new Intl.NumberFormat(english?'en':'de-DE',{maximumFractionDigits:2}).format(value/1048576)+' MiB':tr('nicht verfügbar');
  const check = async () => {
    file.disabled = true;
    try {
      await workerReady();
      const active = await activePackage();
      open.disabled = !active;
      const name = active && await readActive(caches, ORIGIN);
      const profile = name && name.startsWith(PREFIX + HASH + '-') ? tr('Vollpaket') :
        name && name.startsWith(PREFIX + additionalPackages[0].sha256 + '-') ? tr('Kompaktpaket') : null;
      show(!active ? tr('Voll- oder Kompaktdatei auswählen.') : profile ? active + ' · ' + profile + tr(' ist bereit.') :
        tr('Früherer Paketstand ') + active + tr(' verfügbar. Für das Update die aktuelle Voll- oder Kompaktdatei auswählen.'));
    } finally { file.disabled = busy; }
  };
  async function overview(){
    if(!storageStatus)return;refresh.disabled=true;
    try {
      const [state,packages]=await Promise.all([originStorageState(),workerRequest('list')]);
      storageStatus.textContent=tr('Gesamte Herkunft: ')+bytes(state.usage)+tr(' von geschätzt ')+bytes(state.quota)+tr(' · Dauerhafter Speicher: ')+(state.persistent===null?tr('unbekannt'):state.persistent?tr('zugesagt'):tr('nicht zugesagt'))+(packages.canDelete?'':tr(' · Sichere Bereinigung hier nicht verfügbar; Pakete bleiben erhalten.'));
      list.replaceChildren();
      if(!packages.packages.length){const p=document.createElement('p');p.textContent=tr('Noch keine lokalen Handy-Pakete.');list.append(p);}
      for(const row of packages.packages){
        const item=document.createElement('section'),title=document.createElement('h3'),details=document.createElement('p');
        title.textContent=row.version||tr('Nicht zugeordneter Paketstand');details.textContent=(row.payloadBytes===null?tr('Größe nicht vollständig erfasst'):bytes(row.payloadBytes))+' · '+row.hash.slice(0,12)+'… · '+tr(row.reason);item.append(title,details);
        if(row.removable){const button=document.createElement('button');button.type='button';button.textContent=tr('Diesen alten Paketstand entfernen');button.disabled=busy;button.addEventListener('click',async()=>{
          if(busy||!confirm(tr('Nur diesen unbenutzten lokalen Paketstand entfernen? ')+(row.version||row.hash.slice(0,12))+tr('\nGespeicherte Backups, Uploadaufträge und Gerätedateien bleiben erhalten.')))return;
          busy=true;button.disabled=true;file.disabled=true;open.disabled=true;
          try{const result=await workerRequest('delete',{cacheName:row.name,expectedActive:packages.active,expectedRollback:packages.rollback});show(result.warnings?.length?tr('Paket entfernt. Eine alte Verwaltungszuordnung konnte noch nicht bereinigt werden.'):tr('Alter lokaler Paketstand entfernt.'));}
          catch(error){show(error.message);}finally{busy=false;file.disabled=false;try{open.disabled=!(await activePackage());}catch{open.disabled=true;}await overview();}
        });item.append(button);}
        list.append(item);
      }
    }catch(error){storageStatus.textContent=error.message;list.replaceChildren();}finally{refresh.disabled=false;}
  }
  check().catch(error=>show(error.message));
  file.addEventListener('change',async()=>{const f=file.files[0];if(!f||busy)return;busy=true;file.disabled=true;open.disabled=true;try{await workerReady();const result=await importPackage(f,{progress:(i,n)=>show(english?`Checked ${i} of ${n} files`:`Lokal geprüft: ${i} von ${n} Dateien`)});show(result.version!==VERSION?tr('Vorgängerversion ')+result.version+tr(' ist jetzt aktiv. Für das Update ')+VERSION+tr(' auswählen.'):result.reused?tr('Dieses vollständige Paket ist bereits vorhanden und wird wiederverwendet.'):tr('Import erfolgreich. Jetzt Dateimanager öffnen.'));open.disabled=false;}catch(error){show(error.message);try{open.disabled=!(await activePackage());}catch{}}finally{busy=false;file.disabled=false;file.value='';if(document.getElementById('storage-details')?.open)await overview();}});
  open.addEventListener('click',async()=>{if(busy)return;try{await workerReady();assert(await activePackage(),tr('Handy-Datei zuerst auswählen.'));location.href=APP;}catch(error){show(error.message);}});
  refresh?.addEventListener('click',()=>{if(!busy)void overview();});
  document.getElementById('storage-details')?.addEventListener('toggle',event=>{if(event.target.open&&!busy)void overview();});
  persist?.addEventListener('click',async()=>{if(busy)return;persist.disabled=true;try{const granted=await navigator.storage?.persist?.();storageStatus.textContent=granted?tr('Dauerhafter Browserspeicher wurde zugesagt.'):tr('Der Browser hat dauerhaften Speicher nicht zugesagt. Wichtige Backups weiterhin als Datei speichern.');}catch{storageStatus.textContent=tr('Dauerhafter Speicher konnte nicht angefragt werden.');}finally{persist.disabled=false;}});
  const diag=document.getElementById('diag');diag.textContent=english?`Secure context: ${isSecureContext?'yes':'no'} · Web Bluetooth: ${navigator.bluetooth?'available':'unavailable'} · Browser storage: ${'caches' in globalThis?'available':'unavailable'}`:`Sicherer Kontext: ${isSecureContext?'ja':'nein'} · Web Bluetooth: ${navigator.bluetooth?'verfügbar':tr('nicht verfügbar')} · Browserspeicher: ${'caches'in globalThis?'verfügbar':tr('nicht verfügbar')}`;
}
