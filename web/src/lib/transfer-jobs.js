import { sha256Bytes } from './safe-upload.js'
import { validateUploadIntent } from './upload-intent.js'
import { normalizeUploadPhaseObservation } from './upload-phase-recorder.js'

const matches = (a,b) => a && b && a.deviceKey && a.deviceKey===b.deviceKey && a.firmwareVersion && a.firmwareVersion===b.firmwareVersion && a.rootPath && a.rootPath===b.rootPath
export const matchesSavedSelection = (context,current) => Boolean(matches(context,current))
export const bindingDigest = key => key ? sha256Bytes(new TextEncoder().encode(key)) : Promise.resolve(null)
export const matchesIntent = (intent,current) => Boolean(current?.digest && intent?.browserDeviceBinding===current.digest && intent?.rootPath===current.rootPath && intent?.firmwareVersion===current.firmwareVersion)

export function summarizeJob(intent,outcome,comparison) {
  const validOutcome=outcome?.scope==='upload-job-outcome' && outcome.jobId===intent.jobId && outcome.intentSha256===intent.manifestSha256
  const result=validOutcome ? outcome : null
  const files=intent.entries.filter(e=>e.selected), paths=new Set(files.map(e=>e.path))
  const entries=new Map((result?.entries||[]).filter(e=>paths.has(e.path)).map(e=>[e.path,e.result]))
  const written=[...entries.values()].filter(r=>r==='acknowledged'||r==='verified'||r==='acknowledged-location-uncertain').length
  const check=comparison?.jobId===intent.jobId && comparison.referenceDigest===intent.manifestSha256 ? comparison : null
  const counts=field=>{
    if(!check || !['offline-reference-capture-comparison','read-only-job-verification'].includes(check.scope))return null
    if(check.scope==='read-only-job-verification' && check.state!=='complete')return null
    const values=new Map((check.entries||[]).filter(e=>paths.has(e.path)).map(e=>[e.path,e[field]]))
    const comparable=[...values.values()].filter(v=>['matches','differs','absent-in-capture'].includes(v))
    return comparable.length ? {matched:comparable.filter(v=>v==='matches').length,checked:comparable.length} : null
  }
  const verifiedAtCompletion=[...entries.values()].filter(r=>r==='verified').length
  const normalized=normalizeUploadPhaseObservation(result?.phaseObservation)
  const publications=normalized?.operations.filter(op=>op.kind==='directory-publish' && op.outcome==='success' && op.receipt==='accepted').length
  return {id:intent.jobId,target:intent.rootPath,createdAt:intent.createdAt,recordedAt:check?.createdAt||result?.recordedAt||intent.createdAt,
    firmware:intent.firmwareVersion,web:intent.webIdentity?.applicationVersion,webId:intent.webIdentity?.sourceId,device:intent.browserDeviceBinding,
    total:files.length,state:result?.state||'unknown',written:written||null,publications:publications||null,publicationLowerBound:normalized?.capacity?.saturated===true,
    content:counts('content')||(!check && verifiedAtCompletion?{matched:verifiedAtCompletion,checked:verifiedAtCompletion}:null),raw:counts('raw128'),comparison:check,validationState:check?.state,manifest:intent}
}

// The read-only surface is deliberately restricted to revision, payload, and optional Raw128 reads.
export async function verifyJob(intent,{binding,assertCurrent,readRevision,readBytes,readRaw,signal,progress=()=>{},now=()=>new Date().toISOString()}) {
  await validateUploadIntent(intent)
  if(!matchesIntent(intent,binding))throw Error('JOB_BINDING')
  const rows=[],startedAt=now()
  const check=()=>{assertCurrent();if(signal?.aborted)throw Error('JOB_CANCELLED')}
  let state='incomplete',reason=null,before=null,after=null
  try {
    check();before=await readRevision();check()
    if(!/^[a-f0-9]{16}$/i.test(before)||/^0+$/.test(before))throw Error('JOB_REVISION')
    for(const entry of intent.entries.filter(e=>e.selected)){
      check();const data=await readBytes(entry.path,entry.size);check()
      const bytes=new Uint8Array(data instanceof Blob?await data.arrayBuffer():data)
      const content=bytes.byteLength===entry.size && await sha256Bytes(bytes)===entry.sha256?'matches':'differs'
      let raw128='reference-unavailable'
      if(/^[a-f0-9]{256}$/i.test(entry.raw128Hex||'')){
        check();const raw=new Uint8Array(await readRaw(entry.path));check()
        raw128=Array.from(raw,x=>x.toString(16).padStart(2,'0')).join('')===entry.raw128Hex.toLowerCase()?'matches':'differs'
      }
      check();rows.push({path:entry.path,content,raw128});progress(rows.length)
    }
    check();after=await readRevision();check();if(after!==before)throw Error('JOB_REVISION')
    state='complete'
  }catch(error){reason=signal?.aborted?'cancelled':String(error?.code||error?.message||'failed').slice(0,100)}
  return {schemaVersion:1,scope:'read-only-job-verification',jobId:intent.jobId,referenceDigest:intent.manifestSha256,rootPath:intent.rootPath,
    startedAt,createdAt:now(),state,reason,revisionBefore:before,revisionAfter:after,entries:rows,filesystemWritesRequested:0}
}
