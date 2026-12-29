import { expect, it } from 'vitest'
import { create, add, register, tick, body, distance } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  buttons,
  atExit,
  nearestDoor,
  nearestLoot,
  visible,
  shadow,
  sees,
  los,
  waypoint,
  type Job,
} from '../src/games/inside-job/rules'

const game = 'Inside Job'
register(game, rules)
function room(n = 2, round = 1, twist = -1, seed = 0) {
  const s = create()
  Object.assign(s, {
    game,
    round,
    twist,
    frame: seed * 97,
    phase: round ? 'play' : 'warm',
  })
  for (let j = 0; j < n; j++)
    add(s, 'p' + j, { name: 'Pal' + j, animal: j, hat: j })
  rules.start(s)
  if (!round) s.data.started = true
  const [a, b, c] = s.players,
    d: Job = s.data
  function step(
    frames = 1,
    i: Partial<Input> = {},
    j: Partial<Input> = {},
    k: Partial<Input> = {},
  ) {
    for (let f = 0; f < frames; f++)
      tick(s, {
        p0: { ...idle(), ...i },
        p1: { ...idle(), ...j },
        p2: { ...idle(), ...k },
      })
  }
  return { s, d, a, b, c, step }
}

type Policy = 'strategic' | 'mash' | 'idle' | 'solo' | 'human'
function match(n: number, seed: number, policy: Policy) {
  const { s } = room(n, 0, -1, seed)
  const host = seed % n
  const input: Record<string, Input> = {}
  const roll = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8
  const banks: number[] = [],
    ops: number[] = [],
    arenas: number[] = [],
    twists = new Set<number>()
  let frames = 0,
    busts = 0,
    big = 0,
    first = 0
  while (s.phase !== 'results' && frames++ < 22000) {
    const phase = s.phase,
      d: Job = s.data
    if (policy !== 'strategic')
      s.players.forEach((p, j) => {
        if ((policy === 'solo' || policy === 'idle') && j !== host) return
        if (policy === 'mash') {
          if (frames % 6 === 1) {
            const x = roll()
            input[p.id] = {
              ...idle(),
              x: (x % 3) - 1,
              z: ((x >> 3) % 3) - 1,
              jump: !!(x & 128),
              action: !!(x & 256),
              special: !!(x & 512),
            }
          } else
            input[p.id].action = input[p.id].jump = input[p.id].special = false
        } else input[p.id] = policy === 'idle' ? idle() : rules.bot(s, p, j)
        if (phase === 'twist' && policy !== 'idle')
          input[p.id].choice = String(s.round % 2)
      })
    const before = d.bank
    tick(s, input)
    if (phase === 'play') {
      if (d.bank >= d.quota && before < d.quota) first += 52 - s.time
      if (d.bank > before && s.twist !== 5 && d.bank - before >= 2) big++
    }
    if (phase === 'play' && s.phase !== 'play') {
      banks.push(d.bank)
      busts += d.crew.reduce((total, r) => total + r.busts, 0)
      arenas.push(d.arena)
      ops.push(d.op)
      if (s.twist >= 0) twists.add(s.twist)
      expect(d.best).toBe(Math.max(...banks))
      expect(s.players.every((p) => p.score === d.bank)).toBe(true)
    }
  }
  expect(s.phase).toBe('results')
  expect(arenas).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2])
  expect(ops).toEqual(ops.map((_, j) => (ops[0] + j) % n))
  expect(frames / 30).toBeGreaterThanOrEqual(480)
  expect(frames / 30).toBeLessThanOrEqual(720)
  const jobs = banks.filter((b, j) => b >= n + arenas[j]).length
  expect(s.players.every((p) => p.rounds === jobs)).toBe(true)
  expect(s.winner).toBe(jobs >= 5 ? 'team' : '')
  return {
    won: +(jobs >= 5),
    jobs,
    twists,
    busts,
    big,
    banks,
    first,
    seconds: Math.round(frames / 30),
  }
}
for (const n of [2, 3]) {
  it(
    'tests 50 full matches per policy with ' + n + ' seats',
    () => {
      for (const policy of ['strategic', 'mash', 'idle'] as const) {
        const runs = Array.from({ length: 50 }, (_, seed) =>
          match(n, seed, policy),
        )
        const total = (field: 'won' | 'jobs' | 'busts' | 'big' | 'first') =>
          runs.reduce((t, m) => t + m[field], 0)
        const wins = total('won')
        console.log(
          n,
          policy,
          'wins',
          wins,
          '/50 jobs',
          total('jobs'),
          '/450 busts',
          total('busts'),
          'big or two together',
          total('big'),
          'banks',
          runs.flatMap((m) => m.banks).reduce((a, b) => a + b),
          'average first',
          total('jobs')
            ? Math.round((total('first') / total('jobs')) * 10) / 10
            : '—',
          'seconds',
          runs[0].seconds,
          'sample',
          runs[0].banks,
        )
        if (policy === 'strategic') expect(wins).toBeGreaterThanOrEqual(40)
        else if (policy === 'idle') expect(total('jobs')).toBe(0)
        else expect(wins).toBeLessThanOrEqual(10)
      }
    },
    120000,
  )
}
it('finishes solo and multiplayer with all six voted twists', () => {
  for (const n of [2, 3])
    for (const policy of ['solo', 'human'] as const) {
      for (let seed = 0; seed < 4; seed++) {
        const run = match(n, seed, policy)
        expect(run.won).toBe(1)
        expect(run.twists.size).toBe(6)
      }
    }
}, 30000)

