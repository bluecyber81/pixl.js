// Observes existing PXPD counters only. No timer, ADC or additional BLE request.
export function createPowerFreshnessObserver() {
  let previous=null
  return {
    reset(){previous=null},
    observe(power,{session,firmwareVersion,monotonicMs}={}) {
      const base={schemaVersion:1,scope:'successful-sample-counter-comparison',state:'unknown',reason:'first-observation',successfulSamplesDelta:null,idleSkipsDelta:null,ageMilliseconds:null,
        limitation:'Counter comparison within the browser connection, not an ADC timestamp, exact sample age or proof that no unobserved application restart occurred.'}
      const s=power?.sampling,word=v=>Number.isSafeInteger(v)&&v>=0&&v<0xffffffff
      if(!Number.isSafeInteger(session)||!Number.isFinite(monotonicMs)||!s||![s.attempts,s.failures,s.idleSkips].every(word)||s.failures>s.attempts||power.sampleCollected!==true||power.voltageValid!==true){previous=null;return {...base,reason:'invalid-or-saturated-counters'}}
      const current={session,firmwareVersion,monotonicMs,attempts:s.attempts,failures:s.failures,skips:s.idleSkips,lipo:power.lipoMode},old=previous;previous=current
      if(!old)return base
      if(old.session!==session||old.firmwareVersion!==firmwareVersion||old.lipo!==current.lipo)return {...base,reason:'session-or-measurement-source-changed'}
      if(monotonicMs<=old.monotonicMs||current.attempts<old.attempts||current.failures<old.failures||current.skips<old.skips)return {...base,reason:'counter-or-clock-discontinuity'}
      const delta=current.attempts-old.attempts-(current.failures-old.failures)
      if(delta<0)return {...base,reason:'inconsistent-counter-delta'}
      return {...base,state:delta>0?'successful-sample-advanced':'no-new-success-observed',reason:'counters-compared',successfulSamplesDelta:delta,idleSkipsDelta:current.skips-old.skips}
    },
  }
}
export function powerFreshnessText(value,locale='en') {
  const de=locale.startsWith('de')
  if(value?.state==='successful-sample-advanced')return de?`${value.successfulSamplesDelta} erfolgreiche Abtastung(en) seit dem vorherigen Zählerstand. Das genaue Messwertalter ist unbekannt.`:`${value.successfulSamplesDelta} successful sample(s) since the previous counter observation. Exact sample age is unknown.`
  if(value?.state==='no-new-success-observed')return de?'Seit dem vorherigen Zählerstand keine neue erfolgreiche Abtastung erkennbar.':'No new successful sample is visible since the previous counter observation.'
  return de?'Messwertalter unbekannt; noch kein vergleichbarer Zählerverlauf.':'Sample age unknown; no comparable counter sequence yet.'
}
