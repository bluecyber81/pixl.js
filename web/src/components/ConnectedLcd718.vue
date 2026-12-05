<template>
  <article v-if="connected && version === connectedLcd718.firmwareVersion && boot?.applicationCounter === 718">
    <strong>{{ de ? 'Verbundenes LCD' : 'Connected LCD' }} · DE4.6-t1 / App718</strong>
    <details><summary>{{ de ? 'SHA-256 der signierten Test-ZIP' : 'Signed test ZIP SHA-256' }}</summary>
      <IdentifierCopy checksum :de="de" :id="connectedLcd718.otaSha256" />
    </details>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import IdentifierCopy from './IdentifierCopy.vue';
import { connectedLcd718 } from '../../public/dfu/connected-lcd718.mjs';
const props = defineProps({connected:Boolean, version:String, boot:Object, locale:String});
const de = computed(() => props.locale?.startsWith('de'));
</script>
