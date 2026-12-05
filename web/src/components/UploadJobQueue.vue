<template>
  <section class="upload-job-queue" aria-labelledby="upload-job-queue-title">
    <h4 id="upload-job-queue-title">{{ de ? 'Gespeicherte Uploadaufträge' : 'Saved upload jobs' }}</h4>
    <p>{{ de ? 'Bis zu 8 Auswahlen mit zusammen 16 MiB, je höchstens 2 MiB. Die Dateien bleiben in diesem Browser gespeichert.' : 'Keep up to 8 selections totalling 16 MiB, with at most 2 MiB each. Files are stored in this browser.' }}</p>
    <button type="button" :disabled="blocked || working" @click="refresh">{{ de ? 'Liste aktualisieren' : 'Refresh list' }}</button>
    <p v-if="message" role="status" aria-live="polite">{{ message }}</p>
    <ul class="job-list">
      <li v-for="job in jobs" :key="job.identity.publicationId">
        <div class="job-description">
          <strong>{{ job.name }}</strong>
          <small>{{ date(job.createdAt) }} · {{ job.fileCount }} {{ de ? 'Dateien' : 'files' }} · {{ size(job.totalBytes) }}</small>
          <small>{{ job.context.rootPath }} · {{ job.context.firmwareVersion }}</small>
          <small>{{ de ? 'Gerätebindung' : 'Device binding' }} {{ job.deviceDigest?.slice(0,12) || (de ? 'unbekannt' : 'unknown') }} · Web {{ job.webVersion || (de ? 'unbekannt' : 'unknown') }} <code v-if="job.webSourceId">{{ job.webSourceId.slice(0,12) }}</code></small>
          <small>{{ de ? 'Gespeicherte Auswahl. Schreib-, Ordnerfreigabe-, Inhalts- und Raw128-Belege gehören zum ausgeführten Auftrag.' : 'Saved selection. Write, folder publication, content and Raw128 receipts belong to the executed job.' }}</small>
          <small v-if="!matchesBinding(job)">{{ de ? 'Zum Laden ursprüngliches Gerät, Firmware und Zielordner wählen.' : 'To load, select the original device, firmware and destination folder.' }}</small>
        </div>
        <div class="job-actions">
          <button type="button" :disabled="!canLoad(job)" @click="loadSelection(job)">{{ de ? 'Auswahl laden' : 'Load selection' }}</button>
          <button type="button" :disabled="blocked || working" @click="requestRemove(job)">{{ de ? 'Entfernen' : 'Remove' }}</button>
        </div>
      </li>
    </ul>
    <div v-if="removePending" class="job-remove" role="group" :aria-label="de ? 'Auftrag entfernen' : 'Remove job'">
      <p>{{ removePending.name }}: {{ de ? 'Diesen Auftrag und seine lokalen Dateien aus diesem Browser entfernen?' : 'Remove this job and its local files from this browser?' }}</p>
      <button type="button" :disabled="blocked || working" @click="removeJob">{{ de ? 'Auftrag entfernen' : 'Remove job' }}</button>
      <button type="button" :disabled="working" @click="removePending = null">{{ de ? 'Behalten' : 'Keep' }}</button>
    </div>
    <p class="job-note">{{ de ? 'Laden startet keinen Upload. Danach das Gerät neu vergleichen und die Übertragung ausdrücklich starten. Browserdaten löschen entfernt auch diese Aufträge.' : 'Loading does not start an upload. Compare the device again, then explicitly start the transfer. Clearing browser data also removes these jobs.' }}</p>
  </section>
</template>

