/**
 * The game's own types: tiles, boards and how a board is shaped. Shared by
 * the pure parts (board, rules, settings) and the parts that talk to
 * playhound.
 */

/** Tile types a board is filled with, each by its weight. */
export const WEIGHTED = ['video', 'clip', 'speed', 'intensity', 'rest', 'task', 'again', 'skip', 'edge'] as const
export type WeightedType = typeof WEIGHTED[number]

/** Every kind of tile: the weighted ones, jumps (placed by count), the start and the finish. */
export type TileType = WeightedType | 'jump' | 'start' | 'finish'

export interface Tile {
  type: TileType
  /** A jump's target tile. */
  to?: number
}

/** What a board is made from, besides its seed and the tile weights. */
export interface Shape {
  /** Tiles, the start and the finish included. */
  length: number
  /** Jumps forward and back. */
  fwd: number
  back: number
  /** The longest a jump may go, in tiles. */
  maxJump: number
}

export interface Board {
  /** 20 bits: what the board code carries besides the shape. */
  seed: number
  shape: Shape
  tiles: Tile[]
}

export type Mode = 'classic' | 'endless' | 'timed'

export const SHAPE_LIMITS = {
  length: [15, 80],
  fwd: [0, 10],
  back: [0, 10],
  maxJump: [3, 18],
} as const

export const DIE_LIMITS = [2, 10] as const