it('rotates the practice van through every seat, demonstrates both roles and resets on skip', () => {
  for (const n of [2, 3]) {
    const { s, d, a, b, step } = room(n, 0)
    expect(s.time).toBe(25)
    expect(d.op).toBe(0)
    expect(buttons(s, a)).toEqual(['Open 2', 'Dark'])
    expect(buttons(s, b)).toEqual(['Grab', 'Sneak'])
    step(
      1,
      { jump: true, action: true, special: true },
      { jump: true, special: true },
    )
    expect(
      [
        d.crew[0].jumped,
        d.crew[0].used,
        d.crew[0].powered,
        d.crew[1].jumped,
        d.crew[1].powered,
      ].every(Boolean),
    ).toBe(true)
    expect(d.darkTime).toBe(4.5)
    expect(d.pingTime).toBe(4)
    expect(d.doors[1].open).toBe(true)
    expect(d.doors[1].timer).toBe(0)
    expect(buttons(s, b)[1]).toBe('Run')
    step(1, {}, { special: true })
    step(31, {}, { z: -1 })
    step(1, {}, { action: true })
    expect(d.crew[1].used).toBe(true)
    expect(buttons(s, b)[0]).toBe('Drop')
    step(31, {}, { z: 1 })
    expect(d.bank).toBe(1)
    expect(a.stat + b.stat + d.best).toBe(0)
    step(Math.ceil(750 / n) - 60)
    expect(s.data.op).toBe(1)
    expect(s.data.doors.every((q: { open: boolean }) => !q.open)).toBe(true)
    expect(buttons(s, b)).toEqual(['Open 2', 'Dark'])
    if (n === 3) {
      step(250)
      expect(s.data.op).toBe(2)
    }
    step(1, { choice: 'skip' }, { choice: 'skip' }, { choice: 'skip' })
    expect(s.round).toBe(1)
    expect(s.data.op).toBe(0)
    expect(s.time).toBe(52)
    expect(
      s.data.bank + s.data.best + s.data.crew[0].grabs + s.data.crew[1].grabs,
    ).toBe(0)
    expect(s.data.loot.every((l: { banked: boolean }) => !l.banked)).toBe(true)
  }
})
it('starts practice and round one on the first connected human', () => {
  const { s } = room(3, 0)
  s.data = {}
  tick(s, { p2: idle() })
  expect(s.data.op).toBe(2)
  tick(s, { p2: { ...idle(), choice: 'skip' } })
  expect(s.data.op).toBe(2)
  s.time = 0
  for (let k = 0; k < 400; k++) tick(s, { p2: idle() })
  expect(s.round).toBe(2)
  expect(s.data.op).toBe(0)
})

