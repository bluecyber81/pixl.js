import { sharedEventDispatcher } from "./event"
import * as pixl from "./pixl.ble"
import { ByteBuffer, loadFileCodec } from "./file-codec.js"

import { parseFlashDiagnostics, supportsFlashDiagnostics } from "./flash-diagnostics.js"
import { parseBootDiagnostics } from "./boot-diagnostics.js"
import { parseGroupCopyProfile, supportsGroupCopyProfile } from "./group-copy-profile.js";
import { captureDisplayPhoto, parseDisplayPage, supportsDisplayPhoto } from "./display-photo.js"
import { parsePowerDiagnostics } from "./power-diagnostics.js"
import { buildDiagnosticBoard, parseBuildDiagnostics } from "./lcd-build-diagnostics.js"
import { parseVfsOperation } from './vfs-operation-diagnostics.js'
import { lacksOledSystemDiagnostics, hasOledSystemDiagnostics, requiresBoundStorageIdentity, matchesPrivateStorageIdentity, LCD_Z21_COUNTERS, supportsLegacyLcdFeature } from "./hardware-profile.js"
import { parseStagedGroupTotals, supportsStagedGroupTotals } from "./staged-group-totals.js";
import { parseStagedGroupProfile, supportsStagedGroupProfile } from "./staged-group-profile.js";
import { parseStartupDiagnostics, parseWriteProfileDiagnostics, supportsWriteProfileDiagnostics } from "./startup-diagnostics.js"
import { parseMenuDiagnostics, parseMtuDiagnostics, parseUiDiagnostics, parseStorageGcDiagnostics, supportsMenuDiagnostics, supportsBleTestDiagnostics, supportsLinkDiagnostics, supportsStorageGcDiagnostics } from "./device-extra-diagnostics.js"
import { metadataNoteInfo } from "./metadata-note.js"
import { supportsStorageRecoveryDiagnostics, parseStorageRecoveryDiagnostics, recoveryAllowsCommand } from "./storage-recovery.js"

import { groupCreateFrames } from "./group-create-wire.js"
import i18n from '../i18n'


const MTU_SIZE = 250
const MTU_MAX_DATA_SIZE = 247
const DF_HEADER_SIZE = 4
const DF_MAX_DATA_SIZE = MTU_MAX_DATA_SIZE - DF_HEADER_SIZE

var op_queue = []
var op_ongoing = false
var active_op = null
var response_timer = null
var initialized = false
const RESPONSE_IDLE_TIMEOUT = 30000
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024
const SAFE_GATT_PAYLOAD = 20
var transport_generation = 0
var transport_capabilities = null
var transport_probe = null
var file_digest_unsupported = false
var small_create_generation = -1
var small_read_supported = false
var small_read_probe = null
var small_batch_capability = null
var small_batch_probe = null
var small_create_tx = 0
var guarded_create_probe = null
var group_create_probe = null
var window_create_probe = null
var stage_window_create_probe = null
const WINDOW_FIRMWARE_VERSION = '2.22.0-DE4.3-o5'
function stageWindowFirmware(version) { return (version === '2.22.0-DE4.3-o6' && LCD_Z21_COUNTERS[version] === 691) || (version === '2.22.0-DE4.3-o8' && LCD_Z21_COUNTERS[version] === 693) || (version === '2.22.0-DE4.4-t1' && LCD_Z21_COUNTERS[version] === 695) || (version === '2.22.0-DE4.4-t2' && LCD_Z21_COUNTERS[version] === 696) || (version === '2.22.0-DE4.4-t3' && LCD_Z21_COUNTERS[version] === 697) || (version === '2.22.0-DE4.4-t6' && LCD_Z21_COUNTERS[version] === 700) || (version === '2.22.0-DE4.4-t7' && LCD_Z21_COUNTERS[version] === 701) || (version === '2.22.0-DE4.4-t8' && LCD_Z21_COUNTERS[version] === 702) || (version === '2.22.0-DE4.4-t9' && LCD_Z21_COUNTERS[version] === 703) || (version === '2.22.0-DE4.4-t10' && LCD_Z21_COUNTERS[version] === 704) || (version === '2.22.0-DE4.4-t11' && LCD_Z21_COUNTERS[version] === 705) || (version === '2.22.0-DE4.4-t12' && LCD_Z21_COUNTERS[version] === 706) || (version === '2.22.0-DE4.4-t13' && LCD_Z21_COUNTERS[version] === 707) || (version === '2.22.0-DE4.4-t14' && LCD_Z21_COUNTERS[version] === 708) || (version === '2.22.0-DE4.4-t15' && LCD_Z21_COUNTERS[version] === 709) || (version === '2.22.0-DE4.4-t16' && LCD_Z21_COUNTERS[version] === 710) || (version === '2.22.0-DE4.4-t17' && LCD_Z21_COUNTERS[version] === 711) || (version === '2.22.0-DE4.4-t18' && LCD_Z21_COUNTERS[version] === 712) || (version === '2.22.0-DE4.4-t19' && LCD_Z21_COUNTERS[version] === 713) || (version === '2.22.0-DE4.4-t20' && LCD_Z21_COUNTERS[version] === 714) || (version === '2.22.0-DE4.4-t21' && LCD_Z21_COUNTERS[version] === 715) || (version === '2.22.0-DE4.4-t22' && LCD_Z21_COUNTERS[version] === 716) || (version === '2.22.0-DE4.5' && LCD_Z21_COUNTERS[version] === 717) || (version === '2.22.0-DE4.6-t1' && LCD_Z21_COUNTERS[version] === 718) || (version === '2.22.0-DE4.6-t2' && LCD_Z21_COUNTERS[version] === 719) || (version === '2.22.0-DE4.6-t3' && LCD_Z21_COUNTERS[version] === 720) || (version === '2.22.0-DE4.6-t4' && LCD_Z21_COUNTERS[version] === 721) || (version === '2.22.0-DE4.6-t5' && LCD_Z21_COUNTERS[version] === 722); }
function windowFirmware(version) { return (version === WINDOW_FIRMWARE_VERSION && LCD_Z21_COUNTERS[version] === 690) || stageWindowFirmware(version); }
const groupFramesOption = Symbol('grouped file create')
const groupWindowOption = Symbol('credit-controlled grouped create')
const groupObservationOption = Symbol('group receive observation')
// Count ONLY complete, correlated application commit receipts in this connection.
const newGroupObservations = () => ({stagedGroups:0, stagedFiles:0, guardedGroups:0, guardedFiles:0, windowedGroups:0, windowedFiles:0, deferred:0, payloadBytes:0, oneFrameWindows:0, twoFrameWindows:0, bySize:Array(8).fill(0)});
let groupObservations = newGroupObservations();
const newGroupCapabilityObservations=()=>({staged:{state:'unprobed',reason:null,maxMembers:0,window:'unprobed'},guarded:{state:'unprobed',reason:null,maxMembers:0,window:'unprobed'}});
let groupCapabilityObservations=newGroupCapabilityObservations();
function noteGroupCapability(kind,state,reason=null,maxMembers=0,window='unprobed') {
    groupCapabilityObservations[kind]={state,reason,maxMembers,window};
}
// Browser request counts only: the peripheral may perform multiple filesystem
// or physical reads for one command. Never retain/reuse a free-space reply.
const driveSpaceCallers = ['driveList','deviceInfo','diagnosticSnapshot','uploadPreflight','transferPreflight','other'];
const newDriveSpaceObservations = () => Object.fromEntries(driveSpaceCallers.map(caller => [caller,{requested:0,succeeded:0,failed:0}]));
let driveSpaceObservations = newDriveSpaceObservations();
const countDriveSpace = (bucket, field) => { bucket[field] = Math.min(Number.MAX_SAFE_INTEGER, bucket[field] + 1); };
// Passive, bounded observations of commands that have settled. No request or
// response bytes enter this collector. Its lifetime is one browser connection;
// retain the final failed commands after disconnect until the next connection.
const timingFields = ['count','notStarted','multiStep','protocolReplyCommands','queueSamples','queueUs',
    'singleReplySamples','singleReplyUs','transactionReplySamples','transactionReplyUs','totalSamples','totalUs'];
const timingOutcomes = ['success','deviceStatus','localFailure'];
const emptyTimingBucket = () => Object.fromEntries(timingFields.map(key => [key,0]));
let commandObservationGeneration = 1;
let commandObservations = {state:'closed',saturated:false,buckets:Array(256).fill(null)};
// An opt-in upload attempt observes only newly enqueued commands. Every command
// retains its captured binding; delayed writes never consult a replacement
// recorder. Existing owner/idle checks remain the application's responsibility.
let uploadPhaseObservation = null;
const uploadPhaseObservationOption = Symbol('captured upload phase observation');
const uploadOperationKindOption = Symbol('upload operation kind');
function uploadPhaseCall(binding, method, ...args) {
    if (!binding?.active || binding.generation !== commandObservationGeneration) return null;
    try { return binding.recorder?.[method]?.(...args) ?? null; }
    catch {
        // A failed observer cannot reject, retry, delay or otherwise own a
        // transport operation. Detach just this recording, not its replacement.
        binding.active = false;
        if (uploadPhaseObservation === binding) uploadPhaseObservation = null;
        try { binding.recorder?.finish?.('failed'); } catch { /* Observation only. */ }
        return null;
    }
}
function uploadOperationCall(op, method, ...args) {
    const observed = op?.uploadPhaseOperation;
    return observed?.token ? uploadPhaseCall(observed.binding, method, observed.token, ...args) : null;
}
function finish_upload_operation(op, error, response, disconnected = false) {
    const observed = op?.uploadPhaseOperation;
    if (!observed || observed.done) return;
    observed.done = true;
    const deferred = !error && op.group_frames && (op.cmd === 0x2a || op.cmd === 0x2c) && response?.status === 0 && response.data === null;
    const outcome = disconnected ? 'disconnected' : error ? (error.name === 'AbortError' ? 'cancelled' : 'failed')
        : response?.status !== 0 ? 'device-status' : deferred ? 'deferred' : 'success';
    uploadOperationCall(op, 'operationSettled', outcome);
}

export function begin_upload_phase_observation(recorder) {
    // Refusing an unsafe/busy observation never changes the transfer itself.
    // In particular, already queued work is not retrospectively owned by a job.
    if (!recorder || uploadPhaseObservation || commandObservations.state !== 'active' ||
        op_ongoing || active_op || op_queue.length || file_write_ongoing || file_write_queue.length)
        return null;
    const binding = {recorder, generation:commandObservationGeneration, active:true};
    if (uploadPhaseCall(binding, 'observeGeneration', commandObservationGeneration) !== true) return null;
    uploadPhaseObservation = binding;
    return () => {
        binding.active = false;
        if (uploadPhaseObservation === binding) uploadPhaseObservation = null;
    };
}
let timingClockLast = null, timingClockEpoch = 0;
function commandClock() {
    let value = null;
    try { if (typeof performance !== 'undefined' && typeof performance.now === 'function') value = performance.now(); }
    catch { /* Missing/failed clock never falls back to wall-clock time. */ }
    if (!Number.isFinite(value) || value < 0 || (timingClockLast !== null && value < timingClockLast)) {
        timingClockLast = null; ++timingClockEpoch; return null;
    }
    timingClockLast = value;
    return {value,epoch:timingClockEpoch};
}
function commandElapsedUs(start,end) {
    if (!start || !end || start.epoch !== end.epoch) return null;
    const elapsed = end.value-start.value;
    // Unknown or implausibly long observations are absent, never zero-filled.
    return Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= 86400000 ? Math.round(elapsed*1000) : null;
}
function commandTimingAdd(bucket,key,value=1) {
    const limit = key.endsWith('Us') ? Number.MAX_SAFE_INTEGER : 0xffffffff;
    if (bucket[key] > limit-value) { bucket[key]=limit; commandObservations.saturated=true; }
    else bucket[key]+=value;
}
function reset_command_observations() {
    commandObservationGeneration = Number.isSafeInteger(commandObservationGeneration) && commandObservationGeneration < Number.MAX_SAFE_INTEGER ? commandObservationGeneration+1 : null;
    if (uploadPhaseObservation) {
        const previous = uploadPhaseObservation;
        uploadPhaseObservation = null;
        previous.active = false;
        try { previous.recorder?.observeGeneration?.(commandObservationGeneration); } catch { /* Observation only. */ }
    }
    commandObservations={state:'active',saturated:commandObservationGeneration===null,buckets:Array(256).fill(null)};
    timingClockLast=null; ++timingClockEpoch;
}
function finish_command_observation(op,error,response) {
    const timing=op.commandTiming;
    if (!timing || timing.done) return;
    timing.done=true;
    if (timing.generation!==commandObservationGeneration || !Number.isInteger(op.cmd) || op.cmd<0 || op.cmd>255) return;
    const end=commandClock();
    const outcome=error ? 'localFailure' : response?.status===0 ? 'success' : 'deviceStatus';
    const entry=commandObservations.buckets[op.cmd] ??= Object.fromEntries(timingOutcomes.map(key=>[key,emptyTimingBucket()]));
    const bucket=entry[outcome];
    commandTimingAdd(bucket,'count');
    if (!timing.dispatched) commandTimingAdd(bucket,'notStarted');
    if (timing.multiStep) commandTimingAdd(bucket,'multiStep');
    if (timing.protocolReply) commandTimingAdd(bucket,'protocolReplyCommands');
    const measure=(key,start,stop)=>{const us=commandElapsedUs(start,stop);if(us!==null){commandTimingAdd(bucket,key+'Samples');commandTimingAdd(bucket,key+'Us',us);}};
    measure('queue',timing.queued,timing.started);
    measure('total',timing.queued,end);
    // Group/windows, multi-frame requests/responses and writes allowed to use
    // Write Without Response have a transaction interval, not a simple RTT.
    measure(timing.multiStep||timing.protocolReply?'transactionReply':'singleReply',timing.firstWrite,timing.reply);
}
function snapshot_command_observations() {
    return {schemaVersion:1,scope:'settled-browser-commands-since-connection',generation:commandObservationGeneration,
        state:commandObservations.state,saturated:commandObservations.saturated,
        clock:'performance.now-or-unavailable',timeUnit:'microseconds',pendingCommands:op_queue.length+(active_op?1:0),
        opcodes:commandObservations.buckets.flatMap((entry,opcode)=>entry?[{opcode,
            ...Object.fromEntries(timingOutcomes.map(key=>[key,{...entry[key]}]))}]:[])};
}
var storage_info_cache = new Map()
var storage_info_queries = new Map()
var guarded_receipts = {groups:0, files:0, deferred:0};
var transport_stats = { txFrames: 0, txBytes: 0, rxFrames: 0, rxBytes: 0, completedCommands: 0 }
var transport_last_error = null
let recovery_session = {supported:false,state:'unsupported',data:null,latched:false};
let recovery_query = null;

