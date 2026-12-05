<template>
  <section v-if="destination" class="upload-destination" :aria-label="pick('Dateien dieses Uploadversuchs','Files in this upload attempt')">
    <strong>{{ pick('Dateien dieses Uploadversuchs','Files in this upload attempt') }}</strong>
    <dl>
      <div v-if="destination.staged"><dt>{{ pick('Im Zwischenordner bestätigt','Acknowledged in staging') }}</dt><dd>{{ destination.staged }}</dd></div>
      <div><dt>{{ pick('Am Ziel bestätigt','Confirmed at destination') }}</dt><dd>{{ destination.target }}</dd></div>
      <div v-if="destination.existing"><dt>{{ pick('Bereits passend vorgefunden','Already matched') }}</dt><dd>{{ destination.existing }}</dd></div>
      <div v-if="destination.longestPublishMs != null"><dt>{{ pick('Längste Ordnerfreigabe','Longest folder publication') }}</dt><dd>{{ time(destination.longestPublishMs) }}</dd></div>
      <div v-if="destination.longestCloseMs != null"><dt>{{ pick('Längster Dateiabschluss (Browser)','Longest file close (browser)') }}</dt><dd>{{ time(destination.longestCloseMs) }}</dd></div>
      <div v-if="destination.closeSumMs != null"><dt>{{ pick('Summe bestätigter Dateiabschlüsse','Sum of confirmed file closes') }}</dt><dd>{{ time(destination.closeSumMs) }} · {{ destination.closeMeasured }} / {{ destination.closeCount }}</dd></div>
      <div v-if="value?.logicalCopies"><dt>{{ pick('Logische Altdaten beim Staging','Logical old data copied during staging') }}</dt><dd>{{ value.logicalCopies.counters.oldBytes.toLocaleString(pick('de-DE','en-GB')) }} B · {{ value.logicalCopies.counters.groups }} {{ pick('Gruppen','groups') }}</dd></div>
    </dl>
    <p v-if="value?.logicalCopies">{{ pick('Logische Nutzdaten, keine gemessenen Flash-Schreibbytes.','Logical payload, not measured physical flash writes.') }}</p>
  </section>
  <details v-if="value" class="upload-phase-summary">
    <summary>{{ pick('Zeitabschnitte des Uploads','Upload timing details') }}</summary>
    <p>{{ pick('Versuch','Attempt') }} {{ value.attemptId ?? '—' }} · {{ stateText }}
      <span v-if="value.duration.state==='available'"> · {{ time(value.duration.milliseconds) }}</span>
    </p>
    <p v-if="value.capacity.saturated" class="phase-incomplete" role="status">{{ pick(value.totals ? 'Detailliste gekürzt. Die Summen zählen auch danach weiter.' : 'Aufzeichnungsgrenze erreicht. Die Liste enthält nur den aufgezeichneten Teil.',value.totals ? 'Details truncated. Totals continue beyond the recording limit.' : 'Recording limit reached. The list includes only the recorded part.') }}</p>
    <p v-if="!value.sameConnection || value.clock.discontinuities" class="phase-incomplete">{{ pick('Verbindung oder Zeitbasis änderte sich. Nicht belastbare Zeitabstände bleiben offen.','Connection or clock changed. Unreliable intervals remain unavailable.') }}</p>
    <div class="phase-table" role="region" tabindex="0" :aria-label="pick('Uploadzeiten, horizontal scrollbar','Upload times, horizontally scrollable')"><table>
      <thead><tr><th scope="col">{{ pick('Abschnitt','Phase') }}</th><th scope="col">{{ pick('Erfasst','Recorded') }}</th><th scope="col">{{ pick('Längste Zeit','Longest interval') }}</th><th v-if="value.totals" scope="col">{{ pick('Summe je Abschnitt','Sum by phase') }}</th></tr></thead>
      <tbody><tr v-for="row in rows" :key="row.kind"><td>{{ uploadPhaseLabel(row.kind,locale) }}</td><td>{{ row.measured }} / {{ row.count }}</td><td>{{ time(row.longestMs) }}</td><td v-if="value.totals">{{ time(row.sumMs) }}</td></tr></tbody>
    </table></div>
    <p v-if="value.cancelToFinish.state==='available'">{{ pick('Abbruch angefordert bis Ablauf beendet','Cancel request to attempt end') }}: {{ time(value.cancelToFinish.milliseconds) }}</p>
    <p>{{ pick('Abschnitte können sich überschneiden. Summen verschiedener Abschnitte nicht addieren. Die Anzeigeaktualisierung endet beim Setzen des Fortschritts, nicht bei der Darstellung auf dem Bildschirm.','Intervals may overlap. Do not add sums across different phases. UI timing ends at progress state assignment, not at screen rendering.') }}</p>
    <p>{{ pick('Die Exporte enthalten Zeitmarken und Zähler ohne Dateinamen oder Inhalte. Eine Geräteantwort und der Abschluss des Browser-Schreibvorgangs sind getrennt erfasst; sie messen keinen physischen Flashabschluss.','Exports contain timestamps and counters without file names or contents. Device replies and browser write completion are recorded separately; they do not measure physical flash completion.') }}</p>
    <div class="phase-actions">
      <button type="button" @click="save('csv')">{{ pick('Zeitabschnitte als CSV speichern','Save timing details as CSV') }}</button>
      <button type="button" @click="save('json')">{{ pick('Zeitabschnitte als JSON speichern','Save timing details as JSON') }}</button>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
  </details>
