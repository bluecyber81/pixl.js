<template>
  <details ref="details" class="local-evidence" @toggle="opened = $event.target.open">
    <summary>{{ pick('Lokale Berichte und Soll-/Ist-Vergleich','Local evidence and expected/actual comparison') }}</summary>
    <p>{{ pick('Gespeicherte Leseberichte, Übertragungspläne und Ergebnisse ohne Geräteverbindung prüfen. Die Berichte können Dateinamen und vollständige Dateiinhalte enthalten.','Inspect saved captures, upload plans and outcomes without a device connection. Reports may contain file names and complete file contents.') }}</p>
    <button type="button" :disabled="working" @click="refresh">{{ pick('Liste aktualisieren','Refresh list') }}</button>
    <p role="status" v-if="message">{{ message }}</p>
    <ul class="evidence-list"><li v-for="row in records" :key="row.id" :data-job="row.jobId" tabindex="-1">
      <strong>{{ kindText(row.kind) }}</strong> · {{ row.label || row.createdAt }} · {{ row.bytes }} Byte
      <div class="actions">
        <button type="button" :disabled="working" @click="exportRecord(row)">{{ pick('Exportieren','Export') }}</button>
        <button v-if="row.jobId" type="button" :disabled="working" @click="exportJob(row.jobId)">{{ pick('Alle Belege dieses Auftrags','All evidence for this job') }}</button>
        <button v-if="row.kind==='capture'" type="button" :disabled="working" @click="selectRecord(row,'capture')">{{ pick('Als Ist wählen','Use as actual') }}</button>
        <button v-if="row.kind==='intent'" type="button" :disabled="working" @click="selectRecord(row,'reference')">{{ pick('Als Soll wählen','Use as expected') }}</button>
        <button type="button" :disabled="working" @click="armed===row.id ? remove(row) : armed=row.id">{{ armed===row.id ? pick('Lokal endgültig entfernen','Remove local record permanently') : pick('Entfernen …','Remove …') }}</button>
      </div>
    </li></ul>
    <div class="inputs">
      <label>{{ pick('Ist: Lesebericht importieren','Actual: import capture') }}<input type="file" accept=".json,application/json" :disabled="working" @change="importJson($event,'capture')"></label>
      <label>{{ pick('Soll: Manifest importieren','Expected: import manifest') }}<input type="file" accept=".json,application/json" :disabled="working" @change="importJson($event,'reference')"></label>
      <label>{{ pick('Oder Originaldateien auswählen (flach, Ziel Collection)','Or select original files (flat, Collection destination)') }}<input type="file" multiple :disabled="working" @change="importFiles"></label>
    </div>
    <p>{{ capture ? pick('Lesebericht gewählt','Capture selected') : pick('Kein Lesebericht gewählt','No capture selected') }} · {{ reference ? pick('Referenz gewählt','Reference selected') : pick('Keine Referenz gewählt','No reference selected') }}</p>
    <button type="button" :disabled="working || !capture || !reference" @click="compare">{{ pick('Nur lokal vergleichen','Compare locally') }}</button>
    <section v-if="comparison">
      <p>{{ comparison.captureClosed ? pick('Abgeschlossene, intern konsistente Aufnahme.','Completed, internally consistent capture.') : pick('Teilaufnahme: nicht gelesene Dateien bleiben unbekannt.','Partial capture: unread files remain unknown.') }}</p>
      <p>{{ pick('Die gewählte Referenz wird nicht automatisch als ursprünglicher 13-Dateien-Satz anerkannt. Identisches Raw128 ist nur mit Raw128-Referenz prüfbar.','The selected reference is not automatically authenticated as the original 13-file set. Raw128 equality requires a Raw128 reference.') }}</p>
      <div class="table-scroll"><table><thead><tr><th>{{ pick('Pfad','Path') }}</th><th>{{ pick('Inhalt','Content') }}</th><th>Raw128</th></tr></thead><tbody><tr v-for="entry in comparison.entries" :key="entry.path"><td>{{ entry.path }}</td><td>{{ statusText(entry.content) }}</td><td>{{ statusText(entry.raw128) }}</td></tr></tbody></table></div>
      <p>{{ pick('Zusätzliche gelesene Dateien','Additional captured files') }}: {{ comparison.additionalCapturedFiles.length }}</p>
      <ul v-if="comparison.additionalCapturedFiles.length"><li v-for="path in comparison.additionalCapturedFiles" :key="path">{{ path }}</li></ul>
      <button type="button" :disabled="working" @click="download(comparison,'Allmiibo-Soll-Ist.json')">{{ pick('Vergleich exportieren','Export comparison') }}</button>
    </section>
  </details>
