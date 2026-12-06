<template>
  <section class="diagnostic-overview">
    <header class="overview-heading"><div><p class="eyebrow">{{ t.eyebrow }}</p><h3>{{ t.title }}</h3></div>
      <span v-if="!loading" class="overview-count">{{ availableCount }} / {{ cards.length }} {{ t.readable }}</span></header>
    <p class="intro">{{ t.intro }}</p>
    <div class="overview-actions">
      <button class="primary-action" type="button" :disabled="!connected || blocked || loading" @click="read">{{ loading ? t.reading : t.read }}</button>
      <button type="button" :disabled="!canExport" @click="exportSnapshot">{{ t.export }}</button>
    </div>
    <p class="overview-state" role="status">{{ statusLabel }}</p>
    <LcdHardwareEvidence :de="de" />
    <div v-if="activeProgress" class="read-progress">
      <progress :value="activeProgress.completed" :max="activeProgress.total" :aria-label="t.progress"></progress>
      <p class="read-time"><span>{{ t.elapsed }} {{ formatReadDuration(timing.elapsedSeconds) }}</span>
        <span v-if="timing.waiting">{{ t.waiting }}</span>
        <span v-else-if="timing.remainingSeconds != null">{{ t.remaining }} {{ formatReadDuration(timing.remainingSeconds) }}</span>
        <span v-else>{{ t.estimating }}</span></p>
    </div>
    <p v-if="startedAt" class="snapshot-time">{{ t.started }}: <time :datetime="startedAt">{{ displayTime(startedAt) }}</time><template v-if="completedAt"> · {{ t.completed }}: <time :datetime="completedAt">{{ displayTime(completedAt) }}</time></template></p>
    <details v-if="validSnapshot" class="build-reference">
      <summary>{{ unsignedFirmware ? pick('Geräteangaben und Firmware-Referenz', 'Device report and firmware reference') : pick('Geräteangaben und Paket-Referenz', 'Device report and package reference') }}</summary>
      <dl class="detail-values">
        <div><dt>{{ pick('Ausgelesene Version / Anwendungszähler', 'Reported version / application counter') }}</dt><dd>{{ buildIdentity.observed.firmwareVersion || '—' }} / {{ number(buildIdentity.observed.applicationCounter) }}</dd></div>
        <div v-if="buildIdentity.packageReference"><dt>{{ referenceLabel }}</dt><dd>{{ buildIdentity.packageReference.firmwareVersion }} / {{ buildIdentity.packageReference.applicationCounter }} · {{ buildIdentity.packageReference.board }}</dd></div>
        <div><dt>{{ pick('Vergleich der Angaben', 'Comparison of reported values') }}</dt><dd>{{ referenceRelation }}</dd></div>
        <div v-if="buildIdentity.packageReference"><dt>SourceID · {{ unsignedFirmware ? pick('Firmwarebau', 'firmware build') : pick('Paketreferenz', 'package reference') }}</dt><dd>{{ buildIdentity.packageReference.sourceId }}</dd></div>
        <div v-if="buildIdentity.packageReference"><dt>App-BIN SHA-256 · {{ unsignedFirmware ? pick('Firmwarebau', 'firmware build') : pick('Paketreferenz', 'package reference') }}</dt><dd>{{ buildIdentity.packageReference.applicationBinSha256 }}</dd></div>
        <div v-for="row in sourceRows" :key="row.label"><dt>{{ row.label }}</dt><dd><a v-if="row.url" :href="row.url" target="_blank" rel="noopener noreferrer">{{ row.value }}</a><template v-else>{{ row.value }}</template></dd></div>
      </dl>
      <p v-if="ownerEvidenceText">{{ ownerEvidenceText }}</p>
      <p v-else-if="buildIdentity.packageReference?.hardwareAcceptance === 'installed-settings-and-upload-readback-on-one-lcd'">{{ pick('Auf einem LCD bestätigt: Installation, 28 Einstellungen und Rücklesen der übertragenen Dateien.', 'Verified on one LCD: installation, 28 settings and readback of the transferred files.') }}</p>
      <p v-else-if="buildIdentity.packageReference?.hardwareAcceptance === 'pending'">{{ unsignedFirmware ? pick('Die Geräteprüfung dieser Firmwarefassung steht aus.', 'Device acceptance for this firmware build is pending.') : pick('Die Hardwareprüfung dieser Paketreferenz steht aus.', 'Hardware acceptance for this package reference is pending.') }}</p>
      <p v-if="buildIdentity.packageReference?.hardwareAcceptance === 'startup-and-system-readback-on-one-lcd'">{{ pick('Auf einem LCD bestätigt: App-Start, Bootbereich und S112 7.3.0. Der Gerätetest zur Wiederaufnahme eines unterbrochenen Handy-Updates steht aus.', 'One LCD confirmed application startup, the boot region and S112 7.3.0. Recovery from an interrupted phone update still awaits an on-device test.') }}</p>
      <p v-if="buildIdentity.packageReference?.hardwareAcceptance === 'owner-reported-flash-and-initial-operation'">{{ pick('Der Besitzer meldet, dass das geflashte LCD-Gerät läuft. Die Wiederaufnahme nach einem unterbrochenen Android-Update ist am Gerät noch offen.', 'The owner reports that the LCD device runs after flashing. Recovery after an interrupted Android update still awaits a device test.') }}</p>
      <p v-if="buildIdentity.packageReference?.hardwareAcceptance === 'first-device-run-reported'">{{ pick('Ein erster Gerätelauf ist bestätigt. Die vollständige Funktionsprüfung steht aus.', 'An initial device test was reported. Full functional testing is pending.') }}</p>
      <p v-if="unsignedFirmware" class="scope-note">{{ pick('Für diesen Firmwarebau ist noch kein signiertes Update-Paket hinterlegt. Der Hash der laufenden App ist ungemessen. Gleiche Version und gleicher Zähler beweisen keine identischen Programmbytes. Keine eindeutige Gerätekennung im Export.', 'No signed update package is registered for this firmware build yet. The hash of the running application is unmeasured. Matching version and counter do not prove identical application bytes. No unique device identifier is exported.') }}</p>
      <p v-else class="scope-note">{{ pick('Signiertes Anwendungsupdate. Der Hash der laufenden App ist ungemessen. Gleiche Version und gleicher Zähler beweisen keine identischen Programmbytes. Keine eindeutige Gerätekennung im Export.', 'Signed application update. The hash of the running application is unmeasured. Matching version and counter do not prove identical application bytes. No unique device identifier is exported.') }}</p>
    </details>
    <div class="diagnostic-grid" :aria-busy="loading">
      <article v-for="card in cards" :key="card.id" class="diagnostic-card" :class="'state-' + card.state" :data-section="card.id">
        <header class="card-heading"><h4>{{ card.title }}</h4><span class="section-state">{{ t.states[card.state] }}</span></header>
        <p class="section-time">{{ t.observed }}: <time v-if="card.observedAt" :datetime="card.observedAt">{{ displayTime(card.observedAt) }}</time><span v-else>—</span></p>
        <template v-if="card.state === 'available'">
          <dl class="key-values"><div v-for="row in card.summary" :key="row[0]"><dt>{{ row[0] }}</dt><dd>{{ row[1] }}</dd></div></dl>
          <IdentifierCopy v-if="card.id === 'build' && buildIdentity.observed.sourceId" source :id="buildIdentity.observed.sourceId" :de="de" />
          <p v-if="card.sampleNote" class="sample-note">{{ card.sampleNote }}</p>
          <details v-if="card.mount" class="technical-details mount-profile"><summary>{{ card.mount.title }}</summary>
            <dl class="detail-values"><div v-for="row in card.mount.rows" :key="row[0]"><dt>{{ row[0] }}</dt><dd>{{ row[1] }}</dd></div></dl>
            <p class="scope-note">{{ card.mount.note }}</p>
          </details>
          <details v-if="card.details.length || card.events" class="technical-details"><summary>{{ t.details }}</summary>
            <dl v-if="card.details.length" class="detail-values"><div v-for="row in card.details" :key="row[0]"><dt>{{ row[0] }}</dt><dd>{{ row[1] }}</dd></div></dl>
            <div v-if="card.events" class="event-table-wrap"><table><caption>{{ t.buttons }}</caption><thead><tr><th scope="col">{{ t.source }}</th><th v-for="event in eventTypes" :key="event" scope="col">{{ t.events[event] }}</th></tr></thead>
              <tbody><tr v-for="row in card.events" :key="row.label"><th scope="row">{{ row.label }}</th><td v-for="event in eventTypes" :key="event">{{ number(row.values[event]) }}</td></tr></tbody>
            </table></div>
          </details>
          <p class="scope-note">{{ card.note }}</p>
        </template>
        <p v-else class="section-message">{{ card.state === 'failed' ? t.failed : card.state === 'unavailable' ? t.unavailable : t.unread }}<span v-if="card.errorCode"> · {{ t.code }}: {{ card.errorCode }}</span></p>
      </article>
    </div>
    <p class="overall-limits">{{ t.limits }}</p>
  </section>
