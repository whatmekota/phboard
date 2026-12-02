import type { PluginAchievement, PluginContext } from './types'

/**
 * The game's achievements (plugin API 7), in Stats → Achievements under its
 * name, worked out from the stats it keeps, so they sync at start and after
 * every change.
 */

export interface Stats {
  rolls: number
  /** Classic games won. */
  wins: number
  /** The most laps in one Endless game. */
  bestLaps: number
  /** The most tiles covered in one Timed game. */
  bestTimed: number
  /** The longest board a Classic game was won on. */
  longestWin: number
  /** Classic wins with Land exactly on, without a bounce. */
  perfectWins: number
  /** Classic wins with the die at 1–2. */
  tinyDieWins: number
  /** The longest jump ahead, and back, ever taken. */
  bestAhead: number
  bestBack: number
}

export const NO_STATS: Stats = { rolls: 0, wins: 0, bestLaps: 0, bestTimed: 0, longestWin: 0, perfectWins: 0, tinyDieWins: 0, bestAhead: 0, bestBack: 0 }

export function readStats(raw: unknown): Stats {
  const out = { ...NO_STATS }
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(NO_STATS) as (keyof Stats)[]) {
      const v = (raw as Record<string, unknown>)[k]
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0)
        out[k] = Math.floor(v)
    }
  }
  return out
}

export const ACHIEVEMENTS: PluginAchievement[] = [
  { id: 'first-roll', title: 'Let\'s play', description: 'Roll the die for the first time', icon: '🎲', tier: 1 },
  { id: 'first-win', title: 'Made it', description: 'Win a Classic game', icon: '🏁', tier: 1 },
  { id: 'wins-10', title: 'Board regular', description: 'Win 10 Classic games', icon: '🏆', target: 10, tier: 2 },
  { id: 'wins-50', title: 'Grand tour', description: 'Win 50 Classic games', icon: '👑', target: 50, tier: 3 },
  { id: 'long-board', title: 'The long way round', description: 'Win a Classic game on a board of 70 tiles or more', icon: '🛤️', tier: 2 },
  { id: 'laps-5', title: 'Lap it up', description: 'Finish 5 boards in one Endless game', icon: '🔁', target: 5, tier: 2 },
  { id: 'timed-100', title: 'Against the clock', description: 'Cover 100 tiles in one Timed game', icon: '⏱️', target: 100, tier: 3 },
  { id: 'perfect', title: 'Bullseye', description: 'Win with Land exactly on the finish, without bouncing back once', icon: '🎯', tier: 2 },
  { id: 'tiny-die', title: 'Slow and steady', description: 'Win a Classic game with the die at 1–2', icon: '🐢', tier: 3 },
  { id: 'big-ahead', title: 'Shortcut', description: 'Take a jump of 10 tiles or more ahead', icon: '🚀', tier: 1, hidden: true },
  { id: 'big-back', title: 'All the way back', description: 'Get sent back 10 tiles or more by one jump', icon: '🌀', tier: 1, hidden: true },
]

const TARGET = new Map(ACHIEVEMENTS.filter(a => a.target).map(a => [a.id, a.target!]))

/** Each counted one's count (at most its target), and the others earned. */
export function standing(s: Stats): { progress: Record<string, number>, earned: string[] } {
  const counts: Record<string, number> = {
    'wins-10': s.wins,
    'wins-50': s.wins,
    'laps-5': s.bestLaps,
    'timed-100': s.bestTimed,
  }
  const progress: Record<string, number> = {}
  for (const [id, n] of Object.entries(counts))
    progress[id] = Math.min(n, TARGET.get(id) ?? n)
  const done: Record<string, boolean> = {
    'first-roll': s.rolls > 0,
    'first-win': s.wins > 0,
    'long-board': s.longestWin >= 70,
    'perfect': s.perfectWins > 0,
    'tiny-die': s.tinyDieWins > 0,
    'big-ahead': s.bestAhead >= 10,
    'big-back': s.bestBack >= 10,
  }
  return { progress, earned: Object.keys(done).filter(id => done[id]) }
}

/** The achievements as far as this playhound has them: nothing without ctx.achievements (before API 7). */
export function createTrophies(api: Partial<PluginContext['achievements']> | undefined, log: (...args: unknown[]) => void = () => {}) {
  if (!api || typeof api.define !== 'function' || typeof api.unlock !== 'function' || typeof api.progress !== 'function')
    return { sync: (_s: Stats) => {} }
  const a = api as PluginContext['achievements']
  try {
    a.define(ACHIEVEMENTS)
  }
  catch (err) {
    log('declaring the achievements failed', err)
  }
  const sent = new Map<string, number>()
  return {
    sync(s: Stats) {
      const now = standing(s)
      try {
        for (const [id, n] of Object.entries(now.progress)) {
          if (sent.get(id) !== n) {
            sent.set(id, n)
            a.progress(id, n)
          }
        }
        for (const id of now.earned) {
          if (!sent.has(id)) {
            sent.set(id, 1)
            a.unlock(id)
          }
        }
      }
      catch (err) {
        log('updating the achievements failed', err)
      }
    },
  }
}
