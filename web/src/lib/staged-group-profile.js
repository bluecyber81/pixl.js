// PXSG is private and read-only. Frequencies are supplied by the device.
const fields = ['members', 'totalTicks', 'preflightTicks', 'validationAndPlanTicks',
  'rebuildTicks', 'manifestPublishTicks', 'shardSyncTicks', 'manifestSyncTicks'];
const scope = 'latest-successful-staged-vfs-commits';
const uint32 = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
export const supportsStagedGroupProfile = version => ['2.22.0-DE4.4-t16', '2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(version);

export function normalizeStagedGroupProfile(value) {
  if (value?.schemaVersion !== 1 || value.scope !== scope || !uint32(value.ticksPerSecond) ||
      value.ticksPerSecond === 0 || !uint32(value.sequence) || !Array.isArray(value.samples) ||
      value.samples.length > 2 || (value.samples.length < 2 && value.samples.length !== value.sequence)) return null;
  const {ticksPerSecond,sequence} = value;
  const samples = [];
  for (const [i,row] of value.samples.entries()) {
    const serial = (sequence - value.samples.length + i + 1) >>> 0;
    if (row?.serial !== serial || !fields.every(k => uint32(row[k])) || !row.members || row.members > 8) return null;
    const afterPublishTicks = row.totalTicks - row.preflightTicks - row.validationAndPlanTicks -
      row.rebuildTicks - row.manifestPublishTicks;
    if (afterPublishTicks < 0 || row.shardSyncTicks + row.manifestSyncTicks > row.totalTicks) return null;
    samples.push({serial,...Object.fromEntries(fields.map(k => [k,row[k]])),afterPublishTicks});
  }
  return {schemaVersion:1,scope,ticksPerSecond,sequence,samples};
}

export function parseStagedGroupProfile(raw) {
  const u8 = raw instanceof ArrayBuffer ? new Uint8Array(raw)
    : ArrayBuffer.isView(raw) ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength) : null;
  const header = [0x50, 0x58, 0x53, 0x47, 1, 80, 0, 0];
  if (u8?.length !== 80 || header.some((byte, i) => byte !== u8[i])) {
    throw new Error('Invalid PXSG header');
  }
  const data = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const word = at => data.getUint32(at, true);
  const ticksPerSecond = word(8);
  const sequence = word(12);
  if (!ticksPerSecond) throw new Error('Invalid PXSG tick frequency');
  const samples = [];
  for (let age = 1; age >= 0; age--) {
    const serial = (sequence - age) >>> 0;
    const base = 16 + 32 * ((serial - 1) & 1);
    const row = Object.fromEntries(fields.map((key, i) => [key, word(base + 4*i)]));
    if (!row.members) {
      if (Object.values(row).some(Boolean)) throw new Error('Invalid empty PXSG record');
      continue;
    }
    samples.push({serial,...row});
  }
  const profile = normalizeStagedGroupProfile({schemaVersion:1,scope,ticksPerSecond,sequence,samples});
  if (!profile) throw new Error('Invalid PXSG sample or sequence');
  return profile;
}