export function get_storage_recovery_state() {
    return Object.freeze({supported:recovery_session.supported,state:recovery_session.state,data:recovery_session.data,
        identityVerified:recovery_session.identityVerified===true,
        writeBlocked:recovery_session.supported && (recovery_session.state!=='available' || recovery_session.latched || recovery_session.data?.active===true || recovery_session.data?.flashWriteLocked===true)});
}
function require_recovery_read(firmwareVersion) {
    if (supportsStorageRecoveryDiagnostics(firmwareVersion) && !recovery_session.supported)
        recovery_session={supported:true,state:'pending',data:null,latched:false};
}

// This is local observation plus the application's capability reply. It neither
// measures ATT MTU nor exposes device identities, payloads or filenames. Counts
// include the four-byte protocol header. TX counts completed browser writes,
// not acknowledged files; RX counts all notifications observed by this module.
export function get_transport_diagnostics() {
    const profile = transport_capabilities;
    const capabilities = profile ? Object.freeze({
        chunkedRequests: profile.chunkedRequests,
        maxRequestPayload: profile.maxRequestPayload,
        gattValueCapacity: profile.gattValueCapacity ?? null
    }) : null;
    return Object.freeze({
        schemaVersion: 1,
        connectionState: pixl.get_connection_state(),
        chunkMode: !profile ? 'not-negotiated' : profile.chunkedRequests ? 'chunked' : 'legacy',
        capabilities,
        reportedGattValueCapacity: profile?.reportedGattValueCapacity ?? null,
        effectiveGattValueCapacity: profile?.chunkedRequests ? profile.gattValueCapacity : null,
        maxRequestPayload: profile?.maxRequestPayload ?? null,
        ...transport_stats,
        observationGeneration:commandObservationGeneration,
        commandObservations:snapshot_command_observations(),
        groupCreateObservations: {...groupObservations, bySize:groupObservations.bySize.slice()},
        groupCapabilityObservations:{schemaVersion:1,scope:'last-group-capability-probes-in-browser-connection',
            staged:{...groupCapabilityObservations.staged},guarded:{...groupCapabilityObservations.guarded}},
        driveSpaceObservations: {schemaVersion:1,scope:'browser-drive-requests-since-connection',
            byCaller:Object.fromEntries(driveSpaceCallers.map(caller => [caller,{...driveSpaceObservations[caller]}]))},
        ...(guarded_create_probe?.available ? {guardedCreateReceipts:{...guarded_receipts}} : {}),
        activeCommand: Number.isInteger(active_op?.cmd) && active_op.cmd >= 0 && active_op.cmd <= 255 ? active_op.cmd : null,
        queuedCommands: op_queue.length,
        fileTransferActive: file_write_ongoing,
        queuedFileTransfers: file_write_queue.length,
        lastErrorCode: transport_last_error
    });
}

function reset_transport_stats() {
    guarded_receipts = {groups:0, files:0, deferred:0};
    groupObservations = newGroupObservations();
    groupCapabilityObservations=newGroupCapabilityObservations();
    driveSpaceObservations = newDriveSpaceObservations();
    transport_stats = { txFrames: 0, txBytes: 0, rxFrames: 0, rxBytes: 0, completedCommands: 0 };
}

function on_ble_connected() {
    reset_transport_stats();
    reset_command_observations();
    transport_last_error = null;
    storage_info_cache.clear();
    storage_info_queries.clear();
    recovery_session={supported:false,state:'unsupported',data:null,latched:false};
    recovery_query=null;
}

export function op_queue_push(cmd, tx_data_cb, rx_data_cb, options = {}) {
    const capturedUploadObservation = options && Object.prototype.hasOwnProperty.call(options, uploadPhaseObservationOption)
        ? options[uploadPhaseObservationOption] : uploadPhaseObservation;
    if (!ByteBuffer) {
        const generation = transport_generation;
        return loadFileCodec().then(() => {
            if (generation !== transport_generation) throw new Error('Bluetooth disconnected');
            return op_queue_push(cmd, tx_data_cb, rx_data_cb,
                {...options, [uploadPhaseObservationOption]:capturedUploadObservation});
        });
    }
    return new Promise((resolve, reject) => {
        const max_response_bytes = options.max_bytes ?? MAX_RESPONSE_BYTES;
        if (!Number.isSafeInteger(max_response_bytes) || max_response_bytes < 0 || max_response_bytes > MAX_RESPONSE_BYTES) {
            throw new Error('Invalid response byte limit');
        }
        if (options.progress_cb !== undefined && typeof options.progress_cb !== 'function') {
            throw new Error('Invalid download progress callback');
        }
        var op = {
            cmd: cmd,
            tx_data_cb: tx_data_cb,
            rx_data_cb: rx_data_cb,
            p_resolve: resolve,
            p_reject: reject,
            max_response_bytes,
            progress_cb: options.progress_cb,
            optional_probe: options.optional_probe === true,
            group_frames: options[groupFramesOption],
            group_window: options[groupWindowOption],
            group_observation: options[groupObservationOption]
        }
        op.commandTiming={generation:commandObservationGeneration,queued:commandClock(),started:null,
            firstWrite:null,reply:null,writes:0,dispatched:false,multiStep:!!op.group_frames,protocolReply:false,done:false};
        const token = uploadPhaseCall(capturedUploadObservation, 'beginOperation', options[uploadOperationKindOption] ?? 'command', {opcode:cmd});
        if (token) {
            op.uploadPhaseOperation = {binding:capturedUploadObservation, token, done:false};
            uploadOperationCall(op, 'operationQueued');
        }
        op_queue.push(op);
        process_op_queue();
    });

}


function process_op_queue() {
    if (!op_ongoing && op_queue.length > 0) {
        var op = op_queue.shift();
        proocess_op(op);
    }
}

async function send_group_frames(op) {
    if (op.group_window) return send_window_frames(op);
    for (const bytes of op.group_frames) {
        if (active_op !== op) throw new Error('Bluetooth session changed');
        if (op.rx_done) {
            // Only COMMIT may succeed. An early negative response ends this transaction.
            if (op.response?.status) return;
            throw new Error('Unexpected grouped create receipt before COMMIT');
        }
        const data = new ByteBuffer();
        data.append(bytes);
        await tx_data_frame(op.cmd,0,0,data);
    }
}

function accept_window_progress(op, bytes) {
    const waiter = op.window_waiter;
    if (!waiter || bytes.length !== 10 || bytes[0] !== 3) throw new Error('Unexpected grouped receive progress');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const credits = bytes[1], used = view.getUint16(6,true), total = view.getUint16(8,true);
    if (view.getUint32(2,true) !== waiter.id || used !== waiter.offset || total !== waiter.total ||
        credits > op.group_window.maxCredits || (used === total ? credits !== 0 : credits < 1))
        throw new Error('Unrelated or excessive grouped receive credit');
    op.window_waiter = null;
    waiter.resolve({credits, used});
}

async function send_window_frames(op) {
    const begin = new DataView(op.group_frames[0].buffer);
    const id = begin.getUint32(1,true), total = begin.getUint16(13,true);
    const write = async (bytes, credited) => {
        if (active_op !== op) throw new Error('Bluetooth session changed');
        if (op.rx_done) {
            if (op.response?.status) return;
            throw new Error('Unexpected grouped receipt before COMMIT');
        }
        const data = new ByteBuffer(); data.append(bytes);
        await tx_data_frame(op.cmd,0,0,data,credited);
    };
    const burst = async (frames, offset, credited) => {
        if (op.window_waiter) throw new Error('Overlapping Bluetooth credit window');
        op.window_phase = 'progress';
        const progress = new Promise(resolve => { op.window_waiter = {resolve,id,total,offset}; });
        const sending = (async () => { for (const bytes of frames) await write(bytes,credited); })();
        const [,result] = await Promise.all([sending,progress]);
        if (result?.error) throw result.error;
        return result;
    };
    let progress = await burst([op.group_frames[0]],0,false), index = 1;
    if (progress === null) return;
    while (progress.used < total) {
        const frames = op.group_frames.slice(index, Math.min(index + progress.credits, op.group_frames.length-1));
        if (!frames.length || frames.some(bytes => bytes[0] !== 1)) throw new Error('Invalid grouped DATA window');
        const last = frames.at(-1), used = new DataView(last.buffer).getUint16(5,true) + last.length-7;
        progress = await burst(frames,used,true);
        if (progress === null) return;
        // Only after both the DATA writes and the correlated progress response.
        // These tentative counts enter exported counters only after durable COMMIT.
        if (op.group_observation) {
            if (frames.length === 1) ++op.group_observation.one;
            else if (frames.length === 2) ++op.group_observation.two;
        }
        index += frames.length;
    }
    if (progress.credits !== 0 || index !== op.group_frames.length-1) throw new Error('Incomplete grouped receive progress');
    op.window_phase = 'commit';
    await write(op.group_frames[index],false);
}

function proocess_op(op) {
    active_op = op;
    if(op.commandTiming){op.commandTiming.dispatched=true;op.commandTiming.started=commandClock();}
    uploadOperationCall(op, 'operationDispatched');
    op_ongoing = true;
    op.tx_done = false;
    op.rx_done = false;
    reset_rx();
    var bb = new ByteBuffer();
    try {
        op.tx_data_cb(bb);
        if (get_storage_recovery_state().writeBlocked) {
            const requestBytes=new Uint8Array(bb.copy(0,bb.offset).toArrayBuffer());
            if (!recoveryAllowsCommand(op.cmd,requestBytes))
                throw Object.assign(new Error('Recovery permits reading and backup only; device writes are blocked.'),{code:'RECOVERY_READ_ONLY'});
        }
    } catch (error) {
        transport_last_error = error?.code==='RECOVERY_READ_ONLY' ? 'RECOVERY_READ_ONLY' : 'REQUEST_INVALID';
        finish_op(op, error);
        return;
    }
    arm_response_timeout(op);
    try {
        Promise.resolve(op.group_frames ? send_group_frames(op) : tx_data_frame(op.cmd, 0, 0, bb)).then(() => {
            if (active_op !== op) return;
            op.tx_done = true;
            finish_when_ready(op);
        }).catch(error => {
            if (active_op === op) abort_transport(error, 'TX_FAILED');
        });
    } catch (error) {
        abort_transport(error, 'TX_FAILED');
    }
}

function finish_when_ready(op) {
    // A notification can arrive before Web Bluetooth finishes writeValue().
    // Keep the queue locked until both sides finish, including a late TX error.
    if (op.tx_done && op.rx_done) finish_op(op, op.rx_error, op.response);
}

function finish_op(op, error, response) {
    if (active_op !== op) return;
    finish_command_observation(op,error,response);
    finish_upload_operation(op,error,response);
    if (op.tx_done && op.rx_done) ++transport_stats.completedCommands;
    clearTimeout(response_timer);
    response_timer = null;
    reset_rx();
    active_op = null;
    op_ongoing = false;
    if (error) op.p_reject(error);
    else op.p_resolve(response);
    process_op_queue();
}

function arm_response_timeout(op) {
    clearTimeout(response_timer);
    response_timer = setTimeout(() => {
        if (active_op === op) abort_transport(Object.assign(new Error('Bluetooth response timed out'), {code: 'TIMEOUT'}), 'TIMEOUT');
    }, RESPONSE_IDLE_TIMEOUT);
}

function abort_transport(error, code) {
    // After a malformed/incomplete exchange, a late packet must not be consumed
    // as the response to a new command. Cancel work and require reconnection.
    transport_last_error = code;
    on_ble_disconnected(error);
    pixl.disconnect({ immediate: true });
}

export function init() {
    if (initialized) return;
    initialized = true;
    sharedEventDispatcher().addListener("ble_rx_data", on_rx_data);
    sharedEventDispatcher().addListener("ble_connected", on_ble_connected);
    sharedEventDispatcher().addListener("ble_disconnected", on_ble_disconnected);
    sharedEventDispatcher().addListener("ble_connect_error", reason => {
        transport_last_error = 'CONNECT_FAILED';
        on_ble_disconnected(reason);
    });
}

export function get_version() {
    console.log("get_version");
    const generation = transport_generation;
    return negotiate_transport().then(() => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        return op_queue_push(0x01,
        b => { },
        b => {
            var ver = read_string(b);
            var ble_addr = "";
            if (b.remaining()) {
                ble_addr = read_string(b);
            }
            // Install the gate before finish_op can dispatch an already queued
            // request; promise continuations run only after that dispatch.
            if (generation!==transport_generation) throw new Error('Bluetooth session changed');
            require_recovery_read(ver);
            return {
                ver: ver,
                ble_addr: ble_addr
            }
        }).then(response=>{
            if (generation!==transport_generation) throw new Error('Bluetooth session changed');
            return response;
        });
    });
}

// This is an application capability probe, NOT a measurement of the browser's
// negotiated ATT MTU. Older firmware rejects the new command with status255.
export function negotiate_transport() {
    if (transport_capabilities) return Promise.resolve(transport_capabilities);
    if (transport_probe) return transport_probe;
    const generation = transport_generation;
    const pending = op_queue_push(0x03, () => {}, b => {
        if ((b.remaining() !== 8 && b.remaining() !== 10) || b.readUint8() !== 80 || b.readUint8() !== 88 ||
            b.readUint8() !== 68 || b.readUint8() !== 70 || b.readUint8() !== 1) {
            throw new Error('Invalid file-transfer capability response');
        }
        const flags = b.readUint8(), maximum = b.readUint16();
        if ((flags & 3) !== 3 || maximum < 1 || maximum > DF_MAX_DATA_SIZE) {
            throw new Error('Unsupported file-transfer capabilities');
        }
        // Firmware reports its current negotiated GATT value capacity. A missing
        // or unclear value retains the universally safe ATT MTU23 limit.
        const advertised = b.remaining() === 2 ? b.readUint16() : null;
        const reportedGattValueCapacity = advertised >= SAFE_GATT_PAYLOAD && advertised <= MTU_MAX_DATA_SIZE
            ? advertised : null;
        const gattValueCapacity = reportedGattValueCapacity ?? SAFE_GATT_PAYLOAD;
        return { chunkedRequests: true, maxRequestPayload: maximum, gattValueCapacity, reportedGattValueCapacity };
    }).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (response.status === 255) {
            transport_capabilities = Object.freeze({ chunkedRequests: false, maxRequestPayload: DF_MAX_DATA_SIZE });
        } else {
            transport_capabilities = Object.freeze(checked_response(response));
        }
        return transport_capabilities;
    });
    transport_probe = pending;
    const clear = () => { if (transport_probe === pending) transport_probe = null; };
    pending.then(clear, clear);
    return pending;
}

