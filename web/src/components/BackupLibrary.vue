<template>
  <section class="backup-library" aria-labelledby="backup-library-title">
    <h3 id="backup-library-title">{{ de ? 'Meine Sicherungen · offline' : 'My backups · offline' }}</h3>
    <p>{{ de ? 'Bewahre mehrere geprüfte Sicherungen in diesem Browser auf. Du kannst sie ohne Geräteverbindung durchsuchen, vergleichen und herunterladen.' : 'Keep several verified backups in this browser. Browse, compare and download them without connecting a device.' }}</p>
    <div class="library-actions">
      <label class="library-import">{{ de ? 'Sicherungs-ZIP hinzufügen' : 'Add backup ZIP' }}<input type="file" accept=".zip,application/zip" :disabled="working || blocked" @change="importFile"></label>
      <button v-if="latest?.blob" type="button" :disabled="working || blocked" @click="addLatest">{{ de ? 'Letzte Sicherung hier ablegen' : 'Keep latest backup here' }}</button>
      <button type="button" :disabled="working" @click="refresh">{{ de ? 'Liste aktualisieren' : 'Refresh list' }}</button>
    </div>
    <p class="library-note">{{ de ? 'Bis zu 24 Versionen und insgesamt 64 MiB. Browserdaten können gelöscht werden; wichtige Sicherungen zusätzlich als ZIP herunterladen.' : 'Up to 24 versions and 64 MiB in total. Browser data can be cleared; also download important backups as ZIP files.' }}</p>
    <p v-if="message" role="status" aria-live="polite">{{ message }}</p>
    <p>{{ versions.length }} / 24 · {{ size(libraryBytes) }} / 64 MiB</p>
    <label>{{ de ? 'Sicherungsversion suchen' : 'Find a backup version' }}<input v-model="versionQuery" type="search" :placeholder="de ? 'Name, Ordner, Firmware' : 'Name, folder, firmware'"></label>
    <p v-if="versions.length && !visibleVersions.length">{{ de ? 'Keine passende Version.' : 'No matching version.' }}</p>
    <ul class="library-versions">
      <li v-for="row in visibleVersions" :key="row.id">
        <button type="button" :aria-pressed="selected?.version.id === row.id" :disabled="working" @click="select(row.id)"><strong>{{ row.filename }}</strong><small>{{ row.rootPath }} · {{ row.files }} {{ de ? 'Dateien' : 'files' }} · {{ size(row.bytes) }} · {{ date(row.savedAt) }}</small></button>
        <button type="button" :disabled="working" @click="removePending = row">{{ de ? 'Entfernen' : 'Remove' }}</button>
      </li>
    </ul>
    <div v-if="removePending" class="library-confirm" role="group" :aria-label="de ? 'Gespeicherte Version entfernen' : 'Remove saved version'">
      <p>{{ removePending.filename }}: {{ de ? 'Diese Version aus diesem Browser entfernen?' : 'Remove this version from this browser?' }}</p>
      <button type="button" :disabled="working" @click="removeVersion">{{ de ? 'Version entfernen' : 'Remove version' }}</button>
      <button type="button" :disabled="working" @click="removePending = null">{{ de ? 'Behalten' : 'Keep' }}</button>
    </div>
    <div v-if="selected" class="library-selected">
      <h4>{{ selected.version.filename }}</h4>
      <p>{{ selected.archive.rootPath }} · {{ selected.archive.fileCount }} {{ de ? 'Dateien' : 'files' }} · {{ selected.archive.directoryCount }} {{ de ? 'Ordner' : 'folders' }} · {{ selected.archive.version === 2 ? 'Raw128' : (de ? 'Dekodierte Metadaten' : 'Decoded metadata') }} · SHA-256 ✓</p>
      <div class="library-actions">
        <button type="button" :disabled="working" @click="downloadArchive">{{ de ? 'ZIP herunterladen' : 'Download ZIP' }}</button>
        <button type="button" :disabled="working || blocked || !connected" @click="restore">{{ de ? 'Wiederherstellung vorbereiten' : 'Prepare restore' }}</button>
      </div>
      <p class="library-note">{{ de ? 'Vor einer Wiederherstellung wird das verbundene Gerät neu verglichen. Die gespeicherte Sicherung bestätigt nicht den heutigen Geräteinhalt.' : 'Before restoring, compare the connected device again. A stored backup does not confirm the current device contents.' }}</p>
      <label>{{ de ? 'In dieser Sicherung suchen' : 'Search this backup' }}<input v-model="query" type="search" :placeholder="de ? 'Datei oder Ordner' : 'File or folder'"></label>
      <label>{{ de ? 'Art' : 'Type' }}<select v-model="fileKind"><option value="all">{{ de ? 'Alle' : 'All' }}</option><option value="file">{{ de ? 'Dateien' : 'Files' }}</option><option value="directory">{{ de ? 'Ordner' : 'Folders' }}</option></select></label>
      <p>{{ filtered.length }} {{ de ? 'Treffer' : 'results' }}</p>
      <ul class="library-files"><li v-for="row in shown" :key="row.sourcePath"><span>{{ row.relativePath }} <small>{{ row.type === 'file' ? size(row.size) : (de ? 'Ordner' : 'Folder') }}</small></span><button v-if="row.type === 'file'" type="button" :disabled="working" @click="downloadFile(row)">{{ de ? 'Herunterladen' : 'Download' }}</button></li></ul>
      <div class="library-actions"><button type="button" :disabled="page <= 1" @click="--page">{{ de ? 'Zurück' : 'Previous' }}</button><span>{{ page }} / {{ pages }}</span><button type="button" :disabled="page >= pages" @click="++page">{{ de ? 'Weiter' : 'Next' }}</button></div>
      <label>{{ de ? 'Mit anderer Version vergleichen' : 'Compare with another version' }}<select v-model="compareId" :disabled="working"><option value="">{{ de ? 'Version auswählen' : 'Choose a version' }}</option><option v-for="row in comparable" :key="row.id" :value="row.id">{{ row.filename }} · {{ date(row.savedAt) }}</option></select></label>
      <button type="button" :disabled="working || !compareId" @click="compare">{{ de ? 'Vergleichen' : 'Compare' }}</button>
      <div v-if="changes !== null"><p>{{ de ? 'Änderungen von der geöffneten zur ausgewählten Vergleichsversion:' : 'Changes from the open version to the selected comparison version:' }} {{ changes.length }}</p><ul><li v-for="change in changes.slice(0,100)" :key="change.path">{{ kind(change.kind) }} · {{ change.path }}</li></ul><p v-if="changes.length > 100">{{ de ? 'Die ersten 100 Änderungen werden angezeigt.' : 'Showing the first 100 changes.' }}</p></div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { listBackupVersions, saveBackupVersion, loadBackupVersion, deleteBackupVersion, compareBackupVersions, filterLibraryVersions, filterLibraryEntries } from '../lib/backup-library.js'
