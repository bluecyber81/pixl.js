import { createDiagnostics, normalizeDrives, normalizeRuntimeDiagnostics } from './device-info.js';
import { diagnosticBuildIdentity } from './firmware-build-reference.js';
import { normalizeBootDiagnostics } from './boot-diagnostics.js';
import { normalizePowerDiagnostics } from './power-diagnostics.js';
import { derivePowerProvenance } from './power-provenance.js';
import { normalizeBuildDiagnostics } from './lcd-build-diagnostics.js';
import { normalizeFlashDiagnostics } from './flash-diagnostics.js';
import { normalizeStagedGroupProfile } from './staged-group-profile.js';
import { normalizeGroupCopyProfile } from './group-copy-profile.js';
import { normalizeStartupDiagnostics, normalizeWriteProfileDiagnostics } from './startup-diagnostics.js';
import { normalizeMenuDiagnostics, normalizeMtuDiagnostics, normalizeUiDiagnostics, normalizeStorageGcDiagnostics } from './device-extra-diagnostics.js';
import { normalizeStorageRecoveryDiagnostics } from './storage-recovery.js';

export const DIAGNOSTIC_SECTION_KEYS = Object.freeze(['runtime', 'boot', 'power', 'startup', 'drives', 'storage', 'mtu', 'ui']);
const menuSectionKeys = Object.freeze([...DIAGNOSTIC_SECTION_KEYS, 'menu']);
export function diagnosticSectionKeys(hasMenu, hasFlash = false, hasBuild = false, hasWriteProfile = false, hasStagedGroupProfile = false, hasGroupCopyProfile = false) {
  const keys = hasMenu ? menuSectionKeys : DIAGNOSTIC_SECTION_KEYS;
  return [...keys, ...(hasFlash ? ['flash'] : []), ...(hasBuild ? ['build'] : []), ...(hasWriteProfile ? ['writeProfile'] : []), ...(hasStagedGroupProfile ? ['stagedGroupProfile'] : []), ...(hasGroupCopyProfile ? ['groupCopyProfile'] : [])];
}
const fatalCodes = new Set(['DISCONNECTED', 'CONNECT_FAILED', 'CONNECT_TIMEOUT', 'TX_FAILED', 'TIMEOUT', 'RX_INVALID']);
const errorCodes = new Set([...fatalCodes, 'RESPONSE_INVALID', 'DEVICE_STATUS', 'REQUEST_INVALID', 'DIAGNOSTIC_INVALID_DATA', 'DIAGNOSTIC_FAILED']);
const uint = (value, maximum = 0xffffffff) => Number.isInteger(value) && value >= 0 && value <= maximum;
const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const fault = code => Object.assign(new Error('Diagnostic collection could not continue.'), { code });

// Only fixed storage geometry/capabilities, never recovery tickets, archive
// hashes, file metadata or collection identities. cacheSize is configuration.
export function normalizeStorageDiagnostics(value) {
  const info = value?.info, layout = value?.layout;
  if (!info || info.schema !== 1 || info.drive !== 'E' || ![1, 2, 3].includes(info.backend) ||
      typeof info.mounted !== 'boolean' || !uint(info.flags, 15) ||
      ((info.flags & 8) && (info.backend !== 3 || (info.flags & 7) !== 7)) ||
      info.metaLen !== 128 || info.pathMax !== 64 || info.nameMax !== 48 ||
      (layout !== null && (!layout || info.backend !== 3))) return null;
  const cleanInfo = { schema: 1, drive: 'E', backend: info.backend, mounted: info.mounted,
    flags: info.flags, metaLen: 128, pathMax: 64, nameMax: 48 };
  const extra = {};
  if (Object.hasOwn(value, 'recovery')) {
    const recovery=value.recovery===null ? null : normalizeStorageRecoveryDiagnostics(value.recovery);
    if (info.backend!==3 || (value.recovery!==null&&!recovery) ||
        (recovery?.active && ((info.flags&10)!==0 || info.mounted!==recovery.mounted))) return null;
    extra.recovery=recovery;
  }
  if (Object.hasOwn(value, 'cleanup')) {
    const cleanup = value.cleanup === null ? null : normalizeStorageGcDiagnostics(value.cleanup);
    if (info.backend !== 3 || value.cleanup !== null && !cleanup) return null;
    extra.cleanup = cleanup;
  }
  if (layout === null) return { info: cleanInfo, layout: null, ...extra };
  const fields32 = ['flashBytes', 'blockSize', 'blockCount', 'shardTarget'];
  const fields16 = ['readSize', 'progSize', 'cacheSize', 'metadataBytes'];
  const fields8 = ['maxShards', 'pathCap', 'nameCap', 'maxHandles'];
  if (layout.schema !== 1 || layout.drive !== 'E' || layout.backend !== 3 ||
      typeof layout.mounted !== 'boolean' || layout.magic !== 0x31534650 || layout.flags !== 7 ||
      fields32.some(key => !uint(layout[key]) || !layout[key]) ||
      fields16.some(key => !uint(layout[key], 65535) || !layout[key]) ||
      fields8.some(key => !uint(layout[key], 255) || !layout[key]) ||
      layout.blockSize * layout.blockCount !== layout.flashBytes ||
      layout.metadataBytes !== info.metaLen || layout.pathCap !== info.pathMax || layout.nameCap !== info.nameMax ||
      typeof layout.engineSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(layout.engineSha256) ||
      /^(?:0{64}|f{64})$/.test(layout.engineSha256)) return null;
  const cleanLayout = { schema: 1, drive: 'E', backend: 3, mounted: layout.mounted, magic: 0x31534650 };
  for (const key of [...fields32, ...fields16, ...fields8]) cleanLayout[key] = layout[key];
  return { info: cleanInfo, layout: { ...cleanLayout, flags: 7, engineSha256: layout.engineSha256 }, ...extra };
}