</template>
<script setup>
import { storageCleanupPresentation } from '../lib/device-storage-display.js';
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import LcdHardwareEvidence from './LcdHardwareEvidence.vue';
import { diagnosticBuildIdentity } from '../lib/firmware-build-reference.js';
import { firmwareSourceRows, firmwareOwnerEvidenceText } from '../lib/firmware-reference-presentation.js';
import { normalizeRuntimeDiagnostics, memorySampleEvidenceKey } from '../lib/device-info.js';
import { infoEnglish, infoGerman } from '../i18n/info.js';
import { readTimeEstimate, formatReadDuration } from '../lib/read-time-estimate.js';
import { diagnosticSectionKeys, normalizeDiagnosticSectionData, normalizeStorageDiagnostics } from '../lib/diagnostic-snapshot.js';
import { normalizeBuildDiagnostics, buildDiagnosticBoard } from '../lib/lcd-build-diagnostics.js';
import { normalizeFlashDiagnostics, flashManufacturer, hexByte, supportsFlashDiagnostics } from '../lib/flash-diagnostics.js';
import { normalizeBootDiagnostics, formatHexWord } from '../lib/boot-diagnostics.js';
import { formatBatteryVoltage, normalizePowerDiagnostics, formatSamplingSkipPercent } from '../lib/power-diagnostics.js';
import { derivePowerProvenance, powerProvenancePresentation } from '../lib/power-provenance.js';
import { supportsStagedGroupProfile, normalizeStagedGroupProfile } from '../lib/staged-group-profile.js';
import { supportsGroupCopyProfile, normalizeGroupCopyProfile } from '../lib/group-copy-profile.js';
import { summarizeGroupStorage } from '../lib/group-storage-summary.js';
import { normalizeStartupDiagnostics, startupDiagnosticRows, startupDiagnosticsText, startupStorageIntervals, startupMountPresentation, supportsWriteProfileDiagnostics, normalizeWriteProfileDiagnostics } from '../lib/startup-diagnostics.js';
import { normalizeMenuDiagnostics, normalizeMtuDiagnostics, normalizeUiDiagnostics, supportsMenuDiagnostics } from '../lib/device-extra-diagnostics.js';

const props = defineProps({
  connected: Boolean, blocked: Boolean, loading: Boolean,
  firmwareVersion: { type: String, default: '' },
  snapshot: { type: Object, default: null }, progress: { type: Object, default: null },
  readClock: { type: Number, default: 0 }, interrupted: Boolean,
  locale: { type: String, default: 'de_DE' },
});
const emit = defineEmits(['read', 'export']);
const de = computed(() => props.locale.startsWith('de'));
const pick = (german, english) => de.value ? german : english;
const t = computed(() => ({
  eyebrow: pick('GERÄTEDIAGNOSE', 'DEVICE DIAGNOSTICS'),
  title: pick('Eine Abfrage, alle verfügbaren Werte', 'One read, all available values'),
  readable: pick('Bereiche ausgelesen', 'sections read'),
  intro: pick('Die Bereiche werden nacheinander über Bluetooth gelesen. Bei langsamer Verbindung kann das länger dauern.', 'Sections are read over Bluetooth in sequence. A slow connection can take longer.'),
  read: pick('Alle Diagnosewerte auslesen', 'Read all diagnostic values'), reading: pick('Diagnose wird gelesen …', 'Reading diagnostics …'),
  progress: pick('Fortschritt der Geräteabfrage', 'Device read progress'),
  elapsed: pick('Vergangen', 'Elapsed'), remaining: pick('Noch ca.', 'Estimated time left'),
  waiting: pick('Warte auf Geräteantwort …', 'Waiting for the device to respond …'),
  estimating: pick('Restzeit wird ermittelt …', 'Estimating time remaining …'),
  interrupted: pick('Die Abfrage wurde unterbrochen. Prüfe die Bluetooth-Verbindung und versuche es erneut.', 'The read was interrupted. Check the Bluetooth connection and try again.'),
  export: pick('Gesamtdiagnose speichern', 'Save combined diagnostics'),
  empty: pick('Bereit zum Auslesen. Noch keine Gesamtaufnahme.', 'Ready to read. No combined snapshot yet.'),
  disconnected: pick('Zum Auslesen zuerst mit dem Allmiibo verbinden.', 'Connect to the Allmiibo before reading.'),
  historical: pick('Getrennt: Die angezeigten Werte stammen aus der früheren Abfrage.', 'Disconnected: these values belong to an earlier read.'),
  snapshot: pick('Momentaufnahme der letzten Abfrage. Kein laufender Messwert.', 'Snapshot from the last read, not a live measurement.'),
  started: pick('Beginn', 'Started'), completed: pick('Abschluss', 'Completed'), observed: pick('Abgerufen', 'Read at'),
  details: pick('Technische Werte anzeigen', 'Show technical values'),
  states: { unknown: pick('Noch offen', 'Not read'), available: pick('Ausgelesen', 'Read'), unavailable: pick('Nicht verfügbar', 'Unavailable'), failed: pick('Abfrage fehlgeschlagen', 'Read failed') },
  failed: pick('Dieser Bereich konnte nicht gültig gelesen werden. Die anderen Ergebnisse bleiben erhalten.', 'This section could not be read and validated. Other results remain available.'),
  unavailable: pick('Diese Werte stellt die Firmware oder Verbindung nicht bereit.', 'These values are not provided by the firmware or connection.'),
  unread: pick('Noch nicht abgefragt.', 'Not requested yet.'), code: pick('Code', 'Code'),
  yes: pick('Ja', 'Yes'), no: pick('Nein', 'No'), absent: pick('Nicht erfasst', 'Not recorded'),
  limits: pick('Nur lesend: kein Neustart, keine Änderung an Dateien oder Einstellungen. Die Bereiche werden nacheinander gelesen; Abrufzeiten sind keine Messzeitpunkte der gespeicherten Werte. Ein gelesener Bericht ersetzt keinen Tasten-, NFC-, Funk- oder Belastungstest.', 'Read only: no restart or file/settings changes. Sections are read sequentially; read timestamps are not measurement times of cached values. Reading a report does not replace button, NFC, radio or load testing.'),
  source: pick('Quelle', 'Source'), buttons: pick('Tastenereignisse der Einstellungsdiagnose', 'Button events from settings diagnostics'),
  events: { press: pick('Drücken', 'Press'), release: pick('Loslassen', 'Release'), short: pick('Kurz', 'Short'), long: pick('Lang', 'Long'), repeat: pick('Wiederholt', 'Repeat') },
}));
const buildIdentity = computed(() => diagnosticBuildIdentity({firmwareVersion: props.firmwareVersion, boot: validSnapshot.value?.sections.boot?.data, build:validSnapshot.value?.sections.build?.data}));
const unsignedFirmware = computed(() => ['unsigned-application','unsigned-development-application'].includes(buildIdentity.value.packageReference?.artifactStatus));
const referenceLabel = computed(() => unsignedFirmware.value ? pick('Firmwarebau', 'Firmware build') : pick('Paketreferenz', 'Package reference'));
const sourceRows = computed(() => firmwareSourceRows(buildIdentity.value.packageReference, de.value));
const ownerEvidenceText = computed(() => firmwareOwnerEvidenceText(buildIdentity.value.packageReference, de.value));
const referenceRelation = computed(() => ({
  'no-package-reference': pick('Für diese OLED-Version ist keine Paketreferenz hinterlegt.', 'No package reference is available for this OLED version.'),
  unknown: pick('Version nicht erfasst', 'Version not recorded'),
  'different-version': pick('Andere gemeldete Version', 'Different reported version'),
  'different-counter': pick('Gleiche Version, anderer Zähler', 'Same version, different counter'),
  'version-only': pick('Nur Version stimmt überein; Zähler unbekannt', 'Version matches; counter unknown'),
  'version-and-counter': pick('Version und Zähler stimmen überein; App-Hash nicht geprüft', 'Version and counter match; application hash not verified'),
})[buildIdentity.value.referenceRelation]);
const eventTypes = ['press', 'release', 'short', 'long', 'repeat'];
const number = value => Number.isSafeInteger(value) && value >= 0 ? String(value) : '—';
const signed = value => Number.isSafeInteger(value) ? String(value) : '—';
const bytes = value => Number.isSafeInteger(value) && value >= 0
  ? value >= 1024 ? `${(value / 1024).toFixed(2)} KiB (${value} B)` : `${value} B` : '—';