export function enter_dfu() {
    console.log("enter_dfu");
    return op_queue_push(0x02,
        b => { },
        b => { });
}

// Optional application diagnostics. Older firmware's UNKNOWN_COMMAND reply is
// expected; a malformed successful reply must still be reported as an error.
// The new link selector is read-only, as is the legacy empty request. Never send
// MTU!, which changes the preference for the next Bluetooth connection.
export function get_mtu_diagnostics(firmwareVersion) {
    const generation = transport_generation;
    const detail = supportsBleTestDiagnostics(firmwareVersion) ? 2 : supportsLinkDiagnostics(firmwareVersion) ? 1 : 0;
    const check = () => { if (generation !== transport_generation) throw new Error('Bluetooth session changed'); };
    function read(selector) {
        return op_queue_push(0x05, b => { if (selector) b.writeUint8(selector); }, b => {
            const data = parseMtuDiagnostics(b.readBytes(b.remaining()).toArrayBuffer());
            if (data.schemaVersion !== selector + 1) throw new Error('Invalid MTU diagnostic version');
            return data;
        }, {max_bytes: [16, 32, 40][selector], optional_probe: selector > 0}).then(response => {
            check();
            // Only an explicit unsupported selector permits a legacy fallback.
            // Invalid data, timeout and session replacement never start another read.
            if (selector && (response.status === 1 || response.status === 255)) return read(selector - 1);
            return response.status === 255 ? null : checked_response(response);
        });
    }
    return read(detail);
}

// Explicit App669/670/690 radio comparison. A fresh capability/readiness check is bracketed
// by local queue checks; this option is never set by ordinary diagnostic reads.
export async function set_ble_test_extension(firmwareVersion, enabled) {
    if (!supportsBleTestDiagnostics(firmwareVersion) || typeof enabled !== 'boolean')
        throw Object.assign(new Error('This firmware does not support the LCD Test 1 radio comparison.'), {code:'BLE_TEST_UNSUPPORTED'});
    const generation = transport_generation;
    const check = () => {
        if (generation !== transport_generation) throw Object.assign(new Error('Bluetooth session changed'), {code:'DISCONNECTED'});
        const state = get_transport_diagnostics();
        if (state.connectionState !== 'connected' || state.activeCommand !== null || state.queuedCommands ||
            state.fileTransferActive || state.queuedFileTransfers)
            throw Object.assign(new Error('Wait until all Bluetooth commands and file transfers have finished.'), {code:'BLE_TEST_BUSY'});
    };
    check();
    const identityRequired = requiresBoundStorageIdentity(firmwareVersion);
    if (identityRequired) {
        const trusted = await trusted_storage_session(firmwareVersion);
        check();
        if (!trusted || !privateIdentityReady(firmwareVersion))
            throw Object.assign(new Error('The running source, bootloader and storage engine do not match this radio profile.'), {code:'BLE_TEST_UNSUPPORTED'});
    }
    const before = await get_mtu_diagnostics(firmwareVersion);
    check();
    if (before?.schemaVersion !== 3 || before.experiment?.testBuild !== true)
        throw Object.assign(new Error('The device did not confirm the LCD Test 1 radio capability.'), {code:'BLE_TEST_UNSUPPORTED'});
    if (!before.sessionReady || !before.fileMode || !before.transferIdle)
        throw Object.assign(new Error('The device file session is not idle and ready.'), {code:'BLE_TEST_BUSY'});
    const response = await op_queue_push(0x05, b => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (identityRequired && !privateIdentityReady(firmwareVersion))
            throw Object.assign(new Error('The bound radio profile changed.'), {code:'BLE_TEST_UNSUPPORTED'});
        for (const byte of [69,86,84,33,Number(enabled)]) b.writeUint8(byte);
    }, b => {
        const data = parseMtuDiagnostics(b.readBytes(b.remaining()).toArrayBuffer());
        if (data.schemaVersion !== 3) throw new Error('Invalid BLE test reply');
        return data;
    }, {max_bytes:40, optional_probe:true});
    if (generation !== transport_generation) throw Object.assign(new Error('Bluetooth session changed'), {code:'DISCONNECTED'});
    // SDK rejection is a valid bounded status response. The caller must inspect
    // lastOptionResult before showing success; the previous enabled state remains.
    return checked_response(response);
}

export function get_ui_diagnostics() {
    const generation = transport_generation;
    return op_queue_push(0x04, () => {}, b =>
        parseUiDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()), { max_bytes: 104 })
        .then(response => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return response.status === 255 ? null : checked_response(response);
        });
}

export function get_menu_diagnostics(firmwareVersion) {
    if (!supportsMenuDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    const checkSession = () => {
        if (generation !== transport_generation)
            throw Object.assign(new Error('Bluetooth session changed'), {code: 'DISCONNECTED'});
    };
    const read = version => op_queue_push(0x04, b => b.writeUint8(version), b => {
        const data = parseMenuDiagnostics(b.readBytes(b.remaining()).toArrayBuffer());
        if (data.schemaVersion !== version) throw new Error('Invalid menu diagnostic version');
        return data;
    }, {max_bytes: version === 2 ? 32 : 16, optional_probe: true});
    // One bounded v2 query; only an explicit unsupported form (ERR/UNKNOWN)
    // permits one v1 fallback. Malformed success, timeout and session changes do not.
    const finish = response => {
        checkSession();
        return response.status === 1 || response.status === 255 ? null : checked_response(response);
    };
    return read(2).then(response => {
        checkSession();
        return response.status === 1 || response.status === 255 ? read(1).then(finish) : finish(response);
    });
}

export function get_lcd_build_diagnostics(firmwareVersion) {
    const board = buildDiagnosticBoard(firmwareVersion);
    if (!board) return Promise.resolve(null);
    const generation = transport_generation;
    const extended=['2.22.0-DE4.4-t14','2.22.0-DE4.4-t15','2.22.0-DE4.4-t16','2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4', '2.22.0-DE4.6-OLEDt7', '2.22.0-DE4.6-OLEDt8'].includes(firmwareVersion);
    return op_queue_push(0x0c, b => {if(extended)b.writeUint8(1);}, b => {
        const report=parseBuildDiagnostics(b.readBytes(b.remaining()).toArrayBuffer(), board);
        if(report.schemaVersion!==(extended?2:1))throw Object.assign(Error('Unexpected PXBI version'),{code:'RESPONSE_INVALID'});
        return report;
    }, {max_bytes:extended?88:80, optional_probe:true}).then(response => {
            if (generation !== transport_generation) throw Object.assign(new Error('Bluetooth session changed'), {code:'DISCONNECTED'});
            return response.status === 255 || response.status === 1 ? null : checked_response(response);
        });
}

export function get_flash_diagnostics(firmwareVersion) {
    if (!supportsFlashDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    return op_queue_push(0x0b, () => {}, b => parseFlashDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()),
        {max_bytes: 12, optional_probe: true}).then(response => {
            if (generation !== transport_generation) throw Object.assign(new Error('Bluetooth session changed'), {code:'DISCONNECTED'});
            return response.status === 255 || response.status === 1 ? null : checked_response(response);
        });
}

export function get_display_photo(firmwareVersion) {
    if (!supportsDisplayPhoto(firmwareVersion)) return Promise.resolve(null);
    const reportsBusy = hasOledSystemDiagnostics(firmwareVersion) || Object.hasOwn(LCD_Z21_COUNTERS, firmwareVersion);
    const generation = transport_generation;
    const checkSession = () => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    };
    return captureDisplayPhoto(page => op_queue_push(0x0a,
        b => { b.writeUTF8String('LCD1'); b.writeUint8(page); },
        b => parseDisplayPage(b.readBytes(b.remaining()).toArrayBuffer(), page), { max_bytes: 168, optional_probe: reportsBusy })
        .then(response => {
            if (response.status === 255) return null;
            if (response.status === 1 && reportsBusy)
                throw Object.assign(new Error('Display capture unavailable'), {code:'DISPLAY_UNAVAILABLE'});
            return checked_response(response);
        }), checkSession);
}

export function get_runtime_diagnostics(firmwareVersion) {
    if (lacksOledSystemDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    return op_queue_push(0x06, () => {}, b =>
        parse_runtime_diagnostics(b.readBytes(b.remaining()).toArrayBuffer()), { max_bytes: 64 })
        .then(async response => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            const runtime=response.status === 255 ? null : checked_response(response);
            if(!runtime||!['2.22.0-DE4.4-t14','2.22.0-DE4.4-t15','2.22.0-DE4.4-t16','2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(firmwareVersion))return runtime;
            const operation=await op_queue_push(0x06,b=>b.writeUint8(1),b=>parseVfsOperation(b.readBytes(b.remaining()).toArrayBuffer()),{max_bytes:32,optional_probe:true});
            if(generation!==transport_generation)throw Object.assign(Error('Bluetooth session changed'),{code:'DISCONNECTED'});
            return {...runtime,vfsOperation:[1,255].includes(operation.status)?null:checked_response(operation)};
        });
}

// Optional read-only fixed-layout snapshot. It is requested only by the user;
// old firmware may reply UNKNOWN_COMMAND without invalidating the connection.
export function get_boot_diagnostics() {
    const generation = transport_generation;
    return op_queue_push(0x07, () => {}, b =>
        parseBootDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()), { max_bytes: 128 })
        .then(response => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return response.status === 255 ? null : checked_response(response);
        });
}

