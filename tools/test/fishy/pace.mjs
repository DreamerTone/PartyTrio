// A slow device gets fewer pixels. One that only saves its battery keeps them.
import assert from 'node:assert/strict'
import { open, night, clean } from './lab.mjs'
const l = await open(9891, { width: 360, height: 250 })
try {
  await night(l.p, 1)
  const widths = await l.p.evaluate(() => {
    const canvas = T.gl.canvas, full = canvas.width, seen = []
    const go = (seconds, pace) => {
      for (let t = 0; t < seconds;) {
        const ms = pace(canvas.width / full)
        __step(1, ms)
        t += ms / 1000
      }
      seen.push(+(canvas.width / full).toFixed(2))
    }
    go(40, () => 16.7)
    go(20, () => 33.4)
    go(20, () => 33.4)
    go(5, () => 16.7)
    go(12, k => 34 * k * k)
    go(12, k => 34 * k * k)
    return seen
  })
  console.log(widths)
  assert.equal(widths[0], 1)
  assert.equal(widths[1], 1)
  assert.equal(widths[2], 1)
  assert.equal(widths[3], 1)
  assert(widths[4] < .8 && widths[5] < .9)
  await clean(l)
} finally { await l.end() }
