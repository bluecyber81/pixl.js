import assert from 'node:assert/strict'
import vm from 'node:vm'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const builds = {'public-mobile': ['dist-public-mobile', '/pixl.js/downloads/web3.70.0-beta.8.6/mobile/app/'],  root: ['dist', '/'], main: ['dist-main', '/pixl.js/'], pages: ['dist-beta-pages', '/pixl.js/test/app716/'] }
const { nrfDfuLink } = await import('../public/dfu/nrf-dfu-link.mjs')
const { connectedLcd720, lcdApp720Package } = await import('../public/dfu/connected-lcd720.mjs')
const { connectedLcd721, lcdApp721Package } = await import('../public/dfu/connected-lcd721.mjs')
const { connectedLcd722, lcdApp722Package, lcdApp722Catalogue } = await import('../public/dfu/connected-lcd722.mjs')
const { connectedLcd719, lcdApp719Package } = await import('../public/dfu/connected-lcd719.mjs')
const { lcdApp717Package, lcdApp717 } = await import('../public/dfu/lcd-app717-reference.mjs')
const { lcdTest716Package } = await import('../public/dfu/lcd-app716-reference.mjs')
const { lcdPreviewPackage669, lcdPreviewPackage670 } = await import('../public/dfu/lcd-private-reference.mjs')
const mode = process.argv[2]
assert.ok(Object.hasOwn(builds, mode), 'Select root, main or pages')
const [folder, base] = builds[mode]
const output = fileURLToPath(new URL('../' + folder + '/', import.meta.url))
const read = file => readFileSync(path.join(output, file))
const digest = data => createHash('sha256').update(data).digest('hex')
const manifest = JSON.parse(read('release.json'))
const identity = JSON.parse(read('web-build-identity.json'))
assert.ok(identity.status === 'compiled' && identity.basePath === base && manifest.base === base)
assert.ok(manifest.sourceDistribution === 'public-beta' && manifest.channel === 'prerelease' && identity.buildLabel === 'Color Studio · Öffentliche Beta')
assert.deepEqual(manifest.webBuildIdentity, identity)
assert.ok(!Object.keys(manifest).some(key => key.startsWith('private')))
assert.equal(manifest.currentLcdRelease.counter,719)
assert.equal(manifest.currentLcdRelease.version,'2.22.0-DE4.6-t2')
assert.equal(manifest.currentLcdRelease.channel,'stable')
assert.equal(manifest.currentLcdRelease.downloadAvailable,true)
assert.equal(manifest.currentLcdRelease.signedOtaSha256,'12ff98b823ea536985a6aa91ebf2e80569e9ad4facdf040a827dc617187d76f6')
assert.equal(manifest.currentLcdRelease.applicationBinSha256,'d5fbe48fea6c624659f4153bc26fe7b4b1f37c567eacac37926d02653eb0a066')
assert.equal(manifest.firmware.downloadRole,'current-public-release')
assert.equal(manifest.firmware.sourceUrl,connectedLcd719.publicSourceUrl)
assert.equal(manifest.currentLcdRelease.path,manifest.firmware.path)
assert.equal(manifest.currentLcdRelease.bytes,manifest.firmware.bytes)
assert.equal(manifest.firmware.counter, 719)
assert.equal(manifest.firmware.version, '2.22.0-DE4.6-t2')
assert.equal(manifest.firmware.sha256, connectedLcd719.otaSha256)
assert.equal(manifest.firmware.sourceId, connectedLcd719.sourceId)
assert.equal(manifest.firmware.hardwareAcceptance, 'installed-settings-and-upload-readback-on-one-lcd')
for (const key of ['sourceRepository','sourceBaseCommit','sourceCommit','localSourceCommit']) assert.ok(!(key in lcdApp717))
const catalog = JSON.parse(read('firmware/releases.json'))
const context = vm.createContext({})
for (const name of ['validation-error.js','bundled-packages.js']) vm.runInContext(read('dfu/'+name).toString(), context)
const verifier = context.AllmiiboBundledPackages
assert.equal(verifier.validateCatalog(catalog).packages[0].id, lcdApp719Package.id)
// Match the normal DFU page: the displayed catalogue includes the eight archived LCD choices.
vm.runInContext(read('firmware/releases.js').toString(),context)
const {lcdPreviewPackages} = await import(new URL('../' + folder + '/dfu/lcd-private-reference.mjs',import.meta.url))
const shippedCatalog = context.AllmiiboFirmwareReleases
assert.equal(JSON.stringify(shippedCatalog), JSON.stringify(catalog))
const combined = {...shippedCatalog,packages:[...shippedCatalog.packages,...lcdPreviewPackages]}
assert.equal(combined.packages.length,47)
assert.equal(new Set(combined.packages.map(row=>row.id)).size,47)
const runtimeCatalog=verifier.validateCatalog(combined)
assert.equal(runtimeCatalog.packages[0].id,'de4.6-lcd-app')
const oled = runtimeCatalog.packages.find(entry => entry.id === 'de4.6-oled-t8-app')
assert.equal(runtimeCatalog.packages.find(entry => entry.board === 'OLED').id, oled.id)
const archivedOled = runtimeCatalog.packages.find(entry => entry.id === 'de4.6-oled-t7-app')
assert.equal(new URL(nrfDfuLink(archivedOled)).searchParams.get('file'), 'https://bluecyber81.github.io/pixl.js/firmware/' + archivedOled.file)
assert.equal(verifier.validatePackage({archiveBytes:read('firmware/' + archivedOled.file).length,
  archiveSha256:digest(read('firmware/' + archivedOled.file)), image:{target:{counter:87,hardware:52,softDevices:[0x0103]}}}, 'OLED', runtimeCatalog).id, archivedOled.id)
