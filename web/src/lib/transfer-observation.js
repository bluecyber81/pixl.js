import { normalizeMtuDiagnostics } from './device-extra-diagnostics.js';
import { folderTransferTelemetryDelta, normalizeFolderTransferTelemetry, DRIVE_SPACE_CALLERS, COMMAND_OUTCOMES } from './folder-transfer-telemetry.js';
import { quoteCsvCell } from './csv-export.js';

const uint = (n, maximum = 0xffffffff) => Number.isSafeInteger(n) && n >= 0 && n <= maximum;
const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const PHASES = ['listing', 'reading', 'verifying', 'packingFileEntries', 'packing', 'total'];
const OPERATIONS = ['listingCalls', 'fileReads', 'digestReplies', 'rawMetadataReads', 'verificationListingCalls', 'previousZipFiles', 'storageRevisionReplies'];
const TRANSPORT = ['completedCommands', 'txFrames', 'rxFrames', 'txBytes', 'rxBytes'];
const ERROR_CODES = new Set(['DISCONNECTED', 'TIMEOUT', 'TX_FAILED', 'RX_INVALID', 'RESPONSE_INVALID', 'DEVICE_STATUS', 'REQUEST_INVALID', 'DIAGNOSTIC_FAILED', 'BUSY']);

const UPLOAD_METHODS = ['grouped','small-single','atomic-single','verified-single'];
const UPLOAD_REASONS = {
  'groups-disabled-by-user':['Gruppen für diesen Vergleich ausgeschaltet.','Groups disabled for this comparison.'],
  'firmware-not-registered':['Diese Firmwarekennung hat kein freigegebenes Gruppenprofil.','This firmware version has no approved group profile.'],
  'packed-write-unavailable':['Der gebundene PackedFS-Schreibweg wurde nicht bestätigt.','The bound PackedFS write path was not confirmed.'],
  'group-capability-unavailable':['Die benötigte Gruppenfähigkeit wurde nicht bestätigt.','The required group capability was not confirmed.'],
  'file-too-large-for-group':['Datei größer als die Gruppengrenze von 572 Byte.','File exceeds the group limit of 572 bytes.'],
  'non-ascii-path':['Dieser Pfad eignet sich nicht für den Gruppenweg.','This path is not eligible for grouped writing.'],
  'existing-file':['Vorhandene Datei wird über den geprüften Einzeldateiweg ersetzt.','Existing file uses the verified single-file replacement path.'],
  'device-deferred-group':['Das Gerät hat den bestätigten Einzeldatei-Rückfall angefordert.','The device requested the acknowledged single-file fallback.'],
  'revision-unavailable':['Keine passende Revision für den nächsten Gruppencommit.','No matching revision for the next group commit.'],
  'small-create-unavailable':['Der kleine Spezialschreibweg passt nicht zu diesem Pfad.','The small-file create path is unavailable for this path.'],
  'checked-single-file-path':['Der reguläre geprüfte Einzeldateiweg wurde verwendet.','The normal verified single-file path was used.'],
};
export const uploadSelectionReasonText = (code, de=true) => UPLOAD_REASONS[code]?.[de?0:1] ?? '';
export function normalizeUploadSelection(value) {
  if (!value || value.schemaVersion!==1 || value.scope!=='confirmed-browser-upload-writes' ||
      !['auto','disabled'].includes(value.policy) || typeof value.complete!=='boolean' ||
      !UPLOAD_METHODS.every(k=>uint(value.byMethod?.[k],4096)) ||
      !Array.isArray(value.fallbackReasons) || value.fallbackReasons.length>Object.keys(UPLOAD_REASONS).length ||
      new Set(value.fallbackReasons.map(x=>x?.code)).size!==value.fallbackReasons.length) return null;
  const fallbackReasons=[];
  for (const reason of value.fallbackReasons) {
    if (!Object.hasOwn(UPLOAD_REASONS,reason?.code) || !uint(reason.files,4096)) return null;
    fallbackReasons.push({code:reason.code,files:reason.files,
      de:uploadSelectionReasonText(reason.code,true),en:uploadSelectionReasonText(reason.code,false)});
  }
  const byMethod=Object.fromEntries(UPLOAD_METHODS.map(k=>[k,value.byMethod[k]]));
  const groupedFiles=byMethod.grouped,singleFiles=UPLOAD_METHODS.slice(1).reduce((n,k)=>n+byMethod[k],0);
  if (groupedFiles+singleFiles>4096 || (value.policy==='disabled'&&groupedFiles) ||
      fallbackReasons.reduce((n,reason)=>n+reason.files,0)>singleFiles) return null;
  return {schemaVersion:1,scope:value.scope,policy:value.policy,complete:value.complete,
    path:groupedFiles ? singleFiles?'mixed':'grouped' : singleFiles?'single-files':'no-confirmed-writes',
    groupedFiles,singleFiles,byMethod,fallbackReasons};
}
// Observer only. No path, filename, device identifier, transport call or writes.
// Count after confirmed callbacks; resumed files already present are excluded.
export function createUploadSelection(policy='auto') {
  if (!['auto','disabled'].includes(policy)) throw new Error('Invalid group upload policy.');
  const byMethod=Object.fromEntries(UPLOAD_METHODS.map(k=>[k,0])),reasons=new Map();
  const note=code=>{if(Object.hasOwn(UPLOAD_REASONS,code)&&!reasons.has(code))reasons.set(code,0);};
  if(policy==='disabled')note('groups-disabled-by-user');
  return {
    note,
    record(event) {
      if (!event || !UPLOAD_METHODS.includes(event.method) || !uint(event.files,4096) || !event.files) return;
      byMethod[event.method]+=event.files;
      let reason=event.reason;
      if(policy==='disabled' && reason==='group-capability-unavailable')reason='groups-disabled-by-user';
      if(Object.hasOwn(UPLOAD_REASONS,reason))reasons.set(reason,(reasons.get(reason)||0)+event.files);
    },
    snapshot(complete=false) {return normalizeUploadSelection({schemaVersion:1,scope:'confirmed-browser-upload-writes',policy,complete,byMethod,
      fallbackReasons:[...reasons].map(([code,files])=>({code,files}))});}
  };
}
export function normalizeGroupCapabilityObservations(value) {
  if(!value||value.schemaVersion!==1||value.scope!=='last-group-capability-probes-in-browser-connection')return null;
  const result={schemaVersion:1,scope:value.scope};
  const states=['unprobed','pending','available','unavailable','failed'];
  const reasons=['identity-unconfirmed','firmware-not-registered','transport-not-chunked','payload-too-small','device-unsupported','probe-failed'];
  const windows=['unprobed','pending','available','not-eligible','write-command-unavailable','device-unsupported'];
  for(const kind of ['staged','guarded']) {
    const r=value[kind];if(!r||!states.includes(r.state)||!windows.includes(r.window)||
      (r.state==='available' ? ![4,8].includes(r.maxMembers)||r.reason!==null : r.maxMembers!==0)||
      (['unavailable','failed'].includes(r.state) ? !reasons.includes(r.reason) : r.reason!==null))return null;
    result[kind]={state:r.state,reason:r.reason,maxMembers:r.maxMembers,window:r.window};
  }
  return result;
}

