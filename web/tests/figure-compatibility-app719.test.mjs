import test from 'node:test'
import assert from 'node:assert/strict'
import { figureCompatibility } from '../src/lib/figure-compatibility.js'
import { inspectTagStructure } from '../src/lib/figure-info.js'

const app719 = '2.22.0-DE4.6-t2'
const app722 = '2.22.0-DE4.6-t5'
const app721 = '2.22.0-DE4.6-t4'
const app720 = '2.22.0-DE4.6-t3'
const classic = '0000000000000002'
const rider = '1f00000004c41e03'

function slot(id, size) {
  const bytes = new Uint8Array(size)
  bytes.set([4, 1, 2, 0x8f, 3, 4, 5, 6, 4])
  bytes.set(Buffer.from(id, 'hex'), 84)
  return bytes
}

test('confirmed App722 and earlier reviewed LCD builds enable the classic path', () => {
  for (const firmwareVersion of [app722, app721, app720, app719, '2.22.0-DE4.6-t1', '2.22.0-DE4.5', '2.22.0-DE4.4-t14', '2.22.0-DE4.4-t11']) {
    const inspection = inspectTagStructure(slot(classic, 540))
    const result = figureCompatibility({ id: classic, inspection, firmwareVersion, identityConfirmed:true })
    assert.equal(result.firmwareBound, true, firmwareVersion)
    assert.equal(result.generation, 'classic-generator-available')
    assert.equal(result.file, 'format-path-available')
    assert.equal(result.practical, 'not-recorded')
    assert.equal(result.cryptography, 'not-verified')
  }
})

test('a plausible version cannot substitute for a confirmed identity in this connection', () => {
  const inspection = inspectTagStructure(slot(classic, 540))
  for (const firmwareVersion of [app722, app721, app720, app719]) {
    for (const identityConfirmed of [undefined, null, false, 1, 'true']) {
      const result = figureCompatibility({id:classic, inspection, firmwareVersion, identityConfirmed})
      assert.equal(result.firmwareBound, false)
      assert.equal(result.generation, 'target-unbound')
      assert.equal(result.file, 'target-unbound')
    }
  }
})

test('an absent target, OLED, a release label or an unknown version cannot qualify a file', () => {
  const inspection = inspectTagStructure(slot(classic, 540))
  for (const firmwareVersion of [undefined, '', '2.22.0-DE3.87-OLEDt6', '2.22.0-DE4.6', app719 + '0', app719 + '-OLED', '2.22.0-DE4.4-t10']) {
    const result = figureCompatibility({ id: classic, inspection, firmwareVersion, identityConfirmed:true })
    assert.equal(result.firmwareBound, false, firmwareVersion)
    assert.equal(result.generation, 'target-unbound')
    assert.equal(result.file, 'target-unbound')
  }
})

test('App719 distinguishes full V3 slots, short V3 data and padded classic slots', () => {
  for (const [id, size, generation, file] of [
    [rider, 2048, 'full-dump-required', 'format-path-available'],
    [rider, 540, 'full-dump-required', 'structure-attention'],
    [classic, 2048, 'classic-generator-available', 'format-path-available'],
    [classic, 539, 'classic-generator-available', 'structure-attention'],
  ]) {
    const result = figureCompatibility({ id, firmwareVersion: app719, identityConfirmed:true, inspection: inspectTagStructure(slot(id, size)) })
    assert.equal(result.generation, generation)
    assert.equal(result.file, file)
  }
  assert.equal(figureCompatibility({ id: classic, firmwareVersion: app719 }).file, 'not-read')
  assert.equal(figureCompatibility({ id: classic, firmwareVersion: app719, inspection: inspectTagStructure(slot(rider, 2048)) }).file, 'structure-attention')
})
