/* Read-only interrupted-transfer capture, integrated for beta.21.
 * Based on the separately qualified 24-case helper from the Points 1–8 handover.
 * Original SHA-256: f22d3a92212e62fa1e8ed92202476c2d89dcfdd3ed9536bc68e93fbc03a73e0c.
 * It invokes only the supplied read functions. No resume, repair or cleanup.
 * Source identity declarations are recorded; they are not a running-BIN hash.
 */
import { lcdTest709 } from '../../public/dfu/lcd-app709-reference.mjs';
import { lcdTest710 } from '../../public/dfu/lcd-app710-reference.mjs';
import { lcdTest711 } from '../../public/dfu/lcd-app711-reference.mjs';
import { lcdTest713 } from '../../public/dfu/lcd-app713-reference.mjs';
import { connectedLcd720 } from '../../public/dfu/connected-lcd720.mjs';
import { connectedLcd719 as lcdTest719 } from '../../public/dfu/connected-lcd719.mjs';
import { connectedLcd718 as lcdTest718 } from '../../public/dfu/connected-lcd718.mjs';
import { lcdApp717 } from '../../public/dfu/lcd-app717-reference.mjs';
import { lcdTest716 } from '../../public/dfu/lcd-app716-reference.mjs';
import { lcdTest715 } from '../../public/dfu/lcd-app715-reference.mjs';
import { lcdTest714 } from '../../public/dfu/lcd-app714-reference.mjs';
import { lcdTest712 } from '../../public/dfu/lcd-app712-reference.mjs';
import { lcdTest708 } from '../../public/dfu/lcd-app708-reference.mjs';
export const CASE_ROOT = 'E:/Q2128A0';
export const CASE_TARGET = CASE_ROOT + '/R1/Collection';
const pins = Object.freeze({
  [connectedLcd720.firmwareVersion]: connectedLcd720,
  [lcdTest719.firmwareVersion]: lcdTest719,
  [lcdTest718.firmwareVersion]: lcdTest718,
  [lcdApp717.firmwareVersion]: { applicationCounter:lcdApp717.applicationCounter, sourceId:lcdApp717.sourceId, engineSha256:lcdApp717.engineSha256 },
  [lcdTest709.firmwareVersion]: { applicationCounter:lcdTest709.applicationCounter, sourceId:lcdTest709.sourceId, engineSha256:lcdTest709.engineSha256 },
  [lcdTest710.firmwareVersion]: { applicationCounter:lcdTest710.applicationCounter, sourceId:lcdTest710.sourceId, engineSha256:lcdTest710.engineSha256 },
  [lcdTest711.firmwareVersion]: { applicationCounter:lcdTest711.applicationCounter, sourceId:lcdTest711.sourceId, engineSha256:lcdTest711.engineSha256 },
  [lcdTest713.firmwareVersion]: { applicationCounter:lcdTest713.applicationCounter, sourceId:lcdTest713.sourceId, engineSha256:lcdTest713.engineSha256 },
  [lcdTest716.firmwareVersion]: { applicationCounter:lcdTest716.applicationCounter, sourceId:lcdTest716.sourceId, engineSha256:lcdTest716.engineSha256 },
  [lcdTest715.firmwareVersion]: { applicationCounter:lcdTest715.applicationCounter, sourceId:lcdTest715.sourceId, engineSha256:lcdTest715.engineSha256 },
  [lcdTest714.firmwareVersion]: { applicationCounter:lcdTest714.applicationCounter, sourceId:lcdTest714.sourceId, engineSha256:lcdTest714.engineSha256 },
  [lcdTest712.firmwareVersion]: { applicationCounter:lcdTest712.applicationCounter, sourceId:lcdTest712.sourceId, engineSha256:lcdTest712.engineSha256 },
  [lcdTest708.firmwareVersion]: { applicationCounter:lcdTest708.applicationCounter, sourceId:lcdTest708.sourceId, engineSha256:lcdTest708.engineSha256 },
  '2.22.0-DE4.4-t11': { applicationCounter: 705, sourceId: 'd0607ca38e1f45b3305b29b2f1b0530ceebb63688672f396ef27096d9ff285f1', engineSha256: '4162e0d97331e85a6213d94bccec61b4a1c7b1c56633ad74bb9dce3a4c958579' },
  '2.22.0-DE4.4-t12': { applicationCounter: 706, sourceId: '27c1e5f108244b485a3c50c46823957ff94ab1d65a0c7aa54b7a132cc28cd2c6', engineSha256: '5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8' },
  '2.22.0-DE4.4-t13': { applicationCounter: 707, sourceId: 'a2fbaa28109ab49980e8ba1d44163ea397a50204c5ea3cd58472b56df8557799', engineSha256: '5b1173b018589cf92f66d2d99e0e408f94c83c3275702cd7d584355bd2b254f8' },
});
const fail = (code, message) => { throw Object.assign(new Error(message), {code}); };
const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const validRevision = value => typeof value === 'string' && /^[a-f0-9]{16}$/u.test(value) && !/^0{16}$/u.test(value);
const checked = response => { if (!response || response.status !== 0) fail('DEVICE_READ', 'Device did not confirm the read.'); return response.data; };
const copyBytes = value => value instanceof Uint8Array ? value.slice() : value instanceof ArrayBuffer ? new Uint8Array(value.slice(0)) : fail('READ_BYTES', 'Expected owned file bytes.');

