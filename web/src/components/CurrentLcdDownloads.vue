<template>
  <section v-if="entry || legacyEntry" class="lcd-downloads" :aria-label="de ? 'Aktuelle LCD-Firmware' : 'Current LCD firmware'">
    <h3>Allmiibo LCD</h3>
    <FinalLcdRelease :de="de" />
    <TestLcdRelease :de="de" :connected="connected" :busy="busy" @prepare="$emit('prepare-lcd-test')" />
    <p v-if="installedFinal" role="status">{{ de ? 'Auf diesem LCD läuft die freigegebene App719. Es ist kein Firmware-Update erforderlich.' : 'This LCD is running the final App719. No firmware update is needed.' }}</p>
    <div class="lcd-options">
      <div v-if="entry">
        <a v-if="choices.app" :href="applicationUrl">{{ de ? `Stabile Ausgabe · ${applicationLabel} herunterladen (ZIP)` : `Stable release · Download ${applicationLabel} (ZIP)` }}</a>
        <strong v-else>{{ de ? 'Stabile Ausgabe' : 'Stable release' }} · {{ applicationLabel }}</strong>
        <p v-if="choices.app && !installedFinal"><a :href="updaterUrl">{{ de ? 'App719 im Updater öffnen' : 'Open App719 in the updater' }}</a></p>
        <p>{{ de ? 'Für LCD mit Packed LittleFS (PFS1), Z21 und S112 7.3.0.' : 'For LCD with Packed LittleFS (PFS1), Z21 and S112 7.3.0.' }}</p>
      </div>
      <div>
        <a v-if="choices.system" :href="systemUrl" download>{{ de ? 'Android-Komplettpaket · S112 7.3.0, Z21 und App719 (ZIP)' : 'Full Android package · S112 7.3.0, Z21 and App719 (ZIP)' }}</a>
        <strong v-else>{{ de ? 'Android-Komplettpaket · S112 7.3.0, Z21 und App719' : 'Full Android package · S112 7.3.0, Z21 and App719' }}</strong>
        <p>{{ de ? 'Für passende LCD mit älterem Bootloader. In nRF Device Firmware Update durch beide Phasen übertragen. Bei SPIFFS zuerst die vollständige Sicherung und Platzprüfung abschließen.' : 'For compatible LCDs with an older bootloader. Transfer both stages in nRF Device Firmware Update. On SPIFFS, complete the full backup and capacity check first.' }}</p>
        <p><a :href="migrationGuide">{{ de ? 'SPIFFS auf Packed LittleFS umstellen' : 'Migrate SPIFFS to Packed LittleFS' }}</a></p>
      </div>
      <details v-if="legacyEntry"><summary>{{ de ? 'Archiv / Wiederherstellung' : 'Archive / recovery' }}</summary>
        <a v-if="choices.combo" :href="legacyUrl">{{ de ? 'Archiv · App662-Komplettpaket (ZIP)' : 'Archive · App662 full package (ZIP)' }}</a>
        <strong v-else>{{ de ? 'Archiv · App662-Komplettpaket' : 'Archive · App662 full package' }}</strong>
        <p>{{ de ? 'S112 7.3.0, Bootloader Z21 und App662 für passende LCD mit Bootloader-Zähler unter 21. Installation mit nRF Device Firmware Update.' : 'S112 7.3.0, Z21 bootloader and App662 for compatible LCD devices with bootloader counter below 21. Install with nRF Device Firmware Update.' }}</p>
        <p v-if="entry && choices.combo">{{ de ? `Dieses Komplettpaket enthält die ältere App662. Danach ${applicationLabel} als separates Anwendungsupdate installieren.` : `This full package contains the older App662. Afterwards, install ${applicationLabel} as a separate application update.` }}</p>
      </details>
    </div>
    <a class="instructions" :href="guide">{{ de ? 'Z21-Komplettpaket: Voraussetzungen und Anleitung' : 'Z21 full package: requirements and instructions' }}</a>
  </section>
</template>

<script setup>
import TestLcdRelease from './TestLcdRelease.vue';
import FinalLcdRelease from './FinalLcdRelease.vue';
import { computed } from 'vue';
import { deploymentPath } from '../lib/deployment-path.js';
import { currentLcdDownloads, packagePresentation } from '../lib/release-packages.js';
import releases from '../data/firmware-releases.json';
import { lcdApp719Package as lcdReleasePackage } from '../../public/dfu/connected-lcd719.mjs';

defineEmits(['prepare-lcd-test']);
const props = defineProps({ busy: Boolean, connected: Boolean, version: String, boot: Object, locale: String, reference: String });
const entry = releases.packages.find(item => item.id === lcdReleasePackage.id);
const legacyEntry = releases.packages.find(item => item.id === 'de3.89-lcd-app');
const applicationLabel = entry ? `DE4.6 Final / App${entry.counter}` : '';
const updaterUrl = computed(() => deploymentPath('dfu/web.html') + '?package=' + lcdReleasePackage.id + (props.connected ? props.reference || '' : ''));
const applicationUrl = entry ? packagePresentation(entry).downloadUrl : null;
const systemUrl = deploymentPath('firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE4_6_719_KOMPLETT.zip');
const legacyUrl = deploymentPath('firmware/Allmiibo_LCD_S112_7_3_0_Z21_DE3_89_662_KOMPLETT.zip');
const de = computed(() => props.locale?.startsWith('de'));
const guide = computed(() => deploymentPath(de.value ? 'guide/index.html' : 'guide/en.html') + '#android-app719');
const migrationGuide = computed(() => deploymentPath(de.value ? 'guide/index.html' : 'guide/en.html') + '#littlefs');
const installedFinal = computed(() => props.connected && props.version === '2.22.0-DE4.6-t2' && props.boot?.applicationCounter === 719);
const choices = computed(() => {
  const session = { connected:props.connected, firmwareVersion:props.version };
  // The old full package keeps its own App662 downgrade guard. A newer current
  // app must never make an older bundled application eligible for installation.
  return { app:entry ? currentLcdDownloads(entry, session, props.boot).app : false,
    system:entry ? currentLcdDownloads(entry, session, props.boot).combo : false,
    combo:legacyEntry ? currentLcdDownloads(legacyEntry, session, props.boot).combo : false };
});
</script>

<style scoped>
.lcd-downloads { margin:.8rem 0; padding:.95rem 1.15rem; border:1px solid #cdcfdd; border-radius:.8rem; background:#f9f9fc; color:#233b46; }
h3 { margin:0 0 .65rem; font-size:1.02rem; }
.lcd-options { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
a { color:#294968; text-underline-offset:.16em; }
.lcd-options a { font-weight:650; }
p,.instructions { font-size:.84rem; line-height:1.45; }
p { margin:.25rem 0 .55rem; }
a:focus-visible { outline:3px solid #286a96; outline-offset:3px; }
@media(max-width:620px) { .lcd-options { grid-template-columns:1fr; gap:.35rem; } }
</style>
