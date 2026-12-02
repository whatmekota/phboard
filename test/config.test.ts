import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { standing } from '../src/achievements.ts'
import { DEFAULT_TASKS, parseTags, parseTasks, readConfig, surprise } from '../src/config.ts'
import { clipPool, inPool, window } from '../src/pool.ts'
import { rng } from '../src/rng.ts'

const env = { edges: false, clips: false }

describe('settings', () => {
  it('have sensible defaults', () => {
    const c = readConfig({}, env)
    assert.equal(c.mode, 'classic')
    assert.equal(c.dieMax, 6)
    assert.equal(c.exactFinish, false)
    assert.deepEqual(c.shape, { length: 40, fwd: 3, back: 3, maxJump: 10 })
    assert.ok(c.weights.video > 0 && c.weights.rest > 0 && c.weights.task > 0)
    assert.deepEqual(c.task.list, parseTasks(DEFAULT_TASKS))
    assert.equal(c.pool.scripted, true)
  })

  it('clamp what is out of range and order ranges given backwards', () => {
    const c = readConfig({ dieMax: 99, length: 3, jumpsFwd: -2, jumpMax: 50, videoMin: 300, videoMax: 30, speedMin: 90, speedMax: 110, mode: 'chess', intAmount: 500, edgeMin: 4, edgeMax: 2 }, env)
    assert.equal(c.dieMax, 10)
    assert.equal(c.shape.length, 15)
    assert.equal(c.shape.fwd, 0)
    assert.equal(c.shape.maxJump, 18)
    assert.deepEqual([c.video.minS, c.video.maxS], [30, 300])
    assert.equal(c.mode, 'classic')
    assert.equal(c.intensity.amount, 0.6)
    assert.deepEqual([c.edge.min, c.edge.max], [2, 4])
  })

  it('switch types off', () => {
    const c = readConfig({ t_task: false, t_skip: false, w_video: 10 }, env)
    assert.equal(c.weights.task, 0)
    assert.equal(c.weights.skip, 0)
    assert.equal(c.weights.video, 10)
  })

  it('read tags and tasks', () => {
    assert.deepEqual(parseTags(' POV, hmv,,pov '), ['pov', 'hmv'])
    assert.deepEqual(parseTasks('a\n\n  b  \r\nc'), ['a', 'b', 'c'])
    assert.deepEqual(parseTasks(''), [])
  })
})

describe('surprise me', () => {
  it('stays within sensible ranges and leaves the mode, the pool, the tasks and edge tiles alone', () => {
    for (let i = 0; i < 200; i++) {
      const p = surprise(rng(i), { clips: i % 2 === 0 })
      for (const k of ['mode', 'timedMin', 'poolTags', 'poolPlaylist', 'tasks', 't_edge', 'w_edge', 'edgeMin', 'toPlayer'])
        assert.ok(!(k in p), `${k} changed`)
      if (i % 2)
        assert.ok(!('t_clip' in p))
      const c = readConfig(p, { edges: false, clips: i % 2 === 0 })
      assert.ok(c.shape.length >= 20 && c.shape.length <= 60)
      assert.ok(c.dieMax >= 3 && c.dieMax <= 10)
      assert.ok(c.weights.video > 0)
      assert.ok(Object.values(c.weights).filter(w => w > 0).length >= 3)
      assert.ok(c.video.minS <= c.video.maxS)
      assert.ok(c.speed.min < 1 && c.speed.max > 1)
    }
  })
})

describe('the pool', () => {
  const v = (over: object) => ({ id: 'a.mp4', title: 'a', path: 'a.mp4', durationS: 300, width: null, height: null, sizeBytes: null, hasScript: true, starred: false, intensity: null, playlists: [], plays: 0, finishes: 0, watchedMin: 0, lastPlayedAt: null, tags: [], sourceUrl: null, ...over })
  const f = readConfig({}, env).pool

  it('filters by script, stars, tags, playlist and intensity', () => {
    assert.ok(inPool(v({}), f))
    assert.ok(!inPool(v({ hasScript: false }), f))
    assert.ok(!inPool(v({}), { ...f, starred: true }))
    assert.ok(inPool(v({ tags: ['pov'] }), { ...f, include: ['pov', 'x'] }))
    assert.ok(!inPool(v({ tags: ['vr'] }), { ...f, exclude: ['vr'] }))
    assert.ok(!inPool(v({ playlists: ['Other'] }), { ...f, playlist: 'Mine' }))
    assert.ok(!inPool(v({}), { ...f, intensity: 'gentle' }), 'not analysed yet')
    assert.ok(inPool(v({ intensity: { band: 'medium', meanSpm: 1, meanSpeed: 1, peakSpeed: 1 } }), { ...f, intensity: 'medium-intense' }))
  })

  it('picks clips of one list whose videos are still there', () => {
    const clips = [
      { id: 'c1', videoId: 'a.mp4', label: '', start: 1, end: 5, createdAt: 0 },
      { id: 'c2', videoId: 'gone.mp4', label: '', start: 1, end: 5, createdAt: 0 },
      { id: 'c3', videoId: 'a.mp4', label: '', start: 9, end: 20, createdAt: 0 },
    ]
    const lists = [{ id: 'L', name: 'L', clipIds: ['c2', 'c3'], createdAt: 0 }]
    const ids = new Set(['a.mp4'])
    assert.deepEqual(clipPool(clips, lists, '', ids).map(c => c.id), ['c1', 'c3'])
    assert.deepEqual(clipPool(clips, lists, 'L', ids).map(c => c.id), ['c3'])
  })

  it('starts a timed video where the whole time fits', () => {
    for (let i = 0; i < 50; i++) {
      const w = window(300, 120, 'random', rng(i))
      assert.ok(w.start >= 0 && w.start + w.seconds <= 300)
    }
    assert.deepEqual(window(60, 120, 'random', rng(1)), { start: 0, seconds: 59 })
    assert.deepEqual(window(null, 90, 'random'), { start: 0, seconds: 90 })
  })
})

describe('achievements', () => {
  it('come from the stats', () => {
    const s = standing({ rolls: 3, wins: 12, bestLaps: 2, bestTimed: 140, longestWin: 72, perfectWins: 0, tinyDieWins: 1, bestAhead: 4, bestBack: 11 })
    assert.equal(s.progress['wins-10'], 10)
    assert.equal(s.progress['laps-5'], 2)
    assert.equal(s.progress['timed-100'], 100)
    assert.deepEqual(s.earned.sort(), ['big-back', 'first-roll', 'first-win', 'long-board', 'tiny-die'])
  })
})
