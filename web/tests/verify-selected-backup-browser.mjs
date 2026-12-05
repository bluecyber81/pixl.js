// Usage: node tests/verify-selected-backup-browser.mjs <URL> <BLE fixture module> <baseline|candidate|short-read> <de|en>
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {loadBackupZip, previewZipImport, executeZipImport} from '../src/lib/zip-import.js'
import {memoryVfs} from './helpers/memory-vfs.mjs'

const [url, fixture, mode, language] = process.argv.slice(2)
const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE))
const {installReadOnlyPeripheral} = await import(pathToFileURL(fixture))
const JSZip = createRequire(import.meta.url)('../public/dfu/vendor/jszip-3.10.2.min.js')
const de = language === 'de'
const names = ['Dragoon.bin','Hydra.bin','Other.bin']
const files = Object.fromEntries(names.map((name,i)=>['E:/'+name,[14+i,22+i,39+i]]))
if (mode === 'short-read') files['E:/Hydra.bin'].pop()
const browser = await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true})
try {
  const context = await browser.newContext({locale:de?'de-DE':'en-US',acceptDownloads:true})
  const page = await context.newPage()
  await page.addInitScript(installReadOnlyPeripheral, {files,directories:{'E:/':names.map(name=>[name,3,0])},
    capacity:{total:2097152,free:1048576}})
  await page.goto(url)
  await page.locator('.header-tools').getByRole('button',{name:de?'Verbinden':'Connect',exact:true}).click()
  await page.locator('.workspace-nav [aria-controls="file-workspace"]').click()
  await page.locator('[data-file-name^="E:/"]').click()
  for (const name of names.slice(0,2)) await page.locator('.directory-list tr').filter({has:page.locator(`[data-file-name="${name}"]`)}).getByRole('checkbox').check()
  const action = page.getByRole('button',{name:de?'Auswahl sichern (ZIP)':'Back up selection (ZIP)',exact:true})
  if (mode === 'baseline') {
    assert.equal(await action.count(),0)
    console.log(JSON.stringify({version:'beta.7',selectionCount:2,selectionZipAction:'absent'}))
  } else if (mode === 'short-read') {
    await action.click()
    await page.locator('.el-message--error').waitFor({timeout:20000})
    assert.equal(await page.locator('.backup-ready').count(),0)
    console.log(JSON.stringify({language,shortRead:'rejected',zipOffered:false}))
  } else {
    await action.click()
    const save = page.getByRole('button',{name:de?'Sicherungs-ZIP speichern':'Save backup ZIP',exact:true})
    await save.waitFor({timeout:20000})
    const [download] = await Promise.all([page.waitForEvent('download'),save.click()])
    const blob = new Blob([await readFile(await download.path())])
    assert.match(download.suggestedFilename(),/backup-selection-/)
    const archive = await loadBackupZip(blob,{JSZip})
    const paths = Object.keys(files).slice(0,2)
    assert.equal(archive.scope,'selection')
    assert.deepEqual(archive.entries.map(x=>x.sourcePath),paths)
    const peripheral = await page.evaluate(()=>window.testPeripheral)
    assert.deepEqual(peripheral.commands.filter(cmd=>cmd.cmd===0x12).map(cmd=>cmd.path), paths)
    const destination = memoryVfs()
    destination.put('E:/Other.bin',[87])
    const adapters = {...destination.api,rootPath:'E:/',deviceKey:'restore-fixture'}
    const plan = await previewZipImport({...adapters,archive})
    const result = await executeZipImport({...adapters,plan,selectedPaths:paths})
    assert.equal(result.filesCompleted,2)
    for (const p of paths) assert.deepEqual(destination.bytes(p),files[p])
    assert.deepEqual(destination.bytes('E:/Other.bin'),[87])
    await page.locator('.workspace-nav [aria-controls="backup-workspace"]').click()
    await page.getByRole('button',{name:de?'Ordner sichern (ZIP)':'Back up folder (ZIP)',exact:true}).click()
    await page.waitForFunction(()=>!document.querySelector('.backup-ready')?.textContent.includes('backup-selection-'))
    const [wholeDownload] = await Promise.all([page.waitForEvent('download'),save.click()])
    const whole = await loadBackupZip(new Blob([await readFile(await wholeDownload.path())]),{JSZip})
    assert.equal(whole.scope,undefined)
    assert.deepEqual(whole.entries.map(x=>x.sourcePath),Object.keys(files))
    console.log(JSON.stringify({language,selection:paths,download:download.suggestedFilename(),scope:archive.scope,restoredFiles:2,untouched:'E:/Other.bin',wholeFolderFiles:whole.fileCount}))
  }
} finally { await browser.close() }
