import type { PluginContext } from './types'
import { createController } from './controller'
import { withKit } from './kit'
import { CSS } from './style'
import { mountHud } from './ui/hud'
import { mountPage } from './ui/page'

/**
 * Board game: a board game over your library. Roll the die and move along a
 * winding path of tiles made from a seed; each tile does something in
 * playhound (a video from your pool, a saved clip, another speed, the
 * intensity moved, a rest, a task, a jump, a roll again, a skipped turn).
 * Reach the finish to win, or keep lapping new boards (Endless), or see how
 * far you get against the clock (Timed).
 *
 * Plugin API 11 (playhound 2.3.4), so Intensity tiles may take the knob past
 * 100%, as far as the user's limit for plugins. Clip tiles use library.clips
 * (API 9) when it's there; Edge tiles exist only when
 * session.edgeState().enabled (API 10) says edges are on, and only once
 * switched on in the settings. Without either, those tiles are simply left out.
 */

/** Roll's shortcut: the first of these that is free. */
const ROLL_KEYS = ['Shift+D', 'Alt+Shift+D', 'Alt+K']
const ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="3"/><circle cx="5.5" cy="5.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/></svg>'
const NEW_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>'

export default async function activate(ctx: PluginContext) {
  ctx.ui.style(withKit(CSS))
  const ctl = await createController(ctx)

  const rollKey = ROLL_KEYS.find(k => ctx.commands.keyFree(k)) ?? null
  ctx.commands.register({
    id: 'roll',
    title: 'Roll the die',
    hint: 'Your turn in the board game, from anywhere',
    icon: ICON,
    kbd: ROLL_KEYS,
    run() {
      const stage = ctx.ui.stage()
      const source = stage === 'plugin:phboard' ? 'page' : stage === 'player' ? 'hud' : 'command'
      const st = ctl.state()
      if (!st || st.phase === 'won' || st.phase === 'timeup') {
        ctx.ui.openPage()
        return
      }
      if (st.phase === 'tile') {
        ctx.ui.toast('A tile is in play', { detail: 'Press Next on it to skip the rest.' })
        return
      }
      const r = ctl.roll(source)
      if (r && source === 'command') {
        const to = r.move?.to
        ctx.ui.toast(r.move ? `Rolled ${r.value}: tile ${to}, ${ctl.tileLabel(to!)}` : 'Turn skipped')
      }
    },
  })
  ctx.commands.register({ id: 'open', title: 'Open the board game', hint: 'The board, the die and your saved boards', icon: ICON, run: () => ctx.ui.openPage() })
  ctx.commands.register({ id: 'new', title: 'New board', hint: 'A new random board from your settings; the game in progress ends', icon: NEW_ICON, run: () => {
    ctl.newBoard()
    ctx.ui.openPage()
  } })

  ctx.ui.page({ title: 'Board game', icon: ICON, mount: mountPage(ctx, ctl, () => rollKey) })
  ctx.ui.overlay({ mount: mountHud(ctx, ctl, () => rollKey) })

  return () => ctl.dispose()
}