import { readBackupArchiveFile } from '../lib/zip-import.js'
import { saveBlob } from '../lib/browser-tools.js'
const props=defineProps({locale:{type:String,default:'de_DE'},latest:{type:Object,default:null},connected:Boolean,blocked:Boolean})
const emit=defineEmits(['prepare-restore'])
const de=computed(()=>props.locale.startsWith('de'))
const versions=ref([]),selected=shallowRef(null),working=ref(false),message=ref(''),query=ref(''),page=ref(1),compareId=ref(''),changes=ref(null),removePending=ref(null)
let alive=true,controller=null
const size=n=>`${(n/1024).toFixed(1)} KiB`
const date=value=>new Date(value).toLocaleString(de.value?'de-DE':'en-GB')
const versionQuery=ref(''),fileKind=ref('all')
const libraryBytes=computed(()=>versions.value.reduce((sum,row)=>sum+row.bytes,0))
const visibleVersions=computed(()=>filterLibraryVersions(versions.value,versionQuery.value))
const filtered=computed(()=>filterLibraryEntries(selected.value?.archive.entries||[],query.value,fileKind.value))
const pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/50)))
const shown=computed(()=>filtered.value.slice((page.value-1)*50,page.value*50))
const comparable=computed(()=>versions.value.filter(row=>row.id!==selected.value?.version.id && row.rootPath===selected.value?.archive.rootPath))
const kind=value=>({added:de.value?'Neu':'Added',removed:de.value?'Entfernt':'Removed',content:de.value?'Inhalt geändert':'Content changed',metadata:de.value?'Metadaten geändert':'Metadata changed'})[value]
watch([query,fileKind],()=>{page.value=1})
watch(compareId,()=>{changes.value=null})
function errorText(error) {
  if(error.name==='QuotaExceededError'||error.code==='LIBRARY_LIMIT')return de.value?'Lokaler Speicher voll. Lade eine ältere Version herunter und entferne sie anschließend.':'Local storage is full. Download an older version, then remove it.'
  if(error.name==='AbortError')return de.value?'Abgebrochen.':'Cancelled.'
  if(error.code==='LIBRARY_UNAVAILABLE')return de.value?'Dieser Browser erlaubt hier keine dauerhafte Speicherung. ZIP-Downloads bleiben verfügbar.':'This browser does not allow persistent storage here. ZIP downloads remain available.'
  if(error.code==='LIBRARY_CONFLICT')return de.value?'Die Version wurde in einem anderen Tab geändert. Bitte Liste aktualisieren.':'The version changed in another tab. Refresh the list.'
  return de.value?'Die Sicherung konnte nicht vollständig geprüft oder gespeichert werden. Die vorhandenen Versionen bleiben erhalten.':'The backup could not be fully verified or stored. Existing versions are retained.'
}
async function run(action) {
  if(working.value)return
  working.value=true;message.value='';controller=new AbortController()
  try{await action(controller.signal)}catch(error){if(alive)message.value=errorText(error)}finally{if(alive)working.value=false;controller=null}
}
async function refresh(){await run(async()=>{const rows=await listBackupVersions();if(alive){versions.value=rows;message.value=rows.length?'':(de.value?'Noch keine Sicherungen in diesem Browser.':'No backups saved in this browser yet.')}})}
async function add(file,name){await run(async signal=>{const result=await saveBackupVersion(file,{filename:name,signal});const rows=await listBackupVersions();if(alive){versions.value=rows;message.value=result.added?(de.value?'Vollständig geprüft und in diesem Browser gespeichert.':'Fully verified and saved in this browser.'):(de.value?'Diese exakte Sicherung ist bereits gespeichert.':'This exact backup is already saved.')}})}
async function importFile(event){const file=event.target.files?.[0];event.target.value='';if(file)await add(file,file.name)}
async function addLatest(){if(props.latest?.blob)await add(props.latest.blob,props.latest.filename)}
async function select(id){await run(async signal=>{const result=await loadBackupVersion(id,{signal});if(alive){selected.value=result;query.value='';fileKind.value='all';page.value=1;compareId.value='';changes.value=null}})}
async function compare(){await run(async signal=>{const result=await loadBackupVersion(compareId.value,{signal});if(alive)changes.value=compareBackupVersions(selected.value.archive,result.archive)})}
async function removeVersion(){const row=removePending.value;if(!row)return;await run(async()=>{await deleteBackupVersion(row.id,row.savedAt);const rows=await listBackupVersions();if(alive){versions.value=rows;removePending.value=null;if(selected.value?.version.id===row.id)selected.value=null;compareId.value='';changes.value=null}})}
function downloadArchive(){if(selected.value)try{saveBlob(selected.value.blob,selected.value.version.filename)}catch(error){message.value=errorText(error)}}
function downloadFile(row){try{saveBlob(new Blob([readBackupArchiveFile(selected.value.archive,row.sourcePath)]),row.archivePath.split('/').pop())}catch(error){message.value=errorText(error)}}
function restore(){if(selected.value&&props.connected&&!props.blocked&&!working.value)emit('prepare-restore',{file:new File([selected.value.blob],selected.value.version.filename,{type:'application/zip'}),schema:selected.value.archive.version})}
onMounted(refresh)
onBeforeUnmount(()=>{alive=false;controller?.abort()})
</script>