export function get_power_diagnostics(firmwareVersion) {
    if (lacksOledSystemDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    const extended = (firmwareVersion === '2.22.0-DE4.4-t1' && LCD_Z21_COUNTERS[firmwareVersion] === 695) || (firmwareVersion === '2.22.0-DE4.4-t2' && LCD_Z21_COUNTERS[firmwareVersion] === 696) || (firmwareVersion === '2.22.0-DE4.4-t3' && LCD_Z21_COUNTERS[firmwareVersion] === 697) || (firmwareVersion === '2.22.0-DE4.4-t6' && LCD_Z21_COUNTERS[firmwareVersion] === 700) || (firmwareVersion === '2.22.0-DE4.4-t7' && LCD_Z21_COUNTERS[firmwareVersion] === 701) || (firmwareVersion === '2.22.0-DE4.4-t8' && LCD_Z21_COUNTERS[firmwareVersion] === 702) || (firmwareVersion === '2.22.0-DE4.4-t9' && LCD_Z21_COUNTERS[firmwareVersion] === 703) || (firmwareVersion === '2.22.0-DE4.4-t10' && LCD_Z21_COUNTERS[firmwareVersion] === 704) || (firmwareVersion === '2.22.0-DE4.4-t11' && LCD_Z21_COUNTERS[firmwareVersion] === 705) || (firmwareVersion === '2.22.0-DE4.4-t12' && LCD_Z21_COUNTERS[firmwareVersion] === 706) || (firmwareVersion === '2.22.0-DE4.4-t13' && LCD_Z21_COUNTERS[firmwareVersion] === 707) || (firmwareVersion === '2.22.0-DE4.4-t14' && LCD_Z21_COUNTERS[firmwareVersion] === 708) || (firmwareVersion === '2.22.0-DE4.4-t15' && LCD_Z21_COUNTERS[firmwareVersion] === 709) || (firmwareVersion === '2.22.0-DE4.4-t16' && LCD_Z21_COUNTERS[firmwareVersion] === 710) || (firmwareVersion === '2.22.0-DE4.4-t17' && LCD_Z21_COUNTERS[firmwareVersion] === 711) || (firmwareVersion === '2.22.0-DE4.4-t18' && LCD_Z21_COUNTERS[firmwareVersion] === 712) || (firmwareVersion === '2.22.0-DE4.4-t19' && LCD_Z21_COUNTERS[firmwareVersion] === 713) || (firmwareVersion === '2.22.0-DE4.4-t20' && LCD_Z21_COUNTERS[firmwareVersion] === 714);
    const withAge = (firmwareVersion === '2.22.0-DE4.4-t21' && LCD_Z21_COUNTERS[firmwareVersion] === 715) || (firmwareVersion === '2.22.0-DE4.4-t22' && LCD_Z21_COUNTERS[firmwareVersion] === 716) || (firmwareVersion === '2.22.0-DE4.5' && LCD_Z21_COUNTERS[firmwareVersion] === 717) || (firmwareVersion === '2.22.0-DE4.6-t1' && LCD_Z21_COUNTERS[firmwareVersion] === 718) || (firmwareVersion === '2.22.0-DE4.6-t2' && LCD_Z21_COUNTERS[firmwareVersion] === 719) || (firmwareVersion === '2.22.0-DE4.6-t3' && LCD_Z21_COUNTERS[firmwareVersion] === 720) || (firmwareVersion === '2.22.0-DE4.6-t4' && LCD_Z21_COUNTERS[firmwareVersion] === 721) || (firmwareVersion === '2.22.0-DE4.6-t5' && LCD_Z21_COUNTERS[firmwareVersion] === 722);
    const withAdc = firmwareVersion === '2.22.0-DE4.6-t5';
    function read(schema) {
        return op_queue_push(0x08, b => { if (schema > 1) b.writeUint8(schema - 1); }, b => {
            const report = parsePowerDiagnostics(b.readBytes(b.remaining()).toArrayBuffer());
            if (report.schemaVersion !== schema) throw new Error('Unexpected power diagnostic version');
            return report;
        }, { max_bytes: [0,16,30,32,34][schema], optional_probe: schema > 1 })
            .then(response => {
                if (generation !== transport_generation) throw new Error('Bluetooth session changed');
                if (withAdc && schema > 1 && (response.status === 1 || response.status === 255)) return read(schema - 1);
                return response.status === 255 ? null : checked_response(response);
            });
    }
    return read(withAdc ? 4 : withAge ? 3 : extended ? 2 : 1);
}

// Explicit optional read, serialized by the same queue as all file operations.
export function get_startup_diagnostics(firmwareVersion) {
    if (lacksOledSystemDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    const known = firmwareVersion === '2.22.0-DE3.71t1' ? '2.22.0-DE3.71' : firmwareVersion;
    function read(detail) {
        return op_queue_push(0x09, b => { if (detail) b.writeUint8(detail); }, b => {
            const data=parseStartupDiagnostics(b.readBytes(b.remaining()).toArrayBuffer());
            if (detail === 4 && data.schemaVersion !== 5) throw new Error('Invalid startup test diagnostic version');
            return data;
        }, { max_bytes: [32,40,80,84,112][detail], optional_probe: detail > 0 })
            .then(response => {
                if (generation !== transport_generation) throw new Error('Bluetooth session changed');
                if (detail && (response.status === 1 || response.status === 255)) return read(detail - 1);
                return response.status === 255 ? null : checked_response(response);
            });
    }
    // Supported OLED trials record native VFS startup phases without a PackedFS mount profile.
    if (hasOledSystemDiagnostics(known)) return read(1);
    // App700–App708 mount profiling is independent of the experimental BLE setter.
    // Only the exact source/board/boot/engine identity enables selector 4.
    if ((known === '2.22.0-DE4.4-t6' && LCD_Z21_COUNTERS[known] === 700) ||
        (known === '2.22.0-DE4.4-t7' && LCD_Z21_COUNTERS[known] === 701) ||
        (known === '2.22.0-DE4.4-t8' && LCD_Z21_COUNTERS[known] === 702) || (known === '2.22.0-DE4.4-t9' && LCD_Z21_COUNTERS[known] === 703) || (known === '2.22.0-DE4.4-t10' && LCD_Z21_COUNTERS[known] === 704) || (known === '2.22.0-DE4.4-t11' && LCD_Z21_COUNTERS[known] === 705) || (known === '2.22.0-DE4.4-t12' && LCD_Z21_COUNTERS[known] === 706) || (known === '2.22.0-DE4.4-t13' && LCD_Z21_COUNTERS[known] === 707) || (known === '2.22.0-DE4.4-t14' && LCD_Z21_COUNTERS[known] === 708) || (known === '2.22.0-DE4.4-t15' && LCD_Z21_COUNTERS[known] === 709) || (known === '2.22.0-DE4.4-t16' && LCD_Z21_COUNTERS[known] === 710) || (known === '2.22.0-DE4.4-t17' && LCD_Z21_COUNTERS[known] === 711) || (known === '2.22.0-DE4.4-t18' && LCD_Z21_COUNTERS[known] === 712) || (known === '2.22.0-DE4.4-t19' && LCD_Z21_COUNTERS[known] === 713) || (known === '2.22.0-DE4.4-t20' && LCD_Z21_COUNTERS[known] === 714) || (known === '2.22.0-DE4.4-t21' && LCD_Z21_COUNTERS[known] === 715) || (known === '2.22.0-DE4.4-t22' && LCD_Z21_COUNTERS[known] === 716) || (known === '2.22.0-DE4.5' && LCD_Z21_COUNTERS[known] === 717) || (known === '2.22.0-DE4.6-t1' && LCD_Z21_COUNTERS[known] === 718) || (known === '2.22.0-DE4.6-t2' && LCD_Z21_COUNTERS[known] === 719) || (known === '2.22.0-DE4.6-t3' && LCD_Z21_COUNTERS[known] === 720) || (known === '2.22.0-DE4.6-t4' && LCD_Z21_COUNTERS[known] === 721) || (known === '2.22.0-DE4.6-t5' && LCD_Z21_COUNTERS[known] === 722)) {
        return trusted_storage_session(known).then(trusted => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return read(trusted ? 4 : 3);
        });
    }
    if (supportsBleTestDiagnostics(known)) return read(4);
    if (Object.hasOwn(LCD_Z21_COUNTERS, known)) return read(3);
    return read(supportsLegacyLcdFeature(known, 62) ? 2 : supportsLegacyLcdFeature(known, 61) ? 1 : 0);
}

export function parse_runtime_diagnostics(buffer) {
    const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== 64 ||
        bytes[0] !== 80 || bytes[1] !== 88 || bytes[2] !== 68 || bytes[3] !== 71 ||
        bytes[4] !== 1 || bytes[5] !== 64 || bytes[10] !== 0 || bytes[11] !== 0) {
        throw new Error('Invalid runtime diagnostic response');
    }
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), flags = bytes[6];
    const u32 = offset => v.getUint32(offset, true);
    const available = (offset, bit) => (flags & bit) && u32(offset) !== 0xffffffff ? u32(offset) : null;
    const pool = available(40, 1), free = available(24, 1), largest = available(32, 1);
    const minFree = available(28, 2), minLargest = available(36, 2);
    if (pool !== null && (free > pool || largest > free || minFree > pool || minLargest > pool)) {
        throw new Error('Invalid runtime memory counters');
    }
    const reserved = available(48, 4), untouched = available(52, 8);
    if (untouched !== null && (reserved === null || untouched > reserved)) {
        throw new Error('Invalid runtime stack bounds');
    }
    return Object.freeze({
        schemaVersion: 1, scope: 'since-device-restart',
        lastLocalBleCause: bytes[7], lastHciReason: flags & 32 ? bytes[8] : null,
        disconnects: v.getUint16(12, true), queueOverflows: v.getUint16(14, true),
        timeouts: v.getUint16(16, true), allocationFailures: v.getUint16(18, true),
        lastVfsCommand: flags & 64 ? bytes[9] : null,
        lastVfsError: flags & 64 ? v.getInt32(20, true) : null,
        heapPoolBytes: pool, heapFreeBytes: free, largestFreeBlockBytes: largest,
        sampledMinFreeBytes: minFree, sampledMinLargestBlockBytes: minLargest,
        maxAllocatedPayloadBytes: available(44, 1), stackReservedBytes: reserved,
        stackMinFreeBytes: untouched, memorySamples: u32(56), vfsErrors: u32(60)
    });
}

export function vfs_get_drive_list(caller = 'other') {
    console.log("vfs_get_drive_list");
    // Close over the old bucket so a late reply cannot contaminate a newly
    // connected session. Unknown labels never enter diagnostic exports.
    const bucket = driveSpaceObservations[driveSpaceCallers.includes(caller) ? caller : 'other'];
    countDriveSpace(bucket, 'requested');
    return op_queue_push(0x10,
        b => { },
        b => {
            var drives = [];
            var d_cnt = b.readUint8();
            for (var index = 0; index < d_cnt; index++) {
                var drive = {};
                drive.status = b.readUint8();
                drive.label = String.fromCharCode(b.readByte());
                drive.name = read_string(b);
                drive.total_size = b.readUint32();
                // The firmware sends available bytes, not occupied bytes.
                drive.free_size = b.readUint32();

                drives.push(drive);
            }
            return drives;
        }).then(response => {
            countDriveSpace(bucket, response.status === 0 ? 'succeeded' : 'failed');
            return response;
        }, error => {
            countDriveSpace(bucket, 'failed');
            throw error;
        });
}

export function vfs_drive_format(path) {
    console.log("vfs_drive_format", path);
    return op_queue_push(0x11,
        b => { b.writeByte(path.charCodeAt(0)) },
        b => { });
}

export function get_storage_recovery_diagnostics(firmwareVersion) {
    if (!supportsStorageRecoveryDiagnostics(firmwareVersion)) return Promise.resolve(null);
    require_recovery_read(firmwareVersion);
    if (recovery_query?.generation===transport_generation) return recovery_query.promise;
    const generation=transport_generation, query={generation};
    let latched=recovery_session.latched;
    recovery_session={supported:true,state:'pending',data:null,latched};
    query.promise=op_queue_push(0x1c,b=>{b.writeUint8(69);b.writeUint8(3);},b=>
        parseStorageRecoveryDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()),{max_bytes:16})
      .then(async response=>{
        if (generation!==transport_generation) throw new Error('Bluetooth session changed');
        const data=checked_response(response);
        if (latched&&!data.active) throw new Error('Recovery mode changed without reconnecting.');
        latched=latched||data.active;
        recovery_session={supported:true,state:'pending',data:null,latched};
        const identityVerified=requiresBoundStorageIdentity(firmwareVersion) && await trusted_storage_session(firmwareVersion);
        if (generation!==transport_generation) throw new Error('Bluetooth session changed');
        if (!data.active && !identityVerified)
            throw Object.assign(new Error('The exact application source and storage engine were not confirmed.'),{code:'RECOVERY_UNAVAILABLE'});
        recovery_session={supported:true,state:'available',data,latched,identityVerified};
        return data;
      }).catch(error=>{
        if (generation===transport_generation) recovery_session={supported:true,state:'failed',data:null,latched};
        throw error;
      }).finally(()=>{if(recovery_query===query) recovery_query=null;});
    recovery_query=query;
    return query.promise;
}

// Existing read-only selector. No write/flash action, retries or changed device
// settings. Unknown firmware and an unconfirmed source/engine are not opted in.
export async function get_storage_write_profile(firmwareVersion) {
    if (!supportsWriteProfileDiagnostics(firmwareVersion)) return null;
    const generation = transport_generation;
    if (!await trusted_storage_session(firmwareVersion)) return null;
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    const response = await op_queue_push(0x09,b => b.writeUint8(5),b =>
        parseWriteProfileDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()),{max_bytes:76,optional_probe:true});
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    return [1,255].includes(response.status) ? null : checked_response(response);
}

export async function get_staged_group_profile(firmwareVersion) {
    if (!supportsStagedGroupProfile(firmwareVersion) || !requiresBoundStorageIdentity(firmwareVersion)) return null;
    const generation = transport_generation;
    if (!await trusted_storage_session(firmwareVersion)) return null;
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    const response = await op_queue_push(0x09,b => b.writeUint8(6),b =>
        parseStagedGroupProfile(b.readBytes(b.remaining()).toArrayBuffer()),{max_bytes:80,optional_probe:true});
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    return [1,255].includes(response.status) ? null : checked_response(response);
}

export async function get_staged_group_totals(firmwareVersion) {
    if (!supportsStagedGroupTotals(firmwareVersion)) return null;
    const generation=transport_generation;
    if (!await trusted_storage_session(firmwareVersion) || generation!==transport_generation) return null;
    const response=await op_queue_push(0x09,b=>b.writeUint8(7), b=>
        parseStagedGroupTotals(b.readBytes(b.remaining()).toArrayBuffer()), {max_bytes:68,optional_probe:true});
    return generation!==transport_generation || [1,255].includes(response.status) ? null : checked_response(response);
}

// An omitted mode reads only. The optional selector is volatile and is reset
// on disconnect. Keep both operations outside the timed upload window.
export async function group_copy_profile(firmwareVersion, mode) {
    if (mode !== undefined && mode !== 0 && mode !== 1) throw new Error('Invalid group copy mode');
    if (!supportsGroupCopyProfile(firmwareVersion) || !requiresBoundStorageIdentity(firmwareVersion))
        throw new Error('App711, App712, App713, App714, App715, App716 or App717 required');
    const generation = transport_generation;
    if (!await trusted_storage_session(firmwareVersion)) throw new Error('Unconfirmed group-copy firmware identity');
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    const response = await op_queue_push(0x0d, b => { if (mode !== undefined) b.writeUint8(mode); },
        b => parseGroupCopyProfile(b.readBytes(b.remaining()).toArrayBuffer()), {max_bytes:44});
    if (generation !== transport_generation) throw new Error('Bluetooth session changed');
    const profile = checked_response(response);
    if (mode !== undefined && profile.activeMode !== mode) throw new Error('Unconfirmed group copy mode');
    return profile;
}

// A cached PackedFS RAM snapshot: no filesystem scan or collection is run.
export function get_storage_gc_diagnostics(firmwareVersion) {
    if (!supportsStorageGcDiagnostics(firmwareVersion)) return Promise.resolve(null);
    const generation = transport_generation;
    return op_queue_push(0x1c, b => { b.writeUint8(69); b.writeUint8(2); }, b =>
        parseStorageGcDiagnostics(b.readBytes(b.remaining()).toArrayBuffer()), {max_bytes:24, optional_probe:true})
        .then(response => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return response.status === 1 || response.status === 255 ? null : checked_response(response);
        });
}

