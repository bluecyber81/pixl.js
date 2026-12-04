<template>
  <details class="drive-observations">
    <summary>{{ de ? 'Platzabfragen des Dateimanagers' : 'File manager capacity requests' }}</summary>
    <p v-if="!connected">{{ de ? 'Zähler sind nur für die aktuelle Verbindung sichtbar.' : 'Counters are shown only for the current connection.' }}</p>
    <template v-else-if="observations">
      <p>{{ de ? 'Lokale Browserzähler seit dem Verbinden. Diese Ansicht löst keine zusätzliche Geräteabfrage aus. Beim erneuten Verbinden beginnen die Zähler von vorn.' : 'Local browser counters since connection. This view makes no additional device request. Counters start again on reconnect.' }}</p>
      <div class="drive-table-scroll"><table>
        <caption>{{ de ? 'Angeforderte Laufwerksinformationen nach Aufrufer' : 'Requested drive information by caller' }}</caption>
        <thead><tr><th scope="col">{{ de ? 'Aufrufer' : 'Caller' }}</th><th scope="col">{{ de ? 'Angefordert' : 'Requested' }}</th><th scope="col">{{ de ? 'Erfolgreich' : 'Succeeded' }}</th><th scope="col">{{ de ? 'Fehlgeschlagen' : 'Failed' }}</th><th scope="col">{{ de ? 'Noch offen' : 'Pending' }}</th></tr></thead>
        <tbody><tr v-for="row in rows" :key="row.id">
          <th scope="row">{{ row.label }}</th><td>{{ count(row.requested) }}</td><td>{{ count(row.succeeded) }}</td><td>{{ count(row.failed) }}</td><td>{{ row.pending === null ? '—' : row.pending }}</td>
        </tr></tbody>
      </table></div>
      <p class="drive-scope">{{ de ? 'Erfolgreich zählt Antworten ohne Protokollfehler; ein einzelnes Laufwerk kann trotzdem einen Fehler melden. Noch offen umfasst wartende oder laufende Abfragen. Dies sind keine Zähler für Dateisystem-Scans, Flashzugriffe, Schreibvorgänge oder Funkdurchsatz. Der Diagnoseexport enthält dieselben Aufrufergruppen unter transport.driveSpaceObservations.' : 'Succeeded counts replies without a protocol error; an individual drive can still report an error. Pending includes queued or running requests. These are not filesystem scan, flash access, write or radio throughput counts. Diagnostic exports include the same caller groups under transport.driveSpaceObservations.' }}</p>
      <p v-if="saturated" class="drive-scope">{{ de ? '≥ kennzeichnet eine erreichte Zählergrenze. Für diese Zeile ist die Zahl offener Antworten nicht mehr genau bestimmbar.' : '≥ marks a counter at its limit. The pending count for that row is no longer exact.' }}</p>
    </template>
    <p v-else>{{ de ? 'Für diese Verbindung liegen keine gültigen Aufruferzähler vor.' : 'No valid caller counts are available for this connection.' }}</p>
  </details>
</template>

<script setup>
import { computed } from 'vue';
import { normalizeDriveSpaceObservations } from '../lib/device-info.js';

const props = defineProps({ connected: Boolean, locale: String, counts: Object });
const de = computed(() => props.locale?.startsWith('de'));
const observations = computed(() => normalizeDriveSpaceObservations(props.counts));
const labels = computed(() => de.value ? {
  driveList: 'Laufwerksliste', deviceInfo: 'Geräteübersicht', diagnosticSnapshot: 'Gesamtdiagnose',
  uploadPreflight: 'Einzelupload-Vorprüfung', transferPreflight: 'Übertragungs-Vorprüfung', other: 'Sonstige'
} : {
  driveList: 'Drive list', deviceInfo: 'Device overview', diagnosticSnapshot: 'Combined diagnostics',
  uploadPreflight: 'Single-upload preflight', transferPreflight: 'Transfer preflight', other: 'Other'
});
const atLimit = bucket => ['requested', 'succeeded', 'failed'].some(key => bucket[key] === Number.MAX_SAFE_INTEGER);
const rows = computed(() => observations.value ? Object.entries(observations.value.byCaller).map(([id, bucket]) => ({
  id, label: labels.value[id], ...bucket,
  pending: atLimit(bucket) ? null : bucket.requested - bucket.succeeded - bucket.failed
})) : []);
const saturated = computed(() => rows.value.some(atLimit));
const count = value => value === Number.MAX_SAFE_INTEGER ? `≥ ${value}` : String(value);
</script>

<style scoped>
.drive-observations { margin-block: 1rem; padding: 1rem; border: 1px solid #d5e2df; border-radius: .75rem; background: #fff; color: #24434b; }
summary { cursor: pointer; font-weight: 600; }
summary:focus-visible { outline: 3px solid #317b9b; outline-offset: 3px; }
p { max-width: 90ch; font-size: .85rem; line-height: 1.6; }
.drive-table-scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: .85rem; font-variant-numeric: tabular-nums; }
caption { text-align: start; padding: .5rem; color: #526971; }
th, td { padding: .55rem .6rem; border-bottom: 1px solid #e2ebe8; text-align: end; }
th:first-child { text-align: start; }
thead { background: #f6faf8; }
tbody th { font-weight: 500; }
.drive-scope { color: #526971; font-size: .8rem; }
</style>
