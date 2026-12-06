<template>
  <article class="lcd-test-release">
    <h4>{{ de ? 'Öffentliche LCD-Testversion' : 'Public LCD test firmware' }} · App721</h4>
    <p>{{ firmware.firmwareVersion }} · LCD/ST7567 · Packed LittleFS (PFS1) · Z21 · S112 7.3.0</p>
    <p>{{ de ? 'Die signierte ZIP enthält die Anwendung. Auf einem ST7567-LCD wurden 1.081 Dateien in 9 min 09,16 s übertragen und anschließend vollständig zurückgelesen.' : 'The signed ZIP contains the application. On one ST7567 LCD, 1,081 files uploaded in 9 min 09.16 s. A separate readback verified them all.' }}</p>
    <p><a :href="download" :download="lcdApp721Package.file">{{ de ? 'App721 für das Handy herunterladen (ZIP)' : 'Download App721 for your phone (ZIP)' }}</a>
      · <a :href="firmware.publicSourceUrl" download>{{ de ? 'App721-Firmwarequellen (ZIP)' : 'App721 firmware source (ZIP)' }}</a></p>
    <p v-if="connected"><button type="button" :disabled="busy" @click="$emit('prepare')">{{ de ? 'Gerät prüfen und App721 im Web-Updater öffnen' : 'Check device and open App721 in the web updater' }}</button></p>
    <p v-else><a :href="updater">{{ de ? 'App721 im Web-Updater ansehen' : 'View App721 in the web updater' }}</a>
      · {{ de ? 'Für die Übertragung zuerst die Bluetooth-Dateiübertragung am LCD öffnen und im Dateimanager verbinden.' : 'To transfer, first open Bluetooth file transfer on the LCD and connect in the file manager.' }}</p>
    <p><a :href="guide">{{ de ? 'App721 mit Browser oder Android installieren' : 'Install App721 using the browser or Android' }}</a></p>
    <details><summary>SHA-256 · App721</summary><IdentifierCopy checksum :de="de" :id="lcdApp721Package.sha256" /></details>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd721 as firmware, lcdApp721Package } from '../../public/dfu/connected-lcd721.mjs';
import { deploymentPath } from '../lib/deployment-path.js';

const props = defineProps({ de: Boolean, connected: Boolean, busy: Boolean });
defineEmits(['prepare']);
const download = deploymentPath('firmware/' + lcdApp721Package.file);
const updater = deploymentPath('dfu/web.html') + '?package=' + lcdApp721Package.id + '#board=LCD';
const guide = computed(() => deploymentPath(props.de ? 'guide/index.html' : 'guide/en.html') + '#app721');
</script>
<style scoped>
.lcd-test-release { overflow-wrap: anywhere; }
h4 { margin: .6rem 0 .25rem; }
p { margin: .4rem 0; }
details { margin: .5rem 0; }
</style>
