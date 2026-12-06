<template>
  <section class="firmware-packages" aria-labelledby="firmware-package-title">
    <h4 id="firmware-package-title">{{ text.title }}</h4>
    <p v-if="!releases.packages.length" role="status">{{ text.empty }}</p>
    <template v-else>
      <p>{{ text.scope }}</p><p class="hint">{{ text.unread }}</p>
      <details><summary>{{ locale.startsWith('de') ? 'Paketliste und Archiv / Wiederherstellung' : 'Package list and archive / recovery' }}</summary>
      <div v-for="{entry, newer, profileMismatch, downloadUrl, dfuUrl, androidUrl, releaseNotesUrl} in packages" :key="entry.id" class="package">
        <strong>{{ entry.version }}</strong> <span>· {{ text.counter }} {{ entry.counter }} · {{ (entry.bytes / 1024).toFixed(1) }} KiB</span>
        <p>{{ entry.channel === 'prerelease' ? text.prerelease : entry.counter === UPDATE_TARGET.application.counter ? text.stable : text.previous }} · {{ entry.bootloader }} · <a :href="releaseNotesUrl" target="_blank" rel="noopener noreferrer">{{ text.releaseNotes }}</a></p>
        <p v-if="newer" role="status">{{ text.newer }}</p>
        <p v-else-if="profileMismatch" role="status">{{ text.profileMismatch }}</p>
        <div v-else class="actions">
          <a :href="downloadUrl" :download="entry.file">{{ text.download }}</a>
          <a :href="dfuUrl" target="_blank" rel="noopener">{{ text.dfu }}</a>
          <a v-if="androidUrl" :href="androidUrl" rel="noreferrer" :aria-label="text.android + ' · ' + entry.version">{{ text.android }}</a>
        </div>
        <p v-if="entry.id === 'de3.89-lcd-app'"><a :href="systemGuide">{{ text.systemGuide }}</a></p>
        <details><summary>{{ text.details }}</summary><p>{{ entry.file }}</p><p>{{ text.hash }} (SHA-256): <code>{{ entry.sha256 }}</code></p></details>
      </div>
      </details>
      <p v-if="packages.some(item => item.androidUrl && !item.newer && !item.profileMismatch)" class="hint">{{ text.androidHint }}</p>
      <p class="hint">{{ text.limits }}</p>
      <p><a href="https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.1/Allmiibo_LCD_App719_Quellcode.zip" download>{{ locale.startsWith('de') ? 'Firmwarequellen für DE4.6 Final / App719' : 'Firmware sources for DE4.6 Final / App719' }}</a></p>
      <p><a href="https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.1/Allmiibo_LCD_App717_Quellcode.zip" target="_blank" rel="noopener noreferrer">{{ text.source }}</a></p>
    </template>
    <p class="hint">{{ text.local }}</p>
  </section>
</template>
<script setup>
import { computed } from 'vue';
import releases from '../data/firmware-releases.json';
import { firmwarePackageText, packagePresentation } from '../lib/release-packages.js';
import { deploymentPath } from '../lib/deployment-path.js';
import { UPDATE_TARGET } from '../lib/update-target.js';
import { nrfDfuLink } from '../../public/dfu/nrf-dfu-link.mjs';
const props=defineProps({session:{type:Object,default:()=>({})},boot:{type:Object,default:null},locale:{type:String,default:'de_DE'}});
const text=computed(()=>firmwarePackageText(props.locale));
const systemGuide = computed(() => deploymentPath(props.locale.startsWith('de') ? 'guide/index.html' : 'guide/en.html') + '#android-app719');
const packages=computed(()=>releases.packages.filter(entry => entry.board === 'LCD').map(entry=>({
  entry, ...packagePresentation(entry, props.session, props.boot), androidUrl:[716,717,719,720,721].includes(entry.counter) && (!props.session.connected || !props.boot?.settingsCrcValid || !props.boot?.softDeviceValid || props.session.recoveryLocked || !props.session.dfuReference?.includes('board=LCD')) ? null : nrfDfuLink(entry)
})));
</script>
<style scoped>
.firmware-packages{margin-top:18px;padding-top:16px;border-top:1px solid #c6d8e6;line-height:1.5;font-size:.86rem}h4{margin:0}.hint{font-size:.78rem;color:#536b80}.package{margin:12px 0;padding:14px;background:#fff;border:1px solid #d5e0e9;border-radius:10px;overflow-wrap:anywhere}.actions{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}.actions a{padding:9px 12px;border:1px solid #b9d0e1;border-radius:7px;color:#225a7d;background:#f1f7fb;text-decoration:none}.actions a:hover{background:#e2eff8}summary{cursor:pointer}code{font-size:.76rem}a:focus-visible,summary:focus-visible{outline:3px solid #81b1d7;outline-offset:3px}@media(max-width:480px){.actions a{width:100%}}
</style>
