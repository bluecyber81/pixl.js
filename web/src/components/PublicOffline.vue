<template>
  <section class="offline-install" aria-labelledby="public-offline-title">
    <h4 id="public-offline-title">{{ w.title }}</h4>
    <p v-if="portable">{{ w.portable }}</p>
    <p v-else-if="!supported">{{ w.unsupported }}</p>
    <template v-else>
      <p>{{ w.scope }}</p>
      <dl><dt>{{ w.running }}</dt><dd>{{ identity.applicationVersion }} · <code>{{ identity.sourceId }}</code></dd>
        <template v-if="active"><dt>{{ w.saved }}</dt><dd>{{ active.version }} · <code>{{ active.sourceId }}</code> · {{ (active.bytes/1048576).toFixed(1) }} MiB</dd></template>
        <template v-if="candidate"><dt>{{ w.available }}</dt><dd>{{ candidate.version }} · <code>{{ candidate.sourceId }}</code> · {{ (candidate.bytes/1048576).toFixed(1) }} MiB</dd></template>
      </dl>
      <p role="status" aria-live="polite">{{ statusText }}</p>
      <template v-if="task"><progress v-if="counts.total" :value="counts.done" :max="counts.total"></progress><span v-if="counts.total"> {{ counts.done }} / {{ counts.total }}</span>
        <button type="button" @click="cancel">{{ w.cancel }}</button></template>
      <template v-else-if="loaded">
        <p v-if="blocked">{{ w.busy }}</p>
        <button v-if="!active || candidate" type="button" :disabled="blocked" @click="save">{{ candidate ? w.update : w.install }}</button>
        <button type="button" :disabled="blocked" @click="check">{{ w.check }}</button>
        <button v-if="active || incomplete" type="button" :disabled="blocked" @click="disable">{{ w.off }}</button>
      </template>
    </template>
  </section>
