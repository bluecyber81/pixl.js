import {createUploadPhaseTotals, normalizeUploadPhaseTotals} from './upload-phase-totals.js';
import {normalizeStagedGroupDelta} from './staged-group-totals.js';

// Passive, bounded observations from one browser upload attempt. This module
// never performs I/O, schedules work, changes a transfer or stores user paths.
export const UPLOAD_PHASES = Object.freeze([
  'local-prepare', 'capability-check', 'preflight', 'staging', 'target-write',
  'pre-publish-verify', 'directory-publish', 'post-publish-verify',
  'target-confirmation', 'ui-update', 'final-validation', 'post-upload-verify', 'outcome-persistence'
]);
export const UPLOAD_OPERATION_KINDS = Object.freeze([
  'command', 'staged-group', 'guarded-group', 'small-create', 'file-open',
  'file-write', 'file-close', 'directory-publish', 'directory-rename',
  'verification', 'capability', 'revision', 'directory-list'
]);
export const UPLOAD_CHECKPOINTS = Object.freeze([
  'staged-receipt', 'target-receipt', 'target-reconciled',
  'ui-assigned', 'preexisting-match'
]);
const PHASE_OUTCOMES = ['complete', 'failed', 'cancelled'];
const ATTEMPT_OUTCOMES = [...PHASE_OUTCOMES, 'disconnected', 'reset', 'generation-changed'];
const OPERATION_OUTCOMES = ['success', 'device-status', 'deferred', 'failed', 'cancelled', 'disconnected'];
const RECEIPTS = ['accepted', 'deferred', 'device-status', 'invalid'];
const UINT_MAX = 0xffffffff;
const MAX_INTERVAL_MS = 86400000;
const uint = (value, max = UINT_MAX) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const unavailable = reason => ({ state: 'unavailable', milliseconds: null, reason });
const available = value => ({ state: 'available', milliseconds: Math.round(value * 1000) / 1000, reason: null });
const defaultNow = () => globalThis.performance?.now?.();
let nextAttemptId = 0;

/**
 * One instance belongs to exactly one execution attempt and connection
 * generation. Capture it on each queued operation; do not look up a mutable
 * "current observer" in delayed callbacks. A resumed upload gets a new instance.
 * Marks are browser observations, never physical flash or display measurements.
 * Phase intervals can overlap and must not be added together.
 */
