import { describe, it, expect } from 'vitest'
import {
  create,
  add,
  tick,
  register,
  finishRound,
  body,
} from '../src/kit/rules'
import { idle, open, doors } from '../src/kit/types'
function pair() {
  const s = create()
  for (const name of ['Mo', 'Jo']) add(s, name, { name, animal: 0, hat: 0 })
  return s
}
describe('Boardwalk', () => {
  it('launches a passenger on another player’s command', () => {
    const s = pair()
    s.players.forEach((p, n) => Object.assign(p, body(n, 1.5)))
    tick(s, { Mo: { ...idle(), action: true }, Jo: idle() })
    expect(s.loaded).toBe('Mo')
    tick(s, { Mo: idle(), Jo: { ...idle(), action: true } })
    expect(s.news).toBe('Jo launched Mo!')
    expect(s.focusTime).toBeGreaterThan(1)
    for (let i = 0; i < 60; i++) tick(s, { Mo: idle(), Jo: idle() })
    expect(s.players[0].z).toBeLessThan(-10)
    expect(s.players[0].ground).toBe(true)
  })
  it('lets a human in the cannon choose when to launch even beside a bot', () => {
    const s = pair()
    s.players.forEach((p, n) => Object.assign(p, body(n, 1.5)))
    tick(s, { Mo: { ...idle(), action: true } })
    for (let i = 0; i < 90; i++) tick(s, { Mo: idle() })
    expect(s.loaded).toBe('Mo')
    tick(s, { Mo: { ...idle(), special: true } })
    expect(s.news).toBe('Mo blasted off!')
  })
  it('lets bots play with the cannon without pulling a solo player away from a door', () => {
    const s = pair()
    add(s, 'Bo', { name: 'Bo', hat: 2, animal: 3 })
    Object.assign(s.players[0], body(-11, 13))
    Object.assign(s.players[1], body(-1, 1.5))
    Object.assign(s.players[2], body(1, 1.5))
    tick(s, { Mo: idle() })
    expect(s.event).toBe('fire')
    expect(s.players[1].vz).toBeLessThan(-10)
    expect(s.news).toBe('')
    expect(s.focusTime).toBeLessThanOrEqual(0)
  })
  it('hands control back without losing a seat', () => {
    const s = pair()
    for (let i = 0; i < 60; i++) tick(s, { Mo: idle() })
    expect(s.players[1].bot).toBe(true)
    tick(s, { Mo: idle(), Jo: idle() })
    expect(s.players[1].bot).toBe(false)
  })
  it('requires a majority at an open door then handles practice, twists, results and return', () => {
    const s = pair(),
      name = doors[0].name
    const before = [...open]
    open.push(name)
    register(name, {
      rounds: 2,
      coop: false,
      pictures: [],
      twists: ['a', 'b'],
      start: (s) => (s.time = 60),
      step: (s) => {
        if (s.phase === 'play') finishRound(s, 'Mo', 'reason')
      },
      bot: idle,
    })
    const run = (n: number, choice = '') => {
      for (let i = 0; i < n; i++)
        tick(s, { Mo: { ...idle(), choice }, Jo: { ...idle(), choice } })
    }
    Object.assign(s.players[0], doors[0])
    run(90)
    expect(s.phase).toBe('board')
    Object.assign(s.players[1], doors[0])
    run(65)
    expect(s.phase).toBe('warm')
    run(2, 'skip')
    expect(s.phase).toBe('twist')
    run(63, '1')
    expect(s.phase).toBe('results')
    expect(s.twist).toBe(1)
    run(1, 'board')
    expect(s.phase).toBe('board')
    expect(s.leader).toBe('Mo')
    open.splice(0, open.length, ...before)
  })
})
