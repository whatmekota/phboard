import type { Config } from './config'
import type { Board } from './model'
import type { LibraryClip, LibraryVideo, PluginContext } from './types'
import { clipPool, pickFresh, poolOf, window } from './pool'
import { duration, tileName } from './tiles'

/**
 * What a tile does in playhound: plays a video from the pool (at another
 * speed, with the intensity moved, with edges called), plays a saved clip,
 * pauses for a rest, or shows a task, each with its countdown. A video's
 * countdown runs only while it plays. Everything the tile changed (the
 * speed, the intensity) is put back when it ends, however it ends.
 *
 * An Edge tile runs as a Rest tile while edges are off, and one that is
 * running ends quietly if edges are switched off meanwhile.
 */

export type RunType = 'video' | 'clip' | 'speed' | 'intensity' | 'edge' | 'rest' | 'task'
export type EndReason = 'time' | 'ended' | 'next' | 'replaced' | 'panic' | 'failed' | 'quiet' | 'game' | 'timeup'

export interface TileRun {
  index: number
  type: RunType
  /** "Video", "Speed ×1.25", "Rest". */
  title: string
  /** What it drew: the video's title, the task, the clip's label. */
  detail: string
  /** A line more: "Intensity 60% → 85%", "From 2:10". */
  extra: string | null
  videoId: string | null
  /** Null: until the video ends. */
  totalMs: number | null
  elapsedMs: number
  status: 'loading' | 'running' | 'done'
  reason: EndReason | null
  endedAt: number | null
  playsVideo: boolean
}

/** How long to wait for a video to load before giving up on the tile. */
const READY_TIMEOUT_MS = 20_000

const baseName = (id: string) => id.split(/[\\/]/).pop() ?? id
export const sameVideo = (id: string, title: string | null) => !!title && (title === id || baseName(id) === title)

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const times = (f: number) => `×${Math.round(f * 100) / 100}`

export interface RunnerDeps {
  cfg: () => Config
  edgesOn: () => boolean
  clipsApi: boolean
  changed: () => void
  /** The tile's video took the stage from the board. */
  toPlayer: () => void
  /** A tile ended (any reason): the game goes on. */
  ended: (run: TileRun) => void
}