export function createUploadPhaseRecorder({ generation, attemptId, now = defaultNow, maxRecords = 512, includeTotals = false } = {}) {
  if (attemptId === undefined) attemptId = nextAttemptId = nextAttemptId < UINT_MAX ? nextAttemptId + 1 : 1;
  const validContext = uint(generation) && uint(attemptId) && attemptId > 0;
  const limit = uint(maxRecords, 4096) && maxRecords > 0 ? maxRecords : 512;
  const tokens = new WeakMap(), records = [], phases = [], operations = [], checkpoints = [];
  const totals = includeTotals && validContext ? createUploadPhaseTotals(UPLOAD_PHASES, UPLOAD_CHECKPOINTS) : null;
  let state = validContext ? 'active' : 'unavailable', end = null, cancel = null;
  let lastClock = null, epoch = 0, clockFaults = 0, lastClockFault = null;
  let rejectedEvents = 0, droppedRecords = 0, saturated = false, boundary = null, nextUnit = 0;
  const inc = value => Math.min(UINT_MAX, value + 1);
  const reject = () => { rejectedEvents = inc(rejectedEvents); return false; };
  const fault = reason => { epoch++; clockFaults = inc(clockFaults); lastClockFault = reason; };
  const stamp = () => {
    let value;
    try { value = typeof now === 'function' ? now() : undefined; } catch { value = undefined; }
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) {
      fault('clock-unavailable'); lastClock = null;
      return { value: null, epoch };
    }
    if (lastClock !== null && value < lastClock) fault('clock-discontinuous');
    else if (lastClock !== null && value - lastClock > MAX_INTERVAL_MS) fault('clock-discontinuous');
    lastClock = value;
    return { value, epoch };
  };
  const start = validContext ? stamp() : null;
  const interval = (from, to, invalid = null) => {
    if (invalid) return unavailable(invalid);
    if (!from) return unavailable('missing-start');
    if (!to) return unavailable('missing-end');
    if (from.value === null || to.value === null) return unavailable('clock-unavailable');
    if (from.epoch !== to.epoch || to.value < from.value || to.value - from.value > MAX_INTERVAL_MS)
      return unavailable('clock-discontinuous');
    return available(to.value - from.value);
  };
  const offset = mark => interval(start, mark);
  const get = (token, type) => {
    if (state !== 'active' || !token || typeof token !== 'object') { reject(); return null; }
    const record = tokens.get(token);
    if (!record || record.type !== type) { reject(); return null; }
    return record;
  };
  const allocate = record => {
    if (records.length >= limit) {
      saturated = true; droppedRecords = inc(droppedRecords);
      if (!totals || record.type === 'checkpoint') return null;
      record.detailDropped = true;
    } else {
      record.id = records.length + 1;
      records.push(record);
    }
    const token = Object.freeze({});
    tokens.set(token, record);
    return token;
  };
  const validUnit = unitId => uint(unitId);
  const inconsistent = record => { record.invalid = 'inconsistent-marks'; return reject(); };
  const mark = (record, key, required = [], forbidden = []) => {
    if (record[key] || required.some(name => !record[name]) || forbidden.some(name => record[name])) return inconsistent(record);
    record[key] = stamp(); return true;
  };
  const close = outcome => {
    if (state !== 'active' || !ATTEMPT_OUTCOMES.includes(outcome)) return reject();
    end = stamp(); state = outcome;
    if (['disconnected', 'reset', 'generation-changed'].includes(outcome)) boundary = outcome;
    return true;
  };
  const api = {
    newUnit() {
      if (state !== 'active' || nextUnit === UINT_MAX) { reject(); return 0; }
      return ++nextUnit;
    },
    beginPhase(kind, { unitId = 0 } = {}) {
      if (state !== 'active' || !UPLOAD_PHASES.includes(kind) || !validUnit(unitId)) { reject(); return null; }
      const record = { type: 'phase', kind, unitId, started: stamp(), ended: null, outcome: null, invalid: null };
      totals?.phaseStarted(kind);
      const token = allocate(record); if (token && !record.detailDropped) phases.push(record); return token;
    },
    endPhase(token, outcome = 'complete') {
      const record = get(token, 'phase');
      if (!record) return false;
      if (!PHASE_OUTCOMES.includes(outcome)) return reject();
      if (!mark(record, 'ended', ['started'])) return false;
      record.outcome = outcome; totals?.phaseEnded(record.kind,interval(record.started,record.ended,record.invalid)); return true;
    },
    beginOperation(kind = 'command', { unitId = 0, opcode = null } = {}) {
      if (state !== 'active' || !UPLOAD_OPERATION_KINDS.includes(kind) || !validUnit(unitId) ||
          opcode !== null && !uint(opcode, 255)) { reject(); return null; }
      const record = { type: 'operation', kind, unitId, opcode, created: stamp(), queued: null, dispatched: null,
        firstWrite: null, lastWrite: null, finalReply: null, writesSettled: null, settled: null,
        requestedWrites: 0, settledWrites: 0, rejectedWrites: 0, truncatedWrites: false,
        receipt: null, outcome: null, invalid: null };
      const token = allocate(record); if (token && !record.detailDropped) operations.push(record); return token;
    },
    operationQueued(token) {
      const record = get(token, 'operation'); return record ? mark(record, 'queued', [], ['dispatched', 'settled']) : false;
    },
    operationDispatched(token) {
      const record = get(token, 'operation'); return record ? mark(record, 'dispatched', ['queued'], ['settled']) : false;
    },
    writeRequested(token) {
      const record = get(token, 'operation');
      if (!record) return null;
      if (!record.dispatched || record.settled || record.finalReply) { inconsistent(record); return null; }
      const time = stamp();
      if (!record.firstWrite) record.firstWrite = time;
      record.lastWrite = time; record.writesSettled = null;
      record.requestedWrites = inc(record.requestedWrites);
      const write = allocate({ type: 'write', operation: record, started: time, ended: null, outcome: null });
      if (!write || tokens.get(write)?.detailDropped) record.truncatedWrites = true;
      return write;
    },
    writeSettled(token, outcome = 'fulfilled') {
      const write = get(token, 'write');
      if (!write) return false;
      const record = write.operation;
      if (!['fulfilled', 'rejected'].includes(outcome)) return reject();
      if (write.ended || record.outcome === 'success') return inconsistent(record);
      write.ended = stamp(); write.outcome = outcome;
      record.settledWrites = inc(record.settledWrites);
      if (outcome === 'rejected') record.rejectedWrites = inc(record.rejectedWrites);
      if ((!record.truncatedWrites || totals) && record.settledWrites === record.requestedWrites) record.writesSettled = write.ended;
      return true;
    },
    operationReply(token, receipt = 'accepted') {
      const record = get(token, 'operation');
      if (!record) return false;
      if (!RECEIPTS.includes(receipt)) return reject();
      if (!mark(record, 'finalReply', ['dispatched', 'firstWrite'], ['settled'])) return false;
      record.receipt = receipt; return true;
    },
    operationSettled(token, outcome = 'success') {
      const record = get(token, 'operation');
      if (!record) return false;
      if (!OPERATION_OUTCOMES.includes(outcome)) return reject();
      if (!mark(record, 'settled')) return false;
      record.outcome = outcome;
      if (outcome === 'success' && (!record.finalReply || record.receipt !== 'accepted' ||
          (!record.truncatedWrites || totals) && (record.requestedWrites !== record.settledWrites || record.rejectedWrites)))
        record.invalid = 'inconsistent-marks';
      if (outcome === 'success' && !record.invalid) totals?.acceptedOperation(record.kind,interval(record.queued,record.settled));
      return true;
    },
    checkpoint(kind, { unitId = 0, files = 0 } = {}) {
      if (state !== 'active' || !UPLOAD_CHECKPOINTS.includes(kind) || !validUnit(unitId) || !uint(files, 4096)) return reject();
      const record = { type: 'checkpoint', kind, unitId, files, at: stamp() };
      totals?.checkpoint(kind,files);
      const token = allocate(record); if (token) checkpoints.push(record); return !!token;
    },
    cancelRequested() {
      if (state !== 'active') return reject();
      if (cancel) return true; // Repeated clicks do not move the first request.
      cancel = stamp(); return true;
    },
    observeGeneration(current) {
      if (state !== 'active') return false;
      if (!uint(current) || current !== generation) { close('generation-changed'); return false; }
      return true;
    },
    disconnect() { return close('disconnected'); },
    finish(outcome = 'complete') { return close(outcome); },
    snapshot() {
      return {
        schemaVersion: 1, scope: 'passive-browser-upload-attempt',
        attemptId: validContext ? attemptId : null, generation: validContext ? generation : null,
        state, sameConnection: validContext && !boundary, timeUnit: 'milliseconds',
        clock: { source: 'performance.now-or-unavailable', discontinuities: clockFaults, lastFailure: lastClockFault },
        capacity: { limit, recorded: records.length, saturated, droppedRecords, rejectedEvents },
        duration: interval(start, end, boundary || (!validContext ? 'invalid-context' : null)),
        cancelToFinish: interval(cancel, end, boundary),
        ...(totals ? {totals:totals.snapshot()} : {}),
        phases: phases.map(record => ({ id: record.id, kind: record.kind, unitId: record.unitId,
          outcome: record.outcome ?? 'unfinished', started: offset(record.started), ended: offset(record.ended),
          duration: interval(record.started, record.ended, record.invalid || (!record.ended && boundary)) })),
        operations: operations.map(record => ({ id: record.id, kind: record.kind, unitId: record.unitId, opcode: record.opcode,
          outcome: record.outcome ?? 'unfinished', receipt: record.receipt,
          marks: Object.fromEntries(['created', 'queued', 'dispatched', 'firstWrite', 'lastWrite', 'finalReply', 'writesSettled', 'settled']
            .map(key => [key, offset(record[key])])),
          durations: {
            prepareToQueue: interval(record.created, record.queued, record.invalid),
            queue: interval(record.queued, record.dispatched, record.invalid),
            transactionReply: interval(record.firstWrite, record.finalReply, record.invalid),
            browserWriteEnvelope: interval(record.firstWrite, record.writesSettled, record.invalid || (record.truncatedWrites ? 'saturated' : null)),
            enqueueToSettlement: interval(record.queued, record.settled, record.invalid || (!record.settled && boundary))
          },
          writes: { requested: record.requestedWrites, settled: record.settledWrites,
            rejected: record.rejectedWrites, recordingComplete: !record.truncatedWrites }
        })),
        checkpoints: checkpoints.map(record => ({ id: record.id, kind: record.kind, unitId: record.unitId,
          files: record.files, at: offset(record.at) })),
        limitations: {
          phasesMayOverlap: true, durationsAreAdditive: false, extraDeviceCalls: false,
          physicalFlashMeasured: false, physicalDisplayMeasured: false,
          receiptProvesReadback: false, byteThroughputMeasured: false,
          replyMarkIsValidation: true,
          publicPathsIncluded: false
        }
      };
    }
  };
  return Object.freeze(api);
}

