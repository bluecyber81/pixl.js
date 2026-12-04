const uint=(n,max=0xffffffff)=>Number.isInteger(n)&&n>=0&&n<=max
export function normalizeVfsOperation(value) {
  if(value?.schemaVersion!==1||value.scope!=='last-instrumented-vfs-request-and-error'||!uint(value.sessionGeneration)||!uint(value.operationCount)||typeof value.countersSaturated!=='boolean')return null
  const last=value.lastOperation,error=value.lastError
  if(last!==null&&(!last||!uint(last.opcode,255)||last.opcode===0||!uint(last.ordinal)||last.ordinal===0||last.ordinal!==value.operationCount))return null
  if(error!==null){
    if(!error||!Number.isInteger(error.code)||error.code>=0||error.code< -2147483648||!uint(error.opcode,255)||typeof error.bound!=='boolean')return null
    if(error.bound?(!error.opcode||!uint(error.sessionGeneration)||!error.sessionGeneration||!uint(error.operation)||!error.operation||!uint(error.requestChunk,65535)):(error.sessionGeneration!==null||error.operation!==null||error.requestChunk!==null))return null
  }
  return {schemaVersion:1,scope:value.scope,sessionGeneration:value.sessionGeneration,operationCount:value.operationCount,countersSaturated:value.countersSaturated,
    lastOperation:last?{opcode:last.opcode,ordinal:last.ordinal}:null,lastError:error?{code:error.code,opcode:error.opcode,bound:error.bound,sessionGeneration:error.sessionGeneration,operation:error.operation,requestChunk:error.requestChunk,
      belongsToCurrentSession:error.bound?error.sessionGeneration===value.sessionGeneration:null}:null}
}
export function parseVfsOperation(payload) {
  const b=payload instanceof Uint8Array?payload:new Uint8Array(payload),invalid=()=>Object.assign(Error('Invalid PXVO diagnostic'),{code:'RESPONSE_INVALID'})
  if(b.length!==32||String.fromCharCode(...b.subarray(0,4))!=='PXVO'||b[4]!==1||b[5]!==32||b[6]>15||b[31]!==0)throw invalid()
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),request=!!(b[6]&1),hasError=!!(b[6]&2),bound=!!(b[6]&4)
  if((bound&&!hasError)||(!request&&(b[7]||v.getUint32(12,true)))||(!hasError&&b.subarray(16,31).some(Boolean))||(!bound&&(v.getUint32(16,true)||v.getUint32(20,true)||v.getUint16(28,true))))throw invalid()
  const result=normalizeVfsOperation({schemaVersion:1,scope:'last-instrumented-vfs-request-and-error',sessionGeneration:v.getUint32(8,true),operationCount:v.getUint32(12,true),countersSaturated:!!(b[6]&8),
    lastOperation:request?{opcode:b[7],ordinal:v.getUint32(12,true)}:null,
    lastError:hasError?{code:v.getInt32(24,true),opcode:b[30],bound,sessionGeneration:bound?v.getUint32(16,true):null,operation:bound?v.getUint32(20,true):null,requestChunk:bound?v.getUint16(28,true):null}:null})
  if(!result)throw invalid();return result
}
