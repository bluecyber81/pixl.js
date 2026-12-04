// Immutable, verified backup versions. This is local archive storage, never a device receipt.
import { loadBackupIndex, loadBackupZip, ZIP_IMPORT_LIMITS } from './zip-import.js'
import { sha256Bytes } from './safe-upload.js'

const DB = 'allmiibo-backup-library-v1'
const META = 'versions', DATA = 'archives'
export const BACKUP_LIBRARY_LIMITS = Object.freeze({ versions: 24, bytes: 64 * 1024 * 1024 })
const hashPattern = /^[a-f0-9]{64}$/u
const fail = (code, message) => { throw Object.assign(new Error(message), { code }) }
const aborted = signal => { if (signal?.aborted) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' }) }

function openDB(indexedDB) {
  if (!indexedDB) return Promise.reject(Object.assign(new Error('Local archive storage is unavailable.'), {code:'LIBRARY_UNAVAILABLE'}))
  return new Promise((resolve, reject) => {
    let settled = false
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(META, { keyPath:'id' })
      request.result.createObjectStore(DATA)
    }
    request.onerror = () => { settled = true; reject(request.error) }
    request.onblocked = () => { settled = true; reject(Object.assign(new Error('Close another old library tab.'), {code:'LIBRARY_BLOCKED'})) }
    request.onsuccess = () => {
      if (settled) { request.result.close(); return }
      request.result.onversionchange = () => request.result.close()
      settled = true; resolve(request.result)
    }
  })
}

async function transaction(indexedDB, mode, action) {
  const db = await openDB(indexedDB)
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([META, DATA], mode)
      let result, failure
      const guard = fn => (...args) => {
        try { fn(...args) } catch (error) { failure = error; tx.abort() }
      }
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(failure || tx.error || Object.assign(new Error('Archive transaction failed.'), {code:'LIBRARY_IO'}))
      tx.onerror = () => { /* onabort reports the atomic failure */ }
      guard(() => action(tx.objectStore(META), tx.objectStore(DATA), value => { result = value }, guard))()
    })
  } finally { db.close() }
}

function checkedMeta(row) {
  if (!row || row.schema !== 1 || !hashPattern.test(row.id) || !Number.isSafeInteger(row.bytes) || row.bytes < 22 || row.bytes > ZIP_IMPORT_LIMITS.zipBytes ||
      typeof row.filename !== 'string' || !row.filename || row.filename.length > 200 || /[\x00-\x1f\x7f/\\]/u.test(row.filename) ||
      typeof row.savedAt !== 'string' || !Number.isFinite(Date.parse(row.savedAt)) ||
      typeof row.rootPath !== 'string' || !/^[IE]:\//u.test(row.rootPath) ||
      ![row.files,row.directories,row.dataBytes].every(n => Number.isSafeInteger(n) && n >= 0)) fail('LIBRARY_FORMAT','Invalid stored backup version.')
  return row
}

export async function listBackupVersions({ indexedDB = globalThis.indexedDB } = {}) {
  const rows = await transaction(indexedDB, 'readonly', (meta, _data, done, guard) => {
    meta.getAll().onsuccess = guard(event => done(event.target.result.map(checkedMeta)))
  })
  return rows.sort((a,b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id))
}

export async function saveBackupVersion(file, { indexedDB = globalThis.indexedDB, filename = file?.name || 'Allmiibo-Sicherung.zip', signal, JSZip } = {}) {
  aborted(signal)
  if (!Number.isSafeInteger(file?.size) || file.size < 22 || file.size > ZIP_IMPORT_LIMITS.zipBytes || typeof file.arrayBuffer !== 'function') fail('LIBRARY_LIMIT','Choose a backup ZIP up to 32 MiB.')
  const bytes = new Uint8Array(await file.arrayBuffer()); aborted(signal)
  if (bytes.length !== file.size) fail('LIBRARY_FORMAT','Backup size changed.')
  // Verify every entry before publishing the metadata and bytes in one transaction.
  const archive = await loadBackupIndex(bytes, {signal, JSZip})
  const id = await sha256Bytes(bytes); aborted(signal)
  const record = checkedMeta({schema:1, id, filename, savedAt:new Date().toISOString(), bytes:bytes.length,
    rootPath:archive.rootPath, firmwareVersion:archive.firmwareVersion, files:archive.fileCount,
    directories:archive.directoryCount, dataBytes:archive.byteCount, rawMetadata:archive.version === 2})
  const blob = new Blob([bytes], {type:'application/zip'})
  return transaction(indexedDB, 'readwrite', (meta, data, done, guard) => {
    meta.getAll().onsuccess = guard(event => {
      aborted(signal)
      const rows = event.target.result.map(checkedMeta), existing = rows.find(row => row.id === id)
      if (existing) { done({version:existing, added:false}); return }
      if (rows.length >= BACKUP_LIBRARY_LIMITS.versions || rows.reduce((sum,row) => sum+row.bytes,0) + blob.size > BACKUP_LIBRARY_LIMITS.bytes) fail('LIBRARY_LIMIT','Local backup library is full. Export and remove a version first.')
      meta.add(record); data.add(blob,id); done({version:record,added:true})
    })
  })
}

