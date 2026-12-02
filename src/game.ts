import type { Board, Mode } from './model'
import { landing } from './board'

/**
 * The rules, as plain functions over a saved game: rolling, moving with the
 * finish's bounce, jumps, Roll again, Skip a turn, laps and the clock. What
 * a tile does in playhound is src/runner's; this only says which tile it is.
 */

export type Phase = 'ready' | 'moving' | 'tile' | 'won' | 'timeup'

export interface GameState {
  v: 1
  board: Board
  /** The board's code when it was made (the code of a lap's board is its own). */
  code: string
  mode: Mode
  /** The tile the token is on. */
  pos: number
  /** Turns taken; a Roll again doesn't count as one. */
  turns: number
  /** Rolls of the die, every one. */
  rolls: number
  /** Boards finished in Endless and Timed. */
  laps: number
  /** Tiles moved forward over the whole game, laps included: Timed's score. */
  progress: number
  /** The next roll is a free one (Roll again). */
  bonus: boolean
  /** The next turn is skipped. */
  skipNext: boolean
  phase: Phase
  lastRoll: number | null
  /** Rolls that went past the finish and bounced back, this game. */
  bounces: number
  /** What happened last, in a few words, for the page and the box over the video. */
  note: string | null
  /** The die and the finish rule the game started with; they follow the settings after. */
  startedAt: number
  /** Timed: ms played so far, and since when the clock runs (null while it doesn't). */
  usedMs: number
  runningSince: number | null
  limitMs: number | null
  /** The longest jump ahead and back taken this game, in tiles. */
  bestAhead: number
  bestBack: number
  /** The die's top face at the win, for the achievements. */
  dieMaxAtWin: number | null
  exactAtWin: boolean
}

export interface Move {
  from: number
  roll: number
  /** Every tile the token passes, in order, the bounce included; ends where it lands. */
  steps: number[]
  landed: number
  bounced: boolean
  jump: { from: number, to: number } | null
  /** Where it ends up, after any jump. */
  to: number
}

/** Moving `roll` tiles from `from`. A jump's target doesn't act: the token just moves there. */
export function move(board: Board, from: number, roll: number, exact: boolean): Move {
  const last = board.tiles.length - 1
  const steps: number[] = []
  let pos = from
  let dir = 1
  let bounced = false
  for (let k = 0; k < roll; k++) {
    if (pos >= last) {
      if (!exact)
        break
      dir = -1
      bounced = true
    }
    pos += dir
    steps.push(pos)
  }
  const landed = steps.length ? steps[steps.length - 1] : from
  // The same place landing() works out; the steps are for drawing.
  if (landed !== Math.max(0, landing(last, from, roll, exact)))
    throw new Error('move: steps and landing disagree')
  const t = board.tiles[landed]
  const jump = t.type === 'jump' && typeof t.to === 'number' ? { from: landed, to: t.to } : null
  return { from, roll, steps, landed, bounced, jump, to: jump ? jump.to : landed }
}

export function newGame(board: Board, code: string, mode: Mode, opts: { now: number, timedMin: number }): GameState {
  return {
    v: 1,
    board,
    code,
    mode,
    pos: 0,
    turns: 0,
    rolls: 0,
    laps: 0,
    progress: 0,
    bonus: false,
    skipNext: false,
    phase: 'ready',
    lastRoll: null,
    bounces: 0,
    note: null,
    startedAt: opts.now,
    usedMs: 0,
    runningSince: null,
    limitMs: mode === 'timed' ? opts.timedMin * 60_000 : null,
    bestAhead: 0,
    bestBack: 0,
    dieMaxAtWin: null,
    exactAtWin: false,
  }
}

/** What landing did, for the controller to act on. */
export type Outcome
  = | { kind: 'skipped' }
    | { kind: 'tile', index: number }
    | { kind: 'again' }
    | { kind: 'skip' }
    | { kind: 'jumped', from: number, to: number }
    | { kind: 'won' }
    | { kind: 'lap' }

/** A roll is possible: the game is waiting for one, and in Timed the time isn't up. */
export const canRoll = (s: GameState) => s.phase === 'ready'

/**
 * Take a turn with the die showing `roll`. A skipped turn uses the turn up
 * and moves nothing (`move` null). Otherwise the token moves (phase
 * 'moving') and settle() says what the tile does once it has got there.
 */
