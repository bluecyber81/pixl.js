import { createI18n } from 'vue-i18n'
import { createLanguageLoader } from './language-loader.js'

const appLocales = {
  en: () => import('./en_US.js'), zh_CN: () => import('./zh_Hans.js'),
  zh_TW: () => import('./zh_TW.js'), es: () => import('./es_ES.js'),
  ru_RU: () => import('./ru_RU.js'), de_DE: () => import('./de_DE.js'),
  sv_SE: () => import('./sv_SE.js'), ja_JP: () => import('./ja_JP.js')
}
const elementLocaleLoaders = {
  en: () => import('element-plus/es/locale/lang/en.mjs'),
  zh_CN: () => import('element-plus/es/locale/lang/zh-cn.mjs'),
  zh_TW: () => import('element-plus/es/locale/lang/zh-tw.mjs'),
  es: () => import('element-plus/es/locale/lang/es.mjs'),
  ru_RU: () => import('element-plus/es/locale/lang/ru.mjs'),
  de_DE: () => import('element-plus/es/locale/lang/de.mjs'),
  sv_SE: () => import('element-plus/es/locale/lang/sv.mjs'),
  ja_JP: () => import('element-plus/es/locale/lang/ja.mjs')
}
const elementLocales = Object.create(null)
export function getElementLocale(language) { return elementLocales[language] || elementLocales.en }
export function getLanguage() {
  const preferred=globalThis.window?.AllmiiboLanguage?.getLocale() ?? 'en'
  return Object.hasOwn(appLocales,preferred)?preferred:'en'
}
const i18n=createI18n({legacy:false,globalInjection:true,locale:getLanguage(),fallbackLocale:'en',messages:{}})
let commonPromise
function commonMessages() {
  if(!commonPromise){
    const task=Promise.all([import('./tools.js'),import('./workflow.js'),import('./info.js')]);commonPromise=task
    task.catch(()=>{if(commonPromise===task)commonPromise=null})
  }
  return commonPromise
}
const loaders=Object.fromEntries(Object.keys(appLocales).map(locale=>[locale,async()=>{
  const [messages,element,common]=await Promise.all([appLocales[locale](),elementLocaleLoaders[locale](),
    ['en','de_DE'].includes(locale)?commonMessages():Promise.resolve(null)])
  let value=messages.default
  if(common){const suffix=locale==='de_DE'?'German':'English';value={...value,tools:common[0]['tools'+suffix],workflow:common[1]['workflow'+suffix],info:common[2]['info'+suffix]}}
  return {messages:value,element:element.default}
}]))
export const prepareLanguage=createLanguageLoader(loaders,(locale,bundle)=>{
  i18n.global.setLocaleMessage(locale,bundle.messages)
  elementLocales[locale]=bundle.element
})
export default i18n
