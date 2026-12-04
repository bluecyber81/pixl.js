// Bounded, path-free telemetry. No BLE access, wall-clock subtraction, free-space
// caching or device identity belongs here. Durations come only from the actual
// transport's monotonic clock; microseconds are a storage unit, not a precision
// guarantee. Missing clock samples remain missing.
export const DRIVE_SPACE_CALLERS=['driveList','deviceInfo','diagnosticSnapshot','uploadPreflight','transferPreflight','other'];
export const COMMAND_OUTCOMES=['success','deviceStatus','localFailure'];
export const COMMAND_TIMING_FIELDS=['count','notStarted','multiStep','protocolReplyCommands','queueSamples','queueUs',
  'singleReplySamples','singleReplyUs','transactionReplySamples','transactionReplyUs','totalSamples','totalUs'];
const uint=(value,max=0xffffffff)=>Number.isSafeInteger(value)&&value>=0&&value<=max;

export function normalizeDriveSpaceObservations(value) {
  if(!value||value.schemaVersion!==1||value.scope!=='browser-drive-requests-since-connection')return null;
  const byCaller={};
  for(const caller of DRIVE_SPACE_CALLERS) {
    const bucket=value.byCaller?.[caller];
    if(!bucket||!['requested','succeeded','failed'].every(key=>uint(bucket[key],Number.MAX_SAFE_INTEGER))||
      bucket.succeeded>bucket.requested||bucket.failed>bucket.requested-bucket.succeeded)return null;
    byCaller[caller]={requested:bucket.requested,succeeded:bucket.succeeded,failed:bucket.failed};
  }
  return {schemaVersion:1,scope:value.scope,byCaller};
}

function normalizeTimingBucket(value) {
  if(!value||!COMMAND_TIMING_FIELDS.every(key=>uint(value[key],key.endsWith('Us')?Number.MAX_SAFE_INTEGER:0xffffffff)))return null;
  const result=Object.fromEntries(COMMAND_TIMING_FIELDS.map(key=>[key,value[key]]));
  if(result.notStarted>result.count||result.multiStep>result.count||result.protocolReplyCommands>result.count||
    result.queueSamples>result.count-result.notStarted||result.totalSamples>result.count||
    result.singleReplySamples+result.transactionReplySamples>result.count-result.notStarted||
    result.singleReplySamples>result.count-Math.max(result.multiStep,result.protocolReplyCommands)||
    result.transactionReplySamples>Math.min(result.count,result.multiStep+result.protocolReplyCommands))return null;
  for(const metric of ['queue','singleReply','transactionReply','total'])
    if(result[metric+'Us']>Math.min(Number.MAX_SAFE_INTEGER,result[metric+'Samples']*86400000000))return null;
  return result;
}

function normalizeOpcodeList(value) {
  if(!Array.isArray(value)||value.length>256)return null;
  const seen=new Set(),result=[];
  for(const entry of value) {
    if(!entry||!uint(entry.opcode,255)||seen.has(entry.opcode))return null;
    seen.add(entry.opcode);
    const clean={opcode:entry.opcode};
    for(const outcome of COMMAND_OUTCOMES) {
      clean[outcome]=normalizeTimingBucket(entry[outcome]);
      if(!clean[outcome]||outcome!=='localFailure'&&clean[outcome].notStarted!==0)return null;
    }
    result.push(clean);
  }
  return result.sort((a,b)=>a.opcode-b.opcode);
}

export function normalizeCommandObservations(value) {
  if(!value||value.schemaVersion!==1||value.scope!=='settled-browser-commands-since-connection'||
    !['active','closed'].includes(value.state)||typeof value.saturated!=='boolean'||
    !(uint(value.generation,Number.MAX_SAFE_INTEGER)&&value.generation>0||value.generation===null&&value.saturated)||
    value.clock!=='performance.now-or-unavailable'||value.timeUnit!=='microseconds'||!uint(value.pendingCommands))return null;
  const opcodes=normalizeOpcodeList(value.opcodes);
  if(!opcodes)return null;
  return {schemaVersion:1,scope:value.scope,generation:value.generation,state:value.state,saturated:value.saturated,
    clock:value.clock,timeUnit:value.timeUnit,pendingCommands:value.pendingCommands,opcodes};
}

