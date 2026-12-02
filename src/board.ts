import type { Board, Shape, Tile, WeightedType } from './model'
import { SHAPE_LIMITS, WEIGHTED } from './model'
import { int, mix, rng, weighted } from './rng'

/**
 * Making a board from a seed. Three streams come from the seed: one types
 * the tiles, one places the jumps, and the layout (src/layout) has its own,
 * so the same seed and shape give the same path and jumps whatever the tile
 * mix, and the same tiles whatever the jumps.
 *
 * Jumps never chain: no jump lands on another jump, and no tile is both
 * where a jump starts and where one lands. Two backward jumps never start on
 * neighbouring tiles, so a roll of 1 or 2 always gets past them: the finish
 * can be reached from every tile with any die (every die has 1 and 2).
 */

export const SEED_BITS = 20
export const SEED_MAX = (1 << SEED_BITS) - 1

const clampInt = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)))

/** The shape within its limits. */
export function fitShape(s: Partial<Shape>): Shape {
  const L = SHAPE_LIMITS
  return {
    length: clampInt(s.length ?? 40, L.length[0], L.length[1]),
    fwd: clampInt(s.fwd ?? 3, L.fwd[0], L.fwd[1]),
    back: clampInt(s.back ?? 3, L.back[0], L.back[1]),
    maxJump: clampInt(s.maxJump ?? 10, L.maxJump[0], L.maxJump[1]),
  }
}

/** A fresh random seed. */
export const randomSeed = (r: () => number = Math.random) => Math.floor(r() * (SEED_MAX + 1)) & SEED_MAX

/** The seed of the board after `seed`, for Endless and Timed laps. */
export const nextSeed = (seed: number, lap: number) => mix(seed, lap + 1) & SEED_MAX

/** The most jumps that fit a board this long: every jump takes two tiles and needs room around it. */
export const maxJumps = (length: number) => Math.max(0, Math.floor((length - 2) / 4))

/**
 * Where the jumps go: start tile → target tile. Fewer than asked when the
 * board is too short for them.
 */
export function placeJumps(seed: number, shape: Shape): Map<number, number> {
  const r = rng(mix(seed, 0x6A75))
  const n = shape.length
  const last = n - 1
  const jumps = new Map<number, number>()
  const targets = new Set<number>()
  const used = (i: number) => jumps.has(i) || targets.has(i)
  const isBack = (i: number) => jumps.has(i) && jumps.get(i)! < i
  let fwd = shape.fwd
  let back = shape.back
  const room = maxJumps(n)
  // Too many for the board: both shrink, keeping their proportion.
  if (fwd + back > room) {
    const k = room / (fwd + back)
    fwd = Math.floor(fwd * k)
    back = Math.floor(back * k)
  }
  const want: ('f' | 'b')[] = []
  for (let i = 0; i < Math.max(fwd, back); i++) {
    if (i < fwd)
      want.push('f')
    if (i < back)
      want.push('b')
  }
  for (const kind of want) {
    for (let tries = 0; tries < 60; tries++) {
      if (kind === 'f') {
        // From tile 1 to two before the finish; lands at least 2 ahead, never on the finish.
        const s = int(r, 1, last - 3)
        const hi = Math.min(last - 1, s + shape.maxJump)
        if (hi < s + 2 || used(s))
          continue
        const t = int(r, s + 2, hi)
        if (used(t))
          continue
        jumps.set(s, t)
        targets.add(t)
        break
      }
      else {
        // From tile 3 to the one before the finish; lands at least 2 back, on tile 1 or later.
        const s = int(r, 3, last - 1)
        const lo = Math.max(1, s - shape.maxJump)
        if (lo > s - 2 || used(s) || isBack(s - 1) || isBack(s + 1))
          continue
        const t = int(r, lo, s - 2)
        if (used(t))
          continue
        jumps.set(s, t)
        targets.add(t)
        break
      }
    }
  }
  return jumps
}

/** The tile types by weight, in WEIGHTED order. Edges and clips only when the caller lets them in. */
export type Weights = Record<WeightedType, number>

/**
 * A board: `seed` and `shape` make the path and the jumps, `weights` the
 * mix of the other tiles. A type with weight 0 never appears; with every
 * weight 0 the board is all Rest.
 */
