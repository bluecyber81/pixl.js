// PXOC counts only old records successfully copied during the last two accepted
// staged VFS commits. Serial numbers match the independent PXSG timing ring.
const uint32 = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
export const supportsGroupCopyProfile = version => ['2.22.0-DE4.4-t17', '2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(version);

export function normalizeGroupCopyProfile(value) {
  if (value?.schemaVersion !== 1 || ![0, 1].includes(value.activeMode) ||
      !uint32(value.sequence) || !Array.isArray(value.samples) || value.samples.length > 2 ||
      (value.samples.length < 2 && value.sequence !== value.samples.length)) return null;
  const samples = [];
  for (const [index, row] of value.samples.entries()) {
    const serial = (value.sequence - value.samples.length + index + 1) >>> 0;
    if (row?.serial !== serial || ![0, 1].includes(row.mode) ||
        typeof row.earlyNewShard !== 'boolean' ||
        !['oldRecords', 'oldFiles', 'oldPayloadBytes', 'shardsBefore', 'shardsAfter'].every(key => uint32(row[key])) ||
        row.shardsAfter < 1 || row.shardsAfter > 64 || row.shardsAfter < row.shardsBefore ||
        row.shardsAfter > row.shardsBefore + 1 || row.oldFiles > row.oldRecords ||
        row.oldRecords > 384 || row.oldPayloadBytes > 2097152 ||
        (!row.oldFiles && row.oldPayloadBytes) || (!row.shardsBefore && row.oldRecords) ||
        (row.earlyNewShard && (!row.mode || row.oldRecords || row.shardsAfter !== row.shardsBefore + 1))) return null;
    samples.push({serial, mode:row.mode, oldRecords:row.oldRecords, oldFiles:row.oldFiles,
      oldPayloadBytes:row.oldPayloadBytes, shardsBefore:row.shardsBefore,
      shardsAfter:row.shardsAfter, earlyNewShard:row.earlyNewShard});
  }
  return {schemaVersion:1, activeMode:value.activeMode, sequence:value.sequence, samples};
}

export function parseGroupCopyProfile(raw) {
  const bytes = ArrayBuffer.isView(raw) ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
    : raw instanceof ArrayBuffer ? new Uint8Array(raw) : null;
  if (bytes?.length !== 44 || ![80, 88, 79, 67, 1, 44].every((v, i) => bytes[i] === v) ||
      bytes[6] > 1 || bytes[7] !== 0) throw new Error('Invalid PXOC header');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const word = at => view.getUint32(at, true);
  const sequence = word(8);
  const samples = [];
  for (let age = 1; age >= 0; --age) {
    const serial = (sequence - age) >>> 0;
    const offset = 12 + 16 * ((serial - 1) & 1);
    const flags = word(offset);
    const oldRecords = word(offset + 4), oldFiles = word(offset + 8), oldPayloadBytes = word(offset + 12);
    if (!(flags || oldRecords || oldFiles || oldPayloadBytes)) continue;
    const mode = flags & 1, earlyNewShard = Boolean(flags & 2);
    const shardsBefore = (flags >>> 8) & 255, shardsAfter = (flags >>> 16) & 255;
    if (flags & 0xff0000fc) throw new Error('Invalid PXOC sample');
    samples.push({serial, mode, oldRecords, oldFiles, oldPayloadBytes, shardsBefore, shardsAfter, earlyNewShard});
  }
  const profile = normalizeGroupCopyProfile({schemaVersion:1, activeMode:bytes[6], sequence, samples});
  if (!profile) throw new Error('Invalid or incomplete PXOC ring');
  return profile;
}
