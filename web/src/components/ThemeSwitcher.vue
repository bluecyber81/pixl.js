<template>
  <label class="theme-switcher">
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.7" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </svg>
    <select :aria-label="labels.label" :title="labels.label" :value="mode" @change="selectMode">
      <option value="system">{{ labels.system }}</option>
      <option value="light">{{ labels.light }}</option>
      <option value="dark">{{ labels.dark }}</option>
    </select>
  </label>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const translations = {
  de_DE: { label: 'Farbschema', system: 'System', light: 'Hell', dark: 'Dunkel' },
  en: { label: 'Color scheme', system: 'System', light: 'Light', dark: 'Dark' },
  es: { label: 'Tema de color', system: 'Sistema', light: 'Claro', dark: 'Oscuro' },
  ja_JP: { label: '配色', system: 'システム', light: 'ライト', dark: 'ダーク' },
  ru_RU: { label: 'Цветовая тема', system: 'Системная', light: 'Светлая', dark: 'Тёмная' },
  sv_SE: { label: 'Färgschema', system: 'System', light: 'Ljust', dark: 'Mörkt' },
  zh_CN: { label: '配色方案', system: '跟随系统', light: '浅色', dark: '深色' },
  zh_TW: { label: '配色方案', system: '跟隨系統', light: '淺色', dark: '深色' }
}
const { locale } = useI18n({ useScope: 'global' })
const labels = computed(() => translations[locale.value] || translations.en)
const theme = window.AllmiiboTheme
const mode = ref(theme.getMode())
let unsubscribe
onMounted(() => {
  mode.value = theme.getMode()
  unsubscribe = theme.subscribe(value => { mode.value = value })
})
onUnmounted(() => unsubscribe?.())
function selectMode(event) {
  theme.setMode(event.target.value)
}
</script>