function linkObservation(value) {
  if (!value || !['available', 'unavailable', 'failed'].includes(value.state) || !timestamp(value.observedAt)) return null;
  if (value.state === 'available') {
    const data = normalizeMtuDiagnostics(value.data);
    if (!data || !data.sessionReady || !data.link?.connected) return null;
    return { state: 'available', observedAt: value.observedAt, data, errorCode: null };
  }
  return { state: value.state, observedAt: value.observedAt, data: null,
    errorCode: value.state === 'failed' ? ERROR_CODES.has(value.errorCode) ? value.errorCode : 'DIAGNOSTIC_FAILED' : null };
}

// A bounded, path-free account of a completed backup. File bytes exclude protocol
// framing; cached bytes only count as reused after the backup's fresh digest check.
// The two link reads bracket the job. They are not continuous radio observations.
export function normalizeTransferObservation(value) {
  if (!value || value.schemaVersion !== 1 || value.scope !== 'completed-browser-backup' ||
      !timestamp(value.startedAt) || !timestamp(value.completedAt) || value.startedAt > value.completedAt ||
      value.sameBrowserConnection !== true || !uint(value.files, 4096) || !uint(value.totalFileBytes, 16 * 1024 * 1024) ||
      !uint(value.reusedFiles, value.files) || !uint(value.reusedFileBytes, value.totalFileBytes) ||
      value.readFileBytes !== value.totalFileBytes - value.reusedFileBytes) return null;
  const phasesMs = {}, operations = {}, transport = value.transport === null ? null : {};
  if (!value.phasesMs || !['listing', 'reading', 'verifying', 'packing', 'total'].every(key => uint(value.phasesMs[key], 86400000))) return null;
  for (const key of PHASES) {
    if (value.phasesMs[key] === undefined) continue;
    if (!uint(value.phasesMs[key], 86400000) || value.phasesMs[key] > value.phasesMs.total) return null;
    phasesMs[key] = value.phasesMs[key];
  }
  if (!value.operations || typeof value.operations !== 'object') return null;
  for (const key of OPERATIONS) if (value.operations[key] !== undefined) {
    if (!uint(value.operations[key])) return null;
    operations[key] = value.operations[key];
  }
  if (transport !== null) {
    if (!value.transport || !TRANSPORT.every(key => uint(value.transport[key]))) return null;
    for (const key of TRANSPORT) transport[key] = value.transport[key];
  }
  const before = linkObservation(value.link?.before), after = linkObservation(value.link?.after);
  if (!before || !after || before.observedAt > value.startedAt || after.observedAt < value.completedAt) return null;
  return { schemaVersion: 1, scope: 'completed-browser-backup', startedAt: value.startedAt,
    completedAt: value.completedAt, sameBrowserConnection: true, files: value.files,
    totalFileBytes: value.totalFileBytes, readFileBytes: value.readFileBytes,
    reusedFiles: value.reusedFiles, reusedFileBytes: value.reusedFileBytes,
    phasesMs, operations, transport, link: { before, after } };
}

