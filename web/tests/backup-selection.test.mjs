import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createBackup } from '../src/lib/backup.js'
import { loadBackupZip, previewZipImport, executeZipImport } from '../src/lib/zip-import.js'
import { preflightMigrationArchive } from '../src/lib/migration.js'
import { memoryVfs, metadata } from './helpers/memory-vfs.mjs'

const JSZip = createRequire(import.meta.url)('../public/dfu/vendor/jszip-3.10.2.min.js')
const selectedEntries = ['Dragoon.bin', 'Hydra.bin'].map(name => ({name, type:0}))
const rootPath = 'E:/tags'
function device() {
  const vfs = memoryVfs()
  vfs.put(rootPath + '/Dragoon.bin', [12, 14], metadata(1, 'Dragoon'))
  vfs.put(rootPath + '/Hydra.bin', [23, 24, 25], metadata(4, 'Hydra'))
  vfs.put(rootPath + '/Other.bin', [31], metadata(0, 'unselected'))
  return vfs
}
const make = (source, extra) => createBackup({rootPath, ...source.api, preserveLegacyNames:true, ...extra})

test('a selection exports and restores both chosen files, their notes and flags, without reading any other file', async () => {
  const src = device()
  const result = await make(src, {selectedEntries})
  const paths = selectedEntries.map(({name}) => rootPath + '/' + name)
  assert.equal(result.manifest.scope, 'selection')
  assert.deepEqual(result.manifest.entries.map(row => row.sourcePath), paths)
  assert.equal(result.manifest.bytes, 5)
  assert.ok(!src.log.some(row => row.args?.includes(rootPath + '/Other.bin')))
  const archive = await loadBackupZip(result.blob, {JSZip})
  assert.equal(archive.scope, 'selection')
  assert.throws(() => preflightMigrationArchive(archive), {code:'MIGRATION_ARCHIVE'})
  const dst = memoryVfs()
  dst.put(rootPath + '/Other.bin', [99])
  const context = {...dst.api, deviceKey:'test-lcd', rootPath}
  const plan = await previewZipImport({...context, archive})
  assert.deepEqual(plan.entries.map(row => row.targetPath), paths)
  const done = await executeZipImport({...context, plan, selectedPaths:paths})
  assert.equal(done.filesCompleted, 2)
  assert.deepEqual(dst.bytes(paths[0]), [12, 14])
  assert.deepEqual(dst.bytes(paths[1]), [23, 24, 25])
  assert.deepEqual(dst.bytes(rootPath + '/Other.bin'), [99])
  const listing = await dst.api.readDirectory(rootPath)
  for (const [name, raw] of [['Dragoon',1],['Hydra',4]]) {
    assert.deepEqual(listing.find(row => row.name === name + '.bin').meta, metadata(raw,name))
  }
  const whole = await make(src)
  assert.equal(whole.manifest.files, 3)
  assert.equal(whole.manifest.scope, undefined)
})

test('a selected folder includes its children and omits unselected siblings', async () => {
  const src = device()
  src.put('E:/Outside.bin', [91])
  const backup = await createBackup({...src.api, rootPath:'E:/', selectedEntries:[{name:'tags',type:1}]})
  assert.equal(backup.manifest.files, 3)
  assert.equal(backup.manifest.directories, 1)
  assert.ok(backup.manifest.entries.every(row => row.sourcePath === rootPath || row.sourcePath.startsWith(rootPath + '/')))
})

test('invalid, missing or changed selections fail rather than producing a misleading archive', async () => {
  for (const [entries, code] of [[[],'BACKUP_API'],[[selectedEntries[0], selectedEntries[0]],'BACKUP_API'],
    [[{name:'Gone.bin',type:0}],'BACKUP_CHANGED'],[[{name:'Hydra.bin',type:1}],'BACKUP_CHANGED']]) {
    await assert.rejects(make(device(), {selectedEntries:entries}), {code})
  }
  const src = device()
  let calls = 0
  await assert.rejects(make(src, {selectedEntries, readDirectory:async path => {
    const listing = await src.api.readDirectory(path)
    return ++calls === 1 ? listing : listing.filter(row => row.name !== 'Hydra.bin')
  }}), {code:'BACKUP_CHANGED'})
  await assert.rejects(make(src, {selectedEntries, readRawMetadata:()=>new Uint8Array(128)}), {code:'BACKUP_API'})
})