export function generateBoard(seed: number, shape: Shape, weights: Weights): Board {
  const s = fitShape(shape)
  const n = s.length
  const r = rng(mix(seed, 0x711E))
  const items = WEIGHTED.map(t => [t, Math.max(0, weights[t] ?? 0)] as const)
  const tiles: Tile[] = [{ type: 'start' }]
  // Every inner tile draws its type, jump or not, so the jumps don't shift the rest.
  for (let i = 1; i < n - 1; i++)
    tiles.push({ type: weighted(r, items) ?? 'rest' })
  tiles.push({ type: 'finish' })
  for (const [from, to] of placeJumps(seed, s))
    tiles[from] = { type: 'jump', to }
  return { seed: seed & SEED_MAX, shape: s, tiles }
}

/** Where a roll from `from` lands, after the finish's bounce (exact) or stop (not exact). */
export function landing(last: number, from: number, roll: number, exact: boolean): number {
  const to = from + roll
  if (to <= last)
    return to
  return exact ? last - (to - last) : last
}

/**
 * Whether the finish can be reached from every tile a player can stand on,
 * with a die of 1 to `dieMax`. Every board generateBoard makes passes this;
 * the tests check it.
 */
export function finishReachable(board: Board, dieMax: number, exact: boolean): boolean {
  const last = board.tiles.length - 1
  const after = (i: number, roll: number) => {
    const l = Math.max(0, landing(last, i, roll, exact))
    const t = board.tiles[l]
    return t.type === 'jump' && typeof t.to === 'number' ? t.to : l
  }
  // Tiles a player can stand on: not a jump's start (they move on at once).
  const standing = board.tiles.map((t, i) => i).filter(i => board.tiles[i].type !== 'jump')
  // Backwards: which tiles reach the finish.
  const good = new Set<number>([last])
  let grew = true
  while (grew) {
    grew = false
    for (const i of standing) {
      if (good.has(i))
        continue
      for (let roll = 1; roll <= dieMax; roll++) {
        if (good.has(after(i, roll))) {
          good.add(i)
          grew = true
          break
        }
      }
    }
  }
  return standing.every(i => good.has(i))
}

/** Whether any jump lands where another starts, or a tile is both. */
export function jumpsChain(board: Board): boolean {
  const starts = new Set<number>()
  const targets = new Set<number>()
  board.tiles.forEach((t, i) => {
    if (t.type === 'jump') {
      starts.add(i)
      targets.add(t.to!)
    }
  })
  return [...targets].some(t => starts.has(t))
}

// ─── Board codes ─────────────────────────────────────────────────────────────
// Eight characters, Crockford base32 (no I, L, O, U): 40 bits holding a
// version bit, the shape and the seed. The tile mix is the reader's own
// settings, so the same code gives the same path and jumps anywhere, and the
// same tiles with the same tile settings.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export function boardCode(seed: number, shape: Shape): string {
  const s = fitShape(shape)
  let v = 1n
  v = (v << 7n) | BigInt(s.length - SHAPE_LIMITS.length[0])
  v = (v << 4n) | BigInt(s.fwd)
  v = (v << 4n) | BigInt(s.back)
  v = (v << 4n) | BigInt(s.maxJump - SHAPE_LIMITS.maxJump[0])
  v = (v << BigInt(SEED_BITS)) | BigInt(seed & SEED_MAX)
  let out = ''
  for (let i = 0; i < 8; i++) {
    out = ALPHABET[Number(v & 31n)] + out
    v >>= 5n
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`
}

/** A code as typed (any case, dashes, spaces, I/L for 1, O for 0) back to its seed and shape; null if it isn't one. */
export function readCode(text: string): { seed: number, shape: Shape } | null {
  const clean = String(text ?? '').toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0')
  if (clean.length !== 8)
    return null
  let v = 0n
  for (const ch of clean) {
    const d = ALPHABET.indexOf(ch)
    if (d < 0)
      return null
    v = (v << 5n) | BigInt(d)
  }
  const seed = Number(v & BigInt(SEED_MAX))
  v >>= BigInt(SEED_BITS)
  const maxJump = Number(v & 15n) + SHAPE_LIMITS.maxJump[0]
  v >>= 4n
  const back = Number(v & 15n)
  v >>= 4n
  const fwd = Number(v & 15n)
  v >>= 4n
  const length = Number(v & 127n) + SHAPE_LIMITS.length[0]
  v >>= 7n
  if (v !== 1n)
    return null
  const shape = { length, fwd, back, maxJump }
  const fit = fitShape(shape)
  if (fit.length !== length || fit.fwd !== fwd || fit.back !== back || fit.maxJump !== maxJump)
    return null
  return { seed, shape }
}
