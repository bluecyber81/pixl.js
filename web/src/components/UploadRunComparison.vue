<template>
  <section class="run-comparison" aria-labelledby="run-compare-title">
    <h3 id="run-compare-title">{{ t('Uploadläufe vergleichen','Compare upload runs') }}</h3>
    <p>{{ t('Wähle die Dateien jedes Laufs getrennt aus. UPLOAD.json oder ein exportierter Auftragsbeleg liefert die Messung. PHASEN, PLAN, VORHER, PLATZ_VORHER, ZIEL und progress.jsonl ergänzen sie. Die Auswertung läuft in diesem Browser.', 'Select the files for each run separately. UPLOAD.json or an exported job record supplies the measurement. Add PHASEN, PLAN, VORHER, PLATZ_VORHER, ZIEL and progress.jsonl for more detail. Analysis runs in this browser.') }}</p>
    <div class="pickers">
      <fieldset v-for="(slot,i) in slots" :key="i">
        <legend>{{ title(i) }}</legend>
        <label :for="'run-files-'+i">{{ t('Messdateien hinzufügen','Add measurement files') }}</label>
        <input :id="'run-files-'+i" type="file" accept=".json,.jsonl" multiple :disabled="slot.busy" @change="load(i,$event)">
        <span role="status">{{ slot.names.join(', ') }}</span>
        <button v-if="slot.run" type="button" :disabled="slot.busy" @click="clear(i)">{{ t('Lauf leeren','Clear run') }}</button>
        <p v-if="slot.error" role="alert">{{ errors[slot.error] || errors.format }}</p>
      </fieldset>
    </div>
    <button v-if="slots.every(s=>s.run)" type="button" :disabled="slots.some(s=>s.busy)" @click="slots.reverse()">{{ t('Läufe vertauschen','Swap runs') }}</button>
    <template v-if="slots.some(s=>s.run)">
      <p v-if="warnings.length" role="status">{{ t('Messbedingungen prüfen','Check measurement conditions') }} · {{ warnings.join(' · ') }}</p>
      <div class="comparison-table" tabindex="0" role="region" :aria-label="t('Messwerte, horizontal scrollbar','Measurements, horizontally scrollable')">
        <table>
          <caption>{{ t('Messwerte je Lauf. Die Differenz ist Lauf B minus Lauf A.','Measurements by run. Difference is run B minus run A.') }}</caption>
          <thead><tr><th scope="col">{{ t('Kennzahl','Metric') }}</th><th scope="col">{{ title(0) }}</th><th scope="col">{{ title(1) }}</th><th scope="col">{{ t('Differenz','Difference') }}</th></tr></thead>
          <tbody><tr v-for="row in rows" :key="row.key"><th scope="row">{{ row.label }}</th><td>{{ display(row,slots[0].run) }}</td><td>{{ display(row,slots[1].run) }}</td><td>{{ delta(row) }}</td></tr></tbody>
        </table>
      </div>
      <p>{{ t('Die 600-s-Zahl zählt am endgültigen Ziel bestätigte Dateien. „≥“ bezeichnet den letzten gesicherten Stand vor der Grenze. Phasen können sich überschneiden. Eine gekürzte Aufzeichnung oder eine andere Berechnungsmethode erhält keine Phasendifferenz.', 'The 600-second count covers files confirmed at the final destination. “≥” marks the last confirmed sample before the cutoff. Phases can overlap. A truncated recording or a different calculation method has no phase difference.') }}</p>
    </template>
  </section>
</template>