export function normalizeDiagnosticSectionData(key, value) {
  try {
    switch (key) {
      case 'runtime': return normalizeRuntimeDiagnostics(value);
      case 'boot': return normalizeBootDiagnostics(value);
      case 'power': return normalizePowerDiagnostics(value);
      case 'startup': return normalizeStartupDiagnostics(value);
      case 'stagedGroupProfile': return normalizeStagedGroupProfile(value);
      case 'groupCopyProfile': return normalizeGroupCopyProfile(value);
      case 'writeProfile': return normalizeWriteProfileDiagnostics(value);
      case 'storage': return normalizeStorageDiagnostics(value);
      case 'mtu': return normalizeMtuDiagnostics(value);
      case 'ui': return normalizeUiDiagnostics(value);
      case 'build': return normalizeBuildDiagnostics(value);
      case 'flash': return normalizeFlashDiagnostics(value);
      case 'menu': return normalizeMenuDiagnostics(value);
      case 'drives':
        return Array.isArray(value) ? normalizeDrives(value.map(drive => ({ label: drive?.label,
          status: drive?.status, total_size: drive?.totalBytes, free_size: drive?.freeBytes }))) : null;
      default: return null;
    }
  } catch { return null; }
}

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

// Readers are explicit callbacks supplied by the application. This module has
// no device/network imports, retries, cached fallback or write operations.
export async function collectDiagnosticSnapshot({ readers = {}, isCurrent = () => true,
  now = () => new Date().toISOString(), onProgress } = {}) {
  const check = () => { if (!isCurrent()) throw fault('DIAGNOSTIC_STALE'); };
  const time = () => { const value = now(); if (!timestamp(value)) throw fault('DIAGNOSTIC_INVALID_TIME'); return value; };
  check();
  const startedAt = time(), sections = {};
  const keys = diagnosticSectionKeys(typeof readers.menu === 'function', typeof readers.flash === 'function', typeof readers.build === 'function', typeof readers.writeProfile === 'function', typeof readers.stagedGroupProfile === 'function', typeof readers.groupCopyProfile === 'function');
  for (const [index, key] of keys.entries()) {
    check();
    let section;
    if (typeof readers[key] !== 'function') {
      section = { state: 'unavailable', observedAt: null, data: null, errorCode: null };
    } else {
      let raw, failed, didFail = false;
      try { raw = await readers[key](); }
      catch (error) { failed = error; didFail = true; }
      check(); // A stale completion must neither be displayed nor unlock a new session.
      const observedAt = time();
      if (didFail) {
        const code = errorCodes.has(failed?.code) ? failed.code : 'DIAGNOSTIC_FAILED';
        if (fatalCodes.has(code) && !(key === 'build' && code === 'TIMEOUT')) throw fault(code);
        section = { state: 'failed', observedAt, data: null, errorCode: code };
      } else if (raw === null || raw === undefined) {
        section = { state: 'unavailable', observedAt, data: null, errorCode: null };
      } else {
        const data = normalizeDiagnosticSectionData(key, raw);
        section = data === null ? { state: 'failed', observedAt, data: null, errorCode: 'DIAGNOSTIC_INVALID_DATA' }
          : { state: 'available', observedAt, data, errorCode: null };
      }
    }
    sections[key] = freeze(section);
    if (onProgress) onProgress(Object.freeze({ key, index: index + 1, total: keys.length, section }));
    check();
  }
  return freeze({ schemaVersion: 1, startedAt, completedAt: time(), sections });
}