export function normalizeFolderTransferTelemetry(value) {
  if(!value||value.schemaVersion!==1||value.scope!=='folder-execution-transport-delta'||
    !uint(value.generation,Number.MAX_SAFE_INTEGER)||value.generation===0||
    value.clock!=='performance.now-or-unavailable'||value.timeUnit!=='microseconds')return null;
  const commands=value.commands===null?null:normalizeOpcodeList(value.commands);
  const driveSpace=value.driveSpace===null?null:normalizeDriveSpaceObservations({schemaVersion:1,
    scope:'browser-drive-requests-since-connection',byCaller:value.driveSpace?.byCaller});
  if(value.commands!==null&&!commands||value.driveSpace!==null&&(!driveSpace||value.driveSpace.scope!=='browser-drive-requests-in-folder-execution'))return null;
  return {schemaVersion:1,scope:value.scope,generation:value.generation,clock:value.clock,timeUnit:value.timeUnit,
    commands,driveSpace:driveSpace?{scope:'browser-drive-requests-in-folder-execution',byCaller:driveSpace.byCaller}:null};
}

export function folderTransferTelemetryDelta(before,after) {
  const a=normalizeCommandObservations(before?.commandObservations),b=normalizeCommandObservations(after?.commandObservations);
  // Quiet boundaries prevent a command queued before the execution window from
  // being attributed to it. A disconnect/reset makes the entire delta unknown.
  if(!a||!b||a.state!=='active'||b.state!=='active'||a.saturated||b.saturated||a.generation!==b.generation||
    a.generation!==before.observationGeneration||b.generation!==after.observationGeneration||a.pendingCommands||b.pendingCommands)return null;
  const left=new Map(a.opcodes.map(entry=>[entry.opcode,entry]));
  let commands=[];
  for(const entry of b.opcodes) {
    const prior=left.get(entry.opcode),delta={opcode:entry.opcode};left.delete(entry.opcode);
    for(const outcome of COMMAND_OUTCOMES) {
      delta[outcome]={};
      for(const field of COMMAND_TIMING_FIELDS) {
        const old=prior?.[outcome][field]??0;
        if(entry[outcome][field]<old)return null;
        delta[outcome][field]=entry[outcome][field]-old;
      }
    }
    if(COMMAND_OUTCOMES.some(key=>delta[key].count))commands.push(delta);
  }
  if(left.size)return null;
  commands=normalizeOpcodeList(commands);
  const driveBefore=normalizeDriveSpaceObservations(before.driveSpaceObservations),driveAfter=normalizeDriveSpaceObservations(after.driveSpaceObservations);
  let driveSpace=null;
  if(driveBefore&&driveAfter) {
    const byCaller={};let valid=true;
    for(const caller of DRIVE_SPACE_CALLERS) {
      byCaller[caller]={};
      for(const field of ['requested','succeeded','failed']) {
        const old=driveBefore.byCaller[caller][field],current=driveAfter.byCaller[caller][field];
        // A capped counter cannot prove a delta, even when both ends are equal.
        if(current<old||current===Number.MAX_SAFE_INTEGER)valid=false;
        byCaller[caller][field]=current-old;
      }
    }
    if(valid&&normalizeDriveSpaceObservations({schemaVersion:1,scope:'browser-drive-requests-since-connection',byCaller}))
      driveSpace={scope:'browser-drive-requests-in-folder-execution',byCaller};
  }
  return normalizeFolderTransferTelemetry({schemaVersion:1,scope:'folder-execution-transport-delta',generation:b.generation,
    clock:b.clock,timeUnit:b.timeUnit,commands,driveSpace});
}
