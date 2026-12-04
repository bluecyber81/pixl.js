// Read-only comparison: attempted adapter calls, not physical BLE frames.
const fields = ['readDirectory','readFile','readFileDigest','readFileDigestsBatch','readCreateRevision'];
const uint = (n,max=0xffffffff) => Number.isSafeInteger(n) && n>=0 && n<=max;
export function instrumentComparison(adapters) {
  const calls=Object.fromEntries(fields.map(k=>[k,0]));
  let batchMembers=0;
  const wrapped={...adapters};
  for(const k of fields) if(typeof adapters[k]==='function') wrapped[k]=(...args)=>{
    ++calls[k];
    if(k==='readFileDigestsBatch' && Array.isArray(args[0])) batchMembers+=args[0].length;
    return adapters[k](...args);
  };
  return {adapters:wrapped, snapshot:()=>({...calls,batchMembers})};
}
export function normalizeComparisonObservation(v) {
  if(!v || v.schemaVersion!==1 || !['selection','full'].includes(v.mode) || !uint(v.elapsedMs,86400000) ||
    !uint(v.files,4096) || v.files===0 || !v.operations || ![...fields,'batchMembers'].every(k=>uint(v.operations[k]))) return null;
  const operations=Object.fromEntries([...fields,'batchMembers'].map(k=>[k,v.operations[k]]));
  return {schemaVersion:1,scope:'completed-read-only-comparison',mode:v.mode,elapsedMs:v.elapsedMs,files:v.files,operations};
}
