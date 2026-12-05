import { normalizeUploadPhaseObservation } from './upload-phase-recorder.js'
import { uploadPhaseSummary } from './upload-phase-report.js'
import { validateUploadIntent } from './upload-intent.js'

const phaseKeys = ['staging', 'directory-publish', 'preflight']
const number = value => Number.isFinite(value) && value >= 0 ? value : null
const integer = value => Number.isSafeInteger(value) && value >= 0 ? value : null
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value) ? value.toLowerCase() : null
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 160 ? value : null
const cutoff = 600000
const invalid = code => { throw new Error(code) }

// A slot represents one run. Refuse conflicting observations instead of silently joining them.
function put(run, key, value) {
  if (value == null) return
  if (run[key] != null && run[key] !== value) invalid('conflict')
  run[key] = value
}

function phaseResult(run, key, ms, basis) {
  if (number(ms) == null || !phaseKeys.includes(key)) return
  const existing = run.phases[key]
  if (existing && (existing.basis !== basis || Math.abs(existing.ms - ms) > 0.6)) invalid('conflict')
  run.phases[key] = { ms, basis }
}

function observedPhases(run, input) {
  const phase = normalizeUploadPhaseObservation(input)
  if (!phase) invalid('format')
  put(run, 'attemptId', phase.attemptId)
  if (!phase.sameConnection || phase.clock.discontinuities) return
  if (phase.totals) {
    for (const row of uploadPhaseSummary(phase)) {
      if (!row.unfinished && row.count === row.measured) phaseResult(run, row.kind, row.sumMs, 'total')
    }
    return
  }
  // Old recorders stop at their detail limit. Union avoids double-counting overlapping intervals.
  for (const key of phaseKeys) {
    const intervals = phase.phases.filter(p => p.kind === key && p.outcome === 'complete' &&
      p.started.state === 'available' && p.ended.state === 'available')
      .map(p => [p.started.milliseconds, p.ended.milliseconds]).sort((a,b) => a[0]-b[0])
    let sum = 0, end = 0
    for (const [a,b] of intervals) { sum += Math.max(0, b-Math.max(a,end)); end = Math.max(end,b) }
    if (intervals.length) phaseResult(run,key,sum,phase.capacity.saturated ? 'partial' : 'union')
  }
}

function measure(run, m) {
  if (m?.scope !== 'completed-browser-folder-sync') invalid('format')
  put(run,'startedAt',text(m.startedAt))
  put(run,'files',integer(m.files))
  put(run,'uploadedBytes',integer(m.uploadedBytes))
  put(run,'completedFiles',integer(m.completedFiles))
  put(run,'executionMs',number(m.executionMs))
  put(run,'policy',text(m.selection?.policy))
  put(run,'route',text(m.route))
  put(run,'mtu',integer(m.link?.before?.data?.effectiveAttMtu))
}

async function dataset(run, entries, root) {
  if (!Array.isArray(entries) || !entries.length || typeof root !== 'string') invalid('format')
  const rows = entries.map(([name,bytes,digest]) => {
    const prefix = root.endsWith('/') ? root : root + '/'
    if (typeof name !== 'string' || !name.startsWith(prefix) || integer(bytes) == null || !hash(digest)) invalid('format')
    return [name.slice(prefix.length),bytes,hash(digest)]
  }).sort((a,b) => a[0]<b[0]?-1:a[0]>b[0]?1:0)
  if (new Set(rows.map(r=>r[0])).size !== rows.length) invalid('format')
  put(run,'files',rows.length)
  put(run,'selectedBytes',rows.reduce((s,r)=>s+r[1],0))
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(rows)))
  put(run,'manifest',Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''))
  put(run,'root',root)
}

function progress(run, input) {
  const records = input.split(/\r?\n/).filter(s=>s.trim()).map(s=>JSON.parse(s))
  const points = records.filter(r=>r.event==='progress' && r.connected!==false && number(r.elapsedBrowserMs)!=null &&
    integer(r.completed)!=null && !r.hasPendingResume)
  if (!points.length) invalid('format')
  let previous
  for (const p of points) {
    if (previous && (p.elapsedBrowserMs<previous.elapsedBrowserMs || p.completed<previous.completed ||
      p.generation!==previous.generation)) invalid('conflict')
    previous=p
  }
  for(const record of points) {
    const timestamp=record.receipt?.measurement?.startedAt
    if(timestamp) put(run,'startedAt',text(timestamp))
  }
  put(run,'lastSampleAt',text(points.at(-1)?.time))
  const confirmed=records.find(r=>r.event==='confirmed')
  put(run,'confirmedAt',text(confirmed?.time))
  const left=points.filter(p=>p.elapsedBrowserMs<=cutoff).at(-1)
  const right=points.find(p=>p.elapsedBrowserMs>=cutoff)
  if(left && right) {
    put(run,'target600',left.completed)
    put(run,'targetLowerBound',left.elapsedBrowserMs!==cutoff && left.completed!==right.completed)
  }
}