const ms = value => Number.isSafeInteger(value) && value >= 0 ? `${value} ms` : '—';
const yesNo = value => typeof value === 'boolean' ? value ? t.value.yes : t.value.no : '—';
const hex = value => formatHexWord(value) || '—';
const validTime = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value ? value : null;
const displayTime = value => value.replace('T', ' ').replace('Z', ' UTC');
const validSnapshot = computed(() => props.snapshot?.schemaVersion === 1 && props.snapshot?.sections && typeof props.snapshot.sections === 'object' ? props.snapshot : null);
// A new sequential read must not display the previous report's completion time
// as though the pending operation had already completed.
const startedAt = computed(() => props.loading ? null : validTime(validSnapshot.value?.startedAt));
const completedAt = computed(() => props.loading ? null : validTime(validSnapshot.value?.completedAt));
const canExport = computed(() => !!validSnapshot.value && !props.loading);
function read() { if (props.connected && !props.blocked && !props.loading) emit('read'); }
function exportSnapshot() { if (canExport.value) emit('export', props.snapshot); }
function section(id, title, normalizer, present) {
  const source = props.loading ? activeProgress.value?.sections[id] : validSnapshot.value?.sections[id];
  let state = ['available', 'unavailable', 'failed'].includes(source?.state) ? source.state : 'unknown';
  let data = null;
  if (state === 'available') {
    try { data = normalizer(source.data); } catch { data = null; }
    if (!data) state = 'failed';
  }
  const errorCode = state === 'failed' && typeof source?.errorCode === 'string' && /^[A-Z][A-Z0-9_]{0,47}$/.test(source.errorCode) ? source.errorCode : null;
  return { id, title, state, observedAt: validTime(source?.observedAt), errorCode, summary: [], details: [], ...(data ? present(data) : {}) };
}
const runtime = data => ({
  sampleNote: (de.value ? infoGerman : infoEnglish)[memorySampleEvidenceKey(data.memorySamples)].replace('{count}', String(data.memorySamples)),
  summary: [[pick('Freier Anwendungs-Heap / Pool', 'Free application heap / pool'), `${bytes(data.heapFreeBytes)} / ${bytes(data.heapPoolBytes)}`]],
  details: [
    [pick('Größter freier Heap-Block', 'Largest free heap block'), bytes(data.largestFreeBlockBytes)],
    [pick('Kleinster beobachteter freier Heap', 'Smallest sampled free heap'), bytes(data.sampledMinFreeBytes)],
    [pick('Kleinster beobachteter größter Block', 'Smallest sampled largest block'), bytes(data.sampledMinLargestBlockBytes)],
    [pick('Maximal belegte Heap-Nutzdaten', 'Maximum allocated heap payload'), bytes(data.maxAllocatedPayloadBytes)],
    [pick('Reservierter Stackbereich', 'Reserved stack region'), bytes(data.stackReservedBytes)],
    [pick('Unberührter Stack seit Anwendungsstart', 'Untouched stack since application entry'), data.stackMinFreeBytes === null ? t.value.absent : bytes(data.stackMinFreeBytes)],
    [pick('Speicherstichproben', 'Memory samples'), number(data.memorySamples)],
    [pick('Fehlgeschlagene Zuteilungen', 'Failed allocations'), number(data.allocationFailures)],
    [pick('BLE-Warteschlangenüberläufe', 'BLE queue overflows'), number(data.queueOverflows)],
    [pick('BLE-Trennungen / Zeitüberschreitungen', 'BLE disconnects / timeouts'), `${number(data.disconnects)} / ${number(data.timeouts)}`],
    [pick('Letzte lokale BLE-Ursache / HCI', 'Last local BLE cause / HCI'), `${number(data.lastLocalBleCause)} / ${number(data.lastHciReason)}`],
    [pick('VFS-Fehlerzähler / letzter Code', 'VFS error count / last code'), `${number(data.vfsErrors)} / ${signed(data.lastVfsError)}`],
    [pick('Letzter VFS-Befehl', 'Last VFS command'), number(data.lastVfsCommand)],
    ...(data.vfsOperation?[
      [pick('VFS-Sitzung / Operationszähler','VFS session / operation counter'),`${number(data.vfsOperation.sessionGeneration)} / ${number(data.vfsOperation.operationCount)}`],
      [pick('Gebundener Fehler: Sitzung / Operation / Anfragechunk','Bound error: session / operation / request chunk'),data.vfsOperation.lastError?.bound?`${data.vfsOperation.lastError.sessionGeneration} / ${data.vfsOperation.lastError.operation} / ${data.vfsOperation.lastError.requestChunk}`:pick('Keine gültige Anfragebindung','No valid request binding')],
      [pick('Fehlercode / zugehöriges Kommando','Error code / associated command'),data.vfsOperation.lastError?`${signed(data.vfsOperation.lastError.code)} / ${number(data.vfsOperation.lastError.opcode)}`:pick('Kein instrumentierter Fehler','No instrumented error')],
      [pick('Fehler gehört zur aktuellen VFS-Sitzung','Error belongs to current VFS session'),data.vfsOperation.lastError?.bound?yesNo(data.vfsOperation.lastError.belongsToCurrentSession):t.value.absent],
      [pick('VFS-Zähler gesättigt','VFS counters saturated'),yesNo(data.vfsOperation.countersSaturated)],
    ]:[]),
  ],
  note: pick('Seit Geräteneustart. Stichproben können Spitzen übersehen; der Heap ist nur ein Teil des Chip-RAMs. Reservierter Stack ist kein gemessener freier Stack. VFS-Zähler können auch abgelehnte Anfragen enthalten.', 'Since device restart. Samples may miss peaks; the heap is only part of chip RAM. Reserved stack is not measured free stack. VFS counts may include rejected requests.'),
});
function startup(data) {
  const rows = startupDiagnosticRows(data), text = startupDiagnosticsText(props.locale);
  const mount = startupMountPresentation(data, props.locale);
  const complete = data.phaseMask === 63, intervals = rows.slice(1).filter(row => row.sincePreviousMilliseconds !== null);
  const longest = complete ? intervals.reduce((best, row) => !best || row.sincePreviousMilliseconds > best.sincePreviousMilliseconds ? row : best, null) : null;
  return {
    mount,
    summary: [[pick('Anwendungsstart bis erste Verarbeitung', 'Application start to first dispatch'), complete ? ms(rows.at(-1).elapsedMilliseconds) : pick('Unvollständige Aufzeichnung', 'Incomplete recording')],
      ...(longest ? [[pick('Längster gemessener Abschnitt', 'Longest measured interval'), `${text.phases[longest.id]} · ${ms(longest.sincePreviousMilliseconds)}`]] : []),
      ...(mount?.rows.length ? mount.rows.slice(data.mount.result === 0 ? 1 : 0,3) : [])],
    details: [...rows.map(row => [text.phases[row.id], row.elapsedMilliseconds === null ? t.value.absent : `${ms(row.elapsedMilliseconds)}${row.sincePreviousMilliseconds === null ? '' : ` (+${ms(row.sincePreviousMilliseconds)})`}`]),
      ...startupStorageIntervals(data).map(row => [text.intervals[row.id], row.milliseconds === null ? t.value.absent : ms(row.milliseconds)])],
    note: pick('Gespeicherte Marken dieses Anwendungsstarts. Beginn: Speicherinitialisierung. Bootloader/früher SDK-Start fehlen; die Marken beweisen keine sichtbare Displayausgabe.', 'Cached markers of this application start, beginning at storage initialization. Bootloader/early SDK startup are excluded; markers do not prove visible display output.'),
  };
}
function boot(data) {
  const version = data.softDeviceVersion === null ? '—' : `${Math.floor(data.softDeviceVersion / 1000000)}.${Math.floor(data.softDeviceVersion / 1000) % 1000}.${data.softDeviceVersion % 1000}`;
  return { summary: [[pick('Chip / Flash / RAM', 'Chip / flash / RAM'), `${hex(data.chipPart)} · ${bytes(data.flashBytes)} / ${bytes(data.ramBytes)}`],
    ['SoftDevice', data.softDeviceValid ? `S${data.softDeviceVariant} ${version} · FWID ${hex(data.softDeviceFwid)}` : t.value.absent]],
    details: [
      [pick('Anwendungszähler / Bootloaderzähler', 'Application counter / bootloader counter'), `${number(data.applicationCounter)} / ${number(data.bootloaderCounter)}`],
      [pick('Bootadresse / Quelle', 'Boot address / source'), `${hex(data.bootAddress)} / ${data.bootAddressSource}`],
      [pick('Settings-CRC gültig', 'Settings CRC valid'), yesNo(data.settingsCrcValid)],
      [pick('Bootbereich', 'Boot region size'), bytes(data.bootRegionBytes)],
      [pick('Bootbereich SHA-256', 'Boot region SHA-256'), data.bootRegionSha256 || '—'],
    ],
    note: pick('Die gespeicherten Zähler sind keine bestätigten Codeversionen. Der Fingerabdruck ist weder Sicherung noch Nachweis der Platinenkompatibilität.', 'Stored counters are not confirmed code versions. The fingerprint is neither a backup nor proof of board compatibility.'),
  };
}
const power = data => {
  const sections=validSnapshot.value?.sections;
  const context=derivePowerProvenance(data,{firmwareVersion:props.firmwareVersion,
    boot:sections?.boot?.data,build:sections?.build?.data,recovery:sections?.storage?.data?.recovery});
  const presentation=powerProvenancePresentation(context,props.locale);
  return {
  summary: [[presentation.voltageLabel, formatBatteryVoltage(data.batteryMillivolts, props.locale) ?? t.value.absent],
    [presentation.sleepLabel, data.sampleCollected ? `${number(data.configuredSleepSeconds)} s` : t.value.absent]],
  details: [[pick('Resetregister beim Anwendungsstart', 'Reset register at application start'), hex(data.resetReasonRaw)],
    [pick('Batteriestichprobe vorhanden', 'Battery sample collected'), yesNo(data.sampleCollected)],
    [pick('Alter der Spannungsmessung bei der Geräteabfrage', 'Voltage sample age at device query'),
      data.schemaVersion < 3 ? pick('Von dieser Firmware nicht gemeldet', 'Not reported by this firmware')
        : data.sampleAgeMilliseconds == null ? pick('Unbekannt', 'Unknown') : `${data.sampleAgeMilliseconds} ms`],
    [pick('LiPo-Modus / Ladeanzeige', 'LiPo mode / charge indication'), `${data.sampleCollected ? yesNo(data.lipoMode) : t.value.absent} / ${data.voltageValid && data.lipoMode ? yesNo(data.chargingActive) : t.value.absent}`],
    [pick('Herkunft der Einstellungen', 'Settings origin'),presentation.settingsLabel],
    ...(data.sampling ? [[presentation.rawVoltageLabel, formatBatteryVoltage(data.sampling.rawMillivolts, props.locale) ?? t.value.absent],
      ...(data.schemaVersion === 4 ? [
        [pick('ADC-Rohcode (10 Bit)', 'Raw ADC code (10-bit)'), data.sampling.adcCounts ?? t.value.absent],
        [pick('ADC-Eingang, nominal', 'Nominal ADC input'), formatBatteryVoltage(data.sampling.adcInputMillivolts, props.locale) ?? t.value.absent],
      ] : []),
      [pick('ADC-Messversuche seit Start', 'ADC attempts since boot'), number(data.sampling.attempts)],
      [pick('Im Leerlauf ausgelassen', 'Idle samples skipped'), number(data.sampling.idleSkips)],
      [pick('Anteil ausgelassener Messungen seit Start', 'Share of skipped measurements since boot'), formatSamplingSkipPercent(data, props.locale) ?? t.value.absent],
      [pick('Fehlgeschlagene Messversuche', 'Failed measurement attempts'), number(data.sampling.failures)]] : [])],
  note: presentation.note+' '+pick('Gespeicherte Register-/Spannungswerte, keine aktuelle USB-Erkennung und kein gesicherter Nachweis der Aufwachursache. ADC-Zähler sind keine Strom- oder Kapazitätsmessung.', 'Cached register/voltage values, not current USB detection or proven wake-cause diagnosis. ADC counts do not measure current or capacity.'),
  };
};
function drives(data) {
  return { summary: data.length ? data.map(drive => [`${drive.label}:`, drive.status === 0 ? `${bytes(drive.freeBytes)} ${pick('frei von', 'free of')} ${bytes(drive.totalBytes)}` : `${pick('Status', 'Status')} ${number(drive.status)}`]) : [[pick('Laufwerke', 'Drives'), pick('Keine gemeldet', 'None reported')]], details: [],
    note: pick('Freier Dateisystemplatz ist kein freier RAM. Der Stand kann sich nach Schreibzugriffen ändern.', 'Free filesystem space is not free RAM. Values may change after writes.') };
}
function storage(data) {
  const { info, layout } = data;
  const cleanup = storageCleanupPresentation(data.cleanup, props.locale);
  return { summary: [[pick('Dateisystem E:', 'Filesystem E:'), ['—', 'SPIFFS', 'LittleFS', 'Packed LittleFS (PFS1)'][info.backend]],
    [pick('Eingebunden', 'Mounted'), yesNo(info.mounted)], ...(cleanup ? [cleanup.rows[0]] : [])],
    details: [
      ...(cleanup ? cleanup.rows.slice(1) : []),
      [pick('Metadaten pro Eintrag', 'Metadata per entry'), bytes(info.metaLen)],
      [pick('Pfad-/Namensgrenze', 'Path/name limit'), `${number(info.pathMax)} / ${number(info.nameMax)} B`],
      ...(layout ? [
        [pick('Flashbereich / Blockgröße', 'Flash region / block size'), `${bytes(layout.flashBytes)} / ${bytes(layout.blockSize)}`],
        [pick('Blockanzahl', 'Block count'), number(layout.blockCount)],
        [pick('Lese-/Programmiereinheit', 'Read/program unit'), `${bytes(layout.readSize)} / ${bytes(layout.progSize)}`],
        [pick('Konfigurierte LittleFS-Cachegröße', 'Configured LittleFS cache size'), bytes(layout.cacheSize)],
        [pick('Zielgröße je Packdatei', 'Target size per packed file'), bytes(layout.shardTarget)],
        [pick('Maximale Packdateien / offene Handles', 'Maximum packed files / open handles'), `${number(layout.maxShards)} / ${number(layout.maxHandles)}`],
        [pick('Speicherkern SHA-256', 'Storage engine SHA-256'), layout.engineSha256],
      ] : [[pick('Geometrie/Cachekonfiguration', 'Geometry/cache configuration'), t.value.absent]]),
    ], note: pick('Konfigurationswerte des Geräts. Die Cachegröße ist keine Messung der Cachebelegung, Trefferquote oder gesamten RAM-Nutzung.', 'Device configuration values. Cache size does not measure cache occupancy, hit rate or total RAM use.') + (cleanup ? ' ' + cleanup.note : ''),
  };
}
function mtu(data) {
  const link = data.link;
  const phy = value => value === null ? t.value.absent : value === 2 ? '2M' : '1M';
  const interval = units => units === null ? t.value.absent : `${String(units * 1.25).replace('.', pick(',', '.'))} ms`;
  return {
    summary: [[pick('Aktuelle ATT-MTU laut Firmware', 'Current ATT MTU reported by firmware'), data.effectiveAttMtu === null ? t.value.absent : number(data.effectiveAttMtu)],
      [pick('Aktuelle GATT-Wertkapazität', 'Current GATT value capacity'), data.gattValueCapacity === null ? t.value.absent : bytes(data.gattValueCapacity)],
      ...(link ? [
        [pick('Ausgehandeltes Verbindungsintervall', 'Negotiated connection interval'), interval(link.connectionIntervalUnits)],
        [pick('Aktueller Funkmodus RX / TX', 'Current radio PHY RX / TX'), `${phy(link.rxPhy)} / ${phy(link.txPhy)}`],
      ] : [])],
    details: [[pick('Grenze für nächste Verbindung', 'Next connection limit'), number(data.nextConnectionAttMtu)],
      [pick('Konfigurierte maximale ATT-MTU', 'Configured maximum ATT MTU'), number(data.configuredMaxAttMtu)],
      [pick('Dateiclient bereit / Dateimodus', 'File client ready / file mode'), `${yesNo(data.sessionReady)} / ${yesNo(data.fileMode)}`],
      [pick('Übertragung im Leerlauf', 'Transfer idle'), yesNo(data.transferIdle)],
      ...(data.experiment ? [
        [pick('Test 1: Ereignisverlängerung konfiguriert','Test 1: event extension configured'),yesNo(data.experiment.eventLengthExtensionEnabled)],
        [pick('Nominelle Ereignislänge (Konfiguration)','Nominal event length (configuration)'),interval(data.experiment.nominalEventLengthUnits)],
        [pick('Letztes Ergebnis der Testumschaltung','Last test option request result'),data.experiment.lastOptionResult === null ? t.value.absent : hex(data.experiment.lastOptionResult)]
      ] : []),
      ...(link ? [
        [pick('Funkverbindung aktiv', 'Radio link connected'), yesNo(link.connected)],
        [pick('Auslassbare Verbindungsereignisse', 'Peripheral latency events'), link.slaveLatency === null ? t.value.absent : number(link.slaveLatency)],
        [pick('Verbindungsüberwachung', 'Supervision timeout'), link.supervisionTimeoutUnits === null ? t.value.absent : ms(link.supervisionTimeoutUnits * 10)],
        [pick('PHY-Anforderung ausstehend', 'PHY request pending'), yesNo(link.phyRequestPending)],
        [pick('Lokale PHY-Anfragen', 'Local PHY requests'), number(link.phyRequestAttempts)],
        [pick('Letztes lokales Anfrageergebnis', 'Last local request result'), link.lastPhyRequestResult === null ? t.value.absent : hex(link.lastPhyRequestResult)],
        [pick('Letzter PHY-Ereignisstatus', 'Last PHY event status'), link.lastPhyUpdateStatus === null ? t.value.absent : link.lastPhyUpdateStatus === 42 ? hex(42) + ' · ' + pick('Zeitlicher Konflikt (PHY nicht neu bestätigt)','Procedure collision (PHY not newly confirmed)') : hex(link.lastPhyUpdateStatus)],
      ] : [])],
    note: (data.effectiveAttMtu === null
      ? pick('Für diese Verbindung hat die Firmware keine aktuelle ATT-MTU gemeldet. Die unten angezeigten Grenzen sind Einstellungen für die Verbindung.', 'The firmware reported no current ATT MTU for this connection. The limits below are connection settings.')
      : pick('Die Firmware meldet die ausgehandelte ATT-MTU. Die GATT-Wertkapazität gibt an, wie viele Bytes in einen einzelnen GATT-Wert passen.', 'The firmware reports the negotiated ATT MTU. The GATT value capacity gives the number of bytes one GATT value can hold.')) +
      (link ? pick(' Intervall und Funkmodus stammen aus Bluetooth-Verbindungsereignissen. 2M ist die Funkdatenrate, keine gemessene Dateiübertragungsgeschwindigkeit. Eine erfolgreiche Anfrage allein bestätigt noch keinen Wechsel auf 2M.',
        ' Interval and PHY come from Bluetooth connection events. 2M is the radio data rate, not measured file throughput. A successful request alone does not confirm a switch to 2M.') : '') +
      (data.experiment ? pick(' Die Testoption ist eine globale Funkstack-Konfiguration, keine ausgehandelte oder gemessene Funkzeit. Sie bleibt beim Neuverbinden bestehen; nach Geräteneustart ist sie AUS.', ' The test option is global radio-stack configuration, not negotiated or measured airtime. It persists across reconnection and is OFF after device restart.') : ''),
  };
}
function ui(data) {
  if (data.sessions === 0) {
    return {
      summary: [[pick('Gezählte Einstellungssitzungen', 'Counted settings sessions'), '0']],
      note: pick('Seit dem Neustart wurde keine Einstellungssitzung erfasst. Öffne zum Testen am Gerät die Einstellungen, drücke dort die Mitte und lies die Diagnose erneut aus. Tastendrücke im Hauptmenü liegen außerhalb dieser Messung.',
        'No settings session was recorded since restart. To test the middle button, open Settings on the device, press it there and read diagnostics again. Main menu presses are outside this measurement.'),
    };
  }
  const attempt = (label, value) => [label, `${pick('Anzahl', 'Count')} ${number(value.count)} · ${pick('Auswahl', 'selection')} ${number(value.selection)} · ${pick('Fokus', 'focus')} ${number(value.focus)} · ${pick('Stufe', 'stage')} ${number(value.stage)} · ${pick('Speichern', 'save')} ${signed(value.saveResult)}`];
  return { summary: [[pick('Einstellungsdiagnose aktiv', 'Settings diagnostics active'), yesNo(data.active)],
    [pick('Gezählte Einstellungssitzungen', 'Counted settings sessions'), number(data.sessions)]],
    details: [[pick('Höchster Warteschlangenstand', 'Queue high-water count'), number(data.queueHighWater)],
      attempt(pick('Letzter kurzer Mitteldruck', 'Last short middle press'), data.shortAttempt),
      attempt(pick('Letzter langer Mitteldruck', 'Last held middle press'), data.longAttempt)],
    events: [
      { label: pick('Links roh', 'Left raw'), values: data.rawEvents.left }, { label: pick('Mitte roh', 'Middle raw'), values: data.rawEvents.center },
      { label: pick('Rechts roh', 'Right raw'), values: data.rawEvents.right }, { label: pick('Mitte eingereiht', 'Middle queued'), values: data.centerPosted },
      { label: pick('Mitte verworfen', 'Middle dropped'), values: data.centerDropped }, { label: pick('Mitte zugestellt', 'Middle delivered'), values: data.centerDelivered },
    ],
    note: pick('Die Zähler gelten für die aktuelle/letzte Einstellungsansicht. Tastendrücke im Hauptmenü liegen außerhalb dieser Messung.', 'Current/last settings view only. Main menu presses are outside this measurement.'),
  };
}
function firstMenu(data) {
  let state;
  if (!data.menuEntered) state = pick('Hauptmenü noch nicht geöffnet', 'Main menu has not opened yet');
  else if (data.leftBeforeSelection) state = pick('Hauptmenü ohne App-Auswahl verlassen', 'Left the main menu before selecting an app');
  else if (!data.selectionAttempted) state = pick('Hauptmenü geöffnet, keine App ausgewählt', 'Main menu opened, no app selected');
  else if (!data.launcherReturned) state = pick('App-Auswahl erfasst, Rückkehr des Startaufrufs offen', 'App selection recorded, launcher has yet to return');
  else state = data.targetActive ? pick('Gewählte App ist beim Abschluss aktiv', 'Selected app active when launch finished')
    : pick('Beim Abschluss war die gewählte App nicht aktiv', 'Selected app was inactive when launch finished');
  const names = {2: pick('Amiibo-Emulator', 'Amiibo Emulator'), 3: pick('Amiibo-Datenbank', 'Amiibo Database'), 4: 'AmiiboLink',
    5: pick('Videoplayer', 'Video Player'), 6: pick('Bluetooth-Dateiübertragung', 'Bluetooth File Transfer'),
    7: pick('Einstellungen', 'Settings'), 8: pick('Kartenemulator', 'Card Emulator'), 9: pick('Spiele', 'Games')};
  const appName = id => id === null ? pick('Noch nicht erfasst', 'Not recorded yet') : names[id] ?? `App ${id}`;
  const drawPair = (label, icon) => label === null ? pick('Noch kein Zeichenaufruf erfasst', 'No draw call recorded yet')
    : `${appName(label)} / ${icon === null ? pick('Kein Symbol in der Mitte', 'No icon at center') : appName(icon)}`;
  const summary = [[pick('Erste Menüauswahl', 'First menu selection'), state]];
  if (data.selectionAttempted) {
    summary.push([pick('Gewählte App', 'Selected app'), names[data.targetAppId] ?? `App ${data.targetAppId}`]);
  }
  if (data.launcherReturned) summary.push([pick('Dauer des App-Startaufrufs', 'Time in app launch call'), ms(data.launchCallMilliseconds)]);
  if (data.menuEntered) {
    const count = key => data.countsSaturated && data.centerCounts[key] === 255 ? '≥255' : number(data.centerCounts[key]);
    summary.push([pick('Mitteltaste · Drücken / Loslassen / Kurz', 'Middle button · press / release / short'),
      ['press','release','short'].map(count).join(' / ')]);
  }
  const details = [];
  if (data.schemaVersion === 2) {
    const back = data.lastAppReturn;
    summary.push([pick('Letzte Rückkehr aus einer App', 'Last return from an app'), back
      ? `${appName(back.sourceAppId)} → ${pick('Hauptmenü', 'Main menu')}`
      : pick('Seit Neustart noch keine Rückkehr erfasst', 'No app return recorded since restart')]);
    if (back) {
      summary.push([pick('Gewünschter Menüfokus bei Rückkehr', 'Requested menu focus on return'), appName(back.targetAppId)]);
      summary.push([pick('Erster Zeichenaufruf · Name / Symbol', 'First draw call · label / icon'),
        drawPair(back.firstLabelAppId, back.firstIconAppId)]);
      summary.push([pick('Veraltete Eingaben verworfen', 'Stale input events discarded'),
        back.staleEventsDiscarded === 65535 ? '≥65535' : number(back.staleEventsDiscarded)]);
      details.push([pick('Letzter Zeichenaufruf · Name / Symbol', 'Last draw call · label / icon'),
        drawPair(back.lastLabelAppId, back.lastIconAppId)]);
      details.push([pick('Eingabekontext · App / Hauptmenü', 'Input context · app / main menu'),
        `${number(back.sourceContext)} / ${number(back.targetContext)}`]);
    }
  } else {
    summary.push([pick('Rückkehr aus einer App', 'Return from an app'),
      pick('Firmware liefert nur die erste Menüauswahl (v1)', 'Firmware reports first menu selection only (v1)')]);
  }
  return {summary, details, note: pick('Die erste Menüauswahl und die letzte Rückkehr aus einer App sind getrennte Firmware-Beobachtungen. Die Dauer endet bei der Rückkehr des Startaufrufs. Zeichenaufrufe beweisen nicht, wann die Pixel auf dem Gerät sichtbar wurden.',
    'First menu selection and the last return from an app are separate firmware observations. Timing ends when the launcher call returns. Draw calls do not establish when pixels became visible on the physical device.')};
}
const includeMenu = computed(() => props.loading ? props.progress?.total >= diagnosticSectionKeys(true).length
  : validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections, 'menu') : supportsMenuDiagnostics(props.firmwareVersion));