</template>
<script setup>
import {computed,onMounted,onUnmounted,ref,shallowRef,watch} from 'vue';
import {getWebBuildIdentity} from '../lib/web-build-identity.js';
import {supportedPaths} from '../../public/offline-core.mjs';
import {disableOffline,fetchManifest,offlineStatus,prepareOffline} from '../lib/offline-package.js';
const props=defineProps({locale:String,blocked:Boolean});
const de={
  title:'Offline-Start',portable:'Diese Portable-Ausgabe läuft über ihren lokalen Starter. Ihre Anwendungsdateien liegen auf diesem Computer.',
  unsupported:'Dieser Browser unterstützt den geprüften Offline-Start hier nicht.',scope:'Gespeichert werden die neun Ansichten, beide Anleitungen und die lokale Update-Oberfläche. Zur Umstellung werden PREP600, die App719-Anwendung, S112/Z21 und das Komplettpaket mitgespeichert. Weitere Firmware, Quellarchive und externe Inhalte benötigen Internet oder eine lokale Kopie.',
  running:'Geöffnete Webversion',saved:'Offline gespeichert',available:'Online gefunden',idle:'Noch keine Webversion für den Offline-Start bereitgestellt.',
  ready:'Offline bereit. Ein neuer Aufruf der Hauptseite öffnet die gespeicherte Version.',check:'Online nach einer Version suchen',checking:'Die Onlineversion wird geprüft.',
  update:'Gefundene Version offline bereitstellen',install:'Diese Webversion offline bereitstellen',off:'Offline-Start ausschalten',cancel:'Abbrechen',
  preparing:'Dateien werden heruntergeladen und einzeln mit SHA-256 geprüft.',cancelled:'Vorbereitung abgebrochen.',
  busy:'Nach Abschluss der laufenden Arbeit ist die Offline-Verwaltung verfügbar.',current:'Die gespeicherte Version entspricht dem Online-Stand.',
  found:'Eine Webversion steht zur Vorbereitung bereit.',changed:'Der Online-Stand hat sich geändert. Suche erneut nach einer Version.',
  quota:'Der Browserspeicher reicht nicht aus. Gib Speicherplatz frei und versuche es erneut.',integrity:'Datei oder Versionsliste unvollständig oder Prüfsumme falsch. Versuche es mit einer stabilen Verbindung erneut.',
  incomplete:'Offline-Daten fehlen. Stelle die Version bei bestehender Verbindung erneut bereit.',scopeError:'An diesem Einstieg verwaltet ein anderer Dienst den Offlinezugriff.',
  error:'Die Offline-Verwaltung konnte den Vorgang nicht abschließen. Prüfe Verbindung, Browser und Speicher und versuche es erneut.',offDone:'Offline-Start ausgeschaltet. Bereits geöffnete Ansichten behalten ihre Dateien bis zum Schließen.',
};
const en={
  title:'Offline startup',portable:'This portable edition runs through its local launcher. Its application files are on this computer.',
  unsupported:'This browser does not support verified offline startup here.',scope:'The nine workspaces, both guides and the local update interface are saved. PREP600, the App719 application, S112/Z21 and the full package are included for migration. Other firmware, source archives and external content need internet or a local copy.',
  running:'Running web version',saved:'Saved offline',available:'Found online',idle:'No web version has been prepared for offline startup.',
  ready:'Ready offline. A new visit to the main page opens the saved version.',check:'Check for an online version',checking:'Checking the online version.',
  update:'Prepare the available version offline',install:'Prepare this web version offline',off:'Turn off offline startup',cancel:'Cancel',
  preparing:'Downloading files and checking each SHA-256 digest.',cancelled:'Preparation cancelled.',
  busy:'Offline management will be available when the current operation finishes.',current:'The saved version matches the online version.',
  found:'A web version is available to prepare.',changed:'The online version changed. Check for an available version again.',
  quota:'There is insufficient browser storage. Free some space and try again.',integrity:'The manifest or a file is incomplete or its digest is incorrect. Retry with a stable connection.',
  incomplete:'Offline data is missing. Prepare the version again while connected.',scopeError:'Another service manages offline access at this address.',
  error:'The operation could not be completed. Check your connection, browser and storage, then try again.',offDone:'Offline startup is off. Open views retain their files until closed.',
};
const w=computed(()=>props.locale?.startsWith('de')?de:en);
const identity=getWebBuildIdentity(), base=new URL(import.meta.env.BASE_URL,location.origin).href;
const portable=identity.basePath==='/';
const supported=supportedPaths.includes(identity.basePath)&&isSecureContext&&'serviceWorker' in navigator&&'caches' in globalThis&&!!navigator.locks&&!!crypto.subtle;
const loaded=ref(false),active=ref(null),candidate=ref(null),message=ref(''),incomplete=ref(false);
const task=shallowRef(null),counts=ref({done:0,total:0});
const statusText=computed(()=>w.value[message.value] || (loaded.value?w.value[active.value?'ready':'idle']:''));
const channel=supported && 'BroadcastChannel' in globalThis?new BroadcastChannel('allmiibo-public-offline:'+identity.basePath):null;
function failure(error){
  if(error.name==='AbortError')return 'cancelled';
  if(error.name==='QuotaExceededError')return 'quota';
  return ({scope:'scopeError',manifest:'integrity',integrity:'integrity',incomplete:'incomplete',busy:'busy',changed:'changed'})[error.message] || 'error';
}
async function refresh(){
  if(!supported)return;
  try{active.value=await offlineStatus(base);incomplete.value=false}
  catch(error){active.value=null;incomplete.value=error.message==='incomplete';message.value=failure(error)}
  loaded.value=true;
}
if(channel)channel.onmessage=async()=>{if(!task.value){message.value='';candidate.value=null;await refresh()}};
async function perform(action){
  if(task.value||props.blocked)return;
  const controller=new AbortController();task.value=controller;counts.value={done:0,total:0};
  try{await action(controller.signal)}
  catch(error){message.value=failure(error);if(error.message==='changed')candidate.value=null}
  finally{task.value=null;await refresh()}
}
function cancel(){task.value?.abort()}
function check(){return perform(async signal=>{
  message.value='checking';
  const online=await fetchManifest(base,signal);
  candidate.value=active.value?.sourceId===online.sourceId?null:online;
  message.value=candidate.value?'found':'current';
})}
function save(){return perform(async signal=>{
  message.value='preparing';
  await prepareOffline(base,candidate.value?.sourceId||identity.sourceId,signal,value=>counts.value=value,()=>props.blocked);
  candidate.value=null;message.value='ready';channel?.postMessage('changed');
})}
function disable(){return perform(async()=>{
  await disableOffline(base,()=>props.blocked);candidate.value=null;message.value='offDone';channel?.postMessage('changed');
})}
watch(()=>props.blocked,value=>{if(value)cancel()});
onMounted(refresh);onUnmounted(()=>{cancel();channel?.close()});
</script>
<style scoped>
.offline-install{margin-block:1rem;padding-block:1rem;border-block-start:1px solid var(--studio-rule);overflow-wrap:anywhere}
.offline-install dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.3rem .6rem}
.offline-install dd{margin:0}.offline-install button{min-height:44px;margin:.2rem .4rem .2rem 0}
@media(max-width:500px){.offline-install dl{display:block}.offline-install dd{margin-bottom:.5rem}}
</style>