function identity(value) {
  const expected = pins[value?.firmwareVersion];
  if (!expected || value.board !== 'LCD' || value.applicationCounter !== expected.applicationCounter ||
      value.sourceId !== expected.sourceId || value.engineSha256 !== expected.engineSha256 || value.mounted !== true ||
      value.trustedStorage !== true) fail('IDENTITY', 'Observed firmware, board, storage or engine is not bound to this case.');
  return {firmwareVersion:value.firmwareVersion,board:value.board,applicationCounter:value.applicationCounter,
    sourceId:value.sourceId,engineSha256:value.engineSha256,mounted:true,trustedStorage:true};
}
function child(parent, name) {
  if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[\/\\\u0000]/u.test(name))
    fail('PATH', 'Unsafe or ambiguous directory entry.');
  const path = parent + '/' + name;
  if (!path.startsWith(CASE_ROOT + '/') || new TextEncoder().encode(path.slice(2)).length > 63)
    fail('PATH', 'Entry is outside the bounded test tree or exceeds the device path capacity.');
  return path;
}
function referenceMap(reference) {
  if (reference == null) return null;
  if (reference.rootPath !== CASE_TARGET || reference.files?.length !== 13 ||
      !['original-bytes-hashed','original-manifest-verified'].includes(reference.provenance))
    fail('REFERENCE', 'Only the original 13-file reference is accepted.');
  const rows = new Map(); let bytes = 0;
  for (const row of reference.files) {
    const path = child(CASE_TARGET, row.name);
    if (rows.has(path) || !Number.isSafeInteger(row.size) || row.size < 0 || !/^[a-f0-9]{64}$/u.test(row.sha256 || '') ||
        (row.raw128Hex !== undefined && !/^[a-f0-9]{256}$/u.test(row.raw128Hex))) fail('REFERENCE', 'Invalid or duplicate original file record.');
    rows.set(path, {path,size:row.size,sha256:row.sha256,raw128Hex:row.raw128Hex ?? null}); bytes += row.size;
  }
  if (bytes !== 8528) fail('REFERENCE', 'Original reference must contain exactly 8528 bytes.');
  return rows;
}

/** Produces a bounded full-content/Raw128 inventory. Partial captures never
 * become verified receipts. A missing reference still permits preservation of
 * the current physical bytes, but does not establish a successful upload. */
