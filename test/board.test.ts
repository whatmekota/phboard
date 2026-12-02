import type { Weights } from '../src/board.ts'
import type { Shape } from '../src/model.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { boardCode, finishReachable, fitShape, generateBoard, jumpsChain, maxJumps, readCode, SEED_MAX } from '../src/board.ts'
import { bestLayout, layoutPath } from '../src/layout.ts'
import { WEIGHTED } from '../src/model.ts'

const W: Weights = { video: 6, clip: 0, speed: 2, intensity: 2, rest: 2, task: 2, again: 1, skip: 1, edge: 0 }
const shape = (over: Partial<Shape> = {}): Shape => fitShape({ length: 40, fwd: 3, back: 3, maxJump: 10, ...over })

describe('board generation', () => {
  it('makes the same board from the same seed, and another from another', () => {
    const a = generateBoard(1234, shape(), W)
    const b = generateBoard(1234, shape(), W)
    const c = generateBoard(1235, shape(), W)
    assert.deepEqual(a, b)
    assert.notDeepEqual(a.tiles, c.tiles)
  })

  it('keeps the jumps when the tile mix changes, and the tiles when the jumps change', () => {
    const a = generateBoard(77, shape(), W)
    const b = generateBoard(77, shape(), { ...W, task: 0, rest: 9 })
    const jumps = (t: typeof a.tiles) => t.map((x, i) => (x.type === 'jump' ? `${i}>${x.to}` : '')).filter(Boolean)
    assert.deepEqual(jumps(a.tiles), jumps(b.tiles))
    const c = generateBoard(77, shape({ fwd: 0, back: 0 }), W)
    a.tiles.forEach((t, i) => {
      if (t.type !== 'jump')
        assert.equal(c.tiles[i].type, t.type)
    })
  })

  it('starts at the start, ends at the finish, and is as long as asked', () => {
    for (const length of [15, 33, 80]) {
      const b = generateBoard(9, shape({ length }), W)
      assert.equal(b.tiles.length, length)
      assert.equal(b.tiles[0].type, 'start')
      assert.equal(b.tiles[length - 1].type, 'finish')
    }
  })

  it('never chains jumps, never puts two backward jumps side by side, and the finish can always be reached', () => {
    for (let seed = 0; seed < 400; seed++) {
      const length = 15 + (seed % 66)
      const s = shape({ length, fwd: seed % 11, back: (seed * 7) % 11, maxJump: 3 + (seed % 16) })
      const b = generateBoard(seed * 2654435761 & SEED_MAX, s, W)
      assert.equal(jumpsChain(b), false, `seed ${seed}: jumps chain`)
      const backs = b.tiles.map((t, i) => t.type === 'jump' && t.to! < i)
      for (let i = 1; i < backs.length; i++)
        assert.ok(!(backs[i] && backs[i - 1]), `seed ${seed}: back jumps at ${i - 1} and ${i}`)
      const jumps = b.tiles.filter(t => t.type === 'jump')
      assert.ok(jumps.length <= maxJumps(length))
      for (const [i, t] of b.tiles.entries()) {
        if (t.type !== 'jump')
          continue
        assert.ok(t.to! >= 1 && t.to! <= length - 2, `seed ${seed}: jump ${i}→${t.to} out of the board`)
        assert.ok(Math.abs(t.to! - i) >= 2 && Math.abs(t.to! - i) <= s.maxJump, `seed ${seed}: jump ${i}→${t.to} length`)
      }
      for (const die of [2, 6, 10]) {
        assert.ok(finishReachable(b, die, true), `seed ${seed}, die ${die}, exact`)
        assert.ok(finishReachable(b, die, false), `seed ${seed}, die ${die}`)
      }
    }
  })

  it('places as many jumps as asked when there is room', () => {
    const b = generateBoard(5, shape({ length: 60, fwd: 4, back: 4 }), W)
    const ahead = b.tiles.filter((t, i) => t.type === 'jump' && t.to! > i).length
    const back = b.tiles.filter((t, i) => t.type === 'jump' && t.to! < i).length
    assert.equal(ahead, 4)
    assert.equal(back, 4)
  })

  it('never uses a type that is off', () => {
    const only: Weights = { video: 3, clip: 0, speed: 0, intensity: 0, rest: 1, task: 0, again: 0, skip: 0, edge: 0 }
    for (let seed = 0; seed < 50; seed++) {
      const b = generateBoard(seed, shape({ length: 80 }), only)
      for (const t of b.tiles)
        assert.ok(['start', 'finish', 'jump', 'video', 'rest'].includes(t.type), `seed ${seed}: ${t.type}`)
    }
  })

  it('is all rest with every type off', () => {
    const none = Object.fromEntries(WEIGHTED.map(t => [t, 0])) as Weights
    const b = generateBoard(3, shape({ fwd: 0, back: 0 }), none)
    assert.ok(b.tiles.slice(1, -1).every(t => t.type === 'rest'))
  })

  it('follows the weights, roughly', () => {
    const w: Weights = { video: 6, clip: 0, speed: 2, intensity: 0, rest: 1, task: 1, again: 0, skip: 0, edge: 0 }
    const counts: Record<string, number> = {}
    let n = 0
    for (let seed = 0; seed < 300; seed++) {
      for (const t of generateBoard(seed, shape({ length: 80, fwd: 0, back: 0 }), w).tiles.slice(1, -1)) {
        counts[t.type] = (counts[t.type] ?? 0) + 1
        n++
      }
    }
    const share = (t: string) => (counts[t] ?? 0) / n
    assert.ok(Math.abs(share('video') - 0.6) < 0.03, `video ${share('video')}`)
    assert.ok(Math.abs(share('speed') - 0.2) < 0.03, `speed ${share('speed')}`)
    assert.ok(Math.abs(share('rest') - 0.1) < 0.02, `rest ${share('rest')}`)
    assert.ok(Math.abs(share('task') - 0.1) < 0.02, `task ${share('task')}`)
  })
})

