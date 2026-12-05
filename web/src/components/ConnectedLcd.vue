<template>
  <article v-if="connected && reference">
    <strong>{{ de ? 'Verbundenes LCD' : 'Connected LCD' }} · {{ reference.firmwareVersion.replace('2.22.0-', '') }} / App{{ reference.applicationCounter }}</strong>
    <details><summary>{{ reference.firmwareChannel === 'normal' ? (de ? 'SHA-256 der signierten Firmware-ZIP' : 'Signed firmware ZIP SHA-256') : (de ? 'SHA-256 der signierten Test-ZIP' : 'Signed test ZIP SHA-256') }}</summary>
      <IdentifierCopy checksum :de="de" :id="reference.otaSha256" />
    </details>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd720 } from '../../public/dfu/connected-lcd720.mjs';
import { connectedLcd718 } from '../../public/dfu/connected-lcd718.mjs';
import { connectedLcd719 } from '../../public/dfu/connected-lcd719.mjs';
const props = defineProps({connected:Boolean, version:String, boot:Object, locale:String});
const reference = computed(() => [connectedLcd718, connectedLcd719, connectedLcd720].find(item =>
  item.firmwareVersion === props.version && item.applicationCounter === props.boot?.applicationCounter));
const de = computed(() => props.locale?.startsWith('de'));
</script>