export async function collectInterruptedTransfer({io, reference=null, signal, evidenceKind='unclassified-adapter', webObservation=null,onProgress}={}) {
  const receipt = {schemaVersion:1,scope:'read-only-interrupted-transfer-census',evidenceKind,
    rootPath:CASE_ROOT,targetPath:CASE_TARGET,startedAt:new Date().toISOString(),completedAt:null,
    status:'incomplete',identity:null,webObservation,revisionBefore:null,revisionAfter:null,
    listingBefore:[],listingAfter:[],files:[],directories:[],referenceStatus:'unavailable',reference:null,comparison:null,
    fileBytes:0,filesystemWritesRequested:0,error:null};
  let step={phase:'identity',path:null};
  const progress=(phase,path=null)=>{
    step={phase,path};
    try { const result=onProgress?.({...step,filesRead:receipt.files.length,bytesRead:receipt.fileBytes,directoriesRead:receipt.directories.length}); result?.catch?.(()=>{}); } catch { /* Passive observation cannot change reads. */ }
  };
  const check = () => { if (signal?.aborted) fail('ABORTED','Read-only capture cancelled.'); io.assertSession(); };
  const call = async (fn, ...args) => { check(); const value=await fn(...args); check(); return value; };
  try {
    for (const method of ['assertSession','readIdentity','readRevision','readDirectory','readFile','readRawMetadata'])
      if (typeof io?.[method] !== 'function') fail('API', 'Required read function missing: ' + method);
    const expected = referenceMap(reference);
    receipt.referenceStatus = expected ? 'original-reference-supplied' : 'unavailable';
    receipt.reference = expected ? {rootPath:CASE_TARGET,provenance:reference.provenance,files:[...expected.values()]} : null;
    progress('identity');receipt.identity=identity(await call(io.readIdentity));
    progress('revision-before');
    receipt.revisionBefore=await call(io.readRevision);
    if (!validRevision(receipt.revisionBefore)) fail('REVISION','A full nonzero 64-bit revision is required.');
    let rows=0;
    const readListing = async path => {
      const entries=await call(io.readDirectory,path);
      if (!Array.isArray(entries) || entries.length>256) fail('LIMIT','Invalid or oversized directory listing.');
      const names=new Set();
      return entries.map(entry=>{
        const pathName=child(path,entry.name);
        if (names.has(entry.name) || ![0,1].includes(entry.type) || !Number.isSafeInteger(entry.size) || entry.size<0 || entry.size>2097152)
          fail('LISTING','Invalid or duplicate directory member.');
        names.add(entry.name);
        return {path:pathName,name:entry.name,type:entry.type,size:entry.size};
      }).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
    };
    const pending=[CASE_ROOT];
    while (pending.length) {
      const path=pending.shift();
      if (receipt.directories.length>=64) fail('LIMIT','Too many folders for this small interrupted transfer.');
      progress('directory-metadata',path);
      const raw=copyBytes(await call(io.readRawMetadata,path));
      if (raw.length!==128) fail('RAW128','Folder metadata is not exactly 128 bytes.');
      receipt.directories.push({path,raw128Hex:hex(raw)});
      progress('listing',path);const entries=await readListing(path); rows+=entries.length;
      if (rows>256) fail('LIMIT','Too many entries for this small interrupted transfer.');
      receipt.listingBefore.push({path,entries});
      for (const entry of entries) {
        if (entry.type===1) { pending.push(entry.path); continue; }
        if (receipt.fileBytes+entry.size>2097152) fail('LIMIT','Full-content capture exceeds the external flash size.');
        progress('file-content',entry.path);const data=copyBytes(await call(io.readFile,entry.path,entry.size));
        if (data.length!==entry.size) fail('SIZE','File length changed during readback.');
        progress('file-metadata',entry.path);const metadata=copyBytes(await call(io.readRawMetadata,entry.path));
        if (metadata.length!==128) fail('RAW128','File metadata is not exactly 128 bytes.');
        progress('hashing',entry.path);const sha256=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',data))); check();
        receipt.files.push({path:entry.path,size:data.length,sha256,raw128Hex:hex(metadata),contentHex:hex(data)});
        receipt.fileBytes+=data.length;
      }
    }
    for (const before of receipt.listingBefore) {progress('listing-after',before.path);receipt.listingAfter.push({path:before.path,entries:await readListing(before.path)});}
    if (JSON.stringify(receipt.listingAfter)!==JSON.stringify(receipt.listingBefore)) fail('LISTING_CHANGED','Directory members changed during capture.');
    progress('revision-after');receipt.revisionAfter=await call(io.readRevision);
    if (receipt.revisionAfter!==receipt.revisionBefore) fail('REVISION_CHANGED','Storage revision changed during capture.');
    // A cached source declaration is not enough: finish with fresh identity reads.
    progress('identity-after');if (JSON.stringify(identity(await call(io.readIdentity)))!==JSON.stringify(receipt.identity)) fail('IDENTITY_CHANGED','Firmware identity changed during capture.');
    if (expected) {
      const actual=new Map(receipt.files.map(row=>[row.path,row]));
      const comparisons=[...expected.values()].map(row=>{
        const found=actual.get(row.path);
        return {path:row.path,present:!!found,contentMatches:!!found&&found.size===row.size&&found.sha256===row.sha256,
          raw128Matches:row.raw128Hex===null?null:!!found&&found.raw128Hex===row.raw128Hex};
      });
      const extras=receipt.files.filter(row=>!expected.has(row.path)).map(row=>row.path);
      const extraDirectories=receipt.directories.filter(row=>![CASE_ROOT,CASE_ROOT+'/R1',CASE_TARGET].includes(row.path)).map(row=>row.path);
      receipt.comparison={files:comparisons,extras,extraDirectories,allContentMatches:comparisons.every(row=>row.contentMatches),
        allRaw128Matches:comparisons.every(row=>row.raw128Matches===true),residueFree:extras.length===0&&extraDirectories.length===0};
      receipt.referenceStatus='compared-with-original-reference';
    }
    receipt.status='captured'; receipt.completedAt=new Date().toISOString();progress('complete');
  } catch (error) {
    receipt.error={code:error?.code||'READ_FAILED',message:String(error?.message||error),phase:step.phase,path:step.path};
    receipt.stoppedAt=new Date().toISOString();progress('incomplete',step.path);
  }
  return receipt;
}