describe('board codes', () => {
  it('round-trip the seed and the shape, typed loosely', () => {
    const s = shape({ length: 57, fwd: 10, back: 0, maxJump: 18 })
    const code = boardCode(123456, s)
    assert.match(code, /^[0-9A-Z]{4}-[0-9A-Z]{4}$/)
    assert.deepEqual(readCode(code), { seed: 123456, shape: s })
    assert.deepEqual(readCode(` ${code.toLowerCase().replace('-', ' ')} `), { seed: 123456, shape: s })
  })

  it('refuse what isn\'t a code', () => {
    assert.equal(readCode(''), null)
    assert.equal(readCode('ABCD'), null)
    assert.equal(readCode('ABCD-EFGU'), null)
    assert.equal(readCode('0000-0000'), null)
  })
})

describe('layout', () => {
  it('lays every tile on its own cell, each next to the one before, within the width', () => {
    for (const cols of [4, 6, 10, 14]) {
      for (const n of [15, 40, 80]) {
        const l = layoutPath(n, cols, 42)
        assert.equal(l.cells.length, n)
        const seen = new Set(l.cells.map(c => `${c.x},${c.y}`))
        assert.equal(seen.size, n, `cols ${cols}, n ${n}: overlap`)
        for (let i = 1; i < n; i++) {
          const a = l.cells[i - 1]
          const b = l.cells[i]
          assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1)
        }
        assert.ok(l.cells.every(c => c.x >= 0 && c.x < cols))
      }
    }
  })

  it('picks a width that fits the box', () => {
    const wide = bestLayout(40, 7, 900, 500)
    const tall = bestLayout(40, 7, 330, 900, 4, 6)
    assert.ok(wide.cols > tall.cols)
    assert.ok(tall.cols <= 6)
  })
})