export function vfs_storage_info(drive) {
    return read_storage_info(drive, false);
}
// An explicit read-only opt-in keeps old browsers' exact flag contract intact.
// Old firmware rejects the extra request byte; retry only that documented reply,
// never a timeout, malformed response, or an operation in a replacement session.
export function vfs_storage_info_extended(drive) {
    const generation=transport_generation;
    const query={};
    return read_storage_info(drive, true, query).then(response => {
        if (generation!==transport_generation) throw new Error('Bluetooth session changed');
        return response.status===1 || response.status===255 ? read_storage_info(drive,false,query) : response;
    });
}
function read_storage_info(drive, extended, query={}) {
    if (!['I','E'].includes(drive)) return Promise.reject(new Error('Invalid storage drive.'));
    if (!query.started) {
        query.started=true; storage_info_queries.set(drive,query); storage_info_cache.delete(drive);
    }
    const generation = transport_generation;
    return op_queue_push(0x1c, b => {b.writeUint8(drive.charCodeAt(0));if(extended)b.writeUint8(1);}, b => {
        if (b.remaining() !== 8) throw new Error('Invalid storage information length.');
        const data = Array.from(new Uint8Array(b.readBytes(8).toArrayBuffer()));
        if (data[0] !== 1 || data[1] !== drive.charCodeAt(0) || ![1,2,3].includes(data[2]) || data[3] > 1 ||
            (data[4] & ~(extended?15:7)) || ((data[4]&8) && (drive!=='E'||data[2]!==3||(data[4]&7)!==7)) ||
            data[5] !== 128 || data[6] !== 64 || data[7] !== 48) throw new Error('Unsupported storage information.');
        return {schema:1,drive,backend:data[2],mounted:!!data[3],flags:data[4],metaLen:data[5],pathMax:data[6],nameMax:data[7]};
    },{optional_probe:extended}).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (storage_info_queries.get(drive)===query) {
            if (response.status === 0) storage_info_cache.set(drive, Object.freeze({...response.data}));
            else storage_info_cache.delete(drive);
        }
        return response;
    }, error => {
        if (generation===transport_generation && storage_info_queries.get(drive)===query) storage_info_cache.delete(drive);
        throw error;
    });
}
export function vfs_storage_layout(drive) {
    if (drive !== 'E') return Promise.reject(new Error('Packed storage layout is supported only for E:.'));
    return op_queue_push(0x1f, b => b.writeUint8(drive.charCodeAt(0)), b => {
        if (b.remaining() !== 72) throw new Error('Invalid storage layout length.');
        const bytes = new Uint8Array(b.readBytes(72).toArrayBuffer()), v = new DataView(bytes.buffer);
        if (bytes[0] !== 1 || bytes[1] !== 69 || bytes[2] !== 3 || bytes[3] > 1 ||
            v.getUint32(4,true) !== 0x31534650 || v.getUint32(36,true) !== 7) throw new Error('Unsupported packed storage layout.');
        const layout = {schema:1,drive,backend:3,mounted:!!bytes[3],magic:v.getUint32(4,true),
            flashBytes:v.getUint32(8,true),blockSize:v.getUint32(12,true),blockCount:v.getUint32(16,true),
            readSize:v.getUint16(20,true),progSize:v.getUint16(22,true),cacheSize:v.getUint16(24,true),
            metadataBytes:v.getUint16(26,true),shardTarget:v.getUint32(28,true),maxShards:bytes[32],
            pathCap:bytes[33],nameCap:bytes[34],maxHandles:bytes[35],flags:v.getUint32(36,true),
            engineSha256:Array.from(bytes.slice(40),x=>x.toString(16).padStart(2,'0')).join('')};
        if (!layout.blockSize || !layout.blockCount || layout.blockSize*layout.blockCount !== layout.flashBytes ||
            !layout.readSize || !layout.progSize || !layout.cacheSize || !layout.metadataBytes ||
            !layout.shardTarget || !layout.maxShards || !layout.maxHandles || layout.pathCap < 2 || layout.nameCap < 2 ||
            /^0{64}$|^f{64}$/u.test(layout.engineSha256)) throw new Error('Invalid packed storage geometry.');
        return Object.freeze(layout);
    });
}
// op0 reads state, op1 seals an independently verified restore, op2 reboots.
// Callers must keep these distinct; no implicit format or reconnect action.
export function vfs_import_state(drive, operation = 0, archiveSha256 = null) {
    if (drive !== 'E' || ![0,1,2,3].includes(operation) ||
        (operation === 3 ? !/^[a-f0-9]{64}$/u.test(archiveSha256 || '') || /^0{64}$/u.test(archiveSha256) : archiveSha256 !== null)) return Promise.reject(new Error('Invalid import operation.'));
    return op_queue_push(0x20, b => {b.writeUint8(69);b.writeUint8(operation);if(operation===3)for(const pair of archiveSha256.match(/../g))b.writeUint8(parseInt(pair,16));}, b => {
        if (b.remaining() !== 40) throw new Error('Invalid import state length.');
        const data = Array.from(new Uint8Array(b.readBytes(40).toArrayBuffer()));
        const hash=data.slice(8).map(x=>x.toString(16).padStart(2,'0')).join('');
        if (data[0] !== 1 || data[1] !== 69 || data[2] !== 3 || data.slice(3,8).some(x=>x>1) ||
            (!!data[5] !== (!!data[3]&&!data[4])) || (!data[6] && !/^0{64}$/u.test(hash)) ||
            (data[6] && /^0{64}$/u.test(hash))) throw new Error('Invalid import state.');
        return Object.freeze({schema:1,drive,backend:3,mounted:!!data[3],pending:!!data[4],ready:!!data[5],
            bound:!!data[6],rebootRequired:!!data[7],archiveSha256:data[6]?hash:null});
    });
}
export function vfs_backup_digest(path, size, firmwareVersion) {
    path_validation(path);
    if (!Number.isSafeInteger(size) || size < 0 || path.length <= 3) throw new Error('Invalid backup file.');
    // OLED Test 6 supports SPIFFS and LittleFS; only PackedFS builds register 0x21.
    if (file_digest_unsupported || !supportsLegacyLcdFeature(firmwareVersion, 66) || size > 572 || !path.startsWith('E:/')) return Promise.resolve(null);
    // Both the UTF-8 path length and the expected file length are uint16.
    // A regular OPEN requires one less byte and may still fit this connection.
    if (get_utf8_byte_size(path) + 4 > (transport_capabilities?.maxRequestPayload ?? DF_MAX_DATA_SIZE)) return Promise.resolve(null);
    const generation = transport_generation;
    return op_queue_push(0x21, b => { write_string(b, path); b.writeUint16(size); }, b => {
        if (b.remaining() !== 32) throw new Error('Invalid backup digest length.');
        const bytes = new Uint8Array(b.readBytes(32).toArrayBuffer());
        return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    }, { max_bytes: 32 }).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (response.status === 255) { file_digest_unsupported = true; return null; }
        return checked_response(response);
    });
}
function read_revision(b) {
    const lo = b.readUint32(), hi = b.readUint32();
    if (!lo && !hi) throw new Error('Invalid storage revision.');
    return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0');
}

let privateIdentityProbe = null;
function privateIdentityReady(firmwareVersion) {
    return privateIdentityProbe?.generation === transport_generation && privateIdentityProbe.firmwareVersion === firmwareVersion && privateIdentityProbe.confirmed === true;
}
export async function trusted_storage_session(firmwareVersion) {
    if (!requiresBoundStorageIdentity(firmwareVersion)) return true;
    const generation = transport_generation;
    if (!privateIdentityProbe || privateIdentityProbe.generation !== generation || privateIdentityProbe.firmwareVersion !== firmwareVersion) {
        if (privateIdentityProbe?.generation === generation && privateIdentityProbe.firmwareVersion !== firmwareVersion) {
            guarded_create_probe = null;
            group_create_probe = null;
            window_create_probe = null;
            stage_window_create_probe = null;
            small_create_generation = -1;
            small_batch_capability = null;
        }
        const readIdentity = async () => {
            const boot = await get_boot_diagnostics();
            const build = await get_lcd_build_diagnostics(firmwareVersion);
            const response = await vfs_storage_layout('E');
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return response.status === 0 && matchesPrivateStorageIdentity(boot, build, response.data, firmwareVersion);
        };
        const probe = {generation, firmwareVersion, confirmed:false};
        probe.result = readIdentity().then(matches => {
            if (generation !== transport_generation) throw new Error('Bluetooth session changed');
            return probe.confirmed = matches;
        }).catch(error => {
            if (privateIdentityProbe === probe) privateIdentityProbe = null;
            throw error;
        });
        privateIdentityProbe = probe;
    }
    return privateIdentityProbe.result;
}

export function vfs_small_create_revision(firmwareVersion) {
    if (requiresBoundStorageIdentity(firmwareVersion) && !privateIdentityReady(firmwareVersion))
        return trusted_storage_session(firmwareVersion).then(ok => ok && privateIdentityReady(firmwareVersion) ? vfs_small_create_revision(firmwareVersion) : null);
    if (!(LCD_Z21_COUNTERS[firmwareVersion] >= 661)) return Promise.resolve(null);
    const generation = transport_generation;
    small_create_generation = -1;
    return op_queue_push(0x22, () => {}, b => {
        if (b.remaining() !== 16 || b.readUint32() !== 0x43535850 || b.readUint8() !== 1)
            throw new Error('Invalid small-file capability.');
        const flags = b.readUint8();
        if (![3,7].includes(flags) || b.readUint16() !== 572) throw new Error('Invalid small-file capability.');
        small_read_supported = !!(flags & 4);
        return read_revision(b);
    }, {max_bytes:16}).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (response.status === 255) return null;
        const revision = checked_response(response);
        small_create_generation = generation;
        return revision;
    });
}

// Version and connection capabilities gate the probe. The folder publisher also
// verifies the mounted engine before granting access to private staging writes.
function expected_group_maximum(version) {
    return windowFirmware(version) ? 8 : 4;
}

export function vfs_group_create_limit(guarded = false) {
    const probe = guarded ? guarded_create_probe : group_create_probe;
    return probe?.generation === transport_generation && probe.available ? probe.maxMembers : 0;
}

async function probe_window_create(version, grouped, staged = false) {
    const observed=groupCapabilityObservations[staged?'staged':'guarded'];
    if (!(staged ? stageWindowFirmware(version) : windowFirmware(version)) || grouped.maxMembers !== 8 ||
        !privateIdentityReady(version)) {observed.window='not-eligible';return false;}
    if(!pixl.can_write_without_response?.()){observed.window='write-command-unavailable';return false;}
    observed.window='pending';
    const generation = transport_generation;
    const probe = {generation,available:false};
    if (staged) stage_window_create_probe = probe; else window_create_probe = probe;
    const reply = await op_queue_push(staged ? 0x2d : 0x2b,() => {},b => {
        if (b.remaining() !== 24 || b.readUint32() !== (staged ? 0x57535850 : 0x57425850) || b.readUint8() !== 1 ||
            b.readUint8() !== 8 || b.readUint8() !== 2 || b.readUint8() !== (staged ? 2 : 1) || b.readUint16() !== 572)
            throw new Error('Invalid grouped window capability');
        const maxBody = b.readUint16(), maxDataBytes = b.readUint16(), reserved = b.readUint16();
        const limit = Math.min(transport_capabilities.maxRequestPayload,transport_capabilities.gattValueCapacity-DF_HEADER_SIZE,DF_MAX_DATA_SIZE);
        if (maxBody !== 5073 || maxDataBytes !== limit-7 || reserved !== 0)
            throw new Error('Invalid grouped window bounds');
        return Object.freeze({maxCredits:2,maxBody,maxDataBytes,revision:read_revision(b)});
    },{max_bytes:24,optional_probe:true});
    if (generation !== transport_generation || !privateIdentityReady(version)) throw new Error('Bluetooth session changed');
    if (reply.status === 255) {observed.window='device-unsupported';return false;}
    probe.value = checked_response(reply);
    probe.available = true;
    observed.window='available';
    return true;
}

export function vfs_probe_group_create(firmwareVersion) {
    if (requiresBoundStorageIdentity(firmwareVersion) && !privateIdentityReady(firmwareVersion))
        return trusted_storage_session(firmwareVersion).then(ok => {
            if(ok&&privateIdentityReady(firmwareVersion))return vfs_probe_group_create(firmwareVersion);
            noteGroupCapability('staged','unavailable','identity-unconfirmed');return false;
        });
    const unavailable=!requiresBoundStorageIdentity(firmwareVersion)&&!['2.22.0-DE4.2-b1','2.22.0-DE4.2-b2'].includes(firmwareVersion)?'firmware-not-registered'
        : !transport_capabilities?.chunkedRequests?'transport-not-chunked'
        :transport_capabilities.gattValueCapacity-DF_HEADER_SIZE<(windowFirmware(firmwareVersion)?16:196)?'payload-too-small':null;
    if(unavailable){noteGroupCapability('staged','unavailable',unavailable);return Promise.resolve(false);}
    const generation = transport_generation;
    if (group_create_probe?.generation === generation) return group_create_probe.promise;
    const probe = {generation, available:false, maxMembers: expected_group_maximum(firmwareVersion)};
    noteGroupCapability('staged','pending');
    probe.promise = op_queue_push(0x27, () => {}, b => {
        if (b.remaining() !== 16 || b.readUint32() !== 0x47425850 || b.readUint8() !== 1 ||
            b.readUint8() !== probe.maxMembers || b.readUint16() !== 572) throw new Error('Invalid group capability.');
        return read_revision(b);
    }, {max_bytes:16}).then(reply => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        if (reply.status === 255) {noteGroupCapability('staged','unavailable','device-unsupported');return false;}
        checked_response(reply);
        return probe_window_create(firmwareVersion, probe, true).then(() => {
            noteGroupCapability('staged','available',null,probe.maxMembers,groupCapabilityObservations.staged.window);
            return probe.available=true;
        });
    }).catch(error => {
        if(generation===transport_generation)noteGroupCapability('staged','failed','probe-failed');
        if (group_create_probe === probe) group_create_probe = null;
        throw error;
    });
    group_create_probe = probe;
    return probe.promise;
}

export async function vfs_probe_guarded_create(version) {
    const unavailable=!requiresBoundStorageIdentity(version)?'firmware-not-registered':!transport_capabilities?.chunkedRequests?'transport-not-chunked'
        :transport_capabilities.gattValueCapacity-DF_HEADER_SIZE<(windowFirmware(version)?16:196)?'payload-too-small':null;
    if(unavailable){noteGroupCapability('guarded','unavailable',unavailable);return false;}
    const generation = transport_generation;
    if (!await trusted_storage_session(version) || transport_generation !== generation) {
        if(generation===transport_generation)noteGroupCapability('guarded','unavailable','identity-unconfirmed');return false;
    }
    if (guarded_create_probe?.generation === generation) return guarded_create_probe.result;
    const probe = {generation, available:false, maxMembers: expected_group_maximum(version)};
    noteGroupCapability('guarded','pending');
    probe.result = op_queue_push(0x29, () => {}, b => {
        if (b.remaining() !== 16 || b.readUint32() !== 0x41475850 || b.readUint8() !== 1 ||
            b.readUint8() !== probe.maxMembers || b.readUint16() !== 572) throw new Error('Invalid guarded-create capability.');
        return read_revision(b);
    }, {max_bytes:16, optional_probe:true}).then(reply => {
        if (transport_generation !== generation) throw new Error('Bluetooth session changed');
        if (reply.status === 255) {noteGroupCapability('guarded','unavailable','device-unsupported');return false;}
        checked_response(reply);
        probe.available = true;
        return probe_window_create(version, probe).then(() => {
            noteGroupCapability('guarded','available',null,probe.maxMembers,groupCapabilityObservations.guarded.window);return true;
        });
    }).catch(error => {
        if(generation===transport_generation)noteGroupCapability('guarded','failed','probe-failed');
        if (guarded_create_probe === probe) guarded_create_probe = null;
        throw error;
    });
    guarded_create_probe = probe;
    return probe.result;
}

