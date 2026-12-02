import type { SettingField } from '../src/types.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { ACHIEVEMENTS } from '../src/achievements.ts'
import { fitShape, generateBoard } from '../src/board.ts'
import { buildFields, readConfig } from '../src/config.ts'
import { describe as describeTile, shownType, tileName } from '../src/tiles.ts'

/**
 * Edges: the user may not want them at all. Edge tiles exist only when
 * playhound says edges are on (API 10) and the user switched them on here;
 * otherwise nothing mentions them.
 */

const fieldText = (fields: SettingField[]) => JSON.stringify(fields.map(f => [f.key, f.label, 'hint' in f ? f.hint : '', 'options' in f && Array.isArray(f.options) ? f.options : []]))

describe('edge tiles', () => {
  it('are not in the settings while edges are off', () => {
    const fields = buildFields({ edges: false, clips: true })
    assert.ok(!fields.some(f => f.key?.includes('edge')))
    assert.doesNotMatch(fieldText(fields), /edge/i)
  })

  it('are in the settings while edges are on, and off until switched on', () => {
    const fields = buildFields({ edges: true, clips: false })
    const on = fields.find(f => f.key === 't_edge')
    assert.ok(on && on.type === 'switch' && on.default === false)
  })

  it('never get a weight with edges off, or with the field absent (an older playhound), even if switched on', () => {
    const v = { t_edge: true, w_edge: 10 }
    assert.equal(readConfig(v, { edges: false, clips: false }).weights.edge, 0)
    assert.equal(readConfig({}, { edges: true, clips: false }).weights.edge, 0, 'off by default')
    assert.equal(readConfig(v, { edges: true, clips: false }).weights.edge, 10)
  })

  it('never appear on a board made with edges off', () => {
    const cfg = readConfig({ t_edge: true, w_edge: 10 }, { edges: false, clips: false })
    for (let seed = 0; seed < 100; seed++) {
      const b = generateBoard(seed, fitShape({ length: 80 }), cfg.weights)
      assert.ok(!b.tiles.some(t => t.type === 'edge'))
    }
  })

  it('read as Rest, with nothing about edges, once edges go off', () => {
    const cfg = readConfig({ t_edge: true }, { edges: true, clips: false })
    const board = { seed: 1, shape: fitShape({ length: 15 }), tiles: [{ type: 'start' as const }, { type: 'edge' as const }, ...Array.from({ length: 12 }, () => ({ type: 'video' as const })), { type: 'finish' as const }] }
    assert.equal(shownType(board.tiles[1], 1, false), 'rest')
    assert.equal(shownType(board.tiles[1], 1, true), 'edge')
    const text = describeTile(board, 1, cfg, { edgesOn: false, mode: 'classic' }) + tileName(shownType(board.tiles[1], 1, false), cfg)
    assert.doesNotMatch(text, /edge/i)
    assert.match(describeTile(board, 1, cfg, { edgesOn: true, mode: 'classic' }), /edge/i)
  })

  it('aren\'t in the store listing or the achievements', () => {
    const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'))
    assert.doesNotMatch(`${manifest.description} ${manifest.longDescription} ${manifest.keywords.join(' ')}`, /edge/i)
    assert.doesNotMatch(JSON.stringify(ACHIEVEMENTS), /edge/i)
  })
})

describe('clip tiles', () => {
  it('are offered only with clips, and get no weight without them', () => {
    assert.ok(!buildFields({ edges: false, clips: false }).some(f => f.key === 't_clip'))
    assert.ok(buildFields({ edges: false, clips: true }).some(f => f.key === 't_clip'))
    assert.equal(readConfig({}, { edges: false, clips: false }).weights.clip, 0)
    assert.ok(readConfig({}, { edges: false, clips: true }).weights.clip > 0)
  })
})
