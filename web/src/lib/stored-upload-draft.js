// Opt-in local upload selection. Not a write receipt or a saved device inventory.
// Restore always feeds the ordinary read-only compare flow, then explicit Run.
import { syncSourcesOf, SYNC_LIMITS } from './sync-plan.js'
import { sha256Bytes, snapshotFile } from './safe-upload.js'
import { assertWritableDevicePath } from './portable-names.js'
const DB = 'allmiibo-upload-draft-v1', STORE = 'draft', KEY = 'current'
const MAX_BYTES = 2 * 1024 * 1024
const fail = (code, message) => { throw Object.assign(new Error(message), {code}) }
const invalid = () => fail('UPLOAD_DRAFT_INVALID', 'The local upload draft is invalid or damaged.')
const changed = () => fail('UPLOAD_DRAFT_CHANGED', 'The local upload draft changed. Open it again.')
const contextOf = value => {
  if (!value || typeof value.deviceKey !== 'string' || !value.deviceKey || value.deviceKey.length > 256 ||
      typeof value.firmwareVersion !== 'string' || !value.firmwareVersion || value.firmwareVersion.length > 100 ||
      typeof value.rootPath !== 'string' || !value.rootPath.startsWith('E:/')) invalid()
  return {deviceKey:value.deviceKey, firmwareVersion:value.firmwareVersion, rootPath:assertWritableDevicePath(value.rootPath)}
}
const same = (a,b) => a.deviceKey === b.deviceKey && a.firmwareVersion === b.firmwareVersion && a.rootPath === b.rootPath
const hex = s => typeof s === 'string' && /^[a-f0-9]{64}$/u.test(s)
const uuid = s => typeof s === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(s)
const checkBytes = (total) => { if (!Number.isSafeInteger(total) || total < 0 || total > MAX_BYTES) fail('UPLOAD_DRAFT_LIMIT','The draft exceeds the 2 MiB LCD volume size.') }
async function fingerprint(draft) {
  return sha256Bytes(new TextEncoder().encode(JSON.stringify([draft.schema,draft.id,draft.context,draft.entries.map(e=>[e.relativePath,e.size,e.sha256])])))
}
export async function makeUploadDraft(context, files, check = () => {}) {
  const bound = contextOf(context)
  const source = syncSourcesOf(files,bound.rootPath)
  checkBytes(source.bytesTotal)
  const entries = []
  for (const entry of source.files.values()) {
    check(); const bytes = await snapshotFile(entry.file); check()
    const sha256 = await sha256Bytes(bytes); check()
    entries.push({relativePath:entry.relativePath,size:bytes.byteLength,sha256,bytes})
  }
  const draft = {schema:1,id:crypto.randomUUID(),context:bound,entries}
  draft.fingerprint = await fingerprint(draft); check()
  return draft
}
export async function restoreUploadDraft(draft, context, check = () => {}) {
  if (!draft || draft.schema !== 1 || !uuid(draft.id) || !hex(draft.fingerprint) || !Array.isArray(draft.entries) ||
      !draft.entries.length || draft.entries.length > SYNC_LIMITS.maxEntries) invalid()
  const bound = contextOf(draft.context)
  if (!same(bound,contextOf(context))) fail('UPLOAD_DRAFT_IDENTITY','Reconnect the original device, firmware and destination folder.')
  let total = 0; const files=[]
  for (const entry of draft.entries) {
    if (!entry || typeof entry.relativePath !== 'string' || !(entry.bytes instanceof Uint8Array) ||
        !Number.isSafeInteger(entry.size) || entry.size !== entry.bytes.byteLength || !hex(entry.sha256)) invalid()
    total += entry.size; checkBytes(total)
    // Blob copies its input; the restored bytes are not a shared mutable view.
    files.push({relativePath:entry.relativePath,file:new Blob([entry.bytes])})
  }
  syncSourcesOf(files,bound.rootPath)
  if (await fingerprint({...draft,context:bound}) !== draft.fingerprint) invalid()
  for (let i=0;i<files.length;i++) {
    check(); if (await sha256Bytes(await snapshotFile(files[i].file)) !== draft.entries[i].sha256) invalid(); check()
  }
  return files
}
const DIRECTORY = 'allmiibo-upload-drafts-v2'
const LOCK = 'allmiibo-upload-draft-store-v2'
const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
const storageError = error => {
  if (error?.code?.startsWith?.('UPLOAD_DRAFT_')) return error
  const code = error?.name === 'QuotaExceededError' ? 'UPLOAD_DRAFT_QUOTA'
    : error?.name === 'ConstraintError' ? 'UPLOAD_DRAFT_EXISTS'
    : error?.name === 'AbortError' ? 'UPLOAD_DRAFT_CANCELLED'
    : ['SecurityError','NotSupportedError','NotAllowedError','InvalidStateError','VersionError'].includes(error?.name) ? 'UPLOAD_DRAFT_UNAVAILABLE'
    : ['UnknownError','NotReadableError','NoModificationAllowedError'].includes(error?.name) ? 'UPLOAD_DRAFT_IO'
    : null
  return code ? Object.assign(new Error(code), {code, cause:error}) : error
}
const guardOf = ({check = () => {}, signal} = {}) => () => {
  if (signal?.aborted) fail('UPLOAD_DRAFT_CANCELLED','Saving or loading the draft was cancelled.')
  check()
}
export const draftIdentity = draft => draft == null ? null : {
  id:draft.id, fingerprint:draft.fingerprint,
  ...(draft.storageId == null ? {} : {storageId:draft.storageId}),
}
const sameIdentity = (a,b) => !!a && !!b && a.id === b.id && a.fingerprint === b.fingerprint && a.storageId === b.storageId
const payloadName = record => uuid(record?.storageId) ? `${record.storageId}.bin` : null

