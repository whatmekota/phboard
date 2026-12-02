import type { RollEvent } from '../controller'
import type { Layout } from '../layout'
import type { Board } from '../model'
import type { ShownType } from '../tiles'
import { META } from '../tiles'
import { h, s } from './dom'

/**
 * The board, drawn in SVG: a road along the winding path, a tile on each
 * cell in its type's colour with its icon and number, arrows for the jumps
 * (green ahead, dashed orange back) and the player's token, which hops tile
 * by tile and glides along a jump's arrow.
 */

const C = 100
const PAD = 14
const TILE = 74

export interface BoardScene {
  board: Board
  layout: Layout
  pos: number
  picked: number | null
  /** Each tile's type as shown now (Edge reads as Rest while edges are off). */
  shown: (i: number) => ShownType
  /** Each tile's tooltip. */
  tip: (i: number) => string
}

let uid = 0

export function createBoardView(onPick: (index: number) => void) {
  const id = `phboard${++uid}`
  const svg = s('svg', { 'class': 'phboard-board', 'role': 'img', 'aria-label': 'The board' })
  const el = h('div', { class: 'phboard-board-wrap' })
  el.append(svg)
  let scene: BoardScene | null = null
  let tokenAt = 0
  let animating = false
  const timers: ReturnType<typeof setTimeout>[] = []
  let raf = 0
  let token: SVGGElement | null = null
  let ring: SVGRectElement | null = null
  const tiles: SVGGElement[] = []
  const glyphs: SVGGElement[] = []
  const kinds: ShownType[] = []

  const centre = (i: number) => {
    const c = scene!.layout.cells[i]
    return { x: c.x * C + C / 2, y: c.y * C + C / 2 }
  }
  const tokenXY = (p: { x: number, y: number }) => ({ x: p.x + 24, y: p.y - 20 })

  function curve(from: number, to: number, side: number) {
    const a = centre(from)
    const b = centre(to)
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const bend = Math.max(34, len * 0.24) * side
    const p1 = { x: (a.x + b.x) / 2 - (dy / len) * bend, y: (a.y + b.y) / 2 + (dx / len) * bend }
    return { a, p1, b, len }
  }
  const at = (q: { a: { x: number, y: number }, p1: { x: number, y: number }, b: { x: number, y: number } }, t: number) => ({
    x: (1 - t) ** 2 * q.a.x + 2 * (1 - t) * t * q.p1.x + t * t * q.b.x,
    y: (1 - t) ** 2 * q.a.y + 2 * (1 - t) * t * q.p1.y + t * t * q.b.y,
  })

  function draw() {
    if (!scene)
      return
    const { board, layout } = scene
    const W = layout.cols * C
    const H = layout.rows * C
    svg.setAttribute('viewBox', `${-PAD} ${-PAD - 6} ${W + PAD * 2} ${H + PAD * 2 + 6}`)
    svg.replaceChildren()
    tiles.length = 0
    glyphs.length = 0
    kinds.length = 0
    const defs = s('defs', {},
      s('marker', { id: `${id}-ahead`, viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 4.2, markerHeight: 4.2, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0L10 5L0 10z', class: 'phboard-arrowhead-ahead' })),
      s('marker', { id: `${id}-back`, viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 4.2, markerHeight: 4.2, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0L10 5L0 10z', class: 'phboard-arrowhead-back' })),
    )
    svg.append(defs)
    // The road.
    const pts = layout.cells.slice(0, board.tiles.length).map((_, i) => centre(i))
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')
    svg.append(s('path', { 'd': d, 'class': 'phboard-road', 'stroke-width': 50 }))
    svg.append(s('path', { 'd': d, 'class': 'phboard-road-dots', 'stroke-width': 5, 'stroke-dasharray': '0 20' }))
    // The tiles.
    const tileLayer = s('g')
    board.tiles.forEach((_, i) => {
      const t = scene!.shown(i)
      kinds.push(t)
      const meta = META[t]
      const p = centre(i)
      const big = t === 'start' || t === 'finish'
      const g = s('g', { 'class': 'phboard-tile', 'transform': `translate(${p.x} ${p.y})`, 'style': `--hue: ${meta.hue}`, 'data-i': i, 'tabindex': -1 })
      if (big)
        g.setAttribute('data-big', '')
      g.append(s('title'))
      g.querySelector('title')!.textContent = scene!.tip(i)
      g.append(s('rect', { x: -TILE / 2, y: -TILE / 2, width: TILE, height: TILE, rx: 19, class: 'phboard-tile-box' }))
      g.addEventListener('click', () => onPick(i))
      tileLayer.append(g)
      tiles.push(g)
      // The icon and number go in a layer above the jump arrows, so an arrow never hides them.
      const glyph = s('g', { 'class': 'phboard-glyph', 'transform': `translate(${p.x} ${p.y})`, 'style': `--hue: ${meta.hue}` })
      if (big)
        glyph.setAttribute('data-big', '')
      const icon = s('svg', { 'x': -15, 'y': big ? -27 : -24, 'width': 30, 'height': 30, 'viewBox': '0 0 16 16', 'fill': 'none', 'stroke': 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'class': 'phboard-tile-icon' })
      icon.innerHTML = meta.icon
      glyph.append(icon)
      const label = s('text', { y: big ? 25 : 27, class: 'phboard-tile-num' })
      label.textContent = big ? meta.name : String(i)
      glyph.append(label)
      glyphs.push(glyph)
    })
    svg.append(tileLayer)
    // The jumps, over the tiles.
    const jumpLayer = s('g')
    let k = 0
    board.tiles.forEach((t, i) => {
      if (t.type !== 'jump' || typeof t.to !== 'number')
        return
      const dir = t.to > i ? 'ahead' : 'back'
      const q = curve(i, t.to, k++ % 2 ? 1 : -1)
      const t0 = Math.min(0.4, 30 / q.len)
      const t1 = Math.max(0.6, 1 - 44 / q.len)
      const a = at(q, t0)
      const b = at(q, t1)
      // The stretch of the curve between t0 and t1, as a curve of its own.
      const c1 = {
        x: (1 - t0) * (1 - t1) * q.a.x + ((1 - t0) * t1 + t0 * (1 - t1)) * q.p1.x + t0 * t1 * q.b.x,
        y: (1 - t0) * (1 - t1) * q.a.y + ((1 - t0) * t1 + t0 * (1 - t1)) * q.p1.y + t0 * t1 * q.b.y,
      }
      const path = `M${a.x} ${a.y} Q${c1.x} ${c1.y} ${b.x} ${b.y}`
      jumpLayer.append(s('path', { d: path, class: 'phboard-jump-halo' }))
      jumpLayer.append(s('path', { 'd': path, 'class': 'phboard-jump', 'data-dir': dir, 'marker-end': `url(#${id}-${dir})` }))
    })
    svg.append(jumpLayer)
    svg.append(s('g', {}, ...glyphs))
    // Where the token is: a ring, and the token.
    ring = s('rect', { x: -TILE / 2 - 4, y: -TILE / 2 - 4, width: TILE + 8, height: TILE + 8, rx: 22, class: 'phboard-here-ring' })
    const ringG = s('g', {}, ring)
    svg.append(ringG)
    token = s('g', { class: 'phboard-token' },
      s('g', { class: 'phboard-token-body' },
        s('ellipse', { cx: 0, cy: 17, rx: 15, ry: 5, class: 'phboard-token-shadow' }),
        s('path', { d: 'M-12 15 L-6 -2 L6 -2 L12 15 Z', class: 'phboard-token-base', 'stroke-linejoin': 'round' }),
        s('circle', { cx: 0, cy: -10, r: 11, class: 'phboard-token-head' }),
      ),
    )
    svg.append(token)
    placeToken(animating ? tokenAt : scene.pos, false)
    marks()
  }

  /** The tile states: where the token is, passed, picked. */
  function marks() {
    if (!scene)
      return
    const here = animating ? tokenAt : scene.pos
    tiles.forEach((g, i) => {
      g.toggleAttribute('data-here', i === here)
      g.toggleAttribute('data-past', i < here && i > 0)
      glyphs[i]?.toggleAttribute('data-past', i < here && i > 0)
      g.toggleAttribute('data-picked', i === scene!.picked && i !== here)
    })
    if (ring) {
      const p = centre(here)
      ring.parentElement!.setAttribute('transform', `translate(${p.x} ${p.y})`)
      ring.toggleAttribute('data-on', !animating)
    }
  }

  function placeToken(i: number, hop: boolean) {
    if (!token || !scene)
      return
    tokenAt = i
    const p = tokenXY(centre(Math.min(i, scene.layout.cells.length - 1)))
    token.removeAttribute('data-glide')
    token.style.transform = `translate(${p.x}px, ${p.y}px)`
    if (hop) {
      token.removeAttribute('data-hop')
      void (token as unknown as HTMLElement).getBoundingClientRect()
      token.setAttribute('data-hop', '')
    }
  }

  function stop() {
    for (const t of timers)
      clearTimeout(t)
    timers.length = 0
    cancelAnimationFrame(raf)
    animating = false
  }

  return {
    el,
    render(next: BoardScene) {
      const redraw = !scene || scene.board !== next.board || scene.layout !== next.layout
      scene = next
      if (redraw)
        draw()
      else {
        // Tooltips and types can change with the settings and edges (an Edge tile reads as Rest while edges are off).
        tiles.forEach((g, i) => {
          const t = next.shown(i)
          if (kinds[i] !== t) {
            kinds[i] = t
            g.setAttribute('style', `--hue: ${META[t].hue}`)
            glyphs[i]?.setAttribute('style', `--hue: ${META[t].hue}`)
            const icon = glyphs[i]?.querySelector('.phboard-tile-icon')
            if (icon)
              icon.innerHTML = META[t].icon
          }
          const title = g.querySelector('title')
          if (title)
            title.textContent = next.tip(i)
        })
        if (!animating)
          placeToken(next.pos, false)
        marks()
      }
    },
    /** Redraw from scratch (the type of a tile changed: Edge became Rest). */
    redraw() {
      draw()
    },
    /** Hop the token along a roll's steps and glide along its jump, in the roll's time. */
    animate(ev: RollEvent) {
      stop()
      if (!scene || !ev.move || ev.stepMs <= 0) {
        if (scene)
          placeToken(scene.pos, false)
        marks()
        return
      }
      const m = ev.move
      animating = true
      tokenAt = m.from
      placeToken(m.from, false)
      marks()
      m.steps.forEach((step, k) => {
        timers.push(setTimeout(() => {
          placeToken(step, true)
          marks()
        }, ev.dieMs + k * ev.stepMs))
      })
      const afterSteps = ev.dieMs + m.steps.length * ev.stepMs + 120
      if (m.jump && ev.jumpMs > 0) {
        const jump = m.jump
        timers.push(setTimeout(() => {
          if (!token || !scene)
            return
          const k = scene.board.tiles.slice(0, jump.from).filter(t => t.type === 'jump').length
          const q = curve(jump.from, jump.to, k % 2 ? 1 : -1)
          const t0 = performance.now()
          token.setAttribute('data-glide', '')
          const step = (now: number) => {
            const f = Math.min(1, (now - t0) / ev.jumpMs)
            const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2
            const p = tokenXY(at(q, e))
            token!.style.transform = `translate(${p.x}px, ${p.y}px)`
            if (f < 1)
              raf = requestAnimationFrame(step)
            else {
              tokenAt = jump.to
              animating = false
              placeToken(scene!.pos, false)
              marks()
            }
          }
          raf = requestAnimationFrame(step)
        }, afterSteps))
      }
      else {
        timers.push(setTimeout(() => {
          animating = false
          if (scene)
            placeToken(scene.pos, false)
          marks()
        }, afterSteps))
      }
    },
    /** At most this tall on screen (null: as wide as it can be); the board is centred in the room. */
    setMaxHeight(px: number | null) {
      svg.style.maxHeight = px === null ? '' : `${Math.round(px)}px`
    },
    /** The middle of a tile in page pixels, to scroll it into view. */
    tileRect(i: number): DOMRect | null {
      return tiles[i]?.getBoundingClientRect() ?? null
    },
    dispose() {
      stop()
    },
  }
}
