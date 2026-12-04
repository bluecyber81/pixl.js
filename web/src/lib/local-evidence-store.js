// Bounded, immutable local evidence. No BLE, upload/resume or device identity claims.
import { sha256Bytes } from './safe-upload.js'
export const EVIDENCE_LIMITS = Object.freeze({records:96, bytes:32*1024*1024, recordBytes:6*1024*1024})
const DB='allmiibo-local-evidence-v1', STORE='records'
const fail=(code,message)=>{throw Object.assign(new Error(message),{code})}
const request=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
const digest=text=>sha256Bytes(new TextEncoder().encode(text))
const uuid=s=>typeof s==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(s)
const hex=s=>typeof s==='string' && /^[a-f0-9]{64}$/u.test(s)
const kinds=new Set(['capture','intent','outcome','comparison'])
const guard=check=>{if(typeof check==='function')check()}
function validate(row) {
  if(!row || row.schema!==1 || !uuid(row.id) || !hex(row.sha256) || !kinds.has(row.kind) ||
      !Number.isSafeInteger(row.bytes) || row.bytes<2 || row.bytes>EVIDENCE_LIMITS.recordBytes ||
      typeof row.json!=='string' || typeof row.createdAt!=='string' || !Number.isFinite(Date.parse(row.createdAt)) ||
      typeof row.label!=='string' || row.label.length>160 ||
      (row.jobId!==null && !uuid(row.jobId))) fail('EVIDENCE_INVALID','Local evidence is invalid.')
  return row
}
const summary=row=>{validate(row);const {json,...meta}=row;return meta}
export function evidenceError(error,locale='en') {
  const de=locale.startsWith('de')
  if(error?.code==='EVIDENCE_LIMIT') return de?'Berichtspeicher voll (96 Berichte / 32 MiB). Zuerst Berichte exportieren und bewusst entfernen.':'Evidence storage is full (96 records / 32 MiB). Export and explicitly remove records first.'
  if(error?.code==='EVIDENCE_CHANGED') return de?'Der Bericht wurde in einem anderen Tab entfernt oder geändert. Liste aktualisieren.':'The record was removed or changed in another tab. Refresh the list.'
  if(error?.code==='EVIDENCE_INVALID') return de?'Der lokale Bericht ist beschädigt oder unvollständig.':'Local evidence is damaged or incomplete.'
  return de?'Der Bericht konnte nicht zuverlässig im Browser gespeichert werden. Exportieren oder Browserspeicher prüfen.':'The report could not be stored reliably in this browser. Export it or check browser storage.'
}
export function createEvidenceStore({indexedDB=globalThis.indexedDB,timeoutMs=10000}={}) {
  async function open() {
    if(!indexedDB?.open)fail('EVIDENCE_UNAVAILABLE','Local storage unavailable.')
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB,1);let settled=false
      const finish=(error,db)=>{if(settled){db?.close();return}settled=true;clearTimeout(timer);if(error)reject(error);else{db.onversionchange=()=>db.close();resolve(db)}}
      const timer=setTimeout(()=>finish(Object.assign(Error('Local storage blocked.'),{code:'EVIDENCE_BLOCKED'})),timeoutMs)
      req.onblocked=()=>finish(Object.assign(Error('Local storage blocked.'),{code:'EVIDENCE_BLOCKED'}))
      req.onupgradeneeded=()=>{if(settled){req.transaction.abort();return}if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'})}
      req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error)
    })
  }
  async function transaction(mode,work,check) {
    guard(check);const db=await open()
    try {
      guard(check);const tx=db.transaction(STORE,mode,mode==='readwrite'?{durability:'strict'}:undefined),store=tx.objectStore(STORE)
      const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Object.assign(Error('Local storage aborted.'),{code:'EVIDENCE_ABORTED'}))});done.catch(()=>{})
      try {const value=await work(store);guard(check);await done;return value}
      catch(error){try{tx.abort()}catch{}await done.catch(()=>{});throw error}
    } finally {db.close()}
  }
  return {
    async save(kind,value,{label='',jobId=null,check}={}) {
      // Serialize before awaiting. No shared mutable object can change a pending record.
      guard(check);if(!kinds.has(kind) || (jobId!==null&&!uuid(jobId)))fail('EVIDENCE_INVALID','Invalid evidence kind or job.')
      const json=JSON.stringify(value),bytes=new TextEncoder().encode(json).length
      if(bytes>EVIDENCE_LIMITS.recordBytes)fail('EVIDENCE_LIMIT','Evidence record too large.')
      const row={schema:1,id:crypto.randomUUID(),kind,jobId,label:String(label).slice(0,160),createdAt:new Date().toISOString(),bytes,sha256:await digest(json),json};guard(check);validate(row)
      await transaction('readwrite',async store=>{
        const all=await request(store.getAll());all.forEach(validate);guard(check)
        if(all.length>=EVIDENCE_LIMITS.records || all.reduce((n,r)=>n+r.bytes,bytes)>EVIDENCE_LIMITS.bytes)fail('EVIDENCE_LIMIT','Evidence budget exceeded.')
        await request(store.add(row))
      },check)
      return summary(row)
    },
    async list() {return (await transaction('readonly',store=>request(store.getAll()))).map(summary).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))},
    async read(identity) {
      const fixed={id:identity?.id,sha256:identity?.sha256};if(!uuid(fixed.id)||!hex(fixed.sha256))fail('EVIDENCE_INVALID','Invalid record identity.')
      const row=await transaction('readonly',store=>request(store.get(fixed.id)))
      if(!row||row.sha256!==fixed.sha256)fail('EVIDENCE_CHANGED','Evidence changed.')
      validate(row)
      if(new TextEncoder().encode(row.json).length!==row.bytes || await digest(row.json)!==row.sha256)fail('EVIDENCE_INVALID','Evidence digest mismatch.')
      return JSON.parse(row.json)
    },
    async remove(identity) {
      const fixed={id:identity?.id,sha256:identity?.sha256};if(!uuid(fixed.id)||!hex(fixed.sha256))fail('EVIDENCE_INVALID','Invalid record identity.')
      return transaction('readwrite',async store=>{const row=await request(store.get(fixed.id));if(!row||row.sha256!==fixed.sha256)fail('EVIDENCE_CHANGED','Evidence changed.');await request(store.delete(fixed.id));return true})
    },
  }
}