export async function loadBackupVersion(id, { indexedDB = globalThis.indexedDB, signal, JSZip } = {}) {
  if (!hashPattern.test(id)) fail('LIBRARY_FORMAT','Invalid backup identity.')
  aborted(signal)
  const {version,blob} = await transaction(indexedDB, 'readonly', (meta,data,done,guard) => {
    const result={}
    meta.get(id).onsuccess=guard(event => { result.version=event.target.result; done(result) })
    data.get(id).onsuccess=guard(event => { result.blob=event.target.result; done(result) })
  })
  if (!version || !blob) fail('LIBRARY_MISSING','This backup version is no longer stored.')
  checkedMeta(version)
  if (!(blob instanceof Blob) || blob.size !== version.bytes) fail('LIBRARY_CORRUPT','Stored archive bytes differ.')
  const bytes=new Uint8Array(await blob.arrayBuffer()); aborted(signal)
  if (await sha256Bytes(bytes) !== id) fail('LIBRARY_CORRUPT','Stored archive checksum differs.')
  const archive=await loadBackupZip(bytes,{signal,JSZip}); aborted(signal)
  if (archive.rootPath !== version.rootPath || archive.fileCount !== version.files || archive.directoryCount !== version.directories || archive.byteCount !== version.dataBytes ||
      archive.firmwareVersion !== version.firmwareVersion || (archive.version===2) !== version.rawMetadata) fail('LIBRARY_CORRUPT','Stored backup index differs from its archive.')
  return {version,blob,archive}
}

export async function deleteBackupVersion(id, savedAt, { indexedDB = globalThis.indexedDB } = {}) {
  if (!hashPattern.test(id) || typeof savedAt !== 'string') fail('LIBRARY_FORMAT','Choose an exact stored version.')
  return transaction(indexedDB, 'readwrite', (meta,data,done,guard) => {
    meta.get(id).onsuccess=guard(event => {
      const current=event.target.result
      if (!current) { done(false); return }
      checkedMeta(current)
      if (current.savedAt !== savedAt) fail('LIBRARY_CONFLICT','The stored version changed in another tab. Refresh the list.')
      meta.delete(id); data.delete(id); done(true)
    })
  })
}

export function compareBackupVersions(left, right) {
  if (left.rootPath !== right.rootPath) fail('LIBRARY_ROOT','Choose two versions of the same source folder.')
  const old = new Map(left.entries.map(row => [row.sourcePath,row]))
  const changes=[]
  for (const row of right.entries) {
    const before=old.get(row.sourcePath); old.delete(row.sourcePath)
    const metadata=value => value.rawMeta128Hex || JSON.stringify(value.metadata)
    if (!before) changes.push({path:row.sourcePath,kind:'added'})
    else if (before.type !== row.type || before.size !== row.size || before.sha256 !== row.sha256) changes.push({path:row.sourcePath,kind:'content'})
    else if (metadata(before) !== metadata(row)) changes.push({path:row.sourcePath,kind:'metadata'})
  }
  for (const row of old.values()) changes.push({path:row.sourcePath,kind:'removed'})
  return changes.sort((a,b)=>a.path.localeCompare(b.path))
}

// Filters are view-only. No changes to archive identity or IndexedDB records.
const libraryQuery = value => String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('en-US');
export function filterLibraryVersions(versions, query) {
  const q=libraryQuery(query);
  return versions.filter(row=>!q||[row.filename,row.rootPath,row.firmwareVersion].some(value=>libraryQuery(value).includes(q)));
}
export function filterLibraryEntries(entries, query, kind='all') {
  if (!['all','file','directory'].includes(kind)) fail('LIBRARY_FORMAT','Invalid entry filter.');
  const q=libraryQuery(query);
  return entries.filter(row=>(kind==='all'||kind===row.type)&&(!q||libraryQuery(row.relativePath).includes(q)));
}
