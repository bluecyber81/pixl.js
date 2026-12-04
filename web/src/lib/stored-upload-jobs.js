// Named local selections. Both metadata and bytes commit in one IDB transaction.
// These records contain no device-write receipts. Loading requires the original
// device/firmware/folder binding and the ordinary fresh device comparison.
import {restoreUploadDraft, uploadDraftErrorText} from './stored-upload-draft.js'
import {assertWritableDevicePath} from './portable-names.js'
import {sha256Bytes} from './safe-upload.js'

const DB = 'allmiibo-upload-jobs-v1', META = 'jobs', BYTES = 'payloads'
export const UPLOAD_JOB_LIMITS = Object.freeze({maxJobs:8, maxTotalBytes:16*1024*1024, maxJobBytes:2*1024*1024, maxEntries:4096, maxNameLength:80})
const fail = (code,message) => {throw Object.assign(new Error(message),{code})}
const invalid = () => fail('UPLOAD_JOB_INVALID','The saved upload job is invalid or damaged.')
const changed = () => fail('UPLOAD_JOB_CHANGED','The saved upload job changed. Refresh the list.')
const uuid = value => typeof value==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(value)
const hex = value => typeof value==='string' && /^[a-f0-9]{64}$/u.test(value)
const guardOf = ({check=()=>{},signal}={}) => () => {
  if (signal?.aborted) fail('UPLOAD_JOB_CANCELLED','Saving or loading the upload job was cancelled.')
  check()
}
const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
const contextOf = value => {
  if (!value || typeof value.deviceKey!=='string' || !value.deviceKey || value.deviceKey.length>256 ||
      typeof value.firmwareVersion!=='string' || !value.firmwareVersion || value.firmwareVersion.length>100 ||
      typeof value.rootPath!=='string' || !value.rootPath.startsWith('E:/')) invalid()
  return {deviceKey:value.deviceKey,firmwareVersion:value.firmwareVersion,rootPath:assertWritableDevicePath(value.rootPath)}
}
const sameContext = (a,b) => a?.deviceKey===b?.deviceKey && a?.firmwareVersion===b?.firmwareVersion && a?.rootPath===b?.rootPath
const validName = name => typeof name==='string' && name===name.trim() && name.length>0 && name.length<=UPLOAD_JOB_LIMITS.maxNameLength && !/[\u0000-\u001f\u007f-\u009f]/u.test(name)
const identityOf = record => ({id:record.id,publicationId:record.publicationId,fingerprint:record.fingerprint})
const sameIdentity = (record,identity) => !!record && !!identity && record.id===identity.id && record.publicationId===identity.publicationId && record.fingerprint===identity.fingerprint
const validateIdentity = identity => {if (!uuid(identity?.id) || !uuid(identity?.publicationId) || !hex(identity?.fingerprint)) invalid()}
const snapshotIdentity = identity => {
  const copy={id:identity?.id,publicationId:identity?.publicationId,fingerprint:identity?.fingerprint}
  validateIdentity(copy);return copy
}
function validateMeta(record) {
  validateIdentity(record)
  if (record.schema!==1 || !validName(record.name) || !Number.isSafeInteger(record.createdAt) || record.createdAt<=0 ||
      !Number.isSafeInteger(record.fileCount) || record.fileCount<1 || record.fileCount>UPLOAD_JOB_LIMITS.maxEntries ||
      !Number.isSafeInteger(record.totalBytes) || record.totalBytes<0 || record.totalBytes>UPLOAD_JOB_LIMITS.maxJobBytes) invalid()
  if (!sameContext(record.context,contextOf(record.context))) invalid()
}
const summaryOf = record => {
  validateMeta(record)
  return {name:record.name,createdAt:record.createdAt,context:{...record.context},fileCount:record.fileCount,totalBytes:record.totalBytes,identity:identityOf(record),
    ...(hex(record.deviceDigest)?{webVersion:typeof record.webVersion==='string'?record.webVersion:null,webSourceId:hex(record.webSourceId)?record.webSourceId:null,deviceDigest:record.deviceDigest}:{})}
}
function snapshotDraft(draft) {
  if (!draft || draft.schema!==1 || !uuid(draft.id) || !hex(draft.fingerprint) || !Array.isArray(draft.entries) ||
      !draft.entries.length || draft.entries.length>UPLOAD_JOB_LIMITS.maxEntries) invalid()
  let total=0
  return {schema:1,id:draft.id,fingerprint:draft.fingerprint,context:contextOf(draft.context),entries:draft.entries.map(entry=>{
    if (!entry || !(entry.bytes instanceof Uint8Array) || !Number.isSafeInteger(entry.size) || entry.size!==entry.bytes.byteLength) invalid()
    total+=entry.size
    if (total>UPLOAD_JOB_LIMITS.maxJobBytes) fail('UPLOAD_JOB_LIMIT','An upload job cannot exceed 2 MiB.')
    return {relativePath:entry.relativePath,size:entry.size,sha256:entry.sha256,bytes:entry.bytes.slice()}
  })}
}
function storageError(error) {
  if (/^UPLOAD_(?:JOB|DRAFT)_/u.test(error?.code || '')) return error
  const code = error?.name==='QuotaExceededError' ? 'UPLOAD_JOB_QUOTA'
    : error?.name==='ConstraintError' ? 'UPLOAD_JOB_EXISTS'
    : error?.name==='AbortError' ? 'UPLOAD_JOB_CANCELLED'
    : ['SecurityError','NotSupportedError','NotAllowedError','InvalidStateError','VersionError'].includes(error?.name) ? 'UPLOAD_JOB_UNAVAILABLE'
    : ['UnknownError','NotReadableError','NoModificationAllowedError'].includes(error?.name) ? 'UPLOAD_JOB_IO' : null
  return code ? Object.assign(new Error(code),{code,cause:error}) : error
}

