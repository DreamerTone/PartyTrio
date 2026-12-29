import { expect, it } from 'vitest'
import {
  add,
  body,
  create,
  distance,
  register,
  tick,
  towards,
} from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  action,
  eggHP,
  maxHP,
  driftTime,
  placement,
  pilot,
  nextWind,
  rules,
  target,
  type Match,
} from '../src/games/nest-egg/rules'
const game = 'Nest Egg'
register(game, rules)

function room(seats = 2, round = 1, twist = -1) {
  const s = create()
  Object.assign(s, { game, round, twist, phase: round ? 'play' : 'warm' })
  for (let n = 0; n < seats; n++)
    add(s, 'p' + n, { name: 'Pal' + n, animal: n, hat: n })
  rules.start(s)
  if (!round) s.data.started = true
  const d = s.data as Match
  const [p, q] = s.players,
    c = d.crew[p.id],
    rival = d.crew[q.id]
  function step(frames = 1, a: Partial<Input> = {}, b: Partial<Input> = {}) {
    for (let i = 0; i < frames; i++)
      tick(s, { p0: { ...idle(), ...a }, p1: { ...idle(), ...b }, p2: idle() })
  }
  return { s, d, p, q, c, rival, step }
}

function simulate(
  seed: number,
  seats: number,
  mode: 'idle' | 'mash' | 'solo' | 'party',
) {
  const { s } = room(seats, 0)
  const subject = s.players[seed % seats]
  s.frame = seed * 211
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)
  const inputs: Record<string, Input> = {}
  let frames = 0,
    rounds = 0,
    eggs = 0,
    hits = 0,
    kos = 0,
    blocks = 0,
    gears = 0,
    falls = 0,
    survived = 0
  const arenas = new Set<number>()
  while (s.phase !== 'results' && frames++ < 22200) {
    const d = s.data as Match
    if (mode === 'idle') inputs[subject.id] = idle()
    // Pursue an intact egg or its owner. Randomly mash every 0.2s,
    // preserving the build hold until the next decision.
    if (mode === 'mash') {
      if (frames % 6 === 1) {
        const r = random() >>> 8
        const other = s.players.find((p) => p !== subject)!
        const i =
          r % 4
            ? towards(
                subject,
                d.crew[other.id].egg
                  ? d.homes[s.players.indexOf(other)].egg
                  : other,
              )
            : towards(subject, other)
        inputs[subject.id] = {
          ...i,
          action: !!(r & 4),
          held: !!(r & 4),
          jump: !!(r & 8),
          special: !!(r & 16),
        }
      } else
        Object.assign(inputs[subject.id], {
          action: false,
          jump: false,
          special: false,
        })
    }
    if (mode === 'solo' || mode === 'party')
      s.players.forEach((p, n) => {
        if (mode === 'party' || p === subject) inputs[p.id] = rules.bot(s, p, n)
      })
    tick(s, inputs)
    if (
      s.phase === 'play' &&
      d === s.data &&
      d.finished &&
      rounds !== s.round
    ) {
      rounds = s.round
      arenas.add(d.arena)
      if (d.victor !== 'tie') survived++
      for (const c of Object.values(d.crew)) {
        eggs += c.eggs
        hits += c.hits
        kos += c.kos
        falls += c.falls
        blocks += c.blocks
        gears += c.gears
      }
    }
  }
  expect(s.phase).toBe('results')
  expect(rounds).toBe(rules.rounds)
  expect(arenas.size).toBe(3)
  const scores = s.players.map((p) => p.score)
  expect(scores.reduce((a, b) => a + b, 0)).toBe(eggs * 2 + survived * 3)
  expect(s.players.reduce((a, p) => a + p.stat, 0)).toBe(eggs)
  expect(
    s.winner === 'tie' ||
      s.players.find((p) => p.id === s.winner)?.score === Math.max(...scores),
  ).toBe(true)
  if (mode === 'idle') expect(subject.score).toBe(0)
  return {
    duration: Math.round(frames / 30),
    scores,
    eggs,
    hits,
    kos,
    falls,
    blocks,
    gears,
    survived,
    won: s.winner === subject.id,
    lost: s.winner !== subject.id && s.winner !== 'tie',
  }
}