export function vfs_group_create(parent, entries, revision) {
    return send_group_create(parent, entries, revision, false);
}
export function vfs_guarded_create(parent, entries, revision) {
    return send_group_create(parent, entries, revision, true);
}
async function send_group_create(parent, entries, revision, guarded) {
    const generation = transport_generation;
    const capability = guarded ? guarded_create_probe : group_create_probe;
    if (capability?.generation !== generation || !capability.available) throw new Error('Group create unavailable.');
    const count = entries.length, id = small_create_tx = (small_create_tx + 1) >>> 0 || 1;
    const limit = Math.min(transport_capabilities.maxRequestPayload, transport_capabilities.gattValueCapacity - DF_HEADER_SIZE, DF_MAX_DATA_SIZE);
    const windowProbe = guarded ? window_create_probe : stage_window_create_probe;
    const window = windowProbe?.generation === generation && windowProbe.available ? windowProbe.value : null;
    const frameLimit = window ? Math.min(limit, window.maxDataBytes + 7) : limit;
    const frames = await groupCreateFrames(parent,entries,revision,id,frameLimit,guarded,capability.maxMembers);
    if (window && new DataView(frames[0].buffer).getUint16(13,true) > window.maxBody) throw new Error('Windowed group exceeds advertised capacity.');
    if (transport_generation !== generation) throw new Error('Bluetooth session changed');
    // The queue owns the group until both the final write and its application receipt
    // finish. PXBW DATA uses explicit credits; the other paths use ATT responses.
    const observed = {one:0,two:0};
    const payloadBytes = entries.reduce((sum,entry)=>sum+entry.bytes.length,0);
    const reply = await op_queue_push(window ? (guarded ? 0x2c : 0x2e) : guarded ? 0x2a : 0x28, () => {}, b => {
        if (b.remaining() !== 14) throw new Error('Invalid grouped create receipt length.');
        const kind = b.readUint8(), applied = b.readUint8(), receiptId = b.readUint32();
        if (guarded && kind === 2 && applied === 0 && receiptId === id && read_revision(b) === revision) return null;
        if (kind !== 1 || applied !== count || receiptId !== id)
            throw new Error('Unrelated grouped create receipt.');
        const next = read_revision(b);
        if (next.slice(0,8) !== revision.slice(0,8) || parseInt(next.slice(8),16) !== parseInt(revision.slice(8),16) + 1)
            throw new Error('Unexpected grouped create revision.');
        return next;
    }, {max_bytes:14, [groupFramesOption]:frames, [groupWindowOption]:window, [groupObservationOption]:observed});
    if (transport_generation !== generation) throw new Error('Bluetooth session changed');
    const result = checked_response(reply);
    if (guarded) {
        if (result === null) ++guarded_receipts.deferred;
        else { ++guarded_receipts.groups; guarded_receipts.files += count; }
    }
    if (result === null) ++groupObservations.deferred;
    else {
        const mode = window ? "windowed" : guarded ? "guarded" : "staged";
        ++groupObservations[mode+"Groups"];
        groupObservations[mode+"Files"] += count;
        groupObservations.payloadBytes += payloadBytes;
        ++groupObservations.bySize[count-1];
        groupObservations.oneFrameWindows += observed.one;
        groupObservations.twoFrameWindows += observed.two;
    }
    return result;
}

export function vfs_small_read_capable() {
    return small_create_generation === transport_generation && small_read_supported;
}

export function vfs_probe_small_read(firmwareVersion) {
    if (small_create_generation === transport_generation) return Promise.resolve(vfs_small_read_capable());
    if (!small_read_probe || small_read_probe.generation !== transport_generation || small_read_probe.version !== firmwareVersion) {
        const generation = transport_generation;
        const promise = vfs_small_create_revision(firmwareVersion).then(() => {
            if (transport_generation !== generation) throw new Error('Bluetooth session changed');
            return vfs_small_read_capable();
        });
        small_read_probe = {generation, version:firmwareVersion, promise};
        promise.catch(() => {
            if (small_read_probe?.promise === promise) small_read_probe = null;
        });
    }
    return small_read_probe.promise;
}

// App670 and later known LCD builds advertise the bounded READ/DIGEST contract separately. Keep PXSC
// unchanged so older file managers retain their strict existing parser.
export function vfs_probe_small_batch(firmwareVersion) {
    if (requiresBoundStorageIdentity(firmwareVersion) && !privateIdentityReady(firmwareVersion))
        return trusted_storage_session(firmwareVersion).then(ok => ok && privateIdentityReady(firmwareVersion) ? vfs_probe_small_batch(firmwareVersion) : null);
    if (!(LCD_Z21_COUNTERS[firmwareVersion] >= 670)) return Promise.resolve(null);
    if (small_batch_capability?.generation === transport_generation && small_batch_capability.version === firmwareVersion)
        return Promise.resolve(small_batch_capability.value);
    if (small_batch_probe?.generation === transport_generation && small_batch_probe.version === firmwareVersion)
        return small_batch_probe.promise;
    const generation = transport_generation;
    const promise = op_queue_push(0x25, () => {}, b => {
        if (b.remaining() !== 16 || b.readUint32() !== 0x52425850 || b.readUint8() !== 1 ||
            b.readUint8() !== 4 || b.readUint16() !== 572) throw new Error('Invalid small-file batch capability.');
        // This revision describes the probe only. Every actual batch receives
        // the backup's freshly observed revision, never this cached value.
        return Object.freeze({maxCount:4, maxFileBytes:572, maxRequestBytes:243, observedRevision:read_revision(b)});
    }, {max_bytes:16}).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        const value = response.status === 255 ? null : checked_response(response);
        small_batch_capability = {generation, version:firmwareVersion, value};
        return value;
    });
    small_batch_probe = {generation, version:firmwareVersion, promise};
    promise.then(() => {
        if (small_batch_probe?.promise === promise) small_batch_probe = null;
    }, () => {
        if (small_batch_probe?.promise === promise) small_batch_probe = null;
    });
    return promise;
}

function checked_small_batch(files, revision) {
    if (!Array.isArray(files) || files.length < 1 || files.length > 4 ||
        typeof revision !== 'string' || !/^[0-9a-f]{16}$/u.test(revision) || /^0{16}$/u.test(revision))
        throw new Error('Invalid small-file batch request.');
    let requestBytes = 10;
    const seen = new Set();
    const owned = files.map(file => {
        const path = file?.path, size = file?.size;
        path_validation(path);
        if (!path.startsWith('E:/') || path.length <= 3 || !Number.isInteger(size) || size < 0 || size > 572 ||
            seen.has(path) || new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(new TextEncoder().encode(path)) !== path)
            throw new Error('Invalid small-file batch entry.');
        seen.add(path);
        requestBytes += 4 + get_utf8_byte_size(path);
        return Object.freeze({path, size});
    });
    if (requestBytes > 243) throw new Error('Small-file batch request is too large.');
    return Object.freeze(owned);
}

function small_batch_fits(files) {
    const maximum = Math.min(243, transport_capabilities?.maxRequestPayload ?? DF_MAX_DATA_SIZE);
    return 10 + files.reduce((sum, file) => sum + 4 + get_utf8_byte_size(file.path), 0) <= maximum;
}

function queue_small_batch(files, revision, firmwareVersion, mode) {
    let owned;
    try { owned = checked_small_batch(files, revision); }
    catch (error) { return Promise.reject(error); }
    if (!small_batch_fits(owned)) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
        file_write_queue.push({type:'batch', files:owned, revision, firmwareVersion, mode,
            success_cb:resolve, error_cb:reject});
        vfs_process_file_write_queue();
    });
}

export function vfs_read_small_batch(files, revision, firmwareVersion) {
    return queue_small_batch(files, revision, firmwareVersion, 0);
}
export function vfs_digest_small_batch(files, revision, firmwareVersion) {
    return queue_small_batch(files, revision, firmwareVersion, 1);
}

function vfs_process_small_batch(entry) {
    const generation = file_write_generation;
    const current = () => {
        if (entry.finished || generation !== file_write_generation) throw new Error('File transfer cancelled');
    };
    return vfs_probe_small_batch(entry.firmwareVersion).then(capability => {
        current();
        if (!capability || !small_batch_fits(entry.files)) return null;
        const maximum = entry.mode === 1 ? entry.files.length * 32 : entry.files.reduce((sum, file) => sum + file.size, 0);
        return op_queue_push(0x26, b => {
            current();
            b.writeUint8(entry.mode); b.writeUint8(entry.files.length);
            b.writeUint32(parseInt(entry.revision.slice(8), 16)); b.writeUint32(parseInt(entry.revision.slice(0, 8), 16));
            for (const file of entry.files) { write_string(b, file.path); b.writeUint16(file.size); }
        }, b => {
            if (b.remaining() !== maximum) throw new Error('Invalid small-file batch response length.');
            // No element escapes until the final status and total size passed.
            // The firmware prepares every member before sending the first byte.
            return entry.files.map(file => {
                const bytes = new Uint8Array(b.readBytes(entry.mode === 1 ? 32 : file.size).toArrayBuffer());
                return entry.mode === 1 ? {path:file.path, size:file.size,
                    sha256:Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')}
                    : {path:file.path, size:file.size, bytes};
            });
        }, {max_bytes:maximum}).then(response => { current(); return checked_response(response); });
    }).then(value => { current(); return value; }).then(value => entry.finish(null, value), error => entry.finish(error));
}

// Each fragment waits for the application acknowledgement, including when a
// single GATT frame uses Write Without Response. Only the final reply proves
// that the new, exclusively created file was hashed again from storage.
export function vfs_small_create(path, bytes, sha256, revision) {
    path_validation(path);
    const parts = path.split('/');
    if (small_create_generation !== transport_generation ||
        parts[0] !== 'E:' || !parts.slice(1,-1).some(part => /^~u[a-f0-9]{8,12}$/u.test(part)) ||
        parts.slice(1).some(part => !part || part === '.' || part === '..') ||
        !(bytes instanceof Uint8Array) || bytes.length > 572 || !/^[a-f0-9]{64}$/u.test(sha256) ||
        !/^[a-f0-9]{16}$/u.test(revision) || revision === '0000000000000000') {
        throw new Error('Invalid small-file create request.');
    }
    const generation = transport_generation;
    const check = () => { if (generation !== transport_generation) throw new Error('Bluetooth session changed'); };
    const tx = small_create_tx = (small_create_tx + 1) >>> 0 || 1;
    const pathBytes = new TextEncoder().encode(path);
    const limit = transport_capabilities?.maxRequestPayload ?? DF_MAX_DATA_SIZE;
    const firstSpace = limit - 49 - pathBytes.length;
    if (firstSpace < 0) throw new Error('Small-file header exceeds the connection limit.');
    async function transmit() {
        let start = true, offset = 0;
        do {
            check();
            const end = Math.min(bytes.length, offset + (start ? firstSpace : limit - 7));
            const response = await op_queue_push(0x23, b => {
                b.writeUint8(start ? 0 : 1); b.writeUint32(tx);
                if (start) {
                    b.writeUint32(parseInt(revision.slice(8), 16)); b.writeUint32(parseInt(revision.slice(0, 8), 16));
                    b.writeUint16(bytes.length);
                    for (const pair of sha256.match(/../g)) b.writeUint8(parseInt(pair,16));
                    b.writeUint16(pathBytes.length); write_bytes(b,pathBytes);
                } else b.writeUint16(offset);
                write_bytes(b,bytes.subarray(offset,end));
            }, b => {
                const done = end === bytes.length;
                if (b.remaining() !== (done ? 43 : 3) || b.readUint8() !== (done ? 1 : 0) ||
                    b.readUint16() !== end) throw new Error('Invalid small-file acknowledgement.');
                if (!done) return null;
                const next = read_revision(b);
                const hash = read_bytes_array(b,32).map(n => n.toString(16).padStart(2,'0')).join('');
                if (hash !== sha256 || next === revision) throw new Error('Invalid stored-file receipt.');
                return next;
            }, {max_bytes:43});
            check();
            const next = checked_response(response);
            if (next !== null) return next;
            start = false; offset = end;
        } while (offset < bytes.length);
        throw new Error('Missing stored-file receipt.');
    }
    return transmit().catch(async error => {
        if (generation === transport_generation) {
            try {
                checked_response(await op_queue_push(0x23, b => { b.writeUint8(2); b.writeUint32(tx); },
                    () => null, {max_bytes:0}));
            } catch { /* The failed transfer remains unconfirmed. */ }
        }
        throw error;
    });
}

export function vfs_publish_staged_folder(stage, target, revision) {
    path_validation(stage); path_validation(target);
    const pos = stage.lastIndexOf('/'), to = target.lastIndexOf('/');
    if (small_create_generation !== transport_generation || !stage.startsWith('E:/') ||
        stage.slice(0,pos) !== target.slice(0,to) || !/^~u[a-f0-9]{8,12}$/u.test(stage.slice(pos+1)) ||
        !target.slice(to+1) || /^~u[a-f0-9]{8,12}$/u.test(target.slice(to+1)) || !/^[a-f0-9]{16}$/u.test(revision) ||
        revision === '0000000000000000') throw new Error('Invalid guarded folder publication.');
    const generation = transport_generation;
    return op_queue_push(0x23, b => {
        b.writeUint8(3); b.writeUint32(parseInt(revision.slice(8),16)); b.writeUint32(parseInt(revision.slice(0,8),16));
        write_string(b,stage); write_string(b,target);
    }, b => {
        if (b.remaining() !== 9 || b.readUint8() !== 3) throw new Error('Invalid guarded publication receipt.');
        const next = read_revision(b);
        if (next === revision) throw new Error('Unchanged publication revision.');
        return next;
    }, {max_bytes:9, [uploadOperationKindOption]:'directory-publish'}).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        return checked_response(response);
    });
}

export function vfs_read_raw_meta(path) {
    path_validation(path);
    if (path.length <= 3) return Promise.reject(new Error('Root metadata is unsupported.'));
    return op_queue_push(0x1d, b => write_string(b,path), b => {
        if (b.remaining() !== 128) throw new Error('Invalid raw metadata length.');
        return new Uint8Array(b.readBytes(128).toArrayBuffer());
    });
}
export function vfs_write_raw_meta(path, value) {
    path_validation(path);
    const bytes = value instanceof Uint8Array ? new Uint8Array(value) : value instanceof ArrayBuffer ? new Uint8Array(value.slice(0)) : null;
    if (path.length <= 3 || !bytes || bytes.length !== 128) return Promise.reject(new Error('Exactly 128 metadata bytes and a non-root path are required.'));
    return op_queue_push(0x1e, b => { write_string(b,path); for (const byte of bytes) b.writeUint8(byte); }, b => {
        if (b.remaining() !== 0) throw new Error('Unexpected raw metadata acknowledgement.');
    });
}

