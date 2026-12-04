<template>
  <details class="build-reference" data-testid="lcd716-evidence">
    <summary>{{ de ? 'Prüfstand am LCD mit App716' : 'App716 LCD test record' }}</summary>
    <p>{{ evidence.firmware }} · {{ de ? 'Ein Besitzer-LCD. Die Gesamtfreigabe steht aus.' : 'One owner LCD. Overall hardware acceptance is pending.' }}</p>
    <section v-for="session in evidence.sessions" :key="session.webSourceId">
      <h4><time :datetime="session.date">{{ session.date }}</time> · {{ session.web }} · {{ session.distribution === 'public' ? (de ? 'öffentlich' : 'public') : (de ? 'privat' : 'private') }}</h4>
      <ul><li v-for="check in session.checks" :key="check.id">
        <strong>{{ check.status === 'confirmed' ? (de ? 'Bestätigt' : 'Confirmed') : (de ? 'Teilergebnis' : 'Partial') }}</strong> · {{ de ? check.de : check.en }}
      </li></ul>
    </section>
    <p>{{ de ? 'Offen sind der native Android-Test und der Gerätetest mit dieser neuen Webversion.' : 'Native Android testing and on-device validation with this new web release are pending.' }}</p>
    <a :href="reportUrl" download="App716-LCD-Pruefstand.json">{{ de ? 'Prüfbericht mit vollständigen SourceIDs (JSON)' : 'Test report with full SourceIDs (JSON)' }}</a>
  </details>
</template>

<script setup>
import evidence from '../data/app716-hardware-evidence.json';
import reportUrl from '../data/app716-hardware-evidence.json?url&no-inline';
defineProps({de: Boolean});
</script>

<style scoped>
details { margin-block: 1rem; padding: .8rem; border: 1px solid var(--studio-line, #abbac4); border-radius: .5rem; }
summary { cursor: pointer; font-weight: 650; }
ul { padding-inline-start: 1.4rem; }
li + li { margin-block-start: .4rem; }
</style>
