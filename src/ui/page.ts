import type { Controller, GameEvent } from '../controller'
import type { Layout } from '../layout'
import type { Board } from '../model'
import type { ShownType } from '../tiles'
import type { PluginContext } from '../types'
import { canRoll } from '../game'
import { bestLayout } from '../layout'
import { DIE_LIMITS, SHAPE_LIMITS } from '../model'
import { describe, iconSvg, META, shownType, tileName } from '../tiles'
import { createBoardView } from './boardView'
import { createDie } from './die'
import { check, clock, h, markup, segmented, slider, sureButton } from './dom'

/**
 * The game's page on the stage: the board, and beside it (below it on a
 * narrow window) the die and Roll, the card for the tile you're on, the
 * game's and the next board's settings, and saved boards. On a phone the die
 * and Roll ride along at the bottom.
 */

const DIE_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="3"/><circle cx="5.5" cy="5.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/></svg>'
const GEAR_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/></svg>'
const SHUFFLE_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4.5h2.5c3 0 4 7 7 7H14M2 11.5h2.5c1.3 0 2.2-1.3 2.9-2.8M9.3 6.3c.6-1 1.3-1.8 2.2-1.8H14"/><path d="M12.3 2.8 14 4.5l-1.7 1.7M12.3 9.8 14 11.5l-1.7 1.7"/></svg>'
const PLUS_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>'
const FLAG_ICON = '<svg width="26" height="26" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 14V2.5"/><path d="M3.5 3h9v6h-9"/><path d="M6.5 3v6M9.5 3v6M3.5 6h9" stroke-width="1"/></svg>'
const CLOCK_ICON = '<svg width="26" height="26" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8.5" r="5.5"/><path d="M8 5.5v3l2 1.5M6.5 1.5h3"/></svg>'

const icon = (markupText: string) => markup(markupText)

