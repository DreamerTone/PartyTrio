import { expect, it } from 'vitest'
import { add, create, register, tick } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import { rules, target, type Match } from '../src/games/nest-egg/rules'

// Full approach from fresh spawns with only held movement and action inputs.
// The same opening is stopped by the opposing bird standing in the lane.
const game = 'Nest Egg'
register(game, rules)

function opening(sidestep: boolean) {
  const s = create()
  Object.assign(s, { phase: 'play', round: 1, game })
  for (let i = 0; i < 2; i++)
    add(s, 'p' + i, { name: 'Bird' + i, animal: i, hat: 0 })
  rules.start(s)
  const d = s.data as Match,
    me = s.players[0]
  const step = (
    ticks: number,
    p: Partial<Input> = {},
    q: Partial<Input> = {},
  ) => {
    for (let i = 0; i < ticks; i++)
      tick(s, { p0: { ...idle(), ...p }, p1: { ...idle(), ...q } })
  }
  step(80, { z: -1, held: true }, { z: 1, held: true })
  step(11, { z: -1 }, sidestep ? { x: 1 } : {})
  expect(d.blocks).toHaveLength(10)
  expect(d.crew.p0.gold).toBe(2)
  step(1, { action: true })
  expect(d.crew.p0.gear).toBe(true)
  step(82, { z: -1 })
  step(3)
  const aim = target(s, me)?.kind
  for (let i = 0; i < 5; i++) {
    step(1, { special: true })
    if (i !== 4) step(42)
  }
  return {
    aim,
    egg: d.crew.p1.egg,
    score: me.score,
    focus: s.focus,
    goal: d.homes[1].egg,
  }
}
it('defending the shared lane blocks a straight rush, yielding the lane permits a raid', () => {
  const hold = opening(false),
    clear = opening(true)
  console.log('Nest Egg lane defence and sidestep', hold, clear)
  expect(hold.aim).toBe('player')
  expect(hold.egg).toBeGreaterThan(0)
  expect(clear.aim).toBe('egg')
  expect(clear.egg).toBe(0)
  expect(clear.score).toBe(2)
  expect(clear.focus).toEqual(clear.goal)
})
