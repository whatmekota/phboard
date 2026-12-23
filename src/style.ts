/**
 * The page and the box over the video, on playhound's theme variables as
 * its own views are drawn: raised cards on the panel background, a
 * segmented control, switches and thin filled sliders. Tile colours are the
 * same in every theme; their fills are mixed into the theme's card colour so
 * they sit right in light and dark. Every variable has a fallback.
 */
export const CSS = `
.phboard-root { display: flex; min-height: 0; outline: none; }
.phboard {
  --fg: var(--text);
  --muted: var(--text-muted, color-mix(in srgb, var(--text) 62%, transparent));
  --dimmer: var(--text-faint, color-mix(in srgb, var(--text) 40%, transparent));
  --hover: color-mix(in srgb, var(--text) 7%, transparent);
  --line: var(--border, rgba(255,255,255,.07));
  --line-strong: var(--border-strong, color-mix(in srgb, var(--text) 13%, transparent));
  --soft: var(--accent-soft, color-mix(in srgb, var(--accent) 16%, transparent));
  --acc: var(--accent-light, var(--accent));
  --r-sm: var(--radius-sm, 6px);
  --r-md: var(--radius-md, 10px);
  --r-lg: var(--radius-lg, 14px);
  --sh-sm: var(--shadow-sm, 0 1px 2px rgba(0,0,0,.25));
  --sh-lg: var(--shadow-lg, 0 18px 48px -12px rgba(0,0,0,.55), 0 4px 12px -4px rgba(0,0,0,.3));
  --ease: var(--ease-out, cubic-bezier(.16, 1, .3, 1));
  --warn-c: var(--warn, #fbbf24);
  --danger-c: var(--danger, #f43f5e);
  --ok-c: var(--ok, #34d399);
  --s900: var(--bg-900, #0e0e12);
  --s850: var(--bg-850, #131318);
  --s800: var(--bg-800, #1a1a21);
  --s700: var(--bg-700, #24242d);
  --s600: var(--bg-600, #30303b);
  flex: 1; display: flex; flex-direction: column; min-height: 0; min-width: 0; overflow-y: auto; overscroll-behavior: contain;
  color: var(--fg); font-size: 13px; line-height: 1.45; }
.phboard * { box-sizing: border-box; }
.phboard p { margin: 0; }
.phboard h2 { margin: 0; font-size: 13.5px; font-weight: 600; letter-spacing: -.005em; }
.phboard h3 { margin: 0; font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--dimmer); }
.phboard svg { flex: none; }
.phboard :is(button, input, select, summary):focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 60%, transparent); outline-offset: 1px; }

/* ── Header ── */
.phboard-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 16px; border-bottom: 1px solid var(--line); flex: none; }
.phboard-brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 650; font-size: 15px; letter-spacing: -.01em; white-space: nowrap; }
.phboard-brand-mark { width: 28px; height: 28px; border-radius: var(--r-md); display: inline-flex; align-items: center; justify-content: center; color: var(--acc); background: var(--soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent); }
.phboard-rules { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; }
.phboard-spacer { flex: 1 1 0; }
.phboard-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.phboard-code { font: 600 12px ui-monospace, SFMono-Regular, Consolas, monospace; letter-spacing: .06em; }

/* ── Layout ── */
.phboard-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 340px); gap: 14px; padding: 14px 16px 20px; align-items: start; }
.phboard-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.phboard-card { background: var(--s850); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 14px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.phboard-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.phboard-boardcard { padding: 10px; gap: 10px; }
.phboard-narrow .phboard-main { grid-template-columns: minmax(0, 1fr); }
.phboard-narrow .phboard-side { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); align-items: start; }
.phboard-phone .phboard-head { padding: 8px 12px; }
.phboard-phone .phboard-main { padding: 10px 12px 12px; gap: 10px; }
.phboard-phone .phboard-side { display: flex; align-items: stretch; }
.phboard-phone .phboard-card { padding: 12px; }
.phboard-phone .phboard-boardcard { padding: 6px; }
.phboard-phone .phboard-brand-name { display: none; }
.phboard-phone .phboard-rules { order: 9; flex-basis: 100%; }
/* On a phone the die and Roll ride along at the bottom. */
.phboard-dock { position: sticky; bottom: 0; z-index: 6; margin-top: auto; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--s900) 94%, transparent); border-top: 1px solid var(--line); box-shadow: 0 -10px 24px -16px rgba(0,0,0,.5); }
.phboard-dock .phboard-play { background: none; border: 0; padding: 0; border-radius: 0; }
.phboard-dock .phboard-note { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 0; }
.phboard-dock .phboard-note:empty { display: none; }

/* ── The board ── */
.phboard-board-wrap { position: relative; width: 100%; }
.phboard-board { display: block; width: 100%; height: auto; overflow: visible; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.phboard-road { fill: none; stroke: color-mix(in srgb, var(--fg) 8%, transparent); stroke-linecap: round; stroke-linejoin: round; }
.phboard-road-dots { fill: none; stroke: color-mix(in srgb, var(--fg) 16%, transparent); stroke-linecap: round; stroke-linejoin: round; }
.phboard-tile { cursor: pointer; }
.phboard-tile-box { fill: color-mix(in srgb, var(--hue) 15%, var(--s850)); stroke: color-mix(in srgb, var(--hue) 62%, var(--s850)); stroke-width: 3; transition: fill .2s, stroke .2s; }
.phboard-tile:hover .phboard-tile-box { fill: color-mix(in srgb, var(--hue) 26%, var(--s850)); }
.phboard-tile-icon { color: color-mix(in srgb, var(--hue) 78%, var(--fg)); }
.phboard-tile-num { fill: var(--dimmer); font: 600 15px system-ui, sans-serif; text-anchor: middle; pointer-events: none; }
.phboard-tile[data-big] .phboard-tile-box { stroke-width: 4; }
.phboard-glyph[data-big] .phboard-tile-num { fill: color-mix(in srgb, var(--hue) 70%, var(--fg)); font-size: 14px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.phboard-tile[data-past] .phboard-tile-box { fill: color-mix(in srgb, var(--hue) 7%, var(--s850)); stroke: color-mix(in srgb, var(--hue) 30%, var(--s850)); }
.phboard-glyph[data-past] .phboard-tile-icon { opacity: .55; }
.phboard-tile[data-here] .phboard-tile-box { stroke: var(--acc); stroke-width: 5; }
.phboard-tile[data-picked] .phboard-tile-box { stroke: var(--fg); stroke-dasharray: 8 6; }
.phboard-finish-flag { fill: color-mix(in srgb, var(--hue) 25%, var(--s850)); }
.phboard-jump { fill: none; stroke-width: 5.5; stroke-linecap: round; pointer-events: none; opacity: .92; }
.phboard-jump-halo { fill: none; stroke: var(--s850); stroke-width: 10; stroke-linecap: round; opacity: .7; pointer-events: none; }
.phboard-glyph { pointer-events: none; }
.phboard-jump[data-dir=ahead] { stroke: #2bb24c; }
.phboard-jump[data-dir=back] { stroke: #f2711c; stroke-dasharray: 14 9; }
.phboard-arrowhead-ahead { fill: #2bb24c; }
.phboard-arrowhead-back { fill: #f2711c; }
.phboard-token { pointer-events: none; transition: transform .17s var(--ease); }
.phboard-token[data-glide] { transition: none; }
.phboard-token-body { animation: none; transform-box: fill-box; transform-origin: 50% 100%; }
.phboard-token[data-hop] .phboard-token-body { animation: phboard-hop .19s ease-out; }
.phboard-token-head { fill: var(--accent); stroke: #fff; stroke-width: 4; }
.phboard-token-base { fill: color-mix(in srgb, var(--accent) 75%, #000); stroke: #fff; stroke-width: 4; }
.phboard-token-shadow { fill: rgba(0,0,0,.28); }
@keyframes phboard-hop { 0% { transform: translateY(0) scale(1, 1); } 40% { transform: translateY(-14px) scale(.96, 1.04); } 85% { transform: translateY(0) scale(1.06, .94); } 100% { transform: none; } }
.phboard-here-ring { fill: none; stroke: var(--accent); stroke-width: 4; opacity: 0; pointer-events: none; transform-box: fill-box; transform-origin: center; }
.phboard-here-ring[data-on] { animation: phboard-ring 1.6s ease-out infinite; }
@keyframes phboard-ring { 0% { opacity: .7; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) { .phboard-here-ring[data-on] { animation: none; opacity: .5; } .phboard-token[data-hop] .phboard-token-body { animation: none; } }
.phboard-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; padding: 2px 4px 2px; }
.phboard-legend-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
.phboard-legend-item i { width: 18px; height: 18px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--hue) 18%, var(--s850)); color: color-mix(in srgb, var(--hue) 78%, var(--fg)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 55%, transparent); }

/* ── Play: status, the die, Roll ── */
.phboard-status { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.phboard-pill { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--fg) 6%, transparent); color: var(--muted); font-size: 11.5px; font-weight: 500; white-space: nowrap; font-variant-numeric: tabular-nums; }
.phboard-pill b { color: var(--fg); font-weight: 650; }
.phboard-pill[data-tone=acc] { background: var(--soft); color: var(--acc); }
.phboard-pill[data-tone=warn] { background: color-mix(in srgb, var(--warn-c) 14%, transparent); color: color-mix(in srgb, var(--warn-c) 80%, var(--fg)); }
.phboard-rollrow { display: flex; align-items: center; gap: 14px; }
.phboard-roll-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.phboard-note { font-size: 12.5px; color: var(--muted); min-height: 18px; }
.phboard-note b { color: var(--fg); }
.phboard-roll { height: 44px; width: 100%; font-size: 15px !important; font-weight: 700 !important; letter-spacing: .01em; }
.phboard-kbd { font: 500 10.5px ui-monospace, SFMono-Regular, Consolas, monospace; padding: 1px 5px; border-radius: 4px; background: color-mix(in srgb, currentColor 18%, transparent); color: inherit; opacity: .85; }
.phboard-dock .phboard-rollrow { gap: 12px; }
.phboard-dock .phboard-status { margin-bottom: 8px; }

/* The die */
.phboard-die { position: relative; flex: none; width: 64px; height: 64px; border-radius: 16px; background: linear-gradient(160deg, #ffffff, #e7e8ee); box-shadow: inset 0 -4px 0 rgba(0,0,0,.12), 0 6px 14px -6px rgba(0,0,0,.45), 0 0 0 1px rgba(0,0,0,.08); display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); padding: 10px; gap: 2px; color: #1c1d24; }
.phboard-die[data-size=sm] { width: 40px; height: 40px; border-radius: 11px; padding: 6px; }
.phboard-die i { display: block; width: 100%; height: 100%; border-radius: 50%; background: currentColor; transform: scale(.78); opacity: 0; }
.phboard-die i[data-on] { opacity: 1; }
.phboard-die-num { position: absolute; inset: 0; display: grid; place-items: center; font: 800 28px system-ui, sans-serif; letter-spacing: -.02em; }
.phboard-die[data-size=sm] .phboard-die-num { font-size: 18px; }
.phboard-die[data-rolling] { animation: phboard-tumble .75s cubic-bezier(.3, .7, .4, 1); }
.phboard-die[data-quick] { animation-duration: .2s; }
.phboard-die[data-skip] { opacity: .45; }
.phboard-die[data-blank] .phboard-die-num { color: #9a9cab; }
@keyframes phboard-tumble { 0% { transform: translateY(-8px) rotate(-30deg) scale(.86); } 25% { transform: translateY(2px) rotate(55deg) scale(1.04); } 50% { transform: translateY(-5px) rotate(150deg) scale(.95); } 75% { transform: translateY(1px) rotate(300deg) scale(1.03); } 100% { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .phboard-die[data-rolling] { animation: none; } }

/* ── The tile card ── */
.phboard-tilecard { gap: 10px; }
.phboard-tc-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
.phboard-badge { width: 36px; height: 36px; flex: none; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--hue) 18%, var(--s850)); color: color-mix(in srgb, var(--hue) 80%, var(--fg)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 55%, transparent); }
.phboard-tc-titles { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.phboard-tc-kicker { font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--dimmer); }
.phboard-tc-name { font-size: 15px; font-weight: 650; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phboard-tc-body { font-size: 13px; color: var(--muted); }
.phboard-tc-detail { font-size: 14px; font-weight: 550; color: var(--fg); overflow-wrap: anywhere; }
.phboard-tc-task { font-size: 17px; font-weight: 650; line-height: 1.35; color: var(--fg); overflow-wrap: anywhere; }
.phboard-bar { height: 6px; border-radius: 999px; background: var(--s700); overflow: hidden; }
.phboard-bar span { display: block; height: 100%; width: 0; border-radius: inherit; background: var(--hue, var(--accent)); transition: width .25s linear; }
.phboard-count { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-variant-numeric: tabular-nums; }
.phboard-count b { font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.phboard-count span { font-size: 12px; color: var(--muted); }
.phboard-tc-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.phboard-tc-actions > .phboard-btn { flex: 1 1 auto; }
.phboard-result { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding: 6px 0 2px; }
.phboard-result-icon { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; color: #1c1300; background: radial-gradient(circle at 35% 30%, #ffe79a, #e3b341); box-shadow: 0 8px 22px -8px #e3b341; }
.phboard-result h2 { font-size: 18px; }
.phboard-result p { color: var(--muted); }

/* ── Controls (as playhound's) ── */
.phboard-row { display: flex; gap: 6px; align-items: center; }
.phboard-row > .phboard-input { flex: 1; min-width: 0; }
.phboard-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.phboard-label { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 500; color: var(--muted); }
.phboard-label b { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.phboard-hint { font-size: 11.5px; line-height: 1.4; color: var(--dimmer); }
.phboard-input { height: 32px; padding: 0 10px; border-radius: var(--r-md); border: 1px solid var(--line-strong); background: var(--s900); color: var(--fg); font: inherit; min-width: 0; width: 100%; transition: border-color .15s, box-shadow .15s; }
.phboard-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--soft); }
.phboard-input.phboard-mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; text-transform: uppercase; letter-spacing: .06em; }
.phboard-input[aria-invalid=true] { border-color: var(--danger-c); }
.phboard input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; height: 16px; margin: 0; cursor: pointer; min-width: 0; width: 100%; }
.phboard input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: linear-gradient(to right, var(--accent) 0%, var(--accent) var(--pct, 0%), var(--s700) var(--pct, 0%), var(--s700) 100%); }
.phboard input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; margin-top: -5px; border-radius: 50%; background: var(--surface-50, #f8f8fa); box-shadow: 0 0 0 1px rgba(0,0,0,.15), var(--sh-sm); transition: transform .12s var(--ease); }
.phboard input[type=range]:hover::-webkit-slider-thumb { transform: scale(1.15); }
.phboard input[type=range]:focus-visible { outline: none; }
.phboard input[type=range]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 4px var(--soft); }
.phboard input[type=range]::-moz-range-track { height: 4px; border-radius: 999px; background: var(--s700); }
.phboard input[type=range]::-moz-range-progress { height: 4px; border-radius: 999px; background: var(--accent); }
.phboard input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: var(--surface-50, #f8f8fa); }
.phboard-check { display: flex; gap: 12px; align-items: center; justify-content: space-between; cursor: pointer; font-size: 13px; min-width: 0; }
.phboard input[type=checkbox].phboard-switch { -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 28px; min-width: 28px; height: 16px; margin: 0; padding: 0; border: 0; border-radius: 999px; background: var(--s600); cursor: pointer; transition: background-color .2s; }
.phboard input[type=checkbox].phboard-switch::before { content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: var(--sh-sm); transition: transform .25s var(--ease-spring, cubic-bezier(.34, 1.56, .64, 1)); }
.phboard input[type=checkbox].phboard-switch:checked { background: var(--accent); }
.phboard input[type=checkbox].phboard-switch:checked::before { transform: translateX(12px); }
.phboard-seg { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: var(--r-md); background: color-mix(in srgb, var(--bg-base, #08080a) 60%, transparent); box-shadow: inset 0 0 0 1px var(--line); max-width: 100%; align-self: flex-start; }
.phboard-seg button { flex: 1 0 auto; height: 26px; padding: 0 11px; border: 0; border-radius: calc(var(--r-md) - 2px); background: none; color: var(--muted); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: color .15s, background-color .2s, box-shadow .2s; }
.phboard-seg button:hover:not(.phboard-on) { color: var(--fg); }
.phboard-seg button.phboard-on { background: var(--s700); color: var(--fg); box-shadow: var(--sh-sm); }
.phboard-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; }
.phboard-btn { height: 32px; padding: 0 12px; border-radius: var(--r-md); border: 1px solid var(--line-strong); background: var(--s800); color: var(--fg); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; transition: background-color .15s, color .15s, transform .15s, box-shadow .15s, filter .15s; }
.phboard-btn:hover:not(:disabled) { background: var(--s700); }
.phboard-btn:active:not(:disabled) { transform: scale(.97); }
.phboard-btn:disabled { opacity: .45; cursor: default; }
.phboard-btn.phboard-sure { color: var(--warn-c); border-color: color-mix(in srgb, var(--warn-c) 50%, transparent); }
.phboard-small { height: 26px; padding: 0 9px; font-size: 12px; border-radius: var(--r-sm); }
.phboard-primary { background: var(--accent) !important; border-color: transparent; color: var(--accent-contrast, #fff) !important; box-shadow: 0 1px 0 rgba(255,255,255,.18) inset, 0 6px 16px -6px var(--accent); }
.phboard-primary:hover:not(:disabled) { filter: brightness(1.1); }
.phboard-ghost { background: none; border-color: transparent; color: var(--muted); }
.phboard-ghost:hover:not(:disabled) { background: var(--hover); color: var(--fg); }
.phboard-icon { width: 32px; padding: 0; flex: none; }
.phboard-link { border: 0; background: none; padding: 0; color: var(--acc); font: inherit; font-size: 12.5px; cursor: pointer; align-self: flex-start; }
.phboard-link:hover { text-decoration: underline; }
.phboard-more > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 7px; font-size: 13.5px; font-weight: 600; }
.phboard-more > summary::-webkit-details-marker { display: none; }
.phboard-more > summary::before { content: ''; width: 5px; height: 5px; flex: none; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(-45deg); transition: transform .2s var(--ease); margin: 0 3px 0 1px; opacity: .7; }
.phboard-more[open] > summary::before { transform: rotate(45deg); }
.phboard-more[open] > summary { margin-bottom: 12px; }
.phboard-more-body { display: flex; flex-direction: column; gap: 12px; }
.phboard-saved { display: flex; flex-direction: column; gap: 2px; max-height: 260px; overflow-y: auto; }
.phboard-saved-row { display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 8px; border-radius: var(--r-md); }
.phboard-saved-row:hover { background: var(--hover); }
.phboard-saved-name { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.phboard-saved-name b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phboard-saved-name span { font-size: 11.5px; color: var(--dimmer); }
.phboard-empty { font-size: 12.5px; color: var(--dimmer); }

/* ── The box over the video (an overlay: click-through but for its buttons) ── */
.phboard-hud { position: absolute; top: calc(var(--ph-controls-top, 0px) + 12px); left: 12px; width: min(330px, calc(100% - 24px)); padding: 10px 12px; border-radius: 12px; background: rgba(14, 14, 18, .84); color: #f4f4f6; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08); font: 13px/1.4 system-ui, sans-serif; display: flex; flex-direction: column; gap: 7px; opacity: 0; transform: translateY(-6px); transition: opacity .25s ease, transform .25s ease; }
.phboard-hud.phboard-hud-on { opacity: 1; transform: none; }
.phboard-hud[hidden] { display: none; }
.phboard-hud:not(.phboard-hud-on) button { pointer-events: none; }
.phboard-hud-head { display: flex; align-items: center; gap: 9px; min-width: 0; }
.phboard-hud .phboard-badge { width: 28px; height: 28px; border-radius: 8px; background: color-mix(in srgb, var(--hue) 30%, #15151b); color: color-mix(in srgb, var(--hue) 70%, #fff); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 70%, transparent); }
.phboard-hud-titles { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.phboard-hud-kicker { font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.55); }
.phboard-hud-name { font-weight: 650; font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phboard-hud-time { font: 700 18px system-ui, sans-serif; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.phboard-hud-detail { font-size: 12px; color: rgba(255,255,255,.75); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phboard-hud-task { font-size: 14px; font-weight: 600; white-space: normal; color: #fff; }
.phboard-hud .phboard-bar { height: 4px; background: rgba(255,255,255,.14); }
.phboard-hud-actions { display: flex; gap: 6px; }
.phboard-hud-actions button { pointer-events: auto; flex: 1; height: 30px; border-radius: 8px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.08); color: #fff; font: 600 12.5px system-ui, sans-serif; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background-color .15s, transform .15s; }
.phboard-hud-actions button:hover:where(:enabled) { background: rgba(255,255,255,.16); }
.phboard-hud-actions button:active:where(:enabled) { transform: scale(.97); }
.phboard-hud-actions button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.phboard-hud-actions button.phboard-hud-go { background: var(--accent); border-color: transparent; color: var(--accent-contrast, #fff); }
.phboard-hud-actions button:disabled { opacity: .5; cursor: default; }
@media (prefers-reduced-motion: reduce) { .phboard-hud, .phboard-hud-actions button { transition: none; } }
.phboard-hud-roll { display: flex; align-items: center; gap: 10px; }
.phboard-hud .phboard-die { box-shadow: inset 0 -3px 0 rgba(0,0,0,.12), 0 0 0 1px rgba(0,0,0,.08); }
@media (max-width: 520px) { .phboard-hud { left: 8px; top: calc(var(--ph-controls-top, 0px) + 8px); width: min(280px, calc(100% - 16px)); padding: 8px 10px; gap: 5px; } .phboard-hud-time { font-size: 15px; } }
`
