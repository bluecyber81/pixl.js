<template>
  <section class="version-downloads" aria-labelledby="versions-downloads-title">
    <h3 id="versions-downloads-title" tabindex="-1">{{ de ? 'Versionen & Downloads' : 'Versions & downloads' }}</h3>
    <dl><dt>{{ de ? 'Webversion' : 'Web version' }}</dt><dd>{{ delivery.version }} · {{ publicBuild ? (de ? 'öffentliche Beta' : 'public beta') : (de ? 'private Entwicklung' : 'private development') }}</dd>
      <dt>{{ de ? 'Vom Gerät gelesene Firmware' : 'Firmware read from device' }}</dt><dd>{{ connected && version || (de ? 'Keine aktuelle Geräteverbindung' : 'No current device connection') }}</dd></dl>
    <p><a :href="delivery.portable" download>{{ de ? 'Windows-Portable (ZIP)' : 'Windows portable (ZIP)' }}</a> · {{ delivery.portableVersion }}<template v-if="!publicBuild"> · {{ de ? 'öffentliche Basis' : 'public base' }}</template>
      <template v-if="publicBuild"><br><a :href="delivery.source" download>{{ de ? 'Webquellen (ZIP)' : 'Web source (ZIP)' }}</a> · <a :href="publicDownloadPage">{{ de ? 'Alle Pakete und Prüfsummen' : 'All packages and checksums' }}</a></template></p>
    <p><a href="https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.5/mobile/index.html">{{ de ? 'Handy-Starter und Offline-Paket' : 'Phone launcher and offline package' }}</a><br>
      <a href="https://bluecyber81.github.io/pixl.js/">{{ de ? 'Android · im Browser öffnen' : 'Android · open in browser' }}</a><br>
      {{ publicBuild ? (de ? 'Auf der öffentlichen Hauptseite kannst du die Webversion nach dem ersten Online-Aufruf offline bereitstellen. Die Windows-Portable-Ausgabe startet über ihren lokalen Starter.' : 'On the public home page you can save the web version for offline use after the first online visit. The Windows portable edition runs through its local launcher.') : (de ? 'Der Link öffnet die öffentliche Website. Private Handy-Starter werden separat bereitgestellt.' : 'This link opens the public website. Private phone launchers are distributed separately.') }}</p>
    <article>
      <strong>{{ de ? 'OLED-Testversion' : 'OLED test release' }} · App88 / Test 8</strong>
      <p>SH1106 · S112 7.2.0 · SPIFFS / LittleFS</p>
      <p><a :href="deploymentPath('firmware/Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip')" download>{{ de ? 'App88 herunterladen (ZIP)' : 'Download App88 (ZIP)' }}</a> ·
        <a :href="guidePage + '#oled'">{{ de ? 'Anleitung und Geräteprüfung' : 'Guide and device checks' }}</a> ·
        <a href="https://github.com/bluecyber81/pixl.js/releases/tag/de4.6-oled-t7">{{ de ? 'Archiv · App87' : 'Archive · App87' }}</a> ·
        <a v-if="oledUpdate" :href="oledUpdate">{{ de ? 'Im OLED-Updater ansehen' : 'View in OLED updater' }}</a></p>
      <details><summary>SHA-256</summary><code>{{ oledApp88.otaSha256 }}</code> <button type="button" @click="copyDigest(oledApp88.otaSha256)">{{ de ? 'Prüfsumme kopieren' : 'Copy checksum' }}</button></details>
    </article>
    <FinalLcdRelease :de="de" />
    <TestLcdRelease :de="de" :connected="connected" :busy="busy" @prepare="$emit('prepare-lcd-test')" />
    <p><a :href="systemGuide">{{ de ? 'Z21-Komplettpaket mit App719 · Download und Voraussetzungen' : 'Z21 full package with App719 · download and requirements' }}</a><br>
      <a :href="migrationGuide">{{ de ? 'Umstellung von SPIFFS · PREP600, Raw128-Sicherung und App719' : 'SPIFFS migration · PREP600, Raw128 backup and App719' }}</a></p>
    <ConnectedLcd :connected="connected" :version="version" :boot="boot" :locale="locale" />
    <article v-for="row in firmware" :key="row.entry.counter">
      <strong>{{ row.entry.counter === 719 ? (de ? 'Aktuelle stabile LCD-Ausgabe' : 'Current stable LCD release') : [707,717].includes(row.entry.counter) ? (de ? 'Frühere stabile Ausgabe' : 'Earlier stable release') : (de ? 'Experimentelle LCD-Testausgabe' : 'Experimental LCD test release') }} · App{{ row.entry.counter }}</strong>
      <p>{{ row.entry.version }} · {{ row.entry.bytes.toLocaleString(de ? 'de-DE' : 'en-US') }} {{ de ? 'Byte' : 'bytes' }}</p>
      <p v-if="row.newer">{{ de ? 'Die verbundene Firmware ist neuer.' : 'The connected firmware is newer.' }}</p>
      <p v-else-if="row.profileMismatch">{{ de ? 'Das gelesene Geräteprofil passt zu einem anderen Paket.' : 'The device profile calls for a different package.' }}</p>
      <p v-else><a :href="row.downloadUrl" :download="row.entry.file">{{ de ? 'Firmware-ZIP herunterladen' : 'Download firmware ZIP' }}</a>
        · <a :href="row.dfuUrl">{{ de ? 'Paket im Updater ansehen' : 'View package in updater' }}</a></p>
      <details><summary>SHA-256</summary><code>{{ row.entry.sha256 }}</code> <button type="button" @click="copyDigest(row.entry.sha256)">{{ de ? 'Prüfsumme kopieren' : 'Copy checksum' }}</button></details>
    </article>
    <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
    <p>{{ de ? 'Archiv · App718 (DE4.6-t1) war die vorherige Testfassung. Bereits installierte Geräte werden weiterhin erkannt.' : 'Archive · App718 (DE4.6-t1) was the previous test build. An LCD already running it is still recognized.' }}</p>
    <p><a :href="archiveUrl">{{ de ? 'Archiv / Wiederherstellung im Updater' : 'Archive / recovery in updater' }}</a></p>
    <PublicOffline :locale="locale" :blocked="offlineBlocked" />
  </section>
