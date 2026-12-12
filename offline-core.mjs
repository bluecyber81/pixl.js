export const supportedPaths = ['/pixl.js/'];
export const manifestName = 'offline-manifest.json';
const sha = /^[a-f0-9]{64}$/;
const migrationFiles = new Set([
  'firmware/Allmiibo_LCD_SPIFFS_DE3_30_PREP_600.zip',
  'firmware/Allmiibo_LCD_S112_7_3_0_Z21_NUR_SYSTEM.zip',
  'firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip',
  'firmware/Allmiibo_LCD_DE4_6_App719_NUR_APP.zip',
]);
export const offlineFirmware = file => migrationFiles.has(file);
export function publicAsset(file) {
  if(typeof file!=='string' || /[?#%:\\\u0000-\u001f]/.test(file) ||
    !file.split('/').every(part=>/^[A-Za-z0-9_@.+ -]+$/.test(part) && !part.startsWith('.')))return false;
  return file === 'downloads/lcd-app722/amiidb.pxc' || file === 'firmware/Allmiibo_LCD_App730_NUR_APP.zip' || file === 'firmware/Allmiibo_LCD_DE4_6_t5_App722_NUR_APP_TEST.zip' || offlineFirmware(file) || file.startsWith('licenses/') || /^firmware\/releases\.(?:js|json)$/.test(file) ||
    /^(assets|guide|dfu)\/.+\.(?:js|mjs|css|html|json|wasm|svg|png|jpe?g|webp|gif|woff2?|ttf|txt|md)$/i.test(file) ||
    /^(?:index\.html|app-icon\.svg|(?:language|theme)-preference\.js|(?:release|web-build-identity|remote-[a-z0-9-]+)\.json|lfs-capacity[-.a-z0-9]*\.wasm|offline-core\.mjs)$/.test(file);
}
export function cacheKeys(base) {
  const root=new URL(base);
  if(!supportedPaths.includes(root.pathname))throw new Error('profile');
  const prefix='allmiibo-public-offline-v1-main-';
  return {prefix,meta:prefix+'meta',active:new URL('__public_offline__/active',root).href,
    client:id=>new URL('__public_offline__/client/'+encodeURIComponent(id),root).href,lock:prefix+'write'};
}
export function verifyManifest(manifest, base) {
  const files=manifest?.files;
  if(manifest?.schema!==1 || manifest.basePath!==new URL(base).pathname || !sha.test(manifest.sourceId) ||
     !/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(manifest.version) || !Array.isArray(files) || files.length>2500)throw new Error('manifest');
  const paths=new Set();
  for(const entry of files){
    if(!publicAsset(entry.path)||paths.has(entry.path)||!sha.test(entry.sha256)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0)throw new Error('manifest');
    paths.add(entry.path);
  }
  for(const mandatory of ['index.html','web-build-identity.json','guide/index.html','guide/en.html','dfu/web.html','firmware/releases.js','firmware/releases.json'])if(!paths.has(mandatory))throw new Error('manifest');
  const total=files.reduce((n,f)=>n+f.bytes,0);
  if(total!==manifest.bytes||total>160*1024*1024)throw new Error('manifest');
  return manifest;
}
export async function activePackage(keys) {
  if(!await caches.has(keys.meta))return null;
  const marker=await (await caches.open(keys.meta)).match(keys.active);
  if(!marker)return null;
  const data=await marker.json();
  if(!data.name?.startsWith(keys.prefix+'build-')||!await caches.has(data.name))return null;
  return data;
}
export function digestHex(bytes){
  return crypto.subtle.digest('SHA-256',bytes).then(hash=>Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join(''));
}
