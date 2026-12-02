import type { Config } from './config'
import type { Board, Mode, Tile, TileType } from './model'

/**
 * How each tile looks and what it says it does. An Edge tile is shown, and
 * runs, as a Rest tile whenever edges are off in playhound: nothing on the
 * board or the card mentions edges then.
 */

/** What a tile is to the player right now: Edge reads as Rest while edges are off; a jump says which way. */
export type ShownType = Exclude<TileType, 'jump'> | 'ahead' | 'back'

export function shownType(tile: Tile, index: number, edgesOn: boolean): ShownType {
  if (tile.type === 'edge' && !edgesOn)
    return 'rest'
  if (tile.type === 'jump')
    return (tile.to ?? index) > index ? 'ahead' : 'back'
  return tile.type
}

export interface TileMeta {
  name: string
  /** The tile's colour, the same in every theme. */
  hue: string
  /** Inner SVG markup for a 16×16 icon in currentColor (strokes). */
  icon: string
}

export const META: Record<ShownType, TileMeta> = {
  start: { name: 'Start', hue: '#8b8fa3', icon: '<path d="M4 14V2.5"/><path d="M4 3h7.5l-1.8 2.6L11.5 8.2H4"/>' },
  finish: { name: 'Finish', hue: '#e3b341', icon: '<path d="M3.5 14V2.5"/><path d="M3.5 3h9v6h-9"/><path d="M6.5 3v6M9.5 3v6M3.5 6h9" stroke-width="1"/>' },
  video: { name: 'Video', hue: '#4f8cff', icon: '<rect x="2" y="3.5" width="12" height="9" rx="2"/><path d="M6.8 6.2v3.6L9.9 8z" fill="currentColor"/>' },
  clip: { name: 'Clip', hue: '#22b8cf', icon: '<path d="M4.5 3H3v10h1.5M11.5 3H13v10h-1.5"/><path d="M6.6 6v4l3.2-2z" fill="currentColor"/>' },
  speed: { name: 'Speed', hue: '#f59f00', icon: '<path d="M2.5 4.5 7 8l-4.5 3.5z"/><path d="M8.5 4.5 13 8l-4.5 3.5z"/>' },
  intensity: { name: 'Intensity', hue: '#f0506e', icon: '<path d="M3 13V9.5M6.3 13V7.5M9.7 13V5M13 13V2.5"/>' },
  rest: { name: 'Rest', hue: '#2fb67c', icon: '<path d="M12.5 9.6A5.2 5.2 0 1 1 6.4 3.5a4.2 4.2 0 0 0 6.1 6.1z"/>' },
  task: { name: 'Task', hue: '#9b6dff', icon: '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M5.3 8.2 7.2 10l3.6-4"/>' },
  again: { name: 'Roll again', hue: '#d4a514', icon: '<path d="M12.8 8a4.8 4.8 0 1 1-1.4-3.4"/><path d="M12.2 2.4v2.8H9.4"/>' },
  skip: { name: 'Skip a turn', hue: '#8a94a6', icon: '<circle cx="8" cy="8" r="5.5"/><path d="M4.2 11.8l7.6-7.6"/>' },
  ahead: { name: 'Jump ahead', hue: '#2bb24c', icon: '<path d="M3 12.5 12 3.5"/><path d="M6 3.5h6v6"/>' },
  back: { name: 'Jump back', hue: '#f2711c', icon: '<path d="M13 3.5 4 12.5"/><path d="M4 6.5v6h6"/>' },
  edge: { name: 'Edge', hue: '#e64980', icon: '<path d="M1.8 11.5 5 8l2.2 2L10.6 4l1.6 3.4h2"/>' },
}

/** A whole icon, for the DOM. */
export const iconSvg = (t: ShownType, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${META[t].icon}</svg>`

/** "45 s", "2 min", "1:30". */
export function duration(s: number): string {
  const r = Math.round(s)
  if (r < 60)
    return `${r} s`
  if (r % 60 === 0)
    return `${r / 60} min`
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`
}

/** "1–3 min", "45 s–2 min". */
export function range(a: number, b: number): string {
  if (Math.round(a) === Math.round(b))
    return duration(a)
  if (a % 60 === 0 && b % 60 === 0)
    return `${a / 60}–${b / 60} min`
  return `${duration(a)}–${duration(b)}`
}

const pct = (f: number) => `${Math.round(f * 100)}%`
const times = (f: number) => `×${(Math.round(f * 100) / 100).toString()}`

/** The tile's name as the board and the card show it: Edge tiles say how many. */
export function tileName(t: ShownType, cfg: Config): string {
  if (t === 'edge')
    return cfg.edge.min === cfg.edge.max ? `Edge ×${cfg.edge.min}` : `Edge ×${cfg.edge.min}–${cfg.edge.max}`
  return META[t].name
}

/**
 * What a tile will do, in a sentence, for the card and the board's
 * tooltips. `clipListName`: the clip list Clip tiles pick from, if one.
 */
export function describe(board: Board, index: number, cfg: Config, opts: { edgesOn: boolean, mode: Mode, clipListName?: string | null }): string {
  const tile = board.tiles[index]
  const t = shownType(tile, index, opts.edgesOn)
  const play = cfg.video.untilEnd ? 'to its end' : `for ${range(cfg.video.minS, cfg.video.maxS)}`
  switch (t) {
    case 'start':
      return 'Where the game starts.'
    case 'finish':
      if (opts.mode === 'classic')
        return cfg.exactFinish ? 'Land here exactly to win; a roll past it bounces back.' : 'Reach it to win.'
      if (opts.mode === 'endless')
        return 'Leads on to a new board, and a lap more.'
      return 'Leads on to a new board; the clock keeps running.'
    case 'video':
      return `A video from your pool, ${play}.`
    case 'clip':
      return opts.clipListName ? `A clip from “${opts.clipListName}”, start to end.` : 'One of your saved clips, start to end.'
    case 'speed':
      return `A video at ${times(cfg.speed.min)} to ${times(cfg.speed.max)} speed, ${play}.`
    case 'intensity': {
      const way = cfg.intensity.dir === 'up' ? 'up' : cfg.intensity.dir === 'down' ? 'down' : 'up or down'
      return `A video with the intensity ${way} by ${pct(cfg.intensity.amount)}, ${play}.`
    }
    case 'rest':
      return `A break of ${duration(cfg.rest.seconds)}: playback pauses.`
    case 'task':
      return cfg.task.list.length ? `One of your tasks, for ${duration(cfg.task.seconds)}.` : `A task for ${duration(cfg.task.seconds)} (your list is empty: add some in the settings).`
    case 'again':
      return 'Roll once more.'
    case 'skip':
      return 'Your next turn is skipped.'
    case 'ahead':
      return `Jumps ahead to tile ${tile.to}.`
    case 'back':
      return `Sends you back to tile ${tile.to}.`
    case 'edge':
      return `A video, ${play}, with ${cfg.edge.min === cfg.edge.max ? cfg.edge.min : `${cfg.edge.min} to ${cfg.edge.max}`} edge${cfg.edge.max === 1 ? '' : 's'} called ${duration(cfg.edge.gapS)} or so apart.`
  }
}

/** Tile types that play a video. */
export const PLAYS_VIDEO: ReadonlySet<TileType> = new Set(['video', 'clip', 'speed', 'intensity', 'edge'])
