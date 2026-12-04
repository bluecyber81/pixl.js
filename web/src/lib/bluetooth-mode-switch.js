export const lcdBluetoothModes = ['files', 'remote', 'stream']

export function nextModeStep(current, target, blocked, remoteFileHandoff) {
  if (!lcdBluetoothModes.includes(target)) return 'choose'
  if (blocked) return 'blocked'
  if (current === target) return 'show'
  if (!current) return 'prepare'
  if (current === 'remote' && target === 'files' && remoteFileHandoff) return 'handoff'
  return 'release'
}

export function fileTransportBusy(state) {
  return !!state && (state.activeCommand != null || state.queuedCommands > 0 ||
    state.fileTransferActive || state.queuedFileTransfers > 0)
}
