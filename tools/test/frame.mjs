// node tools/test/frame.mjs — same kitchen and camera on each run. Read a
// pixel after each group so times include the actual WebGL work, not just JS.
import { lab } from './lab.mjs'
import assert from 'node:assert/strict'
const { p, step, end, log } = await lab({ port: 9851, extra: 'Object.assign(T, { gl, budget, resize })' })
try {
  await step(1)
  const result = await p.evaluate(() => {
    let seed = 17171
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    const { gl, game, picture, weather, day, controls, budget } = T
    controls.press('play')
    const s = game.s
    s.day = 9
    s.clock = 30 * T.second
    s.nextGuest = Infinity
    s.people.fill(true)
    T.room.seat = 1 // Day nine puts green at the grill.
    T.closeup.follow(1)
    s.tick = 1440
    for (let i = 0; i < 3; i++) {
      T.seatGuest(s, i)
      s.guests[i].since = 400
      s.cooks[i].seat = i
      Object.assign(s.grill[i], { open: true, kind: 3, ticks: 100 })
      const p = s.plates[i]
      while (p.count < s.guests[i].size - 1) {
        p.kinds[p.count] = s.guests[i].order[p.count]
        p.marks[p.count++] = 1
      }
    }
    for (let i = 0; i < 175; i++) T.advance(1 / 60)
    if (!T.closeup.on) throw Error('close-up did not open')
    const frame = () => {
      T.advance(1 / 60)
      day.paint(5)
      day.storm = 1
      weather.update(s, 0, budget.level)
      day.lamps = day.flash = 1
      T.draw()
    }
    const pixel = new Uint8Array(4)
    const flush = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    const median = a => +a.sort((x, y) => x - y)[Math.floor(a.length / 2)].toFixed(2)
    const run = n => {
      const t = performance.now()
      for (let i = 0; i < n; i++) frame()
      flush()
      return (performance.now() - t) / n
    }
    run(8)
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const metrics = { device: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      size: [picture.width, picture.height], lamps: picture.lampCount, sprites: picture.count,
      runs: picture.runs.length, layers: s.plates.map(p => p.count), orders: s.guests.map(g => g.size) }
    // Separate passes using the renderer's framebuffer order. Each pass
    // incurs one extra wait for readback here, excluded in whole-frame times.
    const passes = {}, bind = gl.bindFramebuffer.bind(gl)
    let last, at
    const mark = () => {
      flush()
      const t = performance.now()
      if (last) (passes[last] ??= []).push(t - at)
      at = t
    }
    const buffers = new Map()
    gl.bindFramebuffer = (target, fb) => {
      if (!buffers.has(fb)) buffers.set(fb, buffers.size)
      const key = ['sprites', 'light', 'glow', 'glow', 'glow', 'glow', 'finish'][buffers.get(fb)]
      if (key !== last) { mark(); last = key }
      bind(target, fb)
    }
    for (let i = 0; i < 15; i++) { last = 'update'; at = performance.now(); frame(); mark() }
    gl.bindFramebuffer = bind
    metrics.passMs = Object.fromEntries(Object.entries(passes).map(([k, a]) => [k, median(a)]))
    metrics.frameMs = median(Array.from({ length: 9 }, () => run(8)))
    metrics.error = gl.getError()
    return metrics
  })
  console.log(result)
  assert.equal(result.error, 0)
  assert(result.layers.every((h, i) => h === result.orders[i] - 1))
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
} finally { await end() }
