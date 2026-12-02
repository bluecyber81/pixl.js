const APP = '/pixl.js/test/mobile-local/app/';
const VERSION = '3.69.0-beta.21';
const PREVIOUS_20_HASH = 'c3a9c3056c23df302b5fce6ca401a5de916ab75cbd1f078bcae4c99a07ed446b';
const PREVIOUS_19_HASH = '0287d27dae86811e72ffd409a70ff4cd13a09f36398fadb2a3596684b14ae844';
const PREVIOUS_18_HASH = '72aec9bffc16163b0a0503472516808d08e6c249bae4e9edd8613f4cce021fbb';
const PREVIOUS_17_HASH = 'b846e57e39b976cae639c2558630cf7bcc77feb47c8a6773cb5e904cfbcf4286';
const PREVIOUS_16_HASH = 'e428a4128762c9e6c989468cfed1041eedfd592c9082820be259b723a85b19cf';
const PREVIOUS_15_HASH = '8287422e2e813d3e72323b645ec9202f9b161daf6bc964c60dc4958dde9e9bc4';
const PREVIOUS_14_HASH = '9dacd435956fc5670a8f2af5b3114f051127956630811512f95a2baf4779b1c8';
const PREVIOUS_13_HASH = '5e4a4de188369d4c8e6b19eeba8f52228d6455d70f67926737507ade4a348468';
const PREVIOUS_12_HASH = '69d1c805a410476d0f2f864579ed19495babaf6ce7f91049448149625eaee99a';
const PREVIOUS_10_HASH = '14b20334cc5d171b32986612dca4b1bc9eb9863c091a5820ef9be675092d4f5c';
const PREVIOUS_9_HASH = '7f73426be5243fbe643d56e86b6be04e1e280f1476a2f32c1cb09c1b2b88097c';
const PREVIOUS_8_HASH = '57389190a012dafee12ab2dc350f8d9d91d7a4a6e45d0e73254a7938cbda6d1d';
const PREVIOUS_7_HASH = '63de4d699a216273907d9f8b1fef840014c1424ce650b95d422aa9cd84b58623';
const PREVIOUS_6_HASH = 'b0d2b285a857a06a211a5a4118b3281c5c7d5f56c492cf654a2dc2e4f484e75e';
const PREVIOUS_HASH = '7af09f854a14913602b45b5e6931af63b1e90579da823afaa8a57599820732c8';
const HASH = '19b28aa4c1f2408f9bd4c370a176215f74e6ff039f654f3585351e2b6df0cb85';
const SIZE = 20190767;
const META = 'allmiibo-mobile-local-pointer-v1';
const PREFIX = 'allmiibo-mobile-local-app-';
const ORIGIN = globalThis.location?.origin;
const pointer = origin => new URL(APP + '__local_active__', origin).href;
const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const validName = name => typeof name === 'string' && /^[A-Za-z0-9._@+/-]+$/.test(name) && name.split('/').every(p=>p && p!=='.' && p!=='..') && !['sw.js','__local_active__'].includes(name);
const mime = name => ({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.zip':'application/zip','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'})[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream';
export async function importPackage(file, {origin=ORIGIN,storage=caches,progress=()=>{}}={}) {
  assert(file && file.size===SIZE,'Das ist nicht die aktuelle '+VERSION+'-Handy-Datei (Dateigröße).');
  const packed = await file.arrayBuffer();
  assert(await digest(packed)===HASH,'Datei beschädigt oder falsche Version (SHA-256).');
  const json = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  assert(json.length<=32*1024*1024,'Paket ist zu groß.');
  const p=JSON.parse(json);
  assert(p.schema===1 && p.application==='allmiibo-dateimanager' && p.version===VERSION && p.base===APP && Array.isArray(p.files) && p.files.length===455,'Falsches Handy-Paket.');
  const seen=new Set();
  for (const f of p.files) { assert(validName(f.path) && !seen.has(f.path) && Number.isSafeInteger(f.bytes) && f.bytes>=0 && /^[a-f0-9]{64}$/.test(f.sha256) && typeof f.data==='string','Ungültige Paketdatei.'); seen.add(f.path); }
  assert(seen.has('index.html') && seen.has('release.json'),'Startdatei fehlt.');
  const name=PREFIX+HASH+'-'+crypto.randomUUID();
  const cache=await storage.open(name);
  let committed=false;
  try {
    let i=0;
    for(const f of p.files) {
      const bytes=Uint8Array.from(atob(f.data),c=>c.charCodeAt(0));
      assert(bytes.length===f.bytes && await digest(bytes)===f.sha256,'Integritätsprüfung fehlgeschlagen.');
      if(f.path==='release.json') { const release=JSON.parse(new TextDecoder().decode(bytes));assert(release.version===VERSION && release.base===APP,'Buildkennung falsch.'); }
      await cache.put(new URL(APP+f.path,origin).href,new Response(bytes,{headers:{'Content-Type':mime(f.path),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}));
      if(++i%20===0||i===p.files.length) progress(i,p.files.length);
    }
    const meta=await storage.open(META);
    await meta.put(pointer(origin),new Response(name));
    committed=true;
    return name;
  } finally { if(!committed) await storage.delete(name); }
}
export async function activePackage({origin=ORIGIN,storage=caches}={}) {
  const meta=await storage.open(META); const entry=await meta.match(pointer(origin));
  const name=entry?await entry.text():'';
  if (!/^allmiibo-mobile-local-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name)) return false;
  const activeVersion=name.startsWith(PREFIX+HASH+'-')?VERSION:name.startsWith(PREFIX+PREVIOUS_20_HASH+'-')?'3.69.0-beta.20':name.startsWith(PREFIX+PREVIOUS_19_HASH+'-')?'3.69.0-beta.19':name.startsWith(PREFIX+PREVIOUS_18_HASH+'-')?'3.69.0-beta.18':name.startsWith(PREFIX+PREVIOUS_17_HASH+'-')?'3.69.0-beta.17':name.startsWith(PREFIX+PREVIOUS_16_HASH+'-')?'3.69.0-beta.16':name.startsWith(PREFIX+PREVIOUS_15_HASH+'-')?'3.69.0-beta.15':name.startsWith(PREFIX+PREVIOUS_14_HASH+'-')?'3.69.0-beta.14':name.startsWith(PREFIX+PREVIOUS_13_HASH+'-')?'3.69.0-beta.13':name.startsWith(PREFIX+PREVIOUS_12_HASH+'-')?'3.69.0-beta.12':name.startsWith(PREFIX+PREVIOUS_10_HASH+'-')?'3.69.0-beta.10':name.startsWith(PREFIX+PREVIOUS_9_HASH+'-')?'3.69.0-beta.9':name.startsWith(PREFIX+PREVIOUS_8_HASH+'-')?'3.69.0-beta.8':name.startsWith(PREFIX+PREVIOUS_7_HASH+'-')?'3.69.0-beta.7':name.startsWith(PREFIX+PREVIOUS_6_HASH+'-')?'3.69.0-beta.6':name.startsWith(PREFIX+PREVIOUS_HASH+'-')?'3.69.0-beta.5':null;
  if(!activeVersion || !(await storage.has(name))) return false;
  const cache=await storage.open(name);
  const release=await cache.match(new URL(APP+'release.json',origin).href);
  if(!release || !(await cache.match(new URL(APP+'index.html',origin).href))) return false;
  const metaData=await release.json();
  return metaData.version===activeVersion && metaData.base===APP ? activeVersion : false;
}
export async function workerReady() {
  assert(isSecureContext && 'serviceWorker' in navigator && 'caches' in globalThis,'Bitte HTTPS in Chrome verwenden.');
  // register() can resolve while a previous Worker is still active. Its old
  // global-pointer behavior must not serve a newly imported package mid-tab.
  const script=APP+'sw.js?v=369beta21';
  const reg=await navigator.serviceWorker.register(script,{scope:APP,updateViaCache:'none'});
  const expected=new URL(script,ORIGIN).href;
  for(let i=0;i<100;i++){if(reg.active?.state==='activated' && reg.active.scriptURL===expected)return;await new Promise(r=>setTimeout(r,150));}
  throw new Error('Browserstart noch nicht bereit. Bitte Seite erneut laden.');
}
if(typeof document!=='undefined') {
  const status=document.getElementById('status'), file=document.getElementById('package'), open=document.getElementById('open');
  const show=text=>status.textContent=text;
  const check=async()=>{await workerReady();const active=await activePackage();open.disabled=!active;show(!active?'Einmal die heruntergeladene '+VERSION+'-Handy-Datei auswählen.':active===VERSION?VERSION+' ist bereit. Du kannst den Dateimanager öffnen.':active+' ist noch verfügbar. Für das Update '+VERSION+' auswählen.');};
  check().catch(e=>show(e.message));
  file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;file.disabled=true;open.disabled=true;try{await workerReady();await importPackage(f,{progress:(i,n)=>show(`Lokal gespeichert: ${i} von ${n} Dateien`)});show('Import erfolgreich. Jetzt Dateimanager öffnen.');open.disabled=false;}catch(e){show(e.message);try{open.disabled=!(await activePackage());}catch{}}finally{file.disabled=false;file.value='';}});
  open.addEventListener('click',async()=>{try{await workerReady();assert(await activePackage(),'Handy-Datei zuerst auswählen.');location.href=APP;}catch(e){show(e.message);}});
  const diag=document.getElementById('diag');diag.textContent=`Sicherer Kontext: ${isSecureContext?'ja':'nein'} · Web Bluetooth: ${navigator.bluetooth?'verfügbar':'nicht verfügbar'} · Browserspeicher: ${'caches' in globalThis?'verfügbar':'nicht verfügbar'}`;
}
