// Feed slow and healthy display timestamps into the real frame budget,
// then check the actual draw calls and effects at each transition.
import { lab } from './lab.mjs'
import assert from 'node:assert/strict'
const { p, step, log, end } = await lab({ port: 9855, extra: 'window.B = { budget, gl, get quality() { return quality } }' })
try {
  await step(1)
  const levels = await p.evaluate(() => {
    let seed = 321
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    T.controls.press('play')
    const { gl, budget } = B, f = T.picture, s = T.game.s
    s.day = 3
    s.clock = 9 * T.second
    T.day.storm = 1
    s.nextGuest = 1e6
    let ms = 0, stats
    const viewport = gl.viewport.bind(gl), put = f.put, speck = f.speck
    gl.viewport = (x, y, w, h) => {
      if (w < f.width) stats.glow.push(w)
      viewport(x, y, w, h)
    }
    f.put = (name, ...args) => {
      if (name.startsWith('mark/')) stats.marks++
      if (name.startsWith('land/')) {
        stats.land++
        if (args[5] > 0 && args[5] < 1) stats.fading++
      }
      return put(name, ...args)
    }
    f.speck = (...args) => {
      if (args[0] === 1) stats.dust++
      if (args[0] === 0 && args[4] > 5 && args[8] === .42) stats.rain++
      speck(...args)
    }
    const count = () => {
      stats = { level: budget.level, detail: Math.round(B.quality * 100), glow: [], dust: 0, rain: 0, land: 0, marks: 0, fading: 0 }
      T.draw()
      return stats
    }
    const sample = () => {
      for (let i = 0; i < 100; i++) T.advance(1 / 60)
      T.place.travel = 40
      T.air.dust(100, 200, 300, 5)
      return count()
    }
    budget.sample(ms, true, true)
    const rows = [sample()]
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 80; j++) budget.sample(ms += 25, true, false)
      T.advance(.1)
      rows.push(count(), sample())
    }
    for (let j = 0; j < 2900; j++) budget.sample(ms += 16, false, false)
    rows.push(sample())
    if (gl.getError()) throw Error('WebGL budget transition')
    return rows
  })
  console.table(levels)
  const [full, blend, half, , thin, fade, sparse, back] = levels
  assert.deepEqual(levels.map(r => r.level), [0, 1, 1, 2, 2, 3, 3, 0])
  assert.deepEqual(levels.map(r => r.detail), [0, 20, 100, 120, 200, 220, 300, 0])
  assert.equal(blend.glow.length, 8)
  assert.equal(half.glow[0], Math.ceil(full.glow[0] / 2))
  assert(thin.dust < .7 * full.dust && thin.rain < .8 * full.rain)
  assert(fade.fading > 0 && fade.land === full.land)
  assert(sparse.marks === 0 && full.marks > 0)
  assert(sparse.land > full.land * .25 && sparse.land < full.land * .75)
  assert.equal(back.marks, full.marks)
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
} finally { await end() }