</template>
<script setup>
import { computed,ref } from 'vue';
import { normalizeUploadPhaseObservation } from '../lib/upload-phase-recorder.js';
import { uploadDestinationSummary,uploadPhaseSummary,uploadPhaseLabel,uploadPhaseObservationCsv } from '../lib/upload-phase-report.js';
import { getWebBuildIdentity } from '../lib/web-build-identity.js';
import { saveBlob } from '../lib/browser-tools.js';
const props=defineProps({observation:Object,locale:String});
const pick=(de,en)=>props.locale?.startsWith('de')?de:en;
const value=computed(()=>normalizeUploadPhaseObservation(props.observation));
const destination=computed(()=>uploadDestinationSummary(props.observation));
const rows=computed(()=>uploadPhaseSummary(value.value)??[]),message=ref('');
const stateText=computed(()=>({complete:pick('abgeschlossen','completed'),failed:pick('fehlgeschlagen','failed'),cancelled:pick('abgebrochen','cancelled'),disconnected:pick('Verbindung beendet','disconnected'),reset:pick('Aufzeichnung zurückgesetzt','recording reset'),'generation-changed':pick('Sitzung gewechselt','session changed'),unavailable:pick('Messung nicht verfügbar','measurement unavailable'),active:pick('läuft','running')}[value.value?.state]??''));
const time=ms=>ms==null?'—':new Intl.NumberFormat(props.locale?.startsWith('de')?'de-DE':'en-GB',{minimumFractionDigits:3,maximumFractionDigits:3}).format(ms/1000)+' s';
function save(format) {
  try {
    if(!value.value)return;
    const content=format==='csv'?uploadPhaseObservationCsv(value.value,{locale:props.locale}):JSON.stringify({schemaVersion:1,scope:'path-free-upload-phases',webBuildIdentity:getWebBuildIdentity(),phaseObservation:value.value},null,2)+'\n';
    saveBlob(new Blob([content],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}),'Allmiibo_Uploadphasen_'+(value.value.attemptId??'unavailable')+'.'+format);
    message.value=pick('Download angefordert. Bitte die gespeicherte Datei prüfen.','Download requested. Please check the saved file.');
  } catch { message.value=pick('Export konnte nicht gestartet werden.','Export could not be started.'); }
}
</script>
<style scoped>
.upload-destination dl{display:flex;flex-wrap:wrap;gap:8px 24px;margin:6px 0}.upload-destination dt{font-size:.84em}.upload-destination dd{margin:0;font-variant-numeric:tabular-nums;font-weight:600}
.upload-phase-summary{margin:12px 0;padding:12px;border:1px solid #cbd5dd;border-radius:8px;overflow-wrap:anywhere;max-width:100%}summary{font-weight:600;cursor:pointer}.phase-table{overflow:auto;max-width:100%}table{width:100%;min-width:28rem;border-collapse:collapse;font-size:.9rem}th,td{text-align:left;vertical-align:top;padding:6px;border-bottom:1px solid #dde3e8}th:first-child{width:50%}th:nth-child(2),td:nth-child(2),td:nth-child(3){white-space:nowrap;overflow-wrap:normal}.phase-actions{display:flex;flex-wrap:wrap;gap:8px}.phase-actions button{min-height:44px;white-space:normal;overflow-wrap:anywhere;max-width:100%}.phase-incomplete{font-weight:600}
</style>