it('plays twelve flights with one, two or three simulated human seats', () => {
  for (const seats of [2, 3]) {
    const runs = Array.from({ length: 6 }, (_, i) =>
      simulate(i + 1, seats, i % 2 ? 'solo' : 'party'),
    )
    const duration = runs.reduce((a, r) => a + r.duration, 0) / runs.length
    console.log(
      'Nest Egg',
      seats,
      'seats, mean duration',
      Math.round(duration),
      's',
      runs.map(
        ({ duration, scores, eggs, hits, kos, falls, blocks, gears }) => ({
          duration,
          scores,
          eggs,
          hits,
          kos,
          falls,
          blocks,
          gears,
        }),
      ),
    )
    expect(duration).toBeGreaterThanOrEqual(480)
    expect(
      runs.every(
        (r) =>
          r.duration <= 720 &&
          r.eggs >= 6 &&
          r.kos > 5 &&
          r.blocks > 15 &&
          r.gears > 5,
      ),
    ).toBe(true)
  }
}, 60000)
it('beats a navigating masher in at least 40 of 50 duels, alternating seats', () => {
  const runs = Array.from({ length: 50 }, (_, i) => simulate(i + 1, 2, 'mash'))
  const wins = runs.filter((r) => r.lost).length
  console.log(
    'Skilled wins',
    wins,
    '/ 50, sample scores',
    runs.slice(0, 6).map((r) => r.scores),
  )
  expect(wins).toBeGreaterThanOrEqual(40)
}, 120000)
it('never awards a point or a win to an idle player', () => {
  const runs = Array.from({ length: 12 }, (_, i) =>
    simulate(Math.floor(i / 2), 2 + (i % 2), 'idle'),
  )
  console.log('Idle wins', runs.filter((r) => r.won).length, '/', runs.length)
  expect(runs.every((r) => !r.won)).toBe(true)
}, 60000)

it('every seat can practise armour, a held crossing, gear, bash and jump without scoring', () => {
  for (const seats of [2, 3]) {
    const { s, d } = room(seats, 0)
    const all = (frames: number, i: Partial<Input>, run = false) => {
      for (let n = 0; n < frames; n++) {
        const inputs: Record<string, Input> = {}
        for (const p of s.players)
          inputs[p.id] = {
            ...(run ? towards(p, { x: 0, z: 0 }) : idle()),
            ...i,
          }
        tick(s, inputs)
      }
    }
    expect(s.time).toBe(25)
    for (const p of s.players) {
      expect(d.spawnYaw[p.id]).toBe(p.angle)
      expect(action(s, p)).toBe('Armour')
    }
    all(1, { action: true })
    all(6, { action: true })
    for (const p of s.players) expect(action(s, p)).toBe('Bridge')
    all(86, { held: true }, true)
    all(4, {})
    for (const [i, p] of s.players.entries()) {
      const c = d.crew[p.id]
      expect([c.armour, c.twigs, c.blocks, c.gold]).toEqual([2, 0, 5, 2])
      expect(action(s, p)).toBe('Gear')
      expect(distance(p, d.targets[i])).toBeCloseTo(1.13)
      expect(target(s, p)?.kind).toBe('target')
    }
    all(1, { action: true })
    all(1, { special: true })
    all(1, { jump: true })
    for (const p of s.players) {
      const c = d.crew[p.id]
      expect(c.gear && c.jump && c.gold === 0).toBe(true)
      expect(c.hits).toBe(1)
      expect(p.score + p.stat).toBe(0)
      expect(p.y).toBeGreaterThan(0)
    }
    while (s.phase === 'warm') all(1, {})
    expect(s.round).toBe(1)
    expect(s.data.blocks).toEqual([])
    expect(s.data.targets).toEqual([])
    expect(s.data.crew.p0.armour).toBe(0)
    expect(s.data.crew.p0.gear).toBe(false)
  }
})

it('supports rush or defence, charges three twigs per pair and replenishes only home wood', () => {
  const guard = room()
  const rush = room()
  for (let n = 0; n < 120; n++) {
    guard.step(1, pilot(guard.s, guard.p, 0, 'guard'), { z: 1, held: true })
    rush.step(1, pilot(rush.s, rush.p, 0, 'rush'), { z: 1, held: true })
    if (rush.c.gear) break
  }
  expect(guard.c.armour).toBe(2)
  expect(rush.c.armour).toBe(0)
  expect(rush.c.gear).toBe(true)
  expect(guard.c.gear).toBe(false)
  const { d, p, q, c, rival, step } = room()
  step(1, { action: true })
  step(6, { held: true })
  expect([c.twigs, c.armour]).toEqual([2, 2])
  step(1, { action: true })
  expect(c.twigs).toBe(2)
  const twig = d.pickups.find((a) => a.owner === p.id)!
  Object.assign(q, body(twig.x, twig.z))
  step()
  expect(rival.twigs).toBe(5)
  expect(twig.cool).toBe(0)
  Object.assign(q, body(0, -17))
  Object.assign(p, body(twig.x, twig.z))
  step()
  expect(c.twigs).toBe(5)
  expect(twig.cool).toBe(7)
  Object.assign(p, body(0, 18))
  step(1, { action: true })
  expect([c.twigs, c.armour]).toEqual([2, 4])
  step(211)
  expect(twig.cool).toBe(0)
})