assert.ok(runtimeCatalog.packages.some(entry => entry.id === 'de3.87-oled-t6-app'))
const oledTarget = {counter:88,hardware:52,softDevices:[0x0103]}
const candidate = {archiveBytes:read(manifest.testOledFirmware.path).length,
  archiveSha256:digest(read(manifest.testOledFirmware.path)),image:{target:oledTarget}}
assert.equal(candidate.archiveSha256, manifest.testOledFirmware.otaSha256)
assert.equal(new URL(nrfDfuLink(oled)).searchParams.get('file'), 'https://bluecyber81.github.io/pixl.js/firmware/' + oled.file)
for (const mutation of [{sha256:'1'.repeat(64)}, {file:'alternate.zip'}, {board:'LCD'}, {softDevice:'S112 7.3.0'}, {counter:87}])
  assert.equal(nrfDfuLink({...oled,...mutation}), null)
assert.equal(verifier.validatePackage(candidate,'OLED',runtimeCatalog).id,oled.id)
assert.throws(() => verifier.validatePackage(candidate,'LCD',runtimeCatalog))
assert.throws(() => verifier.validatePackage({...candidate,archiveSha256:'0'.repeat(64)},'OLED',runtimeCatalog))
for (const target of [{counter:86},{hardware:51},{softDevices:[0x0126]},{softDevices:[0x0103,0x0126]}])
  assert.throws(() => verifier.validatePackage({...candidate,image:{target:{...oledTarget,...target}}},'OLED',runtimeCatalog))
for (const mutation of [{sha256:'1'.repeat(64)},{version:'2.22.0-DE4.6-OLEDt9'},{board:'LCD'},{channel:undefined}])
  assert.throws(() => verifier.validateCatalog({schema:1,packages:[{...oled,...mutation}]}))
for (const path of ['guide/ANLEITUNG_Allmiibo_OLED_App88_Test8_DE.txt','guide/GUIDE_Allmiibo_OLED_App88_Test8_EN.txt'])
  assert.ok(read(path).toString().includes(oled.sha256))
