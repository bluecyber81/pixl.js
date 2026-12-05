import test from 'node:test'
import assert from 'node:assert/strict'
import { gameGuides } from '../src/data/game-guides.js'

test('Kirby links to tracker 0.2.0 separately from the Nintendo guide in both languages', () => {
  const kirby = gameGuides.find(game => game.id === 'kirby-air-riders')
  assert.equal(kirby.communityLink, 'https://github.com/Bing-Bong-Bang/air-riders-amiibo-tracker/releases/tag/v0.2.0')
  assert.equal(new URL(kirby.source).hostname, 'www.nintendo.com')
  assert.match(kirby.communityDe, /Fahrer und Maschinen nach Strecke/)
  assert.match(kirby.communityDe, /Dragoon und Hydra/)
  assert.match(kirby.communityEn, /riders and machines by course/)
  assert.match(kirby.communityEn, /Dragoon and Hydra/)
  assert.deepEqual(gameGuides.filter(game => game.communityLink === kirby.communityLink).map(game => game.id), [kirby.id])
})
