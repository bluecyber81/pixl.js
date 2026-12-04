<template>
  <details class="interrupted-capture">
    <summary>{{ pick('Vorhandene Dateien sichern', 'Preserve existing files') }}</summary>
    <p>{{ pick('Lesender Bericht zum unterbrochenen Upload. Erfasst den vorhandenen Ordnerbereich einschließlich aller Unterordner:', 'Read-only report for the interrupted upload. Captures the existing folder tree, including every subfolder:') }} <code>{{ rootPath }}</code></p>
    <p>{{ pick('Beim früheren Upload waren acht von 13 Dateien bestätigt. Für die übrigen fünf fehlte damals die Bestätigung. Dieser Bericht hält fest, was jetzt gelesen werden kann.', 'The earlier upload confirmed eight of 13 files. The other five had no confirmation at that time. This report preserves what can be read now.') }}</p>
    <p>{{ pick('Liest Dateiinhalt und Zusatzdaten frisch. Es wird nichts hochgeladen, fortgesetzt, verändert oder gelöscht. Die Verbindung stellst du vorher selbst her.', 'Reads file contents and metadata afresh. Nothing is uploaded, resumed, changed or deleted. Connect to the device yourself before starting.') }}</p>
    <p v-if="!eligible" class="capture-hint">{{ pick('Für diesen Bericht LCD App705, App706, App707, App708, App709, App710, App711, App712, App713, App714, App715, App716 oder App717 verbinden.', 'Connect LCD App705, App706, App707, App708, App709, App710, App711, App712, App713, App714, App715, App716 or App717 for this report.') }}</p>
    <div class="capture-actions">
      <button type="button" :disabled="!canStart" @click="start">{{ pick('Vorhandene Dateien lesen', 'Read existing files') }}</button>
      <button v-if="running" type="button" :disabled="cancelling" @click="cancel">{{ pick('Lesen abbrechen', 'Cancel reading') }}</button>
    </div>
    <p v-if="progress && running" role="status">{{ phaseText(progress.phase) }} · {{ progress.filesRead }} {{ pick('Dateien', 'files') }} · {{ progress.bytesRead }} Byte<span v-if="progress.path"> · <code>{{ progress.path }}</code></span></p>
    <p v-if="localMessage" role="status">{{ localMessage }}</p>
    <p v-if="running || message" role="status" aria-live="polite">{{ running ? (cancelling ? pick('Abbruch nach der laufenden Leseanfrage …', 'Stopping after the current read request …') : pick('Vorhandene Dateien werden gelesen …', 'Reading existing files …')) : message }}</p>
    <section v-if="report" class="capture-result" aria-live="polite">
      <p v-if="running || message" class="capture-hint">{{ pick('Zuvor erstellter Bericht:', 'Previously created report:') }}</p>
      <h4>{{ report.status === 'captured' ? pick('Lesender Bericht vollständig erstellt', 'Read-only report completed') : pick('Lesender Bericht unvollständig', 'Read-only report incomplete') }}</h4>
      <p>{{ report.files.length }} {{ report.files.length === 1 ? pick('gelesene Datei', 'file read') : pick('gelesene Dateien', 'files read') }} · {{ report.fileBytes }} {{ pick('Byte Dateiinhalt', 'bytes of file content') }}</p>
      <p><time :datetime="report.startedAt">{{ observedTime(report.startedAt) }}</time> · {{ pick('Datierte Aufnahme; kein Livezustand einer späteren Verbindung.', 'Dated capture; not the live state of a later connection.') }}</p>
      <p>{{ pick('Die Originalreferenz der 13 Dateien liegt hier nicht vor. Der Bericht bestätigt deshalb keinen vollständigen oder unveränderten Upload.', 'The original reference for the 13 files is unavailable here. This report therefore does not confirm a complete or unchanged upload.') }}</p>
      <p v-if="report.error">{{ errorText(report.error.code) }}</p>
      <p v-if="report.error?.path"><code>{{ report.error.path }}</code> · {{ phaseText(report.error.phase) }}</p>
      <p class="capture-hint">{{ pick('Der JSON-Bericht enthält die gelesenen Dateinamen, vollständigen Dateiinhalte und Zusatzdaten. Er wird getrennt von der allgemeinen Diagnose gespeichert.', 'The JSON report contains the names, complete contents and metadata of the files read. It is saved separately from the general diagnostics.') }}</p>
      <button type="button" :disabled="running || blocked" @click="save">{{ pick('Lesenden Bericht speichern', 'Save read-only report') }}</button>
      <button v-if="!locallySaved" type="button" :disabled="running || persisting" @click="persist">{{ pick('Lokal speichern erneut versuchen', 'Retry local save') }}</button>
      <button v-if="!locallySaved" type="button" :disabled="running || persisting" @click="discardArmed ? discard() : discardArmed = true">{{ discardArmed ? pick('Ungespeicherten Bericht endgültig verwerfen', 'Discard unsaved report permanently') : pick('Ungespeicherten Bericht verwerfen …', 'Discard unsaved report …') }}</button>
    </section>
  </details>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { CASE_ROOT } from '../lib/interrupted-transfer-capture.js';
