<template>
  <section class="transfer-start" :aria-label="words.start">
    <ol><li v-for="(label,index) in words.steps" :key="label" :aria-current="index===step?'step':undefined">{{ label }}</li></ol>
    <p v-if="reason" role="status">{{ reason }}</p>
    <button v-if="!reason" type="button" class="next-step" @click="$emit(['connect','folder','files'][step])">{{ [words.connect,words.folder,words.files][step] }}</button>
    <div v-if="!connected" class="offline-actions">
      <button type="button" @click="$emit('demo')">{{ words.demo }}</button>
      <button type="button" @click="$emit('catalogue')">{{ words.catalogue }}</button>
    </div>
  </section>
</template>
<script setup>
import {computed} from 'vue'
import {transferWords} from '../i18n/transfer-jobs.js'
const props=defineProps({locale:String,connected:Boolean,connecting:Boolean,unsupported:Boolean,busy:Boolean,readOnly:Boolean,directory:String})
defineEmits(['connect','folder','files','demo','catalogue'])
const words=computed(()=>transferWords(props.locale))
const step=computed(()=>!props.connected?0:props.directory?2:1)
const reason=computed(()=>props.connecting?words.value.waiting:(!props.connected&&props.unsupported)?words.value.noBrowser:props.busy?words.value.occupied:props.readOnly?words.value.locked:'')
</script>
<style scoped>
.transfer-start{padding:.75rem 1rem;margin:.5rem 0 1rem;border:1px solid var(--el-border-color);border-radius:.7rem}.transfer-start ol{padding-inline-start:1.55rem;margin:0 0 .6rem}.transfer-start li{padding:.16rem 0}.transfer-start [aria-current=step]{font-weight:700}.transfer-start button{font:inherit;min-height:44px;padding:.4rem .8rem;border:1px solid var(--el-border-color-darker);border-radius:.45rem;background:var(--el-bg-color);color:var(--el-text-color-primary);cursor:pointer}.transfer-start .next-step{font-weight:650}.offline-actions{display:inline-flex;flex-wrap:wrap;gap:.45rem;margin:.2rem .35rem}
</style>