/** Bind to the existing, idle, authorized private app session. This adapter does
 * not connect, reconnect, acquire permissions, clear queues or change settings.
 * The caller owns the UI busy lock and the session-generation assertion. */
export function createProtoReader({proto,assertSession}) {
  let version;
  return {
    assertSession,
    readIdentity:async()=>{
      assertSession(); version=checked(await proto.get_version()).ver; assertSession();
      const boot=await proto.get_boot_diagnostics(); assertSession();
      const build=await proto.get_lcd_build_diagnostics(version); assertSession();
      const layout=checked(await proto.vfs_storage_layout('E')); assertSession();
      const trustedStorage=await proto.trusted_storage_session(version); assertSession();
      return {firmwareVersion:version,applicationCounter:boot.applicationCounter,board:build.board,sourceId:build.sourceId,
        engineSha256:layout.engineSha256,mounted:layout.mounted,trustedStorage};
    },
    readRevision:()=>proto.vfs_small_create_revision(version),
    readDirectory:async path=>checked(await proto.vfs_read_folder(path)),
    readRawMetadata:async path=>checked(await proto.vfs_read_raw_meta(path)),
    readFile:(path,size)=>new Promise((resolve,reject)=>{
      proto.vfs_helper_read_file(path,resolve,reject,()=>{}, {max_bytes:size,exact_size:size,firmware_version:version}).catch(reject);
    }),
  };
}
