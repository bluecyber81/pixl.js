import { sha256Bytes } from './safe-upload.js'
import { validateUploadIntent } from './upload-intent.js'
import { assertPortableEntryName, assertWritableDevicePath } from './portable-names.js'
const fail=message=>{throw Object.assign(new Error(message),{code:'EVIDENCE_COMPARISON_INVALID'})}
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/u.test(s)
const raw=s=>typeof s==='string'&&/^[a-f0-9]{256}$/u.test(s)
const hexBytes=s=>Uint8Array.from(s.match(/../gu)??[],v=>parseInt(v,16))
const inRoot=(root,path)=>path===root||path.startsWith(root.endsWith('/')?root:root+'/')
export async function validateCapture(report) {
  if(report?.schemaVersion!==1||report.scope!=='read-only-interrupted-transfer-census'||report.rootPath!=='E:/Q2128A0'||!['captured','incomplete'].includes(report.status)||!Array.isArray(report.files)||report.files.length>256||!Array.isArray(report.directories)||report.directories.length>64)fail('Invalid read-only capture.')
  const found=new Map();let total=0
  for(const entry of report.files) {
    if(typeof entry.path!=='string'||!inRoot(report.rootPath,entry.path)||assertWritableDevicePath(entry.path)!==entry.path||found.has(entry.path)||!Number.isSafeInteger(entry.size)||entry.size<0||entry.size>2097152||!hash(entry.sha256)||!raw(entry.raw128Hex)||typeof entry.contentHex!=='string'||entry.contentHex.length!==entry.size*2||!/^[a-f0-9]*$/u.test(entry.contentHex))fail('Invalid captured file.')
    total+=entry.size;if(total>2097152)fail('Capture exceeds volume limit.')
    if(await sha256Bytes(hexBytes(entry.contentHex))!==entry.sha256)fail('Captured content hash mismatch.')
    found.set(entry.path,entry)
  }
  if(total!==report.fileBytes)fail('Captured byte total mismatch.')
  const dirs=new Set()
  for(const d of report.directories){if(typeof d.path!=='string'||!inRoot(report.rootPath,d.path)||assertWritableDevicePath(d.path)!==d.path||dirs.has(d.path)||found.has(d.path)||!raw(d.raw128Hex))fail('Invalid captured directory.');dirs.add(d.path)}
  let closed=report.status==='captured'&&!report.error&&/^[a-f0-9]{16}$/u.test(report.revisionBefore??'')&&!/^0{16}$/u.test(report.revisionBefore)&&report.revisionBefore===report.revisionAfter&&report.identity?.board==='LCD'&&report.identity?.mounted===true&&dirs.has(report.rootPath)
  closed=closed&&Array.isArray(report.listingBefore)&&Array.isArray(report.listingAfter)&&JSON.stringify(report.listingBefore)===JSON.stringify(report.listingAfter)&&report.listingBefore.length===dirs.size
  if(closed){
    const listedDirs=new Set(),children=new Set();let entries=0
    for(const listing of report.listingBefore){
      if(!dirs.has(listing.path)||listedDirs.has(listing.path)||!Array.isArray(listing.entries)){closed=false;break}listedDirs.add(listing.path)
      for(const row of listing.entries){
        entries++;if(entries>256||!row.name||row.name.includes('/')||row.path!==listing.path+'/'+row.name||children.has(row.path)||![0,1].includes(row.type)){closed=false;break}
        assertPortableEntryName(row.name);children.add(row.path)
        if(row.type===0?(!found.has(row.path)||found.get(row.path).size!==row.size):!dirs.has(row.path))closed=false
      }
    }
    if([...found.keys(),...[...dirs].filter(p=>p!==report.rootPath)].some(p=>!children.has(p)))closed=false
  }
  return {report,found,closed}
}
export async function referenceFromFiles(files,rootPath='E:/Q2128A0/R1/Collection') {
  const root=assertWritableDevicePath(rootPath),rows=[],seen=new Set();let total=0
  for(const file of files){
    if(rows.length>=4096||!Number.isSafeInteger(file.size)||file.size<0||file.size>2097152)fail('Invalid reference file size.')
    // Flat original selection is explicit. Never strip arbitrary directory prefixes.
    assertPortableEntryName(file.name);const path=assertWritableDevicePath(root+'/'+file.name)
    if(seen.has(path))fail('Duplicate reference file name.');seen.add(path);total+=file.size;if(total>16*1024*1024)fail('Reference too large.')
    const bytes=await file.arrayBuffer();if(bytes.byteLength!==file.size)fail('Reference size changed.')
    rows.push({path,size:file.size,sha256:await sha256Bytes(new Uint8Array(bytes)),raw128Hex:null})
  }
  if(!rows.length)fail('Select reference files.')
  return {schemaVersion:1,scope:'user-selected-local-reference',rootPath:root,provenance:'selected-files-hashed-now-not-authenticated-historical-originals',files:rows}
}
async function referenceRows(reference) {
  if(reference?.scope==='immutable-upload-intent') {
    await validateUploadIntent(reference)
    return {root:reference.rootPath,rows:reference.entries,jobId:reference.jobId,referenceDigest:reference.manifestSha256,provenance:'immutable-upload-intent'}
  }
  if(!Array.isArray(reference?.files)||!reference.files.length||reference.files.length>4096)fail('Invalid reference manifest.')
  const root=assertWritableDevicePath(reference.rootPath),seen=new Set()
  const rows=reference.files.map(e=>{
    if(e.name)assertPortableEntryName(e.name)
    const path=e.path??root+'/'+e.name
    if(!inRoot(root,path)||path===root||assertWritableDevicePath(path)!==path||seen.has(path)||!Number.isSafeInteger(e.size)||e.size<0||e.size>2097152||!hash(e.sha256)||(e.raw128Hex!=null&&!raw(e.raw128Hex)))fail('Invalid or ambiguous reference entry.')
    seen.add(path);return {path,size:e.size,sha256:e.sha256,raw128Hex:e.raw128Hex??null}
  })
  return {root,rows,jobId:null,referenceDigest:await sha256Bytes(new TextEncoder().encode(JSON.stringify(reference))),provenance:'user-supplied-reference-not-authenticated-historical-originals'}
}
export async function compareOfflineEvidence(capture,reference) {
  const {found,closed}=await validateCapture(capture),{root,rows,jobId,referenceDigest,provenance}=await referenceRows(reference)
  const entries=rows.map(expected=>{
    const actual=found.get(expected.path),covered=inRoot(capture.rootPath,expected.path)
    return {path:expected.path,selected:expected.selected??null,content:actual?(actual.size===expected.size&&actual.sha256===expected.sha256?'matches':'differs'):closed&&covered?'absent-in-capture':'unknown',
      raw128:expected.raw128Hex==null?'reference-unavailable':actual?(actual.raw128Hex===expected.raw128Hex?'matches':'differs'):'unknown'}
  })
  const expectedPaths=new Set(rows.map(e=>e.path))
  return {schemaVersion:1,scope:'offline-reference-capture-comparison',createdAt:new Date().toISOString(),jobId,referenceDigest,captureSha256:await sha256Bytes(new TextEncoder().encode(JSON.stringify(capture))),referenceProvenance:provenance,captureStartedAt:capture.startedAt,captureCompletedAt:capture.completedAt??null,captureClosed:closed,referenceRoot:root,entries,
    additionalCapturedFiles:[...found.keys()].filter(p=>inRoot(root,p)&&!expectedPaths.has(p)),
    allContentMatches:entries.every(e=>e.content==='matches'),allRaw128Matches:entries.every(e=>e.raw128==='matches'),
    filesystemWritesRequested:0,limitations:['Only local input evidence was compared; no current device read or write.','Unknown outcomes are not missing files.','A matching user-selected reference does not authenticate the original 13-file selection or prove the same physical device.','Raw128 equality requires a supplied Raw128 reference.']}
}
