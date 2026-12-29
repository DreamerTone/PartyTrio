import { it, expect } from 'vitest'
import {
  add,
  create,
  register,
  finishRound,
  tick,
  picker,
  type Rules,
} from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { Controller } from '../src/kit/wire'

it('distinguishes a tap from continuously holding the action until release', () => {
  const c = new Controller()
  c.write({ ...idle(), action: true, held: true }, 0)
  expect(c.read(10)).toMatchObject({ action: true, held: true })
  expect(c.read(110)).toMatchObject({ action: false, held: true })
  expect(c.read(501)?.held).toBeFalsy()
  c.write({ ...idle(), held: true }, 540)
  c.write(idle(), 550)
  expect(c.read(570)?.held).toBeFalsy()
})

it('uses the coin total at the end, then clears earnings for a rematch', () => {
  const s = create()
  const r: Rules = {
    rounds: 9,
    total: true,
    coop: false,
    length: (state) => (state.players.length === 2 ? 8 : 9),
    twists: ['A', 'B'],
    pictures: ['a', 'b'],
    bot: idle,
    step() {},
    start(state) {
      state.time = 60
    },
  }
  s.game = 'Coin test'
  s.round = 7
  s.phase = 'play'
  register(s.game, r)
  for (const id of ['a', 'b']) add(s, id, { name: id, animal: 0, hat: 0 })
  const [a, b] = s.players
  a.rounds = 6
  b.score = 11
  finishRound(s, a.id, '')
  expect(picker(s)).toBe(a)
  s.time = 0
  tick(s, { a: idle(), b: idle() })
  expect(b.score).toBe(11)
  expect(s.round).toBe(8)
  finishRound(s, a.id, '')
  expect(s.phase).toBe('results')
  expect(s.winner).toBe(b.id)
  expect(s.leader).toBe(b.id)
  tick(s, {
    a: { ...idle(), choice: 'again' },
    b: { ...idle(), choice: 'again' },
  })
  expect(b.score).toBe(0)
  expect(b.wins).toBe(1)
})

it('requires both five tubs and a successful beach delivery, without changing other team games', () => {
  const result = (saved: number, last: boolean, mustWinFinal = true) => {
    const s = create()
    s.game = 'Escort test'
    register(s.game, {
      rounds: 9,
      coop: true,
      mustWinFinal,
      twists: [],
      pictures: [],
      bot: idle,
      step() {},
      start() {},
    })
    for (const id of ['a', 'b']) {
      add(s, id, { animal: 1, hat: 0, name: id })
      s.players.at(-1)!.rounds = saved
    }
    s.round = 9
    finishRound(s, last ? 'team' : '', '')
    return [s.phase, s.winner, s.players[0].rounds, s.players[0].wins]
  }
  expect(result(8, false)).toEqual(['results', '', 8, 0])
  expect(result(8, false, false)).toEqual(['results', 'team', 8, 1])
  expect(result(0, true)).toEqual(['results', '', 1, 0])
  expect(result(3, true)).toEqual(['results', '', 4, 0])
  expect(result(4, true)).toEqual(['results', 'team', 5, 1])
})
