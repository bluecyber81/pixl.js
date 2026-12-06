<template>
  <article class="lcd-test-release">
    <h4>{{ de ? 'Öffentliche LCD-Testversion' : 'Public LCD test firmware' }} · App722</h4>
    <p>{{ firmware.firmwareVersion }} · LCD/ST7567 · Packed LittleFS (PFS1) · Z21 · S112 7.3.0</p>
    <p>{{ de ? 'App722 verkürzt den Speicherscan beim Start und zeigt unter Einstellungen → Akkudetails den ADC-Rohwert. Auf einem LCD wurden 1.081 Dateien in 8 min 59,122 s übertragen und nach dem Neustart vollständig geprüft.' : 'App722 speeds up the startup storage scan and shows the raw ADC reading under Settings → Battery details. On one LCD, 1,081 files uploaded in 8 min 59.122 s and passed a full readback after restart.' }}</p>
    <p><a :href="download" :download="lcdApp722Package.file">{{ de ? 'App722 für das Handy herunterladen (ZIP)' : 'Download App722 for your phone (ZIP)' }}</a>
      · <a :href="firmware.publicSourceUrl" download>{{ de ? 'App722-Firmwarequellen (ZIP)' : 'App722 firmware source (ZIP)' }}</a>
      · <a :href="catalogue" download="amiidb.pxc">{{ de ? 'Figurenkatalog herunterladen' : 'Download figure catalogue' }}</a></p>
    <p>{{ de ? 'Lade die Katalogdatei im Dateimanager direkt auf Laufwerk E hoch.' : 'Upload the catalogue file directly to drive E in the file manager.' }} <code>{{ lcdApp722Catalogue.devicePath }}</code></p>
    <p v-if="connected"><button type="button" :disabled="busy" @click="$emit('prepare')">{{ de ? 'Gerät prüfen und App722 im Web-Updater öffnen' : 'Check device and open App722 in the web updater' }}</button></p>
    <p v-else><a :href="updater">{{ de ? 'App722 im Web-Updater ansehen' : 'View App722 in the web updater' }}</a>
      · {{ de ? 'Für die Übertragung zuerst die Bluetooth-Dateiübertragung am LCD öffnen und im Dateimanager verbinden.' : 'To transfer, first open Bluetooth file transfer on the LCD and connect in the file manager.' }}</p>
    <p><a :href="guide">{{ de ? 'App722 mit Browser oder Android installieren' : 'Install App722 using the browser or Android' }}</a></p>
    <details><summary>SHA-256 · App722</summary><IdentifierCopy checksum :de="de" :id="lcdApp722Package.sha256" /></details>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd722 as firmware, lcdApp722Package, lcdApp722Catalogue } from '../../public/dfu/connected-lcd722.mjs';
import { deploymentPath } from '../lib/deployment-path.js';

const props = defineProps({ de: Boolean, connected: Boolean, busy: Boolean });
defineEmits(['prepare']);
const download = deploymentPath('firmware/' + lcdApp722Package.file);
const catalogue = deploymentPath(lcdApp722Catalogue.path);
const updater = deploymentPath('dfu/web.html') + '?package=' + lcdApp722Package.id + '#board=LCD';
const guide = computed(() => deploymentPath(props.de ? 'guide/index.html' : 'guide/en.html') + '#app722');
</script>
<style scoped>
.lcd-test-release { overflow-wrap: anywhere; }
h4 { margin: .6rem 0 .25rem; }
p { margin: .4rem 0; }
details { margin: .5rem 0; }
</style>
