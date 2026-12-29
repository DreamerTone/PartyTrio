import { it, expect } from 'vitest'
import {
  create,
  add,
  register,
  tick,
  towards,
  body,
  distance,
} from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  type Match,
  stands,
  gates,
  forks,
  action,
  actions,
  nearStand,
  path,
  driveTime,
} from '../src/games/meltdown/rules'
const game = 'Meltdown'
register(game, rules)
function room(n = 2, round = 1, twist = -1, seed = 0) {
  const s = create()
  Object.assign(s, {
    game,
    round,
    twist,
    phase: round ? 'play' : 'warm',
    frame: seed * 211,
  })
  for (let i = 0; i < n; i++)
    add(s, 'p' + i, { name: 'Pal' + i, hat: i, animal: i })
  rules.start(s)
  if (!round) s.data.started = true
  const d = s.data as Match
  const [p, q] = s.players,
    c = d.crew.p0,
    r = d.crew.p1
  function step(frames = 1, a: Partial<Input> = {}, b: Partial<Input> = {}) {
    for (let i = 0; i < frames; i++)
      tick(s, { p0: { ...idle(), ...a }, p1: { ...idle(), ...b }, p2: idle() })
  }
  return { s, d, p, q, c, r, step }
}
type Style = 'bots' | 'solo' | 'all' | 'mash' | 'idle' | 'paced'
function simulate(seed: number, n: number, style: Style) {
  const { s } = room(n, 0, -1, seed)
  const passenger = seed % n
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8
  let frames = 0
  const heats: number[] = [],
    stops: number[] = [],
    roles: string[] = [],
    combos: number[] = [],
    arenas: number[] = [],
    routes: number[] = []
  const inputs: Record<string, Input> = {}
  while (s.phase !== 'results' && frames++ < 22000) {
    const d = s.data as Match
    s.players.forEach((p, j) => {
      if (style === 'all' || (style === 'solo' && j === passenger))
        inputs[p.id] = rules.bot(s, p, j)
      if (style === 'idle' && j === passenger) inputs[p.id] = idle()
      if (style === 'paced') {
        if (frames % 7 === 1) inputs[p.id] = rules.bot(s, p, j)
        else
          Object.assign(inputs[p.id], {
            jump: false,
            special: false,
            action: false,
          })
      }
      // Change direction and mash five times per second. They know to aim
      // for the truck a third of the time but never watch for a wave.
      if (style === 'mash') {
        if (frames % 6 === 1) {
          const r = random()
          const i = towards(p, d.truck)
          inputs[p.id] = {
            ...i,
            x: r % 3 ? Math.sign((r % 5) - 2) : i.x,
            z: r % 3 ? Math.sign((r % 7) - 3) : i.z,
            jump: !!(r & 8),
            held: !!(r & 16),
            action: !!(r & 16),
            special: !!(r & 32),
          }
        } else
          Object.assign(inputs[p.id], {
            jump: false,
            special: false,
            action: false,
          })
      }
      if (s.phase === 'twist' && ['all', 'solo', 'paced'].includes(style))
        inputs[p.id] && (inputs[p.id].choice = seed % 2 ? '1' : '0')
    })
    tick(s, inputs)
    if (d === s.data && d.finished && stops.length < s.round) {
      heats.push(Math.round(d.heat))
      stops.push(+d.won)
      roles.push(
        Object.values(d.crew)
          .map((c) => c.role)
          .sort()
          .join(''),
      )
      combos.push(d.combos)
      arenas.push(d.arena)
      routes.push(d.route)
    }
  }
  expect(s.phase).toBe('results')
  expect(arenas).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2])
  expect(s.winner === 'team').toBe(stops[8] === 1 && s.players[0].rounds >= 5)
  return {
    seconds: Math.round(frames / 30),
    won: s.winner === 'team',
    saved: s.players[0].rounds,
    heats,
    stops,
    roles,
    combos,
    routes,
  }
}
it('runs full nine-stop matches with bots and one, two or three players', () => {
  for (const n of [2, 3])
    for (const style of ['bots', 'solo', 'all', 'paced'] as const) {
      const runs = Array.from({ length: 4 }, (_, i) => simulate(i, n, style))
      for (const r of runs) {
        expect(r.seconds).toBeGreaterThanOrEqual(480)
        expect(r.seconds).toBeLessThanOrEqual(720)
        expect(r.roles.every((roles) => new Set(roles).size === n)).toBe(true)
        expect(r.combos.reduce((a, b) => a + b, 0)).toBeGreaterThan(40)
        expect(r.saved).toBeGreaterThanOrEqual(5)
        expect(r.heats.every((h) => h >= 0 && h <= 100)).toBe(true)
      }
      if (style === 'bots')
        expect(new Set(runs.flatMap((r) => r.routes))).toEqual(
          new Set([-1, 0, 1]),
        )
      const wins = runs.filter((r) => r.won).length
      console.log(
        n,
        style,
        'seconds',
        runs.map((a) => a.seconds),
        'wins',
        wins,
        '/',
        runs.length,
      )
      expect(wins).toBeGreaterThanOrEqual(2)
    }
}, 60000)
it('requires active players to deliver the last tub', () => {
  for (const style of ['idle', 'mash'] as const) {
    const runs = Array.from({ length: 50 }, (_, i) =>
      simulate(i, 2 + (i % 2), style),
    )
    console.log(style, 'wins', runs.filter((a) => a.won).length, '/50')
    if (style === 'idle') expect(runs.every((a) => a.saved === 0)).toBe(true)
    expect(runs.filter((a) => a.won).length).toBeLessThanOrEqual(
      style === 'idle' ? 0 : 10,
    )
  }
}, 120000)

