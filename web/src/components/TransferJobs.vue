<template>
  <section class="transfer-jobs" aria-labelledby="job-overview-title">
    <h3 id="job-overview-title">{{ words.title }}</h3>
    <button type="button" @click="refresh">{{ locale?.startsWith('de') ? 'Auftragsstand aktualisieren' : 'Refresh jobs' }}</button>
    <p v-if="message" role="status">{{ message }}</p>
    <div v-if="inFlight" role="status"><strong>{{ words.active }}</strong> · {{ inFlight.target || words.unknown }}<p>{{ date(inFlight.startedAt) }} · {{ words.device }} {{ inFlight.device?.slice(0,12) || words.unknown }} · {{ inFlight.firmware || words.unknown }} · {{ inFlight.web || words.unknown }}</p></div>
    <p v-if="resume"><strong>{{ words.deferred }}</strong> · {{ resume.plan?.rootPath }} · {{ resume.job?.completed?.length }} / {{ resume.selectedPaths?.length }}</p>
    <section class="saved-selections"><h4>{{ words.saved }}</h4><UploadJobQueue v-if="!dialogOpen" :locale="locale" :blocked="blocked || Boolean(resume)" :binding="binding" :refresh-key="refreshKey" @load-selection="$emit('load-selection',$event)" /></section>
    <p v-if="!rows.length && !message">{{ words.empty }}</p>
    <article v-for="row in rows" :key="row.id" class="job-outcome">
      <h4>{{ row.id===inFlight?.id ? words.active : row.state==='complete' ? words.finished : words.open }} · {{ row.target || words.unknownRecord }}</h4>
      <dl>
        <dt>{{ words.historical }}</dt><dd><time :datetime="row.recordedAt">{{ date(row.recordedAt) }}</time></dd>
        <dt>{{ words.device }}</dt><dd>{{ row.device?.slice(0,12) || words.unknown }}</dd>
        <dt>{{ words.web }}</dt><dd>{{ row.web || words.unknown }} <code v-if="row.webId">{{ row.webId.slice(0,12) }}</code></dd>
        <dt>{{ words.firmware }}</dt><dd>{{ row.firmware || words.unknown }}</dd>
        <dt>{{ words.written }}</dt><dd>{{ row.written ?? words.unknown }}<span v-if="row.written!=null && row.total"> / {{ row.total }}</span></dd>
        <dt>{{ words.publish }}</dt><dd>{{ row.publicationLowerBound && row.publications ? '≥ ' : '' }}{{ row.publications ?? words.unknown }}</dd>
        <dt>{{ words.content }}</dt><dd>{{ checks(row.content) }}</dd>
        <dt>{{ words.raw }}</dt><dd>{{ checks(row.raw) }}</dd>
      </dl>
      <p v-if="row.validationState==='incomplete'">{{ words.pending }}</p>
      <p v-if="row.manifest && !matchesIntent(row.manifest,deviceBinding)">{{ words.binding }}</p>
      <div class="job-buttons">
        <button type="button" :disabled="blocked || Boolean(verifying) || !canVerify(row)" @click="audit(row)">{{ words.readOnly }}</button>
        <button v-if="row.comparison" type="button" @click="expanded=expanded===row.id?null:row.id" :aria-expanded="expanded===row.id">{{ words.reopen }}</button>
        <button type="button" @click="library?.showJob(row.id)">{{ words.reports }}</button>
        <button type="button" @click="library?.exportJob(row.id)">{{ words.download }}</button>
      </div>
      <div v-if="verifying===row.id"><progress :value="read" :max="row.total"></progress> {{ read }} / {{ row.total }}
        <button type="button" @click="controller?.abort()">{{ words.stop }}</button></div>
      <div v-if="expanded===row.id" class="job-comparison">
        <table><thead><tr><th>{{ words.target }}</th><th>{{ words.content }}</th><th>Raw128</th></tr></thead><tbody>
          <tr v-for="entry in row.comparison.entries" :key="entry.path"><td>{{ entry.path }}</td><td>{{ stateText(entry.content) }}</td><td>{{ stateText(entry.raw128) }}</td></tr>
        </tbody></table>
      </div>
    </article>
    <button v-if="pending" type="button" @click="saveAudit(pending)">{{ words.retrySave }}</button>
    <slot name="unsaved"/>
    <p>{{ words.local }}</p>
    <LocalEvidenceLibrary ref="library" :locale="locale" :revision="revision" @changed="refresh"/>
  </section>
