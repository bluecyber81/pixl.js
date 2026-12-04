<template>
  <details class="offline-figure-images" @toggle="$event.target.open && updateCount()">
    <summary>{{ de ? 'Bilder offline speichern' : 'Save pictures offline' }}</summary>
    <p>{{ de ? 'Speichert nur die gewählten Produktbilder in diesem Browser. Die Bildanbieter erhalten beim Abruf die Bildadresse und deine IP-Adresse.' : 'Saves only the chosen product pictures in this browser. Each provider receives the picture request and your IP address.' }}</p>
    <p v-if="count !== null">{{ de ? 'Gespeicherte Bilder' : 'Saved pictures' }}: {{ count }}</p>
    <p v-if="unavailable" role="status">{{ de ? 'Dieser Browser gibt keinen lokalen Bildspeicher frei.' : 'This browser does not allow local picture storage.' }}</p>
    <div class="picture-actions">
      <button type="button" :disabled="busy || unavailable || !selected" @click="save([selected])">{{ de ? 'Ausgewählte Figur speichern' : 'Save selected figure' }}</button>
      <button type="button" :disabled="busy || unavailable || !page.length" @click="save(page)">{{ de ? 'Diese Seite speichern' : 'Save this page' }} ({{ page.length }})</button>
      <button v-if="busy" type="button" @click="task?.abort()">{{ de ? 'Anhalten' : 'Stop' }}</button>
      <button v-if="count && !confirmClear" type="button" :disabled="busy" @click="confirmClear=true">{{ de ? 'Bildspeicher leeren' : 'Clear saved pictures' }}</button>
      <template v-if="confirmClear">
        <button type="button" :disabled="busy" @click="clear">{{ de ? 'Alle gespeicherten Bilder löschen' : 'Delete all saved pictures' }} ({{ count }})</button>
        <button type="button" :disabled="busy" @click="confirmClear=false">{{ de ? 'Behalten' : 'Keep pictures' }}</button>
      </template>
    </div>
    <p v-if="result" aria-live="polite">{{ de ? 'Neu gespeichert' : 'Newly saved' }}: {{ result.saved }} ·
      {{ de ? 'Bereits vorhanden' : 'Already saved' }}: {{ result.existing }} ·
      {{ de ? 'Fehlgeschlagen' : 'Failed' }}: {{ result.failed }}
      <span v-if="result.stopped"> · {{ de ? 'Angehalten' : 'Stopped' }}</span>
    </p>
  </details>
</template>
<script setup>
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { clearSavedImages, savedImageCount, saveFigureImage } from '../lib/offline-figure-images.js'
import { refreshSavedImages } from '../lib/use-figure-images.js'
const props=defineProps({de:Boolean,selected:String,page:{type:Array,required:true}})
const count=ref(null), unavailable=ref(false), busy=ref(false), confirmClear=ref(false), result=ref(null)
const task=shallowRef(null)
let disposed=false
onBeforeUnmount(()=>{disposed=true;task.value?.abort()})
async function updateCount(){
  try {count.value=await savedImageCount();unavailable.value=false}
  catch {unavailable.value=true}
}
async function save(urls){
  if (busy.value) return
  const controller=new AbortController()
  task.value=controller;busy.value=true;confirmClear.value=false
  result.value={saved:0,existing:0,failed:0,stopped:false}
  try {
    for (const url of new Set(urls.filter(Boolean))) {
      if(controller.signal.aborted)break
      try {
        const outcome=await saveFigureImage(url,controller.signal)
        result.value[outcome]++
      } catch {
        if(controller.signal.aborted)break
        result.value.failed++
      }
    }
    result.value.stopped=controller.signal.aborted
  } finally {
    if(result.value.saved)refreshSavedImages()
    if(!disposed)await updateCount()
    busy.value=false;task.value=null
  }
}
async function clear(){
  if(busy.value || !confirmClear.value)return
  busy.value=true
  try {
    await clearSavedImages()
    result.value=null;confirmClear.value=false;refreshSavedImages()
    await updateCount()
  } catch {unavailable.value=true}
  finally {busy.value=false}
}
</script>
<style scoped>
.offline-figure-images { margin-block:.75rem; }
.offline-figure-images summary { cursor:pointer; font-weight:600; }
.offline-figure-images p { margin-block:.5rem; }
.picture-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
.picture-actions button { min-height:44px; padding:.4rem .8rem; color:inherit; border:1px solid var(--studio-rule); background:var(--studio-surface); border-radius:.5rem; font:inherit; cursor:pointer; }
.picture-actions button:disabled { opacity:.65; cursor:default; }
</style>
