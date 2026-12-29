import { it, expect } from 'vitest'
import {
  create,
  add,
  tick,
  register,
  towards,
  distance,
} from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  type Spin,
  power,
  resumePad,
} from '../src/games/spin-cycle/rules'
const game = 'Spin Cycle'
register(game, rules)

function party(n: number) {
  const s = create()
  for (let i = 0; i < n; i++)
    add(s, 'p' + i, { name: 'Sudsy' + i, hat: i, animal: i })
  Object.assign(s, { game, phase: 'warm', time: 25 })
  tick(s, { p0: idle() })
  return s
}

it('can share a later save, then change the number of friends, with a deliberate walk to resume', () => {
  for (const n of [2, 3]) {
    const s = party(n)
    tick(s, {
      p0: { ...idle(), checkpoint: 6 },
      p1: { ...idle(), checkpoint: 19 },
    })
    expect(s.data.save).toBe(19)
    expect(s.data.resume).toBe(0)
    for (let i = 0; i < 100 && !s.data.resume; i++)
      tick(s, { p0: towards(s.players[0], resumePad), p1: idle() })
    expect(s.data.resume).toBe(19)
    tick(s, {
      p0: { ...idle(), choice: 'skip' },
      p1: { ...idle(), choice: 'skip' },
    })
    expect(s.round).toBe(19)
    expect(s.data.chapter).toBe(3)
    expect(s.players.map((p) => p.rounds)).toEqual(Array(n).fill(18))
    expect(new Set(s.players.map((p, i) => power(s, p, i))).size).toBe(n)
    for (let i = 0; i < 30 * 70; i++) tick(s, { p0: idle() })
    expect(s.data.beat).toBe(0)
    expect(s.phase).toBe('play')
  }
})

function race(plan: 'jump' | 'detour' | 'crew', round: number, n = 3) {
  const s = party(n)
  s.round = round - 1
  tick(s, { p0: { ...idle(), choice: 'skip' } })
  let falls = 0,
    shorts = 0,
    swaps = 0,
    previous = 0
  const exits = new Set<number>()
  for (let t = 0; t < 30 * 330 && s.phase === 'play'; t++) {
    const d: Spin = s.data
    if (d.beat !== previous) {
      previous = d.beat
      swaps++
    }
    const moves: Record<string, Input> = {}
    s.players.forEach((p, i) => {
      const m = rules.bot(s, p, i),
        r = d.riders[i]
      const gap = d.gap + d.span * 0.5
      if (
        plan !== 'crew' &&
        !r.arrived &&
        d.pads[d.roles[i]].on &&
        p.z > d.gap - d.span * 0.5 - 2 &&
        !d.patched
      ) {
        if (p.z > gap + 3) {
          const lane = plan === 'detour' ? 6.4 * d.lane : -3.6 * d.lane
          Object.assign(m, towards(p, { x: lane, z: gap + 1 }), {
            jump: m.jump && p.z > gap + 9,
          })
        } else {
          const across = towards(p, {
            x: plan === 'detour' ? 6 * d.lane : -3 * d.lane,
            z: d.gap - d.span * 0.5 - 3,
          })
          m.x = across.x
          m.z = across.z
          m.jump =
            plan === 'jump' && p.ground && p.z < gap + 1.45 && p.z > gap - 0.16
          m.special = m.jump
        }
      }
      if (
        plan !== 'crew' &&
        d.short &&
        r.shortcut &&
        !r.arrived &&
        p.z < d.gap - d.span * 0.5
      ) {
        const goal = towards(p, d.short)
        m.x = goal.x
        m.z = goal.z
      }
      if (d.short && r.shortcut && distance(d.short, p) < 2.99)
        exits.add(3 * d.beat + i)
      moves[p.id] = m
    })
    tick(s, moves)
    falls = Math.max(falls, ...(s.data as Spin).riders.map((r) => r.falls))
    shorts = Math.max(shorts, exits.size)
  }
  const d = s.data as Spin
  return {
    round,
    plan,
    beats: swaps + Number(s.phase !== 'play'),
    time: +d.elapsed.toFixed(1),
    falls,
    shorts,
    casts: s.players.map((p) => p.stat),
  }
}
it('compares sending the crew over the gap, taking the safe side and adapting to the obstacles', () => {
  for (const round of [1, 8, 15, 22]) {
    const runs = (['crew', 'detour', 'jump'] as const).map((p) =>
      race(p, round),
    )
    console.log('Routes', JSON.stringify(runs))
    expect(runs[0].beats).toBe(10)
    expect(runs[0].casts.every((c) => c >= 10)).toBe(true)
  }
}, 30000)