// The metadata and bytes of the IDB backend share a transaction. OPFS cannot
// participate in that transaction: close and verify a uniquely named payload
// first, then publish its manifest with IDB.add. Never replace a current draft.
// Web Locks protect OPFS writes/cleanup between tabs; without them, use IDB.
export function createUploadDraftStore({
  indexedDB = globalThis.indexedDB, storage = globalThis.navigator?.storage,
  locks = globalThis.navigator?.locks, randomUUID = () => crypto.randomUUID(),
  setTimer = setTimeout, clearTimer = clearTimeout, openTimeoutMs = 10000,
} = {}) {
  function openDB() {
    if (!indexedDB?.open) fail('UPLOAD_DRAFT_UNAVAILABLE','Local browser storage is unavailable.')
    return new Promise((resolve,reject) => {
      let settled = false, timer
      const req = indexedDB.open(DB,1)
      const finish = (error,db) => {
        if (settled) {db?.close();return}
        settled=true;clearTimer(timer)
        if (error) reject(error)
        else {db.onversionchange=()=>db.close();resolve(db)}
      }
      timer=setTimer(()=>finish(Object.assign(Error('Local storage did not open.'),{code:'UPLOAD_DRAFT_BLOCKED'})),openTimeoutMs)
      req.onblocked=()=>finish(Object.assign(Error('Close the other file-manager tabs and try again.'),{code:'UPLOAD_DRAFT_BLOCKED'}))
      req.onupgradeneeded=()=>{
        if (settled) {req.transaction.abort();return}
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE)
      }
      req.onsuccess=()=>finish(null,req.result)
      req.onerror=()=>finish(req.error)
    })
  }
  async function transaction(mode, work, options = {}) {
    const check=guardOf(options);check()
    const db=await openDB()
    try {
      check()
      const tx=db.transaction(STORE,mode)
      const abort=()=>{try{tx.abort()}catch{}}
      options.signal?.addEventListener('abort',abort,{once:true})
      const done=new Promise((resolve,reject)=>{
        tx.oncomplete=()=>resolve()
        tx.onabort=()=>reject(tx.error || Object.assign(Error('Local transaction aborted.'),{name:'AbortError'}))
      })
      done.catch(()=>{})
      try {check();const result=await work(tx.objectStore(STORE),check);await done;return result}
      catch(error){abort();await done.catch(()=>{});throw error}
      finally {options.signal?.removeEventListener('abort',abort)}
    } finally {db.close()}
  }
  const raw = options => transaction('readonly',store=>request(store.get(KEY)),options)
  async function withLock(mode, options, work) {
    const check=guardOf(options);check()
    try {
      if (!locks?.request) return await work(false,check)
      let entered=false
      try {
        return await locks.request(LOCK,{mode,...(options.signal ? {signal:options.signal} : {})},()=>{
          entered=true;check();return work(true,check)
        })
      } catch(error) {
        // Some private/restricted contexts expose the API but cannot acquire it.
        // Only fall back before entering: never repeat a partly committed write.
        if (!entered && ['NotSupportedError','SecurityError'].includes(error?.name)) {check();return await work(false,check)}
        throw error
      }
    } catch(error) {throw storageError(error)}
  }
  async function directory(create) {
    if (!storage?.getDirectory) fail('UPLOAD_DRAFT_UNAVAILABLE','This browser cannot open the stored draft payload.')
    const root=await storage.getDirectory()
    return root.getDirectoryHandle(DIRECTORY,{create})
  }
  async function removePayload(dir,name) {
    try {await dir.removeEntry(name);return true}
    catch(error) {if (error?.name==='NotFoundError') return true;return false}
  }
  async function collectOrphans(dir,current,check) {
    const keep=current?.schema===2 && current.backend==='opfs' ? payloadName(current) : null
    for await (const [name,handle] of dir.entries()) {
      check()
      if (handle.kind==='file' && name!==keep && uuid(name.slice(0,-4)) && name.endsWith('.bin')) await removePayload(dir,name)
    }
  }
  function snapshotDraft(draft) {
    if (!draft || draft.schema!==1 || !uuid(draft.id) || !hex(draft.fingerprint) || !Array.isArray(draft.entries) ||
        !draft.entries.length || draft.entries.length>SYNC_LIMITS.maxEntries) invalid()
    let total=0
    return {schema:draft.schema,id:draft.id,fingerprint:draft.fingerprint,context:contextOf(draft.context),entries:draft.entries.map(entry=>{
      if (!entry || !(entry.bytes instanceof Uint8Array) || !Number.isSafeInteger(entry.size) || entry.size!==entry.bytes.byteLength) invalid()
      total+=entry.size;checkBytes(total)
      return {relativePath:entry.relativePath,size:entry.size,sha256:entry.sha256,bytes:entry.bytes.slice()}
    })}
  }
  function manifestOf(draft,backend) {
    let offset=0
    const entries=draft.entries.map(entry=>{
      const record={relativePath:entry.relativePath,size:entry.size,sha256:entry.sha256,offset}
      offset+=entry.size
      if (backend==='indexeddb') record.bytes=entry.bytes
      return record
    })
    const storageId=randomUUID();if (!uuid(storageId)) invalid()
    return {schema:2,id:draft.id,fingerprint:draft.fingerprint,context:draft.context,storageId,backend,entries,totalBytes:offset}
  }
  function validateManifest(record) {
    if (!record || record.schema!==2 || !uuid(record.storageId) || !uuid(record.id) || !hex(record.fingerprint) ||
        !['opfs','indexeddb'].includes(record.backend) || !Array.isArray(record.entries) ||
        !record.entries.length || record.entries.length>SYNC_LIMITS.maxEntries) invalid()
    let offset=0
    for (const entry of record.entries) {
      if (!entry || !Number.isSafeInteger(entry.size) || entry.size<0 || entry.offset!==offset) invalid()
      offset+=entry.size;checkBytes(offset)
    }
    if (record.totalBytes!==offset) invalid()
    contextOf(record.context)
  }
  async function hydrate(record,check,dir) {
    check()
    if (record.schema===1) {
      const legacy=snapshotDraft(record)
      await restoreUploadDraft(legacy,legacy.context,check)
      return legacy
    }
    validateManifest(record)
    let bytes
    if (record.backend==='opfs') {
      try {
        dir ||= await directory(false);check()
        const file=await (await dir.getFileHandle(payloadName(record))).getFile();check()
        if (file.size!==record.totalBytes) invalid()
        bytes=new Uint8Array(await file.arrayBuffer());check()
      } catch(error) {
        if (error?.name==='NotFoundError') fail('UPLOAD_DRAFT_MISSING','The browser removed the saved files. Select them again or delete the draft.')
        throw error
      }
    }
    const draft={schema:1,id:record.id,fingerprint:record.fingerprint,context:record.context,
      storageId:record.storageId,backend:record.backend,
      entries:record.entries.map(entry=>({relativePath:entry.relativePath,size:entry.size,sha256:entry.sha256,
        bytes:record.backend==='opfs' ? bytes.slice(entry.offset,entry.offset+entry.size) : entry.bytes}))}
    await restoreUploadDraft(draft,draft.context,check);check()
    return draft
  }
  async function removeManifest(expected,options) {
    return transaction('readwrite',async(store,check)=>{
      const actual=await request(store.get(KEY));check()
      if (!sameIdentity(draftIdentity(actual),expected)) changed()
      await request(store.delete(KEY));return actual
    },options)
  }
  return {
    async save(draft, options = {}) {
      guardOf(options)()
      // Copy before waiting for a lock: callers cannot mutate queued selections.
      const snapshot=snapshotDraft(draft)
      return withLock('exclusive',options,async(locked,check)=>{
        await restoreUploadDraft(snapshot,snapshot.context,check);check()
        let current=await raw(options);check()
        if (current!=null) fail('UPLOAD_DRAFT_EXISTS','A saved draft already exists. Load it or explicitly delete it first.')
        let dir=null
        if (locked && storage?.getDirectory) {
          try {dir=await directory(true)}
          catch(error) {if (!['NotSupportedError','SecurityError','NotAllowedError','InvalidStateError'].includes(error?.name)) throw error}
          check()
        }
        let record=manifestOf(snapshot,dir?'opfs':'indexeddb')
        let ownedName=null, published=false
        try {
          if (dir) {
            // The exclusive lock means no other supported writer has an
            // unpublished payload. Crash leftovers are safe to remove here.
            await collectOrphans(dir,current,check);check()
            const name=payloadName(record)
            const handle=await dir.getFileHandle(name,{create:true});ownedName=name;check()
            let writable=null
            if (typeof handle.createWritable==='function' && typeof handle.getFile==='function') {
              try {writable=await handle.createWritable()}
              catch(error) {if (!['NotSupportedError','SecurityError','NotAllowedError'].includes(error?.name)) throw error}
            }
            if (!writable) {
              check()
              // Some browsers expose OPFS but not its asynchronous writer.
              // No byte write has begun; a complete IDB record is safe here.
              await removePayload(dir,ownedName);ownedName=null
              record=manifestOf(snapshot,'indexeddb')
            } else {
              let closed=false
              try {
                check()
                const bytes=new Uint8Array(record.totalBytes)
                for (let i=0;i<record.entries.length;i++) {check();bytes.set(snapshot.entries[i].bytes,record.entries[i].offset)}
                await writable.write(bytes);check()
                await writable.close();closed=true;check()
              } finally {if (!closed) {try {await writable.abort()}catch{}}}
              await hydrate(record,check,dir);check()
            }
          }
          // add, not put: even an older tab without Web Locks cannot overwrite.
          await transaction('readwrite',(store,guard)=>{guard();return request(store.add(record,KEY))},options)
          published=true;check()
          return {identity:draftIdentity(record),backend:record.backend,totalBytes:record.totalBytes}
        } catch(error) {
          if (published) {
            // A cancelled session after commit rolls back only this publication.
            // A newer publication of the same logical draft has another storageId.
            try {await removeManifest(draftIdentity(record),{})}catch(rollbackError) {
              if (rollbackError?.code!=='UPLOAD_DRAFT_CHANGED') {
                // Keep possibly referenced bytes; a future read remains complete.
                throw Object.assign(Error('Draft may have been saved; reopen it before trying again.'),{code:'UPLOAD_DRAFT_COMMIT_UNCERTAIN',cause:error})
              }
            }
          }
          if (ownedName) await removePayload(dir,ownedName)
          throw error
        }
      })
    },
    async read(options = {}) {
      return withLock('shared',options,async(_locked,check)=>{
        const record=await raw(options);check()
        if (record==null) return undefined
        const draft=await hydrate(record,check);check()
        // Also protects a reader when Web Locks are unavailable or an older tab
        // deletes/replaces a draft while its payload is being read and hashed.
        if (!sameIdentity(draftIdentity(record),draftIdentity(await raw(options)))) changed()
        check();return draft
      })
    },
    async identity(options = {}) {
      // Reading just metadata allows explicit deletion of a missing/corrupt payload.
      return withLock('shared',options,async(_locked,check)=>{
        const record=await raw(options);check()
        return draftIdentity(record)
      })
    },
    async delete(expected, options = {}) {
      // Capture the publication selected by the user before waiting for another
      // tab's lock. A reactive/UI identity object may be reused while queued;
      // it must not redirect deletion to a newly published draft.
      expected = expected && draftIdentity(expected)
      return withLock('exclusive',options,async(_locked,check)=>{
        check();const record=await removeManifest(expected,options)
        let cleanupPending=false
        if (record?.schema===2 && record.backend==='opfs' && payloadName(record)) {
          try {cleanupPending=!await removePayload(await directory(false),payloadName(record))}
          catch(error) {cleanupPending=error?.name!=='NotFoundError'}
        }
        return {cleanupPending}
      })
    },
  }
}
// Resolve browser capabilities when the operation starts, not at module import.
export const saveUploadDraft = (draft,options) => createUploadDraftStore().save(draft,options)
export const readUploadDraft = options => createUploadDraftStore().read(options)
export const readUploadDraftIdentity = options => createUploadDraftStore().identity(options)
export const deleteUploadDraft = (expected,options) => createUploadDraftStore().delete(expected,options)

