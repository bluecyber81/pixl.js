import { normalizeComparisonObservation } from "./comparison-observation.js";
import release from '../../package.json' with { type: 'json' };
import { normalizeBootDiagnostics } from "./boot-diagnostics.js";
import { normalizePowerDiagnostics } from "./power-diagnostics.js";
import { derivePowerProvenance } from "./power-provenance.js";
import { getWebBuildIdentity } from './web-build-identity.js';
import { normalizeCommandObservations } from './folder-transfer-telemetry.js';
import { normalizeVfsOperation } from './vfs-operation-diagnostics.js';
import { normalizeUploadPhaseObservation } from './upload-phase-recorder.js';

import { normalizeTransferObservation, normalizeSyncTransferObservation, normalizeGroupCreateObservations, normalizeUploadSelection, normalizeGroupCapabilityObservations } from "./transfer-observation.js";

const failurePhases = ['selection','comparison','upload','sync','backup','download','verification'];
const failureCodes = ['SYNC_VERIFY','SYNC_JOB','SYNC_API','SYNC_CANCELLED','SESSION_CHANGED','TX_FAILED','RX_INVALID','RESPONSE_INVALID','DEVICE_STATUS','REQUEST_INVALID','BUSY','DISCONNECTED','SYNC_STALE','SYNC_CHANGED','SYNC_LOCAL_CHANGED','SYNC_HISTORY_INVALID','SYNC_HISTORY_BINDING','UPLOAD_METADATA','UPLOAD_VERIFY','UPLOAD_SPACE','UPLOAD_LIMIT','ABORTED','TIMEOUT','NOT_READABLE','NOT_ALLOWED','QUOTA','UNKNOWN'];
export function normalizeTransferFailure(value) {
  if (!value || !failurePhases.includes(value.phase)) return null;
  return {phase:value.phase, code:failureCodes.includes(value.code) ? value.code : 'UNKNOWN'};
}
export function transferFailure(error, phase) {
  const names = {AbortError:'ABORTED',NotReadableError:'NOT_READABLE',NotAllowedError:'NOT_ALLOWED',QuotaExceededError:'QUOTA',TimeoutError:'TIMEOUT',NetworkError:'DISCONNECTED'};
  return normalizeTransferFailure({phase, code:failureCodes.includes(error?.code) ? error.code : Object.hasOwn(names,error?.name) ? names[error.name] : 'UNKNOWN'});
}
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
function normalizePostVerification(value) {
  if (!value || !['verified','failed','cancelled'].includes(value.status) || !nonnegative(value.files) || value.files>4096 ||
      !nonnegative(value.elapsedMs) || value.elapsedMs>86400000 || (value.status==='verified' ? value.files===0 : value.files!==0)) return null;
  const failure=value.status!=='verified' && normalizeTransferFailure(value.failure);
  return {status:value.status,files:value.files,elapsedMs:value.elapsedMs,...(failure?{failure}:{})};
}

// Evidence volume only, never a RAM health verdict. Ten is a wording boundary,
// not a threshold for sufficient load testing.
export function memorySampleEvidenceKey(count) {
  if (!nonnegative(count) || count > 0xffffffff) return 'memorySamplesUnknown';
  if (count === 0) return 'memorySamplesNone';
  if (count === 1) return 'memorySamplesSingle';
  return count < 10 ? 'memorySamplesFew' : 'memorySamplesMany';
}

// The VFS counter includes rejected protocol requests, not only storage faults.
// Describe only the final code; never classify the entire accumulated count.
export function runtimeVfsDetailKey(code) {
  if (code === -1000) return 'runtimeBadRequest';
  if (code === -1001) return 'runtimeBadState';
  if (code === 0) return 'runtimeNoVfsError';
  return 'runtimeVfsOther';
}
export function normalizeDrives(entries) {
  if (!Array.isArray(entries)) throw new Error('Invalid drive information');
  const seen = new Set();
  return entries.map(drive => {
    if (!['I', 'E'].includes(drive.label) || seen.has(drive.label) || !Number.isInteger(drive.status) ||
        drive.status < 0 || drive.status > 255 || !nonnegative(drive.total_size) || !nonnegative(drive.free_size) ||
        (drive.status === 0 && drive.free_size > drive.total_size)) throw new Error('Invalid drive information');
    seen.add(drive.label);
    return { label: drive.label, status: drive.status, totalBytes: drive.total_size, freeBytes: drive.free_size };
  });
}

