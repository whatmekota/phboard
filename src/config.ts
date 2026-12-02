import type { Weights } from './board'
import type { Mode, Shape, WeightedType } from './model'
import type { Rng } from './rng'
import type { SelectOption, SettingField } from './types'
import { fitShape } from './board'
import { DIE_LIMITS, WEIGHTED } from './model'
import { int, pick } from './rng'

/**
 * The plugin's settings: the form in Settings → Plugins, and what the game
 * reads from it. The Edge tile type is only in the form while edges are on
 * in playhound (Settings → Edges), and off until switched on here; Clip
 * tiles only while playhound has clips (plugin API 9) and there are some.
 */

export type IntensityPick = 'any' | 'gentle' | 'medium' | 'intense' | 'gentle-medium' | 'medium-intense'

export interface PoolFilter {
  scripted: boolean
  starred: boolean
  include: string[]
  exclude: string[]
  /** A playlist's name; '' for any. */
  playlist: string
  intensity: IntensityPick
}

export interface Config {
  mode: Mode
  timedMin: number
  dieMax: number
  exactFinish: boolean
  toPlayer: boolean
  backToBoard: boolean
  hud: boolean
  animation: boolean
  shape: Shape
  /** 0 is off; Edge only when edges are on and switched on here, Clip only with clips. */
  weights: Weights
  video: { minS: number, maxS: number, untilEnd: boolean, startAt: 'start' | 'random' }
  pool: PoolFilter
  /** A clip list's id; '' for any clip. */
  clipList: string
  /** Playback speed factors, low to high. */
  speed: { min: number, max: number }
  intensity: { dir: 'up' | 'down' | 'either', amount: number }
  rest: { seconds: number }
  task: { seconds: number, list: string[] }
  edge: { min: number, max: number, gapS: number }
}

export const DEFAULT_TASKS = [
  'Hands off until the timer runs out',
  'Slow and steady: the slowest pace you can keep',
  'Drink some water',
  'Stand up and stretch',
  'Pick a new position',
  'Eyes closed until the timer ends',
  'Deep breaths: in for 4, out for 6',
  'Only the tip of the stroke, nothing more',
].join('\n')

const DEFAULT_WEIGHTS: Record<WeightedType, number> = {
  video: 6,
  clip: 3,
  speed: 2,
  intensity: 2,
  rest: 2,
  task: 2,
  again: 1,
  skip: 1,
  edge: 1,
}

export const TYPE_LABEL: Record<WeightedType, string> = {
  video: 'Video tiles',
  clip: 'Clip tiles',
  speed: 'Speed tiles',
  intensity: 'Intensity tiles',
  rest: 'Rest tiles',
  task: 'Task tiles',
  again: 'Roll again',
  skip: 'Skip a turn',
  edge: 'Edge tiles',
}

const onKey = (t: WeightedType) => `t_${t}`
const weightKey = (t: WeightedType) => `w_${t}`
/** Edge tiles start off; every other type starts on. */
const onByDefault = (t: WeightedType) => t !== 'edge'
const isOn = (v: Record<string, unknown>, t: WeightedType) => (onByDefault(t) ? v[onKey(t)] !== false : v[onKey(t)] === true)

function typeFields(t: WeightedType, hint: string): SettingField[] {
  return [
    { key: onKey(t), type: 'switch', label: TYPE_LABEL[t], hint, default: onByDefault(t) },
    { key: weightKey(t), type: 'slider', label: 'How often', hint: 'Against the other tile types: 2 is twice as often as 1.', min: 1, max: 10, step: 1, default: DEFAULT_WEIGHTS[t], when: v => isOn(v, t) },
  ]
}

export interface FieldEnv {
  /** Edges are on in playhound: the Edge tile type is offered. */
  edges: boolean
  /** playhound has clips (API 9) and there is at least one: Clip tiles are offered. */
  clips: boolean
  playlists?: () => Promise<SelectOption[]>
  clipLists?: () => Promise<SelectOption[]>
  /** The Surprise me button: shuffles these settings and makes a new board. */
  surprise?: (values: Record<string, unknown>) => string | Promise<string>
}

