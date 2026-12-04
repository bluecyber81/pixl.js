// Display only provenance actually present in the static package reference.
// Local commits are never promoted to GitHub links by inference.
const commit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) ? value : null;
export function firmwareSourceRows(reference, de = true) {
  if (!reference || typeof reference !== 'object') return [];
  const rows = [];
  if (commit(reference.sourceCommit) && reference.sourceCommitScope === 'historical-local-build')
    rows.push({label: de ? 'Historischer lokaler Buildcommit' : 'Historical local build commit', value: reference.sourceCommit, url: null});
  if (commit(reference.restoredSourceCommit) && reference.restoredSourceCommitScope === 'local-production-restoration')
    rows.push({label: de ? 'Lokale Wiederherstellung' : 'Local source restoration', value: reference.restoredSourceCommit, url: null});
  if (commit(reference.localSourceCommit) && reference.localSourceCommitScope === 'local-source-checkpoint')
    rows.push({label: de ? 'Lokale Quellsicherung' : 'Local source checkpoint', value:reference.localSourceCommit, url:null});
  const publicCommit = commit(reference.publicSourceCommit);
  const publicUrl = publicCommit && `https://github.com/bluecyber81/pixl.js/commit/${publicCommit}`;
  if (publicUrl && reference.publicSourceUrl === publicUrl)
    rows.push({label: de ? 'Öffentliche Produktionsquelle' : 'Public production source', value: publicCommit, url: publicUrl});
  return rows;
}

