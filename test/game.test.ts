import type { Board, Tile } from '../src/model.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkTime, leftMs, move, newGame, nextLap, restore, settle, startClock, stopClock, takeTurn, tileDone } from '../src/game.ts'

/** A board from a string: S start, F finish, v video, r rest, a again, k skip, digits… are jumps given separately. */
function board(spec: string, jumps: Record<number, number> = {}): Board {
  const map: Record<string, Tile['type']> = { S: 'start', F: 'finish', v: 'video', r: 'rest', a: 'again', k: 'skip', t: 'task' }
  const tiles: Tile[] = [...spec].map(ch => ({ type: map[ch] }))
  for (const [from, to] of Object.entries(jumps))
    tiles[Number(from)] = { type: 'jump', to }
  return { seed: 1, shape: { length: tiles.length, fwd: 0, back: 0, maxJump: 10 }, tiles }
}

const game = (b: Board, mode: 'classic' | 'endless' | 'timed' = 'classic') => newGame(b, 'TEST-CODE', mode, { now: 0, timedMin: 10 })

describe('moving', () => {
  const b = board('Svvvvvvvvvvvvvvvvv' + 'vvF') // 21 tiles, finish at 20

  it('walks the roll', () => {
    const m = move(b, 3, 4, false)
    assert.deepEqual(m.steps, [4, 5, 6, 7])
    assert.equal(m.to, 7)
    assert.equal(m.bounced, false)
  })

  it('stops at the finish without exact finish', () => {
    const m = move(b, 18, 6, false)
    assert.deepEqual(m.steps, [19, 20])
    assert.equal(m.to, 20)
  })

  it('bounces back by the overshoot with exact finish', () => {
    const m = move(b, 18, 6, true)
    assert.deepEqual(m.steps, [19, 20, 19, 18, 17, 16])
    assert.equal(m.to, 16)
    assert.equal(m.bounced, true)
    assert.equal(move(b, 18, 2, true).to, 20)
  })

  it('follows a jump, and the tile it lands on does nothing', () => {
    const j = board('SvvvvvvvvvvF', { 3: 8, 9: 2 })
    const up = move(j, 1, 2, false)
    assert.deepEqual(up.jump, { from: 3, to: 8 })
    assert.equal(up.to, 8)
    const down = move(j, 8, 1, false)
    assert.equal(down.to, 2)
    const g = takeTurn(game(j), 3, false)
    const done = settle(g.state, g.move!, { dieMax: 6, exact: false })
    assert.equal(done.outcome.kind, 'jumped')
    assert.equal(done.state.phase, 'ready')
    assert.equal(done.state.bestAhead, 5)
  })

  it('takes a jump landed on by a bounce', () => {
    const j = board('SvvvvvvvvvvF', { 9: 4 })
    const m = move(j, 10, 3, true) // 11, then back to 10, 9 → jump to 4
    assert.equal(m.landed, 9)
    assert.equal(m.to, 4)
  })
})

describe('turns', () => {
  it('runs a tile, and is ready again when it is done', () => {
    const b = board('SvvvvvF')
    const t = takeTurn(game(b), 2, false)
    assert.equal(t.state.phase, 'moving')
    const s = settle(t.state, t.move!, { dieMax: 6, exact: false })
    assert.deepEqual(s.outcome, { kind: 'tile', index: 2 })
    assert.equal(s.state.phase, 'tile')
    assert.equal(takeTurn(s.state, 3, false).move, null, 'no rolling while a tile is in play')
    assert.equal(tileDone(s.state).phase, 'ready')
  })

  it('rolls again without a turn counted', () => {
    const b = board('SvavvvvvF')
    let s = takeTurn(game(b), 2, false)
    const r = settle(s.state, s.move!, { dieMax: 6, exact: false })
    assert.equal(r.outcome.kind, 'again')
    assert.equal(r.state.turns, 1)
    assert.equal(r.state.bonus, true)
    s = takeTurn(r.state, 1, false)
    assert.equal(s.state.turns, 1)
    assert.equal(s.state.rolls, 2)
  })

  it('skips the next turn', () => {
    const b = board('SvkvvvvvF')
    const s = takeTurn(game(b), 2, false)
    const r = settle(s.state, s.move!, { dieMax: 6, exact: false })
    assert.equal(r.outcome.kind, 'skip')
    assert.equal(r.state.skipNext, true)
    const skipped = takeTurn(r.state, 5, false)
    assert.equal(skipped.move, null)
    assert.equal(skipped.state.pos, 2)
    assert.equal(skipped.state.skipNext, false)
    assert.equal(skipped.state.turns, 2)
    assert.ok(takeTurn(skipped.state, 1, false).move)
  })

  it('wins Classic at the finish, and laps Endless', () => {
    const b = board('SvvvF')
    const c = takeTurn(game(b), 4, false)
    const won = settle(c.state, c.move!, { dieMax: 6, exact: true })
    assert.equal(won.state.phase, 'won')
    assert.equal(won.state.exactAtWin, true)
    const e = takeTurn(game(b, 'endless'), 6, false)
    const lap = settle(e.state, e.move!, { dieMax: 6, exact: false })
    assert.equal(lap.outcome.kind, 'lap')
    const next = nextLap(lap.state, board('SvvvvvvF'), 'NEXT-CODE')
    assert.equal(next.pos, 0)
    assert.equal(next.laps, 1)
    assert.equal(next.progress, 4)
  })

  it('counts bounces', () => {
    const b = board('SvvvvF')
    const t = takeTurn({ ...game(b), pos: 4 }, 3, true)
    assert.equal(t.state.bounces, 1)
    assert.equal(t.state.pos, 3)
  })
})

describe('the clock', () => {
  it('runs from the first roll, stops, and ends the game at the limit', () => {
    const b = board('SvvvvvvvvvvvvvF')
    let s = game(b, 'timed')
    assert.equal(leftMs(s, 0), 600_000)
    s = startClock(s, 1000)
    assert.equal(leftMs(s, 61_000), 540_000)
    s = stopClock(s, 61_000)
    assert.equal(leftMs(s, 999_999), 540_000)
    s = startClock(s, 100_000)
    assert.equal(checkTime(s, 300_000).phase, 'ready')
    const out = checkTime(s, 700_000)
    assert.equal(out.phase, 'timeup')
    assert.equal(leftMs(out, 800_000), 0)
  })

  it('has no clock outside Timed', () => {
    const s = startClock(game(board('SvvF')), 0)
    assert.equal(s.runningSince, null)
    assert.equal(leftMs(s, 1e9), null)
  })
})

describe('restoring', () => {
  it('puts a game cut off mid-tile back to ready, with the clock stopped', () => {
    const b = board('SvvvvF')
    const s = { ...startClock(game(b, 'timed'), 0), phase: 'tile' as const, pos: 3 }
    const r = restore(JSON.parse(JSON.stringify(s)), 5000)!
    assert.equal(r.phase, 'ready')
    assert.equal(r.runningSince, null)
    assert.equal(r.usedMs, 5000)
    assert.equal(restore({ v: 2 }, 0), null)
    assert.equal(restore(null, 0), null)
  })
})