/** The form, for what playhound has right now (see FieldEnv). */
export function buildFields(env: FieldEnv): SettingField[] {
  const f: SettingField[] = []
  if (env.surprise)
    f.push({ key: 'surprise', type: 'button', label: 'Surprise me', text: 'Surprise me', tone: 'primary', hint: 'Shuffles the board, the die and the tile mix within sensible ranges, and starts a new board. Your mode, pool and tasks stay.', run: env.surprise })

  f.push(
    { type: 'heading', label: 'Game' },
    { key: 'mode', type: 'select', label: 'Mode', options: [
      { value: 'classic', label: 'Classic: reach the finish' },
      { value: 'endless', label: 'Endless: the finish leads to a new board' },
      { value: 'timed', label: 'Timed: how far you get in the time' },
    ], default: 'classic', hint: 'For the next game you start.' },
    { key: 'timedMin', type: 'slider', label: 'Time', min: 3, max: 60, step: 1, unit: ' min', default: 15, when: v => v.mode === 'timed' },
    { key: 'dieMax', type: 'slider', label: 'The die goes up to', hint: '1–2 crawls along, 1–10 races to the finish.', min: DIE_LIMITS[0], max: DIE_LIMITS[1], step: 1, default: 6 },
    { key: 'exactFinish', type: 'switch', label: 'Land exactly on the finish', hint: 'A roll past it bounces back by as much as it went over.', default: false },
    { key: 'toPlayer', type: 'switch', label: 'Go to the player for video tiles', default: true },
    { key: 'backToBoard', type: 'switch', label: 'Back to the board when a tile ends', hint: 'Off: stay on the player and roll from the box over the video.', default: true },
    { key: 'hud', type: 'switch', label: 'Show the tile over the video', hint: 'A small box with the tile, the time left and Roll.', default: true },
    { key: 'animation', type: 'switch', label: 'Animations', hint: 'The die tumbling and the token hopping along. Shorter with reduced motion.', default: true },

    { type: 'heading', label: 'Board', hint: 'For the next board you make.' },
    { key: 'length', type: 'slider', label: 'Length', min: 15, max: 80, step: 1, unit: ' tiles', default: 40 },
    { key: 'jumpsFwd', type: 'slider', label: 'Jumps ahead', min: 0, max: 10, step: 1, default: 3, hint: 'Tiles that send you further along. A short board fits fewer.' },
    { key: 'jumpsBack', type: 'slider', label: 'Jumps back', min: 0, max: 10, step: 1, default: 3 },
    { key: 'jumpMax', type: 'slider', label: 'Longest jump', min: 3, max: 18, step: 1, unit: ' tiles', default: 10 },

    { type: 'heading', label: 'Video tiles', hint: 'A video from your pool. Speed and intensity tiles play one too, for the same time.' },
    ...typeFields('video', 'Plays a video from your pool.'),
    { key: 'videoMin', type: 'slider', label: 'Shortest', min: 10, max: 600, step: 5, unit: ' s', default: 60 },
    { key: 'videoMax', type: 'slider', label: 'Longest', min: 15, max: 900, step: 5, unit: ' s', default: 180 },
    { key: 'untilEnd', type: 'switch', label: 'Play to the end instead', hint: 'From the start, until the video ends.', default: false },
    { key: 'startAt', type: 'select', label: 'Start', options: [{ value: 'random', label: 'Somewhere in the video' }, { value: 'start', label: 'At the beginning' }], default: 'random', when: v => v.untilEnd !== true },

    { type: 'heading', label: 'Video pool', hint: 'Which videos the tiles pick from.' },
    { key: 'poolScripted', type: 'switch', label: 'Only videos with a script', default: true },
    { key: 'poolStarred', type: 'switch', label: 'Only starred videos', default: false },
    { key: 'poolTags', type: 'text', label: 'With one of these tags', hint: 'Comma-separated. Empty: any.', placeholder: 'pov, hmv', default: '' },
    { key: 'poolExclude', type: 'text', label: 'Without any of these tags', hint: 'Comma-separated.', placeholder: 'vr', default: '' },
    { key: 'poolPlaylist', type: 'select', label: 'From a playlist', options: env.playlists ?? [{ value: '', label: 'Any' }], default: '' },
    { key: 'poolIntensity', type: 'select', label: 'How hard the script goes', hint: 'Videos whose scripts aren\'t analysed yet are left out when this is set; the plugin asks playhound to analyse them.', options: [
      { value: 'any', label: 'Any' },
      { value: 'gentle', label: 'Gentle' },
      { value: 'medium', label: 'Medium' },
      { value: 'intense', label: 'Intense' },
      { value: 'gentle-medium', label: 'Gentle to medium' },
      { value: 'medium-intense', label: 'Medium to intense' },
    ], default: 'any' },
  )

  if (env.clips) {
    f.push(
      { type: 'heading', label: 'Clip tiles', hint: 'One of the clips you saved from the A–B loop, start to end.' },
      ...typeFields('clip', 'Plays one of your saved clips.'),
      { key: 'clipList', type: 'select', label: 'From', options: env.clipLists ?? [{ value: '', label: 'Any clip' }], default: '', when: v => isOn(v, 'clip') },
    )
  }

  f.push(
    { type: 'heading', label: 'Speed tiles' },
    ...typeFields('speed', 'A video at another speed; yours comes back after.'),
    { key: 'speedMin', type: 'slider', label: 'Slowest', min: 25, max: 100, step: 5, unit: '%', default: 75, when: v => isOn(v, 'speed') },
    { key: 'speedMax', type: 'slider', label: 'Fastest', min: 100, max: 300, step: 5, unit: '%', default: 150, when: v => isOn(v, 'speed') },

    { type: 'heading', label: 'Intensity tiles', hint: 'Never past what you let plugins set (Settings → Plugins).' },
    ...typeFields('intensity', 'A video with the intensity turned up or down; it goes back after.'),
    { key: 'intDir', type: 'select', label: 'Which way', options: [{ value: 'either', label: 'Up or down' }, { value: 'up', label: 'Up' }, { value: 'down', label: 'Down' }], default: 'either', when: v => isOn(v, 'intensity') },
    { key: 'intAmount', type: 'slider', label: 'By', min: 10, max: 60, step: 5, unit: '%', default: 25, when: v => isOn(v, 'intensity') },

    { type: 'heading', label: 'Rest and tasks' },
    ...typeFields('rest', 'A break: playback pauses for the countdown.'),
    { key: 'restSec', type: 'slider', label: 'Rest for', min: 5, max: 180, step: 5, unit: ' s', default: 30, when: v => isOn(v, 'rest') },
    ...typeFields('task', 'One of your tasks, with a countdown.'),
    { key: 'taskSec', type: 'slider', label: 'Task time', min: 10, max: 300, step: 5, unit: ' s', default: 45, when: v => isOn(v, 'task') },
    { key: 'tasks', type: 'textarea', label: 'Your tasks', hint: 'One a line.', rows: 6, default: DEFAULT_TASKS, when: v => isOn(v, 'task') },

    { type: 'heading', label: 'Turns' },
    ...typeFields('again', 'Land here and roll once more.'),
    ...typeFields('skip', 'Land here and your next turn is skipped.'),
  )

  if (env.edges) {
    f.push(
      { type: 'heading', label: 'Edge tiles', hint: 'Off unless you switch them on. Only while edges are on in Settings → Edges.' },
      ...typeFields('edge', 'A video that calls one edge or a few, a while apart.'),
      { key: 'edgeMin', type: 'slider', label: 'Fewest edges', min: 1, max: 5, step: 1, default: 1, when: v => isOn(v, 'edge') },
      { key: 'edgeMax', type: 'slider', label: 'Most edges', min: 1, max: 5, step: 1, default: 2, when: v => isOn(v, 'edge') },
      { key: 'edgeGap', type: 'slider', label: 'Time between', min: 10, max: 120, step: 5, unit: ' s', default: 30, when: v => isOn(v, 'edge') },
    )
  }
  return f
}