export function createBackupTransferObservation({ manifest, profile, startedAt, completedAt, before, after }) {
  if (manifest?.completed !== true || profile?.schema !== 1) return null;
  return normalizeTransferObservation({schemaVersion: 1, scope: 'completed-browser-backup',
    startedAt, completedAt, sameBrowserConnection: true, files: manifest.files,
    totalFileBytes: manifest.bytes, reusedFiles: manifest.resume?.reusedFiles,
    reusedFileBytes: manifest.resume?.reusedBytes,
    readFileBytes: manifest.bytes - manifest.resume?.reusedBytes,
    phasesMs: profile.phasesMs, operations: profile.operations, transport: profile.transport,
    link: {before, after}});
}

// Used only before the first file operation and after the final close/verification.
// An unavailable optional diagnostic never invents a link value from a later read.
export async function captureTransferLink({ read, isCurrent, now = () => new Date().toISOString() }) {
  let data = null, failure = null;
  try { data = typeof read === 'function' ? await read() : null; }
  catch (error) { failure = error; }
  if (!isCurrent()) return null;
  const observedAt = now();
  if (!timestamp(observedAt)) return null;
  const normalized = normalizeMtuDiagnostics(data);
  if (normalized?.sessionReady && normalized.link?.connected)
    return {state: 'available', observedAt, data: normalized, errorCode: null};
  if (!failure && (data === null || data === undefined || normalized?.schemaVersion === 1))
    return {state: 'unavailable', observedAt, data: null, errorCode: null};
  return {state: 'failed', observedAt, data: null, errorCode: ERROR_CODES.has(failure?.code) ? failure.code : 'DIAGNOSTIC_FAILED'};
}

