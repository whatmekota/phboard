import { int, mix, rng } from './rng'

/**
 * Where each tile sits: a path that winds across a grid `cols` wide, from
 * the top down. It runs across a row, drops one or two rows, and mostly
 * turns back, sometimes stepping down and carrying on the same way. Rows
 * never hold two runs, so the path never crosses itself.
 *
 * The same seed, length and width always give the same path. The width
 * follows the space the page has (a phone gets fewer columns), so the path
 * is drawn again when that changes; the tiles along it stay the same.
 */

export interface Cell { x: number, y: number }
export interface Layout { cols: number, rows: number, cells: Cell[] }

export function layoutPath(n: number, cols: number, seed: number): Layout {
  const c = Math.max(3, Math.round(cols))
  const r = rng(mix(seed, 0x1A70 + c))
  const cells: Cell[] = []
  let x = r() < 0.5 ? 0 : c - 1
  let y = 0
  let dir = x === 0 ? 1 : -1
  cells.push({ x, y })
  const minRun = Math.max(2, Math.floor(c * 0.45))
  while (cells.length < n) {
    const room = dir > 0 ? c - 1 - x : x
    if (room > 0) {
      const run = int(r, Math.min(room, minRun), room)
      for (let k = 0; k < run && cells.length < n; k++) {
        x += dir
        cells.push({ x, y })
      }
    }
    const drop = r() < 0.3 ? 2 : 1
    for (let k = 0; k < drop && cells.length < n; k++) {
      y++
      cells.push({ x, y })
    }
    const ahead = dir > 0 ? c - 1 - x : x
    if (!(ahead >= 3 && r() < 0.3))
      dir = -dir
  }
  const rows = cells.reduce((m, p) => Math.max(m, p.y), 0) + 1
  return { cols: c, rows, cells }
}

/**
 * The width that draws the board biggest in a `w` × `h` box: each column
 * count is laid out and the one with the largest cells wins (ties: fewer
 * columns, a calmer path).
 */
export function bestLayout(n: number, seed: number, w: number, h: number, min = 4, max = 14): Layout {
  let best: Layout | null = null
  let bestCell = -1
  for (let c = min; c <= max; c++) {
    const l = layoutPath(n, c, seed)
    const cell = Math.min(w / l.cols, h / l.rows)
    if (cell > bestCell + 0.5) {
      best = l
      bestCell = cell
    }
  }
  return best!
}