async function document(run, d) {
  if (!d || Array.isArray(d) || typeof d!=='object') invalid('format')
  if(d.scope==='local-upload-job-evidence-bundle' && Array.isArray(d.evidence)) {
    const parts=d.evidence.map(e=>e.data).filter(x=>['immutable-upload-intent','upload-job-outcome'].includes(x?.scope))
    if(!parts.length) invalid('format')
    for(const part of parts) await document(run,part)
  } else if (d.scope==='immutable-upload-intent') {
    await validateUploadIntent(d)
    put(run,'job',text(d.jobId));put(run,'intent',hash(d.manifestSha256))
    put(run,'firmware',text(d.firmwareVersion));put(run,'web',hash(d.webIdentity?.sourceId))
    await dataset(run,d.entries.filter(e=>e.selected).map(e=>[e.path,e.size,e.sha256]),d.rootPath)
  } else if (d.scope==='upload-job-outcome' || d.receipt?.measurement || d.receipt?.phaseObservation ||
      d.measurement?.scope==='completed-browser-folder-sync' || d.scope==='path-free-upload-phases') {
    const receipt=d.receipt ?? d
    if(d.scope==='upload-job-outcome'){put(run,'job',text(d.jobId));put(run,'intent',hash(d.intentSha256))}
    if (receipt.measurement) measure(run,receipt.measurement)
    if (receipt.phaseObservation) observedPhases(run,receipt.phaseObservation)
    put(run,'web',hash(d.webBuildIdentity?.sourceId))
    if(receipt.status==='success') {
      put(run,'receiptMs',number(d.elapsedBrowserMs))
      put(run,'uiMs',number(d.uiDurationMs))
    }
  } else if(d.scope==='completed-browser-folder-sync') measure(run,d)
  else if(d.scope==='passive-browser-upload-attempt') observedPhases(run,d)
  else if(Array.isArray(d.phases) && (d.target || d.receiptMs!=null)) {
    for(const row of d.phases) if(!row.unfinished && row.count===row.measured) phaseResult(run,row.kind,row.sumMs,'total')
    put(run,'receiptMs',number(d.receiptMs));put(run,'uiMs',number(d.uiMs))
  } else if(Array.isArray(d.rows) && d.scope?.includes('union per kind')) {
    for(const row of d.rows) phaseResult(run,row.phase,row.coveredMs,d.capacity?.saturated?'partial':'union')
  } else if(Array.isArray(d.entries) && Array.isArray(d.selected) && d.root) {
    const selected=new Set(d.selected),entries=d.entries.filter(row=>Array.isArray(row)&&selected.has(row[0]))
    if (selected.size!==entries.length) invalid('format')
    await dataset(run,entries,d.root)
  } else if(d.firmware && (d.board || d.mtu || d.counter!=null)) {
    put(run,'firmware',text(d.firmware));put(run,'counter',integer(d.counter));put(run,'board',text(d.board))
    put(run,'deviceSource',hash(d.sourceId));put(run,'web',hash(d.web?.sourceId))
    put(run,'free',integer(d.freeBytes));put(run,'mtu',integer(d.mtu?.effectiveAttMtu))
  } else if(d.free!=null && (d.rootCount!=null || d.rev)) {
    put(run,'free',integer(d.free));put(run,'rootCount',integer(d.rootCount))
  } else if((d.root && (d.tree || d.webId)) || (d.target && d.directory)) {
    put(run,'root',text(d.root ?? d.target));put(run,'tree',hash(d.tree));put(run,'web',hash(d.webId))
    put(run,'files',integer(d.count));put(run,'deviceSource',hash(d.sourceId))
  } else invalid('format')
}

export async function readUploadRun(files) {
  const run={phases:{}}
  if(!files.length || files.length>32 || files.reduce((total,file)=>total+file.size,0)>64*1024*1024) invalid('size')
  for(const file of files){
    const value=await file.text()
    try {
      if(/\.jsonl$/i.test(file.name)) progress(run,value)
      else await document(run,JSON.parse(value.replace(/^\uFEFF/,'')))
    } catch (error) {
      if (!['conflict','format','size'].includes(error.message)) invalid('format')
      throw error
    }
  }
  if(run.confirmedAt && run.startedAt) {
    const delay=Date.parse(run.startedAt)-Date.parse(run.confirmedAt)
    if(!Number.isFinite(delay) || delay < -1000 || (run.lastSampleAt && Date.parse(run.startedAt)>Date.parse(run.lastSampleAt))) invalid('conflict')
  }
  if(run.target600!=null && run.files!=null && run.target600>run.files) invalid('conflict')
  if(run.target600==null && run.receiptMs!=null && run.receiptMs<=cutoff &&
      run.completedFiles!=null && run.completedFiles===run.files) run.target600=run.completedFiles
  if(run.files===1081 && run.receiptMs!=null && run.uiMs!=null) run.uiTargetGapMs=run.uiMs-cutoff
  return run
}

export function differentConditions(a,b) {
  const keys=['firmware','web','files','selectedBytes','uploadedBytes','free','rootCount','mtu','policy','route']
  const result=keys.filter(k=>a[k]!=null && b[k]!=null && a[k]!==b[k])
  const sameManifest=a.manifest && b.manifest, sameTree=a.tree && b.tree
  if((sameManifest && a.manifest!==b.manifest) || (sameTree && a.tree!==b.tree)) result.unshift('dataset')
  else if(!sameManifest && !sameTree) result.push('unknownDataset')
  return result
}