// Per-connection aggregate. Zero receipts means no observed group commit,
// not proof that a capable device is incapable. Export no names, paths or IDs.
const GROUP_FIELDS=['stagedGroups','stagedFiles','guardedGroups','guardedFiles','windowedGroups','windowedFiles',
  'deferred','payloadBytes','oneFrameWindows','twoFrameWindows'];
export function normalizeGroupCreateObservations(value) {
  if (!value || !GROUP_FIELDS.every(k=>uint(value[k])) || !Array.isArray(value.bySize) || value.bySize.length!==8 || !value.bySize.every(n=>uint(n))) return null;
  const v=Object.fromEntries(GROUP_FIELDS.map(k=>[k,value[k]])); v.bySize=[...value.bySize];
  const groups=v.stagedGroups+v.guardedGroups+v.windowedGroups, files=v.stagedFiles+v.guardedFiles+v.windowedFiles;
  if (v.bySize.reduce((a,b)=>a+b,0)!==groups || v.bySize.reduce((a,n,i)=>a+n*(i+1),0)!==files || v.payloadBytes>files*572 ||
      ['staged','guarded','windowed'].some(k=>v[k+'Files']<v[k+'Groups'] || v[k+'Files']>8*v[k+'Groups']) ||
      (v.windowedGroups===0 && (v.oneFrameWindows||v.twoFrameWindows)) ||
      v.oneFrameWindows+v.twoFrameWindows<v.windowedGroups) return null;
  return v;
}
function counterDelta(before,after,keys) {
  if (!before || !after || !keys.every(k=>uint(before[k]) && uint(after[k]) && after[k]>=before[k])) return null;
  return Object.fromEntries(keys.map(k=>[k,after[k]-before[k]]));
}
export function groupCreateObservationDelta(before,after) {
  const a=normalizeGroupCreateObservations(before), b=normalizeGroupCreateObservations(after);
  const v=counterDelta(a,b,GROUP_FIELDS);
  if(!v || !a.bySize.every((n,i)=>b.bySize[i]>=n))return null;
  return normalizeGroupCreateObservations({...v,bySize:b.bySize.map((n,i)=>n-a.bySize[i])});
}
const duration = n => uint(n,86400000);
// Effective payload throughput, not radio airtime. A zero-duration rounded
// sample has no usable denominator; never persist Infinity or an invented rate.
// Recompute on import/export rather than trusting a reported rate.
const effectivePayloadRate = (bytes, ms) => duration(ms) && ms > 0
  ? Math.round(bytes * 1000 / ms) : null;
