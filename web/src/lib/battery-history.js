import { normalizePowerProvenance, powerProvenancePresentation, powerMeasurementChanged } from './power-provenance.js';

export const BATTERY_HISTORY_INTERVAL = 10_000;
export const BATTERY_HISTORY_LIMIT = 120;

// Time in the retained logger window, not ADC sampling time or battery life.
// Each interval belongs to the state after its left entry. Never extend the
// last entry to Date.now(): a terminal stop or open pause has no known end.
export function batteryHistoryTiming(rows) {
  const result = { firstAt: null, lastAt: null, elapsedMilliseconds: null,
    activeMilliseconds: null, pausedMilliseconds: null, clockAdjusted: false,
    truncated: false, invalidEntries: false };
  if (!Array.isArray(rows) || !rows.length) return result;
  result.truncated = Number.isSafeInteger(rows[0]?.id) && rows[0].id > 1;
  let previousAt = null, paused = false, activeTime = 0, pauseTime = 0;
  for (const row of rows) {
    const validTime = row && Number.isSafeInteger(row.at) && Math.abs(row.at) <= 8640000000000000;
    const reading = row && Number.isInteger(row.mv) && row.mv >= 1 && row.mv <= 65535 &&
      (row.reason == null || row.reason === 'reading');
    const event = row?.mv === null && ['pause', 'resume', 'invalid'].includes(row.reason);
    if (!validTime || !reading && !event) { result.invalidEntries = true; continue; }
    if (previousAt === null) result.firstAt = row.at;
    else {
      const interval = row.at - previousAt;
      if (interval < 0) result.clockAdjusted = true;
      else if (!Number.isSafeInteger(interval)) result.invalidEntries = true;
      else if (paused) pauseTime += interval;
      else activeTime += interval;
    }
    previousAt = row.at;
    result.lastAt = row.at;
    paused = row.reason === 'pause';
  }
  if (result.firstAt !== null && !result.clockAdjusted && !result.invalidEntries &&
      Number.isSafeInteger(activeTime + pauseTime)) {
    result.elapsedMilliseconds = result.lastAt - result.firstAt;
    result.activeMilliseconds = activeTime;
    result.pausedMilliseconds = pauseTime;
  }
  return result;
}

// Summarize only valid cached voltage readings with valid browser receipt times.
// The span includes gaps; it is neither active sampling time nor battery life.
// A backwards wall clock invalidates the duration, but not the voltage values.
export function batteryHistorySummary(rows) {
  const summary = { count: 0, min: null, max: null, range: null, latest: null,
    firstAt: null, lastAt: null, elapsedMilliseconds: null,
    gapCount: 0, pauseCount: 0, resumeCount: 0, invalidCount: 0, clockAdjusted: false };
  if (!Array.isArray(rows)) return summary;
  let previousAt = null;
  const modes=new Set(), sources=new Set();
  for (const row of rows) {
    if (!row || !Number.isSafeInteger(row.at) || Math.abs(row.at) > 8640000000000000 ||
        (row.mv !== null && (!Number.isInteger(row.mv) || row.mv < 1 || row.mv > 65535))) continue;
    if (previousAt !== null && row.at < previousAt) summary.clockAdjusted = true;
    previousAt = row.at;
    if (row.mv === null) {
      if (row.reason === 'resume') { ++summary.resumeCount; continue; }
      ++summary.gapCount;
      if (row.reason === 'pause') ++summary.pauseCount;
      if (row.reason === 'invalid') ++summary.invalidCount;
      continue;
    }
    if (summary.count === 0) summary.firstAt = row.at;
    const context=normalizePowerProvenance(row.powerProvenance);
    const mode=typeof row.lipoMode==='boolean' ? row.lipoMode : context?.lipoMode;
    if(typeof mode==='boolean')modes.add(mode);
    if(context && context.voltageSource!=='unknown')sources.add(context.voltageSource);
    if(modes.size>1 || sources.size>1)summary.mixedMeasurementSources=true;
    ++summary.count;
    summary.lastAt = row.at;
    summary.latest = row.mv;
    summary.min = summary.min === null ? row.mv : Math.min(summary.min, row.mv);
    summary.max = summary.max === null ? row.mv : Math.max(summary.max, row.mv);
  }
  if (summary.count) {
    summary.range = summary.max - summary.min;
    const span = summary.lastAt - summary.firstAt;
    if (!summary.clockAdjusted && Number.isSafeInteger(span)) summary.elapsedMilliseconds = span;
  }
  return summary;
}