export function createRunner(ctx: PluginContext, deps: RunnerDeps) {
  let run: TileRun | null = null
  /** The last video a tile played: the box over the video shows while it's the one loaded. */
  let lastVideo: string | null = null
  let token = 0
  let lastTick = 0
  /** Recent picks, so the same video, clip or task doesn't come straight back. */
  const recentVideos: string[] = []
  const recentClips: string[] = []
  const recentTasks: string[] = []
  // What the tile changed, to put back.
  let rate: { before: number, ours: number } | null = null
  let movedKnob = false
  let clipEnd: number | null = null
  let edges: { total: number, done: number, nextAt: number, waiting: boolean } | null = null

  const remember = (list: string[], id: string, keep: number) => {
    list.push(id)
    while (list.length > keep)
      list.shift()
  }

  function toast(text: string, detail?: string, tone?: 'info' | 'error') {
    try {
      ctx.ui.toast(text, { detail, tone })
    }
    catch {}
  }

  function playing(): boolean {
    try {
      return ctx.player.state().playing
    }
    catch {
      return false
    }
  }

  function pausePlayback() {
    if (playing())
      ctx.playback.pause()
  }

  function whenReady(id: string, my: number): Promise<boolean> {
    const ready = () => {
      const s = ctx.player.state()
      return sameVideo(id, s.title) && s.duration > 0
    }
    if (ready())
      return Promise.resolve(true)
    return new Promise((resolve) => {
      const started = Date.now()
      const timer = setInterval(check, 200)
      const off = ctx.player.onChange(check)
      function check() {
        const ok = ready()
        if (ok || my !== token || Date.now() - started > READY_TIMEOUT_MS) {
          clearInterval(timer)
          off()
          resolve(ok && my === token)
        }
      }
    })
  }

  /** Put back what the tile changed. */
  function undo() {
    if (rate) {
      try {
        if (Math.abs(ctx.player.state().rate - rate.ours) < 0.01)
          ctx.player.setRate(rate.before)
      }
      catch {}
      rate = null
    }
    if (movedKnob) {
      try {
        ctx.session.intensity.restore()
      }
      catch {}
      movedKnob = false
    }
    clipEnd = null
    edges = null
  }

  function end(reason: EndReason) {
    if (!run || run.status === 'done')
      return
    token++
    const was = run
    const ours = was.videoId && sameVideo(was.videoId, ctx.player.state().title)
    undo()
    if (was.playsVideo && ours && reason !== 'replaced' && reason !== 'game')
      pausePlayback()
    was.status = 'done'
    was.reason = reason
    was.endedAt = Date.now()
    deps.changed()
    deps.ended(was)
  }

  async function pickVideo(cfg: Config): Promise<LibraryVideo | null> {
    const all = await ctx.library.list()
    const { videos, widened } = poolOf(all, cfg.pool)
    const v = pickFresh(videos, x => x.id, recentVideos)
    if (v && widened)
      toast('Nothing matched the video pool', 'This tile picked from your whole library. Check the pool in the plugin\'s settings.')
    return v
  }

  async function pickClip(cfg: Config): Promise<LibraryClip | null> {
    if (!deps.clipsApi)
      return null
    try {
      const [clips, lists, videos] = await Promise.all([ctx.library.clips(), ctx.library.clipLists(), ctx.library.list()])
      const pool = clipPool(clips ?? [], lists ?? [], cfg.clipList, new Set(videos.map(v => v.id)))
      return pickFresh(pool, c => c.id, recentClips)
    }
    catch (err) {
      ctx.log('reading the clips failed', err)
      return null
    }
  }

  function startTimer(type: 'rest' | 'task', index: number, cfg: Config) {
    let detail = 'Take a breather.'
    let seconds = cfg.rest.seconds
    if (type === 'task') {
      const task = pickFresh(cfg.task.list, t => t, recentTasks)
      detail = task ?? 'Your task list is empty: add some in the plugin\'s settings.'
      if (task)
        remember(recentTasks, task, Math.min(4, Math.floor(cfg.task.list.length / 2)))
      seconds = cfg.task.seconds
    }
    pausePlayback()
    run = {
      index,
      type,
      title: type === 'task' ? 'Task' : 'Rest',
      detail,
      extra: null,
      videoId: null,
      totalMs: seconds * 1000,
      elapsedMs: 0,
      status: 'running',
      reason: null,
      endedAt: null,
      playsVideo: false,
    }
    lastTick = Date.now()
    deps.changed()
  }

  /** Start tile `index` of `board`: what it does depends on its type and the settings now. */
  async function start(board: Board, index: number): Promise<void> {
    end('game')
    const cfg = deps.cfg()
    const tile = board.tiles[index]
    let type = tile.type as RunType
    if (type === 'edge' && !deps.edgesOn())
      type = 'rest'
    if (type === 'rest' || type === 'task') {
      startTimer(type, index, cfg)
      return
    }
    const my = ++token
    let clip: LibraryClip | null = null
    if (type === 'clip') {
      clip = await pickClip(cfg)
      if (my !== token)
        return
      // No clip to play (none saved, or their videos gone): a video tile instead.
      if (!clip)
        type = 'video'
    }
    let videoId: string
    let title: string
    let start = 0
    let totalMs: number | null
    let extra: string | null = null
    if (clip) {
      videoId = clip.videoId
      title = clip.label || baseName(clip.videoId)
      start = clip.start
      totalMs = Math.max(1, clip.end - clip.start) * 1000
      remember(recentClips, clip.id, 3)
    }
    else {
      const v = await pickVideo(cfg)
      if (my !== token)
        return
      if (!v) {
        toast('No videos to play', 'Open your library in playhound first. This tile is skipped.', 'error')
        run = { index, type, title: tileName(type, cfg), detail: 'No videos to play', extra: null, videoId: null, totalMs: 0, elapsedMs: 0, status: 'loading', reason: null, endedAt: null, playsVideo: true }
        end('failed')
        return
      }
      videoId = v.id
      title = v.title
      remember(recentVideos, v.id, 6)
      if (cfg.video.untilEnd) {
        totalMs = null
      }
      else {
        const want = Math.round(rand(cfg.video.minS, cfg.video.maxS) / 5) * 5
        let d = v.durationS
        if (!d && cfg.video.startAt === 'random') {
          try {
            d = (await ctx.library.media(v.id))?.durationS ?? null
          }
          catch {}
          if (my !== token)
            return
        }
        const w = window(d, want, cfg.video.startAt)
        start = w.start
        totalMs = w.seconds * 1000
      }
    }
    run = {
      index,
      type,
      title: tileName(type, cfg),
      detail: title,
      extra: start > 0 ? `From ${fmtTime(start)}` : null,
      videoId,
      totalMs,
      elapsedMs: 0,
      status: 'loading',
      reason: null,
      endedAt: null,
      playsVideo: true,
    }
    lastVideo = videoId
    deps.changed()
    const ok = await ctx.playback.play(videoId)
    if (my !== token)
      return
    if (!ok) {
      toast('That video isn\'t in the library any more', title, 'error')
      end('failed')
      return
    }
    if (cfg.toPlayer && ctx.ui.stage() !== 'player') {
      ctx.ui.showStage('player')
      deps.toPlayer()
    }
    if (!await whenReady(videoId, my)) {
      if (my === token) {
        toast('The video didn\'t load', title, 'error')
        end('failed')
      }
      return
    }
    if (ctx.safety.panicked()) {
      end('panic')
      return
    }
    if (start > 0)
      ctx.player.seek(start)
    if (clip) {
      clipEnd = clip.end
    }
    if (type === 'speed') {
      let f = Math.round(rand(cfg.speed.min, cfg.speed.max) * 20) / 20
      // Too close to normal to notice: the nearer end of the range instead.
      if (Math.abs(f - 1) < 0.08)
        f = cfg.speed.max - 1 >= 1 - cfg.speed.min ? cfg.speed.max : cfg.speed.min
      const before = ctx.player.state().rate || 1
      const ours = Math.round(Math.min(4, Math.max(0.25, before * f)) * 100) / 100
      rate = { before, ours }
      ctx.player.setRate(ours)
      run.title = `Speed ${times(f)}`
    }
    if (type === 'intensity') {
      const cur = ctx.session.intensity.get()
      const max = ctx.session.intensity.max()
      const up = cfg.intensity.dir === 'up' || (cfg.intensity.dir === 'either' && Math.random() < 0.5)
      const target = up ? Math.min(cur + cfg.intensity.amount, max) : Math.max(0.1, cur - cfg.intensity.amount)
      const pct = (f: number) => `${Math.round(f * 100)}%`
      if (Math.abs(target - cur) < 0.01 || (up && target < cur)) {
        run.title = 'Intensity'
        run.extra = up ? `Already as high as plugins may set it (${pct(cur)})` : `Already as low as it goes (${pct(cur)})`
      }
      else {
        const to = ctx.session.intensity.set(target)
        movedKnob = true
        run.title = up ? 'Intensity up' : 'Intensity down'
        run.extra = `Intensity ${pct(cur)} → ${pct(to)}`
      }
    }
    if (type === 'edge') {
      const n = cfg.edge.min + Math.floor(Math.random() * (cfg.edge.max - cfg.edge.min + 1))
      const first = Math.min(20_000, (totalMs ?? 80_000) / 4)
      edges = { total: n, done: 0, nextAt: first, waiting: false }
      run.title = `Edge ×${n}`
      run.extra = `${n} to go`
    }
    run.status = 'running'
    lastTick = Date.now()
    deps.changed()
  }

  /** Every quarter second or so, from the controller. */
  function tick() {
    const now = Date.now()
    const dt = Math.min(2000, Math.max(0, now - lastTick))
    lastTick = now
    if (!run || run.status !== 'running')
      return
    if (ctx.safety.panicked())
      return
    if (!run.playsVideo) {
      run.elapsedMs += dt
      if (run.totalMs !== null && run.elapsedMs >= run.totalMs)
        end('time')
      return
    }
    const s = ctx.player.state()
    if (!run.videoId || !sameVideo(run.videoId, s.title)) {
      end('replaced')
      return
    }
    if (s.playing)
      run.elapsedMs += dt
    if (clipEnd !== null && ctx.player.clock() >= clipEnd - 0.12) {
      end('time')
      return
    }
    if (edges) {
      if (!deps.edgesOn()) {
        // Edges went off: the tile ends here, without a word about them.
        end('quiet')
        return
      }
      const phase = ctx.session.edgeState().phase
      if (edges.waiting) {
        if (phase === 'idle') {
          edges.waiting = false
          edges.nextAt = run.elapsedMs + cfg().edge.gapS * 1000
          if (edges.done >= edges.total && run.totalMs !== null)
            run.totalMs = Math.max(run.totalMs, run.elapsedMs + 8000)
        }
      }
      else if (edges.done < edges.total && run.elapsedMs >= edges.nextAt && phase === 'idle' && s.playing) {
        ctx.session.edge()
        edges.done++
        edges.waiting = true
        const left = edges.total - edges.done
        run.extra = left ? `${left} to go` : 'That was the last'
        deps.changed()
      }
      // Not done with them yet: the countdown waits at its last seconds.
      if (run.totalMs !== null && (edges.done < edges.total || edges.waiting))
        run.totalMs = Math.max(run.totalMs, run.elapsedMs + 5000)
    }
    if (run.totalMs !== null && run.elapsedMs >= run.totalMs)
      end('time')
  }
  const cfg = deps.cfg

  const offs = [
    ctx.playback.onEnded((id) => {
      if (run && run.status === 'running' && run.videoId && (id === null || sameVideo(run.videoId, id)))
        end('ended')
    }),
    ctx.safety.onPanic(() => end('panic')),
  ]

  return {
    start,
    end,
    tick,
    current: () => run,
    lastVideo: () => lastVideo,
    /** The finished tile, forgotten (a new roll, a new game). */
    clear() {
      if (run?.status === 'done')
        run = null
    },
    /** Ms left on the countdown; null for until-the-end. */
    leftMs(): number | null {
      if (!run || run.totalMs === null)
        return null
      return Math.max(0, run.totalMs - run.elapsedMs)
    },
    describeLeft(): string {
      const l = run && run.totalMs !== null ? Math.max(0, run.totalMs - run.elapsedMs) : null
      return l === null ? 'to the end' : duration(Math.ceil(l / 1000))
    },
    dispose() {
      end('game')
      for (const off of offs)
        off()
    },
  }
}

export type Runner = ReturnType<typeof createRunner>
