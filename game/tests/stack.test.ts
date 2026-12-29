import { expect, it } from 'vitest'
import { add, create, register, tick } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  type Match,
  pantry,
  grill,
  hatch,
  extra,
  prompts,
} from '../src/games/stack-shack/rules'

register('Stack Shack', rules)

function kitchen(n = 1, r = 1, twist = -1) {
  const s = create()
  s.game = 'Stack Shack'
  s.phase = 'play'
  s.round = r
  s.twist = twist
  for (let k = 0; k < n; k++)
    add(s, 'P' + k, { name: 'Chef ' + k, animal: k, hat: k })
  rules.start(s)
  return { s, p: s.players[0], d: s.data as Match }
}

function match(
  seed: number,
  n: number,
  mode: 'mash' | 'idle' | 'skilled' | 'solo',
) {
  const { s } = kitchen(n)
  s.frame = seed * 71
  s.phase = 'warm'
  s.round = 0
  s.data = {}
  s.time = 25
  let t = 0
  let elapsed = 0
  const served: number[] = []
  let phase = ''
  const inputs: Record<string, Input> = {}
  const actor = s.players[0]
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 8
  }
  while ((s.phase as string) !== 'results' && t++ < 26000) {
    if (mode === 'idle') inputs.P0 = idle()
    if (mode === 'mash' && t % 6 === 1) {
      for (const p of s.players) {
        const a = random()
        inputs[p.id] = {
          ...idle(),
          x: (a & 3) - 1.5,
          z: ((a >> 2) & 3) - 1.5,
          jump: !!(a & 16),
          action: !!(a & 32),
          special: !!(a & 64),
        }
      }
    }
    if (mode === 'solo') {
      const d = s.data as Match
      inputs.P0 = idle()
      if ((s.phase as string) === 'play') {
        // Drive the human's bun runner through the same controls as the bots.
        const c = d.cooks.P0
        const t = d.carrier
          ? hatch
          : c.hand || d.stack.length === d.order.length
            ? { x: 0, z: 0 }
            : d.stack.length
              ? pantry[4]
              : pantry[0]
        const dx = t.x - actor.x,
          dz = t.z - actor.z,
          r = Math.hypot(dx, dz)
        if (r > 1.6) {
          inputs.P0.x = dx / r
          inputs.P0.z = dz / r
        } else if (!c.hand || c.hand === d.order[d.stack.length])
          inputs.P0.action = true
        if (d.carrier && Math.abs(d.sway) > 0.3) inputs.P0.special = true
      }
    }
    tick(s, inputs)
    if ((s.phase as string) === 'play') elapsed++
    else if (phase === 'play') {
      const d = s.data as Match
      if (d.served) served.push(s.round)
    }
    phase = s.phase
  }
  expect(s.phase).toBe('results')
  return {
    won: s.winner === 'team',
    served,
    seconds: Math.round(t / 30),
    played: Math.round(elapsed / 30),
  }
}
it('skilled crews can finish the shift', () => {
  for (const mode of ['skilled', 'solo'] as const)
    for (const n of [2, 3]) {
      const res = Array.from({ length: 12 }, (_, seed) => match(seed, n, mode))
      expect(res.every((r) => r.won)).toBe(true)
      expect(res.every((r) => r.seconds < 720)).toBe(true)
      console.log(
        mode,
        n,
        'crews',
        res.filter((v) => v.won).length,
        'wins',
        res.map((v) => v.served.length),
        'times',
        res.map((v) => v.seconds),
      )
    }
}, 60000)
it('fifty mashing teams fail at least eight times in ten', () => {
  const samples = Array.from({ length: 50 }, (_, n) =>
    match(n, 2 + (n % 2), 'mash'),
  )
  const failures = samples.filter((s) => !s.won).length
  console.log('Mashers lost', failures, 'of', samples.length)
  expect(failures).toBeGreaterThanOrEqual(40)
}, 60000)
it('idle player cannot be carried by the solo bots', () => {
  const r = match(1, 3, 'idle')
  console.log('Idle', r)
  expect(r.served).toEqual([])
  expect(r.won).toBe(false)
})

type Trial = ReturnType<typeof kitchen>
function step({ s }: Trial, input: Partial<Input> = {}, frames = 1) {
  for (let j = 0; j < frames; j++)
    tick(s, { P0: { ...idle(), ...input }, P1: idle() })
}

it('pantry grabs the selected layer. Wrong layers stay until removed by hand', () => {
  const t = kitchen()
  const { s, p, d } = t
  p.x = pantry[2].x
  p.z = -4
  expect(prompts(s, p)[0]).toBe('Grab')
  step(t, { action: true })
  expect(d.cooks.P0.hand).toBe('lettuce')
  step(t, {}, 9)
  p.z = -1.6
  step(t, { action: true })
  expect(d.stack).toEqual(['lettuce'])
  expect(s.news).toMatch(/Wrong/)
  step(t, {}, 9)
  expect(prompts(s, p)[1]).toBe('Remove')
  step(t, { special: true })
  expect(d.stack).toHaveLength(0)
  expect(d.cooks.P0.hand).toBe('lettuce')
})

it('raw patties cannot be stacked, the grill takes time and instant grill skips it', () => {
  for (const twist of [-1, 2]) {
    const t = kitchen(1, 1, twist)
    const { p, d } = t
    p.z = 1.55
    d.cooks.P0.hand = 'raw'
    step(t, { action: true })
    expect(d.stack.length).toBe(0)
    step(t, {}, 9)
    p.x = grill.x + 1.55
    p.z = 0
    step(t, { action: true })
    expect(d.grill).toBe(twist === 2 ? 1 : 0)
    step(t, {}, 32)
    step(t, { action: true })
    if (twist !== 2) {
      expect(d.cooks.P0.hand).toBe('')
      step(t, {}, 70)
      step(t, { action: true })
    }
    expect(d.cooks.P0.hand).toBe('patty')
    expect(d.grill).toBe(-1)
  }
})