export function batteryHistoryCsv(rows, {locale='en_US'} = {}) {
  // Keep the original five columns stable. Receipt time is not the age of the
  // cached ADC sample; counters are lifetime observations, never a sample rate.
  const extended=rows.some(row=>typeof row.lipoMode==='boolean' || normalizePowerProvenance(row.powerProvenance));
  const header = 'time_utc;battery_mV;charging_active;entry;pause_reason;raw_battery_mV;adc_attempts_since_restart;idle_skips_since_restart;adc_failures_since_restart;configured_sleep_s'+
    (extended ? ';lipo_mode;voltage_source;settings_origin;recovery_active;source_interpretation' : '');
  const reasons = ['hidden', 'busy', 'transport-busy', 'manual', 'unsupported', 'failed', 'view'];
  const uint = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
  const lines = rows.map(row => {
    const observation = row.reason == null || ['reading', 'invalid'].includes(row.reason);
    const s = observation && row.sampling;
    const validSampling = s && s.scope === 'since-application-restart' &&
      ['attempts', 'idleSkips', 'failures'].every(key => uint(s[key], 0xffffffff)) &&
      s.failures <= s.attempts && s.idleSkips <= s.attempts &&
      (s.rawMillivolts === null || uint(s.rawMillivolts, 65535) && s.rawMillivolts > 0);
    const fields=[new Date(row.at).toISOString(), row.mv ?? '',
      row.charging ?? '', row.reason ?? 'reading',
      ['pause', 'resume'].includes(row.reason) && reasons.includes(row.pauseReason) ? row.pauseReason : '',
      validSampling ? s.rawMillivolts ?? '' : '', validSampling ? s.attempts : '',
      validSampling ? s.idleSkips : '', validSampling ? s.failures : '',
      observation && uint(row.configuredSleepSeconds, 65535) ? row.configuredSleepSeconds : ''];
    if (extended) {
      const context=observation ? normalizePowerProvenance(row.powerProvenance) : null;
      const description=context ? powerProvenancePresentation(context,locale).voltageLabel : '';
      fields.push(observation && typeof row.lipoMode==='boolean' ? row.lipoMode : '',context?.voltageSource || '',
        context?.settingsOrigin || '',context?.recoveryActive ?? '',description);
    }
    return fields.map(value=>String(value).includes(';') || /[\r\n"]/.test(String(value)) ? '"'+String(value).replaceAll('"','""')+'"' : value).join(';');
  });
  return [header, ...lines, ''].join('\r\n');
}

// X is elapsed receipt time, Y is the observed voltage range. Never bridge a
// missing reading, a long suspension, or a wall-clock adjustment.
export function batteryHistoryChart(rows) {
  const valid = rows.filter(row => row.mv !== null);
  if (!valid.length) return { points: [], lines: [], min: null, max: null, startAt: null, endAt: null };
  const min = Math.min(...valid.map(row => row.mv)), max = Math.max(...valid.map(row => row.mv));
  const first = Math.min(...rows.map(row => row.at)), last = Math.max(...rows.map(row => row.at));
  const points = [], lines = [];
  let line, previous;
  for (const row of rows) {
    if (row.mv === null) { previous = undefined; continue; }
    const x = last === first ? 160 : 3 + 314 * (row.at - first) / (last - first);
    const y = max === min ? 38 : 72 - 68 * (row.mv - min) / (max - min);
    if (!previous || row.at < previous.at || row.at - previous.at > 2 * BATTERY_HISTORY_INTERVAL || powerMeasurementChanged(previous,row)) {
      line = [];
      lines.push(line);
    }
    points.push({x, y});
    line.push(`${x},${y}`);
    previous = row;
  }
  return {points, lines: lines.filter(group => group.length > 1).map(group => group.join(' ')), min, max,
    startAt: first, endAt: last};
}