assert.throws(()=>verifier.validateCatalog({...combined,packages:[...combined.packages,combined.packages[0]]}))
const changed = structuredClone(catalog)
changed.packages[0].sha256 = '0'.repeat(64)
assert.throws(() => verifier.validateCatalog(changed))
const sample = {archiveSha256:connectedLcd719.otaSha256,archiveBytes:connectedLcd719.otaBytes,image:{target:{counter:719,hardware:52,softDevices:[0x0126]}}}
assert.equal(verifier.validatePackage(sample,'LCD',catalog,[connectedLcd719]).privatePreview,false)
assert.throws(() => verifier.validatePackage(sample,'OLED',catalog,[connectedLcd719]))
assert.deepEqual(catalog.packages[0], lcdApp719Package)
assert.ok(catalog.packages.some(item => item.board === 'OLED'))
assert.ok(manifest.optionalLcdFirmware.some(item=>item.counter===707))
for (const language of ['index','en']) {
  const guide = read('guide/' + language + '.html').toString()
  assert.ok(guide.includes('DE4.6 Final / App719') && guide.includes('id="app719"') && guide.includes('?package=de4.6-lcd-app') && guide.includes('Allmiibo_LCD_App719_Quellcode.zip'))
  assert.ok(guide.includes('id="app717"') && guide.includes('?package=de4.5-lcd-app') && guide.includes('Allmiibo_LCD_App717_Quellcode.zip'))
}
for (const item of catalog.packages) {
  const bytes = read('firmware/' + item.file)
  assert.equal(bytes.length,item.bytes)
  assert.equal(digest(bytes),item.sha256)
}
assert.equal(manifest.testLcdFirmware.counter, 722)
assert.equal(manifest.testLcdFirmware.sha256, connectedLcd722.otaSha256)
assert.equal(manifest.testLcdFirmware.sourceUrl, 'https://bluecyber81.github.io/pixl.js/downloads/web3.70.0-beta.8.6/Allmiibo_LCD_App722_Quellcode.zip')
assert.equal(manifest.testLcdFirmware.sourceSha256, '8e83adab747a14db4c01abb7dce3ef4d7ae80013e31776a74931d1e9a55ef4ef')
assert.deepEqual(manifest.testLcdFirmware.figureCatalogue, lcdApp722Catalogue)
const catalogueBytes = read(lcdApp722Catalogue.path)
assert.equal(catalogueBytes.length, lcdApp722Catalogue.bytes)
assert.equal(digest(catalogueBytes), lcdApp722Catalogue.sha256)
assert.equal(lcdApp722Catalogue.devicePath, 'E:/amiidb.pxc')
assert.deepEqual(catalog.packages.find(pkg => pkg.counter === 722), lcdApp722Package)
assert.deepEqual(catalog.packages.find(pkg => pkg.counter === 721), lcdApp721Package)
assert.equal(manifest.testLcdFirmware.hardwareAcceptance, 'installed-settings-and-upload-readback-on-one-lcd')
assert.equal(manifest.testLcdFirmware.channel, 'prerelease')
assert.equal(manifest.testLcdFirmware.applicationOnly, true)
assert.deepEqual(readdirSync(path.join(output, 'firmware')).filter(file => /app721/i.test(file)), [lcdApp721Package.file])
assert.ok(manifest.optionalLcdFirmware.some(item=>item.counter===708))
for (const name of ['firmware/Allmiibo_LCD_DE4_6_t1_App718_NUR_APP_TEST.zip', 'dfu/lcd-app718-reference.mjs', 'sources/LCD_DE4_6_t1_App718_Simulatorquellen.zip', 'lfs-capacity-app718.wasm']) assert.equal(existsSync(path.join(output,name)), false)
assert.ok(!catalog.packages.some(item => item.counter === 718))
assert.ok(!readdirSync(path.join(output,'firmware')).some(name=>/App718[^/]*\.zip/i.test(name)))
const firmware = [manifest.firmware, ...manifest.optionalLcdFirmware]
for (const item of firmware) {
  assert.ok((item.counter <= 708 || [716,717,719,720,721,722].includes(item.counter)) && item.path.startsWith('firmware/'))
  const image = read(item.path)
  assert.equal(image.length, item.bytes)
  assert.equal(digest(image), item.sha256)
}
assert.ok(!readdirSync(path.join(output,'firmware')).some(name => /App(?:709|71[0-5])_/i.test(name)))
for (const item of [lcdApp722Package, lcdApp721Package, lcdApp720Package, lcdApp719Package, lcdApp717Package, lcdTest716Package, lcdPreviewPackage669, lcdPreviewPackage670]) {
  const local = read('firmware/' + item.file)
  assert.equal(local.length, item.bytes)
  assert.equal(digest(local), item.sha256)
  assert.equal(new URL(nrfDfuLink(item)).searchParams.get('file'), 'https://bluecyber81.github.io/pixl.js/firmware/' + item.file)
}
const page = read('index.html').toString()
const assets = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(item=>item.startsWith(base))
assert.ok(assets.some(item=>item.startsWith(base+'assets/')))
for (const item of assets) assert.ok(read(item.slice(base.length)).length > 0)
const notices = read('licenses/index.html').toString()
for (const match of notices.matchAll(/href="\.\.\/(sources\/[^"]+)"/g)) assert.ok(read(match[1]).length > 0)
assert.ok(notices.includes(`Allmiibo_Dateimanager_${manifest.version.replaceAll('.', '_')}_Quellcode.zip`))
assert.ok(notices.includes('Color Studio · ' + manifest.version + ' ·'))
assert.ok(!notices.includes(manifest.version + '-dev'))
const migration = manifest.lcdMigration
const profile = (await import('../src/lib/migration-capacity.js')).getMigrationCapacityTarget('app719')
const {simulateCapacity} = await import('../src/lib/migration-capacity-engine.js')
assert.equal(migration.profile, 'app719')
assert.equal(migration.targetCounter, 719)
assert.equal(profile.applicationCounter, 719)
assert.equal(profile.minimumReservePercent,20)
assert.equal(digest(read(migration.simulatorSources)),'2ee0bc330e9b34381fdc963fd6f6ef819927dd7b81b30050c07cde9fd735f549')
assert.equal(digest(read(migration.simulatorPath)),profile.wasmSha256)
for (const item of migration.packages) {
  assert.equal(digest(read(item.path)), item.sha256)
  assert.ok(!catalog.packages.some(entry => 'firmware/' + entry.file === item.path))
}
for (const lang of ['index','en']) {
  const guide=read('guide/' + lang + '.html').toString()
  for (const item of migration.packages) assert.ok(guide.includes('../' + item.path))
  for (const anchor of ['android-app719','android-de389','littlefs']) assert.ok(guide.includes('id="' + anchor + '"'))
}
const result = await simulateCapacity([
  {path:'/Test',kind:1,size:0,rawMeta128Hex:'00'.repeat(128)},
  {path:'/Test/Figure.bin',kind:0,size:540,rawMeta128Hex:'ab'.repeat(128)},
],profile,{archiveSha256:'12'.repeat(32),fetchImpl:async url=>{
  assert.equal(url,profile.url)
  return new Response(read(migration.simulatorPath))
}})
assert.equal(result.passed,true)
assert.equal(result.verifiedEntries,2)
assert.equal(result.engineSha256,migration.engineSha256)
const testWasm = read('lfs-capacity-app721.wasm')
assert.equal(digest(testWasm), connectedLcd721.wasmSha256)
const {instance: testSimulator} = await WebAssembly.instantiate(testWasm, {})
const engineAddress = testSimulator.exports.engine_identity_buffer()
assert.equal(Buffer.from(testSimulator.exports.memory.buffer, engineAddress, 32).toString('hex'), connectedLcd721.engineSha256)
const lcd721 = catalog.packages.find(pkg => pkg.counter === 721)
const lcd721Candidate = {archiveSha256:digest(read('firmware/' + lcd721.file)),
  archiveBytes:read('firmware/' + lcd721.file).length, image:{target:{counter:721,hardware:52,softDevices:[0x0126]}}}