</template>
<script setup>
import { oledApp88 } from '../../public/dfu/oled-app88-reference.mjs';
import TestLcdRelease from './TestLcdRelease.vue';
import FinalLcdRelease from './FinalLcdRelease.vue';
import PublicOffline from "./PublicOffline.vue";
import { computed, ref } from 'vue';
import ConnectedLcd from './ConnectedLcd.vue';
import releases from '../data/firmware-releases.json';
import { firmwareBoard, hasOledSystemDiagnostics, lacksOledSystemDiagnostics, oledUpdateMismatch } from '../lib/hardware-profile.js';
import { dfuReference, packagePresentation } from '../lib/release-packages.js';
import { deploymentPath } from '../lib/deployment-path.js';
import { lcdApp717, lcdApp717Package } from '../../public/dfu/lcd-app717-reference.mjs';
import { lcdTest716, lcdTest716Package } from '../../public/dfu/lcd-app716-reference.mjs';
defineEmits(['prepare-lcd-test']);
const props = defineProps({ busy: Boolean, offlineBlocked: Boolean, delivery: Object, connected: Boolean, version: String, reference: String, boot: Object, locale: String });
const de = computed(() => props.locale?.startsWith('de'));
const publicBuild = computed(() => props.delivery.distribution === 'public-beta');
const publicDownloadPage = computed(() => publicBuild.value && props.delivery.source ? new URL(de.value ? 'index.html' : 'en.html', props.delivery.source).href : null);
const guidePage = computed(() => deploymentPath(de.value ? 'guide/index.html' : 'guide/en.html'));
const oledUpdate = computed(() => {
  if (props.connected && (firmwareBoard(props.version) !== 'OLED' ||
      !(hasOledSystemDiagnostics(props.version) || lacksOledSystemDiagnostics(props.version)) ||
      oledUpdateMismatch(props.version, props.boot))) return null;
  return deploymentPath('dfu/web.html') + '?package=de4.6-oled-t8-app' +
    dfuReference(props.connected ? props.boot : null, Date.now(), oledApp88.firmwareVersion);
});
const systemGuide = computed(() => guidePage.value + '#android-app719');
const migrationGuide = computed(() => guidePage.value + '#littlefs');
const archiveUrl = computed(() => deploymentPath('dfu/web.html') + '?archive=1' + (props.connected ? props.reference || '' : ''));
const firmware = computed(() => [719, 717, 716, 707].map(counter => {
  const listed = releases.packages.find(entry => entry.board === 'LCD' && entry.counter === counter);
  if (!listed && ![716,717].includes(counter)) return null;
  const entry = listed || (counter === 717 ? { ...lcdApp717Package, version:lcdApp717.firmwareVersion, id:'de4.5-lcd-app' } : { ...lcdTest716Package, version:lcdTest716.firmwareVersion, id:'de4.4-t22-lcd-app-test' });
  const session = { connected:props.connected, firmwareVersion:props.version, dfuReference:props.connected ? props.reference : '' };
  return { entry, ...packagePresentation(entry, session, props.boot) };
}).filter(Boolean));
const copyStatus = ref('');
async function copyDigest(digest) {
  try {
    await navigator.clipboard.writeText(digest);
    copyStatus.value = de.value ? 'Prüfsumme kopiert.' : 'Checksum copied.';
  } catch {
    copyStatus.value = de.value ? 'Bitte die angezeigte Prüfsumme markieren und kopieren.' : 'Select and copy the displayed checksum.';
  }
}
</script>
<style scoped>
.version-downloads { margin-block:1.5rem; overflow-wrap:anywhere; }
dl { display:grid; grid-template-columns:auto 1fr; gap:.3rem 1rem; }
dd { margin:0; } article { padding-block:.7rem; border-block-start:1px solid currentColor; }
p { margin:.4rem 0 .65rem; } summary,button { cursor:pointer; }
code { user-select:all; } a { text-underline-offset:.16em; }
</style>