it('keeps runners and sight lines behind locked doors, respects facing and relocks only when clear', () => {
  const { s, d, a, b, step } = room()
  const door = d.doors[1]
  d.guards = []
  expect(nearestDoor(d, a)).toBe(door)
  expect(los(d, b, d.loot[0])).toBe(false)
  step(30, {}, { z: -1 })
  expect(b.z).toBeGreaterThan(door.z)
  step(1, { action: true })
  expect(door.open).toBe(true)
  expect(door.timer).toBe(10)
  expect(visible(d, b, d.loot[0])).toBe(true)
  expect(visible(d, b, d.loot[0], Math.PI)).toBe(false)
  expect(los(d, b, d.loot[1])).toBe(false)
  step(5, {}, { z: -1 })
  step(1, { action: true })
  expect(s.event).toBe('miss')
  expect(door.open).toBe(true)
  step(300)
  expect(door.open).toBe(true)
  expect(door.timer).toBeLessThanOrEqual(0.3)
  step(18, {}, { z: 1 })
  expect(door.open).toBe(false)
  expect(door.timer).toBe(0)
  step(15, { x: 1 })
  expect(nearestDoor(d, a)).toBeUndefined()
  step(1, { action: true })
  expect(s.event).toBe('miss')
  expect(door.open).toBe(false)
})

it('limits grabs to one item, drops it in place and scores automatically on the stripe', () => {
  const { s, d, a, b, step } = room()
  d.guards = []
  const item = d.loot[0]
  step(1, { action: true }, { action: true })
  expect(d.crew[1].carry).toBe(-1)
  step(33, {}, { z: -1 })
  expect(nearestLoot(d, b)).toBe(item)
  step(1, {}, { action: true })
  expect(item.carriers).toEqual([1])
  step(3, {}, { x: 1 })
  step(1, {}, { action: true })
  expect(item.carriers).toEqual([])
  expect(item.x).toBeCloseTo(b.x)
  step(1, {}, { action: true })
  step(34, {}, { z: 1 })
  expect(atExit(d, b)).toBe(true)
  expect(item.banked).toBe(true)
  expect(d.crew[1].carry).toBe(-1)
  expect(d.best).toBe(1)
  expect(s.event).toBe('bank')
  expect(a.stat).toBe(1)
  expect(b.stat).toBe(1)
  step(1, {}, { action: true })
  expect(d.bank).toBe(1)
})
it('requires both handles, binds the runners, and drops both handles together', () => {
  const { d, b, c, step } = room(3)
  const l = d.loot[4]
  d.guards = []
  Object.assign(b, body(l.x - 1.95, l.z))
  Object.assign(c, body(l.x + 1.95, l.z))
  step(1, {}, { action: true })
  expect(l.carriers).toEqual([1])
  const x = b.x
  step(10, {}, { x: 1 })
  expect(b.x).toBe(x)
  step(1, {}, {}, { action: true })
  expect(l.carriers).toEqual([1, 2])
  step(7, {}, { x: 1 }, { x: -1 })
  expect(distance(b, c)).toBeLessThan(3.3)
  step(23, {}, { x: -1 })
  expect(distance(b, c)).toBeLessThanOrEqual(3.3)
  step(1, {}, {}, { action: true })
  expect(l.carriers).toEqual([])
  expect(d.crew.map((r) => r.carry)).toEqual([-1, -1, -1])
  step(1, {}, { action: true }, { action: true })
  expect(l.carriers).toHaveLength(2)
  Object.assign(b, body(0, 7))
  Object.assign(c, body(0, 6.8))
  step()
  expect(d.bank).toBe(0)
  step(2, {}, {}, { z: 1 })
  expect(d.bank).toBe(2)
  expect(b.stat + c.stat).toBe(4)
  expect(l.banked).toBe(true)
})
it('allows the duo operator to lift remotely without taking a runner slot', () => {
  const { d, a, b, step } = room()
  const l = d.loot[4]
  d.guards = []
  Object.assign(b, body(l.x, l.z))
  step(1, {}, { action: true })
  step(18, {}, { z: 1 })
  expect(b.z).toBe(l.z)
  expect(l.carriers).toEqual([1])
  Object.assign(a, body(l.x, l.z, 4.5))
  step()
  expect(l.carriers).toEqual([1, 0])
  step(11, { x: 1 }, { z: 1 })
  expect(b.z).toBeGreaterThan(-8)
  Object.assign(b, body(0, 9))
  step()
  expect(d.bank).toBe(2)
  expect(a.stat).toBe(2)
  expect(b.stat).toBe(2)
  expect(d.crew[0].carry).toBe(-1)
})

