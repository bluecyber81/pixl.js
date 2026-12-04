import { ocarinaFigures } from '../data/announced-figures.js'

const cacheName = 'allmiibo.explicit-figure-images.v1'
const byteLimit = 4 * 1024 * 1024
const nintendoUrls = new Set(ocarinaFigures.map(entry => entry.image))
const githubPicture = /^https:\/\/raw\.githubusercontent\.com\/8bitDream\/AmiiboAPI\/[a-f0-9]{40}\/images\/icon_[a-f0-9]{8}-[a-f0-9]{8}\.png$/

export function supportedImageUrl(url) { return nintendoUrls.has(url) || githubPicture.test(url) }

async function existingCache() {
  const api = globalThis.caches
  if (!api) throw Error('Image storage unavailable')
  return await api.has(cacheName) ? api.open(cacheName) : null
}

export async function savedImageCount() {
  const cache = await existingCache()
  return cache ? (await cache.keys()).length : 0
}

export async function readSavedImage(url) {
  if (!supportedImageUrl(url)) return null
  const response = await (await existingCache())?.match(url)
  return response ? response.blob() : null
}

// Only an explicit user command calls this function. Bound actual received bytes even without Content-Length.
export async function saveFigureImage(url, signal) {
  if (!supportedImageUrl(url)) throw Error('Unsupported picture URL')
  if (!globalThis.caches) throw Error('Image storage unavailable')
  const cache = await globalThis.caches.open(cacheName)
  if (await cache.match(url)) return 'existing'
  signal?.throwIfAborted()
  const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal})
  const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  if (!response.ok || !response.body || !['image/png','image/webp'].includes(mime) ||
      Number(response.headers.get('content-length')) > byteLimit) throw Error('Invalid image response')
  const reader = response.body.getReader()
  const chunks = []
  let bytes = 0
  try {
    while (true) {
      const {done,value} = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > byteLimit) {
        await reader.cancel()
        throw Error('Picture exceeds the size limit')
      }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  const blob = new Blob(chunks,{type:mime})
  const head = new Uint8Array(await blob.slice(0,12).arrayBuffer())
  const png = [137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v)
  const webp = String.fromCharCode(...head.slice(0,4))==='RIFF' && String.fromCharCode(...head.slice(8,12))==='WEBP'
  if (!(mime==='image/png' ? png : webp)) throw Error('Invalid picture signature')
  // Decode before committing, so a failed/truncated download cannot replace an available web image.
  const decoded = await createImageBitmap(blob)
  decoded.close()
  signal?.throwIfAborted()
  await cache.put(url,new Response(blob,{headers:{'Content-Type':mime,'Content-Length':String(bytes)}}))
  return 'saved'
}

export async function clearSavedImages() {
  if (!globalThis.caches) throw Error('Image storage unavailable')
  return globalThis.caches.delete(cacheName)
}