it('joins two builders’ work at one seam without double-charging and lets either cross', () => {
  const { s, d, p, q, c, rival, step } = room()
  expect(placement(s, p)).toBeNull()
  Object.assign(p, body(0, 13.8), { angle: Math.PI })
  expect(placement(s, p)).toBeNull()
  p.angle = 0
  expect(placement(s, p)?.index).toBe(4)
  Object.assign(q, body(0, 3.1), { angle: Math.PI })
  expect(placement(s, q)?.index).toBe(0)
  step(22, { z: -1, held: true }, { z: 1, held: true })
  expect(d.blocks.map((b) => b.index).sort()).toEqual([0, 1, 2, 3, 4])
  expect(c.twigs + rival.twigs).toBe(5)
  expect(c.blocks > 0 && rival.blocks > 0).toBe(true)
  Object.assign(p, body(0, 1.2))
  step(45, {}, { z: 1 })
  expect(q.z).toBeGreaterThan(14)
  expect(q.ground).toBe(true)
  expect(c.twigs + rival.twigs).toBe(5)
})

it('can leap a missing end, but walking into the gap costs gear and delays the return', () => {
  const { p, c, step } = room()
  c.twigs = 3
  step(49, { z: -1, held: true })
  expect(c.blocks).toBe(3)
  expect(p.z).toBeCloseTo(8.65, 0)
  step(5, { z: -1 })
  step(1, { z: -1, jump: true })
  step(22, { z: -1 })
  expect(p.ground && p.z < 4).toBe(true)
  expect(c.falls).toBe(0)
  c.gear = true
  step(75, { z: -1 })
  expect(c.out).toBe(true)
  expect(c.gear).toBe(false)
  expect(c.respawn).toBeGreaterThan(0)
  expect(c.reason).toContain('Fell')
  step(61)
  expect(p.z).toBeCloseTo(18)
  expect(c.shield).toBeGreaterThan(0)
  expect(c.hp).toBe(maxHP)
})

it('gold is shared, regrows, and must be spent at the hub', () => {
  const { p, q, c, rival, step, s, d } = room()
  Object.assign(p, body(0, 0))
  step()
  expect(c.gold).toBe(1)
  step(1, { action: true })
  expect(c.gear).toBe(false)
  expect(s.news).toContain('2 gold')
  Object.assign(p, body(0, 3))
  Object.assign(q, body(0, 0))
  step()
  expect([c.gold, rival.gold]).toEqual([2, 0])
  Object.assign(p, body(0, 14))
  step(1, { action: true })
  expect(c.gear).toBe(false)
  Object.assign(p, body(0, 2))
  step(4)
  step(1, { action: true })
  expect(c.gear).toBe(true)
  expect(c.gold).toBe(0)
  step(121)
  expect(d.pickups.filter((a) => a.gold && a.cool > 0)).toHaveLength(1)
  expect(rival.gold).toBe(1)
})

it('hits armour first, carries heavy damage through the last layer and awards a single egg bonus', () => {
  const { s, d, p, q, c, rival, step } = room()
  const egg = d.homes[1].egg
  Object.assign(q, body(0, 0))
  Object.assign(p, body(egg.x, egg.z + 2))
  rival.armour = 2
  expect(target(s, p)?.kind).toBe('egg')
  step(1, { special: true })
  expect([rival.armour, rival.egg]).toEqual([1, eggHP])
  step(1, { special: true })
  expect(rival.armour).toBe(1)
  c.gear = true
  step(41)
  step(1, { special: true })
  expect([rival.armour, rival.egg]).toEqual([0, eggHP - 1])
  while (rival.egg > 0 && d.ticks < 450) step(1, { special: true })
  expect(rival.egg).toBe(0)
  expect(s.event).toBe('smash')
  expect(s.focus).toEqual(egg)
  expect(s.focusTime).toBeGreaterThan(1)
  expect(p.score).toBe(2)
  expect(c.eggs).toBe(1)
  expect(rival.out).toBe(false)
  step(55, { special: true })
  expect([p.score, p.stat]).toEqual([2, 1])
})

