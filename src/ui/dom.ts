/** Small DOM helpers: text goes in as text, never as HTML; SVG markup only from our own strings. */

export type Kid = Node | string | null | false | undefined

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class')
      el.className = String(v)
    else if (k === 'text')
      el.textContent = String(v)
    else if (k === 'style' && typeof v === 'object' && v)
      Object.assign(el.style, v)
    else if (k.startsWith('on') && typeof v === 'function')
      el.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'value' && 'value' in el)
      (el as HTMLInputElement).value = String(v)
    else if (k === 'checked' && 'checked' in el)
      (el as HTMLInputElement).checked = !!v
    else if (v !== undefined && v !== null && v !== false)
      el.setAttribute(k, v === true ? '' : String(v))
  }
  for (const c of kids) {
    if (c !== null && c !== false && c !== undefined)
      el.append(c)
  }
  if (el instanceof HTMLInputElement && el.type === 'range') {
    fillRange(el)
    el.addEventListener('input', () => fillRange(el))
  }
  return el
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** An SVG element with attributes. */
export function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number | null | undefined> = {}, ...kids: (SVGElement | null | undefined)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined)
      el.setAttribute(k, String(v))
  }
  for (const c of kids) {
    if (c)
      el.append(c)
  }
  return el
}

/** An element from our own SVG markup (never from data). */
export function markup(html: string): Element {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  return t.content.firstElementChild!
}

/** How far along a slider is, for its filled track (--pct). */
export function fillRange(el: HTMLInputElement) {
  const lo = Number(el.min || 0)
  const hi = Number(el.max || 100)
  const f = hi > lo ? (Number(el.value) - lo) / (hi - lo) : 0
  el.style.setProperty('--pct', `${Math.round(Math.max(0, Math.min(1, f)) * 1000) / 10}%`)
}

/** An on/off setting: its words, then a switch. */
export function check(on: boolean, label: string, onchange: (v: boolean) => void, title?: string) {
  return h('label', { class: 'phboard-check', title }, h('span', {}, label), h('input', { 'type': 'checkbox', 'role': 'switch', 'class': 'phboard-switch', 'checked': on, 'aria-checked': String(on), 'onchange': (e: Event) => onchange((e.target as HTMLInputElement).checked) }))
}

/** A row of buttons, one pressed. */
export function segmented<T extends string>(value: T, options: { value: T, label: string, title?: string }[], onPick: (v: T) => void, label: string): HTMLElement {
  return h('div', { 'class': 'phboard-seg', 'role': 'radiogroup', 'aria-label': label }, ...options.map(o =>
    h('button', { 'type': 'button', 'role': 'radio', 'aria-checked': String(o.value === value), 'class': o.value === value ? 'phboard-on' : '', 'title': o.title, 'onclick': () => onPick(o.value) }, o.label)))
}

/** A labelled slider with its value shown; `commit` when let go, `show` while dragging. */
export function slider(label: string, value: number, lo: number, hi: number, step: number, show: (v: number) => string, commit: (v: number) => void, hint?: string): HTMLElement {
  const out = h('b', {}, show(value))
  const input = h('input', { 'type': 'range', 'min': lo, 'max': hi, 'step': step, 'value': value, 'aria-label': label })
  input.addEventListener('input', () => {
    out.textContent = show(Number(input.value))
  })
  input.addEventListener('change', () => commit(Number(input.value)))
  return h('label', { class: 'phboard-field' }, h('span', { class: 'phboard-label' }, h('span', {}, label), out), input, hint ? h('span', { class: 'phboard-hint' }, hint) : null)
}

/**
 * A button that asks again before doing something that throws the game in
 * progress away: the first press says "Sure?", a second within 3 s does it.
 */
export function sureButton(text: string, cls: string, needsAsking: () => boolean, run: () => void, title?: string): HTMLButtonElement {
  let armed: ReturnType<typeof setTimeout> | undefined
  const b = h('button', { type: 'button', class: cls, title }, text)
  b.addEventListener('click', () => {
    if (!needsAsking() || armed) {
      clearTimeout(armed)
      armed = undefined
      b.textContent = text
      b.classList.remove('phboard-sure')
      run()
      return
    }
    b.textContent = 'Sure? Your game ends'
    b.classList.add('phboard-sure')
    armed = setTimeout(() => {
      armed = undefined
      b.textContent = text
      b.classList.remove('phboard-sure')
    }, 3000)
  })
  return b
}

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** "1:05", "12:00". */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