export function normalizeSyncTransferObservation(value) {
  if(!value || value.schemaVersion!==1 || value.scope!=='completed-browser-folder-sync' || value.sameBrowserConnection!==true ||
    !timestamp(value.startedAt) || !timestamp(value.completedAt) || value.startedAt>value.completedAt ||
    !uint(value.files,4096) || value.files===0 || !uint(value.completedFiles,value.files) || !uint(value.skippedFiles,value.files) ||
    value.completedFiles+value.skippedFiles!==value.files || !uint(value.uploadedBytes,16*1024*1024) ||
    !uint(value.acknowledgedOnlyFiles,value.files) || !['staged-folder','direct-sync'].includes(value.route) || !duration(value.executionMs) ||
    (value.comparisonMs!==null && !duration(value.comparisonMs)) ||
    (value.selectionToCompletionMs!==null && (!duration(value.selectionToCompletionMs) || value.selectionToCompletionMs<value.executionMs ||
      (value.comparisonMs!==null && value.selectionToCompletionMs+1<value.comparisonMs+value.executionMs))))return null;
  const before=linkObservation(value.link?.before),after=linkObservation(value.link?.after);
  if (!before || !after || before.observedAt>value.startedAt || after.observedAt<value.completedAt)return null;
  const groups=value.groups===null?null:normalizeGroupCreateObservations(value.groups);
  if (value.groups!==null && !groups)return null;
  const transport=value.transport===null?null:counterDelta(Object.fromEntries(TRANSPORT.map(k=>[k,0])),value.transport,TRANSPORT);
  if (value.transport!==null && !transport)return null;
  const selection=value.selection===undefined?undefined:normalizeUploadSelection(value.selection);
  if(value.selection!==undefined&&(!selection || !selection.complete ||
      selection.groupedFiles+selection.singleFiles>value.completedFiles))return null;
  const groupCapabilities=value.groupCapabilityObservations===undefined?undefined:normalizeGroupCapabilityObservations(value.groupCapabilityObservations);
  if(value.groupCapabilityObservations!==undefined&&!groupCapabilities)return null;
  const telemetry=value.telemetry==null?value.telemetry:normalizeFolderTransferTelemetry(value.telemetry);
  if(value.telemetry!=null&&!telemetry)return null;
  return {schemaVersion:1,scope:value.scope,startedAt:value.startedAt,completedAt:value.completedAt,sameBrowserConnection:true,
    route:value.route,files:value.files,completedFiles:value.completedFiles,skippedFiles:value.skippedFiles,uploadedBytes:value.uploadedBytes,
    ...(selection?{selection}:{}),
    ...(groupCapabilities?{groupCapabilityObservations:groupCapabilities}:{}),
    ...(telemetry!==undefined?{telemetry}:{}),
    acknowledgedOnlyFiles:value.acknowledgedOnlyFiles,executionMs:value.executionMs,comparisonMs:value.comparisonMs,
    selectionToCompletionMs:value.selectionToCompletionMs,
    executionBytesPerSecond:effectivePayloadRate(value.uploadedBytes,value.executionMs),
    selectionBytesPerSecond:effectivePayloadRate(value.uploadedBytes,value.selectionToCompletionMs),
    groups,transport,link:{before,after}};
}
// Execution includes revalidation, write/commit and the algorithm's own audit;
// it does not pretend to measure independent readback or radio airtime.
export function createSyncTransferObservation({result,route,startedAt,completedAt,executionMs,comparisonMs=null,selectionToCompletionMs=null,before,after,transportBefore,transportAfter,selection}) {
  if (result?.job?.state!=='complete')return null;
  const groups=groupCreateObservationDelta(transportBefore?.groupCreateObservations,transportAfter?.groupCreateObservations);
  return normalizeSyncTransferObservation({schemaVersion:1,scope:'completed-browser-folder-sync',sameBrowserConnection:true,
    route,startedAt,completedAt,executionMs,comparisonMs,selectionToCompletionMs,files:result.total,
    ...(selection?{selection}:{}),
    ...(normalizeGroupCapabilityObservations(transportAfter?.groupCapabilityObservations)?{groupCapabilityObservations:transportAfter.groupCapabilityObservations}:{}),
    ...((transportBefore?.commandObservations||transportAfter?.commandObservations)?{telemetry:folderTransferTelemetryDelta(transportBefore,transportAfter)}:{}),
    completedFiles:result.completed,skippedFiles:result.skipped,uploadedBytes:result.uploadedBytes,
    acknowledgedOnlyFiles:result.job.acknowledgedOnly?.length||0,groups,
    transport:counterDelta(transportBefore,transportAfter,TRANSPORT),link:{before,after}});
}