it('teaches tool selection, jump, held attacks and powers without carrying practice points into play', () => {
  const { s, d } = room(3, 0)
  const all = (i: Partial<Input>) => {
    const input = { ...idle(), ...i }
    tick(s, { p0: input, p1: input, p2: input })
  }
  expect(s.time).toBe(25)
  for (const [j, p] of s.players.entries()) {
    expect(nearStand(s, p)).toBe(j)
    expect(action(s, p)).toBe('Take')
  }
  all({ action: true })
  all({ jump: true, held: true, special: true })
  for (const [j, p] of s.players.entries()) {
    const c = d.crew[p.id]
    expect(c.role).toBe(j)
    expect(action(s, p)).toBe(actions[j])
    expect(c.jump && c.used && c.special).toBe(true)
    expect(p.y).toBeGreaterThan(0)
    expect(c.power).toBe(8)
  }
  expect(d.shield).toBeGreaterThan(2)
  expect(d.shots).toHaveLength(7)
  for (let j = 2; j < 180; j++) all({})
  expect(d.prep).toBe(0)
  expect(d.progress).toBe(0)
  for (let j = 0; j < 60; j++) all({ z: -0.28, held: true })
  expect(d.moving).toBe(true)
  expect(d.serial).toBeGreaterThanOrEqual(2)
  while (s.phase === 'warm') all({ held: true })
  expect(s.round).toBe(1)
  expect(s.data.progress + s.data.heat + s.data.saved).toBe(0)
  expect(
    s.players.every(
      (p) =>
        p.score === 0 &&
        p.stat === 0 &&
        p.rounds === 0 &&
        s.data.crew[p.id].role === -1,
    ),
  ).toBe(true)
})
it('never duplicates a role even when two players reach the same stand on one tick', () => {
  const { s, p, q, c, r, step } = room()
  Object.assign(p, stands[1])
  Object.assign(q, stands[1])
  step(1, { action: true }, { action: true })
  expect(c.role).toBe(1)
  expect(r.role).toBe(-1)
  expect(nearStand(s, q)).toBe(-1)
  step(239)
  expect(r.role).toBe(0)
  expect(nearStand(s, q)).toBe(-1)
})
it('backs a route on foot, changes a vote and trades a longer reach for half power cooldown', () => {
  for (const reroute of [false, true]) {
    const { s, d, c, r, p, q, step } = room(2, 2)
    step(1, { action: true }, { action: true })
    Object.assign(p, gates[0])
    Object.assign(q, gates[1])
    step()
    expect([c.upgrade, r.upgrade]).toEqual([0, 1])
    Object.assign(p, forks[0])
    Object.assign(q, forks[1])
    step()
    expect([c.vote, r.vote]).toEqual([0, 1])
    if (reroute) Object.assign(p, forks[1])
    step(237)
    expect(d.route).toBe(+reroute)
    expect(driveTime(s)).toBe(reroute ? 36 : 42)
    expect(path(d.route, 0.5).x).toBe(reroute ? 3 : -3)
    step(1, { special: true }, { special: true })
    expect([c.power, r.power]).toEqual([8, 4])
  }
})
it('moves only with an escort, pauses at the edge and resumes on return', () => {
  const { p, d, step } = room()
  step(250)
  expect(d.progress).toBe(0)
  Object.assign(p, body(3, 17))
  step(30)
  expect(d.moving).toBe(true)
  expect(d.progress).toBeCloseTo(1 / 42)
  expect(distance(p, d.truck)).toBeLessThan(d.ring)
  p.x = 8
  const progress = d.progress
  step(7)
  expect(d.moving).toBe(false)
  expect(d.progress).toBe(progress)
  p.x = 3
  step()
  expect(d.progress).toBeGreaterThan(progress)
})