export function vfs_read_folder(dir) {
    return op_queue_push(0x16,
        b => { write_string(b, dir); },
        bb => {
            var files = [];
            while (bb.remaining() > 0) {
                var file = {};
                file.name = read_string(bb);
                file.size = bb.readUint32();
                file.type = bb.readUint8();
                file.meta = read_meta(bb);
                files.push(file);
            }
            return files;
        });

}

export function vfs_create_folder(dir) {
    console.log("vfs_create_folder", dir);

    return op_queue_push(0x17,
        b => {
            path_validation(dir);
            write_string(b, dir);
        },
        b => { });
}


export function vfs_remove(path) {
    console.log("vfs_remove", path);

    return op_queue_push(0x18,
        b => { write_string(b, path); },
        b => { });
}

export function vfs_open_file(path, mode, rawMeta128) {
    const raw = rawMeta128 instanceof Uint8Array ? rawMeta128.slice() : rawMeta128 instanceof ArrayBuffer ? new Uint8Array(rawMeta128.slice(0)) : null;
    const storage = storage_info_cache.get('E');
    if (rawMeta128 !== undefined && (mode !== 'w' || typeof path !== 'string' || !path.startsWith('E:/') ||
        raw?.length !== 128 || storage?.backend !== 3 || !storage.mounted || !(storage.flags & 8))) {
        return Promise.reject(new Error('Atomic raw metadata writes are not supported by this connection.'));
    }
    return op_queue_push(0x12,
        b => {
            if (raw) {
                const current=storage_info_cache.get('E');
                if (current?.backend!==3 || !current.mounted || !(current.flags&8)) throw new Error('Atomic metadata capability changed.');
            }
            path_validation(path);
            write_string(b, path);
            if (mode == 'r') {
                b.writeUint8(0x8); //readonly
            } else if (mode == 'w') {
                b.writeUint8(0x16); //truc, create, write
            } else if (mode === 'create-preserving') {
                b.writeUint8(0x14); // create + write, preserve existing bytes and metadata
            }
            if (raw) for (const value of raw) b.writeUint8(value);

        },
        b => {
            return {
                file_id: b.readUint8()
            }
        });
}

export function vfs_close_file(file_id, options) {

    return op_queue_push(0x13,
        b => { b.writeUint8(file_id) },
        b => { }, options);
}

export function vfs_read_file(file_id, options) {
    return op_queue_push(0x14,
        b => { b.writeUint8(file_id) },
        b => { return b.readBytes(b.remaining()).toArrayBuffer() }, options);
}

export function vfs_read_small_file(path, size, options = {}) {
    if (!vfs_small_read_capable() || typeof path !== 'string' || !path.startsWith('E:/') ||
        !Number.isInteger(size) || size < 0 || size > 572 ||
        (options.max_bytes !== undefined && (!Number.isSafeInteger(options.max_bytes) || options.max_bytes < size || options.max_bytes > MAX_RESPONSE_BYTES)))
        return Promise.reject(new Error('Small-file reading is unavailable.'));
    const generation = transport_generation;
    return op_queue_push(0x24, b => {
        path_validation(path);
        write_string(b, path);
        b.writeUint16(size);
    }, b => {
        if (b.remaining() !== size) throw new Error('File size changed.');
        return b.readBytes(size).toArrayBuffer();
    }, { ...options, max_bytes: size }).then(response => {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        return checked_response(response);
    });
}

export function vfs_write_file(file_id, data) {
    return op_queue_push(0x15,
        b => {
            b.writeUint8(file_id);
            write_bytes(b, data);
        },
        b => { });
}


export function vfs_update_meta(path, meta) {
    console.log("vfs_update_meta", path, meta);
    return op_queue_push(0x1a,
        b => {
            write_string(b, path);
            write_meta(b, meta);
        },
        b => { });
}

export function vfs_rename(old_path, new_path) {
    console.log("vfs_rename", old_path, new_path);
    return op_queue_push(0x19,
        b => {
            path_validation(old_path);
            path_validation(new_path);
            write_string(b, old_path);
            write_string(b, new_path);
        },
        b => { });
}

export function get_utf8_byte_size(str) {
    return encode_utf8(str).length;
}

function checked_response(response) {
    if (response.status !== 0) {
        const error = new Error('Device error: command 0x' + response.cmd.toString(16) + ', status ' + response.status);
        error.cmd = response.cmd;
        error.status = response.status;
        throw error;
    }
    return response.data;
}

export function vfs_helper_read_file(path, success_cb, error_cb, done_cb, options = {}) {
    return new Promise(resolve => {
        file_write_queue.push({type: 'read', path, success_cb, error_cb, done_cb, options, completion: resolve});
        vfs_process_file_write_queue();
    });
}

function vfs_process_file_read(entry) {
    const generation = file_write_generation;
    const options = entry.options;
    // Reject a bad caller limit before OPEN acquires the device's single handle.
    if (!options || typeof options !== 'object' ||
        (options.max_bytes !== undefined && (!Number.isSafeInteger(options.max_bytes) ||
            options.max_bytes < 0 || options.max_bytes > MAX_RESPONSE_BYTES)) ||
        (options.progress_cb !== undefined && typeof options.progress_cb !== 'function')) {
        entry.finish(new Error('Invalid download options'));
        return;
    }
    // Validate before inspecting the path or probing/opening a device handle.
    // Synchronous caller errors must still release the shared file queue.
    try { path_validation(entry.path); }
    catch (error) { entry.finish(error); return; }
    function checkCurrent() {
        if (entry.finished || generation !== file_write_generation) throw new Error('File transfer cancelled');
    }
    const readWithHandle = () => vfs_open_file(entry.path, "r").then(checked_response).then(opened => {
        checkCurrent();
        return vfs_read_file(opened.file_id, options).then(checked_response).then(data => {
            checkCurrent();
            return vfs_close_file(opened.file_id).then(checked_response).then(() => data);
        }, error => {
            if (generation !== file_write_generation) throw error;
            return vfs_close_file(opened.file_id).then(() => { throw error; }, () => { throw error; });
        });
    });
    const size = options.exact_size;
    const candidate = entry.path.startsWith('E:/') && Number.isInteger(size) && size >= 0 && size <= 572 &&
        (options.max_bytes === undefined || size <= options.max_bytes) && !!options.firmware_version;
    const transfer = candidate ? vfs_probe_small_read(options.firmware_version).then(capable => {
        checkCurrent();
        return capable ? vfs_read_small_file(entry.path, size, options) : readWithHandle();
    }) : readWithHandle();
    return transfer.then(data => { checkCurrent(); return data; }).then(data => entry.finish(null, data), error => entry.finish(error));
}

// The device has one global file handle. Queue entire read AND write
// transactions so a second OPEN cannot replace an in-progress transfer.
var file_write_queue = []
var file_write_ongoing = false
var file_write_generation = 0
var file_write_current = null

function file_callback(callback, ...args) {
    if (typeof callback !== 'function') return;
    try { callback(...args); }
    catch (error) {
        // A consumer's UI callback must not strand other files or their completion
        // promises, including when every queued entry is cancelled at disconnect.
        console.error?.('File-transfer callback failed', error);
    }
}

function complete_file_entry(entry, error, data) {
    if (error) file_callback(entry.error_cb, error, entry.file);
    else file_callback(entry.success_cb, entry.type === 'read' || entry.type === 'batch' ? data : entry.file);
    file_callback(entry.done_cb);
    if (entry.completion) entry.completion();
}

export function vfs_helper_write_file(path, file, progress_cb, success_cb, error_cb, options = {}) {
    let rawMeta128;
    if (!options || typeof options !== 'object') { file_callback(error_cb, new Error('Invalid upload options.'), file); return; }
    if (options.rawMeta128 !== undefined) {
        const value = options.rawMeta128;
        rawMeta128 = value instanceof Uint8Array ? value.slice() : value instanceof ArrayBuffer ? new Uint8Array(value.slice(0)) : null;
        if (rawMeta128?.length !== 128) { file_callback(error_cb, new Error('Exactly 128 raw metadata bytes are required.'), file); return; }
    }
    const beforeWrite = options.beforeWrite;
    if (beforeWrite !== undefined && (!rawMeta128 || typeof beforeWrite !== 'function')) {
        file_callback(error_cb, new Error('A write guard requires an atomic metadata upload.'), file); return;
    }
    file_write_queue.push({
        path: path,
        file: file,
        progress_cb: progress_cb,
        success_cb: success_cb,
        error_cb: error_cb,
        rawMeta128,
        beforeWrite
    });
    vfs_process_file_write_queue();
}

function vfs_process_file_write_queue() {
    if (!file_write_ongoing && file_write_queue.length > 0) {
        var e = file_write_queue.shift();
        file_write_ongoing = true;
        file_write_current = e;
        e.finished = false;
        e.finish = (error, data) => {
            if (e.finished) return;
            e.finished = true;
            e.cancelFileRead?.();
            file_write_current = null;
            file_write_ongoing = false;
            complete_file_entry(e, error, data);
            vfs_process_file_write_queue();
        };
        if (e.type === 'read') vfs_process_file_read(e);
        else if (e.type === 'batch') vfs_process_small_batch(e);
        else vfs_process_file_write(e);
    }
}

function vfs_process_file_write(entry) {
    const generation = file_write_generation;
    let file_id = null;
    function checkCurrent() {
        if (entry.finished || generation !== file_write_generation) throw new Error('File transfer cancelled');
    }
    read_file_as_bytebuffer(entry.file, checkCurrent, entry).then(buffer => {
        checkCurrent();
        return vfs_open_file(entry.path, "w", entry.rawMeta128).then(checked_response).then(opened => {
            checkCurrent();
            file_id = opened.file_id;
            let offset = 0;
            const size = buffer.remaining();
            function writeNext() {
                checkCurrent();
                if (offset === size) return;
                // One byte of each logical WRITE payload is the file handle.
                const length = Math.min((transport_capabilities?.maxRequestPayload ?? DF_MAX_DATA_SIZE) - 1, size - offset);
                return vfs_write_file(file_id, buffer.slice(offset, offset + length)).then(checked_response).then(() => {
                    checkCurrent();
                    offset += length;
                    file_callback(entry.progress_cb, { written_bytes: offset, total_bytes: size }, entry.file);
                    return writeNext();
                });
            }
            // PackedFS exposes the previous directory snapshot while the
            // atomic OPEN owns the writer lock. A rejected guard aborts the
            // link below, so even a zero-byte upload cannot commit on failure.
            return Promise.resolve().then(() => { checkCurrent(); return entry.beforeWrite?.(); }).then(writeNext).then(() => {
                checkCurrent();
                const closing = file_id;
                file_id = null;
                return vfs_close_file(closing, {[uploadOperationKindOption]:'file-close'}).then(checked_response);
            });
        });
    }).then(() => entry.finish(), error => {
        if (file_id !== null && generation === file_write_generation && !entry.finished) {
            // The atomic writer retains the old file until successful CLOSE.
            // A failed transfer must not turn cleanup into a partial commit.
            if (entry.rawMeta128) { abort_transport(error, 'ATOMIC_WRITE_FAILED'); entry.finish(error); return; }
            return vfs_close_file(file_id).then(() => entry.finish(error), () => entry.finish(error));
        }
        entry.finish(error);
    });
}


function path_validation(path) {
    if (typeof path !== 'string' || !/^[A-Z]:\//.test(path) || path.includes('\0')) {
        throw new Error('Invalid file path');
    }
    // Firmware strips the two-byte drive label before checking its 64-byte
    // NUL-terminated path buffer. The wire path may therefore contain 65 bytes.
    if (get_utf8_byte_size(path.substring(2)) > 63) {
        throw new Error(i18n.global.t('rename.nametoolong'));
    }
    if (path.length > 3) {
        var p = path.lastIndexOf('/');
        var file_name = path.substring(p + 1);
        if (get_utf8_byte_size(file_name) > 47) {
            throw new Error(i18n.global.t('rename.pathtoolong'));
        }
    }
}


function read_file_as_bytebuffer(file, checkCurrent, entry) {
    if (!ByteBuffer) return loadFileCodec().then(() => {
        checkCurrent();
        return read_file_as_bytebuffer(file, checkCurrent, entry);
    });
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        let finished = false;
        const cancelled = () => Object.assign(new Error('Local file read cancelled'), {name: 'AbortError'});
        const finish = (error, value) => {
            if (finished) return;
            finished = true;
            if (entry.cancelFileRead === cancel) entry.cancelFileRead = null;
            reader.onload = reader.onerror = reader.onabort = null;
            if (error) reject(error); else resolve(value);
        };
        const cancel = entry.cancelFileRead = () => {
            finish(cancelled());
            // Logical BLE cancellation must also release a pending local file
            // read; its late completion cannot allocate or enter the new link.
            try { reader.abort(); } catch (_) { /* Already stopped/unavailable. */ }
        };
        reader.onload = function () {
            if (finished) return;
            try { checkCurrent(); finish(null, ByteBuffer.wrap(reader.result)); }
            catch (error) { finish(error); }
        }
        reader.onerror = function () {
            finish(reader.error || new Error('Local file read failed'));
        }
        reader.onabort = () => finish(cancelled());
        try { checkCurrent(); reader.readAsArrayBuffer(file); }
        catch (error) { finish(error); }
    });
}

function read_header(bb) {
    return {
        cmd: bb.readUint8(),
        status: bb.readUint8(),
        chunk: bb.readUint16()
    }
}

