import { createApp } from 'vue'
import 'element-plus/es/components/breadcrumb/style/css'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/checkbox/style/css'
import 'element-plus/es/components/col/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/dropdown/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/loading/style/css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import 'element-plus/es/components/notification/style/css'
import 'element-plus/es/components/row/style/css'
import 'element-plus/es/components/upload/style/css'
import App from './App.vue'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './styles/theme.css'
import i18n, { getLanguage, prepareLanguage } from './i18n'
import { amiiboDeepLink } from './deep-link'
import { panelHeight } from './lib/panel-height.js'
import { installUiComponents } from './ui-components'

// Preserve the original QR-link behavior without a router.
// Only complete hexadecimal NFC identifiers become an external URL.
const redirect = amiiboDeepLink(window.location.pathname, { search: window.location.search, hash: window.location.hash })
if (redirect) {
  window.location.replace(redirect)
} else {
  let mounting=false,mounted=false
  async function mountApp() {
    if(mounting||mounted)return
    mounting=true
    const host=document.getElementById('app'),de=getLanguage().startsWith('de')
    const status=document.createElement('p');status.setAttribute('role','status')
    status.textContent=de?'Dateimanager wird geöffnet …':'Opening file manager …'
    host.replaceChildren(status)
    try {
      const locale=await prepareLanguage(getLanguage())
      i18n.global.locale.value=locale
      const app=createApp(App).use(i18n)
      app.directive('panel-height', panelHeight)
      installUiComponents(app)
      app.mount('#app');mounted=true
    } catch {
      status.textContent=de?'Der Dateimanager konnte nicht vollständig geladen werden. Erneut versuchen.':'The file manager could not be loaded completely. Try again.'
      const retry=document.createElement('button');retry.type='button';retry.textContent=de?'Erneut versuchen':'Try again'
      retry.addEventListener('click',()=>void mountApp());host.replaceChildren(status,retry)
    } finally { mounting=false }
  }
  void mountApp()
}