// A coarse preflight, not a promise: filesystem blocks/metadata can consume more
// than file bytes. An overwrite may reclaim the existing allocation after OPEN.
export function uploadSpaceAvailable(drive, bytes, previousBytes = 0) {
  if (!drive || drive.status !== 0 || !nonnegative(bytes) || !nonnegative(previousBytes)) return false;
  return Math.max(0, bytes - previousBytes) <= drive.freeBytes;
}

export function normalizeRuntimeDiagnostics(value) {
  if (!value || value.schemaVersion !== 1 || value.scope !== 'since-device-restart') return null;
  const result = {schemaVersion:1, scope:'since-device-restart'};
  for (const field of ['disconnects','queueOverflows','timeouts','allocationFailures','lastLocalBleCause','lastHciReason',
    'lastVfsCommand','heapPoolBytes','heapFreeBytes','largestFreeBlockBytes','sampledMinFreeBytes',
    'sampledMinLargestBlockBytes','maxAllocatedPayloadBytes','stackReservedBytes','stackMinFreeBytes','memorySamples','vfsErrors']) {
    result[field] = nonnegative(value[field]) && value[field] <= 0xffffffff ? value[field] : null;
  }
  if (result.stackReservedBytes === null || result.stackMinFreeBytes > result.stackReservedBytes) result.stackMinFreeBytes = null;
  result.lastVfsError = Number.isInteger(value.lastVfsError) && value.lastVfsError >= -2147483648 && value.lastVfsError <= 2147483647 ? value.lastVfsError : null;
  if(Object.hasOwn(value,'vfsOperation')) {
    const operation=value.vfsOperation===null?null:normalizeVfsOperation(value.vfsOperation);
    if(value.vfsOperation!==null&&!operation)return null;
    result.vfsOperation=operation;
  }
  return result;
}

export function normalizeDriveSpaceObservations(value) {
  if (!value || value.schemaVersion !== 1 || value.scope !== 'browser-drive-requests-since-connection') return null;
  const byCaller = {};
  for (const caller of ['driveList','deviceInfo','diagnosticSnapshot','uploadPreflight','transferPreflight','other']) {
    const bucket = value.byCaller?.[caller];
    if (!bucket || ['requested','succeeded','failed'].some(key => !nonnegative(bucket[key])) ||
        bucket.succeeded > bucket.requested || bucket.failed > bucket.requested - bucket.succeeded) return null;
    byCaller[caller] = {requested:bucket.requested,succeeded:bucket.succeeded,failed:bucket.failed};
  }
  return {schemaVersion:1,scope:'browser-drive-requests-since-connection',byCaller};
}