it('tests patrol sight against walls and doors, awards shade only when sneaking, and confiscates a carry', () => {
  const { s, d, b, step } = room()
  const g = d.guards[0]
  d.guards = [g]
  Object.assign(g, {
    x: 0,
    z: 2,
    a: { x: 0, z: 2 },
    b: { x: 0, z: 10 },
    back: false,
    speed: 0,
    angle: Math.PI,
  })
  expect(sees(d, g, { x: 0, z: 7 })).toBe(false)
  expect(sees(d, g, { x: 0, z: 1 })).toBe(false)
  d.doors[1].open = true
  expect(sees(d, g, { x: 0, z: 7 })).toBe(true)
  d.shadows = [{ x: 0, z: 3, w: 3, h: 3 }]
  Object.assign(b, body(0, 3))
  expect(shadow(d, b)).toBe(true)
  step(1, {}, { action: true, special: true })
  expect(d.crew[1].carry).toBe(0)
  step(60)
  expect(d.crew[1].alert).toBe(0)
  step(1, {}, { special: true })
  step(8)
  expect(d.crew[1].alert).toBeGreaterThan(0.3)
  step(12)
  expect(d.crew[1].caught).toBeGreaterThan(1)
  expect(d.crew[1].busts).toBe(1)
  expect(s.event).toBe('catch')
  expect(d.loot[0].z).toBe(3)
  expect(d.crew[1].carry).toBe(-1)
  expect(d.loot[0].carriers).toEqual([])
  expect(atExit(d, b)).toBe(true)
  step(40, {}, { z: -1 })
  expect(b.z).toBe(d.exit.z)
  step(15, {}, { z: -1 })
  expect(b.z).toBeLessThan(d.exit.z)
})
it('gives each layout new gates, footprints and patrol habits plus reachable loot', () => {
  for (const round of [1, 4, 7]) {
    const { s, d, b, step } = room(3, round)
    const arena = (round - 1) / 3
    expect(d.arena).toBe(arena)
    expect(d.quota).toBe(3 + arena)
    expect(room(2, round).d.quota).toBe(2 + arena)
    expect(d.doors).not.toEqual(room(3, round, -1, 1).d.doors)
    expect(d.guards).not.toEqual(room(3, round, -1, 1).d.guards)
    expect(d.ovens).toHaveLength(arena === 2 ? 2 : 0)
    if (arena === 1) {
      expect(d.walls).toHaveLength(10)
      const g = d.guards[0]
      g.back = true
      Object.assign(g, g.a)
      step()
      expect(g.wait).toBe(1.6)
      const angle = g.angle
      step(30)
      expect(g.x).toBe(g.a.x)
      expect(g.angle).not.toBe(angle)
    } else {
      expect(d.guards[0].speed).toBe(arena === 2 ? 6.6 : 3.2)
    }
    for (const door of d.doors) door.open = true
    d.guards = []
    d.ovens = []
    for (const l of d.loot) {
      Object.assign(b, body(0, 9.5))
      for (let f = 0; f < 330 && distance(b, l) > 0.5; f++) {
        const target = waypoint(d, b, l)
        const dx = target.x - b.x,
          dz = target.z - b.z
        const len = Math.max(0.6, Math.hypot(dx, dz))
        step(1, {}, { x: dx / len, z: dz / len })
      }
      expect(distance(b, l)).toBeLessThanOrEqual(0.5)
    }
    expect(s.phase).toBe('play')
  }
})
it('requires a well-timed jump to clear the bakery oven', () => {
  const { s, d, b, step } = room(2, 7)
  const oven = d.ovens[0]
  d.guards = []
  Object.assign(b, body(oven.x, 4.3))
  step(7, {}, { z: -1 })
  expect(s.event).toBe('burn')
  expect(d.crew[1].busts).toBe(1)
  expect(atExit(d, b)).toBe(true)
  step(50)
  Object.assign(b, body(oven.x, 4.3))
  step(1, {}, { jump: true, z: -1 })
  step(24, {}, { z: -1 })
  expect(b.z).toBeLessThan(oven.z - 2)
  expect(d.crew[1].busts).toBe(1)
})
it('changes blackout, speed, guards, jump, recharge and score through six twists', () => {
  const games = Array.from({ length: 7 }, (_, j) => room(2, 1, j - 1))
  const [base, long, fast, sleepy, jump, quick, double] = games
  const from = base.d.guards[0].x
  for (const { s, d, a, b, step } of games) {
    step(1, { jump: true, special: true }, { x: 1, jump: true })
    expect(shadow(d, a)).toBe(true)
    expect(d.ping.x).toBe(a.x)
    expect(d.ping.z).toBe(a.z)
    expect(d.pingTime).toBe(4)
    expect(s.news).toContain('Lights out')
    step(11, { x: 1, special: true }, { x: 1 })
    expect(a.x).not.toBe(d.ping.x)
    expect(b.y).toBeGreaterThan(0)
  }
  expect(long.d.darkTime - base.d.darkTime).toBeCloseTo(4.5)
  expect(fast.b.x / base.b.x).toBeCloseTo(1.45)
  expect(Math.abs(sleepy.d.guards[0].x - from)).toBeLessThan(
    Math.abs(base.d.guards[0].x - from),
  )
  expect(jump.b.y).toBeGreaterThan(base.b.y + 1.5)
  expect(base.d.cooldown - quick.d.cooldown).toBeCloseTo(7)
  expect(double.d.loot.map((l) => l.value)).toEqual([2, 2, 2, 2, 2])
  expect(base.d.loot.map((l) => l.value)).toEqual([1, 1, 1, 1, 2])
  for (const run of games) run.step(150)
  expect(base.d.pingTime + base.d.darkTime).toBe(0)
  expect(long.d.darkTime).toBeGreaterThan(0)
  expect(quick.d.cooldown).toBe(0)
  expect(base.d.cooldown).toBeGreaterThan(5)
  quick.step(1, { special: true })
  expect(quick.d.darkTime).toBe(4.5)
  Object.assign(double.b, body(0, 1))
  double.step(1, {}, { action: true })
  Object.assign(double.b, body(0, 9))
  double.step()
  expect(double.d.bank).toBe(2)
})
it('refreshes all prizes after a clean sweep without resetting banked points', () => {
  const { s, d, b, step } = room()
  for (let j = 1; j < d.loot.length; j++) d.loot[j].banked = true
  d.bank = 5
  d.guards = []
  Object.assign(b, body(0, 1))
  step(1, {}, { action: true })
  Object.assign(b, body(0, 9))
  step()
  expect(s.event).toBe('clear')
  expect(d.best).toBe(6)
  expect(d.bank).toBe(6)
  expect(d.loot.every((l) => !l.banked && !l.carriers.length)).toBe(true)
  expect(d.crew[1].carry).toBe(-1)
  s.time = 0.01
  step(77)
  expect(s.phase).toBe('twist')
  step(305)
  expect(s.round).toBe(2)
  expect(s.data.bank).toBe(0)
  expect(s.data.best).toBe(6)
})
it('scores five jobs out of nine, gives a reason, and clears best haul on replay', () => {
  for (const prior of [3, 4, 5])
    for (const saved of [false, true]) {
      const { s, d, a, b, step } = room(2, 9)
      a.rounds = b.rounds = prior
      d.bank = d.best = saved ? d.quota : d.quota - 1
      s.time = 0.01
      step()
      expect(d.summary).toContain(saved ? 'Job done' : 'Time up')
      expect(s.phase).toBe('play')
      step(76)
      expect(s.phase).toBe('results')
      expect(s.winner).toBe(prior + Number(saved) >= 5 ? 'team' : '')
      step(1, { choice: 'again' }, { choice: 'again' })
      expect(s.round).toBe(1)
      expect(s.phase).toBe('play')
      expect(a.rounds + b.rounds + a.stat + b.stat + s.data.best).toBe(0)
    }
})
it('resumes a live carry and expiring lock from JSON through a bot takeover and a human return', () => {
  const { s, d, a, b, c, step } = room(3, 9)
  const gate = d.doors[1]
  // Operator is p2 for the ninth job. Open it and start a carry on the final shift.
  Object.assign(a, body(d.loot[1].x, d.loot[1].z))
  step(1, { action: true }, { z: -1 }, { action: true, special: true })
  expect(gate.open).toBe(true)
  expect(d.crew[0].carry).toBe(1)
  expect(c.y).toBe(4.5)
  gate.timer = 1
  const restored = JSON.parse(JSON.stringify(s))
  for (let t = 0; t < 1800 && s.phase !== 'results'; t++) {
    const inputs: Record<string, Input> = {}
    if (t === 120) inputs[b.id] = { ...idle(), x: 1 }
    tick(s, inputs)
    tick(restored, inputs)
    if (t === 120) expect(b.bot).toBe(false)
    if (t === 122) expect(b.bot).toBe(true)
    if (!(t % 97)) expect(restored).toEqual(s)
  }
  expect(s.phase).toBe('results')
  expect(restored).toEqual(s)
  tick(s, { p2: { ...idle(), choice: 'board' } })
  expect(s.phase).toBe('board')
})
