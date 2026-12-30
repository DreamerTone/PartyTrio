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
    for (let i = 0; i < 260; i++) step()
    T.draw()
    const seats = s.cooks.map(c => c.seat)
    pads[0].buttons[0] = true
    for (let i = 0; i < 45; i++) step()
    pads[0].buttons[0] = false
    step()
    const grill = s.grill.map(g => g.kind)
    const roles = s.cooks.map(c => T.stationsOf(s, c.id))
    s.grill[0].ticks = 1020
    press(0, 15) // first stove
    press(0, 0)
    const guest = s.cooks[0].seat
    press(0, 5)
    const right = s.cooks[0].seat
    press(0, 4)
    const left = s.cooks[0].seat
    press(1, 0) // the only vegetable on day one
    const green = T.closeup.cook
    press(2, 14)
    press(2, 0) // cheese
    const blue = T.closeup.cook
    const foods = s.foods.filter(o => o.kind).map(o => [o.by, o.kind])
    pads[1] = null
    step()
    return { seats, grill, side: s.grill[0].side, roles, green, blue, foods, guest, right, left, people: s.people, station: T.stationsOf(s, 2) }
  })
  assert.deepEqual(actual, { seats: [0, 1, 2], grill: [3, 0, 0], side: 1, roles: [1, 2, 4], green: 1, blue: 2, foods: [[1, 7], [2, 6]], guest: 0, right: 1, left: 0, people: [true, false, true], station: 6 })
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
  console.log('Three pads, A held once, rotating stations, grill, guests, shoulders and stable unplug passed')
} finally { await end() }
