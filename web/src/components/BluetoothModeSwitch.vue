<template>
  <details ref="guide" class="bt-mode-guide" @toggle="onToggle">
    <summary ref="toggle" @click="open && cancelAttempt()">{{ text.title }}</summary>
    <div v-if="open" class="bt-mode-body">
      <p role="status">{{ text.current }} <strong>{{ current ? text.names[current] : text.none }}</strong></p>
      <label>{{ text.target }}
        <select v-model="target" :disabled="pending" @change="notice=''">
          <option value="">{{ text.choose }}</option>
          <option v-for="mode in modes" :key="mode" :value="mode">{{ text.names[mode] }}</option>
        </select>
      </label>
      <p v-if="step==='blocked'" role="status">{{ text.blocked }}</p>
      <p v-else-if="step==='release'">{{ text.releaseHint }}</p>
      <p v-else-if="step==='handoff'">{{ text.handoffHint }}</p>
      <p v-else-if="step==='prepare'">{{ text.instructions[target] }}</p>
      <p v-if="notice" role="status">{{ text[notice] }}</p>
      <div class="bt-mode-actions">
        <button v-if="step!=='choose'" type="button" :disabled="pending || step==='blocked'" @click="advance">{{ text.actions[step] }}</button>
        <button type="button" @click="close">{{ text.cancel }}</button>
      </div>
    </div>
  </details>
</template>

<script>
import { lcdBluetoothModes, nextModeStep } from '../lib/bluetooth-mode-switch.js'

const de = {
  title:'Bluetooth-Modus wechseln (LCD)', current:'Aktive Verbindung', none:'Keine',
  target:'Zielmodus', choose:'Bitte auswählen', cancel:'Schließen', blocked:'Ein Vorgang läuft. Warte auf seinen Abschluss oder brich ihn in seinem Bereich ab.',
  names:{files:'Dateiübertragung',remote:'Fernbedienung',stream:'Bildempfang'},
  actions:{release:'Aktuelle Verbindung trennen',handoff:'Dateimodus über Fernbedienung öffnen',prepare:'Zum Verbinden',show:'Aktiven Bereich öffnen',blocked:'Wechsel gesperrt'},
  releaseHint:'Trenne zuerst die aktuelle Verbindung. Anschließend wählst du den Zielmodus am LCD.',
  handoffHint:'Die Fernbedienung fordert den Dateimodus am LCD an. Ein laufendes Spiel kannst du im nächsten Schritt beenden oder weiterspielen.',
  instructions:{files:'Öffne am LCD „Bluetooth-Dateiübertragung“. Gehe zum Dateibereich, tippe auf „Verbinden“ und wähle Pixl.js.',
    remote:'Verlasse am LCD die Dateiverbindung oder den Bildempfang. Öffne Einstellungen → Fernsteuern → bis Aus. Verbinde die Fernbedienung und wähle Pixl.Remote.',
    stream:'Öffne im LCD-Hauptmenü „BLE-Bildempfang“. Verbinde den Bildempfänger und wähle Pixl.js.'},
  remoteReady:'Der Wechsel wurde angefordert. Verbinde Pixl.js, um den Dateimodus zu bestätigen.', released:'Die vorherige Verbindung wurde getrennt.', changed:'Der Verbindungszustand hat sich geändert. Prüfe den angezeigten Modus.', failed:'Der Wechsel konnte nicht abgeschlossen werden. Prüfe den Verbindungsstatus.'
}
const en = {
  title:'Switch Bluetooth mode (LCD)', current:'Active connection', none:'None',
  target:'Target mode', choose:'Choose a mode', cancel:'Close', blocked:'An operation is in progress. Wait for it to finish or cancel it in its workspace.',
  names:{files:'File transfer',remote:'Remote control',stream:'Image receiver'},
  actions:{release:'Disconnect current session',handoff:'Open files using remote control',prepare:'Continue to connection',show:'Open active workspace',blocked:'Switch unavailable'},
  releaseHint:'Disconnect the current session first. Then select the target mode on the LCD.',
  handoffHint:'The remote requests file mode on the LCD. If a game is running, you can exit it or keep playing in the next step.',
  instructions:{files:'Open Bluetooth file transfer on the LCD. Go to Files, press Connect and choose Pixl.js.',
    remote:'Exit file transfer or the image receiver on the LCD. Open Settings → Remote → until off. Connect the remote and choose Pixl.Remote.',
    stream:'Open BLE image stream in the LCD main menu. Connect the image receiver and choose Pixl.js.'},
  remoteReady:'The switch was requested. Connect to Pixl.js to confirm file transfer.', released:'The previous connection was closed.', changed:'The connection state changed. Check the displayed mode.', failed:'The switch could not be completed. Check the connection status.'
}

export default {
  props:{locale:String,current:String,blocked:Boolean,remoteFileHandoff:Boolean,perform:{type:Function,required:true}},
  data(){return {modes:lcdBluetoothModes,open:false,target:'',notice:'',pending:false,attempt:0}},
  computed:{
    text(){return this.locale?.startsWith('de') ? de : en},
    step(){return nextModeStep(this.current,this.target,this.blocked,this.remoteFileHandoff)}
  },
  beforeUnmount(){this.cancelAttempt()},
  methods:{
    cancelAttempt(){this._cancel?.abort();this._cancel=null;this.attempt++;this.pending=false},
    onToggle(){this.open=this.$refs.guide.open;if(!this.open){this.cancelAttempt();this.target='';this.notice=''}},
    close(){this.cancelAttempt();this.$refs.guide.open=false;this.$refs.toggle.focus()},
    async advance(){
      if(this.pending || !this.open || this.step==='choose' || this.step==='blocked')return
      this.pending=true
      const attempt=++this.attempt
      const cancel=new AbortController()
      this._cancel=cancel
      try{
        const result=await this.perform(this.current,this.target,this.step,cancel.signal)
        if(attempt!==this.attempt)return
        if(result==='opened'){this.$refs.guide.open=false;return}
        this.notice=result
      }catch{if(attempt===this.attempt)this.notice='failed'}
      finally{if(attempt===this.attempt){this._cancel=null;this.pending=false}}
    }
  }
}
</script>

<style scoped>
.bt-mode-guide{margin:.4rem 0;color:var(--el-text-color-primary)}
.bt-mode-guide summary{width:fit-content;cursor:pointer;padding:.5rem .3rem;font-weight:600}
.bt-mode-body{max-width:39rem;padding:.65rem .85rem;border:1px solid var(--el-border-color);border-radius:.5rem}
.bt-mode-body p{margin:0 0 .6rem;line-height:1.45}
.bt-mode-body label{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;margin-bottom:.6rem}
.bt-mode-actions{display:flex;gap:.4rem;flex-wrap:wrap}
.bt-mode-guide select,.bt-mode-guide button{max-width:100%;min-height:44px;padding:.35rem .65rem;font:inherit;color:inherit;background:var(--el-bg-color);border:1px solid var(--el-border-color);border-radius:.35rem}
.bt-mode-guide button:disabled{opacity:.6}
.bt-mode-guide :focus-visible{outline:2px solid currentColor;outline-offset:2px}
</style>