// Called only by the explicit Save action. Refusal is not a storage failure;
// neither a grant nor OPFS protects against the user clearing browser data.
export async function requestUploadDraftPersistence(storage = globalThis.navigator?.storage) {
  try {return await storage?.persisted?.() || await storage?.persist?.() || false}
  catch {return false}
}

export function uploadDraftErrorText(error, locale = 'en') {
  const messages={
    UPLOAD_DRAFT_INVALID:['Der lokale Entwurf ist beschädigt. Dateien erneut auswählen oder den Entwurf löschen.','The local draft is damaged. Select the files again or delete the draft.'],
    UPLOAD_DRAFT_IDENTITY:['Ursprüngliches Gerät, Firmware und Zielordner erneut wählen.','Reconnect the original device, firmware and destination folder.'],
    UPLOAD_DRAFT_LIMIT:['Der Entwurf überschreitet das Limit von 2 MiB.','The draft exceeds the 2 MiB limit.'],
    UPLOAD_DRAFT_EXISTS:['Ein Entwurf ist bereits gespeichert. Erst laden oder ausdrücklich löschen.','A draft is already saved. Load or explicitly delete it first.'],
    UPLOAD_DRAFT_CHANGED:['Der Entwurf wurde in einem anderen Tab geändert. Erneut öffnen.','The draft changed in another tab. Open it again.'],
    UPLOAD_DRAFT_QUOTA:['Der Browserspeicher ist voll. Es wurde kein neuer Entwurf gespeichert. Speicher freigeben und erneut versuchen.','Browser storage is full. No new draft was saved. Free some space and try again.'],
    UPLOAD_DRAFT_UNAVAILABLE:['Lokaler Browserspeicher ist nicht verfügbar. Einstellungen oder Browser prüfen.','Local browser storage is unavailable. Check the browser or its settings.'],
    UPLOAD_DRAFT_IO:['Die lokalen Dateien konnten nicht zuverlässig gelesen oder gespeichert werden. Entwurf erneut öffnen und prüfen.','Local files could not be read or stored reliably. Open and check the draft again.'],
    UPLOAD_DRAFT_BLOCKED:['Der Browserspeicher antwortet nicht. Andere Dateimanager-Tabs schließen und erneut versuchen.','Browser storage is blocked. Close other file-manager tabs and try again.'],
    UPLOAD_DRAFT_CANCELLED:['Speichern oder Laden wurde abgebrochen.','Saving or loading was cancelled.'],
    UPLOAD_DRAFT_MISSING:['Der Browser hat die gespeicherten Dateien entfernt. Dateien erneut auswählen oder den Entwurf löschen.','The browser removed the saved files. Select them again or delete the draft.'],
    UPLOAD_DRAFT_COMMIT_UNCERTAIN:['Der Entwurf könnte gespeichert sein. Vor einem erneuten Versuch erst laden und prüfen.','The draft may have been saved. Load and check it before trying again.'],
  }
  return messages[error?.code]?.[locale==='de_DE'?0:1] || String(error?.message || error)
}
