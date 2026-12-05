<template>
  <article class="lcd-test-release">
    <h4>{{ de ? 'Öffentliche LCD-Testversion' : 'Public LCD test firmware' }} · App720</h4>
    <p>{{ firmware.firmwareVersion }} · LCD/ST7567 · Packed LittleFS (PFS1) · Z21 · S112 7.3.0</p>
    <p>{{ de ? 'Die signierte ZIP aktualisiert die Anwendung. Die praktische Geräteabnahme für App720 steht aus.' : 'The signed ZIP updates the application. Physical device acceptance for App720 is pending.' }}</p>
    <p><a :href="download" :download="lcdApp720Package.file">{{ de ? 'App720 für das Handy herunterladen (ZIP)' : 'Download App720 for your phone (ZIP)' }}</a>
      · <a :href="firmware.publicSourceUrl" download>{{ de ? 'App720-Firmwarequellen (ZIP)' : 'App720 firmware source (ZIP)' }}</a></p>
    <p v-if="connected"><button type="button" :disabled="busy" @click="$emit('prepare')">{{ de ? 'Gerät prüfen und App720 im Web-Updater öffnen' : 'Check device and open App720 in the web updater' }}</button></p>
    <p v-else><a :href="updater">{{ de ? 'App720 im Web-Updater ansehen' : 'View App720 in the web updater' }}</a>
      · {{ de ? 'Für die Übertragung zuerst die Bluetooth-Dateiübertragung am LCD öffnen und im Dateimanager verbinden.' : 'To transfer, first open Bluetooth file transfer on the LCD and connect in the file manager.' }}</p>
    <p><a :href="guide">{{ de ? 'App720 mit Browser oder Android installieren' : 'Install App720 using the browser or Android' }}</a></p>
    <details><summary>SHA-256 · App720</summary><IdentifierCopy checksum :de="de" :id="lcdApp720Package.sha256" /></details>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd720 as firmware, lcdApp720Package } from '../../public/dfu/connected-lcd720.mjs';
import { deploymentPath } from '../lib/deployment-path.js';

const props = defineProps({ de: Boolean, connected: Boolean, busy: Boolean });
defineEmits(['prepare']);
const download = deploymentPath('firmware/' + lcdApp720Package.file);
const updater = deploymentPath('dfu/web.html') + '?package=' + lcdApp720Package.id + '#board=LCD';
const guide = computed(() => deploymentPath(props.de ? 'guide/index.html' : 'guide/en.html') + '#app720');
</script>
<style scoped>
.lcd-test-release { overflow-wrap: anywhere; }
h4 { margin: .6rem 0 .25rem; }
p { margin: .4rem 0; }
details { margin: .5rem 0; }
</style>
