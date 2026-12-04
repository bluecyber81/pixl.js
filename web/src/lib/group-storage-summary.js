import {normalizeGroupCopyProfile} from './group-copy-profile.js';
import {normalizeStagedGroupProfile} from './staged-group-profile.js';

// Both bounded rings are read sequentially. Do not silently join records from
// different commits. This summarizes cached groups, never an entire upload.
export function summarizeGroupStorage(copyValue, timingValue) {
  const copy = normalizeGroupCopyProfile(copyValue);
  if (!copy) return null;
  const timing = normalizeStagedGroupProfile(timingValue);
  const matched = timing && copy.sequence === timing.sequence &&
    copy.samples.length === timing.samples.length &&
    copy.samples.every((row, index) => row.serial === timing.samples[index].serial);
  const timingState = !copy.samples.length ? 'empty' : matched ? 'matched'
    : timing ? 'changed' : 'unavailable';
  return {
    schemaVersion:1, scope:'latest-successful-staged-groups',
    sequence:copy.sequence, activeMode:copy.activeMode, timingState,
    oldRecords:copy.samples.reduce((sum, row) => sum + row.oldRecords, 0),
    oldFiles:copy.samples.reduce((sum, row) => sum + row.oldFiles, 0),
    oldPayloadBytes:copy.samples.reduce((sum, row) => sum + row.oldPayloadBytes, 0),
    earlyShardChanges:copy.samples.filter(row => row.earlyNewShard).length,
    deviceMilliseconds:timingState === 'matched'
      ? timing.samples.reduce((sum, row) => sum + row.totalTicks, 0) * 1000 / timing.ticksPerSecond : null,
    samples:copy.samples.map((row, index) => ({...row,
      members:matched ? timing.samples[index].members : null,
      deviceMilliseconds:matched ? timing.samples[index].totalTicks * 1000 / timing.ticksPerSecond : null})),
  };
}