export function createUploadJobStore({
  indexedDB=globalThis.indexedDB,randomUUID=()=>crypto.randomUUID(),now=()=>Date.now(),
  setTimer=setTimeout,clearTimer=clearTimeout,openTimeoutMs=10000,
}={}) {
  function openDB() {
    if (!indexedDB?.open) fail('UPLOAD_JOB_UNAVAILABLE','Local browser storage is unavailable.')
    return new Promise((resolve,reject)=>{
      let settled=false,timer
      const req=indexedDB.open(DB,1)
      const finish=(error,db)=>{
        if (settled) {db?.close();return}
        settled=true;clearTimer(timer)
        if (error) reject(error)
        else {db.onversionchange=()=>db.close();resolve(db)}
      }
      timer=setTimer(()=>finish(Object.assign(Error('Local storage did not open.'),{code:'UPLOAD_JOB_BLOCKED'})),openTimeoutMs)
      req.onblocked=()=>finish(Object.assign(Error('Close the other file-manager tabs and try again.'),{code:'UPLOAD_JOB_BLOCKED'}))
      req.onupgradeneeded=()=>{
        if (settled) {req.transaction.abort();return}
        for (const store of [META,BYTES]) if (!req.result.objectStoreNames.contains(store)) req.result.createObjectStore(store)
      }
      req.onsuccess=()=>finish(null,req.result)
      req.onerror=()=>finish(req.error)
    })
  }
  async function transaction(mode,stores,work,options={}) {
    const check=guardOf(options);check()
    const db=await openDB()
    try {
      check()
      const tx=db.transaction(stores,mode),abort=()=>{try{tx.abort()}catch{}}
      options.signal?.addEventListener('abort',abort,{once:true})
      const done=new Promise((resolve,reject)=>{
        tx.oncomplete=()=>resolve()
        tx.onabort=()=>reject(tx.error || Object.assign(Error('Local transaction aborted.'),{name:'AbortError'}))
      })
      done.catch(()=>{})
      try {check();const result=await work(tx,check);check();await done;return result}
      catch(error){abort();await done.catch(()=>{});throw error}
      finally{options.signal?.removeEventListener('abort',abort)}
    } finally {db.close()}
  }
  const rawMeta=(id,options)=>transaction('readonly',[META],tx=>request(tx.objectStore(META).get(id)),options)
  async function removeExact(identity,options={}) {
    // The caller may change its object while IDB requests are pending. Both
    // stores must always use the same fixed key and publication.
    identity=snapshotIdentity(identity)
    return transaction('readwrite',[META,BYTES],async(tx,check)=>{
      const meta=tx.objectStore(META),bytes=tx.objectStore(BYTES)
      const actual=await request(meta.get(identity.id));check()
      if (!sameIdentity(actual,identity)) changed()
      // Also permits explicit removal of a damaged payload; never a newer job.
      await request(meta.delete(identity.id));check()
      await request(bytes.delete(identity.id));check()
      return {deleted:true}
    },options)
  }
  return {
    async save(draft,options={}) {
      const check=guardOf(options);check()
      // Snapshot before the first await: mutation by the caller cannot alter a
      // selection waiting for validation or another tab's IDB transaction.
      const snapshot=snapshotDraft(draft),createdAt=now()
      const name=options.name==null ? `Upload ${new Date(createdAt).toISOString()}` : String(options.name).trim()
      if (!validName(name)) fail('UPLOAD_JOB_NAME','Use a name of 1 to 80 characters without control characters.')
      let published=false,record
      try {
        await restoreUploadDraft(snapshot,snapshot.context,check);check()
        record={schema:1,id:snapshot.id,publicationId:randomUUID(),fingerprint:snapshot.fingerprint,name,createdAt,
          context:{...snapshot.context},fileCount:snapshot.entries.length,totalBytes:snapshot.entries.reduce((total,entry)=>total+entry.size,0)}
        const web=options.webIdentity
        if(web){
          record.deviceDigest=await sha256Bytes(new TextEncoder().encode(record.context.deviceKey));check()
          if(typeof web.applicationVersion==='string' && web.applicationVersion.length<=100)record.webVersion=web.applicationVersion
          if(hex(web.sourceId))record.webSourceId=web.sourceId
        }
        validateMeta(record)
        await transaction('readwrite',[META,BYTES],async(tx,guard)=>{
          const meta=tx.objectStore(META),bytes=tx.objectStore(BYTES)
          const existing=await request(meta.getAll());guard()
          let total=record.totalBytes
          for (const entry of existing) {validateMeta(entry);total+=entry.totalBytes}
          if (existing.some(entry=>entry.id===record.id)) fail('UPLOAD_JOB_EXISTS','This selection is already saved.')
          if (existing.length>=UPLOAD_JOB_LIMITS.maxJobs || total>UPLOAD_JOB_LIMITS.maxTotalBytes) fail('UPLOAD_JOB_LIMIT','The upload queue allows at most 8 jobs and 16 MiB.')
          // The budget check, metadata and all bytes are one transaction. Two
          // tabs cannot both consume the last slot or publish a partial job.
          // Await each request inside this same transaction: if the second
          // request throws synchronously (quota/security), no earlier request
          // is left with an unobserved rejected promise after the abort.
          await request(meta.add(record,record.id));guard()
          await request(bytes.add({identity:identityOf(record),draft:snapshot},record.id));guard()
        },options)
        published=true;check()
        return summaryOf(record)
      } catch(error) {
        if (published) {
          try {await removeExact(identityOf(record))}
          catch(rollbackError) {
            if (rollbackError?.code!=='UPLOAD_JOB_CHANGED') throw Object.assign(Error('The job may have been saved. Refresh before retrying.'),{code:'UPLOAD_JOB_COMMIT_UNCERTAIN',cause:error})
          }
        }
        throw storageError(error)
      }
    },
    async list(options={}) {
      try {
        const records=await transaction('readonly',[META],tx=>request(tx.objectStore(META).getAll()),options)
        guardOf(options)()
        return records.map(summaryOf).sort((a,b)=>a.createdAt-b.createdAt || a.identity.id.localeCompare(b.identity.id))
      } catch(error) {throw storageError(error)}
    },
    async read(identity,options={}) {
      try {
        identity=snapshotIdentity(identity)
        const context=options.context==null ? options.context : {deviceKey:options.context.deviceKey,firmwareVersion:options.context.firmwareVersion,rootPath:options.context.rootPath}
        const check=guardOf(options);check()
        const {record,payload}=await transaction('readonly',[META,BYTES],async(tx,guard)=>{
          const record=await request(tx.objectStore(META).get(identity.id));guard()
          if (!sameIdentity(record,identity)) changed()
          const payload=await request(tx.objectStore(BYTES).get(identity.id));guard()
          return {record,payload}
        },options);check()
        validateMeta(record)
        if (!sameIdentity(payload?.identity,identity)) invalid()
        const draft=snapshotDraft(payload.draft)
        if (draft.id!==record.id || draft.fingerprint!==record.fingerprint || !sameContext(draft.context,record.context) ||
            draft.entries.length!==record.fileCount || draft.entries.reduce((total,entry)=>total+entry.size,0)!==record.totalBytes) invalid()
        await restoreUploadDraft(draft,context,check);check()
        if (!sameIdentity(await rawMeta(identity.id,options),identity)) changed()
        check();return draft
      } catch(error) {throw storageError(error)}
    },
    async remove(identity,options={}) {
      try {const result=await removeExact(identity,options);guardOf(options)();return result}
      catch(error){throw storageError(error)}
    },
  }
}