const includeFlash = computed(() => props.loading ? props.progress?.total >= diagnosticSectionKeys(true, true).length
  : validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections, 'flash') : supportsFlashDiagnostics(props.firmwareVersion));
const includeBuild = computed(() => props.loading ? props.progress?.total >= diagnosticSectionKeys(true,true,true).length
  : validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections,'build') : Boolean(buildDiagnosticBoard(props.firmwareVersion)));
const includeStagedGroupProfile = computed(() => validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections,'stagedGroupProfile')
  : supportsStagedGroupProfile(props.firmwareVersion));
const includeGroupCopyProfile = computed(() => validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections,'groupCopyProfile')
  : supportsGroupCopyProfile(props.firmwareVersion));
function groupCopyRows(data) {
  const sections = props.loading ? activeProgress.value?.sections : validSnapshot.value?.sections;
  const timing = sections?.stagedGroupProfile;
  const summary = summarizeGroupStorage(data, timing?.state === 'available' ? timing.data : null);
  const mode = value => value === 0 ? pick('A · bisherige Planung','A · existing plan')
    : pick('B · Versuch freigeschaltet','B · experiment enabled');
  const stateNote = {
    matched:pick('Kopierzähler und Gerätezeiten haben passende Sequenznummern.', 'Copy counters and device timings have matching sequence numbers.'),
    changed:pick('Zwischen den Abfragen hat sich die Messfolge geändert. Kopierzähler und Zeiten werden nicht zusammengeführt.', 'The sequence changed between reads. Copy counters and timings are not combined.'),
    unavailable:pick('Keine passende Gerätezeit verfügbar.', 'No matching device timing is available.'),
    empty:pick('Seit dem Start noch keine erfolgreiche Gruppe erfasst.', 'No successful group recorded since startup.'),
  }[summary.timingState];
  return {
    summary:[
      [pick('Aktuelle Gruppenplanung','Current group plan'),mode(data.activeMode)],
      [pick('Mitkopierte alte Nutzdaten','Old payload copied'),bytes(summary.oldPayloadBytes)],
      [pick('Frühe Segmentwechsel / erfasste Gruppen','Early shard changes / recorded groups'),`${summary.earlyShardChanges} / ${data.samples.length}`],
      ...(summary.deviceMilliseconds === null ? [] : [[pick('Gerätezeit dieser Gruppen','Device time for these groups'),`${summary.deviceMilliseconds.toLocaleString(pick('de-DE','en-US'),{maximumFractionDigits:1})} ms`]]),
    ],
    details:summary.samples.flatMap(row => [
      [`#${row.serial} · ${pick('Planung / früher Wechsel','Plan / early change')}`,`${mode(row.mode)} / ${yesNo(row.earlyNewShard)}`],
      [`#${row.serial} · ${pick('Alteinträge / Altdateien','Old entries / old files')}`,`${row.oldRecords} / ${row.oldFiles}`],
      [`#${row.serial} · ${pick('Alte Nutzbytes','Old payload bytes')}`,bytes(row.oldPayloadBytes)],
      [`#${row.serial} · ${pick('Segmente vorher / nachher','Shards before / after')}`,`${row.shardsBefore} / ${row.shardsAfter}`],
    ]),
    sampleNote:stateNote,
    note:pick('Die letzten zwei erfolgreichen Gruppen. Nutzbytes sind keine physischen Flash-Schreibbytes. Freigeschalteter Modus B belegt noch keinen Strategiewechsel. Ordnerfreigabe, Einzeldateien und Nachprüfung gehören nicht zu dieser Gruppenzeit.',
      'The latest two successful groups. Payload bytes are not physical flash bytes written. Enabling mode B does not establish that the strategy changed. Folder publication, individual files and post-verification are outside this group timing.'),
  };
}
function stagedGroupRows(data) {
  const ms = ticks => `${(ticks * 1000 / data.ticksPerSecond).toLocaleString(pick('de-DE','en-US'), {maximumFractionDigits: 1})} ms`;
  const label = row => `#${row.serial} · ${row.members} ${pick('Dateien','files')}`;
  return {
    summary: data.samples.length ? data.samples.map(row => [label(row),ms(row.totalTicks)])
      : [[pick('Erfolgreiche Gruppen','Successful groups'),number(0)]],
    details: data.samples.flatMap(row => [
      [`${label(row)} · ${pick('Vorprüfung','Preflight')}`,ms(row.preflightTicks)],
      [`${label(row)} · ${pick('Validierung und Planung','Validation and planning')}`,ms(row.validationAndPlanTicks)],
      [`${label(row)} · ${pick('Shard-Aufbau','Shard rebuild')}`,ms(row.rebuildTicks)],
      [`${label(row)} · ${pick('Manifest-Freigabe','Manifest publish')}`,ms(row.manifestPublishTicks)],
      [`${label(row)} · ${pick('Nachlauf','After publish')}`,ms(row.afterPublishTicks)],
      [`${label(row)} · Shard-Sync / Manifest-Sync`,`${ms(row.shardSyncTicks)} / ${ms(row.manifestSyncTicks)}`]
    ]),
    note:pick('Die Firmware erfasst die letzten zwei erfolgreichen Speicherabschlüsse. Die Sync-Zeiten sind in den Phasen enthalten.',
              'The firmware records the latest two successful storage commits. Phase times already include sync.')
  };
}
const includeWriteProfile = computed(() => validSnapshot.value ? Object.hasOwn(validSnapshot.value.sections,'writeProfile')
  : supportsWriteProfileDiagnostics(props.firmwareVersion));
