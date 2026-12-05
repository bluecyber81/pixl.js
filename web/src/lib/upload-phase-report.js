import { normalizeUploadPhaseObservation, UPLOAD_PHASES } from './upload-phase-recorder.js';
import { quoteCsvCell } from './csv-export.js';

const labels = {
  'local-prepare':['Dateien vorbereiten und Sollmanifest sichern','Prepare files and save expected manifest'],
  'capability-check':['Übertragungsweg prüfen','Check transfer capabilities'],
  'preflight':['Ausgangszustand erneut prüfen','Recheck initial state'],
  'staging':['Dateien bereitstellen','Stage files'],
  'target-write':['Dateien direkt am Ziel schreiben','Write files directly to destination'],
  'pre-publish-verify':['Zwischenablage prüfen','Verify staging area'],
  'directory-publish':['Ordner am Ziel freigeben','Publish destination folder'],
  'post-publish-verify':['Freigegebenen Ordner prüfen','Verify published folder'],
  'target-confirmation':['Zielbestätigung übernehmen','Record destination confirmation'],
  'ui-update':['Fortschrittsanzeige aktualisieren','Update progress state'],
  'final-validation':['Abschließende Bestandsprüfung','Final inventory validation'],
  'post-upload-verify':['Unabhängig nachprüfen','Independent post-upload verification'],
  'outcome-persistence':['Ergebnis lokal sichern','Save result locally']
};
export const uploadPhaseLabel = (kind, locale='de') => labels[kind]?.[String(locale).startsWith('de')?0:1] ?? '';

export function uploadDestinationSummary(input) {
  const observation = normalizeUploadPhaseObservation(input);
  if (!observation || !observation.sameConnection) return null;
  if (observation.totals) {
    const {checkpoints:c,operations:o,phases:p}=observation.totals;
    const staged=c['staged-receipt'], target=c['target-receipt']+c['target-reconciled'], existing=c['preexisting-match'];
    if (!staged && !target && !existing && !o['file-close'].count && !o['directory-publish'].count) return null;
    return {staged,target,existing,longestPublishMs:p['directory-publish'].longestMs??o['directory-publish'].longestMs,
      longestCloseMs:o['file-close'].longestMs, closeSumMs:o['file-close'].measured?o['file-close'].sumMs:null,
      closeMeasured:o['file-close'].measured, closeCount:o['file-close'].count};
  }
  if (observation.capacity.saturated) return null;
  // Staging receipts and final acknowledgements are separate events for the same files.
  const checkpoints = observation.checkpoints;
  const count = kind => checkpoints.filter(row => row.kind === kind).reduce((sum, row) => sum + row.files, 0);
  const staged = count('staged-receipt');
  const target = count('target-receipt') + count('target-reconciled');
  const existing = count('preexisting-match');
  const publish = observation.phases.filter(row => row.kind === 'directory-publish' && row.outcome === 'complete');
  const publishCommands = observation.operations.filter(row => row.kind === 'directory-publish' && row.outcome === 'success' && row.receipt === 'accepted');
  const closes = observation.operations.filter(row => row.kind === 'file-close' && row.outcome === 'success');
  const longestMeasured = times => {
    const measured = times.filter(time => time.state === 'available').map(time => time.milliseconds);
    return measured.length ? Math.max(...measured) : null;
  };
  if (!staged && !target && !existing && !publish.length && !closes.length && !publishCommands.length) return null;
  return {staged, target, existing,
    longestPublishMs: longestMeasured(publish.map(row => row.duration)) ??
      longestMeasured(publishCommands.map(row => row.durations.enqueueToSettlement)),
    longestCloseMs: longestMeasured(closes.map(row => row.durations.enqueueToSettlement))};
}

// Repeated intervals may overlap. Show counts and the longest observed interval,
// never a misleading sum of nested phase durations or an inferred throughput.
export function uploadPhaseSummary(value) {
  const observation=normalizeUploadPhaseObservation(value);
  if(!observation)return null;
  if(observation.totals)return UPLOAD_PHASES.flatMap(kind=>{
    const row=observation.totals.phases[kind];
    return row.count?[{kind,count:row.count,measured:row.measured,longestMs:row.longestMs,
      unfinished:row.count-row.closed,sumMs:row.measured?row.sumMs:null}]:[];
  });
  return UPLOAD_PHASES.flatMap(kind=>{
    const records=observation.phases.filter(row=>row.kind===kind);
    if(!records.length)return [];
    const measured=records.filter(row=>row.duration.state==='available');
    return [{kind,count:records.length,measured:measured.length,
      longestMs:measured.length?Math.max(...measured.map(row=>row.duration.milliseconds)):null,
      unfinished:records.filter(row=>row.outcome==='unfinished').length}];
  });
}

