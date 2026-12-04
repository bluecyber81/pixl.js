import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import { readSavedImage } from './offline-figure-images.js'

const revision = ref(0)
export function refreshSavedImages() { revision.value++ }

// A null src during the local lookup prevents an external picture request when a saved copy exists.
export function useFigureImages(sources) {
  const displayed = shallowRef(new Map())
  const refresh = () => refreshSavedImages()
  globalThis.addEventListener?.('pageshow',refresh)
  onScopeDispose(()=>globalThis.removeEventListener?.('pageshow',refresh))
  watch([sources,revision],async ([urls],previous,onCleanup)=>{
    const blobs = []
    let active = true
    onCleanup(()=>{
      active=false
      for (const url of blobs) URL.revokeObjectURL(url)
    })
    displayed.value = new Map()
    const rows = await Promise.all([...new Set(urls.filter(Boolean))].map(async url=>{
      let blob
      try { blob=await readSavedImage(url) } catch { /* Online viewing still works when storage is unavailable. */ }
      if (blob && active) {
        const objectUrl=URL.createObjectURL(blob)
        blobs.push(objectUrl)
        return [url,objectUrl]
      }
      return [url,url]
    }))
    if(active)displayed.value=new Map(rows)
  },{immediate:true,flush:'sync'})
  return url=>displayed.value.get(url)||null
}
