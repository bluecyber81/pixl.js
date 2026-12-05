<template>
  <article class="final-lcd-release">
    <strong>{{ de ? 'Öffentlich freigegebene LCD-Firmware' : 'Public stable LCD firmware' }} · DE4.6 Final / App719</strong>
    <p>{{ de ? 'Gerätekennung' : 'Device version' }} <code>{{ firmware.firmwareVersion }}</code> · LCD/ST7567 · PFS1 · Z21 · S112 7.3.0</p>
    <p>{{ de ? 'Das signierte Anwendungsupdate ist für LCD mit vorhandenem Packed LittleFS erhältlich.' : 'The signed application update is available for LCD devices with existing Packed LittleFS.' }}</p>
    <p><a :href="firmware.publicSourceUrl" download>{{ de ? 'App719-Firmwarequellen (ZIP)' : 'App719 firmware sources (ZIP)' }}</a></p>
    <details><summary>{{ de ? 'SHA-256 der signierten App719' : 'Signed App719 SHA-256' }}</summary><IdentifierCopy checksum :de="de" :id="firmware.otaSha256" /></details>
  </article>
</template>
<script setup>
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd719 as firmware } from '../../public/dfu/connected-lcd719.mjs';
defineProps({de:Boolean});
</script>
