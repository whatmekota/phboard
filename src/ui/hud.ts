import type { Controller, GameEvent } from '../controller'
import type { ShownType } from '../tiles'
import type { PluginContext } from '../types'
import { canRoll } from '../game'
import { sameVideo } from '../runner'
import { iconSvg, META } from '../tiles'
import { createDie } from './die'
import { clock, h, markup } from './dom'

/** The fade out, ms (style.ts has the same), and a little over. */
const HIDE_MS = 280

/**
 * The small box over the video while a tile's video is loaded: the tile,
 * what it drew, the time left and Next; once it's over, Roll (the die
 * tumbles right there) and Board. Rest and task tiles rolled from here run
 * here too, over the paused video. It hides when another video plays.
 */
export function mountHud(ctx: PluginContext, ctl: Controller, rollKey: () => string | null) {
  return (el: HTMLElement) => {
    const box = h('div', { 'class': 'phboard-hud', 'hidden': true, 'aria-live': 'polite' })
    el.append(box)
    const die = createDie('sm')
    /** A roll from here: the die shows until the token has landed. */
    let rollingUntil = 0
    let rollNote = ''
    let key = ''
    let timeEl: HTMLElement | null = null
    let barEl: HTMLElement | null = null
    let hideTimer: ReturnType<typeof setTimeout> | undefined
    let shown = false
    let goneTimer: ReturnType<typeof setTimeout> | undefined

    /**
     * In or out. The box is out of the tree while hidden (nothing over the
     * video); a class on top of that carries the fade and the small slide,
     * which a bare `hidden` never played.
     */
    function show(on: boolean) {
      if (on === shown)
        return
      shown = on
      clearTimeout(goneTimer)
      if (on) {
        box.hidden = false
        // The starting look has to be seen once before the class changes it.
        void box.offsetWidth
        box.classList.add('phboard-hud-on')
      }
      else {
        box.classList.remove('phboard-hud-on')
        goneTimer = setTimeout(() => {
          box.hidden = true
        }, HIDE_MS)
      }
    }

    function visible(): boolean {
      if (!ctl.cfg().hud || !ctl.state())
        return false
      const last = ctl.lastVideo()
      return !!last && sameVideo(last, ctx.player.state().title)
    }

    function badge(t: ShownType) {
      const b = h('span', { class: 'phboard-badge' })
      b.style.setProperty('--hue', META[t].hue)
      b.append(markup(iconSvg(t, 15)))
      return b
    }

    function button(text: string, onclick: () => void, go = false, disabled = false) {
      return h('button', { type: 'button', class: go ? 'phboard-hud-go' : '', disabled, onclick }, text)
    }

    function draw(full = false) {
      const st = ctl.state()
      if (!visible() || !st) {
        show(false)
        key = ''
        return
      }
      const run = ctl.run()
      const live = run && run.status !== 'done'
      const rolling = Date.now() < rollingUntil
      const k = `${st.phase}|${st.pos}|${st.note}|${rolling}|${rollNote}|${run ? `${run.index}${run.status}${run.title}${run.extra}` : ''}|${ctl.edgesOn()}|${st.skipNext}|${st.bonus}`
      if (!full && k === key) {
        if (live && timeEl)
          setTime()
        return
      }
      key = k
      timeEl = null
      barEl = null
      const kids: Node[] = []
      const left = ctl.timeLeftMs()
      const clockLine = left !== null ? ` · ${clock(left)} left` : ''
      if (rolling) {
        kids.push(h('div', { class: 'phboard-hud-roll' }, die.el, h('div', { class: 'phboard-hud-titles' },
          h('span', { class: 'phboard-hud-kicker' }, `Board game${clockLine}`),
          h('span', { class: 'phboard-hud-name' }, rollNote || 'Rolling…'),
        )))
      }
      else if (live) {
        const t: ShownType = run.type === 'edge' && !ctl.edgesOn() ? 'rest' : run.type
        timeEl = h('span', { class: 'phboard-hud-time' })
        kids.push(h('div', { class: 'phboard-hud-head' }, badge(t), h('div', { class: 'phboard-hud-titles' },
          h('span', { class: 'phboard-hud-kicker' }, `Tile ${run.index}${clockLine}`),
          h('span', { class: 'phboard-hud-name' }, run.title),
        ), timeEl))
        kids.push(h('div', { class: run.type === 'task' ? 'phboard-hud-detail phboard-hud-task' : 'phboard-hud-detail' }, run.detail))
        if (run.extra)
          kids.push(h('div', { class: 'phboard-hud-detail' }, run.extra))
        barEl = h('span')
        const bar = h('div', { class: 'phboard-bar' }, barEl)
        bar.style.setProperty('--hue', META[t].hue)
        kids.push(bar)
        kids.push(h('div', { class: 'phboard-hud-actions' },
          button(run.type === 'task' ? 'Done' : 'Next', () => ctl.next()),
          button('Board', () => ctl.showBoard()),
        ))
      }
      else {
        const over = st.phase === 'won' || st.phase === 'timeup'
        const name = st.phase === 'won' ? 'You made it!' : st.phase === 'timeup' ? 'Time\'s up' : st.note ?? (run?.status === 'done' ? 'Tile done: your turn' : 'Your turn')
        const t: ShownType = over ? 'finish' : 'start'
        kids.push(h('div', { class: 'phboard-hud-head' }, badge(t), h('div', { class: 'phboard-hud-titles' },
          h('span', { class: 'phboard-hud-kicker' }, `Board game · tile ${st.pos}${clockLine}`),
          h('span', { class: 'phboard-hud-name' }, name),
        )))
        if (!over) {
          const kbd = rollKey()
          const label = st.skipNext ? 'Skip this turn' : st.bonus ? 'Roll again' : 'Roll'
          kids.push(h('div', { class: 'phboard-hud-actions' },
            button(kbd ? `${label} · ${kbd}` : label, () => roll(), true, !canRoll(st) || !!ctl.pending()),
            button('Board', () => ctl.showBoard()),
          ))
        }
        else {
          kids.push(h('div', { class: 'phboard-hud-actions' }, button('Board', () => ctl.showBoard(), true)))
        }
      }
      box.replaceChildren(...kids)
      if (live)
        setTime()
      show(true)
    }

    function setTime() {
      const run = ctl.run()
      if (!run || !timeEl || !barEl)
        return
      if (run.totalMs === null) {
        timeEl.textContent = clock(run.elapsedMs)
        barEl.style.width = '100%'
        barEl.style.opacity = '.35'
        return
      }
      timeEl.textContent = clock(Math.max(0, run.totalMs - run.elapsedMs))
      barEl.style.width = `${Math.min(100, (run.elapsedMs / Math.max(1, run.totalMs)) * 100)}%`
    }

    function roll() {
      ctl.roll('hud')
    }

    const unsub = ctl.subscribe((e: GameEvent) => {
      if (e.kind === 'roll') {
        if (!visible())
          return
        const r = e.roll
        clearTimeout(hideTimer)
        if (!r.move) {
          rollNote = 'Turn skipped'
          rollingUntil = Date.now() + 1200
          die.skip()
        }
        else {
          const st = ctl.state()
          const to = r.move.to
          const label = st ? ctl.tileLabel(to) : ''
          rollNote = 'Rolling…'
          rollingUntil = Date.now() + r.dieMs + 1100
          die.roll(r.value, ctl.cfg().dieMax, r.dieMs)
          hideTimer = setTimeout(() => {
            const last = st ? st.board.tiles.length - 1 : 0
            rollNote = `Rolled ${r.value}: ${to === last ? 'the finish' : `tile ${to}, ${label}`}`
            draw(true)
          }, r.dieMs)
        }
        draw(true)
        setTimeout(() => draw(true), Math.max(0, rollingUntil - Date.now()) + 30)
        return
      }
      draw(e.kind !== 'tick')
    })
    const offPlayer = ctx.player.onChange(() => draw(true))
    draw(true)

    return () => {
      unsub()
      offPlayer()
      clearTimeout(hideTimer)
      clearTimeout(goneTimer)
      die.dispose()
      box.remove()
    }
  }
}
