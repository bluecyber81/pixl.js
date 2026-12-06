// Read-only PXRO query introduced by the explicitly bound LCD App702.
// It reports the already selected device mode; it cannot activate/leave recovery.
export const supportsStorageRecoveryDiagnostics = version => ['2.22.0-DE4.4-t8','2.22.0-DE4.4-t9','2.22.0-DE4.4-t10','2.22.0-DE4.4-t11','2.22.0-DE4.4-t12','2.22.0-DE4.4-t13','2.22.0-DE4.4-t14','2.22.0-DE4.4-t15','2.22.0-DE4.4-t16','2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(version);
const journalStates = ['unchecked','none','valid-new','valid-old','invalid','io-error'];

export function parseStorageRecoveryDiagnostics(value) {
  const bytes=value instanceof ArrayBuffer ? new Uint8Array(value) : value;
  if (!(bytes instanceof Uint8Array) || bytes.byteLength!==16 ||
      bytes[0]!==80 || bytes[1]!==88 || bytes[2]!==82 || bytes[3]!==79 ||
      bytes[4]!==1 || bytes[5]!==16 || (bytes[6]&128) || bytes[7]>5 || bytes[12]>1 ||
      bytes[13] || bytes[14] || bytes[15]) throw new Error('Invalid storage recovery response.');
  const flags=bytes[6], view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const data={schemaVersion:1,scope:'application-recovery-read-only',drive:'E',
    active:!!(flags&1),mounted:!!(flags&2),geometrySupported:!!(flags&4),
    flashWriteLocked:!!(flags&8),journalChecked:!!(flags&16),
    journalPending:!!(flags&32),journalProblem:!!(flags&64),
    journalState:journalStates[bytes[7]],journalResult:view.getInt32(8,true),
    retainedAcrossReset:!!bytes[12]};
  if ((data.active&&!data.flashWriteLocked) || (data.mounted&&!data.geometrySupported) ||
      data.journalChecked!==(bytes[7]!==0) || data.journalPending!==[2,3].includes(bytes[7]) ||
      data.journalProblem!==(bytes[7]>=4)) throw new Error('Inconsistent storage recovery response.');
  return Object.freeze(data);
}

export function normalizeStorageRecoveryDiagnostics(value) {
  if (!value || value.schemaVersion!==1 || value.scope!=='application-recovery-read-only' || value.drive!=='E') return null;
  const booleans=['active','mounted','geometrySupported','flashWriteLocked','journalChecked','journalPending','journalProblem','retainedAcrossReset'];
  if (booleans.some(key=>typeof value[key]!=='boolean') || !journalStates.includes(value.journalState) ||
      !Number.isInteger(value.journalResult) || value.journalResult < -2147483648 || value.journalResult > 2147483647 ||
      (value.active&&!value.flashWriteLocked) || (value.mounted&&!value.geometrySupported) ||
      value.journalChecked!==(value.journalState!=='unchecked') ||
      value.journalPending!==['valid-new','valid-old'].includes(value.journalState) ||
      value.journalProblem!==['invalid','io-error'].includes(value.journalState)) return null;
  return Object.freeze({schemaVersion:1,scope:value.scope,drive:'E',
    ...Object.fromEntries(booleans.map(key=>[key,value[key]])),journalState:value.journalState,journalResult:value.journalResult});
}

// Allow only known reads and read-handle CLOSE while recovery is active/unknown.
// The check happens before any request bytes are sent, including grouped frames.
export function recoveryAllowsCommand(command, payload) {
  if (!(payload instanceof Uint8Array)) return false;
  if ([0x01,0x03,0x04,0x06,0x07,0x08,0x09,0x0a,0x0b,0x0c,
       0x10,0x13,0x14,0x16,0x1d,0x1f,0x21,0x24].includes(command)) return true;
  if (command===0x1c) return payload.length>=1 && payload.length<=2 && payload[0]===69 && (payload.length===1 || payload[1]<=3);
  if (command===0x26) return payload.length>=10 && payload[0]<=1;
  if ([0x22,0x25,0x27,0x29,0x2b,0x2d].includes(command)) return payload.length===0;
  if (command===0x0d) return payload.length===0;
  if (command===0x05) return payload.length<=1;
  if (command===0x20) return payload.length===2 && payload[0]===69 && payload[1]===0;
  if (command===0x12 && payload.length>=3) {
    const length=payload[0]|(payload[1]<<8);
    return payload.length===length+3 && payload[length+2]===8;
  }
  return false;
}

export function requireRecoveryBackup(value) {
  const data=normalizeStorageRecoveryDiagnostics(value);
  if (!data || !data.active || !data.mounted || !data.geometrySupported || !data.flashWriteLocked)
    throw Object.assign(new Error('Recovery backup requires a confirmed, readable, write-locked filesystem.'),{code:'RECOVERY_UNAVAILABLE'});
  return data;
}

export function recoveryMessage(status, de=true) {
  if (!status?.supported || !status.writeBlocked) return '';
  if (status.state!=='available') return de
    ? 'Der Recovery-Status konnte noch nicht bestätigt werden. Schreiben bleibt gesperrt. Diagnose erneut lesen oder neu verbinden.'
    : 'Recovery status has not been confirmed. Writes remain blocked. Read diagnostics again or reconnect.';
  if (!status.data?.mounted) return de
    ? 'Recovery ist aktiv, aber das Dateisystem ist nicht lesbar geöffnet. Es wird keine leere Sicherung als erfolgreich ausgegeben. Keine Formatierung; Diagnose sichern.'
    : 'Recovery is active, but the filesystem is not mounted for reading. An empty backup will not be reported as successful. Do not format; save diagnostics.';
  return de
    ? 'Recovery: Gerät schreibgeschützt zum Sichern geöffnet. Dateien und Diagnose lesen ist möglich; Upload, Wiederherstellen, Ändern und Formatieren sind gesperrt. Die Sicherung liest das gesamte E: mit Dateien und Raw128-Zusatzdaten frisch. Zum Beenden am LCD den normalen Neustart bestätigen.'
    : 'Recovery: the device is open read-only for backup. Files and diagnostics can be read; upload, restore, edits and formatting are blocked. Backups freshly read the whole E: drive with file bytes and raw128 metadata. To leave recovery, confirm normal restart on the LCD.';
}