const num = (v: unknown, fallback: number, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback

/** "pov, HMV ,," → ['pov', 'hmv']. */
export function parseTags(v: unknown): string[] {
  return typeof v === 'string' ? [...new Set(v.split(',').map(t => t.trim().toLowerCase()).filter(Boolean))] : []
}

/** One task a line, blank lines dropped. */
export function parseTasks(v: unknown): string[] {
  const text = typeof v === 'string' ? v : DEFAULT_TASKS
  return text.split(/\r?\n/).map(t => t.trim()).filter(Boolean).slice(0, 200)
}

const ordered = (a: number, b: number) => (a <= b ? [a, b] : [b, a])
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback)

/** The settings as the game uses them, whatever was stored. */
export function readConfig(v: Record<string, unknown>, env: { edges: boolean, clips: boolean }): Config {
  const weights = {} as Weights
  for (const t of WEIGHTED) {
    const allowed = t === 'edge' ? env.edges : t === 'clip' ? env.clips : true
    weights[t] = allowed && isOn(v, t) ? Math.round(num(v[weightKey(t)], DEFAULT_WEIGHTS[t], 1, 10)) : 0
  }
  const [vMin, vMax] = ordered(num(v.videoMin, 60, 10, 600), num(v.videoMax, 180, 15, 900))
  const [sMin, sMax] = ordered(num(v.speedMin, 75, 25, 100), num(v.speedMax, 150, 100, 300))
  const [eMin, eMax] = ordered(Math.round(num(v.edgeMin, 1, 1, 5)), Math.round(num(v.edgeMax, 2, 1, 5)))
  return {
    mode: oneOf(v.mode, ['classic', 'endless', 'timed'] as const, 'classic'),
    timedMin: Math.round(num(v.timedMin, 15, 3, 60)),
    dieMax: Math.round(num(v.dieMax, 6, DIE_LIMITS[0], DIE_LIMITS[1])),
    exactFinish: v.exactFinish === true,
    toPlayer: v.toPlayer !== false,
    backToBoard: v.backToBoard !== false,
    hud: v.hud !== false,
    animation: v.animation !== false,
    shape: fitShape({ length: num(v.length, 40, 15, 80), fwd: num(v.jumpsFwd, 3, 0, 10), back: num(v.jumpsBack, 3, 0, 10), maxJump: num(v.jumpMax, 10, 3, 18) }),
    weights,
    video: { minS: vMin, maxS: vMax, untilEnd: v.untilEnd === true, startAt: v.startAt === 'start' ? 'start' : 'random' },
    pool: {
      scripted: v.poolScripted !== false,
      starred: v.poolStarred === true,
      include: parseTags(v.poolTags),
      exclude: parseTags(v.poolExclude),
      playlist: typeof v.poolPlaylist === 'string' ? v.poolPlaylist : '',
      intensity: oneOf(v.poolIntensity, ['any', 'gentle', 'medium', 'intense', 'gentle-medium', 'medium-intense'] as const, 'any'),
    },
    clipList: typeof v.clipList === 'string' ? v.clipList : '',
    speed: { min: sMin / 100, max: sMax / 100 },
    intensity: { dir: oneOf(v.intDir, ['up', 'down', 'either'] as const, 'either'), amount: num(v.intAmount, 25, 10, 60) / 100 },
    rest: { seconds: num(v.restSec, 30, 5, 180) },
    task: { seconds: num(v.taskSec, 45, 10, 300), list: parseTasks(v.tasks) },
    edge: { min: eMin, max: eMax, gapS: num(v.edgeGap, 30, 10, 120) },
  }
}

