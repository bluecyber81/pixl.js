// Optional INFO 0x08. An application-start register snapshot and cached ADC
// sample, not a USB presence detector or a verified wake/restart cause.
export function parsePowerDiagnostics(buffer) {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
  if (!(bytes instanceof Uint8Array) || ![16, 30, 32, 34].includes(bytes.byteLength) ||
      bytes[0] !== 80 || bytes[1] !== 88 || bytes[2] !== 80 || bytes[3] !== 68 ||
      bytes[4] !== ({16:1,30:2,32:3,34:4})[bytes.byteLength] || bytes[5] !== bytes.byteLength || (bytes[6] & ~31) || bytes[7] !== 0) {
    throw new Error('Invalid power diagnostic response');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), flags = bytes[6];
  const reset = view.getUint32(8, true), mv = view.getUint16(12, true), sleep = view.getUint16(14, true);
  if ((!(flags & 1) && reset !== 0) || (!(flags & 4) && mv !== 0) ||
      ((flags & 4) && (!(flags & 2) || mv === 0)) ||
      (!(flags & 2) && ((flags & 24) || sleep !== 0)) ||
      ((flags & 16) && (flags & 14) !== 14)) throw new Error('Inconsistent power diagnostic response');
  const extended = bytes[4] >= 2;
  const sampling = extended ? {scope:'since-application-restart', attempts:view.getUint32(16,true),
    idleSkips:view.getUint32(20,true), failures:view.getUint32(24,true),
    rawMillivolts:view.getUint16(28,true) || null} : undefined;
  if (bytes[4] === 4) {
    sampling.adcCounts = view.getUint16(32, true) || null;
    sampling.adcInputMillivolts = nominalInputMillivolts(sampling.adcCounts);
  }
  const age = bytes[4] >= 3 ? view.getUint16(30,true) : undefined;
  const result = { schemaVersion: bytes[4], scope: 'application-start-and-cached-battery',
    ...(age === undefined ? {} : {sampleAgeMilliseconds:age === 65535 ? null : age}),
    resetCaptured: !!(flags & 1), resetReasonRaw: flags & 1 ? reset : null,
    sampleCollected: !!(flags & 2), voltageValid: !!(flags & 4),
    batteryMillivolts: flags & 4 ? mv : null, lipoMode: !!(flags & 8),
    chargingActive: !!(flags & 16), configuredSleepSeconds: sleep,
    ...(extended ? {sampling} : {}) };
  if (!normalizePowerDiagnostics(result)) throw new Error('Inconsistent power sampling counters');
  if (sampling) Object.freeze(sampling);
  return Object.freeze(result);
}

// 10-bit sample, nominal 3.6 V full scale before the LiPo divider correction.
export function nominalInputMillivolts(counts) {
  return Number.isInteger(counts) && counts > 0 && counts <= 1023 ? Math.round(counts * 3600 / 1024) : null;
}

export function normalizePowerDiagnostics(value) {
  if (!value || ![1,2,3,4].includes(value.schemaVersion) || value.scope !== 'application-start-and-cached-battery') return null;
  const bools = ['resetCaptured', 'sampleCollected', 'voltageValid', 'lipoMode', 'chargingActive'];
  if (bools.some(key => typeof value[key] !== 'boolean')) return null;
  const uint = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (!uint(value.configuredSleepSeconds, 65535) ||
      (value.resetCaptured ? !uint(value.resetReasonRaw, 0xffffffff) : value.resetReasonRaw !== null) ||
      (value.voltageValid ? (!value.sampleCollected || !uint(value.batteryMillivolts, 65535) || !value.batteryMillivolts) : value.batteryMillivolts !== null) ||
      (!value.sampleCollected && (value.lipoMode || value.chargingActive || value.configuredSleepSeconds !== 0)) ||
      (value.chargingActive && (!value.sampleCollected || !value.voltageValid || !value.lipoMode))) return null;
  let sampling;
  if (value.schemaVersion >= 3 && value.sampleAgeMilliseconds !== null &&
      (!value.voltageValid || !uint(value.sampleAgeMilliseconds,3000))) return null;
  if (value.schemaVersion >= 2) {
    const d=value.sampling;
    if (!d || d.scope!=='since-application-restart' ||
        !['attempts','idleSkips','failures'].every(k=>uint(d[k],0xffffffff)) ||
        d.failures>d.attempts || d.idleSkips>d.attempts ||
        (d.rawMillivolts!==null && (!value.voltageValid || !uint(d.rawMillivolts,65535) || !d.rawMillivolts)) ||
        (value.voltageValid && (d.rawMillivolts===null || !d.attempts)) ||
        (!value.sampleCollected && (d.attempts || d.idleSkips || d.failures || d.rawMillivolts!==null))) return null;
    sampling={scope:d.scope, attempts:d.attempts, idleSkips:d.idleSkips, failures:d.failures,
      rawMillivolts:d.rawMillivolts};
    if (value.schemaVersion === 4) {
      if (d.adcCounts !== null && (!value.voltageValid || !uint(d.adcCounts, 1023) || d.adcCounts === 0)) return null;
      if (d.adcInputMillivolts !== nominalInputMillivolts(d.adcCounts)) return null;
      sampling.adcCounts = d.adcCounts;
      sampling.adcInputMillivolts = d.adcInputMillivolts;
    }
  }
  return { schemaVersion: value.schemaVersion, scope: value.scope,
    ...(value.schemaVersion >= 3 ? {sampleAgeMilliseconds:value.sampleAgeMilliseconds} : {}),
    ...Object.fromEntries(bools.map(key => [key, value[key]])), resetReasonRaw: value.resetReasonRaw,
    batteryMillivolts: value.batteryMillivolts, configuredSleepSeconds: value.configuredSleepSeconds, ...(sampling ? {sampling} : {}) };
}

export function formatBatteryVoltage(millivolts, locale) {
  if (!Number.isInteger(millivolts) || millivolts <= 0 || millivolts > 65535) return null;
  const volts = (millivolts / 1000).toFixed(3);
  return (String(locale).startsWith('de') ? volts.replace('.', ',') : volts) + ' V';
}

// Saturation loses the exact number of decisions. Never display a percentage
// for saturated counters or for an empty observation window.
export function samplingSkipPercent(power) {
  const d = normalizePowerDiagnostics(power)?.sampling;
  if (!d || d.attempts === 0xffffffff || d.idleSkips === 0xffffffff ||
      d.attempts + d.idleSkips === 0) return null;
  return 100 * d.idleSkips / (d.attempts + d.idleSkips);
}

export function formatSamplingSkipPercent(power, locale) {
  const percent = samplingSkipPercent(power);
  if (percent === null) return null;
  const number = percent.toFixed(1);
  return (String(locale).startsWith('de') ? number.replace('.', ',') : number) + ' %';
}
