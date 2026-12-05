// Fixed-cardinality counters. Detail records, including dropped records, do not own these sums.
const MAX_COUNT = 0xffffffff;
const MAX_INTERVAL = 86400000;
const row = () => ({count:0, closed:0, measured:0, sumMs:0, longestMs:null});
const increment = (value, delta = 1) => Math.min(MAX_COUNT, value + delta);
const uint = (v, max = MAX_COUNT) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const rounded = n => Math.round(n * 1000) / 1000;
const duration = (v,max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;

export function createUploadPhaseTotals(kinds, checkpoints) {
  const phases = Object.fromEntries(kinds.map(kind => [kind,row()]));
  const operations = Object.fromEntries(['file-close','directory-publish'].map(kind => [kind,row()]));
  const counts = Object.fromEntries(checkpoints.map(kind => [kind,0]));
  const start = target => { target.count = increment(target.count); };
  const end = (target,time) => {
    target.closed = increment(target.closed);
    if (time?.state !== 'available') return;
    target.measured = increment(target.measured);
    target.sumMs += time.milliseconds;
    target.longestMs = Math.max(target.longestMs ?? 0,time.milliseconds);
  };
  return {
    phaseStarted(kind) { start(phases[kind]); },
    phaseEnded(kind,time) { end(phases[kind],time); },
    acceptedOperation(kind,time) { if (Object.hasOwn(operations,kind)) { start(operations[kind]); end(operations[kind],time); } },
    checkpoint(kind, files) {
      // The UI reports filesDone for the full selection. Receipts report only the files in that event.
      counts[kind] = kind === 'ui-assigned' ? Math.max(counts[kind], files) : increment(counts[kind], files);
    },
    snapshot() {
      const copy = rows => Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,{...v,sumMs:rounded(v.sumMs)}]));
      return {schemaVersion:1,phases:copy(phases),operations:copy(operations),checkpoints:{...counts}};
    }
  };
}

export function normalizeUploadPhaseTotals(value,kinds,checkpoints) {
  if (value?.schemaVersion !== 1) return null;
  const readRows = (input,keys) => Object.fromEntries(keys.map(kind=>{
    const v=input?.[kind];
    if (!v || !uint(v.count) || !uint(v.closed,v.count) || !uint(v.measured,v.closed) ||
        !duration(v.sumMs,Math.min(Number.MAX_SAFE_INTEGER/1000,v.measured*MAX_INTERVAL)) ||
        (v.measured ? !duration(v.longestMs,MAX_INTERVAL) || v.longestMs>v.sumMs : v.longestMs!==null || v.sumMs!==0)) throw new Error();
    return [kind,{count:v.count,closed:v.closed,measured:v.measured,sumMs:rounded(v.sumMs),longestMs:v.longestMs}];
  }));
  try {
    const phases=readRows(value.phases,kinds),operations=readRows(value.operations,['file-close','directory-publish']);
    if (Object.values(operations).some(v=>v.closed!==v.count)) return null;
    const counts=Object.fromEntries(checkpoints.map(kind=>{
      const files=value.checkpoints?.[kind]; if (!uint(files)) throw new Error(); return [kind,files];
    }));
    return {schemaVersion:1,phases,operations,checkpoints:counts};
  } catch { return null; }
}