export function takeTurn(s: GameState, roll: number, exact: boolean): { state: GameState, move: Move | null } {
  if (!canRoll(s))
    return { state: s, move: null }
  if (s.skipNext) {
    return { state: { ...s, skipNext: false, bonus: false, turns: s.turns + 1, note: 'Turn skipped' }, move: null }
  }
  const m = move(s.board, s.pos, roll, exact)
  const forward = Math.max(0, m.to - s.pos)
  const backward = Math.max(0, s.pos - m.to)
  return {
    state: {
      ...s,
      pos: m.to,
      turns: s.bonus ? s.turns : s.turns + 1,
      rolls: s.rolls + 1,
      bonus: false,
      lastRoll: roll,
      bounces: s.bounces + (m.bounced ? 1 : 0),
      progress: s.progress + forward - backward,
      bestAhead: m.jump && m.jump.to > m.jump.from ? Math.max(s.bestAhead, m.jump.to - m.jump.from) : s.bestAhead,
      bestBack: m.jump && m.jump.to < m.jump.from ? Math.max(s.bestBack, m.jump.from - m.jump.to) : s.bestBack,
      phase: 'moving',
      note: null,
    },
    move: m,
  }
}

/** The token has arrived: what its tile does. Classic wins at the finish; Endless and Timed lap. */
export function settle(s: GameState, m: Move, opts: { dieMax: number, exact: boolean }): { state: GameState, outcome: Outcome } {
  const last = s.board.tiles.length - 1
  if (m.to === last) {
    if (s.mode === 'classic')
      return { state: { ...s, phase: 'won', note: 'Finished!', dieMaxAtWin: opts.dieMax, exactAtWin: opts.exact }, outcome: { kind: 'won' } }
    return { state: { ...s, phase: 'ready', note: null }, outcome: { kind: 'lap' } }
  }
  if (m.jump) {
    const ahead = m.jump.to > m.jump.from
    return { state: { ...s, phase: 'ready', note: ahead ? `Jumped ahead to tile ${m.jump.to}` : `Sent back to tile ${m.jump.to}` }, outcome: { kind: 'jumped', ...m.jump } }
  }
  const t = s.board.tiles[m.to].type
  if (t === 'again')
    return { state: { ...s, phase: 'ready', bonus: true, note: 'Roll again' }, outcome: { kind: 'again' } }
  if (t === 'skip')
    return { state: { ...s, phase: 'ready', skipNext: true, note: 'Your next turn is skipped' }, outcome: { kind: 'skip' } }
  if (t === 'start' || t === 'finish')
    return { state: { ...s, phase: 'ready' }, outcome: { kind: 'jumped', from: m.to, to: m.to } }
  return { state: { ...s, phase: 'tile', note: null }, outcome: { kind: 'tile', index: m.to } }
}

/** A lap's new board: the token back at the start, the lap counted. */
export function nextLap(s: GameState, board: Board, code: string): GameState {
  return { ...s, board, code, pos: 0, laps: s.laps + 1, phase: 'ready', note: `Lap ${s.laps + 2}: a new board` }
}

/** The tile has done its thing (or was cut short): roll when ready. */
export const tileDone = (s: GameState): GameState => (s.phase === 'tile' ? { ...s, phase: 'ready' } : s)

// ─── The clock (Timed) ───────────────────────────────────────────────────────

/** Ms used so far, the running stretch included. */
export const usedMs = (s: GameState, now: number) => s.usedMs + (s.runningSince !== null ? Math.max(0, now - s.runningSince) : 0)

/** Ms left in Timed; null in the other modes. */
export const leftMs = (s: GameState, now: number) => (s.limitMs === null ? null : Math.max(0, s.limitMs - usedMs(s, now)))

export function startClock(s: GameState, now: number): GameState {
  if (s.limitMs === null || s.runningSince !== null || s.phase === 'won' || s.phase === 'timeup')
    return s
  return { ...s, runningSince: now }
}

export function stopClock(s: GameState, now: number): GameState {
  if (s.runningSince === null)
    return s
  return { ...s, usedMs: usedMs(s, now), runningSince: null }
}

/** Timed and out of time: the game ends where it is. */
export function checkTime(s: GameState, now: number): GameState {
  if (s.limitMs === null || s.phase === 'won' || s.phase === 'timeup')
    return s
  if (usedMs(s, now) < s.limitMs)
    return s
  return { ...stopClock(s, now), usedMs: s.limitMs, phase: 'timeup', note: 'Time\'s up' }
}

/** A saved game read back: anything mid-move or mid-tile is ready to roll again, and the clock stopped. */
export function restore(raw: unknown, now: number): GameState | null {
  if (!raw || typeof raw !== 'object')
    return null
  const s = raw as GameState
  if (s.v !== 1 || !s.board || !Array.isArray(s.board.tiles) || s.board.tiles.length < 3 || typeof s.pos !== 'number')
    return null
  const pos = Math.max(0, Math.min(s.board.tiles.length - 1, Math.round(s.pos)))
  const phase: Phase = s.phase === 'moving' || s.phase === 'tile' ? 'ready' : s.phase
  return stopClock({ ...s, pos, phase }, now)
}
