import type { Stats } from './achievements'
import type { Config } from './config'
import type { GameState, Move, Outcome } from './game'
import type { Board, Shape, Tile } from './model'
import type { TileRun } from './runner'
import type { PluginContext, SelectOption } from './types'
import { createTrophies, readStats } from './achievements'
import { boardCode, generateBoard, nextSeed, randomSeed, readCode } from './board'
import { buildFields, readConfig, surprise } from './config'
import { canRoll, checkTime, leftMs, newGame, nextLap, restore, settle, startClock, stopClock, takeTurn, tileDone } from './game'
import { rng } from './rng'
import { createRunner } from './runner'
import { META, shownType, tileName } from './tiles'

/**
 * The game as playhound sees it: the saved game and boards, rolling (with
 * the time the page's animation takes before the tile acts), the tile
 * runner, the Timed clock, the achievements, and the settings form, built
 * again whenever edges or clips come and go in playhound.
 */

export interface SavedBoard {
  id: string
  name: string
  code: string
  seed: number
  shape: Shape
  tiles: Tile[]
  /** The settings when it was saved: loading it puts them back. */
  settings: Record<string, unknown>
  savedAt: number
}

export type Source = 'page' | 'hud' | 'command'

export interface RollEvent {
  value: number
  /** Null for a skipped turn. */
  move: Move | null
  from: number
  source: Source
  /** How long the page's animation has: die, steps and jump. */
  dieMs: number
  stepMs: number
  jumpMs: number
}

/** `tick`: only the countdowns moved. */
export type GameEvent = { kind: 'roll', roll: RollEvent } | { kind: 'change' } | { kind: 'tick' } | { kind: 'won' } | { kind: 'lap' }

const PAGE_ID = 'phboard'

/** The die tumbles this long, the token takes this long a tile, a jump this long; shorter without animations. */
export function timing(animate: boolean, boardShown: boolean) {
  if (!animate)
    return { dieMs: 120, stepMs: boardShown ? 40 : 0, jumpMs: boardShown ? 150 : 0 }
  return { dieMs: 750, stepMs: boardShown ? 190 : 0, jumpMs: boardShown ? 650 : 0 }
}