function writeProfileRows(data) {
  const ms = ticks => `${(ticks*1000/data.ticksPerSecond).toFixed(3)} ms`;
  return {summary:[
    [pick('Geschützte Gruppen / Dateien','Guarded groups / files'),`${number(data.guardedGroups.successfulCount)} / ${number(data.guardedGroups.units)}`],
    [pick('Instrumentierte Dateiabschlüsse / Bytes','Instrumented file closes / bytes'),`${number(data.fileCloses.successfulCount)} / ${number(data.fileCloses.units)}`]],
    details:[['Ticks/s',number(data.ticksPerSecond)],
      ...[['guardedGroups',pick('Geschützte Gruppen','Guarded groups')],['fileCloses',pick('Dateiabschlüsse','File closes')]].flatMap(([kind,label]) => {
        const row=data[kind];return [
          [`${label} · ${pick('gesamt','total')}`,ms(row.totalTicks)],
          [`${label} · ${pick('Phasen 0–1 / 1–2 / 2–3','phases 0–1 / 1–2 / 2–3')}`,[row.phase01Ticks,row.phase12Ticks,row.phase23Ticks].map(ms).join(' / ')],
          [`${label} · Shard / Manifest Sync`,[row.shardSyncTicks,row.manifestSyncTicks].map(ms).join(' / ')]];
      })],
    note:pick('Kumuliert seit Anwendungsstart: erfolgreiche geschützte Gruppen und instrumentierte Datei-CLOSEs. Staging-Gruppen und small-create sind nicht vollständig erfasst; kein vollständiger Uploadzähler. Phasen und darin enthaltene Synczeiten nicht zum Gesamtwert addieren. 32-Bit-Zähler können überlaufen. Keine Bluetooth-Rundlaufzeit.',
      'Cumulative since application start: successful guarded groups and instrumented file CLOSEs. Staging groups and small-create are not fully covered; not a complete upload counter. Phases and nested sync times must not be added to the total. 32-bit counters may wrap. Not a Bluetooth round-trip measurement.')};
}
function buildRows(data) {
  const fault = data.previousFault;
  const kinds = {'nordic-sdk':'Nordic SDK',hardfault:'HardFault','libc-exit':'libc _exit'};
  const comparison = buildIdentity.value.firmwareReportedSourceRelation;
  return {summary:[
    [pick('Gemeldetes Buildprofil','Reported build profile'), data.board],
    [pick('Fehlernotiz vom vorigen Lauf','Fault note from previous run'), fault ? kinds[fault.kind] : pick('Keine gültige Notiz','No valid note')]],
    details:[[pick('Gemeldete SourceID','Reported SourceID'),data.sourceId],
      [pick('SourceID und Board laut Paketreferenz','SourceID and board in reference package'),
        comparison === 'matches-package' ? pick('Passend','Match') : comparison === 'differs-from-package' ? pick('Abweichung','Mismatch') : t.value.absent],
      ...(fault?.kind === 'nordic-sdk' ? [['SDK ID',hex(fault.sdkId)],['PC',fault.pc === null ? t.value.absent : hex(fault.pc)]] : []),
      ...(fault?.registers?[['CFSR',hex(fault.registers.cfsr)],['HFSR',hex(fault.registers.hfsr)]]:[])],
    note:pick('SourceID und Boardprofil stammen aus der laufenden Firmware. Eine unabhängige Platinenerkennung fehlt. Die Fehlernotiz vom vorigen Lauf enthält keine eigene Buildkennung. Bei Stromverlust kann sie verloren gehen.',
      'The SourceID and board profile come from the running firmware. Physical board identity is unverified. The previous fault note has no build identity of its own. Power loss can clear the note.')};
}
function flashRows(data) {
  return {summary: [['JEDEC', data.jedecId?.map(hexByte).join(' ') || t.value.absent],
    [pick('Herstellerkennung', 'Manufacturer code'), flashManufacturer(data.jedecId) || '—']],
    details: [[pick('Kapazitätscode im Flash-Treiber bekannt', 'Capacity code recognized by the flash driver'), data.jedecId ? yesNo(data.geometrySupported) : '—']],
    note: pick('Die Firmware hat diese Kennung bei der Speichererkennung gespeichert.', 'Firmware cached this ID during the storage probe.')};
}
const cards = computed(() => [
  section('runtime', pick('RAM und Laufzeit', 'RAM and runtime'), normalizeRuntimeDiagnostics, runtime),
  section('startup', pick('Startzeiten', 'Startup timing'), normalizeStartupDiagnostics, startup),
  section('mtu', pick('Bluetooth und MTU', 'Bluetooth and MTU'), normalizeMtuDiagnostics, mtu),
  section('drives', pick('Freier Dateispeicher', 'Free file storage'), value => normalizeDiagnosticSectionData('drives', value), drives),
  section('storage', pick('Speicherlayout und Cache', 'Storage layout and cache'), normalizeStorageDiagnostics, storage),
  ...(includeStagedGroupProfile.value ? [section('stagedGroupProfile',pick('Schreibzeit kleiner Dateigruppen','Small-file group write time'),normalizeStagedGroupProfile,stagedGroupRows)] : []),
  ...(includeGroupCopyProfile.value ? [section('groupCopyProfile',pick('Mitkopierte Bestandsdaten','Existing data copied'),normalizeGroupCopyProfile,groupCopyRows)] : []),
  ...(includeWriteProfile.value ? [section('writeProfile',pick('Schreibprofil seit Start','Write profile since startup'),normalizeWriteProfileDiagnostics,writeProfileRows)] : []),
  section('power', pick('Strom und Ruhezeit', 'Power and sleep'), normalizePowerDiagnostics, power),
  section('boot', pick('Chip, Bootloader und SoftDevice', 'Chip, bootloader and SoftDevice'), normalizeBootDiagnostics, boot),
  section('ui', pick('Tasten in den Einstellungen', 'Buttons in settings'), normalizeUiDiagnostics, ui),
  ...(includeBuild.value ? [section('build',pick('Firmwarekennung und Fehlernotiz','Firmware identity and fault note'),normalizeBuildDiagnostics,buildRows)] : []),
  ...(includeFlash.value ? [section('flash', pick('SPI-Flash-Kennung', 'SPI flash ID'), normalizeFlashDiagnostics, flashRows)] : []),
  ...(includeMenu.value ? [section('menu', pick('Hauptmenü: erster Start und Rückkehr', 'Main menu: first launch and return'), normalizeMenuDiagnostics, firstMenu)] : []),
]);
const activeProgress = computed(() => props.loading && props.connected ? props.progress : null);
const timing = computed(() => readTimeEstimate(activeProgress.value, Math.max(props.readClock, activeProgress.value.updatedAt)));
const progressLabel = computed(() => {
  const { completed, total } = activeProgress.value;
  const key = diagnosticSectionKeys(includeMenu.value, includeFlash.value,includeBuild.value,includeWriteProfile.value,includeStagedGroupProfile.value,includeGroupCopyProfile.value)[completed];
  const name = cards.value.find(card => card.id === key)?.title;
  return name ? pick(`Bereich ${completed + 1} von ${total} · ${name}`, `Section ${completed + 1} of ${total} · ${name}`)
    : pick('Abfrage wird abgeschlossen …', 'Finishing the read …');
});
const statusLabel = computed(() => {
  if (activeProgress.value) return progressLabel.value;
  if (props.interrupted) return t.value.interrupted;
  if (validSnapshot.value) return props.connected ? t.value.snapshot : t.value.historical;
  return props.connected ? t.value.empty : t.value.disconnected;
});
const availableCount = computed(() => cards.value.filter(card => card.state === 'available').length);
</script>
<style scoped>
.diagnostic-overview{margin:18px 0;padding:20px;border:1px solid #bfd2df;border-radius:16px;background:linear-gradient(145deg,#f6fafc,#eef5f9);color:#20364b}
.overview-heading,.card-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.eyebrow{margin:0 0 5px;letter-spacing:.12em;font-size:.64rem;font-weight:700;color:#507088}
h3{margin:0;font-size:1.12rem;line-height:1.4}h4{margin:0;font-size:.92rem;line-height:1.4}.overview-count{font-size:.73rem;padding:7px 10px;border-radius:20px;background:#e0ecf3;white-space:normal;max-width:100%;overflow-wrap:anywhere}
p{line-height:1.5}.intro,.overview-state{font-size:.83rem}.overview-actions{display:flex;flex-wrap:wrap;gap:10px}.overview-actions button{min-height:44px;padding:10px 14px;border:1px solid #9eb8cb;border-radius:9px;background:#fff;color:#244f71;font:inherit;font-size:.85rem;cursor:pointer}.overview-actions .primary-action{background:#215c80;border-color:#215c80;color:#fff}
button:disabled{opacity:.5;cursor:default}button:focus-visible,summary:focus-visible{outline:3px solid #66a6ce;outline-offset:3px}.snapshot-time,.section-time{font-size:.69rem;color:#64788a;overflow-wrap:anywhere}
.read-progress{margin:0 0 12px}.read-progress progress{display:block;width:100%;height:.65rem;accent-color:#215c80}.read-time{display:flex;flex-wrap:wrap;gap:.25rem 1rem;margin:.35rem 0;font-size:.8rem;color:#39576c;font-variant-numeric:tabular-nums}
.diagnostic-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0}.diagnostic-card{min-width:0;padding:15px;border:1px solid #d6e2e9;border-radius:12px;background:#fff}
.section-state{font-size:.64rem;padding:4px 7px;border-radius:12px;background:#edf1f5;color:#52697a;white-space:nowrap}.state-available .section-state{background:#e6f2eb;color:#246343}.state-failed .section-state{background:#fff0e6;color:#91501e}
.key-values,.detail-values{display:grid;gap:11px;margin:14px 0}.key-values>div,.detail-values>div{display:grid;gap:4px}.key-values dt,.detail-values dt{font-size:.73rem;color:#5e7486}.key-values dd{font-weight:650;font-size:.9rem}.key-values dd,.detail-values dd{margin:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.detail-values dd{font-size:.76rem}.technical-details{border-top:1px solid #e2eaf0;padding-top:9px}.technical-details>summary{cursor:pointer;font-size:.76rem;color:#2c668b;padding:4px 0}.scope-note,.section-message,.overall-limits{font-size:.71rem;color:var(--studio-muted)}.scope-note{margin-bottom:0}.overall-limits{margin-bottom:0}
.event-table-wrap{overflow-x:auto;margin-top:12px}table{width:100%;border-collapse:collapse;font-size:.67rem}caption{text-align:left;padding:5px 0;font-weight:600}th,td{padding:7px 5px;text-align:left;border-bottom:1px solid #e2eaf0}tbody th{font-weight:400}td{font-variant-numeric:tabular-nums}
@media(min-width:1200px){.diagnostic-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:700px){.diagnostic-overview{padding:12px}.diagnostic-grid{grid-template-columns:1fr}.overview-heading{flex-wrap:wrap}.overview-actions button{flex:1 1 230px}.card-heading{flex-wrap:wrap}}
.build-reference{margin-top:1rem;padding:.8rem;border:1px solid #cbd8e0;border-radius:.5rem}.build-reference summary{cursor:pointer}.build-reference dd{overflow-wrap:anywhere}
.sample-note{padding:10px 12px;border-left:3px solid #7596ac;background:#edf4f8;color:#294c64;font-size:.8rem;line-height:1.5;overflow-wrap:anywhere}
</style>