export function createDiagnostics({ firmwareVersion, connected, browser, transport, drives, history, comparisons, runtime, boot, power, uploadSelection, uploadGroupPolicy }) {
  const number = value => nonnegative(value) ? value : null;
  const fixed = (value, choices) => choices.includes(value) ? value : null;
  const capacity = value => Number.isInteger(value) && value >= 20 && value <= 247 ? value : null;
  // Explicit allowlist: never spread arbitrary device data or exception text.
  return {
    schema: 1, application: 'Allmiibo Dateimanager', applicationVersion: release.version,
    webBuildIdentity: getWebBuildIdentity(),
    firmwareVersion: /^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]{1,48})?$/.test(firmwareVersion || '') ? firmwareVersion : null,
    connected: connected === true,
    runtime: normalizeRuntimeDiagnostics(runtime),
    boot: normalizeBootDiagnostics(boot),
    power: normalizePowerDiagnostics(power),
    ...(normalizePowerDiagnostics(power) ? {powerProvenance:derivePowerProvenance(power)} : {}),
    ...(['auto','disabled'].includes(uploadGroupPolicy)?{uploadGroupPolicy}:{}),
    ...(normalizeUploadSelection(uploadSelection)?{uploadSelection:normalizeUploadSelection(uploadSelection)}:{}),
    browser: { secureContext: browser?.secureContext === true, webBluetooth: browser?.webBluetooth === true },
    transport: transport ? {
      connectionState: fixed(transport.connectionState, ['disconnected', 'connecting', 'connected', 'disconnecting']),
      chunkMode: fixed(transport.chunkMode, ['not-negotiated', 'legacy', 'chunked']),
      reportedGattValueCapacity: capacity(transport.reportedGattValueCapacity),
      effectiveGattValueCapacity: capacity(transport.effectiveGattValueCapacity),
      maxRequestPayload: number(transport.maxRequestPayload),
      ...(transport.guardedCreateReceipts ? {guardedCreateReceipts:{
        groups:number(transport.guardedCreateReceipts.groups), files:number(transport.guardedCreateReceipts.files),
        deferred:number(transport.guardedCreateReceipts.deferred)}} : {}),
      ...(normalizeGroupCreateObservations(transport.groupCreateObservations) ? {groupCreateObservations:normalizeGroupCreateObservations(transport.groupCreateObservations)} : {}),
      ...(normalizeGroupCapabilityObservations(transport.groupCapabilityObservations)?{groupCapabilityObservations:normalizeGroupCapabilityObservations(transport.groupCapabilityObservations)}:{}),
      ...(normalizeDriveSpaceObservations(transport.driveSpaceObservations) ? {driveSpaceObservations:normalizeDriveSpaceObservations(transport.driveSpaceObservations)} : {}),
      ...(normalizeCommandObservations(transport.commandObservations)?{commandObservations:normalizeCommandObservations(transport.commandObservations)}:{}),
      ...(nonnegative(transport.observationGeneration)&&transport.observationGeneration>0?{observationGeneration:transport.observationGeneration}:{}),
      txFrames: number(transport.txFrames), txBytes: number(transport.txBytes),
      rxFrames: number(transport.rxFrames), rxBytes: number(transport.rxBytes),
      ...(number(transport.completedCommands)!==null?{completedCommands:number(transport.completedCommands)}:{}),
      activeCommand: Number.isInteger(transport.activeCommand) && transport.activeCommand >= 0 && transport.activeCommand <= 255 ? transport.activeCommand : null,
      queuedCommands: number(transport.queuedCommands), queuedFileTransfers: number(transport.queuedFileTransfers),
      fileTransferActive: transport.fileTransferActive === true,
      lastErrorCode: fixed(transport.lastErrorCode, ['RECOVERY_READ_ONLY', 'ATOMIC_WRITE_FAILED', 'REQUEST_INVALID', 'TX_FAILED', 'TIMEOUT', 'RX_INVALID', 'RESPONSE_INVALID', 'DEVICE_STATUS', 'CONNECT_FAILED', 'DISCONNECTED'])
    } : null,
    drives: (drives || []).filter(drive => ['I', 'E'].includes(drive.label)).map(drive => ({
      label: drive.label, status: number(drive.status), totalBytes: number(drive.totalBytes), freeBytes: number(drive.freeBytes)
    })),
    ...(Array.isArray(comparisons) ? {recentComparisons:comparisons.map(normalizeComparisonObservation).filter(Boolean).slice(-10)} : {}),
    recentTransfers: (Array.isArray(history) ? history : []).filter(item => item && typeof item === 'object').slice(-20).map(item => ({
      kind: fixed(item.kind, ['upload', 'download', 'backup', 'sync']), status: fixed(item.status, ['success', 'failed', 'cancelled', 'interrupted']),
      bytes: number(item.bytes), verified: item.verified === true,
      ...(item.kind === 'sync' && normalizeUploadPhaseObservation(item.phaseObservation)
        ? {phaseObservation:normalizeUploadPhaseObservation(item.phaseObservation)} : {}),
      ...(item.status !== 'success' && normalizeTransferFailure(item.failure) ? {failure:normalizeTransferFailure(item.failure)} : {}),
      ...(item.kind === 'sync' && item.status === 'success' && normalizePostVerification(item.postVerification) ? {postVerification:normalizePostVerification(item.postVerification)} : {}),
      ...(item.kind === 'backup' && item.status === 'success' && normalizeTransferObservation(item.measurement)
        ? {measurement:normalizeTransferObservation(item.measurement)} : {}),
      ...(item.kind === 'sync' && item.status === 'success' && normalizeSyncTransferObservation(item.measurement)
        ? {measurement:normalizeSyncTransferObservation(item.measurement)} : {})
    })),
    limitations: ['Browser transport counters and GATT value capacities do not measure the ATT MTU.', 'No hardware test implied', 'Free-space snapshots may become stale',
      ...(Array.isArray(history) && history.some(item=>item?.kind==='sync' && normalizeUploadPhaseObservation(item.phaseObservation))
        ? ['Upload phases and command marks are bounded passive browser observations for one attempt. They can overlap and must not be added together. Reply is the validated application response, distinct from browser GATT write-promise settlement and physical flash completion. Missing, truncated or cross-generation timings remain unavailable. UI time ends at state assignment, not painted pixels. No extra device queries are issued by this recorder.'] : []),
      'webBuildIdentity records a compiled production-source identity from the executing web bundle. It is not a measured Portable ZIP hash, installed application hash or physical device identity. Uncompiled sources report unavailable; no runtime release.json fetch supplies this identity.',
      ...(normalizeDriveSpaceObservations(transport?.driveSpaceObservations) ? ['Drive-space observations count browser requests for VFS drive information by caller. They do not measure lfs_fs_size calls, physical reads, device reservations or garbage collection. No free-space reply is cached by these counters.'] : []),
      ...(normalizeCommandObservations(transport?.commandObservations)?['Command observations are passive browser timings for settled operations, bounded to 256 opcode buckets. Queue is enqueue-to-dispatch; total is enqueue-to-settlement, including the browser write completion. Reply intervals start at the actual GATT write request and end at the final correlated application reply. Multi-step exchanges and protocol-acknowledged writes use transactionReply, not simple RTT. protocolReplyCommands records the transport selector, not a measured ATT write procedure. Nonzero device statuses include expected capability replies. Microseconds are a storage unit, not a precision guarantee. Missing or discontinuous monotonic clocks produce missing samples; wall-clock timestamps are never used for these durations. Folder deltas use the same execution window as transfer counts and are unavailable across reset, disconnect, saturation or commands crossing either boundary. No extra BLE reads are performed.']:[]),
      ...(normalizeUploadSelection(uploadSelection) ? ['Upload selection counts confirmed browser write callbacks only; no lost COMMIT reply is counted as a confirmed group. It excludes resumed files adopted by readback. The local disabled policy only prevents groups and never grants device capability or disables content checks.'] : []),
      ...(normalizeGroupCapabilityObservations(transport?.groupCapabilityObservations)?['Group capability observations describe the last negotiation in this browser connection. Available is eligibility, not evidence that a grouped write occurred; confirmed write receipts and upload selection are reported separately.']:[]),
      ...(Array.isArray(comparisons) && comparisons.some(v => normalizeComparisonObservation(v)) ? ['Comparison history contains completed read-only browser operations in the current connection. Counts are attempted adapter calls, not physical BLE packets; the elapsed time excludes user selection.'] : []),
      ...(Array.isArray(history) && history.some(item => item?.kind === 'backup' && item.status === 'success' && normalizeTransferObservation(item.measurement))
        ? ['Backup measurement readFileBytes counts file payload read from the device; reusedFileBytes counts freshly digest-verified cached payload. Transport counters separately include framing and metadata. Link values were read before and after the operation, not continuously; equal endpoint values do not prove the mode stayed unchanged throughout.'] : []),
      ...(Array.isArray(history) && history.some(item => item?.kind==='sync' && item.status==='success' && normalizeSyncTransferObservation(item.measurement))
        ? ['Folder sync executionMs includes local and device revalidation, transfers, durable commit and any built-in audit, not independent readback or cleanup. Selection elapsed time includes user waits and comparison; null means unavailable. Execution/selection rates are rounded uploaded payload bytes per second over those intervals, not radio throughput; zero duration yields null. Group counts describe correlated durable receipts (including staged groups), not successful publication of an entire folder, capability alone, or radio airtime. One/two-frame windows are validated DATA progress for committed groups only. Link values are endpoint observations, not continuous measurements.'] : [])]
  };
}