import { createEvidenceStore,evidenceError } from '../lib/local-evidence-store.js';
const props = defineProps({ connected:Boolean, firmwareVersion:String, generation:Number, blocked:Boolean, locale:String, readCapture:Function });
const emit = defineEmits(['export','stored','unsaved']);
const rootPath=CASE_ROOT, running=ref(false), cancelling=ref(false), message=ref(''), report=ref(null);
const localMessage=ref(''),locallySaved=ref(true),persisting=ref(false),loading=ref(true),discardArmed=ref(false),progress=ref(null),store=createEvidenceStore();
let controller=null, disposed=false;
const pick=(de,en)=>props.locale?.startsWith('de')?de:en;
const eligible=computed(()=>['2.22.0-DE4.4-t11','2.22.0-DE4.4-t12','2.22.0-DE4.4-t13','2.22.0-DE4.4-t14','2.22.0-DE4.4-t15','2.22.0-DE4.4-t16','2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5'].includes(props.firmwareVersion));
const canStart=computed(()=>props.connected && eligible.value && !props.blocked && !running.value && !loading.value && !persisting.value && locallySaved.value && typeof props.readCapture==='function');
const phases={identity:['Gerätebindung lesen','Reading device binding'],'revision-before':['Startrevision lesen','Reading start revision'],'directory-metadata':['Ordnerzusatzdaten lesen','Reading folder metadata'],listing:['Ordnerinhalt lesen','Reading directory'],'file-content':['Dateiinhalt lesen','Reading file content'],'file-metadata':['Dateizusatzdaten lesen','Reading file metadata'],hashing:['SHA-256 berechnen','Calculating SHA-256'],'listing-after':['Ordnerinhalt gegenprüfen','Rechecking directory'],'revision-after':['Endrevision prüfen','Checking final revision'],'identity-after':['Gerätebindung gegenprüfen','Rechecking device binding'],complete:['Abgeschlossen','Completed'],incomplete:['Unvollständig','Incomplete']};
const phaseText=phase=>phases[phase]?.[props.locale?.startsWith('de')?0:1]||phase;
watch(locallySaved,value=>emit('unsaved',!value));
async function persist() {
  if(!report.value || persisting.value)return;
  const current=report.value;persisting.value=true;
  try {await store.save('capture',current,{label:'Q2128A0 · '+current.startedAt});if(report.value===current){locallySaved.value=true;localMessage.value=pick('Im Browser gespeichert. Für eine unabhängige Sicherung zusätzlich exportieren. Der Browser kann lokale Daten entfernen.','Saved in this browser. Export an independent copy as well. The browser may remove local data.');emit('stored');}}
  catch(error){if(report.value===current){locallySaved.value=false;localMessage.value=evidenceError(error,props.locale);}}
  finally{persisting.value=false;}
}
function discard(){if(!running.value&&!persisting.value){report.value=null;locallySaved.value=true;discardArmed.value=false;localMessage.value='';}}
onMounted(async()=>{try{const latest=(await store.list()).find(row=>row.kind==='capture');if(latest&&!report.value&&!disposed){const value=await store.read(latest);if(!disposed&&!report.value){report.value=value;localMessage.value=pick('Zuletzt lokal gespeicherter Bericht wiederhergestellt.','Restored the most recent locally saved report.');}}}catch(error){if(!disposed)localMessage.value=evidenceError(error,props.locale);}finally{loading.value=false;}});
function errorText(code) {
  if (code==='ABORTED') return pick('Lesen abgebrochen. Bereits gelesene Daten bleiben im Teilbericht erhalten.', 'Reading cancelled. Data already read remains in the partial report.');
  if (['SESSION_CHANGED','DISCONNECTED'].includes(code)) return pick('Die Verbindung wurde unterbrochen oder ersetzt. Der Teilbericht gehört zur früheren Sitzung.', 'The connection was interrupted or replaced. The partial report belongs to the earlier session.');
  if (['REVISION_CHANGED','IDENTITY_CHANGED','LISTING_CHANGED','SIZE'].includes(code)) return pick('Der beobachtete Zustand hat sich beim Lesen geändert. Die Aufnahme ist unvollständig.', 'The observed state changed during reading. The capture is incomplete.');
  if (code==='IDENTITY') return pick('Geräteversion oder Speicher konnten diesem Fall nicht zugeordnet werden. Es wurde kein Dateibestand bestätigt.', 'The device version or storage could not be bound to this case. No file inventory was confirmed.');
  if (code==='CENSUS_BUSY') return pick('Die Verbindung ist noch beschäftigt. Nach Abschluss der laufenden Aktion erneut starten.', 'The connection is busy. Start again after the current operation finishes.');
  return pick('Der Ordnerbereich konnte nicht vollständig gelesen werden.', 'The folder tree could not be read completely.');
}
function observedTime(value) {
  const date=new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(props.locale?.startsWith('de')?'de-DE':'en-GB',
    {dateStyle:'medium',timeStyle:'medium'}).format(date) : value;
}
function cancel() { if (controller) { cancelling.value=true; controller.abort(); } }
watch(()=>[props.generation,props.connected,props.firmwareVersion],()=>{ if (running.value) cancel(); });
onBeforeUnmount(()=>{ disposed=true; cancel(); });
async function start() {
  if (!canStart.value) return;
  const active=new AbortController(); controller=active; running.value=true; cancelling.value=false; message.value='';
  try {
    const result=await props.readCapture({signal:active.signal,onProgress:value=>{if(!disposed&&controller===active)progress.value=value;}});
    // A disconnected capture is retained as an explicitly dated partial report.
    // Never call a replacement connection or automatically retry from this view.
    if (!disposed && controller===active) {report.value=result;locallySaved.value=false;discardArmed.value=false;await persist();}
  } catch (error) {
    if (!disposed && controller===active) message.value=errorText(error?.code);
  } finally {
    if (controller===active) { controller=null; running.value=false; cancelling.value=false; }
  }
}
function save() { if (report.value && !running.value && !props.blocked) emit('export',report.value); }
</script>

<style scoped>
.interrupted-capture{margin:1rem 0;padding:1rem;border:1px solid var(--rule,#ccd8d3);border-radius:.7rem;}
summary{cursor:pointer;font-weight:600;overflow-wrap:anywhere;}
p,code,time{overflow-wrap:anywhere;}
.capture-actions{display:flex;flex-wrap:wrap;gap:.5rem;}
button{max-width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere;}
.capture-result{margin-top:1rem;padding-top:.7rem;border-top:1px solid var(--rule,#ccd8d3);}
.capture-hint{font-size:.9em;}
</style>