<script>
import {createUploadJobStore,uploadJobErrorText} from '../lib/stored-upload-jobs.js'
export default {
  props:{locale:{type:String,default:'de_DE'},blocked:Boolean,binding:{type:Object,default:null},refreshKey:{type:Number,default:0}},
  emits:['load-selection','deleted'],
  data(){return {jobs:[],working:false,message:'',removePending:null}},
  computed:{de(){return this.locale.startsWith('de')}},
  watch:{
    blocked(value){if(value)this.cancel();else this.refresh()},
    refreshKey(){if(!this.blocked)this.refresh()},
  },
  mounted(){this._alive=true;this._refreshOnFocus=()=>this.refresh();globalThis.addEventListener?.('focus',this._refreshOnFocus);this.refresh()},
  beforeUnmount(){this._alive=false;this.cancel();globalThis.removeEventListener?.('focus',this._refreshOnFocus)},
  methods:{
    size(value){return `${(value/1024).toFixed(1)} KiB`},
    date(value){return new Date(value).toLocaleString(this.de?'de-DE':'en-GB')},
    matchesBinding(job){const a=job?.context,b=this.binding;return !!a && !!b && a.deviceKey===b.deviceKey && a.firmwareVersion===b.firmwareVersion && a.rootPath===b.rootPath},
    canLoad(job){return !this.blocked && !this.working && this.matchesBinding(job)},
    loadSelection(job){if(this.canLoad(job))this.$emit('load-selection',{identity:{...job.identity},summary:{...job,context:{...job.context},identity:{...job.identity}}})},
    requestRemove(job){if(!this.blocked&&!this.working)this.removePending=job},
    cancel(){this._controller?.abort();this._controller=null;this.working=false;this.removePending=null},
    async run(action){
      if(this.blocked||this.working||!this._alive)return
      const controller=new AbortController();this._controller=controller;this.working=true;this.message=''
      const check=()=>{if(!this._alive||this.blocked||controller.signal.aborted||this._controller!==controller)throw Object.assign(Error('Cancelled'),{code:'UPLOAD_JOB_CANCELLED'})}
      try{await action({signal:controller.signal,check});check()}
      catch(error){if(this._alive&&!this.blocked&&this._controller===controller)this.message=uploadJobErrorText(error,this.locale)}
      finally{if(this._controller===controller){this._controller=null;this.working=false}}
    },
    async refresh(){await this.run(async options=>{const rows=await createUploadJobStore().list(options);options.check();this.jobs=rows;this.removePending=null;this.message=rows.length?'':(this.de?'Noch keine Uploadaufträge in diesem Browser.':'No upload jobs saved in this browser yet.')})},
    async removeJob(){
      const job=this.removePending;if(!job)return
      await this.run(async options=>{
        await createUploadJobStore().remove(job.identity,options);options.check()
        const rows=await createUploadJobStore().list(options);options.check()
        this.jobs=rows;this.removePending=null;this.message=this.de?'Auftrag aus diesem Browser entfernt.':'Job removed from this browser.'
        this.$emit('deleted',{identity:{...job.identity}})
      })
    },
  },
}
</script>

<style scoped>
.upload-job-queue{margin-top:1rem;padding:.8rem;border:1px solid #c4d6df;border-radius:8px;background:#f7fafb;overflow-wrap:anywhere}.upload-job-queue h4{margin:0 0 .5rem}.upload-job-queue p{line-height:1.5}.upload-job-queue button{font:inherit;min-height:42px;max-width:100%;border:1px solid #7897aa;border-radius:7px;padding:.4rem .65rem;background:white;color:#173e56;cursor:pointer}.upload-job-queue button:disabled{opacity:.5;cursor:default}.job-list{list-style:none;padding:0}.job-list li{display:flex;align-items:center;gap:.6rem;justify-content:space-between;border-bottom:1px solid #d5e1e6;padding:.65rem 0}.job-description{min-width:0}.job-description small{display:block;margin-top:.25rem}.job-description small,.job-note{font-size:.8rem;color:var(--studio-muted)}.job-actions{display:flex;flex-wrap:wrap;gap:.4rem;flex-shrink:0}.job-remove{border:1px solid #ab7f36;border-radius:8px;padding:.7rem;background:#fff9ed}.job-remove button{margin-right:.4rem}@media(max-width:540px){.job-list li{align-items:flex-start;flex-direction:column}.job-actions{width:100%}.upload-job-queue{padding:.6rem}}
</style>
