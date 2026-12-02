import { h } from './dom'

/**
 * The die: pips for 1 to 6, the number for 7 to 10. A roll tumbles it for
 * `ms`, flicking through faces of its range, and lands on the value.
 */

/** Which of the nine pip spots (row by row) are on for each face. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

export function createDie(size: 'md' | 'sm' = 'md') {
  const spots = Array.from({ length: 9 }, () => h('i'))
  const num = h('span', { class: 'phboard-die-num' })
  const el = h('div', { 'class': 'phboard-die', 'data-size': size, 'role': 'img', 'aria-label': 'The die' }, ...spots, num)
  let timer: ReturnType<typeof setInterval> | undefined
  let done: ReturnType<typeof setTimeout> | undefined

  function face(n: number | null) {
    const on = n !== null && n <= 6 ? PIPS[n] : []
    spots.forEach((p, i) => p.toggleAttribute('data-on', on.includes(i)))
    num.textContent = n === null ? '?' : n > 6 ? String(n) : ''
    el.toggleAttribute('data-blank', n === null)
    el.setAttribute('aria-label', n === null ? 'The die' : `The die shows ${n}`)
  }

  return {
    el,
    face,
    /** Tumble for `ms` through faces up to `max`, then show `value`. */
    roll(value: number, max: number, ms: number) {
      clearInterval(timer)
      clearTimeout(done)
      el.removeAttribute('data-skip')
      el.removeAttribute('data-rolling')
      el.toggleAttribute('data-quick', ms < 400)
      // Restart the animation.
      void el.offsetWidth
      el.setAttribute('data-rolling', '')
      let last = 0
      timer = setInterval(() => {
        let n = 1 + Math.floor(Math.random() * max)
        if (n === last)
          n = (n % max) + 1
        last = n
        face(n)
      }, 75)
      done = setTimeout(() => {
        clearInterval(timer)
        face(value)
        el.removeAttribute('data-rolling')
      }, Math.max(60, ms - 40))
    },
    /** A skipped turn: the die stays dim. */
    skip() {
      clearInterval(timer)
      el.setAttribute('data-skip', '')
    },
    dispose() {
      clearInterval(timer)
      clearTimeout(done)
    },
  }
}