function toss(twist = -1, round = 1) {
  const t = kitchen(2, round, twist)
  const { s, p, d } = t
  p.x = -3
  p.angle = -Math.PI / 2
  s.players[1].x = 2
  d.cooks.P0.hand = 'cheese'
  step(t, { special: true })
  expect(d.cooks.P0.hand).toBe('')
  return t
}

it('Q passes through the air into free hands, and jumbo layers have a wider catch', () => {
  for (const twist of [-1, 0]) {
    const t = toss(twist)
    const { s, d } = t
    expect(d.loose[0].vy).toBeGreaterThan(0)
    s.players[1].z += 1.45
    step(t, {}, 20)
    expect(d.cooks.P1.hand).toBe(twist === 0 ? 'cheese' : '')
  }
  const t = toss()
  step(t, {}, 15)
  expect(t.d.cooks.P1.hand).toBe('cheese')
  expect(t.d.loose).toHaveLength(0)
})

it('truck corners shove sideways, galley pitches, orbital throws float', () => {
  const truck = kitchen(),
    ship = kitchen(1, 2)
  truck.d.ticks = 260
  ship.d.ticks = 30
  const normal = toss(),
    orbit = toss(-1, 3)
  for (const t of [normal, orbit]) t.s.players[1].z = -3
  for (const t of [truck, ship, normal, orbit]) step(t, {}, 20)
  expect(truck.p.x).toBeGreaterThan(1.8)
  expect(ship.p.z).toBeGreaterThan(4.8)
  expect(orbit.d.loose[0].y - normal.d.loose[0].y).toBeGreaterThan(1.4)
})

it('sticky shoes and jumping prevent slips. Butter makes the whole floor slippery', () => {
  const stand = kitchen(),
    jump = kitchen(),
    sticky = kitchen(1, 1, 1)
  for (const t of [stand, jump, sticky]) {
    t.p.x = 3.46
    t.p.z = 0
    step(t, { jump: t === jump })
  }
  expect(stand.d.cooks.P0.grace).toBeGreaterThan(1.2)
  expect(jump.d.cooks.P0.grace).toBe(0)
  expect(sticky.d.cooks.P0.grace).toBe(0)
  const stop = (twist: number) => {
    const t = kitchen(1, 1, twist)
    step(t, { x: -1 }, 15)
    step(t, {}, 5)
    return Math.abs(t.p.vx)
  }
  expect(stop(3)).toBeGreaterThan(stop(-1) + 2)
})

it('express throws cover more ground', () => {
  const usual = toss(),
    fast = toss(4)
  for (const t of [usual, fast]) t.s.players[1].z = -3
  step(usual, {}, 5)
  step(fast, {}, 5)
  expect(fast.d.loose[0].x - usual.d.loose[0].x).toBeGreaterThan(1.8)
})

it('the second hatch takes deliveries from the opposite side', () => {
  for (const twist of [-1, 5]) {
    const t = kitchen(1, 1, twist)
    const { p, d } = t
    p.z = extra.z - 1.5
    d.stack = d.order.slice()
    d.carrier = p.id
    step(t, { action: true })
    expect(d.served).toBe(twist === 5)
  }
})

it('a sharp lunge can topple a tower. Bracing first protects it', () => {
  for (const brace of [false, true]) {
    const t = kitchen(1, 9)
    const { s, p, d } = t
    d.stack = d.order.slice()
    d.carrier = p.id
    d.sway = 0.45
    step(t, { special: brace })
    step(t, { jump: true, x: 1 })
    expect(d.stack.length).toBe(brace ? 12 : 9)
    expect(d.loose.length).toBe(brace ? 0 : 3)
    expect(d.carrier).toBe(brace ? p.id : '')
    if (!brace) expect(s.focusTime).toBeGreaterThan(1)
  }
})

it('a delivery clears the plate and starts the next ticket without moving cooks', () => {
  const t = kitchen(1, 4)
  const { s, p, d } = t
  d.stack = d.order.slice()
  d.carrier = p.id
  p.x = hatch.x - 1.5
  p.z = 0
  step(t, { action: true })
  expect(d.done).toBe(1)
  expect(d.total).toBe(3)
  expect(d.stack).toEqual([])
  expect(d.carrier).toBe('')
  expect(s.phase).toBe('play')
  expect(p.x).toBeCloseTo(hatch.x - 1.5)
  expect(d.order.filter((f) => f === 'cheese').length).toBeGreaterThanOrEqual(2)
  expect(kitchen(1, 3).d.order.includes('patty')).toBe(false)
  expect(kitchen(1, 5).d.limit).toBeLessThan(d.limit)
})
it('a grill runner can take over if a teammate cooks the same patty first', () => {
  const t = kitchen(3)
  t.d.stack = ['bottom']
  t.d.cooks.P1.hand = 'raw'
  t.d.grill = 0.6
  for (let frame = 0; frame < 180; frame++) tick(t.s, { P0: idle() })
  expect(t.d.stack).toEqual(['bottom', 'patty'])
})

it('the plate keeps a cook out of the jumbo stack even while jumping', () => {
  const { s, p, d } = kitchen(1, 8, 0)
  d.stack = ['bottom']
  p.x = 0
  p.z = 1.61
  for (let frame = 0; frame < 40; frame++) {
    tick(s, { P0: { ...idle(), jump: !frame, z: -1 } })
    expect(Math.hypot(p.x, p.z)).toBeGreaterThan(1.57)
  }
})