/** The shape the settings ask for. */
export const shapeOf = (v: Record<string, unknown>) => readConfig(v, { edges: false, clips: false }).shape

/**
 * Surprise me: new values for the board, the die and the tile mix, within
 * sensible ranges. The mode, the pool, the tasks, how the game moves between
 * pages and the Edge tiles (on only when the user says so) are left alone.
 * Video tiles stay on, and at least three types are.
 */
export function surprise(r: Rng, env: { clips: boolean }): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const length = int(r, 20, 60)
  out.length = length
  out.dieMax = pick(r, [3, 4, 4, 5, 6, 6, 6, 8, 10])
  out.exactFinish = r() < 0.4
  out.jumpsFwd = int(r, 1, 6)
  out.jumpsBack = int(r, 1, 6)
  out.jumpMax = int(r, 5, Math.min(14, Math.max(5, Math.floor(length / 3))))
  const types: WeightedType[] = ['speed', 'intensity', 'rest', 'task', 'again', 'skip']
  if (env.clips)
    types.unshift('clip')
  out.t_video = true
  out.w_video = int(r, 3, 8)
  let on = 1
  for (const t of types) {
    const yes = r() < 0.7
    out[onKey(t)] = yes
    out[weightKey(t)] = int(r, 1, t === 'again' || t === 'skip' ? 3 : 6)
    if (yes)
      on++
  }
  // At least three types: switch on the first ones that are off.
  for (const t of types) {
    if (on >= 3)
      break
    if (!out[onKey(t)]) {
      out[onKey(t)] = true
      on++
    }
  }
  const vMin = pick(r, [30, 45, 60, 60, 90, 120])
  out.videoMin = vMin
  out.videoMax = Math.min(900, vMin + pick(r, [30, 60, 90, 120, 180, 240]))
  out.untilEnd = r() < 0.15
  out.startAt = r() < 0.7 ? 'random' : 'start'
  out.speedMin = pick(r, [50, 60, 70, 75, 80, 90])
  out.speedMax = pick(r, [110, 120, 125, 135, 150, 175])
  out.intDir = pick(r, ['either', 'either', 'up', 'down'])
  out.intAmount = pick(r, [15, 20, 25, 30, 35, 40])
  out.restSec = pick(r, [15, 20, 30, 30, 45, 60])
  out.taskSec = pick(r, [20, 30, 45, 45, 60, 90])
  return out
}