</template>
<script setup>
import { ref,watch,nextTick } from 'vue'
import { createEvidenceStore,evidenceError,EVIDENCE_LIMITS } from '../lib/local-evidence-store.js'
import { validateCapture,referenceFromFiles,compareOfflineEvidence } from '../lib/offline-evidence-comparison.js'
import { saveBlob } from '../lib/browser-tools.js'
import { syncTransferObservationCsv } from '../lib/transfer-observation.js'
import { normalizeUploadPhaseObservation } from '../lib/upload-phase-recorder.js'
import { uploadPhaseObservationCsv } from '../lib/upload-phase-report.js'
const props=defineProps({locale:String,revision:Number})
const emit=defineEmits(['changed'])
const details=ref(null)
async function showJob(jobId){
  if(!details.value)return
  details.value.open=true;opened.value=true
  await refresh();await nextTick()
  const row=Array.from(details.value.querySelectorAll('[data-job]')).find(el=>el.dataset.job===jobId)
  ;(row||details.value).scrollIntoView?.({block:'nearest'});row?.focus?.()
}
defineExpose({showJob,exportJob})
const store=createEvidenceStore(),records=ref([]),working=ref(false),message=ref(''),opened=ref(false),armed=ref(null),capture=ref(null),reference=ref(null),comparison=ref(null)
const pick=(de,en)=>props.locale?.startsWith('de')?de:en
const kindText=k=>({capture:pick('Lesebericht','Capture'),intent:pick('Sollmanifest','Expected manifest'),outcome:pick('Übertragungsergebnis','Upload outcome'),comparison:pick('Vergleich','Comparison')}[k]||k)
const statusText=s=>({'matches':pick('Gleich','Matches'),'differs':pick('Abweichend','Differs'),'absent-in-capture':pick('In abgeschlossener Aufnahme nicht vorhanden','Absent in completed capture'),'unknown':pick('Unbekannt','Unknown'),'reference-unavailable':pick('Referenz fehlt','Reference unavailable')}[s]||s)
async function action(work){if(working.value)return;working.value=true;message.value='';try{await work()}catch(error){message.value=error?.code?.startsWith('EVIDENCE_COMPARISON')?pick('Datei oder Referenz ist ungültig oder widersprüchlich. Kein Vergleich bestätigt.','Capture or reference is invalid or inconsistent. No comparison confirmed.'):evidenceError(error,props.locale)}finally{working.value=false}}
async function refresh(){await action(async()=>{records.value=await store.list();armed.value=null})}
watch(()=>[props.revision,opened.value],()=>{if(opened.value&&!working.value)refresh()})
function download(value,name){try{saveBlob(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}),name);message.value=pick('Download angefordert; gespeicherte Datei anschließend prüfen.','Download requested; check the saved file afterwards.')}catch(error){message.value=evidenceError(error,props.locale)}}
async function exportRecord(row){await action(async()=>download(await store.read(row),'Allmiibo-'+row.kind+'-'+row.id+'.json'))}
async function exportJob(jobId){await action(async()=>{
  const all=await store.list(),rows=all.filter(r=>r.jobId===jobId),evidence=[]
  for(const row of rows)evidence.push({record:row,data:await store.read(row)})
  const hashes=new Set(evidence.map(e=>e.data?.captureSha256).filter(Boolean))
  for(const row of all.filter(r=>r.kind==='capture'&&hashes.has(r.sha256)))evidence.push({record:row,data:await store.read(row)})
  const csv=evidence.filter(e=>e.data?.measurement?.scope==='completed-browser-folder-sync').map(e=>({recordId:e.record.id,csv:syncTransferObservationCsv(e.data.measurement,{locale:props.locale})}))
  const phaseCsv=evidence.filter(e=>normalizeUploadPhaseObservation(e.data?.phaseObservation)).map(e=>({recordId:e.record.id,csv:uploadPhaseObservationCsv(e.data.phaseObservation,{locale:props.locale})}))
  download({schemaVersion:1,scope:'local-upload-job-evidence-bundle',jobId,exportedAt:new Date().toISOString(),evidence,csv,phaseCsv,
    limitation:'Contains only locally retained evidence for this job. Missing receipts remain unknown; captures must be explicitly compared with the intent.'},'Allmiibo-Auftrag-'+jobId+'.json')
})}
async function selectRecord(row,kind){await action(async()=>{comparison.value=null;if(kind==='capture')capture.value=null;else reference.value=null;const value=await store.read(row);if(kind==='capture'){await validateCapture(value);capture.value=value}else reference.value=value})}
async function remove(row){await action(async()=>{await store.remove(row);records.value=await store.list();armed.value=null;emit('changed')})}
async function importJson(event,kind){const file=event.target.files?.[0];event.target.value='';if(!file)return;await action(async()=>{comparison.value=null;if(kind==='capture')capture.value=null;else reference.value=null;if(file.size>EVIDENCE_LIMITS.recordBytes)throw Error('Oversized report');const value=JSON.parse(await file.text());if(kind==='capture'){await validateCapture(value);capture.value=value}else reference.value=value})}
async function importFiles(event){const files=Array.from(event.target.files??[]);event.target.value='';if(!files.length)return;await action(async()=>{comparison.value=null;reference.value=null;reference.value=await referenceFromFiles(files)})}
async function compare(){await action(async()=>{comparison.value=null;const result=await compareOfflineEvidence(capture.value,reference.value);comparison.value=result;await store.save('comparison',result,{label:'Soll/Ist · '+result.createdAt,jobId:result.jobId});records.value=await store.list();emit('changed')})}
</script>
<style scoped>
.local-evidence{margin:1rem 0;padding:1rem;border:1px solid var(--rule,#ccd8d3);border-radius:.7rem;overflow-wrap:anywhere}summary{font-weight:600;cursor:pointer}.actions,.inputs{display:flex;flex-wrap:wrap;gap:.5rem}.inputs label{display:grid;gap:.4rem;max-width:100%;margin:.5rem 0}input{max-width:100%}button{min-height:44px;white-space:normal;overflow-wrap:anywhere}.evidence-list{padding-left:1.2rem;max-height:24rem;overflow:auto}.evidence-list li{margin:.8rem 0}.table-scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{text-align:left;padding:.45rem;border-bottom:1px solid #ccd8d3}
</style>