// Explicit local download only. The allowlisted measurement contains no names,
// payloads or device IDs. Empty timing values mean missing samples, not zero ms.
export function syncTransferObservationCsv(value,{locale='de'}={}) {
  const observation=normalizeSyncTransferObservation(value);
  if(!observation)throw new Error('Invalid completed transfer measurement.');
  const de=String(locale).startsWith('de');
  const rows=[de?['Bereich','Befehl/Aufrufer','Ausgang','Messwert','Wert','Einheit','Geltungsbereich']:
    ['Section','Command/caller','Outcome','Metric','Value','Unit','Scope']];
  const row=(section,who,outcome,metric,value,unit='',scope='folder execution')=>rows.push([section,who,outcome,metric,value??'',unit,scope]);
  for(const key of ['startedAt','completedAt','files','completedFiles','skippedFiles','uploadedBytes','executionMs','comparisonMs','selectionToCompletionMs'])
    row('summary','','',key,observation[key],key.endsWith('Ms')?'ms':'');
  for(const key of ['groupedFiles','singleFiles'])if(observation.selection)row('selection','','',key,observation.selection[key],'files');
  for(const key of TRANSPORT)if(observation.transport)row('transport','','',key,observation.transport[key]);
  const telemetry=observation.telemetry;
  if(!telemetry)row('telemetry','','','state','unavailable');
  else {
    row('telemetry','','','generation',telemetry.generation);
    row('telemetry','','','clock',telemetry.clock);
    if(!telemetry.driveSpace)row('driveSpace','','','state','unavailable');
    else for(const caller of DRIVE_SPACE_CALLERS)for(const key of ['requested','succeeded','failed'])
      row('driveSpace',caller,'',key,telemetry.driveSpace.byCaller[caller][key],'requests','browser requests; not lfs_fs_size');
    if(!telemetry.commands)row('commands','','','state','unavailable');
    else for(const command of telemetry.commands)for(const outcome of COMMAND_OUTCOMES) {
      const bucket=command[outcome];if(!bucket.count)continue;
      const opcode='0x'+command.opcode.toString(16).padStart(2,'0');
      for(const field of ['count','notStarted','multiStep','protocolReplyCommands'])row('command',opcode,outcome,field,bucket[field],'commands');
      for(const [metric,scope] of [
        ['queue','enqueue to dispatch'],['singleReply','first GATT write request to final application reply; single exchange'],
        ['transactionReply','first GATT write request to final application reply; multiple steps or protocol-acknowledged writes; not RTT'],
        ['total','enqueue to command settlement; includes browser write completion']]) {
        const samples=bucket[metric+'Samples'];
        row('command',opcode,outcome,metric+'Samples',samples,'samples',scope);
        row('command',opcode,outcome,metric+'TotalMs',samples?bucket[metric+'Us']/1000:null,'ms',scope);
      }
    }
    row('note','','','timing',de?'Zeitwerte sind passive Browserbeobachtungen. Fehlende Stichproben bleiben leer; keine Funk-, CPU- oder Dateisystemlaufzeit.':'Times are passive browser observations. Missing samples remain empty; not radio, CPU or filesystem time.');
    row('note','','','deviceStatus',de?'Negativer Gerätestatus umfasst auch erwartete Fähigkeitsantworten.':'Nonzero device status also includes expected capability replies.');
    row('note','','','overlap',de?'Warte- und Antwortzeit sind in Gesamtzeit enthalten. Wartende Befehle können sich zeitlich überlagern; Summen sind keine getrennten Uploadphasen.':'Queue and reply intervals are included in total. Queued operations can overlap in time; sums are not exclusive upload phases.');
    row('note','','','protocolReplyCommands',de?'Transport wählte Anwendungsbestätigung; Write Without Response ist damit erlaubt, aber nicht als ATT-Verfahren gemessen.':'Transport selected application acknowledgement; Write Without Response is eligible, not a measured ATT procedure.');
  }
  return '\uFEFF'+rows.map(cells=>cells.map(quoteCsvCell).join(',')).join('\r\n')+'\r\n';
}