// Importers use the browser receipt times to associate sections with one read.
export function snapshotTimesInRange({startedAt, completedAt, sections}) {
  return startedAt <= completedAt && Object.values(sections).every(({observedAt}) =>
    observedAt === null || (observedAt >= startedAt && observedAt <= completedAt));
}

export function normalizeDiagnosticSnapshot(value) {
  if (!value || value.schemaVersion !== 1 || !timestamp(value.startedAt) || !timestamp(value.completedAt) ||
      !value.sections || typeof value.sections !== 'object') return null;
  const sections = {};
  for (const key of diagnosticSectionKeys(Object.hasOwn(value.sections, 'menu'), Object.hasOwn(value.sections, 'flash'), Object.hasOwn(value.sections, 'build'), Object.hasOwn(value.sections, 'writeProfile'), Object.hasOwn(value.sections, 'stagedGroupProfile'), Object.hasOwn(value.sections, 'groupCopyProfile'))) {
    const section = value.sections[key];
    if (!section || !['available', 'unavailable', 'failed'].includes(section.state) ||
        (section.observedAt !== null && !timestamp(section.observedAt)) ||
        (section.state !== 'unavailable' && section.observedAt === null)) return null;
    if (section.state === 'available') {
      const data = normalizeDiagnosticSectionData(key, section.data);
      if (data === null) return null;
      sections[key] = { state: 'available', observedAt: section.observedAt, data, errorCode: null };
    } else {
      sections[key] = { state: section.state, observedAt: section.observedAt, data: null,
        errorCode: section.state === 'failed' ? errorCodes.has(section.errorCode) ? section.errorCode : 'DIAGNOSTIC_FAILED' : null };
    }
  }
  return freeze({ schemaVersion: 1, startedAt: value.startedAt, completedAt: value.completedAt, sections });
}

