import {normalizeStartupDiagnostics} from './startup-diagnostics.js';

// Startup/mount telemetry and the later space query are independent measurements.
export function startupOverview(input, space) {
  const info=normalizeStartupDiagnostics(input);
  if (!info) return null;
  const times=info.elapsedMilliseconds, mount=info.mount;
  const occupancy=Number.isSafeInteger(space?.total) && space.total>0 &&
      Number.isSafeInteger(space.free) && space.free>=0 && space.free<=space.total ?
    {usedBytes:space.total-space.free,totalBytes:space.total,percent:Math.round((space.total-space.free)/space.total*100),
      scope:'later-drive-observation'} : null;
  return {scope:'startup-and-last-mount', startupMilliseconds:times[5],
    firstDispatchMilliseconds:times[4]===null || times[5]===null ? null : times[5]-times[4],
    mountScanMilliseconds:mount?.scanMilliseconds??null, readBytes:mount?.physicalReadBytes??null,
    readAttempts:mount?.physicalReadAttempts??null, occupancy};
}
