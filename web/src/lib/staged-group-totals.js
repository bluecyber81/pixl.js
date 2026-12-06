export const supportsStagedGroupTotals = version => ['2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(version);
export const STAGED_TOTAL_KEYS = Object.freeze(['groups','files','total','preflight','plan','rebuild',
  'publish','shardSync','manifestSync','cleanup','oldEntries','oldFiles','oldBytes']);
const LIMIT = 0xffffffff;
const uint = (v, max = LIMIT) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const consistent = v => v.groups <= v.files && v.files <= v.groups*8 &&
  v.oldFiles <= v.oldEntries && (v.oldFiles || !v.oldBytes) &&
  v.shardSync <= v.rebuild && v.manifestSync <= v.publish &&
  v.preflight + v.plan + v.rebuild + v.publish + v.cleanup === v.total &&
  (v.groups || STAGED_TOTAL_KEYS.every(k => v[k] === 0));

export function parseStagedGroupTotals(bytes) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength !== 68) throw new Error('Invalid PXGT length');
  const v=new DataView(bytes);
  if (v.getUint32(0)!==0x50584754 || v.getUint32(4)!==0x01440000) throw new Error('Invalid PXGT header');
  const timerHz=v.getUint32(8,true), session=v.getUint32(12,true);
  const counters=Object.fromEntries(STAGED_TOTAL_KEYS.map((key,i)=>[key,v.getUint32(16+i*4,true)]));
  if (timerHz!==16384 || (session===0 && counters.groups!==0) ||
      (!STAGED_TOTAL_KEYS.some(k=>counters[k]===LIMIT) && !consistent(counters))) throw new Error('Invalid PXGT counters');
  return {timerHz,session,counters};
}

export function normalizeStagedGroupDelta(value) {
  if (value?.schemaVersion!==1 || value?.scope!=='confirmed-staging-groups' || value.timerHz!==16384) return null;
  if (!STAGED_TOTAL_KEYS.every(k=>uint(value.counters?.[k],LIMIT-1))) return null;
  const counters=Object.fromEntries(STAGED_TOTAL_KEYS.map(k=>[k,value.counters[k]]));
  return consistent(counters) ? {schemaVersion:1,scope:value.scope,timerHz:value.timerHz,counters} : null;
}

export function diffStagedGroupTotals(before,after, groups, files) {
  if (!before || !after || !uint(groups) || !uint(files) ||
      !uint(before.session,LIMIT-1) || before.session===0 || before.session!==after.session ||
      before.timerHz!==16384 || before.timerHz!==after.timerHz) return null;
  const valid = value=>STAGED_TOTAL_KEYS.every(k=>uint(value.counters?.[k],LIMIT-1)) && consistent(value.counters);
  if (!valid(before) || !valid(after)) return null;
  const counters=Object.fromEntries(STAGED_TOTAL_KEYS.map(k=>[k,after.counters[k]-before.counters[k]]));
  if (counters.groups!==groups || counters.files!==files) return null;
  return normalizeStagedGroupDelta({schemaVersion:1,scope:'confirmed-staging-groups',timerHz:before.timerHz,counters});
}