assert.equal(verifier.validatePackage(lcd721Candidate, 'LCD', runtimeCatalog).id, lcd721.id)
assert.throws(() => verifier.validatePackage(lcd721Candidate, 'OLED', runtimeCatalog))
for (const target of [{counter:720},{hardware:51},{softDevices:[0x0103]},{softDevices:[0x0126,0x0103]}])
  assert.throws(() => verifier.validatePackage({...lcd721Candidate,image:{target:{...lcd721Candidate.image.target,...target}}}, 'LCD', runtimeCatalog))
assert.equal(nrfDfuLink({...lcd721,counter:720}), null)
const lcd722 = catalog.packages.find(pkg => pkg.counter === 722)
const lcd722Candidate = {archiveSha256:digest(read('firmware/' + lcd722.file)),
  archiveBytes:read('firmware/' + lcd722.file).length, image:{target:{counter:722,hardware:52,softDevices:[0x0126]}}}
assert.equal(verifier.validatePackage(lcd722Candidate, 'LCD', runtimeCatalog).id, lcd722.id)
assert.throws(() => verifier.validatePackage(lcd722Candidate, 'OLED', runtimeCatalog))
for (const target of [{counter:721},{hardware:51},{softDevices:[0x0103]},{softDevices:[0x0126,0x0103]}])
  assert.throws(() => verifier.validatePackage({...lcd722Candidate,image:{target:{...lcd722Candidate.image.target,...target}}}, 'LCD', runtimeCatalog))
assert.equal(nrfDfuLink({...lcd722,counter:721}), null)
const wasm = read('lfs-capacity-app716.wasm')
assert.equal(digest(wasm),'9ec29e8c5418ce2593525d5b19f10e1b548c03e7cb88c8fe00ae0f62ee7a9f66')
assert.ok(WebAssembly.validate(wasm))
console.log(JSON.stringify({version:manifest.version,mode,base,sourceId:identity.sourceId,internationalWeb:true,checkedFirmware:firmware.length,app716Wasm:digest(wasm)}))
