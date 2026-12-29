import { it, expect } from 'vitest'
import { create, add, tick, register } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  delta,
  index,
  pos,
  costs,
  type Planet,
  type Tribe,
} from '../src/games/petty-gods/rules'
const game = 'Petty Gods'
register(game, rules)
type Move = [number, number, number]
function trial(n: number, plan: string) {
  const s = create()
  for (let i = 0; i < n; i++)
    add(s, 'p' + i, { name: 'Cloud' + i, hat: i, animal: i })
  Object.assign(s, { game, phase: 'warm', time: 25 })
  const route: Move[] =
    plan === 'mill'
      ? [
          [1, 0, 0],
          [0, 0, 0],
          [2, 0, 0],
        ]
      : plan === 'channel'
        ? [
            [3, 0, -7.5],
            [0, 0, -10],
            [2, 0, -10],
            [1, 0, 0],
            [0, 0, 0],
            [2, 0, 0],
          ]
        : plan === 'milk'
          ? [
              [1, 0, 0],
              [0, 0, 0],
              [2, 0, 0],
              [1, 2.5, 0],
              [0, 2.5, 0],
              [2, 2.5, 0],
              [1, -2.5, -2.5],
              [2, -2.5, -2.5],
              [0, -2.5, -2.5],
            ]
          : plan === 'raider'
            ? [
                [4, 60 / n - 5, 0],
                [5, 60 / n, 0],
                [4, 60 / n + 5, 0],
              ]
            : [[0, 0, 0]]
  let cursor = 0
  function act(d: Planet, t: Tribe): Input {
    if (plan === 'adaptive') return rules.bot(s, s.players[0], 0)
    const [power, x, z] = route[cursor % route.length]
    const p = s.players[0],
      i = idle(),
      r = Math.hypot(delta(x - p.x), z - p.z)
    if (t.power !== power) i.special = true
    if (r > 0.6) {
      i.x = delta(x - p.x) / r
      i.z = (z - p.z) / r
    } else if (!i.special && p.cool <= 0 && t.charge >= costs[power]) {
      i.action = true
      cursor++
    }
    return i
  }
  const sample: number[][] = []
  let raids = 0,
    maxBytes = 0
  for (let k = 0; k < 22400 && s.phase !== 'results'; k++) {
    const d = s.data as Planet,
      phase = s.phase
    const i = phase === 'play' ? act(d, d.tribes[0]) : idle()
    if (phase === 'warm') i.choice = 'skip'
    if (phase === 'twist') i.choice = String(s.round % 2)
    if (phase === 'play' && d.tribes[1].grudge === 0) raids++
    tick(s, { p0: i })
    if (phase === 'play' && s.phase !== 'play') {
      sample.push([
        d.tribes[0].pop,
        d.tribes[0].food,
        d.tribes[0].cap,
        d.tribes[1].pop,
      ])
      maxBytes = Math.max(maxBytes, JSON.stringify(s).length)
    }
  }
  expect(s.phase).toBe('results')
  expect(sample).toHaveLength(9)
  return {
    plan,
    afterFirst: sample[0],
    half: sample[4],
    end: sample[8],
    cast: s.players[0].stat,
    angrySeconds: Math.round(raids / 30),
    maxBytes,
  }
}
it('compares a single plot, the north crossing, dairy, raiding, rain and adapting across nine seasons', () => {
  for (const n of [2, 3]) {
    const runs = ['rain', 'mill', 'channel', 'milk', 'raider', 'adaptive'].map(
      (plan) => trial(n, plan),
    )
    console.log(n, 'pop / food / housing / rival', JSON.stringify(runs))
    expect(runs[2].cast).toBeGreaterThan(1)
    expect(runs[4].angrySeconds).toBeGreaterThan(0)
  }
}, 60000)