<style scoped>
.backup-library{margin:1.2rem 0;padding:1rem;border:1px solid #c4d6df;border-radius:12px;background:#f7fafb;overflow-wrap:anywhere}
h3,h4{margin:.2rem 0 .7rem}.backup-library p{line-height:1.5}.library-note,small{font-size:.8rem;color:#536775}.library-actions{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.6rem 0}.backup-library button,.backup-library input,.backup-library select{font:inherit;min-height:42px;max-width:100%;box-sizing:border-box}.backup-library button{border:1px solid #7897aa;border-radius:7px;padding:.45rem .7rem;background:white;color:#173e56;cursor:pointer}.backup-library button:disabled{opacity:.5;cursor:default}.backup-library button[aria-pressed=true]{background:#dceff3;border-color:#126279}.backup-library label{display:grid;gap:.35rem;margin:.5rem 0}.library-versions,.library-files{list-style:none;padding:0}.library-versions li,.library-files li{display:flex;align-items:center;gap:.5rem;justify-content:space-between;margin:.4rem 0;padding:.35rem 0;border-bottom:1px solid #d5e1e6}.library-versions li>button:first-child{flex:1;text-align:left;min-width:0}.library-versions small{display:block;margin-top:.25rem}.library-files li>span{min-width:0}.library-files small{display:block}.library-files button{flex-shrink:0}.library-confirm{border:1px solid #ab7f36;padding:.7rem;border-radius:8px;background:#fff9ed}.library-selected{border-top:2px solid #c4d6df;padding-top:1rem}.backup-library input[type=search],.backup-library select{width:100%;border:1px solid #7897aa;padding:.4rem;border-radius:7px}.backup-library input[type=file]{width:100%}
@media(max-width:540px){.backup-library{padding:.75rem}.library-versions li,.library-files li{align-items:flex-start;flex-wrap:wrap}.library-versions li>button:first-child{flex-basis:100%}.library-files li>span{flex-basis:100%}}
</style>