// Observer errors, missing methods or inert recorders never own upload control.
export function uploadPhaseObserver(observer) {
  const call = (method, ...args) => { try { return observer?.[method]?.(...args) ?? null; } catch { return null; } };
  return {
    begin: (kind, unitId = 0) => call('beginPhase', kind, { unitId }),
    end: (token, outcome = 'complete') => { if (token) call('endPhase', token, outcome); },
    checkpoint: (kind, files = 0, unitId = 0) => call('checkpoint', kind, { files, unitId }),
    unit: () => { const value = call('newUnit'); return uint(value) ? value : 0; }
  };
}

/** Copy only the bounded public schema. Unknown input keys are never exported. */
export function normalizeUploadPhaseObservation(value) {
  try {
    const invalid = () => { throw new Error('Invalid phase observation'); };
    const check = condition => { if (!condition) invalid(); };
    const reasons = ['missing-start', 'missing-end', 'clock-unavailable', 'clock-discontinuous',
      'inconsistent-marks', 'saturated', 'disconnected', 'reset', 'generation-changed', 'invalid-context'];
    const duration = input => {
      check(input && (input.state === 'available' || input.state === 'unavailable'));
      if (input.state === 'available') {
        check(typeof input.milliseconds === 'number' && Number.isFinite(input.milliseconds) &&
          input.milliseconds >= 0 && input.milliseconds <= MAX_INTERVAL_MS && input.reason === null);
        return available(input.milliseconds);
      }
      check(input.milliseconds === null && reasons.includes(input.reason));
      return unavailable(input.reason);
    };
    check(value?.schemaVersion === 1 && value.scope === 'passive-browser-upload-attempt' &&
      ['active', 'unavailable', ...ATTEMPT_OUTCOMES].includes(value.state) && value.timeUnit === 'milliseconds');
    check(value.state === 'unavailable' ? value.attemptId === null && value.generation === null
      : uint(value.attemptId) && value.attemptId > 0 && uint(value.generation));
    check(typeof value.sameConnection === 'boolean' && value.sameConnection ===
      !['unavailable', 'disconnected', 'reset', 'generation-changed'].includes(value.state));
    const clock = value.clock, capacity = value.capacity;
    check(clock?.source === 'performance.now-or-unavailable' && uint(clock.discontinuities) &&
      (clock.discontinuities === 0 ? clock.lastFailure === null : ['clock-unavailable', 'clock-discontinuous'].includes(clock.lastFailure)));
    check(capacity && uint(capacity.limit, 4096) && capacity.limit > 0 && uint(capacity.recorded, capacity.limit) &&
      typeof capacity.saturated === 'boolean' && uint(capacity.droppedRecords) && uint(capacity.rejectedEvents) &&
      capacity.saturated === (capacity.droppedRecords > 0));
    check([value.phases, value.operations, value.checkpoints].every(list => Array.isArray(list) && list.length <= capacity.recorded) &&
      value.phases.length + value.operations.length + value.checkpoints.length <= capacity.recorded);
    const usedIds = new Set();
    const record = (input, kinds) => {
      check(input && uint(input.id, capacity.recorded) && input.id > 0 && !usedIds.has(input.id) &&
        uint(input.unitId) && kinds.includes(input.kind));
      usedIds.add(input.id);
      return { id: input.id, kind: input.kind, unitId: input.unitId };
    };
    const phases = value.phases.map(input => {
      const base = record(input, UPLOAD_PHASES);
      check([...PHASE_OUTCOMES, 'unfinished'].includes(input.outcome));
      return { ...base, outcome: input.outcome, started: duration(input.started), ended: duration(input.ended), duration: duration(input.duration) };
    });
    const operations = value.operations.map(input => {
      const base = record(input, UPLOAD_OPERATION_KINDS);
      check([...OPERATION_OUTCOMES, 'unfinished'].includes(input.outcome) && (input.receipt === null || RECEIPTS.includes(input.receipt)) &&
        (input.opcode === null || uint(input.opcode, 255)));
      const marks = Object.fromEntries(['created', 'queued', 'dispatched', 'firstWrite', 'lastWrite', 'finalReply', 'writesSettled', 'settled']
        .map(key => [key, duration(input.marks?.[key])]));
      const durations = Object.fromEntries(['prepareToQueue', 'queue', 'transactionReply', 'browserWriteEnvelope', 'enqueueToSettlement']
        .map(key => [key, duration(input.durations?.[key])]));
      const writes = input.writes;
      check(writes && uint(writes.requested) && uint(writes.settled, writes.requested) && uint(writes.rejected, writes.settled) &&
        typeof writes.recordingComplete === 'boolean');
      return { ...base, opcode: input.opcode, outcome: input.outcome, receipt: input.receipt, marks, durations,
        writes: { requested: writes.requested, settled: writes.settled, rejected: writes.rejected, recordingComplete: writes.recordingComplete } };
    });
    const checkpoints = value.checkpoints.map(input => {
      const base = record(input, UPLOAD_CHECKPOINTS); check(uint(input.files, 4096));
      return { ...base, files: input.files, at: duration(input.at) };
    });
    const expectedLimitations = { phasesMayOverlap: true, durationsAreAdditive: false, extraDeviceCalls: false,
      physicalFlashMeasured: false, physicalDisplayMeasured: false, receiptProvesReadback: false,
      byteThroughputMeasured: false, replyMarkIsValidation: true, publicPathsIncluded: false };
    check(Object.entries(expectedLimitations).every(([key, expected]) => value.limitations?.[key] === expected));
    const totals = normalizeUploadPhaseTotals(value.totals,UPLOAD_PHASES,UPLOAD_CHECKPOINTS);
    const logicalCopies = value.sameConnection ? normalizeStagedGroupDelta(value.logicalCopies) : null;
    return { schemaVersion: 1, scope: value.scope,
      ...(totals ? {totals} : {}), ...(logicalCopies ? {logicalCopies} : {}), attemptId: value.attemptId, generation: value.generation,
      state: value.state, sameConnection: value.sameConnection, timeUnit: value.timeUnit,
      clock: { source: clock.source, discontinuities: clock.discontinuities, lastFailure: clock.lastFailure },
      capacity: { limit: capacity.limit, recorded: capacity.recorded, saturated: capacity.saturated,
        droppedRecords: capacity.droppedRecords, rejectedEvents: capacity.rejectedEvents },
      duration: duration(value.duration), cancelToFinish: duration(value.cancelToFinish),
      phases, operations, checkpoints, limitations: expectedLimitations };
  } catch { return null; }
}
