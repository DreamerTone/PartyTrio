// node tools/test/guests.mjs out/ — a handoff and a goodbye, three frames each.
import { lab } from './lab.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const out = process.argv[2] ?? 'out'
mkdirSync(out, { recursive: true })
const { p, step, shot, log, end } = await lab({ port: 9846 })
const after = async (ms, name) => {
  const count = await p.evaluate(ms => {
    while (ms > 16) { T.advance(.016); ms -= 16 }
    if (ms) T.advance(ms / 1000)
    return T.hud.coins
  }, ms)
  if (name) await shot(out + '/' + name + '.png')
  return count
}

try {
  await step(1)
  await p.evaluate(() => {
    T.controls.press('play')
    const s = T.game.s
    s.nextGuest = 1e6
    T.game.inputs[1] = { direction: 0 }
    T.game.inputs[2] = { direction: 0 }
    window.notes = []
    window.rings = []
    const hear = T.hud.hear
    T.hud.hear = (e, time) => {
      if (e.type === 'served') rings.push(e.straight)
      hear(e, time)
    }
    const play = T.audio.play
    T.audio.play = (name, ...args) => {
      if (name === 'coin') notes.push(args[2])
      play(name, ...args)
    }
    window.order = (i, kind) => {
      const g = s.guests[i]
      T.seatGuest(s, g)
      Object.assign(g, { kind, size: 7, order: [1, 4, 6, 8, 7, 4, 2, ...Array(41).fill(0)] })
    }
    window.serve = (i, plate, off = 0) => {
      const g = s.guests[i], p = s.plates[plate]
      p.x = g.x
      for (let j = 0; j < g.size; j++) T.addLayer(s, p, g.order[j], j === 2 ? off : 0)
    }
  })
  await after(1400)
  await p.evaluate(() => order(1, 0))
  await after(350, 'hello-run')
  await after(470, 'hello-jump')
  await after(900)
  await p.evaluate(() => serve(1, 0))
  assert.equal(await after(210, 'served-1'), 0)
  assert.equal(await after(470, 'served-2'), 0)
  const midway = await after(350, 'served-3')
  assert(midway > 0 && midway < 12)
  assert.equal(await after(420), 12)
  const rates = await p.evaluate(() => notes)
  // WebKit and Node round the last bit of exponentiation differently.
  assert.equal(rates.length, 12)
  rates.forEach((rate, i) => assert(Math.abs(rate - 1.059 ** i) < 1e-12))
  await after(580, 'goodbye-1')
  await after(470, 'goodbye-2')
  await after(180, 'goodbye-3')
  // An average offset under two pixels doesn't make every layer perfect.
  await p.evaluate(() => { order(0, 1); order(2, 5) })
  await after(1600)
  await p.evaluate(() => { notes.length = 0; serve(0, 0, 6) })
  const before = await after(140)
  await p.evaluate(() => serve(2, 1))
  assert.equal(await after(500), before)
  assert.equal(await after(1020), before + 24)
  assert.equal(await p.evaluate(() => notes.length), 24)
  assert.deepEqual(await p.evaluate(() => rings), [true, false, true])
  await p.evaluate(() => { order(1, 3); T.game.s.guests[1].left = 360 })
  await after(3620, 'angry')
  await after(400, 'stamp')
  // Put the last layer on at the guest's feet. Even with a larger
  // reward only twelve coins fly. Finish the day during the next payout.
  await p.evaluate(() => {
    notes.length = 0
    window.land = off => {
      order(0, 1)
      const s = T.game.s, g = s.guests[0], p = s.plates[0]
      g.size = 10
      g.order.splice(6, 4, 7, 8, 6, 2)
      p.x = g.x
      for (let j = 0; j < g.size - 1; j++) T.addLayer(s, p, g.order[j], 0)
      const f = T.addFood(s, 2, 'air', p.x + off, p.y - 5 - T.stackHeight(p))
      f.aim = 0
    }
    land(0)
  })
  assert.equal(await after(450), 36)
  assert.equal(await after(920), 51)
  assert.equal(await p.evaluate(() => notes.length), 12)
  await after(1500)
  await p.evaluate(() => land(6))
  assert.equal(await after(190), 51)
  assert.deepEqual(await p.evaluate(() => rings.slice(-2)), [true, false])
  await p.evaluate(() => { order(2, 2); T.game.s.clock = T.dayLength(T.game.s.day) })
  assert.equal(await after(20), 66)
  await after(2300)
  await p.evaluate(() => serve(2, 1))
  assert.equal(await after(200), 66)
  assert.equal(await after(1300), 78)
  assert.deepEqual(log.filter(s => !s.includes('404')), [])
  console.log('Coin arrivals, twelve pitches and overlapping awards passed')
} finally { await end() }