export function firmwareOwnerEvidenceText(reference, de = true) {
  if (!reference || typeof reference !== 'object') return null;
  const version = typeof reference.firmwareVersion === 'string' ? reference.firmwareVersion : '';
  const counter = Number.isSafeInteger(reference.applicationCounter) ? reference.applicationCounter : null;
  if (!version || counter === null) return null;
  const name = `${version} / App${counter}`;
  const evidence = reference.hardwareEvidence;
  if (evidence?.startupDiagnostics && evidence.startupDiagnostics.firmwareSourceId !== reference.sourceId) return null;
  if (reference.hardwareAcceptance === 'owner-reported-recovery-and-normal-diagnostics-on-one-lcd') {
    const modes = evidence?.modeDiagnostics;
    const snapshots = modes?.snapshots;
    const validSnapshot = (snapshot, recovery) => snapshot &&
      snapshot.mode === (recovery ? 'recovery' : 'normal') &&
      snapshot.firmwareVersion === version && snapshot.applicationCounter === counter &&
      snapshot.firmwareSourceId === reference.sourceId &&
      snapshot.webVersion === '3.69.0-beta.18' &&
      snapshot.webSourceId === '76a294dbcecce7f96fada90448c34b2cbf5e7fa9eb19f91bfa7a49b8a26a568e' &&
      snapshot.sourceExportSha256 === (recovery
        ? '77d2127ff078999e2bc1c2fb6f7ade572f4579ce1b29699adf8c5c5b4f6313e0'
        : '8ce6c6a6f258780ade624d544615b1584654794cd6a8a6817a3ae75c063a805a') &&
      snapshot.recoveryActive === recovery && snapshot.flashWriteLocked === recovery &&
      snapshot.retainedAcrossReset === recovery && snapshot.mounted === true &&
      snapshot.availableDiagnosticSections === 12 && snapshot.zeroReportedRuntimeErrors === true;
    if (reference.board !== 'LCD' || counter !== 705 || version !== '2.22.0-DE4.4-t11' ||
        reference.sourceId !== 'd0607ca38e1f45b3305b29b2f1b0530ceebb63688672f396ef27096d9ff285f1' ||
        evidence?.schemaVersion !== 1 || evidence.date !== '2026-12-01' ||
        evidence.scope !== 'one-owner-lcd' || evidence.fullAcceptance !== false ||
        evidence.startupDiagnostics?.status !== 'owner-export-confirmed' || !validSnapshot(evidence.startupDiagnostics, false) ||
        modes?.status !== 'two-owner-exports-audited' || modes.scope !== 'recovery-then-normal-diagnostics' ||
        !Array.isArray(snapshots) || snapshots.length !== 2 ||
        !validSnapshot(snapshots[0], true) || !validSnapshot(snapshots[1], false) ||
        modes.exactUserButtonSequenceRecorded !== false || modes.bluetoothOffOnRecorded !== false ||
        modes.backupRecorded !== false || modes.flashProgramEraseCounterExported !== false ||
        modes.byteIdenticalStorageImageMeasured !== false ||
        evidence.nfc?.status !== 'not-reported-for-this-build' ||
        evidence.fileTransferForThisBuild !== 'not-exercised-in-these-exports' ||
        evidence.recoveryForThisBuild !== 'active-with-reported-flash-lock-exported' ||
        evidence.normalModeAfterRecovery !== 'owner-export-confirmed' ||
        evidence.sleepWakeForThisBuild !== 'not-individually-reported' ||
        evidence.deviceApplicationHashMeasured !== false || evidence.uniquePhysicalDeviceIdExported !== false) return null;
    return de
      ? `${evidence.date}: Zwei Besitzerexporte mit beta.18 bestätigen ${name} auf einem LCD: zuerst Recovery mit gemeldeter Flash-Schreibsperre und eingehängtem Speicher, danach den Normalmodus. Die konkrete Tastenfolge, Bluetooth aus/ein, Datei-Backup, Schlafen/Aufwachen, Upload/Fortsetzen und NFC sind darin nicht einzeln belegt. Kein gemessener Geräte-BIN-Hash, kein Abbildvergleich und keine vollständige Hardwareabnahme.`
      : `${evidence.date}: Two owner exports with beta.18 confirm ${name} on one LCD: first Recovery with a reported flash write lock and mounted storage, then normal mode. The exact button sequence, Bluetooth off/on, file backup, sleep/wake, upload/resume and NFC are not individually established by these exports. No device BIN hash or storage-image comparison was measured; this is not full hardware acceptance.`;
  }
  const transfer = evidence?.fileTransfer;
  const transferValid = evidence?.scope === 'one-owner-lcd' && evidence.fullAcceptance === false &&
    transfer?.status === 'owner-reported-single-run' && transfer.scope === 'separate-windows-chrome-beta11-single-file-comparison' &&
    transfer.applicationCounter === counter && transfer.firmwareVersion === version && transfer.webVersion === '3.69.0-beta.11' &&
    transfer.sampleCount === 1 && transfer.files === 13 && transfer.payloadBytes === 8528 && transfer.sha256Matches === 13 &&
    transfer.reportedGroups === 0 && transfer.recoveryActive === false && transfer.rawArchiveOpenedHere === false &&
    Number.isSafeInteger(transfer.uploadMilliseconds) && transfer.uploadMilliseconds > 0 && transfer.uploadMilliseconds <= 86400000;
  const seconds = transferValid ? (transfer.uploadMilliseconds / 1000).toFixed(3) : null;
  const transferText = !transferValid ? '' : de
    ? `Separater Besitzerbericht für App${counter} mit Windows Chrome/beta.11: ein Einzeldatei-Lauf mit 13 Dateien/8528 Byte in ${seconds.replace('.', ',')} s, null Gruppen und 13/13 passenden SHA-256. Die Rohdatei wurde hier nicht geöffnet; dies ist keine Gruppen- oder beta.16-Messung.`
    : `Separate owner report for App${counter} with Windows Chrome/beta.11: one single-file run, 13 files/8528 bytes in ${seconds} s, zero groups and 13/13 matching SHA-256 hashes. The raw file was not opened here; this is not a group or beta.16 measurement.`;
  const normal = evidence?.normalTransfers;
  const validTimes = values => Array.isArray(values) && values.length === 3 &&
    values.every(value => Number.isSafeInteger(value) && value > 0 && value <= 86400000);
  const median = values => [...values].sort((a,b) => a-b)[1];
  if (reference.hardwareAcceptance === 'owner-reported-startup-diagnostics-and-normal-transfers-on-one-lcd' &&
      reference.board === 'LCD' && evidence?.schemaVersion === 1 &&
      evidence.scope === 'one-owner-lcd' && evidence.fullAcceptance === false &&
      typeof evidence.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(evidence.date) &&
      evidence.startupDiagnostics?.status === 'owner-export-confirmed' &&
      evidence.startupDiagnostics.firmwareVersion === version && evidence.startupDiagnostics.applicationCounter === counter &&
      /^[a-f0-9]{64}$/.test(evidence.startupDiagnostics.sourceExportSha256 || '') &&
      evidence.startupDiagnostics.recoveryActive === false &&
      evidence.nfc?.status === 'not-reported-for-this-build' &&
      evidence.fileTransferForThisBuild === 'owner-reported-six-normal-runs' &&
      evidence.recoveryForThisBuild === 'not-exercised-rocker-entry-unavailable' &&
      evidence.deviceApplicationHashMeasured === false && evidence.uniquePhysicalDeviceIdExported === false &&
      normal?.status === 'owner-provided-protocol-audited' && normal.scope === 'windows-chrome-six-normal-uploads' &&
      normal.applicationCounter === counter && normal.firmwareVersion === version && normal.firmwareSourceId === reference.sourceId &&
      normal.webVersion === '3.69.0-beta.17' && normal.webSourceIdIncludedInThisProtocol === false &&
      normal.runs === 6 && normal.singleFileRuns === 3 && normal.automaticGroupRuns === 3 &&
      normal.filesPerRun === 13 && normal.payloadBytesPerRun === 8528 &&
      normal.automaticGroupedFilesPerRun === 12 && normal.automaticSingleFilesPerRun === 1 &&
      Array.isArray(normal.automaticGroupSizes) && normal.automaticGroupSizes.length === 2 &&
      normal.automaticGroupSizes[0] === 8 && normal.automaticGroupSizes[1] === 4 &&
      validTimes(normal.singleFileExecutionMilliseconds) && validTimes(normal.automaticExecutionMilliseconds) &&
      median(normal.singleFileExecutionMilliseconds) === normal.singleFileMedianMilliseconds &&
      median(normal.automaticExecutionMilliseconds) === normal.automaticMedianMilliseconds &&
      normal.sha256MatchesPerRunReported === 13 && normal.raw128MatchesReported === true && normal.additionalFilesReported === 0 &&
      normal.readbackContentBytesIncluded === false && normal.readbackSha256RecomputedHere === false &&
      normal.interruptionResumeTested === false && normal.recoveryActive === false && normal.globalWorstCaseProven === false &&
      normal.fullCollectionTimeMeasured === false && /^[a-f0-9]{64}$/.test(normal.rawArchiveSha256 || '') &&
      /^[a-f0-9]{64}$/.test(normal.rawLogSha256 || '')) {
    const format = milliseconds => (milliseconds / 1000).toFixed(3).replace('.',de ? ',' : '.');
    return de
      ? `${evidence.date}: Start und Diagnose von ${name} sind durch einen Besitzerexport bestätigt. Sechs normale Windows-Chrome-Uploads mit beta.17: Median ${format(normal.singleFileMedianMilliseconds)} s einzeln und ${format(normal.automaticMedianMilliseconds)} s automatisch, je drei Läufe mit 13 Dateien/8528 Byte. Auto: 12 Dateien in Gruppen 8+4, eine einzeln. Der Besitzerbericht meldet 13/13 passende SHA-256 je Lauf; zurückgelesene Inhaltsbytes sind im Rohprotokoll nicht enthalten. Recovery, Abbruch/Fortsetzen und NFC sind für diesen Build nicht bestätigt. Keine vollständige Hardwareabnahme.`
      : `${evidence.date}: An owner export confirms startup and diagnostics for ${name}. Six normal Windows Chrome uploads with beta.17: median ${format(normal.singleFileMedianMilliseconds)} s single-file and ${format(normal.automaticMedianMilliseconds)} s automatic, three runs each with 13 files/8528 bytes. Auto: 12 files in groups of 8+4, one single file. The owner report states 13/13 matching SHA-256 hashes per run; readback content bytes are absent from the raw log. Recovery, interruption/resume and NFC are unconfirmed for this build. This is not full hardware acceptance.`;
  }
  if (reference.hardwareAcceptance === 'owner-reported-startup-and-diagnostics-on-one-lcd' &&
      reference.board === 'LCD' && evidence?.schemaVersion === 1 &&
      evidence.scope === 'one-owner-lcd' && evidence.fullAcceptance === false &&
      typeof evidence.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(evidence.date) &&
      evidence.startupDiagnostics?.status === 'owner-export-confirmed' &&
      evidence.startupDiagnostics.firmwareVersion === version &&
      evidence.startupDiagnostics.applicationCounter === counter &&
      evidence.startupDiagnostics.firmwareSourceId === reference.sourceId &&
      /^[a-f0-9]{64}$/.test(evidence.startupDiagnostics.sourceExportSha256 || '') &&
      evidence.startupDiagnostics.recoveryActive === false &&
      evidence.nfc?.status === 'not-reported-for-this-build' &&
      evidence.fileTransferForThisBuild === 'not-exercised-in-this-export' &&
      evidence.recoveryForThisBuild === 'not-exercised-in-this-export' &&
      evidence.sleepWakeForThisBuild === 'not-individually-reported' &&
      evidence.deviceApplicationHashMeasured === false &&
      evidence.uniquePhysicalDeviceIdExported === false) {
    return de
      ? `${evidence.date}: Ein Besitzerexport bestätigt Start und Diagnose von ${name} auf einem LCD. Der Export zeigt den Normalmodus. Recovery, Dateiübertragung und NFC sind damit nicht abgenommen; Schlafen/Aufwachen sind nicht einzeln bestätigt. Keine vollständige Hardwareabnahme.`
      : `${evidence.date}: An owner export confirms startup and diagnostics for ${name} on one LCD. The export shows normal mode. It does not establish Recovery, file-transfer or NFC acceptance; sleep/wake is not individually confirmed. This is not full hardware acceptance.`;
  }
  if (reference.hardwareAcceptance === 'owner-reported-startup-diagnostics-and-nfc-on-one-lcd' &&
      evidence?.scope === 'one-owner-lcd' && evidence.fullAcceptance === false &&
      evidence.startupDiagnostics?.status === 'owner-export-confirmed' &&
      evidence.startupDiagnostics.firmwareSourceId === reference.sourceId &&
      evidence.nfc?.status === 'owner-reported-success') {
    return de
      ? `${evidence.date}: Start und Diagnose von ${name} sind durch einen Besitzerexport auf einem LCD bestätigt. Der Besitzer meldet außerdem erfolgreiches NFC. Details zu Spiel, Figur, Datenpfad und Schlafen/Aufwachen sind nicht einzeln bestätigt. ${transferText} Keine vollständige Hardwareabnahme.`
      : `${evidence.date}: An owner export confirms startup and diagnostics for ${name} on one LCD. The owner also reports successful NFC. Game, figure, data path and sleep/wake details are not individually confirmed. ${transferText} This is not full hardware acceptance.`;
  }
  if (transferText) return transferText + (de ? ' Keine vollständige Hardwareabnahme.' : ' This is not full hardware acceptance.');
  const owner = reference.ownerReport;
  if (!owner || owner.result !== 'user-reported-passed' || owner.scope !== 'general-practical-use-on-one-lcd' ||
      typeof owner.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(owner.date)) return null;
  return de
    ? `${owner.date}: Ein Besitzer bestätigte ${name} im praktischen Einsatz auf einem LCD. Einzelne Abläufe wie die Wiederaufnahme eines unterbrochenen Handy-Updates wurden damit nicht separat abgenommen.`
    : `${owner.date}: An owner reported successful practical use of ${name} on one LCD. Individual scenarios such as resuming an interrupted phone update were not separately accepted by this report.`;
}
