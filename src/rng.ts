/**
 * Seeded randomness, so one seed always makes the same board. mulberry32: a
 * 32-bit state, quick, and plenty for laying out tiles.
 */

export type Rng = () => number

export function rng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Two numbers mixed into one 32-bit value: a stream of its own from one seed. */
export function mix(a: number, b: number): number {
  let h = (a ^ Math.imul(b, 0x9E3779B1)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}

/** A whole number in [lo, hi]. */
export const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))

/** One of `items`, by its weight (0 never). Null when every weight is 0. */
export function weighted<T>(r: Rng, items: readonly (readonly [T, number])[]): T | null {
  const total = items.reduce((s, [, w]) => s + Math.max(0, w), 0)
  if (total <= 0)
    return null
  let x = r() * total
  for (const [item, w] of items) {
    if (w <= 0)
      continue
    x -= w
    if (x < 0)
      return item
  }
  // Rounding: the last one with a weight.
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i][1] > 0)
      return items[i][0]
  }
  return null
}

/** One of `items`, evenly. */
export const pick = <T>(r: Rng, items: readonly T[]): T => items[Math.floor(r() * items.length)]
