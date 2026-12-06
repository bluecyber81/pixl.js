import { LCD_Z21_COUNTERS, OLED_PARITY_VERSION, OLED_TEST5_VERSION, OLED_TEST6_VERSION, OLED_TEST7_VERSION, OLED_TEST8_VERSION } from './hardware-profile.js';

// PXBI is a firmware declaration; it does not hash the running application.
export const LCD_BUILD_DIAGNOSTICS_VERSION = '2.22.0-DE3.89';
export function buildDiagnosticBoard(version) {
  if (LCD_Z21_COUNTERS[version] >= 657) return 'LCD';
  if (version === OLED_PARITY_VERSION || version === OLED_TEST5_VERSION || version === OLED_TEST6_VERSION || version === OLED_TEST7_VERSION || version === OLED_TEST8_VERSION) return 'OLED';
  return null;
}
const kinds = ['none', 'nordic-sdk', 'hardfault', 'libc-exit'];
function validSourceId(id) {
  return typeof id === 'string' && /^[0-9a-f]{64}$/.test(id);
}
export function normalizeBuildDiagnostics(value, expectedBoard) {
  if (![1,2].includes(value?.schemaVersion) || !['LCD','OLED'].includes(value.board) || (expectedBoard && value.board !== expectedBoard) || !validSourceId(value.sourceId)) return null;
  const fault = value.previousFault;
  if (fault === null) return {schemaVersion:value.schemaVersion, board:value.board, sourceId:value.sourceId, previousFault:null};
  if (!fault || !kinds.slice(1).includes(fault.kind)) return null;
  if (fault.kind === 'nordic-sdk') {
    if (!Number.isInteger(fault.sdkId) || fault.sdkId < 0 || fault.sdkId > 0xffffffff ||
        !(fault.pc === null || (Number.isInteger(fault.pc) && fault.pc > 0 && fault.pc < 0x80000))) return null;
  } else if (fault.pc !== null || fault.sdkId !== null) return null;
  const registers=value.schemaVersion===2?fault.registers:null;
  if(value.schemaVersion===2&&(!registers||!['cfsr','hfsr'].every(k=>Number.isInteger(registers[k])&&registers[k]>=0&&registers[k]<=0xffffffff)))return null;
  return {schemaVersion:value.schemaVersion, board:value.board, sourceId:value.sourceId,
    previousFault:{kind:fault.kind, sdkId:fault.sdkId, pc:fault.pc,...(registers?{registers:{cfsr:registers.cfsr,hfsr:registers.hfsr}}:{})}};
}
export function parseBuildDiagnostics(payload, expectedBoard) {
  const b = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
  const invalid = () => Object.assign(new Error('Invalid build/fault reply'), {code:'RESPONSE_INVALID'});
  if (![80,88].includes(b.byteLength) || String.fromCharCode(...b.subarray(0,4)) !== 'PXBI' || ![1,2].includes(b[4]) ||
      b.byteLength!==(b[4]===2?88:80) || b[5] !== b.byteLength || ![1,2].includes(b[6]) || b[7] >= kinds.length) throw invalid();
  const words = new DataView(b.buffer,b.byteOffset,b.byteLength);
  const sdkId = words.getUint32(72,true), pc = words.getUint32(76,true);
  if (b[7] !== 1 && (sdkId || pc)) throw invalid();
  const registers=b[4]===2?{cfsr:words.getUint32(80,true),hfsr:words.getUint32(84,true)}:null;
  if(b[7]===0&&registers&&(registers.cfsr||registers.hfsr))throw invalid();
  const result = normalizeBuildDiagnostics({schemaVersion:b[4], board:b[6] === 1 ? 'LCD' : 'OLED', sourceId:String.fromCharCode(...b.subarray(8,72)),
    previousFault:b[7] === 0 ? null : {kind:kinds[b[7]], sdkId:b[7] === 1 ? sdkId : null, pc:pc || null,...(registers?{registers}:{})}}, expectedBoard);
  if (!result) throw invalid();
  return result;
}