// Isolate a live heat creature from the first pack for a reproducible exchange.
function encounter(twist = -1) {
  const a = room(2, 1, twist)
  a.step(241)
  const { p, q, d } = a
  Object.assign(p, body(-2, 14))
  Object.assign(q, body(2, 14))
  const [e] = d.enemies
  Object.assign(e, { x: 0, z: 12, hp: 20, max: 20 })
  d.enemies = [e]
  return { ...a, e }
}
it('combines crowd freeze and shatter, shove and blast, spray and shove', () => {
  const { d, e, c, r, step } = encounter()
  expect([c.role, r.role]).toEqual([0, 1])
  r.role = 2
  step(1, {}, { special: true })
  expect(e.frozen).toBeGreaterThan(2)
  const z = e.z
  step(8)
  expect(e.z).toBe(z)
  step(1, { held: true })
  expect(e.frozen).toBe(0)
  expect([e.hp, c.combos, d.combos]).toEqual([12, 1, 1])
  const b = encounter()
  b.step(1, {}, { held: true })
  expect(b.e.shoved).toBeGreaterThan(0.5)
  expect(b.e.z).toBeLessThan(12)
  b.step(1, { action: true })
  expect([b.e.hp, b.c.combos]).toEqual([13.5, 1])
  const f = encounter()
  f.c.role = 2
  f.step(1, { held: true })
  expect(f.e.slow).toBeGreaterThan(1)
  f.step(1, {}, { held: true })
  expect([f.e.hp, f.r.combos]).toEqual([16.5, 1])
})
it('gives each twist a measurable change to the same encounter', () => {
  const regular = encounter()
  const [moon, double, huge, deep, push, turbo] = rules.twists.map((_, i) =>
    encounter(i),
  )
  for (const a of [regular, moon, double, huge, deep, push, turbo])
    a.step(1, { jump: true, held: true })
  expect(double.e.hp).toBe(16)
  expect(regular.e.hp).toBe(18)
  expect(huge.d.ring).toBe(8)
  expect(regular.d.ring).toBe(4.8)
  expect(deep.e.frozen).toBeGreaterThan(1)
  expect(push.e.vz).toBeLessThan(0)
  expect(turbo.d.progress).toBeGreaterThan(regular.d.progress)
  const cone = encounter(),
    cannon = encounter(4)
  for (const a of [cone, cannon]) a.step(1, {}, { held: true })
  expect(cannon.e.vz).toBeCloseTo(2 * cone.e.vz)
  console.log(
    'Scooper damage',
    20 - regular.e.hp,
    'Double scoops',
    20 - double.e.hp,
    'Escort radius',
    regular.d.ring,
    'Huge escort ring',
    huge.d.ring,
    'Ice seconds',
    regular.e.frozen,
    'Deep freeze',
    deep.e.frozen,
    'Cone velocity',
    cone.e.vz,
    'Double shoves',
    cannon.e.vz,
    'Seconds to finish',
    driveTime(regular.s),
    'Turbo truck',
    driveTime(turbo.s),
  )
  for (const a of [regular, moon]) a.step(25)
  console.log(
    'After 26 frames, jump height',
    regular.p.y,
    'Moon jumps',
    moon.p.y,
  )
  expect(regular.p.ground).toBe(true)
  expect(moon.p.y).toBeGreaterThan(2)
})
it('jumps a heat wave, stuns grounded helpers once per crossing, or shields everybody', () => {
  for (const shield of [false, true]) {
    const { d, c, r, step } = encounter()
    d.enemies = []
    d.wave = 11
    step(1, { jump: true }, { special: shield })
    step(14)
    expect(c.stun).toBe(0)
    expect(r.stun > 0).toBe(!shield)
    expect(Math.floor(d.heat)).toBe(shield ? 0 : 6)
  }
})
function finale() {
  const a = room(2, 9)
  const { d, step, p, q } = a
  step(240)
  d.spawn = d.surge = 80
  d.progress = 0.3
  d.truck = path(0, d.progress)
  Object.assign(p, body(d.truck.x - 2, d.truck.z - 3))
  Object.assign(q, body(d.truck.x + 2, d.truck.z - 3))
  step()
  const sun = d.enemies.find((e) => e.boss)!
  expect(sun.hp).toBe(sun.max)
  while (!d.charge && d.ticks < 360) step()
  expect(d.charge).toBe(2.4)
  expect(d.burst).toBe(9)
  return { ...a, sun }
}
it('telegraphs a 35 heat beam and allows a shield, freeze or a string of hits to stop it', () => {
  for (const method of ['miss', 'shield', 'freeze', 'focus']) {
    const { r, d, sun, step } = finale()
    const heat = d.heat
    if (method === 'freeze') r.role = 2
    step(
      1,
      { special: method === 'focus' },
      { special: method === 'freeze' || method === 'shield' },
    )
    if (method === 'focus') {
      expect(d.burst).toBe(6)
      expect(sun.hp).toBeLessThan(sun.max)
    }
    if (method === 'freeze') expect(d.charge).toBe(0)
    step(73, { held: method === 'focus' }, { held: method === 'focus' })
    expect(d.burst).toBe(0)
    expect(d.beam > 0).toBe(method === 'miss' || method === 'shield')
    expect(d.heat - heat > 34).toBe(method === 'miss')
  }
})
it('requires the last sun and five cold tubs, including the final one', () => {
  for (const [saved, survives] of [
    [8, true],
    [3, false],
    [4, false],
  ] as const) {
    const { s, d, sun, step } = finale()
    for (const p of s.players) p.rounds = saved
    d.saved = saved
    d.progress = 1
    if (!survives) sun.hp = 0
    s.time = 0
    step()
    expect(d.finished).toBe(true)
    expect(d.won).toBe(!survives)
    expect(d.saved).toBe(saved + Number(!survives))
    expect(s.time).toBe(3)
    if (survives) expect(d.reason).toContain('Sun')
    step(90)
    expect(s.phase).toBe('results')
    expect(s.winner === 'team').toBe(!survives && saved >= 4)
  }
})
it('resumes a serialized sunbeam with identical bot play after a disconnect', () => {
  const { s } = finale()
  const restored = JSON.parse(JSON.stringify(s))
  for (let j = 0; j < 1600 && s.phase !== 'results'; j++) {
    tick(s, {})
    tick(restored, {})
  }
  expect(s.phase).toBe('results')
  expect(restored).toEqual(s)
  tick(s, { p0: { ...idle(), choice: 'again' } })
  expect(s.phase).toBe('play')
  expect(s.round).toBe(1)
  expect(s.data.saved + s.data.heat + s.data.charge + s.data.beam).toBe(0)
  expect(s.players.every((p) => p.rounds + p.stat + p.score === 0)).toBe(true)
})

