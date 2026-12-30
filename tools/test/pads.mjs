// Emulate browser gamepads on the built page, including a held A and unplug.
import assert from 'node:assert/strict'
import { lab } from './lab.mjs'
const { p, end, log } = await lab({ port: 9856 })
try {
  const actual = await p.evaluate(() => {
    const pads = [0, 1, 2].map(index => ({ index, buttons: Array(16).fill(false), axes: [0, 0] }))
    Object.defineProperty(navigator, 'getGamepads', { value: () => pads })
    __step(1)
    const step = () => T.advance(1 / 60)
    const press = (id, b) => {
      pads[id].buttons[b] = true
      step()
      pads[id].buttons[b] = false
      step()
    }
    for (let i = 0; i < 50; i++) step()
    press(0, 0)
    const s = T.game.s
    press(1, 15)
    press(2, 15)
    for (let i = 0; i < 120; i++) step()
    T.draw()
    const seats = s.cooks.map(c => c.seat)
    pads[0].buttons[0] = true
    for (let i = 0; i < 45; i++) step()
    pads[0].buttons[0] = false
    step()
    const grill = s.grill.map(g => g.kind)
    s.grill[0].ticks = 1020
    press(0, 12)
    press(0, 0)
    s.warm[0].kind = 4
    press(0, 12)
    press(0, 0)
    // The last warm item has left. Focus returns to the grill below.
    for (let i = 0; i < 3; i++) press(0, 15)
    press(0, 0)
    const guest = s.cooks[0].seat
    press(0, 5)
    const right = s.cooks[0].seat
    press(0, 4)
    const left = s.cooks[0].seat
    press(0, 13)
    press(0, 14)
    press(0, 0)
    const last = s.foods.find(o => o.kind && o.from === 'tray')?.kind
    pads[1] = null
    step()
    return { seats, grill, side: s.grill[0].side, shelf: s.warm[0].kind, guest, right, left, last, people: s.people }
  })
  assert.deepEqual(actual, { seats: [0, 1, 2], grill: [3, 0, 0], side: 1, shelf: 0, guest: 1, right: 2, left: 1, last: 7, people: [true, false, true] })
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
  console.log('Three pads, A held once, tray, grill, shelf, guests, shoulders and stable unplug passed')
} finally { await end() }