</template>
<script setup>
import {computed,ref,shallowRef,watch,onBeforeUnmount} from 'vue'
import {createEvidenceStore} from '../lib/local-evidence-store.js'
import {validateUploadIntent} from '../lib/upload-intent.js'
import {matchesIntent,summarizeJob} from '../lib/transfer-jobs.js'
import {transferWords} from '../i18n/transfer-jobs.js'
import LocalEvidenceLibrary from './LocalEvidenceLibrary.vue'
import UploadJobQueue from './UploadJobQueue.vue'
const props=defineProps({locale:String,revision:Number,inFlight:Object,resume:Object,deviceBinding:Object,binding:Object,refreshKey:Number,dialogOpen:Boolean,blocked:Boolean,verify:{type:Function,required:true}})
const emit=defineEmits(['busy','stored','unsaved','load-selection'])
const words=computed(()=>transferWords(props.locale)),rows=shallowRef([]),library=ref(null),message=ref(''),expanded=ref(null),verifying=ref(null),read=ref(0),pending=shallowRef(null)
const store=createEvidenceStore()
let epoch=0,controller=null
const date=value=>value && Number.isFinite(Date.parse(value))?new Date(value).toLocaleString(props.locale?.replace('_','-')||'en'):words.value.unknown
const checks=v=>v?`${v.matched} ${words.value.matchesOf} ${v.checked} ${words.value.matches}`:words.value.unknown
function stateText(value){return ({matches:words.value.matches,differs:props.locale?.startsWith('de')?'Abweichend':'Differs','absent-in-capture':props.locale?.startsWith('de')?'Fehlt im Abbild':'Absent in capture'})[value]||words.value.unknown}
async function refresh(){
  const stamp=++epoch
  try{
    const records=await store.list(),byJob=new Map()
    for(const row of records.filter(r=>r.jobId && ['intent','outcome','comparison'].includes(r.kind))){
      if(!byJob.has(row.jobId))byJob.set(row.jobId,[])
      byJob.get(row.jobId).push(row)
    }
    const result=[]
    for(const [id,records] of byJob){
      const intentRow=records.find(r=>r.kind==='intent')
      let intent=null
      if(intentRow){
        const value=await store.read(intentRow)
        if(value.scope==='immutable-upload-intent' && value.jobId===id){
          try{await validateUploadIntent(value);intent=value}catch{/* An unbound historical row stays available for local export. */}
        }
      }
      if(!intent){result.push({id,recordedAt:records[0].createdAt,state:'unknown'});continue}
      const source=await Promise.all(records.filter(r=>r.kind!=='intent').map(r=>store.read(r)))
      const outcome=source.find(o=>o.scope==='upload-job-outcome'&&o.jobId===id&&o.intentSha256===intent.manifestSha256)
      const comparison=source.find(o=>o.jobId===id&&o.referenceDigest===intent.manifestSha256&&['offline-reference-capture-comparison','read-only-job-verification'].includes(o.scope))
      result.push(summarizeJob(intent,outcome,comparison))
    }
    if(stamp===epoch){rows.value=result;message.value=''}
  }catch{if(stamp===epoch)message.value=words.value.failed}
}
function canVerify(row){return !pending.value && matchesIntent(row.manifest,props.deviceBinding)}
async function saveAudit(value){
  try{await store.save('comparison',value,{jobId:value.jobId,label:value.rootPath});pending.value=null;emit('unsaved',false);emit('stored');await refresh()}
  catch{pending.value=value;emit('unsaved',true);message.value=words.value.failed}
}
async function audit(row){
  if(verifying.value||props.blocked||!canVerify(row))return
  verifying.value=row.id;read.value=0;controller=new AbortController();emit('busy',true)
  try{const result=await props.verify(row.manifest,controller.signal,count=>{read.value=count});await saveAudit(result)}
  catch{message.value=words.value.failed}
  finally{verifying.value=null;controller=null;emit('busy',false)}
}
watch(()=>props.revision,refresh,{immediate:true})
onBeforeUnmount(()=>{++epoch;controller?.abort()})
</script>
<style scoped>
.transfer-jobs{margin-top:1.2rem;overflow-wrap:anywhere;min-width:0}.transfer-jobs h3,.transfer-jobs h4{margin:.5rem 0}.job-outcome{border-top:1px solid var(--el-border-color);padding:.8rem 0}.job-outcome dl{display:grid;grid-template-columns:fit-content(45%) 1fr;gap:.22rem .7rem}.job-outcome dd{margin:0}.job-buttons{display:flex;flex-wrap:wrap;gap:.4rem}.transfer-jobs button{font:inherit;min-height:44px;background:var(--el-bg-color);color:var(--el-text-color-primary);border:1px solid var(--el-border-color-darker);border-radius:.5rem;padding:.4rem .65rem}.transfer-jobs button:disabled{opacity:.55}.job-comparison{max-height:24rem;overflow:auto}.job-comparison th,.job-comparison td{text-align:start;padding:.3rem}
</style>