// CSV is explicitly requested, allowlisted and contains neither paths nor data.
// Empty values mean unavailable; every interval carries its reason and scope.
export function uploadPhaseObservationCsv(value,{locale='de'}={}) {
  const observation=normalizeUploadPhaseObservation(value);
  if(!observation)throw new Error('Invalid upload phase observation.');
  const de=String(locale).startsWith('de');
  const rows=[de?['Bereich','Eintrag','Ordnernummer','Art','Ausgang','Messwert','Wert','Einheit','Verfügbarkeit','Grund']:
    ['Section','Record','Folder number','Kind','Outcome','Metric','Value','Unit','Availability','Reason']];
  const row=(section,id,unit,kind,outcome,metric,value,units='',state='',reason='')=>
    rows.push([section,id,unit,kind,outcome,metric,value??'',units,state,reason??'']);
  const timing=(section,id,unit,kind,outcome,metric,time)=>
    row(section,id,unit,kind,outcome,metric,time.milliseconds,'ms',time.state,time.reason);
  for(const key of ['attemptId','generation','state','sameConnection'])row('attempt','','','','',key,observation[key]);
  for(const key of ['duration','cancelToFinish'])timing('attempt','','','','',key,observation[key]);
  for(const [key,value]of Object.entries(observation.capacity))row('capacity','','','','',key,value);
  for(const [key,value]of Object.entries(observation.clock))row('clock','','','','',key,value);
  if(observation.totals)for(const section of ['phases','operations','checkpoints']){
    for(const [kind,value] of Object.entries(observation.totals[section])){
      if(typeof value==='number')row('total-'+section,'','',kind,'','files',value,'files');
      else for(const [metric,n] of Object.entries(value))row('total-'+section,'','',kind,'',metric,n,metric.endsWith('Ms')?'ms':'');
    }
  }
  if(observation.logicalCopies)for(const [key,value] of Object.entries(observation.logicalCopies.counters))
    row('logical-copies','','','','',key,value,key==='oldBytes'?'B':key==='oldEntries'||key==='oldFiles'||key==='files'||key==='groups'?'':'ticks');
  if(observation.logicalCopies)row('logical-copies','','','','','timerHz',observation.logicalCopies.timerHz,'Hz');
  for(const phase of observation.phases)for(const key of ['started','ended','duration'])
    timing('phase',phase.id,phase.unitId,phase.kind,phase.outcome,key,phase[key]);
  for(const op of observation.operations) {
    row('operation',op.id,op.unitId,op.kind,op.outcome,'opcode',op.opcode);
    row('operation',op.id,op.unitId,op.kind,op.outcome,'receipt',op.receipt);
    for(const [key,time]of Object.entries(op.marks))timing('operation-mark',op.id,op.unitId,op.kind,op.outcome,key,time);
    for(const [key,time]of Object.entries(op.durations))timing('operation-duration',op.id,op.unitId,op.kind,op.outcome,key,time);
    for(const [key,value]of Object.entries(op.writes))row('operation-writes',op.id,op.unitId,op.kind,op.outcome,key,value);
  }
  for(const checkpoint of observation.checkpoints) {
    timing('checkpoint',checkpoint.id,checkpoint.unitId,checkpoint.kind,'','at',checkpoint.at);
    row('checkpoint',checkpoint.id,checkpoint.unitId,checkpoint.kind,'','files',checkpoint.files,'files');
  }
  for(const [key,value]of Object.entries(observation.limitations))row('limitation','','','','',key,value);
  row('note','','','','',de?'Geltungsbereich':'Scope',de?
    'Passive Browserzeiten pro Versuch. Abschnitte können sich überlappen. Antwort = validierte Anwendungsantwort; Schreib-Promise = Browserabschluss. Keine physische Flash- oder Bildschirmlatenz, keine zusätzlichen Geräteabfragen.':
    'Passive browser timings per attempt. Intervals may overlap. Reply means validated application reply; write promise means browser settlement. No physical flash or display latency, no extra device queries.');
  return '\uFEFF'+rows.map(cells=>cells.map(quoteCsvCell).join(',')).join('\r\n')+'\r\n';
}