export function uploadJobErrorText(error,locale='en') {
  if (error?.code?.startsWith?.('UPLOAD_DRAFT_')) return uploadDraftErrorText(error,locale.startsWith('de')?'de_DE':'en')
  const messages={
    UPLOAD_JOB_INVALID:['Der gespeicherte Auftrag ist beschädigt. Dateien erneut auswählen oder den Auftrag löschen.','The saved job is damaged. Select the files again or delete the job.'],
    UPLOAD_JOB_CHANGED:['Der Auftrag wurde in einem anderen Tab geändert. Liste aktualisieren.','The job changed in another tab. Refresh the list.'],
    UPLOAD_JOB_NAME:['Bitte einen Namen mit 1 bis 80 Zeichen ohne Steuerzeichen verwenden.','Use a name of 1 to 80 characters without control characters.'],
    UPLOAD_JOB_EXISTS:['Diese Auswahl ist bereits gespeichert. Den vorhandenen Auftrag laden oder löschen.','This selection is already saved. Load or delete the existing job.'],
    UPLOAD_JOB_LIMIT:['Maximal 8 Aufträge mit zusammen 16 MiB und je höchstens 2 MiB speichern. Zuerst einen Auftrag löschen.','Save at most 8 jobs totalling 16 MiB, with at most 2 MiB each. Delete a job first.'],
    UPLOAD_JOB_QUOTA:['Der Browserspeicher ist voll. Der neue Auftrag wurde nicht gespeichert; vorhandene Aufträge bleiben erhalten.','Browser storage is full. The new job was not saved; existing jobs remain available.'],
    UPLOAD_JOB_UNAVAILABLE:['Lokaler Browserspeicher ist nicht verfügbar. Einstellungen oder Browser prüfen.','Local browser storage is unavailable. Check the browser or its settings.'],
    UPLOAD_JOB_IO:['Der Auftrag konnte nicht zuverlässig gelesen oder gespeichert werden. Liste aktualisieren und erneut prüfen.','The job could not be read or stored reliably. Refresh the list and check again.'],
    UPLOAD_JOB_BLOCKED:['Der Browserspeicher antwortet nicht. Andere Dateimanager-Tabs schließen und erneut versuchen.','Browser storage is blocked. Close other file-manager tabs and try again.'],
    UPLOAD_JOB_CANCELLED:['Speichern oder Laden wurde abgebrochen.','Saving or loading was cancelled.'],
    UPLOAD_JOB_COMMIT_UNCERTAIN:['Der Auftrag könnte gespeichert sein. Vor einem erneuten Versuch die Liste aktualisieren.','The job may have been saved. Refresh the list before retrying.'],
  }
  return messages[error?.code]?.[locale.startsWith('de')?0:1] || String(error?.message || error)
}