it('reaches a distant brute with Wide and lets only an unshielded brute heat the truck', () => {
  for (const wide of [true, false]) {
    const { p, c, e, d, step } = encounter()
    c.upgrade = wide ? 0 : 1
    e.brute = true
    e.x = p.x
    e.z = p.z - 10
    step(1, { held: true })
    expect(e.hp).toBe(wide ? 18 : 20)
    Object.assign(e, d.truck)
    step(1, {}, { special: wide })
    expect(d.enemies.length).toBe(0)
    expect(Math.trunc(d.heat)).toBe(wide ? 0 : 18)
  }
})
it('keeps frozen creatures against the moving bumper and the sun in front of it', () => {
  const { e, d, step } = encounter()
  e.frozen = 3
  e.z = d.truck.z - 2.6
  step(30)
  expect(e.z).toBeCloseTo(d.truck.z - 2.35)
  const fight = finale()
  fight.r.role = 2
  fight.step(1, {}, { special: true })
  fight.step(40)
  expect(fight.sun.frozen).toBeGreaterThan(0)
  expect(fight.sun.z).toBeCloseTo(fight.d.truck.z - 4.5)
})
it('explains a melted tub or missed deadline and opens the next stop with a fresh freezer', () => {
  for (const melt of [false, true]) {
    const { s, d, e, step } = encounter()
    if (melt) {
      d.heat = 95
      Object.assign(e, d.truck)
    } else s.time = 0
    step()
    expect(d.finished && !d.won).toBe(true)
    expect(d.reason).toContain(melt ? 'Melted' : 'Too late')
    step(91)
    expect(s.phase).toBe('twist')
    step(301)
    expect(s.round).toBe(2)
    expect(s.data.heat + s.data.saved).toBe(0)
  }
})
