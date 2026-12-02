/**
 * The page and the box over the video, on playhound's theme variables as
 * its own views are drawn: raised cards on the panel background, a
 * segmented control, switches and thin filled sliders. Tile colours are the
 * same in every theme; their fills are mixed into the theme's card colour so
 * they sit right in light and dark. Every variable has a fallback.
 */
export const CSS = `
.phb-root { display: flex; min-height: 0; outline: none; }
.phb {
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
.phb * { box-sizing: border-box; }
.phb p { margin: 0; }
.phb h2 { margin: 0; font-size: 13.5px; font-weight: 600; letter-spacing: -.005em; }
.phb h3 { margin: 0; font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--dimmer); }
.phb svg { flex: none; }
.phb :is(button, input, select, summary):focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 60%, transparent); outline-offset: 1px; }

/* ── Header ── */
.phb-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 16px; border-bottom: 1px solid var(--line); flex: none; }
.phb-brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 650; font-size: 15px; letter-spacing: -.01em; white-space: nowrap; }
.phb-brand-mark { width: 28px; height: 28px; border-radius: var(--r-md); display: inline-flex; align-items: center; justify-content: center; color: var(--acc); background: var(--soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent); }
.phb-rules { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; }
.phb-spacer { flex: 1 1 0; }
.phb-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.phb-code { font: 600 12px ui-monospace, SFMono-Regular, Consolas, monospace; letter-spacing: .06em; }

/* ── Layout ── */
.phb-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 340px); gap: 14px; padding: 14px 16px 20px; align-items: start; }
.phb-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.phb-card { background: var(--s850); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 14px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.phb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.phb-boardcard { padding: 10px; gap: 10px; }
.phb-narrow .phb-main { grid-template-columns: minmax(0, 1fr); }
.phb-narrow .phb-side { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); align-items: start; }
.phb-phone .phb-head { padding: 8px 12px; }
.phb-phone .phb-main { padding: 10px 12px 12px; gap: 10px; }
.phb-phone .phb-side { display: flex; align-items: stretch; }
.phb-phone .phb-card { padding: 12px; }
.phb-phone .phb-boardcard { padding: 6px; }
.phb-phone .phb-brand-name { display: none; }
.phb-phone .phb-rules { order: 9; flex-basis: 100%; }
/* On a phone the die and Roll ride along at the bottom. */
.phb-dock { position: sticky; bottom: 0; z-index: 6; margin-top: auto; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--s900) 94%, transparent); border-top: 1px solid var(--line); box-shadow: 0 -10px 24px -16px rgba(0,0,0,.5); }
.phb-dock .phb-play { background: none; border: 0; padding: 0; border-radius: 0; }
.phb-dock .phb-note { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 0; }
.phb-dock .phb-note:empty { display: none; }

/* ── The board ── */
.phb-board-wrap { position: relative; width: 100%; }
.phb-board { display: block; width: 100%; height: auto; overflow: visible; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.phb-road { fill: none; stroke: color-mix(in srgb, var(--fg) 8%, transparent); stroke-linecap: round; stroke-linejoin: round; }
.phb-road-dots { fill: none; stroke: color-mix(in srgb, var(--fg) 16%, transparent); stroke-linecap: round; stroke-linejoin: round; }
.phb-tile { cursor: pointer; }
.phb-tile-box { fill: color-mix(in srgb, var(--hue) 15%, var(--s850)); stroke: color-mix(in srgb, var(--hue) 62%, var(--s850)); stroke-width: 3; transition: fill .2s, stroke .2s; }
.phb-tile:hover .phb-tile-box { fill: color-mix(in srgb, var(--hue) 26%, var(--s850)); }
.phb-tile-icon { color: color-mix(in srgb, var(--hue) 78%, var(--fg)); }
.phb-tile-num { fill: var(--dimmer); font: 600 15px system-ui, sans-serif; text-anchor: middle; pointer-events: none; }
.phb-tile[data-big] .phb-tile-box { stroke-width: 4; }
.phb-glyph[data-big] .phb-tile-num { fill: color-mix(in srgb, var(--hue) 70%, var(--fg)); font-size: 14px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.phb-tile[data-past] .phb-tile-box { fill: color-mix(in srgb, var(--hue) 7%, var(--s850)); stroke: color-mix(in srgb, var(--hue) 30%, var(--s850)); }
.phb-glyph[data-past] .phb-tile-icon { opacity: .55; }
.phb-tile[data-here] .phb-tile-box { stroke: var(--acc); stroke-width: 5; }
.phb-tile[data-picked] .phb-tile-box { stroke: var(--fg); stroke-dasharray: 8 6; }
.phb-finish-flag { fill: color-mix(in srgb, var(--hue) 25%, var(--s850)); }
.phb-jump { fill: none; stroke-width: 5.5; stroke-linecap: round; pointer-events: none; opacity: .92; }
.phb-jump-halo { fill: none; stroke: var(--s850); stroke-width: 10; stroke-linecap: round; opacity: .7; pointer-events: none; }
.phb-glyph { pointer-events: none; }
.phb-jump[data-dir=ahead] { stroke: #2bb24c; }
.phb-jump[data-dir=back] { stroke: #f2711c; stroke-dasharray: 14 9; }
.phb-arrowhead-ahead { fill: #2bb24c; }
.phb-arrowhead-back { fill: #f2711c; }
.phb-token { pointer-events: none; transition: transform .17s var(--ease); }
.phb-token[data-glide] { transition: none; }
.phb-token-body { animation: none; transform-box: fill-box; transform-origin: 50% 100%; }
.phb-token[data-hop] .phb-token-body { animation: phb-hop .19s ease-out; }
.phb-token-head { fill: var(--accent); stroke: #fff; stroke-width: 4; }
.phb-token-base { fill: color-mix(in srgb, var(--accent) 75%, #000); stroke: #fff; stroke-width: 4; }
.phb-token-shadow { fill: rgba(0,0,0,.28); }
@keyframes phb-hop { 0% { transform: translateY(0) scale(1, 1); } 40% { transform: translateY(-14px) scale(.96, 1.04); } 85% { transform: translateY(0) scale(1.06, .94); } 100% { transform: none; } }
.phb-here-ring { fill: none; stroke: var(--accent); stroke-width: 4; opacity: 0; pointer-events: none; transform-box: fill-box; transform-origin: center; }
.phb-here-ring[data-on] { animation: phb-ring 1.6s ease-out infinite; }
@keyframes phb-ring { 0% { opacity: .7; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) { .phb-here-ring[data-on] { animation: none; opacity: .5; } .phb-token[data-hop] .phb-token-body { animation: none; } }
.phb-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; padding: 2px 4px 2px; }
.phb-legend-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
.phb-legend-item i { width: 18px; height: 18px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--hue) 18%, var(--s850)); color: color-mix(in srgb, var(--hue) 78%, var(--fg)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 55%, transparent); }

/* ── Play: status, the die, Roll ── */
.phb-status { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.phb-pill { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--fg) 6%, transparent); color: var(--muted); font-size: 11.5px; font-weight: 500; white-space: nowrap; font-variant-numeric: tabular-nums; }
.phb-pill b { color: var(--fg); font-weight: 650; }
.phb-pill[data-tone=acc] { background: var(--soft); color: var(--acc); }
.phb-pill[data-tone=warn] { background: color-mix(in srgb, var(--warn-c) 14%, transparent); color: color-mix(in srgb, var(--warn-c) 80%, var(--fg)); }
.phb-rollrow { display: flex; align-items: center; gap: 14px; }
.phb-roll-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.phb-note { font-size: 12.5px; color: var(--muted); min-height: 18px; }
.phb-note b { color: var(--fg); }
.phb-roll { height: 44px; width: 100%; font-size: 15px !important; font-weight: 700 !important; letter-spacing: .01em; }
.phb-kbd { font: 500 10.5px ui-monospace, SFMono-Regular, Consolas, monospace; padding: 1px 5px; border-radius: 4px; background: rgba(255,255,255,.18); color: inherit; opacity: .85; }
.phb-dock .phb-rollrow { gap: 12px; }
.phb-dock .phb-status { margin-bottom: 8px; }

/* The die */
.phb-die { position: relative; flex: none; width: 64px; height: 64px; border-radius: 16px; background: linear-gradient(160deg, #ffffff, #e7e8ee); box-shadow: inset 0 -4px 0 rgba(0,0,0,.12), 0 6px 14px -6px rgba(0,0,0,.45), 0 0 0 1px rgba(0,0,0,.08); display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); padding: 10px; gap: 2px; color: #1c1d24; }
.phb-die[data-size=sm] { width: 40px; height: 40px; border-radius: 11px; padding: 6px; }
.phb-die i { display: block; width: 100%; height: 100%; border-radius: 50%; background: currentColor; transform: scale(.78); opacity: 0; }
.phb-die i[data-on] { opacity: 1; }
.phb-die-num { position: absolute; inset: 0; display: grid; place-items: center; font: 800 28px system-ui, sans-serif; letter-spacing: -.02em; }
.phb-die[data-size=sm] .phb-die-num { font-size: 18px; }
.phb-die[data-rolling] { animation: phb-tumble .75s cubic-bezier(.3, .7, .4, 1); }
.phb-die[data-quick] { animation-duration: .2s; }
.phb-die[data-skip] { opacity: .45; }
.phb-die[data-blank] .phb-die-num { color: #9a9cab; }
@keyframes phb-tumble { 0% { transform: translateY(-8px) rotate(-30deg) scale(.86); } 25% { transform: translateY(2px) rotate(55deg) scale(1.04); } 50% { transform: translateY(-5px) rotate(150deg) scale(.95); } 75% { transform: translateY(1px) rotate(300deg) scale(1.03); } 100% { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .phb-die[data-rolling] { animation: none; } }

/* ── The tile card ── */
.phb-tilecard { gap: 10px; }
.phb-tc-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
.phb-badge { width: 36px; height: 36px; flex: none; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--hue) 18%, var(--s850)); color: color-mix(in srgb, var(--hue) 80%, var(--fg)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 55%, transparent); }
.phb-tc-titles { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.phb-tc-kicker { font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--dimmer); }
.phb-tc-name { font-size: 15px; font-weight: 650; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phb-tc-body { font-size: 13px; color: var(--muted); }
.phb-tc-detail { font-size: 14px; font-weight: 550; color: var(--fg); overflow-wrap: anywhere; }
.phb-tc-task { font-size: 17px; font-weight: 650; line-height: 1.35; color: var(--fg); overflow-wrap: anywhere; }
.phb-bar { height: 6px; border-radius: 999px; background: var(--s700); overflow: hidden; }
.phb-bar span { display: block; height: 100%; width: 0; border-radius: inherit; background: var(--hue, var(--accent)); transition: width .25s linear; }
.phb-count { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-variant-numeric: tabular-nums; }
.phb-count b { font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.phb-count span { font-size: 12px; color: var(--muted); }
.phb-tc-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.phb-tc-actions > .phb-btn { flex: 1 1 auto; }
.phb-result { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding: 6px 0 2px; }
.phb-result-icon { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; color: #1c1300; background: radial-gradient(circle at 35% 30%, #ffe79a, #e3b341); box-shadow: 0 8px 22px -8px #e3b341; }
.phb-result h2 { font-size: 18px; }
.phb-result p { color: var(--muted); }

/* ── Controls (as playhound's) ── */
.phb-row { display: flex; gap: 6px; align-items: center; }
.phb-row > .phb-input { flex: 1; min-width: 0; }
.phb-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.phb-label { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 500; color: var(--muted); }
.phb-label b { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.phb-hint { font-size: 11.5px; line-height: 1.4; color: var(--dimmer); }
.phb-input { height: 32px; padding: 0 10px; border-radius: var(--r-md); border: 1px solid var(--line-strong); background: var(--s900); color: var(--fg); font: inherit; min-width: 0; width: 100%; transition: border-color .15s, box-shadow .15s; }
.phb-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--soft); }
.phb-input.phb-mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; text-transform: uppercase; letter-spacing: .06em; }
.phb-input[aria-invalid=true] { border-color: var(--danger-c); }
.phb input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; height: 16px; margin: 0; cursor: pointer; min-width: 0; width: 100%; }
.phb input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: linear-gradient(to right, var(--accent) 0%, var(--accent) var(--pct, 0%), var(--s700) var(--pct, 0%), var(--s700) 100%); }
.phb input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; margin-top: -5px; border-radius: 50%; background: var(--surface-50, #f8f8fa); box-shadow: 0 0 0 1px rgba(0,0,0,.15), var(--sh-sm); transition: transform .12s var(--ease); }
.phb input[type=range]:hover::-webkit-slider-thumb { transform: scale(1.15); }
.phb input[type=range]:focus-visible { outline: none; }
.phb input[type=range]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 4px var(--soft); }
.phb input[type=range]::-moz-range-track { height: 4px; border-radius: 999px; background: var(--s700); }
.phb input[type=range]::-moz-range-progress { height: 4px; border-radius: 999px; background: var(--accent); }
.phb input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: var(--surface-50, #f8f8fa); }
.phb-check { display: flex; gap: 12px; align-items: center; justify-content: space-between; cursor: pointer; font-size: 13px; min-width: 0; }
.phb input[type=checkbox].phb-switch { -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 28px; min-width: 28px; height: 16px; margin: 0; padding: 0; border: 0; border-radius: 999px; background: var(--s600); cursor: pointer; transition: background-color .2s; }
.phb input[type=checkbox].phb-switch::before { content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: var(--sh-sm); transition: transform .25s var(--ease-spring, cubic-bezier(.34, 1.56, .64, 1)); }
.phb input[type=checkbox].phb-switch:checked { background: var(--accent); }
.phb input[type=checkbox].phb-switch:checked::before { transform: translateX(12px); }
.phb-seg { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: var(--r-md); background: color-mix(in srgb, var(--bg-base, #08080a) 60%, transparent); box-shadow: inset 0 0 0 1px var(--line); max-width: 100%; align-self: flex-start; }
.phb-seg button { flex: 1 0 auto; height: 26px; padding: 0 11px; border: 0; border-radius: calc(var(--r-md) - 2px); background: none; color: var(--muted); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: color .15s, background-color .2s, box-shadow .2s; }
.phb-seg button:hover:not(.phb-on) { color: var(--fg); }
.phb-seg button.phb-on { background: var(--s700); color: var(--fg); box-shadow: var(--sh-sm); }
.phb-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; }
.phb-btn { height: 32px; padding: 0 12px; border-radius: var(--r-md); border: 1px solid var(--line-strong); background: var(--s800); color: var(--fg); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; transition: background-color .15s, color .15s, transform .15s, box-shadow .15s, filter .15s; }
.phb-btn:hover:not(:disabled) { background: var(--s700); }
.phb-btn:active:not(:disabled) { transform: scale(.97); }
.phb-btn:disabled { opacity: .45; cursor: default; }
.phb-btn.phb-sure { color: var(--warn-c); border-color: color-mix(in srgb, var(--warn-c) 50%, transparent); }
.phb-small { height: 26px; padding: 0 9px; font-size: 12px; border-radius: var(--r-sm); }
.phb-primary { background: var(--accent) !important; border-color: transparent; color: var(--accent-contrast, #fff) !important; box-shadow: 0 1px 0 rgba(255,255,255,.18) inset, 0 6px 16px -6px var(--accent); }
.phb-primary:hover:not(:disabled) { filter: brightness(1.1); }
.phb-ghost { background: none; border-color: transparent; color: var(--muted); }
.phb-ghost:hover:not(:disabled) { background: var(--hover); color: var(--fg); }
.phb-icon { width: 32px; padding: 0; flex: none; }
.phb-link { border: 0; background: none; padding: 0; color: var(--acc); font: inherit; font-size: 12.5px; cursor: pointer; align-self: flex-start; }
.phb-link:hover { text-decoration: underline; }
.phb-more > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 7px; font-size: 13.5px; font-weight: 600; }
.phb-more > summary::-webkit-details-marker { display: none; }
.phb-more > summary::before { content: ''; width: 5px; height: 5px; flex: none; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(-45deg); transition: transform .2s var(--ease); margin: 0 3px 0 1px; opacity: .7; }
.phb-more[open] > summary::before { transform: rotate(45deg); }
.phb-more[open] > summary { margin-bottom: 12px; }
.phb-more-body { display: flex; flex-direction: column; gap: 12px; }
.phb-saved { display: flex; flex-direction: column; gap: 2px; max-height: 260px; overflow-y: auto; }
.phb-saved-row { display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 8px; border-radius: var(--r-md); }
.phb-saved-row:hover { background: var(--hover); }
.phb-saved-name { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.phb-saved-name b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phb-saved-name span { font-size: 11.5px; color: var(--dimmer); }
.phb-empty { font-size: 12.5px; color: var(--dimmer); }

/* ── The box over the video (an overlay: click-through but for its buttons) ── */
.phb-hud { position: absolute; top: calc(var(--ph-controls-top, 0px) + 12px); left: 12px; width: min(330px, calc(100% - 24px)); padding: 10px 12px; border-radius: 12px; background: rgba(14, 14, 18, .84); color: #f4f4f6; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08); font: 13px/1.4 system-ui, sans-serif; display: flex; flex-direction: column; gap: 7px; transition: opacity .25s, transform .25s; }
.phb-hud[hidden] { display: none; }
.phb-hud-head { display: flex; align-items: center; gap: 9px; min-width: 0; }
.phb-hud .phb-badge { width: 28px; height: 28px; border-radius: 8px; background: color-mix(in srgb, var(--hue) 30%, #15151b); color: color-mix(in srgb, var(--hue) 70%, #fff); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hue) 70%, transparent); }
.phb-hud-titles { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.phb-hud-kicker { font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.55); }
.phb-hud-name { font-weight: 650; font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phb-hud-time { font: 700 18px system-ui, sans-serif; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.phb-hud-detail { font-size: 12px; color: rgba(255,255,255,.75); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.phb-hud-task { font-size: 14px; font-weight: 600; white-space: normal; color: #fff; }
.phb-hud .phb-bar { height: 4px; background: rgba(255,255,255,.14); }
.phb-hud-actions { display: flex; gap: 6px; }
.phb-hud-actions button { pointer-events: auto; flex: 1; height: 30px; border-radius: 8px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.08); color: #fff; font: 600 12.5px system-ui, sans-serif; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.phb-hud-actions button:hover { background: rgba(255,255,255,.16); }
.phb-hud-actions button.phb-hud-go { background: var(--accent); border-color: transparent; color: var(--accent-contrast, #fff); }
.phb-hud-actions button:disabled { opacity: .5; cursor: default; }
.phb-hud-roll { display: flex; align-items: center; gap: 10px; }
.phb-hud .phb-die { box-shadow: inset 0 -3px 0 rgba(0,0,0,.12), 0 0 0 1px rgba(0,0,0,.08); }
@media (max-width: 520px) { .phb-hud { left: 8px; top: calc(var(--ph-controls-top, 0px) + 8px); width: min(280px, calc(100% - 16px)); padding: 8px 10px; gap: 5px; } .phb-hud-time { font-size: 15px; } }
`