it('allows a dodge, can shove a rival off, and pays three to the last survivor', () => {
  const { s, d, p, q, c, rival, step } = room()
  Object.assign(p, body(0, 0))
  Object.assign(q, body(0, -2))
  rival.egg = 0
  step(1, {}, { jump: true })
  step(8)
  expect(target(s, p)).toBeNull()
  step(1, { special: true })
  expect(rival.hp).toBe(maxHP)
  step(42)
  Object.assign(p, body(0, -1.5))
  Object.assign(q, body(0, -3.7))
  step(1, { special: true })
  expect(rival.hp).toBe(maxHP - 1)
  expect(rival.hit).toBeGreaterThan(0)
  step(30)
  expect(rival.out).toBe(true)
  expect(rival.reason).toContain('Shoved by Pal0')
  expect(rival.respawn).toBe(0)
  expect(c.kos).toBe(1)
  expect(d.victor).toBe(p.id)
  expect(p.score).toBe(3)
})

it('honours a return earned before the egg broke, then switches to spectator on the last KO', () => {
  const { s, d, p, q, c, rival, step } = room(3)
  const egg = d.homes[1].egg
  Object.assign(q, body(0, 8, -5))
  step()
  expect(rival.respawn).toBe(2)
  Object.assign(p, body(egg.x, egg.z + 1.8))
  rival.egg = 1
  step(1, { special: true })
  expect(s.news).toContain('Final return')
  expect(rival.egg).toBe(0)
  step(59)
  expect(rival.out).toBe(false)
  expect(rival.shield).toBeGreaterThan(1)
  expect(target(s, p)).toBeNull()
  step(50)
  Object.assign(p, body(q.x, q.z + 2))
  rival.hp = 1
  step(1, { special: true })
  expect([rival.out, rival.respawn, rival.hp, c.kos]).toEqual([true, 0, 0, 1])
  expect(d.finished).toBe(false)
  const previous = rival.watch
  step(1, {}, { action: true })
  expect(rival.watch).not.toBe(previous)
  expect(s.players[rival.watch]).not.toBe(q)
})

it('simultaneous final heavy swings both land without a phantom survival bonus', () => {
  const { p, q, c, rival, d, step } = room()
  Object.assign(p, body(0, 1))
  Object.assign(q, body(0, -1))
  c.hp = rival.hp = 2
  c.gear = rival.gear = true
  c.egg = rival.egg = 0
  step(1, { special: true }, { special: true })
  expect(d.finished).toBe(true)
  expect(d.victor).toBe('tie')
  expect([p.score, q.score, c.kos, rival.kos]).toEqual([0, 0, 1, 1])
})

it('moves supported feet, eggs, twigs and bridge segments together and leaves airborne players free', () => {
  const { s, p, q, d, step } = room(3)
  const wood = d.pickups[0]
  const home = d.homes[0]
  const flyer = s.players[2]
  step(78, { z: -1, held: true })
  const middle = d.blocks[2]
  Object.assign(p, body(middle.x, middle.z))
  const eggOffset = home.egg.z - home.z
  const woodOffset = wood.z - home.z
  const qOffset = distance(q, d.homes[1])
  const before = flyer.z
  s.time = driftTime(s)
  flyer.ground = false
  flyer.y = 2
  step()
  expect(d.drift).toBe(true)
  expect(flyer.z).toBe(before)
  step(150)
  expect(d.radius).toBeCloseTo(13.75, 1)
  expect(distance(p, middle)).toBeCloseTo(0)
  expect(p.ground).toBe(true)
  expect(distance(q, d.homes[1])).toBeCloseTo(qOffset)
  step(150)
  expect(d.radius).toBeCloseTo(10.5)
  expect(home.egg.z - home.z).toBeCloseTo(eggOffset)
  expect(wood.z - home.z).toBeCloseTo(woodOffset)
  expect(distance(p, middle)).toBeCloseTo(0)
  expect(middle.depth).toBeCloseTo(0.5)
  expect(d.blocks[0].z + middle.depth / 2).toBeCloseTo(d.radius - 4)
  expect(d.blocks[4].z - middle.depth / 2).toBeCloseTo(4)
})