export function mountPage(ctx: PluginContext, ctl: Controller, rollKey: () => string | null) {
  return (root: HTMLElement) => {
    root.classList.add('phboard-root')
    const page = h('div', { class: 'phboard' })
    root.append(page)
    let picked: number | null = null
    let pickTimer: ReturnType<typeof setTimeout> | undefined
    let mode: 'wide' | 'narrow' | 'phone' = 'wide'
    let layout: Layout | null = null
    let layoutFor: { board: Board, w: number, h: number } | null = null

    // ─── Header ──────────────────────────────────────────────────────────────
    const rules = h('div', { class: 'phboard-rules' })
    const codeBtn = h('button', { type: 'button', class: 'phboard-btn phboard-small phboard-ghost', title: 'The board code: copy it to play this board again, or share it' })
    codeBtn.addEventListener('click', () => {
      const st = ctl.state()
      if (!st)
        return
      const done = () => ctx.ui.toast(`Board code ${st.code} copied`, { detail: 'Type it under Game and board → Play a board code to play this board again.' })
      try {
        void navigator.clipboard.writeText(st.code).then(done, () => ctx.ui.toast(`Board code ${st.code}`))
      }
      catch {
        ctx.ui.toast(`Board code ${st.code}`)
      }
    })
    const inGame = () => {
      const st = ctl.state()
      return !!st && st.turns > 0 && st.phase !== 'won' && st.phase !== 'timeup'
    }
    const newBtn = sureButton('New board', 'phboard-btn phboard-small', inGame, () => {
      picked = null
      ctl.newBoard()
    }, 'A new random board from your settings')
    newBtn.prepend(icon(PLUS_ICON))
    const surpriseBtn = sureButton('Surprise me', 'phboard-btn phboard-small', inGame, () => {
      picked = null
      const code = ctl.surpriseMe()
      ctx.ui.toast(`Surprise board ${code}`, { detail: 'New length, jumps, die and tile mix. Your mode, pool and tasks stay.' })
    }, 'Shuffle the board, the die and the tile mix, and make a new board')
    surpriseBtn.prepend(icon(SHUFFLE_ICON))
    const gearBtn = h('button', { 'type': 'button', 'class': 'phboard-btn phboard-small phboard-ghost phboard-icon', 'title': 'All settings', 'aria-label': 'All settings', 'onclick': () => ctx.ui.openSettings() })
    gearBtn.append(icon(GEAR_ICON))
    const head = h('header', { class: 'phboard-head' },
      h('div', { class: 'phboard-brand' }, h('span', { class: 'phboard-brand-mark' }, icon(DIE_ICON)), h('span', { class: 'phboard-brand-name' }, 'Board game')),
      rules,
      h('div', { class: 'phboard-spacer' }),
      h('div', { class: 'phboard-actions' }, codeBtn, newBtn, surpriseBtn, gearBtn),
    )

    // ─── The board ───────────────────────────────────────────────────────────
    const view = createBoardView((i) => {
      clearTimeout(pickTimer)
      picked = picked === i ? null : i
      if (picked !== null)
        pickTimer = setTimeout(() => { picked = null; update() }, 8000)
      update()
    })
    const legend = h('div', { class: 'phboard-legend' })
    const boardCard = h('section', { 'class': 'phboard-card phboard-boardcard', 'aria-label': 'Board' }, view.el, legend)

    // ─── Play: status, die, Roll ─────────────────────────────────────────────
    const status = h('div', { class: 'phboard-status' })
    const die = createDie('md')
    const rollBtn = h('button', { type: 'button', class: 'phboard-btn phboard-primary phboard-roll' })
    // On a phone the dock's button does the live tile's action (Done, Next…),
    // so the tile can be finished without scrolling down to its card.
    let dockAction: (() => void) | null = null
    rollBtn.addEventListener('click', () => {
      picked = null
      if (dockAction)
        dockAction()
      else
        ctl.roll('page')
    })
    const note = h('p', { 'class': 'phboard-note', 'aria-live': 'polite' })
    const play = h('section', { 'class': 'phboard-card phboard-play', 'aria-label': 'Roll' }, status, h('div', { class: 'phboard-rollrow' }, die.el, h('div', { class: 'phboard-roll-col' }, rollBtn, note)))
    const dock = h('div', { class: 'phboard-dock' })

    // ─── The tile card ───────────────────────────────────────────────────────
    const tileCard = h('section', { 'class': 'phboard-card phboard-tilecard', 'aria-live': 'polite' })
    let tileKey = ''
    let countEl: HTMLElement | null = null
    let barEl: HTMLElement | null = null

    // ─── Game and board settings ─────────────────────────────────────────────
    const setupBody = h('div', { class: 'phboard-more-body' })
    const setup = h('details', { class: 'phboard-card phboard-more' }, h('summary', {}, 'Game and board'), setupBody)
    setup.open = true

    // ─── Saved boards ────────────────────────────────────────────────────────
    const savedBody = h('div', { class: 'phboard-more-body' })
    const savedCard = h('details', { class: 'phboard-card phboard-more' }, h('summary', {}, 'Saved boards'), savedBody)

    const side = h('div', { class: 'phboard-side' }, play, tileCard, setup, savedCard)
    const main = h('div', { class: 'phboard-main' }, boardCard, side)
    page.append(head, main, dock)

    // ─── Drawing ─────────────────────────────────────────────────────────────
    const shownOf = (board: Board) => (i: number): ShownType => shownType(board.tiles[i], i, ctl.edgesOn())

    function drawRules() {
      const c = ctl.cfg()
      const st = ctl.state()
      const m = st?.mode ?? c.mode
      const pills = [
        h('span', { 'class': 'phboard-pill', 'data-tone': 'acc' }, m === 'classic' ? 'Classic' : m === 'endless' ? 'Endless' : 'Timed'),
        h('span', { class: 'phboard-pill' }, `Die 1–${c.dieMax}`),
        c.exactFinish ? h('span', { class: 'phboard-pill' }, 'Exact finish') : null,
        st ? h('span', { class: 'phboard-pill' }, `${st.board.tiles.length} tiles`) : null,
      ]
      rules.replaceChildren(...pills.filter(Boolean) as HTMLElement[])
      codeBtn.replaceChildren(h('span', { class: 'phboard-code' }, st?.code ?? ''))
    }

    function computeLayout(board: Board): Layout {
      const w = Math.max(240, boardCard.clientWidth - 20)
      let hgt: number
      if (mode === 'wide')
        hgt = Math.max(320, root.clientHeight - head.offsetHeight - legend.offsetHeight - 64)
      else
        hgt = w * (mode === 'phone' ? 1.7 : 0.9)
      const min = mode === 'phone' ? 4 : 5
      const max = mode === 'phone' ? 6 : 14
      const wk = Math.round(w / 8)
      const hk = Math.round(hgt / 8)
      const same = !!layout && !!layoutFor && layoutFor.board === board
      if (same && layoutFor!.w === wk && layoutFor!.h === hk)
        return layout!
      const l = bestLayout(board.tiles.length, board.seed, w, hgt, min, max)
      // The same width as before: keep the drawing as it is.
      if (!same || l.cols !== layout!.cols)
        layout = l
      layoutFor = { board, w: wk, h: hk }
      return layout!
    }

    function drawBoard() {
      const st = ctl.state()
      if (!st)
        return
      const c = ctl.cfg()
      const board = st.board
      const shown = shownOf(board)
      const gameMode = st.mode
      const listName = c.clipList ? ctl.clipListName(c.clipList) : null
      const l = computeLayout(board)
      view.setMaxHeight(mode === 'wide' ? Math.max(320, root.clientHeight - head.offsetHeight - legend.offsetHeight - 64) : null)
      view.render({
        board,
        layout: l,
        pos: st.pos,
        picked,
        shown,
        tip: i => `${i === 0 || i === board.tiles.length - 1 ? '' : `Tile ${i} · `}${tileLabel(shown(i))}: ${describe(board, i, c, { edgesOn: ctl.edgesOn(), mode: gameMode, clipListName: listName })}`,
      })
      // The legend: the types on this board.
      const seen: ShownType[] = []
      board.tiles.forEach((_, i) => {
        const t = shown(i)
        if (t !== 'start' && t !== 'finish' && !seen.includes(t))
          seen.push(t)
      })
      const order: ShownType[] = ['video', 'clip', 'speed', 'intensity', 'edge', 'rest', 'task', 'again', 'skip', 'ahead', 'back']
      seen.sort((a, b) => order.indexOf(a) - order.indexOf(b))
      legend.replaceChildren(...seen.map((t) => {
        const i = h('i')
        i.style.setProperty('--hue', META[t].hue)
        i.append(icon(iconSvg(t, 12)))
        return h('span', { class: 'phboard-legend-item' }, i, tileLabel(t))
      }))
    }

    const tileLabel = (t: ShownType) => tileName(t, ctl.cfg())

    function drawPlay() {
      const st = ctl.state()
      if (!st)
        return
      const last = st.board.tiles.length - 1
      const pills: (HTMLElement | null)[] = [
        h('span', { class: 'phboard-pill' }, st.pos === 0 ? 'At the start' : st.pos === last ? 'At the finish' : h('span', {}, 'Tile ', h('b', {}, String(st.pos)), ` of ${last}`)),
        h('span', { class: 'phboard-pill' }, 'Turn ', h('b', {}, String(st.turns))),
        st.mode !== 'classic' ? h('span', { class: 'phboard-pill' }, 'Lap ', h('b', {}, String(st.laps + 1))) : null,
        st.mode === 'timed' ? h('span', { class: 'phboard-pill' }, h('b', {}, String(Math.max(0, st.progress))), ' tiles') : null,
      ]
      const left = ctl.timeLeftMs()
      if (left !== null) {
        const running = st.runningSince !== null
        const timer = h('span', { 'class': 'phboard-pill phboard-timer', 'data-tone': left < 60_000 ? 'warn' : 'acc' }, h('b', {}, clock(left)), ' left')
        pills.push(timer)
        if (st.phase !== 'won' && st.phase !== 'timeup' && st.turns > 0) {
          pills.push(h('button', { type: 'button', class: 'phboard-btn phboard-small phboard-ghost', onclick: () => (running ? ctl.pause() : ctl.resume()) }, running ? 'Pause' : 'Resume'))
        }
      }
      status.replaceChildren(...pills.filter(Boolean) as HTMLElement[])
      const run = ctl.run()
      const moving = st.phase === 'moving' || !!ctl.pending()
      const key = rollKey()
      let label = 'Roll'
      if (st.skipNext)
        label = 'Skip this turn'
      else if (st.bonus)
        label = 'Roll again'
      if (moving)
        label = 'Rolling…'
      else if (st.phase === 'tile')
        label = run?.status === 'loading' ? 'Starting the tile…' : 'Tile in play'
      else if (st.phase === 'won')
        label = 'Finished'
      else if (st.phase === 'timeup')
        label = 'Time\'s up'
      dockAction = null
      note.replaceChildren()
      if (mode === 'phone' && st.phase === 'tile' && run && run.status === 'running' && !moving) {
        // The live tile, in the dock: what it is, its countdown and its action.
        const watch = run.playsVideo && ctx.ui.stage() !== 'player'
        const left = run.totalMs !== null ? Math.max(0, run.totalMs - run.elapsedMs) : null
        const action = watch ? 'Watch' : run.type === 'task' ? 'Done' : run.playsVideo ? 'Next' : 'Skip the rest'
        dockAction = watch ? () => ctx.ui.showStage('player') : () => ctl.next()
        rollBtn.replaceChildren(action, left !== null ? h('span', { class: 'phboard-kbd' }, clock(left)) : '')
        rollBtn.disabled = false
        rollBtn.classList.remove('phboard-primary')
        note.append(h('b', {}, run.title), run.type === 'task' || run.playsVideo ? ` · ${run.detail}` : '')
      }
      else {
        rollBtn.classList.add('phboard-primary')
        rollBtn.replaceChildren(label, key && canRoll(st) && !moving ? h('span', { class: 'phboard-kbd' }, key) : '')
        rollBtn.disabled = !canRoll(st) || moving
        if (st.note && !moving)
          note.append(h('b', {}, st.note))
        else if (!moving && st.phase === 'ready' && st.turns === 0)
          note.append(st.mode === 'timed' ? 'The clock starts with your first roll.' : 'Roll to start.')
      }
      if (st.skipNext && !moving)
        die.skip()
    }

    function drawTile(full: boolean) {
      const st = ctl.state()
      if (!st)
        return
      const c = ctl.cfg()
      const run = ctl.run()
      const last = st.board.tiles.length - 1
      const live = run && run.status !== 'done'
      const key = `${st.phase}|${st.pos}|${picked}|${run ? `${run.index}${run.status}${run.title}${run.extra}${run.detail}` : ''}|${ctl.edgesOn()}|${st.note}`
      if (!full && key === tileKey) {
        // Only the countdown moves.
        if (live && countEl && barEl)
          setCount(run.totalMs, run.elapsedMs)
        return
      }
      tileKey = key
      countEl = null
      barEl = null
      const kids: (Node | null)[] = []
      if (st.phase === 'won' || st.phase === 'timeup') {
        const won = st.phase === 'won'
        const mins = Math.max(1, Math.round((won ? Date.now() - st.startedAt : st.usedMs) / 60_000))
        const title = won ? 'You made it!' : 'Time\'s up'
        const line = won
          ? `${st.board.tiles.length} tiles in ${st.turns} turn${st.turns === 1 ? '' : 's'}, about ${mins} min${st.bounces && c.exactFinish ? `, ${st.bounces} bounce${st.bounces === 1 ? '' : 's'}` : ''}.`
          : `${Math.max(0, st.progress)} tiles in ${Math.round((st.limitMs ?? 0) / 60_000)} min${st.laps ? `, ${st.laps} board${st.laps === 1 ? '' : 's'} finished` : ''}.`
        const ic = h('div', { class: 'phboard-result-icon' })
        ic.append(icon(won ? FLAG_ICON : CLOCK_ICON))
        kids.push(h('div', { class: 'phboard-result' }, ic, h('h2', {}, title), h('p', {}, line)))
        kids.push(h('div', { class: 'phboard-tc-actions' },
          h('button', { type: 'button', class: 'phboard-btn phboard-primary', onclick: () => ctl.restart() }, 'Same board again'),
          h('button', { type: 'button', class: 'phboard-btn', onclick: () => ctl.newBoard() }, 'New board'),
        ))
        tileCard.replaceChildren(...kids.filter(Boolean) as Node[])
        return
      }
      if (live) {
        const t: ShownType = run.type === 'edge' && !ctl.edgesOn() ? 'rest' : run.type
        const badge = h('span', { class: 'phboard-badge' })
        badge.style.setProperty('--hue', META[t].hue)
        badge.append(icon(iconSvg(t, 18)))
        kids.push(h('div', { class: 'phboard-tc-head' }, badge, h('div', { class: 'phboard-tc-titles' },
          h('span', { class: 'phboard-tc-kicker' }, `Tile ${run.index} · ${run.status === 'loading' ? 'starting' : 'now'}`),
          h('span', { class: 'phboard-tc-name' }, run.title),
        )))
        kids.push(run.type === 'task' ? h('p', { class: 'phboard-tc-task' }, run.detail) : h('p', { class: 'phboard-tc-detail' }, run.detail))
        if (run.extra)
          kids.push(h('p', { class: 'phboard-tc-body' }, run.extra))
        countEl = h('div', { class: 'phboard-count' })
        barEl = h('span')
        const bar = h('div', { class: 'phboard-bar' }, barEl)
        bar.style.setProperty('--hue', META[t].hue)
        kids.push(countEl, bar)
        const actions = h('div', { class: 'phboard-tc-actions' })
        if (run.playsVideo && ctx.ui.stage() !== 'player')
          actions.append(h('button', { type: 'button', class: 'phboard-btn', onclick: () => ctx.ui.showStage('player') }, 'Watch'))
        actions.append(h('button', { type: 'button', class: 'phboard-btn', onclick: () => ctl.next() }, run.type === 'task' ? 'Done' : run.playsVideo ? 'Next' : 'Skip the rest'))
        kids.push(actions)
        tileCard.replaceChildren(...kids.filter(Boolean) as Node[])
        setCount(run.totalMs, run.elapsedMs)
        return
      }
      // At rest: the tile picked on the board, or the one you're on.
      const i = picked ?? st.pos
      const t = shownType(st.board.tiles[i], i, ctl.edgesOn())
      const badge = h('span', { class: 'phboard-badge' })
      badge.style.setProperty('--hue', META[t].hue)
      badge.append(icon(iconSvg(t, 18)))
      const where = picked !== null && picked !== st.pos
        ? (i === 0 ? 'The start' : i === last ? 'The finish' : `Tile ${i}`)
        : (i === 0 ? 'You\'re at the start' : `You're on tile ${i}`)
      const done = run && run.status === 'done' && run.index === i && picked === null
      kids.push(h('div', { class: 'phboard-tc-head' }, badge, h('div', { class: 'phboard-tc-titles' },
        h('span', { class: 'phboard-tc-kicker' }, done ? `${where} · done` : where),
        h('span', { class: 'phboard-tc-name' }, done ? run!.title : tileLabel(t)),
      )))
      if (done && run!.detail)
        kids.push(h('p', { class: 'phboard-tc-detail' }, run!.detail))
      kids.push(h('p', { class: 'phboard-tc-body' }, describe(st.board, i, c, { edgesOn: ctl.edgesOn(), mode: st.mode, clipListName: c.clipList ? ctl.clipListName(c.clipList) : null })))
      if (picked !== null)
        kids.push(h('button', { type: 'button', class: 'phboard-link', onclick: () => { picked = null; update() } }, 'Back to your tile'))
      tileCard.replaceChildren(...kids.filter(Boolean) as Node[])
    }

    function setCount(totalMs: number | null, elapsedMs: number) {
      if (!countEl || !barEl)
        return
      if (totalMs === null) {
        countEl.replaceChildren(h('b', {}, clock(elapsedMs)), h('span', {}, 'until the video ends'))
        barEl.style.width = '100%'
        barEl.style.opacity = '.35'
        return
      }
      const left = Math.max(0, totalMs - elapsedMs)
      countEl.replaceChildren(h('b', {}, clock(left)), h('span', {}, `of ${clock(totalMs)}`))
      barEl.style.width = `${Math.min(100, (elapsedMs / Math.max(1, totalMs)) * 100)}%`
    }

    let setupMode: string | null = null
    function drawSetup() {
      setupMode = ctl.state()?.mode ?? null
      const c = ctl.cfg()
      const st = ctl.state()
      const set = (k: string, val: unknown) => {
        ctx.settings.set(k, val)
      }
      const kids: (Node | null)[] = []
      kids.push(h('div', { class: 'phboard-field' }, h('span', { class: 'phboard-label' }, 'Mode'), segmented(c.mode, [
        { value: 'classic', label: 'Classic', title: 'Reach the finish' },
        { value: 'endless', label: 'Endless', title: 'The finish leads to a new board' },
        { value: 'timed', label: 'Timed', title: 'How far you get in the time' },
      ], m => set('mode', m), 'Mode'), st && st.mode !== c.mode ? h('span', { class: 'phboard-hint' }, 'For your next game: this one stays ', st.mode === 'classic' ? 'Classic' : st.mode === 'endless' ? 'Endless' : 'Timed', '.') : null))
      if (c.mode === 'timed')
        kids.push(slider('Time', c.timedMin, 3, 60, 1, n => `${n} min`, n => set('timedMin', n)))
      kids.push(slider('The die', c.dieMax, DIE_LIMITS[0], DIE_LIMITS[1], 1, n => `1–${n}`, n => set('dieMax', n), 'Takes effect at once.'))
      kids.push(check(c.exactFinish, 'Land exactly on the finish', on => set('exactFinish', on), 'A roll past the finish bounces back by as much as it went over'))
      kids.push(h('h3', { style: { marginTop: '4px' } }, 'Next board'))
      kids.push(h('div', { class: 'phboard-grid2' },
        slider('Length', c.shape.length, SHAPE_LIMITS.length[0], SHAPE_LIMITS.length[1], 1, n => `${n} tiles`, n => set('length', n)),
        slider('Longest jump', c.shape.maxJump, SHAPE_LIMITS.maxJump[0], SHAPE_LIMITS.maxJump[1], 1, n => `${n}`, n => set('jumpMax', n)),
        slider('Jumps ahead', c.shape.fwd, 0, 10, 1, n => `${n}`, n => set('jumpsFwd', n)),
        slider('Jumps back', c.shape.back, 0, 10, 1, n => `${n}`, n => set('jumpsBack', n)),
      ))
      kids.push(sureButton('New board with these', 'phboard-btn', inGame, () => {
        picked = null
        ctl.newBoard()
      }))
      const codeIn = h('input', { 'class': 'phboard-input phboard-mono', 'placeholder': 'XXXX-XXXX', 'maxlength': 12, 'aria-label': 'A board code', 'spellcheck': 'false', 'autocomplete': 'off' })
      const go = sureButton('Play', 'phboard-btn', inGame, () => {
        const code = ctl.fromCode(codeIn.value)
        if (!code) {
          codeIn.setAttribute('aria-invalid', 'true')
          ctx.ui.toast('That isn\'t a board code', { tone: 'error', detail: 'A board code is 8 letters and digits, like K7QF-2M9X.' })
          return
        }
        codeIn.value = ''
        codeIn.removeAttribute('aria-invalid')
        picked = null
      })
      codeIn.addEventListener('input', () => codeIn.removeAttribute('aria-invalid'))
      codeIn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter')
          go.click()
      })
      kids.push(h('div', { class: 'phboard-field' }, h('span', { class: 'phboard-label' }, 'Play a board code'), h('div', { class: 'phboard-row' }, codeIn, go), h('span', { class: 'phboard-hint' }, 'The same path and jumps; the tiles come from your tile settings.')))
      kids.push(h('button', { type: 'button', class: 'phboard-link', onclick: () => ctx.ui.openSettings() }, 'Tile types, the video pool and more…'))
      setupBody.replaceChildren(...kids.filter(Boolean) as Node[])
    }

    function drawSaved() {
      const list = ctl.saved()
      const name = h('input', { 'class': 'phboard-input', 'placeholder': 'Name this board', 'maxlength': 60, 'aria-label': 'Name for the saved board' })
      const save = () => {
        const b = ctl.saveBoard(name.value)
        if (b)
          ctx.ui.toast(`Saved “${b.name}”`, { detail: 'With your settings as they are now.' })
      }
      name.addEventListener('keydown', (e) => {
        if (e.key === 'Enter')
          save()
      })
      const rows = list.map(b => h('div', { class: 'phboard-saved-row' },
        h('div', { class: 'phboard-saved-name' }, h('b', {}, b.name), h('span', {}, `${b.code} · ${b.tiles.length} tiles`)),
        sureButton('Play', 'phboard-btn phboard-small', inGame, () => {
          picked = null
          ctl.loadSaved(b.id)
        }),
        h('button', { 'type': 'button', 'class': 'phboard-btn phboard-small phboard-ghost', 'aria-label': `Delete ${b.name}`, 'title': 'Delete', 'onclick': () => ctl.deleteSaved(b.id) }, '✕'),
      ))
      savedBody.replaceChildren(
        h('div', { class: 'phboard-row' }, name, h('button', { type: 'button', class: 'phboard-btn', onclick: save }, 'Save')),
        h('p', { class: 'phboard-hint' }, 'A saved board keeps its tiles and your settings, to play it again exactly.'),
        list.length ? h('div', { class: 'phboard-saved' }, ...rows) : h('p', { class: 'phboard-empty' }, 'No saved boards yet.'),
      )
    }

    function placePlay() {
      if (mode === 'phone') {
        if (play.parentElement !== dock)
          dock.append(play)
        dock.hidden = false
      }
      else {
        if (play.parentElement !== side)
          side.prepend(play)
        dock.hidden = true
      }
    }

    let lastSaved: unknown = null
    function update(full = false) {
      drawRules()
      drawBoard()
      drawPlay()
      drawTile(full)
      // A new game in another mode: the mode's "this one stays…" hint changes.
      if ((ctl.state()?.mode ?? null) !== setupMode)
        drawSetup()
      if (lastSaved !== ctl.saved()) {
        lastSaved = ctl.saved()
        drawSaved()
      }
    }

    // ─── Events ──────────────────────────────────────────────────────────────
    const unsub = ctl.subscribe((e: GameEvent) => {
      if (e.kind === 'tick') {
        drawTile(false)
        if (dockAction)
          drawPlay()
        const st = ctl.state()
        if (st?.limitMs !== null) {
          const t = status.querySelector('.phboard-timer b')
          const left = ctl.timeLeftMs()
          if (t && left !== null)
            t.textContent = clock(left)
        }
        return
      }
      if (e.kind === 'roll') {
        const r = e.roll
        const st = ctl.state()
        if (r.move)
          die.roll(r.value, ctl.cfg().dieMax, r.dieMs)
        else
          die.skip()
        view.animate(r)
        update()
        // After it lands, bring the token's tile into view on a narrow window.
        if (mode !== 'wide' && r.move && st) {
          const total = r.dieMs + r.move.steps.length * r.stepMs + (r.move.jump ? r.jumpMs : 0) + 200
          setTimeout(() => {
            const rect = view.tileRect(ctl.state()?.pos ?? 0)
            const box = page.getBoundingClientRect()
            const dockH = dock.hidden ? 0 : dock.offsetHeight
            if (rect && (rect.top < box.top + 8 || rect.bottom > box.bottom - dockH - 8))
              page.scrollBy({ top: rect.top - box.top - (box.height - dockH) / 2 + rect.height / 2, behavior: 'smooth' })
          }, total)
        }
        return
      }
      update()
    })
    const offSettings = ctx.settings.onChange(() => {
      drawSetup()
      update(true)
    })

    const ro = new ResizeObserver(() => {
      const w = root.clientWidth
      const next = w < 620 ? 'phone' : w < 980 ? 'narrow' : 'wide'
      if (next !== mode) {
        mode = next
        page.classList.toggle('phboard-narrow', mode !== 'wide')
        page.classList.toggle('phboard-phone', mode === 'phone')
        setup.open = mode !== 'phone'
        placePlay()
        drawPlay()
      }
      drawBoard()
    })
    ro.observe(root)

    // First draw.
    const st = ctl.state()
    if (st?.lastRoll)
      die.face(st.lastRoll)
    else
      die.face(null)
    placePlay()
    drawSetup()
    drawSaved()
    lastSaved = ctl.saved()
    update(true)

    return () => {
      unsub()
      offSettings()
      ro.disconnect()
      view.dispose()
      die.dispose()
      clearTimeout(pickTimer)
      page.remove()
      root.classList.remove('phboard-root')
    }
  }
}
