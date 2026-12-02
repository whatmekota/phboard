import type { PoolFilter } from './config'
import type { LibraryClip, LibraryClipList, LibraryVideo } from './types'

/** Which videos a tile can pick from, and picking one. */

const BANDS: Record<PoolFilter['intensity'], ReadonlySet<string> | null> = {
  'any': null,
  'gentle': new Set(['gentle']),
  'medium': new Set(['medium']),
  'intense': new Set(['intense']),
  'gentle-medium': new Set(['gentle', 'medium']),
  'medium-intense': new Set(['medium', 'intense']),
}

export function inPool(v: LibraryVideo, f: PoolFilter): boolean {
  if (f.scripted && !v.hasScript)
    return false
  if (f.starred && !v.starred)
    return false
  const tags = v.tags ?? []
  if (f.include.length && !f.include.some(t => tags.includes(t)))
    return false
  if (f.exclude.some(t => tags.includes(t)))
    return false
  if (f.playlist && !(v.playlists ?? []).includes(f.playlist))
    return false
  const bands = BANDS[f.intensity]
  if (bands && !(v.intensity && bands.has(v.intensity.band)))
    return false
  return true
}

/** The pool; `widened` when nothing matched and it fell back to every video (with a script, if any have one). */
export function poolOf(videos: LibraryVideo[], f: PoolFilter): { videos: LibraryVideo[], widened: boolean } {
  const hit = videos.filter(v => inPool(v, f))
  if (hit.length)
    return { videos: hit, widened: false }
  const scripted = videos.filter(v => v.hasScript)
  return { videos: scripted.length ? scripted : videos, widened: videos.length > 0 }
}

/** One of `items`, leaving out the ones in `recent` while there are others. */
export function pickFresh<T>(items: T[], key: (t: T) => string, recent: readonly string[], r: () => number = Math.random): T | null {
  if (!items.length)
    return null
  const fresh = items.filter(t => !recent.includes(key(t)))
  const from = fresh.length ? fresh : items
  return from[Math.floor(r() * from.length)]
}

/** The clips a Clip tile can pick from: one list's (in any order) or all of them, only those whose video is still in the library. */
export function clipPool(clips: LibraryClip[], lists: LibraryClipList[], listId: string, videoIds: ReadonlySet<string>): LibraryClip[] {
  const usable = clips.filter(c => videoIds.has(c.videoId) && c.end > c.start)
  if (!listId)
    return usable
  const list = lists.find(l => l.id === listId)
  if (!list)
    return usable
  const ids = new Set(list.clipIds)
  return usable.filter(c => ids.has(c.id))
}

/**
 * Where a timed video tile starts and how long it plays: a random point
 * that leaves room for the whole time when it can, else the beginning.
 */
export function window(durationS: number | null, wantS: number, startAt: 'start' | 'random', r: () => number = Math.random): { start: number, seconds: number } {
  const d = durationS && durationS > 0 ? durationS : null
  if (!d)
    return { start: 0, seconds: wantS }
  const seconds = Math.min(wantS, Math.max(5, d - 1))
  if (startAt === 'start')
    return { start: 0, seconds }
  const room = d - seconds - 2
  return { start: room > 0 ? Math.floor(r() * room) : 0, seconds }
}