export const moveMs = (t: { dieMs: number, stepMs: number, jumpMs: number }, m: Move | null) =>
  t.dieMs + (m ? m.steps.length * t.stepMs + (m.jump ? t.jumpMs + 150 : 0) : 0) + 250

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export async function createController(ctx: PluginContext) {
  const clipsApi = typeof ctx.library.clips === 'function' && typeof ctx.library.clipLists === 'function'
  let clipCount = 0
  let edges = readEdges()
  let state: GameState | null = null
  let stats: Stats = readStats(await ctx.storage.get('stats').catch(() => undefined))
  let saved: SavedBoard[] = []
  const listeners = new Set<(e: GameEvent) => void>()
  let settleTimer: ReturnType<typeof setTimeout> | undefined
  let backTimer: ReturnType<typeof setTimeout> | undefined
  let pending: { move: Move, source: Source } | null = null
  let destroyed = false

  /** Edges are on in playhound (API 10). Absent (an older playhound) counts as off. */
  function readEdges(): boolean {
    try {
      return ctx.session.edgeState?.()?.enabled === true
    }
    catch {
      return false
    }
  }

  const clipsOn = () => clipsApi && clipCount > 0
  const env = () => ({ edges, clips: clipsOn() })
  const cfg = (): Config => readConfig(ctx.settings.all(), env())

  function emit(e: GameEvent = { kind: 'change' }) {
    for (const fn of listeners) {
      try {
        fn(e)
      }
      catch (err) {
        ctx.log('a listener failed', err)
      }
    }
  }

  // ─── Saving ────────────────────────────────────────────────────────────────
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  function save() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      void ctx.storage.set('game', state).catch(err => ctx.log('saving the game failed', err))
    }, 250)
  }
  const trophies = createTrophies(ctx.achievements, (...a) => ctx.log(...a))
  function bumpStats(patch: Partial<Stats>) {
    stats = { ...stats, ...patch }
    trophies.sync(stats)
    void ctx.storage.set('stats', stats).catch(() => {})
  }
  function setState(s: GameState | null) {
    state = s
    save()
    emit()
  }

  /** The board took over from a video in fullscreen. */
  let wasFullscreen = false

  // ─── The tile runner ───────────────────────────────────────────────────────
  const runner = createRunner(ctx, {
    cfg,
    edgesOn: () => edges,
    clipsApi,
    changed: () => {
      syncTicker()
      emit()
    },
    toPlayer: backToFullscreen,
    ended: (run) => {
      if (state && state.phase === 'tile')
        setState(tileDone(state))
      syncTicker()
      afterTile(run)
    },
  })

  /** A tile ended on the player: back to the board after a moment, unless the user rolls from the box first. */
  function afterTile(run: TileRun) {
    clearTimeout(backTimer)
    if (!cfg().backToBoard || run.reason === 'replaced' || run.reason === 'game' || run.reason === 'panic')
      return
    if (ctx.ui.stage() !== 'player')
      return
    backTimer = setTimeout(() => {
      if (ctx.ui.stage() === 'player' && state && !pending && (state.phase === 'ready' || state.phase === 'won' || state.phase === 'timeup'))
        showBoard()
    }, 2500)
  }

  function showBoard() {
    clearTimeout(backTimer)
    // A fullscreen player would cover the page. The next video goes back to it (playhound 2.6.0).
    const full = typeof document !== 'undefined' && !!document.fullscreenElement
    wasFullscreen = ctx.player.isFullscreen?.() ?? full
    if (wasFullscreen && ctx.player.setFullscreen)
      void ctx.player.setFullscreen(false).catch(() => {})
    else if (full)
      void document.exitFullscreen().catch(() => {})
    ctx.ui.openPage()
  }

  /** The video was in fullscreen when the board came up: so is the next one. */
  function backToFullscreen() {
    if (!wasFullscreen)
      return
    wasFullscreen = false
    void ctx.player.setFullscreen?.(true).catch(() => {})
  }

  // ─── The ticker: the runner's countdown and the Timed clock ────────────────
  let ticker: ReturnType<typeof setInterval> | undefined
  function syncTicker() {
    const run = runner.current()
    const need = (run && run.status !== 'done') || (state?.runningSince ?? null) !== null
    if (need && !ticker)
      ticker = setInterval(tick, 250)
    else if (!need && ticker) {
      clearInterval(ticker)
      ticker = undefined
    }
  }
  function tick() {
    runner.tick()
    if (state && state.limitMs !== null) {
      const checked = checkTime(state, Date.now())
      if (checked !== state) {
        runner.end('timeup')
        bumpStats({ bestTimed: Math.max(stats.bestTimed, Math.max(0, checked.progress)) })
        setState(checked)
        clearTimeout(settleTimer)
        pending = null
        syncTicker()
        return
      }
    }
    emit({ kind: 'tick' })
  }

  // ─── Boards ────────────────────────────────────────────────────────────────
  function makeBoard(seed: number, shape: Shape): { board: Board, code: string } {
    const c = cfg()
    const board = generateBoard(seed, shape, c.weights)
    return { board, code: boardCode(board.seed, board.shape) }
  }

  function start(board: Board, code: string) {
    clearTimeout(settleTimer)
    clearTimeout(backTimer)
    pending = null
    runner.end('game')
    runner.clear()
    const c = cfg()
    setState(newGame(board, code, c.mode, { now: Date.now(), timedMin: c.timedMin }))
    syncTicker()
  }

  /** A new random board from the settings, or the board a code describes (the tiles from the settings). */
  function newBoard(opts: { seed?: number, shape?: Shape } = {}): string {
    const { board, code } = makeBoard(opts.seed ?? randomSeed(), opts.shape ?? cfg().shape)
    start(board, code)
    return code
  }

  function fromCode(text: string): string | null {
    const read = readCode(text)
    if (!read)
      return null
    return newBoard(read)
  }

  /** The same board again from the start, tiles and all. */
  function restart() {
    if (state)
      start(state.board, state.code)
  }

  // ─── Rolling ───────────────────────────────────────────────────────────────
  function roll(source: Source): RollEvent | null {
    if (!state || !canRoll(state) || pending || destroyed)
      return null
    if (ctx.safety.panicked()) {
      ctx.ui.toast('Panic is on', { detail: 'Lift it (Esc) to play on.' })
      return null
    }
    clearTimeout(backTimer)
    runner.clear()
    const c = cfg()
    const value = 1 + Math.floor(Math.random() * c.dieMax)
    const from = state.pos
    let s = startClock(state, Date.now())
    const turn = takeTurn(s, value, c.exactFinish)
    s = turn.state
    const animate = c.animation && !reducedMotion()
    const boardShown = ctx.ui.stage() === `plugin:${PAGE_ID}`
    const t = timing(animate, boardShown && source !== 'hud')
    const ev: RollEvent = { value, move: turn.move, from, source, ...t }
    if (turn.move) {
      bumpStats({ rolls: stats.rolls + 1, bestAhead: Math.max(stats.bestAhead, s.bestAhead), bestBack: Math.max(stats.bestBack, s.bestBack) })
      pending = { move: turn.move, source }
    }
    setState(s)
    syncTicker()
    emit({ kind: 'roll', roll: ev })
    if (turn.move) {
      const m = turn.move
      settleTimer = setTimeout(() => land(m), moveMs(t, m))
    }
    return ev
  }

  function land(m: Move) {
    pending = null
    if (!state || state.phase !== 'moving')
      return
    const c = cfg()
    const { state: s, outcome } = settle(state, m, { dieMax: c.dieMax, exact: c.exactFinish })
    after(s, outcome, c)
  }

  function after(s: GameState, outcome: Outcome, c: Config) {
    if (outcome.kind === 'won') {
      const st = stopClock(s, Date.now())
      bumpStats({
        wins: stats.wins + 1,
        longestWin: Math.max(stats.longestWin, st.board.tiles.length),
        perfectWins: stats.perfectWins + (c.exactFinish && st.bounces === 0 ? 1 : 0),
        tinyDieWins: stats.tinyDieWins + (c.dieMax <= 2 ? 1 : 0),
      })
      setState(st)
      syncTicker()
      emit({ kind: 'won' })
      return
    }
    if (outcome.kind === 'lap') {
      const { board, code } = makeBoard(nextSeed(s.board.seed, s.laps), c.shape)
      const lapped = nextLap(s, board, code)
      if (lapped.mode === 'endless')
        bumpStats({ bestLaps: Math.max(stats.bestLaps, lapped.laps) })
      setState(lapped)
      emit({ kind: 'lap' })
      timedProgress()
      return
    }
    setState(s)
    timedProgress()
    if (outcome.kind === 'tile') {
      if (ctx.safety.panicked()) {
        setState(tileDone(s))
        return
      }
      void runner.start(s.board, outcome.index)
    }
  }

  function timedProgress() {
    if (state?.mode === 'timed' && state.progress > stats.bestTimed)
      bumpStats({ bestTimed: state.progress })
  }

  /** Skip the rest of the tile that's running (Next), or forget the one that ended. */
  function next() {
    const run = runner.current()
    if (run && run.status !== 'done')
      runner.end('next')
  }

  // ─── The Timed clock ───────────────────────────────────────────────────────
  function pause() {
    if (state && state.runningSince !== null) {
      setState(stopClock(state, Date.now()))
      syncTicker()
    }
  }
  function resume() {
    if (state && state.limitMs !== null && state.runningSince === null && state.phase !== 'won' && state.phase !== 'timeup' && state.turns > 0) {
      setState(startClock(state, Date.now()))
      syncTicker()
    }
  }

  // ─── Saved boards ──────────────────────────────────────────────────────────
  function readSaved(raw: unknown): SavedBoard[] {
    if (!Array.isArray(raw))
      return []
    return raw.filter((b): b is SavedBoard => !!b && typeof b === 'object' && typeof b.id === 'string' && Array.isArray(b.tiles) && b.tiles.length >= 3)
  }
  saved = readSaved(await ctx.storage.get('boards').catch(() => undefined))
  function storeSaved() {
    void ctx.storage.set('boards', saved).catch(err => ctx.log('saving the boards failed', err))
    emit()
  }
  function saveBoard(name: string): SavedBoard | null {
    if (!state)
      return null
    const settings = { ...ctx.settings.all() }
    delete settings.surprise
    const b: SavedBoard = {
      id: `b${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      name: name.trim().slice(0, 60) || `Board ${state.code}`,
      code: state.code,
      seed: state.board.seed,
      shape: state.board.shape,
      tiles: state.board.tiles,
      settings,
      savedAt: Date.now(),
    }
    saved = [b, ...saved].slice(0, 50)
    storeSaved()
    return b
  }
  function loadSaved(id: string): boolean {
    const b = saved.find(x => x.id === id)
    if (!b)
      return false
    // Its settings come back, except whether Edge tiles are on: that stays the user's own call.
    for (const [k, v] of Object.entries(b.settings)) {
      if (k !== 't_edge' && k !== 'surprise')
        ctx.settings.set(k, v)
    }
    start({ seed: b.seed, shape: b.shape, tiles: b.tiles.map(t => ({ ...t })) }, b.code)
    return true
  }
  function deleteSaved(id: string) {
    saved = saved.filter(x => x.id !== id)
    storeSaved()
  }

  // ─── Surprise me ───────────────────────────────────────────────────────────
  function surpriseMe(): string {
    const patch = surprise(rng(randomSeed() ^ Date.now()), { clips: clipsOn() })
    for (const [k, v] of Object.entries(patch))
      ctx.settings.set(k, v)
    return newBoard()
  }

  // ─── The settings form, for what playhound has now ─────────────────────────
  async function playlistOptions(): Promise<SelectOption[]> {
    const names = new Set<string>()
    for (const v of await ctx.library.list())
      for (const p of v.playlists ?? []) names.add(p)
    return [{ value: '', label: 'Any' }, ...[...names].sort((a, b) => a.localeCompare(b)).map(n => ({ value: n, label: n }))]
  }
  async function clipListOptions(): Promise<SelectOption[]> {
    const lists = clipsApi ? await ctx.library.clipLists() : []
    return [{ value: '', label: 'Any clip' }, ...lists.map(l => ({ value: l.id, label: `${l.name} (${l.clipIds.length})` }))]
  }
  function registerFields() {
    ctx.ui.settings(buildFields({
      ...env(),
      playlists: playlistOptions,
      clipLists: clipListOptions,
      surprise: () => `New board ${surpriseMe()}: open Board game to play it.`,
    }))
  }

  /** Clip list names, for the cards. */
  let clipListNames = new Map<string, string>()
  async function readClips() {
    if (!clipsApi)
      return
    try {
      const [clips, lists] = await Promise.all([ctx.library.clips(), ctx.library.clipLists()])
      const had = clipsOn()
      clipCount = clips?.length ?? 0
      clipListNames = new Map((lists ?? []).map(l => [l.id, l.name]))
      if (had !== clipsOn())
        registerFields()
      emit()
    }
    catch (err) {
      ctx.log('reading the clips failed', err)
    }
  }
  await readClips()
  const offClips = clipsApi && typeof ctx.library.onClipsChange === 'function' ? ctx.library.onClipsChange(() => void readClips()) : () => {}
  registerFields()

  // Edges can be switched on and off in playhound while the plugin runs: look now and then.
  const edgePoll = setInterval(() => {
    const now = readEdges()
    if (now === edges)
      return
    edges = now
    registerFields()
    if (!now) {
      const run = runner.current()
      if (run && run.type === 'edge' && run.status !== 'done')
        runner.end('quiet')
    }
    emit()
  }, 1500)

  // Ask playhound to analyse scripts in the background, for the pool's intensity filter.
  setTimeout(() => {
    if (destroyed || cfg().pool.intensity === 'any')
      return
    void ctx.library.list().then(vs => ctx.library.analyse(vs.filter(v => v.hasScript && !v.intensity).map(v => v.id))).catch(() => {})
  }, 4000)

  // Panic: the clock stops; the runner ends its tile by itself.
  const offPanic = ctx.safety.onPanic(() => {
    pause()
  })

  // ─── Start: the saved game, or a fresh board ───────────────────────────────
  state = restore(await ctx.storage.get('game').catch(() => undefined), Date.now())
  if (!state)
    newBoard()
  trophies.sync(stats)

  return {
    state: () => state,
    /** The tile being played. An Edge tile reads as Rest while edges are off, with nothing said about them. */
    run: (): TileRun | null => {
      const r = runner.current()
      return r && r.type === 'edge' && !edges ? { ...r, type: 'rest', title: tileName('rest', cfg()), extra: null } : r
    },
    lastVideo: () => runner.lastVideo(),
    leftMs: () => runner.leftMs(),
    timeLeftMs: () => (state ? leftMs(state, Date.now()) : null),
    cfg,
    edgesOn: () => edges,
    clipsOn,
    clipListName: (id: string) => clipListNames.get(id) ?? null,
    stats: () => stats,
    saved: () => saved,
    pending: () => pending,
    subscribe(fn: (e: GameEvent) => void) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    roll,
    next,
    newBoard,
    fromCode,
    restart,
    pause,
    resume,
    saveBoard,
    loadSaved,
    deleteSaved,
    surpriseMe,
    showBoard,
    /** The name a tile goes by on the board now. */
    tileLabel(index: number): string {
      if (!state)
        return ''
      const t = shownType(state.board.tiles[index], index, edges)
      return t === 'edge' ? tileName(t, cfg()) : META[t].name
    },
    dispose() {
      destroyed = true
      clearTimeout(settleTimer)
      clearTimeout(backTimer)
      clearTimeout(saveTimer)
      clearInterval(edgePoll)
      clearInterval(ticker)
      runner.dispose()
      offClips()
      offPanic()
      if (state)
        void ctx.storage.set('game', stopClock(state, Date.now())).catch(() => {})
    },
  }
}

export type Controller = Awaited<ReturnType<typeof createController>>