export function createCombinedDiagnosticReport({ baseReport = {}, snapshot = null } = {}) {
  if (!baseReport || typeof baseReport !== 'object') baseReport = {};
  const normalized = snapshot === null ? null : normalizeDiagnosticSnapshot(snapshot);
  if (snapshot !== null && !normalized) throw fault('DIAGNOSTIC_INVALID_DATA');
  const sectionData = key => normalized?.sections[key]?.data ?? null;
  const settingsUi = sectionData('ui');
  // Reconstruct rather than spread the supplied report: callers may pass extra
  // object properties, and failed fresh sections must not reuse cached values.
  const report = createDiagnostics({ firmwareVersion: baseReport.firmwareVersion, connected: baseReport.connected,
    browser: baseReport.browser, transport: baseReport.transport,
    uploadSelection:baseReport.uploadSelection,uploadGroupPolicy:baseReport.uploadGroupPolicy,
    drives: normalized ? sectionData('drives') || [] : Array.isArray(baseReport.drives) ? baseReport.drives.filter(item => item && typeof item === 'object') : [],
    comparisons: Array.isArray(baseReport.recentComparisons) ? baseReport.recentComparisons : undefined,
    history: Array.isArray(baseReport.recentTransfers) ? baseReport.recentTransfers.filter(item => item && typeof item === 'object') : [],
    runtime: normalized ? sectionData('runtime') : baseReport.runtime,
    boot: normalized ? sectionData('boot') : baseReport.boot,
    power: normalized ? sectionData('power') : baseReport.power });
  return { ...report, ...(report.power ? {powerProvenance:derivePowerProvenance(report.power,
      {firmwareVersion:report.firmwareVersion,boot:report.boot,build:sectionData('build'),recovery:sectionData('storage')?.recovery})} : {}),
    buildIdentity: diagnosticBuildIdentity({firmwareVersion: report.firmwareVersion, boot: report.boot, build:sectionData('build')}), startup: sectionData('startup'), diagnosticSnapshot: normalized,
    limitations: [...report.limitations,
      ...(sectionData('mtu')?.effectiveAttMtu != null
        ? ['The firmware reported the effective ATT MTU for its connection in diagnosticSnapshot.sections.mtu.']
        : ['This report contains no firmware reading of the effective ATT MTU.']),
      ...(sectionData('mtu')?.schemaVersion >= 2 ? ['MTUD link values come from firmware GAP events. Connection interval units are 1.25 ms and supervision timeout units are 10 ms. PHY 1/2 means 1M/2M; it does not measure file throughput or establish DLE. A successful PHY request is not proof that 2M was negotiated.'] : []),
      ...(sectionData('mtu')?.schemaVersion === 3 ? ['MTUD v3 experiment describes the configured global SoftDevice event-length-extension option, not negotiated or measured airtime. It persists across reconnection and resets OFF at stack initialization/device restart.'] : []),
      ...(sectionData('storage')?.cleanup ? ['PXGC reads only cached PackedFS state. obsoletePinHandles counts handles retaining one or more obsolete groups; it does not measure unique groups or reclaimable bytes. The last completed collection result may predate this read.'] : []),
      ...(sectionData('storage')?.recovery ? ['PXRO reports the already selected application recovery mode. It is not a flash-write counter. Retained RAM preserves the mode across supported soft resets and sleep, not guaranteed power loss.'] : []),
      ...(report.power ? ['powerProvenance is a source-derived interpretation bound to an observed firmware identity, not an additional firmware field or ADC query. Effective runtime settings do not prove the contents of the saved settings file.'] : []),
      ...(sectionData('groupCopyProfile') ? ['PXOC records old entries and logical payload bytes copied by the latest two successful staged groups, not physical flash traffic. The active mode is eligibility, not proof of an early shard change. Sequential PXOC and PXSG reads belong together only when their sequences and sample serials agree. Neither ring is a complete upload measurement.'] : []),
      ...(sectionData('stagedGroupProfile') ? ['PXSG records the two most recent successful staged VFS commits since startup. Durations start at the VFS adapter and include storage work. Failed calls, BLE transfer, packet verification and reply delivery are outside this interval. Shard and manifest sync are nested measurements.'] : []),
      ...(sectionData('writeProfile') ? ['PXSP contains cumulative successful instrumented guarded-create and file-CLOSE counters since application start; failed writes are excluded and uint32 totals may wrap. Staging groups and small-create are not fully covered: this is not a complete upload counter. Guarded-group units are files; file-CLOSE units are bytes. Phase and nested shard/manifest sync ticks are parts of the total and must not be added to it. This is not a per-file RTT or an isolated group profile.'] : []),
      ...(sectionData('startup')?.schemaVersion === 5 ? ['Test mount profile ticks use ticksPerSecond. Flash transfer time excludes the preceding busy wait. The index pass includes nested flash/CRC work; timings must not be summed. Instrumentation adds overhead and these are not CPU times.'] : []),
      ...(sectionData('build') ? ['PXBI reports the current firmware’s compiled SourceID and board. A prior fault carries no build identity of its own. It can survive one application restart in retained RAM. Power loss can clear it.'] : []),
      ...(sectionData('runtime')?.vfsOperation ? ['PXVO binds an instrumented negative VFS error only when its saved request context is valid. Its session and operation numbers are scoped to this application start, not a physical device identity or a universal explanation of generic errors. An earlier session error remains historical; unbound cleanup errors and saturated counters must not be assigned to a later request.'] : []),
      'Sections were read sequentially; this is not an atomic device snapshot.',
      'Read timestamps describe browser receipt, not the age of cached firmware samples.',
      'Startup markers exclude bootloader and early SDK startup.',
      ...(settingsUi ? [settingsUi.sessions === 0
        ? 'No settings session was recorded. The settings button counters contain no observations.'
        : 'Settings button counters describe the current or last settings session. Main menu input is outside their scope.'] : []),
      ...(sectionData('menu') ? ['The menu trace covers the first main menu after application restart. Launch timing ends when the launcher returns and does not measure physical display latency.'] : []),
      ...(sectionData('menu')?.schemaVersion === 2 ? ['PXMI v2 separately records the latest completed app return and first/last drawing calls in its desktop input context. This is not a physical LCD pixel or latency measurement; a stale-event count of 65535 is a lower bound.'] : []),
      ...(sectionData('startup')?.schemaVersion >= 3 ? ['Mount profiling describes the last actual PackedFS mount, not the read timestamp; saturated counters are lower bounds.'] : []),
      sectionData('startup')?.schemaVersion >= 4 ?
        'storage.layout.cacheSize configures LittleFS. startup.mount records the separate temporary cache pages allocated and filled at the end of the last PackedFS mount.' :
        'Storage cache sizes are configuration values, not measured cache usage.',
      'SourceID and application BIN SHA-256 in buildIdentity.packageReference describe the referenced application build, not a hash measured on the device. Version/counter matches do not establish byte identity. No unique physical device ID is exported.'] };
}