<script setup>
import { computed, ref, markRaw } from 'vue'
import { differentConditions, readUploadRun } from '../lib/upload-run-comparison.js'
const props=defineProps({locale:String})
const de=computed(()=>props.locale?.startsWith('de'))
const t=(a,b)=>de.value?a:b
const blank=()=>({files:[],names:[],run:null,error:'',busy:false})
const slots=ref([blank(),blank()])
const title=i=>t('Lauf ','Run ')+(i?'B':'A')
const errors=computed(()=>({
  format:t('Datei nicht als Messbeleg erkannt. Wähle die JSON- oder JSONL-Messdateien eines Laufs.', 'Unrecognized measurement file. Select JSON or JSONL measurement files from one run.'),
  conflict:t('Widersprüchliche Angaben. Prüfe, ob alle Dateien zum selben Lauf gehören.', 'Conflicting values. Check that the files belong to the same run.'),
  size:t('Wähle höchstens 32 Dateien und insgesamt höchstens 64 MiB pro Lauf.', 'Select at most 32 files and at most 64 MiB per run.')
}))
function clear(i){ slots.value[i]=blank() }
async function load(i,event){
  const files=Array.from(event.target.files||[]);event.target.value=''
  if(!files.length)return
  const slot=slots.value[i];slot.error='';slot.busy=true
  try {
    const all=[...slot.files,...files.filter(f=>!slot.files.some(old=>old.name===f.name && old.size===f.size && old.lastModified===f.lastModified))]
    const run=await readUploadRun(all)
    slot.files=markRaw(all);slot.names=all.map(f=>f.name);slot.run=markRaw(run)
  } catch(e){slot.error=e.message}
  finally{slot.busy=false}
}
const rows=computed(()=>[
  ['firmware','Firmware','Firmware'],['counter','App-Zähler','App counter'],['web','Web-SourceID','Web SourceID'],
  ['tree','Dateisatz-Kennung','Dataset ID'],['manifest','Vergleichsfingerabdruck der Dateiauswahl','Selection fingerprint'],
  ['files','Dateien','Files','count'],['selectedBytes','Ausgewählte Nutzbytes','Selected payload','bytes'],
  ['uploadedBytes','Übertragene Nutzbytes','Transferred payload','bytes'],['free','Freier Speicher vor Upload','Free space before upload','bytes'],
  ['rootCount','Wurzeleinträge vor Upload','Root entries before upload','count'],['mtu','Effektive ATT-MTU','Effective ATT MTU','count'],
  ['policy','Gruppierungsmodus','Grouping mode'],['route','Übertragungsweg','Transfer route'],
  ['executionMs','Reine Übertragung','Transfer only','ms'],['receiptMs','Bis zur Erfolgsquittung','Time to success receipt','ms'],
  ['uiMs','Bis zur fertigen Oberfläche','Time until UI ready','ms'],
  ['uiTargetGapMs','1.081 Dateien: Abstand der Oberfläche zum 600-s-Ziel','1,081 files: UI time relative to the 600-second target','ms'],['target600','Am Ziel bestätigt nach 600 s','Confirmed at destination after 600 s','count'],
  ['staging','Zwischenspeichern','Staging','phase'],['directory-publish','Freigabe am Ziel','Destination publication','phase'],
  ['preflight','Vorprüfung','Preflight','phase']
].map(([key,german,english,unit])=>({key,label:t(german,english),unit})))
const warnings=computed(()=>{
  const [a,b]=slots.value.map(s=>s.run);if(!a||!b)return []
  return differentConditions(a,b).map(key=>key==='dataset'?t('Unterschiedliche Dateisätze','Different datasets'):
    key==='unknownDataset'?t('Gleichheit des Dateisatzes nicht belegt','Dataset identity unconfirmed'):
      t('Abweichend: ','Differs: ')+rows.value.find(r=>r.key===key)?.label)
})
const missing=()=>t('nicht erfasst','not recorded')
function format(value,unit,signed=false){
  if(typeof value!=='number')return value
  const time=unit==='ms'||unit==='phase',digits=time?3:0
  return new Intl.NumberFormat(de.value?'de-DE':'en-GB',{minimumFractionDigits:digits,maximumFractionDigits:digits,signDisplay:signed?'exceptZero':'auto'})
    .format(time?value/1000:value)+(time?' s':unit==='bytes'?' B':'')
}
function value(row,run){return row.unit==='phase'?run?.phases[row.key]?.ms:run?.[row.key]}
function display(row,run){
  const v=value(row,run);if(v==null)return missing()
  const basis=run.phases[row.key]?.basis
  const suffix=basis==='partial'?t(' (Teilerfassung)',' (partial)'):basis==='union'?t(' (Zeitabdeckung)',' (interval union)'):''
  return (row.key==='target600' && run.targetLowerBound?'≥ ':'')+format(v,row.unit,row.key==='uiTargetGapMs')+suffix
}
function delta(row){
  const [a,b]=slots.value.map(s=>s.run),first=value(row,a),second=value(row,b)
  if(typeof first!=='number'||typeof second!=='number'||!row.unit)return '—'
  if(row.unit==='phase' && (a.phases[row.key].basis!==b.phases[row.key].basis || a.phases[row.key].basis==='partial'))return '—'
  if(row.key==='target600' && (a.targetLowerBound||b.targetLowerBound))return '—'
  return format(second-first,row.unit,true)
}
</script>

<style scoped>
.run-comparison{margin:1rem 0;padding:1rem;border:1px solid var(--studio-rule);border-radius:.6rem;min-width:0}
.pickers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.75rem}
fieldset{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:.4rem;min-inline-size:0;margin:0;padding:.6rem;border:1px solid var(--studio-rule)}
input{box-sizing:border-box;width:100%;min-width:0;max-width:100%;font:inherit}fieldset span,td{overflow-wrap:anywhere}button{min-height:44px;margin-block:.3rem}
.comparison-table{max-width:100%;overflow-x:auto;margin-top:1rem}.comparison-table:focus-visible{outline:2px solid currentColor}
table{width:100%;min-width:34rem;table-layout:fixed;border-collapse:collapse;font-variant-numeric:tabular-nums}
caption{text-align:left;padding:.4rem 0}th,td{text-align:left;vertical-align:top;padding:.45rem;border-bottom:1px solid var(--studio-rule)}
</style>
