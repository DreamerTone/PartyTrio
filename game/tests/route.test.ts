import { it, expect } from 'vitest'
import { register, add, tick, create } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import { rules, type Match } from '../src/games/backseat-drivers/rules'

const game = 'Backseat Drivers'
register(game, rules)
// Shadow a full team through identical seeded jobs. Keep each seat and the
// same switches at the gates. The comparison crew never touches its roof gear.
function play(seed: number, operate: boolean) {
  const s = create()
  Object.assign(s, { frame: seed * 199, game, phase: 'warm', time: 25 })
  for (let i = 0; i < 3; i++)
    add(s, 'p' + i, { name: 'Racer ' + i, hat: i, animal: i })
  let hp = 0,
    count = 0,
    passed = 0,
    toolUses = 0
  const jobs = s.players.map(() => new Set<string>())
  for (; String(s.phase) !== 'results' && count < 24200; count++) {
    const d = s.data as Match
    const ins: Record<string, Input> = {}
    if (d.roof && s.phase === 'play') {
      if (!operate) ins[d.roof] = idle()
      if (d.stage === 'run' && d.ticks > 0) {
        for (const [n, p] of s.players.entries())
          jobs[n].add(
            p.id === d.driver ? 'wheel' : p.id === d.pedals ? 'gas' : 'roof',
          )
        if (
          operate &&
          rules.bot(
            s,
            s.players.find((p) => p.id === d.roof)!,
            s.players.findIndex((p) => p.id === d.roof),
          ).action
        )
          toolUses++
      }
    }
    tick(s, ins)
    if (['twist', 'results'].includes(s.phase) && passed !== s.round) {
      passed = s.round
      hp += d.hp
    }
  }
  expect(s.phase).toBe('results')
  expect(passed).toBe(9)
  if (operate) expect(jobs.map((j) => j.size)).toEqual([3, 3, 3])
  return { jobs: s.players[0].rounds, hp: Math.round(hp), toolUses }
}

it('every rider changes jobs and the controls on the roof affect the deliveries', () => {
  let health = 0,
    dry = 0,
    done = 0,
    without = 0,
    uses = 0
  for (let i = 1; i <= 12; i++) {
    const crew = play(i, true),
      bare = play(i, false)
    health += crew.hp
    dry += bare.hp
    done += crew.jobs
    without += bare.jobs
    uses += crew.toolUses
  }
  console.log('108 loads with and without a roof operator', {
    health,
    dry,
    done,
    without,
    uses,
  })
  expect(uses).toBeGreaterThan(0)
  expect(health > dry || done > without).toBe(true)
}, 60000)
