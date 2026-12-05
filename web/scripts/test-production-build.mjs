import assert from 'node:assert/strict'
import vm from 'node:vm'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const builds = {'public-mobile': ['dist-public-mobile', '/pixl.js/downloads/web3.70.0-beta.1/mobile/app/'],  root: ['dist', '/'], main: ['dist-main', '/pixl.js/'], pages: ['dist-beta-pages', '/pixl.js/test/app716/'] }
const { nrfDfuLink } = await import('../public/dfu/nrf-dfu-link.mjs')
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
assert.equal(manifest.firmware.counter, 717)
assert.equal(manifest.firmware.version, '2.22.0-DE4.5')
assert.equal(manifest.firmware.sha256, '80cfc7b9e2f2b8ae3980bba8cf184af8e5040ebfd87e742fc9ef28f48407ab53')
assert.equal(manifest.firmware.sourceId, lcdApp717.sourceId)
assert.equal(manifest.firmware.hardwareAcceptance, 'pending')
for (const key of ['sourceRepository','sourceBaseCommit','sourceCommit','localSourceCommit']) assert.ok(!(key in lcdApp717))
const catalog = JSON.parse(read('firmware/releases.json'))
const context = vm.createContext({})
for (const name of ['validation-error.js','bundled-packages.js']) vm.runInContext(read('dfu/'+name).toString(), context)
const verifier = context.AllmiiboBundledPackages
assert.equal(verifier.validateCatalog(catalog).packages[0].id, lcdApp717Package.id)
const changed = structuredClone(catalog)
changed.packages[0].sha256 = '0'.repeat(64)
assert.throws(() => verifier.validateCatalog(changed))
const sample = {archiveSha256:lcdApp717.otaSha256,archiveBytes:lcdApp717.otaBytes,image:{target:{counter:717,hardware:52,softDevices:[0x0126]}}}
assert.equal(verifier.validatePackage(sample,'LCD',catalog,[lcdApp717]).privatePreview,false)
assert.throws(() => verifier.validatePackage(sample,'OLED',catalog,[lcdApp717]))
assert.deepEqual(catalog.packages[0], lcdApp717Package)
assert.ok(catalog.packages.some(item => item.board === 'OLED'))
assert.ok(manifest.optionalLcdFirmware.some(item=>item.counter===707))
for (const language of ['index','en']) {
  const guide = read('guide/' + language + '.html').toString()
  assert.ok(guide.includes('id="app717"') && guide.includes('?package=de4.5-lcd-app') && guide.includes('Allmiibo_LCD_App717_Quellcode.zip'))
}
for (const item of catalog.packages) {
  const bytes = read('firmware/' + item.file)
  assert.equal(bytes.length,item.bytes)
  assert.equal(digest(bytes),item.sha256)
}
assert.equal(manifest.testLcdFirmware.counter, 716)
assert.equal(manifest.testLcdFirmware.sha256, 'a63c3290a60c49fc1be798316e691070043b89fca8310fa2788dbf028f4f6f22')
assert.ok(manifest.testLcdFirmware.sourceUrl.endsWith('/Allmiibo_LCD_App716_Quellcode.zip'))
assert.ok(manifest.optionalLcdFirmware.some(item=>item.counter===708))
for (const name of ['firmware/Allmiibo_LCD_DE4_6_t1_App718_NUR_APP_TEST.zip', 'dfu/lcd-app718-reference.mjs', 'sources/LCD_DE4_6_t1_App718_Simulatorquellen.zip', 'lfs-capacity-app718.wasm']) assert.equal(existsSync(path.join(output,name)), false)
assert.ok(!catalog.packages.some(item => item.counter === 718))
const firmware = [manifest.firmware, ...manifest.optionalLcdFirmware]
for (const item of firmware) {
  assert.ok((item.counter <= 708 || [716,717].includes(item.counter)) && item.path.startsWith('firmware/'))
  const image = read(item.path)
  assert.equal(image.length, item.bytes)
  assert.equal(digest(image), item.sha256)
}
assert.ok(!readdirSync(path.join(output,'firmware')).some(name => /App(?:709|71[0-5])_/i.test(name)))
for (const item of [lcdApp717Package, lcdTest716Package, lcdPreviewPackage669, lcdPreviewPackage670]) {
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
const wasm = read('lfs-capacity-app716.wasm')
assert.equal(digest(wasm),'9ec29e8c5418ce2593525d5b19f10e1b548c03e7cb88c8fe00ae0f62ee7a9f66')
assert.ok(WebAssembly.validate(wasm))
console.log(JSON.stringify({version:manifest.version,mode,base,sourceId:identity.sourceId,internationalWeb:true,checkedFirmware:firmware.length,app716Wasm:digest(wasm)}))
