import test from 'node:test'
import assert from 'node:assert/strict'
import {clearSavedImages,readSavedImage,saveFigureImage,savedImageCount,supportedImageUrl} from '../src/lib/offline-figure-images.js'
const picture='https://raw.githubusercontent.com/8bitDream/AmiiboAPI/'+'1'.repeat(40)+'/images/icon_00000000-00000002.png'
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0])
function setup(t,makeResponse){
  const buckets=new Map([['unrelated.browser.cache',new Map()]])
  let requests=0
  for(const name of ['caches','fetch','createImageBitmap']){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name)
    t.after(()=>previous ? Object.defineProperty(globalThis,name,previous) : Reflect.deleteProperty(globalThis,name))
  }
  globalThis.caches={
    has:async name=>buckets.has(name),delete:async name=>buckets.delete(name),open:async name=>{
      if(!buckets.has(name))buckets.set(name,new Map())
      const entries=buckets.get(name)
      return {keys:async()=>[...entries.keys()],match:async url=>entries.get(url)?.clone(),put:async(url,response)=>entries.set(url,response)}
    }}
  globalThis.fetch=async (url,options)=>{
    assert.equal(url,picture);assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer')
    assert.equal(options.redirect,'error');requests++
    return makeResponse()
  }
  globalThis.createImageBitmap=async()=>({close(){}})
  return {buckets,requests:()=>requests}
}
test('only specific pinned public image routes and the curated Nintendo entries are eligible',async t=>{
  const env=setup(t,()=>assert.fail('unexpected fetch'))
  for(const bad of ['file:///private','https://example.com/image.png',picture+'?x=1',picture.replace('/images/','/database/'),picture.replace('8bitDream/','x/')]){
    assert.equal(supportedImageUrl(bad),false)
    await assert.rejects(saveFigureImage(bad))
    assert.equal(await readSavedImage(bad),null)
  }
  assert.equal(await readSavedImage(picture),null)
  assert.equal(await savedImageCount(),0)
  assert.equal(env.requests(),0);assert.equal(env.buckets.size,1)
})
test('validated saved bytes are reused, reported once and cleared without touching unrelated data',async t=>{
  const {buckets,requests}=setup(t,()=>new Response(png,{headers:{'Content-Type':'image/png'}}))
  assert.equal(await saveFigureImage(picture),'saved')
  assert.equal(await saveFigureImage(picture),'existing')
  assert.equal(requests(),1);assert.equal(await savedImageCount(),1)
  assert.deepEqual(new Uint8Array(await (await readSavedImage(picture)).arrayBuffer()),png)
  await clearSavedImages();assert.equal(await savedImageCount(),0);assert.ok(buckets.has('unrelated.browser.cache'))
})
test('HTTP, MIME, actual/declared byte limit, image signature, decoder and cancellation failures never commit',async t=>{
  const bad=[
    ()=>new Response('missing',{status:404}),
    ()=>new Response('html',{headers:{'Content-Type':'text/html'}}),
    ()=>new Response('bad signature',{headers:{'Content-Type':'image/png'}}),
    ()=>new Response(png,{headers:{'Content-Type':'image/png','Content-Length':5*1024*1024}}),
    ()=>new Response(new Uint8Array(4*1024*1024+1),{headers:{'Content-Type':'image/png'}})
  ]
  let next
  setup(t,()=>next())
  for(next of bad){await assert.rejects(saveFigureImage(picture));assert.equal(await savedImageCount(),0)}
  next=()=>new Response(png,{headers:{'Content-Type':'image/png'}})
  globalThis.createImageBitmap=async()=>{throw Error('image cannot be decoded')}
  await assert.rejects(saveFigureImage(picture));assert.equal(await savedImageCount(),0)
  await assert.rejects(saveFigureImage(picture,AbortSignal.abort()));assert.equal(await savedImageCount(),0)
})