function read_meta(bb) {
    var size = bb.readUint8();
    var meta = {
        valid: true,
        notes: "",
        flags: {
            raw: 0,
            hide: false,
            readonly: false
        },
        amiibo: {
            head: 0,
            tail: 0
        }
    }
    if (size == 0 || size == 0xff) {
        return meta;
    }
    // Consume exactly the outer record first. Invalid nested fields must not
    // consume a following file or prevent healthy files from being listed.
    var mb = ByteBuffer.wrap(read_bytes_array(bb, size));
    try {
        while (mb.remaining() > 0) {
            var type = mb.readUint8();
            if (type == 1) {
                var type_size = mb.readUint8();
                var bytes = read_bytes_array(mb, type_size);
                meta.notes = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(new Uint8Array(bytes));
            } else if (type == 2) {
                var flags = mb.readUint8();
                // Retain SYSTEM and future bits when editing the visible flags.
                meta.flags = { raw: flags, hide: !!(flags & 1), readonly: !!(flags & 4) };
            } else if (type == 3) {
                meta.amiibo.head = mb.readUint32();
                meta.amiibo.tail = mb.readUint32();
            } else {
                // Unknown fields have no length prefix and cannot be skipped.
                throw new Error('Unknown metadata field');
            }
        }
    } catch (_) {
        // Explicitly read-only in the UI; never silently rewrite partial data.
        return { valid: false, notes: '', flags: { raw: 0, hide: false, readonly: false }, amiibo: { head: 0, tail: 0 } };
    }

    return meta;
}

function write_meta(bb, meta) {
    if (meta.valid === false) throw new Error(i18n.global.t('properties.invalidmeta'));
    var notes = meta.notes;
    const note = metadataNoteInfo(notes);
    if (note.reason === 'invalid') throw new Error(i18n.global.t('properties.noteinvalid'));
    if (note.reason === 'length') throw new Error(i18n.global.t('properties.notelimit', { max: note.maxBytes, actual: note.bytes }));
    var bytes = encode_utf8(notes);

    var tb = new ByteBuffer();
    //notes
    if (notes.length > 0) {
        tb.writeUint8(1);//amiibo notes
        tb.writeUint8(bytes.length);
        for (var i = 0; i < bytes.length; i++) {
            tb.writeUint8(bytes[i]);
        }
    }

    //flags
    tb.writeUint8(2);
    var flags = Number.isInteger(meta.flags.raw) ? (meta.flags.raw & 0xff) : 0;
    flags &= ~(1 | 4);
    if (meta.flags.hide) {
        flags |= 1;
    }
    if (meta.flags.readonly) {
        flags |= 4;
    }
    tb.writeUint8(flags);

    if (meta.amiibo.head > 0 || meta.amiibo.tail > 0) {
        tb.writeUint8(3);
        tb.writeUint32(meta.amiibo.head);
        tb.writeUint32(meta.amiibo.tail);
    }
    tb.flip();

    bb.writeUint8(tb.remaining());
    write_bytes(bb, tb);
}


function decode_utf8(bytes) {
    // These strings include file identities, not just display labels. Replacing
    // invalid bytes or removing a leading BOM could address a different file
    // when a selected row is encoded again for download, rename or removal.
    try {
        return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(new Uint8Array(bytes));
    } catch (_) {
        throw new Error('Invalid UTF-8 in device response; file names cannot be used safely');
    }
}

function encode_utf8(text) {
    //return Array.from(new Uint8Array(ByteBuffer.wrap(text, 'utf8').toArrayBuffer()));
    return Array.from(new TextEncoder().encode(text));
}

function read_string(bb) {
    var size = bb.readUint16();
    var bytes = []
    for (var i = 0; i < size; i++) {
        bytes.push(bb.readUint8());
    }
    return decode_utf8(bytes);
}

function write_string(bb, str) {
    var bytes = encode_utf8(str);
    bb.writeUint16(bytes.length);
    for (var i = 0; i < bytes.length; i++) {
        bb.writeUint8(bytes[i]);
    }
}

function write_bytes(bb, buffer) {
    // append copies the bounded remaining range and advances both offsets.
    // Avoid per-byte accessor/resize checks for every received notification.
    bb.append(buffer);
}

function read_bytes_array(bb, size) {
    var bytes = []
    for (var i = 0; i < size; i++) {
        bytes.push(bb.readUint8());
    }
    return bytes;
}

// These application queries send their result in a separate protocol reply.
// Keep commands with modifying subcommands (notably the MTU test) out of this set.
const readQueriesWithReply = new Set([
    0x01, 0x04, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, // version, diagnostics and display
    0x10, 0x14, 0x16, 0x1c, 0x1d, 0x1f, 0x21,              // drives, files, directories, metadata and digests
]);

async function tx_data_frame(cmd, status, chunk, data, creditControlled = false) {
    const generation = transport_generation;
    if (data) data.flip();
    const payload = data ? new Uint8Array(data.toArrayBuffer()) : new Uint8Array(0);
    const profile = transport_capabilities;
    const chunked = profile?.chunkedRequests === true;
    const maximum = profile?.maxRequestPayload ?? DF_MAX_DATA_SIZE;
    if (payload.length > maximum) throw new Error('File-transfer request is too large');
    const capacity = chunked ? profile.gattValueCapacity - DF_HEADER_SIZE : DF_MAX_DATA_SIZE;
    // Only a complete single-frame request can rely on its application receipt.
    // The queue still waits for both the browser write and the firmware reply.
    const creditProbe = cmd === 0x2c ? window_create_probe : cmd === 0x2e ? stage_window_create_probe : null;
    if (creditControlled && (payload[0] !== 1 || !active_op?.group_window || active_op.cmd !== cmd ||
        active_op.window_phase !== 'progress' || creditProbe?.generation !== generation || !creditProbe.available || active_op.group_window !== creditProbe.value))
        throw new Error('Ungrantable Bluetooth credit write');
    const useProtocolReply = chunked && payload.length <= capacity && (
        creditControlled ||
        readQueriesWithReply.has(cmd) || (cmd === 0x05 && payload.length <= 1) ||
        // COMMIT carries only the transaction ID and has a correlated durable receipt.
        (payload.length === 5 && payload[0] === 2 && (
            cmd === 0x28 && group_create_probe?.generation === generation && group_create_probe.available ||
            cmd === 0x2a && guarded_create_probe?.generation === generation && guarded_create_probe.available)) ||
        ((cmd === 0x22 || cmd === 0x25) && payload.length === 0) ||
        cmd === 0x15 || (cmd === 0x23 && payload[0] <= 1) ||
        (cmd === 0x24 && vfs_small_read_capable()) ||
        (cmd === 0x26 && small_batch_capability?.generation === generation && !!small_batch_capability.value)
    );
    let offset = 0, sequence = 0;
    do {
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        const length = Math.min(capacity, payload.length - offset);
        const more = offset + length < payload.length;
        const frame = new ByteBuffer();
        frame.writeUint8(cmd); frame.writeUint8(status);
        frame.writeUint16(chunked ? sequence | (more ? 0x8000 : 0) : chunk);
        for (let index = 0; index < length; index++) frame.writeUint8(payload[offset + index]);
        frame.flip();
        // Await every GATT write; no concurrent writes and no fragments from
        // an earlier connection can leak into a replacement session.
        const wire = frame.toArrayBuffer();
        if (active_op?.commandTiming && active_op.cmd===cmd) {
            const timing=active_op.commandTiming;
            if(timing.writes++===0)timing.firstWrite=commandClock();
            if(timing.writes>1||payload.length>capacity)timing.multiStep=true;
            // This records the actual transport selector, not a claim that the
            // browser/peripheral negotiated a particular ATT write procedure.
            if(useProtocolReply)timing.protocolReply=true;
        }
        const observedOp = active_op?.cmd === cmd ? active_op : null;
        let observedWrite = null;
        const noteWriteRequested = observedOp?.uploadPhaseOperation ? () => {
            observedWrite = uploadOperationCall(observedOp, 'writeRequested');
        } : undefined;
        try { await pixl.tx_data(wire, useProtocolReply, noteWriteRequested); }
        catch (error) {
            if (observedWrite) uploadPhaseCall(observedOp.uploadPhaseOperation.binding, 'writeSettled', observedWrite, 'rejected');
            throw error;
        }
        if (observedWrite) uploadPhaseCall(observedOp.uploadPhaseOperation.binding, 'writeSettled', observedWrite, 'fulfilled');
        offset += length; ++sequence;
        if (generation !== transport_generation) throw new Error('Bluetooth session changed');
        ++transport_stats.txFrames;
        transport_stats.txBytes += wire.byteLength;
        if (active_op) {
            if (offset < payload.length && active_op.rx_done) {
                throw new Error('Bluetooth response arrived before the complete request');
            }
            arm_response_timeout(active_op);
        }
    } while (offset < payload.length);
}



var rx_bytebuffer = null;
var rx_next_chunk = 0;

function reset_rx() {
    rx_bytebuffer = ByteBuffer ? new ByteBuffer() : null;
    rx_next_chunk = 0;
}


function on_rx_data(data) {
    const receivedAt=commandClock();
    ++transport_stats.rxFrames;
    // Diagnostics must not throw ahead of the existing malformed-frame guard.
    transport_stats.rxBytes += Number.isSafeInteger(data?.byteLength) ? data.byteLength : 0;
    const op = active_op;
    if (!op) return; // Ignore unsolicited/stale notifications outside an exchange.
    if (op.rx_done) {
        abort_transport(new Error('Unexpected extra Bluetooth response'), 'RX_INVALID');
        return;
    }
    var h;
    try {
        const buff = ByteBuffer.wrap(data);
        if (buff.remaining() < DF_HEADER_SIZE) throw new Error('Truncated Bluetooth frame');
        h = read_header(buff);
        if (h.cmd !== op.cmd || (h.chunk & 0x7fff) !== rx_next_chunk) {
            throw new Error('Unexpected Bluetooth response command or chunk');
        }
        const more = !!(h.chunk & 0x8000);
        if(more && op.commandTiming)op.commandTiming.multiStep=true;
        if ((h.status !== 0 && more) || (more && rx_next_chunk === 0x7fff)) {
            throw new Error('Invalid Bluetooth response continuation');
        }
        if (h.status === 0) {
            if (rx_bytebuffer.offset + buff.remaining() > op.max_response_bytes) {
                throw new Error('Bluetooth response exceeds the byte limit');
            }
            write_bytes(rx_bytebuffer, buff);
            file_callback(op.progress_cb, { received_bytes: rx_bytebuffer.offset });
            if (active_op !== op) return;
        }
        ++rx_next_chunk;
        arm_response_timeout(op);
        if (more) return;
    } catch (error) {
        abort_transport(error, 'RX_INVALID');
        return;
    }
    let finalApplicationReply = false;
    try {
        if (op.group_window && op.window_phase === 'progress') {
            if (h.status !== 0) {
                op.window_waiter?.resolve(null); op.window_waiter = null;
            } else {
                rx_bytebuffer.flip();
                const bytes = new Uint8Array(rx_bytebuffer.toArrayBuffer());
                accept_window_progress(op, bytes);
                reset_rx();
                return;
            }
        }
        // Preserve the FINAL device status. Partial data from preceding frames
        // must never turn a failed transfer into a successful short download.
        finalApplicationReply = true;
        if(op.commandTiming)op.commandTiming.reply=receivedAt;
        if (h.status === 0) {
            rx_bytebuffer.flip();
            h.data = op.rx_data_cb(ByteBuffer.wrap(rx_bytebuffer.toArrayBuffer()));
        }
        op.response = h;
        // This is the validated final application reply, after its parser. It
        // is not a raw notification timestamp, a flash event or a file readback.
        // Progress/credit replies above deliberately never enter this mark.
        const deferred = op.group_frames && (op.cmd === 0x2a || op.cmd === 0x2c) && h.status === 0 && h.data === null;
        uploadOperationCall(op, 'operationReply', h.status !== 0 ? 'device-status' : deferred ? 'deferred' : 'accepted');
        // Unsupported optional diagnostics are capabilities, not device faults.
        const unsupportedProbe = (h.cmd===0x1c || h.cmd===0x09 || h.cmd===0x04 || h.cmd===0x05 || h.cmd===0x0a || h.cmd===0x0b || h.cmd===0x0c) && op.optional_probe && (h.status===1 || h.status===255);
        if (h.status !== 0 && !unsupportedProbe && !((h.cmd === 0x03 || h.cmd === 0x04 || h.cmd === 0x05 || h.cmd === 0x06 || h.cmd === 0x07 || h.cmd === 0x08 || h.cmd === 0x09 || h.cmd === 0x0a || h.cmd === 0x1c || h.cmd === 0x1f || h.cmd === 0x21 || h.cmd === 0x22 || h.cmd === 0x25 || h.cmd === 0x27) && h.status === 255)) transport_last_error = 'DEVICE_STATUS';
    } catch (error) {
        if (finalApplicationReply) uploadOperationCall(op, 'operationReply', 'invalid');
        if (op.group_window) { abort_transport(error, 'RX_INVALID'); return; }
        transport_last_error = 'RESPONSE_INVALID';
        op.rx_error = error;
    }
    op.rx_done = true;
    finish_when_ready(op);
}


function on_ble_disconnected(reason) {
    reset_transport_stats();
    if (!transport_last_error) transport_last_error = 'DISCONNECTED';
    ++transport_generation;
    privateIdentityProbe = null;
    guarded_create_probe = null;
    group_create_probe = null;
    window_create_probe = null;
    stage_window_create_probe = null;
    transport_capabilities = null;
    file_digest_unsupported = false;
    small_batch_capability = null;
    small_batch_probe = null;
    transport_probe = null;
    storage_info_cache.clear();
    storage_info_queries.clear();
    recovery_session={supported:false,state:'unsupported',data:null,latched:false};
    recovery_query=null;
    const error = reason instanceof Error ? reason : new Error('Bluetooth disconnected');
    clearTimeout(response_timer);
    response_timer = null;
    reset_rx();
    const pending = op_queue;
    op_queue = [];
    if (active_op) pending.unshift(active_op);
    active_op = null;
    op_ongoing = false;
    pending.forEach(op => {
        finish_command_observation(op,error);
        finish_upload_operation(op,error,undefined,true);
        if (op.window_waiter) { op.window_waiter.resolve({error}); op.window_waiter = null; }
        op.p_reject(error);
    });
    if (uploadPhaseObservation) {
        const previous = uploadPhaseObservation;
        uploadPhaseCall(previous, 'disconnect');
        previous.active = false;
        if (uploadPhaseObservation === previous) uploadPhaseObservation = null;
    }
    commandObservations.state='closed';
    ++file_write_generation;
    const waiting = file_write_queue;
    file_write_queue = [];
    if (file_write_current) file_write_current.finish(error);
    waiting.forEach(entry => complete_file_entry(entry, error));
}






