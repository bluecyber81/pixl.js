import { sha256Bytes, snapshotFile } from './safe-upload.js'
import { assertWritableDevicePath } from './portable-names.js'
import { syncSourcesOf } from './sync-plan.js'
import { normalizeUploadPhaseObservation } from './upload-phase-recorder.js'
const fail=(message,code='UPLOAD_INTENT_INVALID')=>{throw Object.assign(new Error(message),{code})}
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/u.test(s)
export async function makeUploadIntent({rootPath,files,selectedPaths,plan=null,firmwareVersion,webIdentity,firmwareReference,browserDeviceBinding,kind='folder-sync',check=()=>{}}) {
  check();const root=assertWritableDevicePath(rootPath),source=syncSourcesOf(files,root)
  const selection=selectedPaths==null?new Set(source.files.keys()):new Set(selectedPaths)
  if(!selection.size || selection.size!==(selectedPaths?.length??source.files.size) || [...selection].some(p=>!source.files.has(p)))fail('Invalid upload selection.')
  const entries=[],snapshots=[]
  for(const entry of source.files.values()) {
    check();const bytes=await snapshotFile(entry.file);check();const sha256=await sha256Bytes(bytes);check()
    const planned=plan?.entries?.find(e=>e.targetPath===entry.targetPath)
    if(plan&&(!planned || planned.size!==bytes.length || planned.sha256!==sha256))fail('Source changed after comparison.','SYNC_LOCAL_CHANGED')
    entries.push({path:entry.targetPath,relativePath:entry.relativePath,size:bytes.length,sha256,selected:selection.has(entry.targetPath),comparison:planned?.status??'not-compared',raw128Hex:null})
    snapshots.push({relativePath:entry.relativePath,file:new Blob([bytes])})
  }
  const reference=firmwareReference&&firmwareReference.firmwareVersion===firmwareVersion?firmwareReference:null
  const intent={schemaVersion:1,scope:'immutable-upload-intent',jobId:crypto.randomUUID(),createdAt:new Date().toISOString(),kind,rootPath:root,
    firmwareVersion,browserDeviceBinding:browserDeviceBinding||null,webIdentity:JSON.parse(JSON.stringify(webIdentity??null)),
    firmwareReference:reference?{board:reference.board,sourceId:reference.sourceId??null,engineSha256:reference.engineSha256??null,applicationCounter:reference.applicationCounter??null}:null,
    identityScope:'browser-session-and-package-reference-not-physical-device-attestation',planFingerprint:plan?.fingerprint??null,entries,
    filesSelected:selection.size,totalSelectedBytes:entries.filter(e=>e.selected).reduce((n,e)=>n+e.size,0),filesystemWritesRequested:0}
  intent.manifestSha256=await sha256Bytes(new TextEncoder().encode(JSON.stringify(intent)));check()
  return {intent:freeze(intent),files:snapshots}
}
export async function validateUploadIntent(value) {
  if(value?.schemaVersion!==1 || value.scope!=='immutable-upload-intent' || !hash(value.manifestSha256) || !Array.isArray(value.entries) || !value.entries.length || value.entries.length>4096)fail('Invalid intent manifest.')
  const {manifestSha256,...body}=value
  if(await sha256Bytes(new TextEncoder().encode(JSON.stringify(body)))!==manifestSha256)fail('Intent manifest hash mismatch.')
  const root=assertWritableDevicePath(value.rootPath),prefix=root.endsWith('/')?root:root+'/',seen=new Set()
  for(const e of value.entries){if(!e.path?.startsWith(prefix)||assertWritableDevicePath(e.path)!==e.path||seen.has(e.path)||!hash(e.sha256)||!Number.isSafeInteger(e.size)||e.size<0||e.size>2097152||typeof e.selected!=='boolean')fail('Invalid intent entry.');seen.add(e.path)}
  return value
}
export function uploadOutcome(intent,{state='incomplete',job=null,confirmedPaths=[],verifiedPaths=[],measurement=null,phaseObservation=null,error=null}={}) {
  const allowed=new Set(intent.entries.filter(e=>e.selected).map(e=>e.path)),confirmed=new Set(confirmedPaths),verified=new Set(verifiedPaths)
  const acknowledged=new Set(job?.acknowledgedOnly??[])
  const pendingStage=job?.state!=='complete'&&(job?.newFolderUpload||job?.leafUpload)
  let phases=null;try{phases=normalizeUploadPhaseObservation(phaseObservation)}catch{/* timing evidence cannot prevent the upload receipt */}
  for(const row of job?.completed??[]){const path=typeof row==='string'?row:row.path??row.targetPath;if(allowed.has(path)){confirmed.add(path);if(job?.state==='complete'&&!acknowledged.has(path))verified.add(path)}}
  return Object.freeze({schemaVersion:1,scope:'upload-job-outcome',receiptId:crypto.randomUUID(),jobId:intent.jobId,intentSha256:intent.manifestSha256,recordedAt:new Date().toISOString(),state,
    entries:[...allowed].map(path=>({path,result:verified.has(path)?'verified':confirmed.has(path)?pendingStage?'acknowledged-location-uncertain':'acknowledged':'unknown'})),measurement,...(phases?{phaseObservation:phases}:{}),
    error:error?{code:String(error.code||error.name||'FAILED'),message:String(error.message||error).slice(0,1000)}:null,
    limitation:'An unknown result is neither proof of absence nor authorization to retry. Local receipts are not physical-device identity proof.'})
}