it('rotates arena pairings, warns before alternating gusts, and launches across an unbuilt lane', () => {
  const arenas = Array.from(
    { length: rules.rounds },
    (_, i) => room(2, i + 1).d.arena,
  )
  expect(arenas).toEqual([0, 1, 2, 1, 2, 0, 2, 0, 1, 0, 1, 2])
  const calm = room(),
    wind = room(2, 2)
  for (const r of [calm, wind]) {
    r.step(49, { z: -1, held: true })
    r.step(20)
  }
  expect(wind.d.warning).toBe(true)
  const gust = nextWind(wind.d)
  for (const r of [calm, wind]) r.step(46)
  expect(wind.d.wind).toBe(gust)
  expect(wind.p.x).toBeGreaterThan(0.5)
  expect(calm.p.x).toBe(0)
  expect(wind.q.x).toBeCloseTo(0)
  wind.step(186)
  expect(wind.d.wind).toBe(-gust)
  expect(wind.c.falls).toBe(1)
  for (const twist of [-1, 0]) {
    const { p, c, d, step } = room(2, 3, twist)
    step(20, { z: -1 })
    expect(d.homes[0].spring).toBeGreaterThan(0)
    expect(p.vy).toBeGreaterThan(20)
    step(61, { z: -1 })
    expect(p.ground).toBe(true)
    expect(c.blocks + c.falls).toBe(0)
    expect(p.z).toBeLessThan(4)
  }
})

it('applies moon jumps, free bridges, double gold, mighty shoves, extra shells and early drift', () => {
  const regular = room()
  const [moon, free, double, mighty, shells, early] = rules.twists.map((_, i) =>
    room(2, 1, i),
  )
  for (const r of [regular, moon]) {
    r.step(1, { jump: true })
    r.step(24)
  }
  expect(regular.p.ground).toBe(true)
  expect(moon.p.y).toBeGreaterThan(2)
  for (const r of [regular, free, double]) {
    r.step(82, { z: -1, held: true })
    expect(r.c.blocks).toBe(5)
  }
  expect(regular.c.twigs).toBe(0)
  expect(free.c.twigs).toBe(5)
  expect(double.c.gold).toBe(regular.c.gold * 2)
  for (const r of [regular, mighty]) {
    Object.assign(r.p, body(0, 1))
    Object.assign(r.q, body(0, -1))
    r.step(1, { special: true })
  }
  expect(mighty.q.vz).toBeCloseTo(regular.q.vz * 2)
  expect(shells.c.armour).toBe(2)
  expect(shells.rival.armour).toBe(2)
  for (const r of [regular, early]) {
    r.s.time = 29
    r.step()
  }
  expect([regular.d.drift, early.d.drift]).toEqual([false, true])
  expect(early.d.radius).toBeLessThan(regular.d.radius)
})

it('at the horn excludes idle seats, then checks egg, hearts and distance to gold in order', () => {
  for (const mode of [
    'idle',
    'intact egg',
    'most hearts',
    'closest to gold',
    'tie',
  ]) {
    const { s, d, p, q, c, rival, step } = room()
    Object.assign(p, body(0, mode === 'closest to gold' ? 1 : 2))
    Object.assign(
      q,
      body(0, mode === 'tie' || mode === 'closest to gold' ? -2 : -1),
    )
    c.active = true
    rival.active = mode !== 'idle'
    if (mode === 'intact egg') {
      c.hp = 1
      rival.egg = 0
    } else if (mode === 'most hearts') rival.hp = 1
    s.time = 0
    step()
    expect(d.victor).toBe(mode === 'tie' ? 'tie' : p.id)
    expect(p.score).toBe(mode === 'tie' ? 0 : 3)
    if (mode !== 'idle' && mode !== 'tie') expect(d.reason).toContain(mode)
  }
})

it('restores a mid-drift JSON snapshot and clears the match for Again', () => {
  const { s, p, step } = room(3, 12, 5)
  step(70, { z: -1, held: true })
  p.score = 300
  s.time = 27
  step(40)
  expect(s.data.drift).toBe(true)
  const copy = JSON.parse(JSON.stringify(s))
  for (let n = 0; n < 1700 && s.phase !== 'results'; n++) {
    tick(s, {})
    tick(copy, {})
  }
  expect(copy).toEqual(s)
  expect(s.phase).toBe('results')
  expect(s.winner).toBe(p.id)
  tick(s, { p0: { ...idle(), choice: 'again' } })
  expect([s.phase, s.round, s.twist, s.leader]).toEqual(['play', 1, -1, p.id])
  expect(s.players.every((q) => q.score === 0 && q.stat === 0)).toBe(true)
  expect(s.data.blocks).toEqual([])
  expect(s.data.crew[p.id].egg).toBe(eggHP)
  expect(s.data.crew[p.id].gear).toBe(false)
})
