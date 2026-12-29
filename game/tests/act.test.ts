import { expect, it } from 'vitest'
import { add, create, register, tick, towards } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  action,
  effects,
  near,
  replay,
  robots,
  rules,
  stations,
  target,
  type Match,
} from '../src/games/act-natural/rules'

const game = 'Act Natural'
register(game, rules)

function party(people = 2, round = 1, twist = -1) {
  const s = create()
  Object.assign(s, {
    game,
    phase: round ? 'play' : 'warm',
    time: 25,
    twist,
    round,
  })
  for (let n = 0; n < people; n++)
    add(s, 'p' + n, { name: 'Pal' + n, hat: n, animal: n })
  rules.start(s)
  if (!round) s.data.started = true
  const d = s.data as Match,
    [p, q] = s.players
  const c = d.crew[p.id],
    rival = d.crew[q.id]
  function step(
    frames = 1,
    me: Partial<Input> = {},
    other: Partial<Input> = {},
  ) {
    const inputs = {
      p0: { ...idle(), ...me },
      p1: { ...idle(), ...other },
      p2: idle(),
    }
    for (let i = 0; i < frames; i++) tick(s, inputs)
  }
  return { s, d, p, q, c, rival, step }
}

function simulate(
  seed: number,
  n: number,
  style: 'mash' | 'idle' | 'solo' | 'party',
) {
  const { s } = party(n)
  const focus = s.players[seed % n]
  Object.assign(s, {
    round: 0,
    frame: seed * 211,
    phase: 'warm',
    time: 25,
    data: {},
  })
  let frames = 0,
    rounds = 0,
    jobs = 0,
    throws = 0,
    hits = 0,
    firstCatch = Infinity,
    maxBytes = 0
  const places = new Set<number>()
  const inputs: Record<string, Input> = {}
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)
  while (s.phase !== 'results' && frames++ < 22500) {
    const d = s.data as Match
    if (style === 'idle') inputs[focus.id] = idle()
    if (style === 'mash' && frames % 10 === 1) {
      const r = random() >>> 8
      const c = d.crew?.[focus.id]
      const task = c?.jobs.find((k) => !c.done.includes(k))
      // Give the masher directions to their next errand most of the time.
      // They don't judge the crowd, time jumps or deliberately hold a pose.
      const input =
        task !== undefined && r % 4
          ? towards(focus, stations(d.arena)[task])
          : { ...idle(), x: (r & 3) - 1.5, z: ((r >> 2) & 3) - 1.5 }
      inputs[focus.id] = {
        ...input,
        action: !!(r & 16),
        jump: (r & 224) === 0,
        special: (r & 768) === 0,
      }
    }
    if (style === 'mash' && frames % 10 !== 1)
      Object.assign(inputs[focus.id], {
        action: false,
        jump: false,
        special: false,
      })
    if (style === 'solo' || style === 'party') {
      s.players.forEach((p, i) => {
        if (style === 'party' || p === focus) inputs[p.id] = rules.bot(s, p, i)
      })
    }
    tick(s, inputs)
    if (
      s.phase === 'play' &&
      d === s.data &&
      d.stage === 'replay' &&
      rounds !== s.round
    ) {
      rounds = s.round
      places.add(d.arena)
      maxBytes = Math.max(maxBytes, JSON.stringify(d.path).length)
      d.caught.forEach((t) => {
        if (t > 0) firstCatch = Math.min(firstCatch, t / 30)
      })
      for (const p of s.players) {
        const c = d.crew[p.id]
        throws += 2 + Number(s.twist === 2) - c.pies
        jobs += c.done.length
        hits += c.hits
      }
    }
  }
  expect(s.phase).toBe('results')
  expect(rounds).toBe(10)
  expect(places.size).toBe(3)
  const scores = s.players.map((p) => p.score)
  expect(scores.reduce((a, b) => a + b, 0)).toBe(jobs + hits * 2)
  expect(
    s.winner === 'tie' ||
      s.players.find((p) => p.id === s.winner)?.score === Math.max(...scores),
  ).toBe(true)
  expect(maxBytes).toBeLessThan(10000)
  if (style === 'idle') expect(focus.score).toBe(0)
  return {
    seconds: Math.round(frames / 30),
    jobs,
    hits,
    throws,
    scores,
    firstCatch: Math.round(firstCatch),
    wonByBot: s.winner !== focus.id && s.winner !== 'tie',
    wonByHuman: s.winner === focus.id,
  }
}

it('full solo and two or three input matches cover every arena and average 8 to 12 minutes', () => {
  for (const seats of [2, 3]) {
    const runs = Array.from({ length: 6 }, (_, i) =>
      simulate(i + 1, seats, i % 2 ? 'party' : 'solo'),
    )
    console.log(
      seats,
      'seats',
      runs.map(({ seconds, scores, jobs, hits }) => ({
        seconds,
        scores,
        jobs,
        hits,
      })),
    )
    const mean = runs.reduce((a, r) => a + r.seconds, 0) / runs.length
    console.log('Mean length', mean)
    expect(mean).toBeGreaterThanOrEqual(480)
    expect(runs.every((r) => r.seconds <= 720 && r.firstCatch >= 8)).toBe(true)
    expect(runs.every((r) => r.jobs >= seats * 18)).toBe(true)
    expect(runs.some((r) => r.hits > 0 && r.throws > r.hits)).toBe(true)
  }
}, 60000)

it('a skilled bot beats a masher in at least 40 of 50 duels', () => {
  const runs = Array.from({ length: 50 }, (_, i) => simulate(i, 2, 'mash'))
  const wins = runs.filter((r) => r.wonByBot).length
  console.log(
    'Skilled bot',
    wins,
    'of 50 duels',
    runs.slice(0, 5).map((r) => r.scores),
  )
  expect(wins).toBeGreaterThanOrEqual(40)
}, 120000)

it('an idle player never wins', () => {
  const runs = Array.from({ length: 10 }, (_, i) =>
    simulate(i, 2 + (i % 2), 'idle'),
  )
  const wins = runs.filter((r) => r.wonByHuman).length
  console.log('Idle wins', wins, 'of', runs.length)
  expect(wins).toBe(0)
}, 60000)

it('practice starts beside a job and facing a target, refills pies and never eliminates', () => {
  const { s, d, p, q, c, rival, step } = party(3, 0)
  expect(s.time).toBe(25)
  expect(d.crowd).toHaveLength(25)
  for (const me of s.players) {
    expect(near(s, me)).toBe(d.crew[me.id].jobs[0])
    expect(target(s, me)).toBeGreaterThanOrEqual(3)
  }
  step(1, { action: true })
  step(60)
  expect(c.done).toHaveLength(1)
  expect(p.score).toBe(0)
  d.crowd = []
  Object.assign(q, { x: p.x, z: p.z - 3 })
  step(1, { special: true })
  expect(c.pies).toBe(8)
  step(40)
  expect(rival.out).toBe(false)
  expect(c.hits).toBe(1)
  expect(c.pies).toBe(9)
  expect(p.stat + p.score).toBe(0)
  step(1, { jump: true })
  expect(p.y).toBeGreaterThan(0)
})

it('any order, private station prompts, two-second routines and no repeat points', () => {
  const { s, d, p, c, step } = party()
  d.crowd = []
  expect(new Set(c.jobs).size).toBe(3)
  expect(
    new Set([0, 1, 2].flatMap((i) => stations(i).map((a) => a.name))).size,
  ).toBe(18)
  const here = (i: number) => {
    const at = stations(d.arena)[i]
    Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0 })
  }
  here(stations(d.arena).findIndex((_, i) => !c.jobs.includes(i)))
  expect(action(s, p)).toBe('Pose')
  step(1, { action: true })
  expect(c.pose).toBeGreaterThan(1.9)
  step(60)
  expect(c.done).toEqual([])
  const order = c.jobs.slice().reverse()
  here(order[0])
  step(1, { action: true })
  step(20, { z: -1 })
  expect(c.pose).toBe(0)
  expect(c.done).toEqual([])
  for (const i of order) {
    here(i)
    expect(action(s, p)).toBe(stations(d.arena)[i].name)
    step(1, { action: true })
    step(58)
    expect(c.done).not.toContain(i)
    step()
    expect(c.done).toContain(i)
    expect(action(s, p)).toBe('Pose')
  }
  step(60, { action: true })
  expect(c.done).toEqual(order)
  expect(p.score).toBe(3)
})

function lane(twist = -1, people = 2) {
  const h = party(people, 1, twist)
  Object.assign(h.p, { x: 0, z: 3, angle: 0 })
  Object.assign(h.q, { x: 0, z: -3, angle: Math.PI })
  if (people === 3) Object.assign(h.s.players[2], { x: 9, z: 8 })
  h.d.crowd = []
  return h
}
function decoy() {
  return { ...party().d.crowd[0], x: 0, z: 0, pose: 5 }
}

it('a nearer robot masks a rival, revealing the thrower for 3 seconds or 8 with Longer exposure', () => {
  for (const twist of [-1, 4]) {
    const { s, p, c, rival, d, step } = lane(twist)
    const robot = decoy()
    d.crowd = [robot, { ...robot, z: 5 }]
    expect(target(s, p)).toBe(2)
    step(1, { special: true })
    expect(d.pies[0].target).toBe(2)
    expect(c.pies).toBe(1)
    step(1, { special: true })
    expect(c.pies).toBe(1)
    while (d.pies.length) step()
    expect(c.exposed).toBe(twist === 4 ? 8 : 3)
    expect(rival.out).toBe(false)
    expect(p.score).toBe(0)
    expect(d.splat?.kind).toBe('robot')
    step((twist === 4 ? 8 : 3) * 30)
    expect(c.exposed).toBeCloseTo(0)
  }
})

it('a landed pie adds two, spectators can cycle living rivals, jumping dodges the lock', () => {
  const { s, p, c, q, rival, d, step } = lane(-1, 3)
  expect(target(s, p)).toBe(1)
  step(1, { special: true })
  step(12)
  step(1, {}, { jump: true })
  step(30)
  expect(rival.out).toBe(false)
  expect(p.score).toBe(0)
  step(1, { special: true })
  step(25)
  expect(rival.out).toBe(true)
  expect(p.score).toBe(2)
  expect(p.stat).toBe(1)
  expect(c.pies).toBe(0)
  expect(action(s, q)).toBe('Watch')
  expect(rival.watch).toBe(2)
  step(1, {}, { action: true, special: true, x: 1 })
  expect(rival.watch).toBe(0)
  expect(q.x).toBe(0)
  expect(d.pies).toHaveLength(0)
})

it('the last player can finish errands, then the party immediately replays', () => {
  const { s, p, c, d, step } = lane()
  step(1, { special: true })
  step(30)
  expect(d.stage).toBe('party')
  for (const i of c.jobs) {
    const at = stations(d.arena)[i]
    Object.assign(p, { x: at.x, z: at.z })
    step(1, { action: true })
    step(59)
  }
  expect(p.score).toBe(5)
  expect(d.stage).toBe('replay')
  expect(s.time).toBe(5)
  expect(replay(d, 0)[1].out).toBe(false)
  expect(replay(d, 1)[1].out).toBe(true)
  step(151)
  expect(s.phase).toBe('twist')
  expect(s.winner).toBe(p.id)
})

it('a simultaneous knockout resolves both throws, even after the horn', () => {
  const { s, d, p, q, step } = lane()
  s.time = 0.2
  step(1, { special: true })
  step(2)
  step(1, {}, { special: true })
  step(19)
  expect(p.score).toBe(2)
  expect(d.pies).toHaveLength(1)
  expect(d.stage).toBe('party')
  step(3)
  expect(q.score).toBe(2)
  expect(d.stage).toBe('replay')
  expect(d.caught.every((t) => t > 0)).toBe(true)
})
it('two finished survivors move to replay only after their last pie has resolved', () => {
  const { s, d, c, rival, step } = lane()
  c.done = c.jobs.slice()
  rival.done = rival.jobs.slice()
  c.pies = 1
  rival.pies = 0
  step()
  expect(d.stage).toBe('party')
  step(1, { special: true, z: 1 })
  expect(d.stage).toBe('party')
  step(30)
  expect(d.stage).toBe('replay')
  expect(s.time).toBeGreaterThan(4)
  expect(c.out || rival.out).toBe(false)
})

it('big pies reach the edge of a wider cone, double jump restores lift once, extra pie adds a shot, skates accelerate', () => {
  const regular = lane(),
    big = lane(0),
    spring = lane(1),
    skates = lane(3)
  for (const h of [regular, big]) Object.assign(h.q, { x: 6, z: -3 })
  expect(target(regular.s, regular.p)).toBe(-1)
  expect(target(big.s, big.p)).toBe(1)
  expect(lane(2).c.pies).toBe(3)
  for (const h of [regular, spring]) {
    h.step(1, { jump: true })
    h.step(13)
    h.step(1, { jump: true })
  }
  expect(spring.p.vy).toBeGreaterThan(8)
  expect(regular.p.vy).toBeLessThan(0)
  spring.step(5)
  spring.step(1, { jump: true })
  expect(spring.p.vy).toBeLessThan(6)
  const walk = lane()
  skates.step(30, { x: 1 })
  walk.step(30, { x: 1 })
  expect(skates.p.x).toBeGreaterThan(walk.p.x + 2)
})

it('wedding guests pause for a toast, a flash mob converges on the center', () => {
  const wedding = party(),
    mob = party(2, 1, 5)
  for (const h of [wedding, mob]) h.step(272)
  expect(effects(wedding.d).toast).toBe(true)
  expect(wedding.d.crowd.every((q) => q.pose > 0 && !q.vx && !q.vz)).toBe(true)
  expect(effects(mob.d).mob).toBe(true)
  const middle = (d: Match) =>
    d.crowd.filter((q) => Math.hypot(q.x, q.z) < 5.6).length
  expect(middle(mob.d)).toBeGreaterThan(middle(wedding.d) + 7)
})

it('museum security exposes moving suits alone, disco darkness hides distant locks', () => {
  const gala = party(2, 2)
  gala.d.crowd = []
  gala.d.ticks = 89
  Object.assign(gala.p, { x: 0, z: -3 })
  Object.assign(gala.q, { x: 0, z: 3 })
  gala.step(1, { z: 1 })
  expect(effects(gala.d).beam).toBeCloseTo(0)
  expect(gala.c.exposed).toBeGreaterThan(1)
  expect(gala.rival.exposed).toBe(0)
  const { s, p, q, d, rival, step } = party(2, 3)
  d.crowd = [
    { ...decoy(), x: 9, z: 6, goal: { x: 9, z: -6 }, stop: 500, pose: 0 },
  ]
  Object.assign(p, { x: 0, z: 3, angle: 0 })
  Object.assign(q, { x: 0, z: -3 })
  step(1)
  const rush = d.crowd[0].vz
  step(8)
  expect(Math.abs(rush)).toBeGreaterThan(2 * Math.abs(d.crowd[0].vz))
  expect(target(s, p)).toBe(1)
  d.ticks = 162
  expect(effects(d).dark).toBe(true)
  expect(target(s, p)).toBe(-1)
  rival.exposed = 1
  expect(target(s, p)).toBe(1)
})

it('a quiet rival behind a suspicious guest is ignored. Either kind of suit can draw a shot', () => {
  for (const human of [false, true]) {
    const { s, d, p, q, c, rival, step } = lane()
    d.ticks = 600
    c.done = c.jobs.slice()
    if (human) rival.exposed = 3
    else d.crowd = [{ ...decoy(), exposed: 3 }]
    step(18)
    expect(c.suspect).toBe(human ? 1 : 2)
    const decision = rules.bot(s, p, 0)
    expect(decision.special).toBe(true)
    rival.jobs = []
    q.score = 99
    expect(rules.bot(s, p, 0)).toEqual(decision)
  }
  const { s, d, c, p, step } = lane()
  d.ticks = 600
  step(12)
  expect(c.suspect).toBe(-1)
  expect(rules.bot(s, p, 0).special).toBe(false)
})

it('migration mid-party preserves deterministic paths, poses and catches for every suit', () => {
  const { s } = party(3, 3, 5)
  for (let i = 0; i < 391; i++) tick(s, {})
  const copy = JSON.parse(JSON.stringify(s))
  let n = 0
  while (s.data.stage === 'party' && n++ < 1600) {
    tick(s, {})
    tick(copy, {})
  }
  expect(copy).toEqual(s)
  expect(copy.data.stage).toBe('replay')
  const last = replay(copy.data, 1)
  expect(last).toHaveLength(28)
  for (const [i, q] of robots(s).entries()) {
    expect(Math.abs(last[i].x - q.x)).toBeLessThanOrEqual(0.125)
    expect(Math.abs(last[i].z - q.z)).toBeLessThanOrEqual(0.125)
  }
})

it('keeps the night crown and clears all three disguises and replay paths on Again', () => {
  const { s, p } = party(3, 10, 4)
  const profiles = s.players.map((q) => ({ ...q.profile }))
  // Third player is a bot. The two returning guests vote for another match.
  p.score = 20
  let n = 0
  while (s.phase !== 'results' && n++ < 1800) tick(s, {})
  expect(s.phase).toBe('results')
  expect(s.winner).toBe(p.id)
  const votes = {
    p0: { ...idle(), choice: 'again' },
    p1: { ...idle(), choice: 'again' },
  }
  tick(s, votes)
  expect([s.round, s.phase, s.twist, s.leader]).toEqual([1, 'play', -1, p.id])
  expect(s.players.map((q) => q.profile)).toEqual(profiles)
  expect(s.players.map((q) => [q.score, q.stat, q.wins])).toEqual([
    [0, 0, 1],
    [0, 0, 0],
    [0, 0, 0],
  ])
  const d = s.data as Match
  expect(d.path).toHaveLength(1)
  for (const c of Object.values(d.crew)) {
    expect(c.done).toEqual([])
    expect([c.exposed, c.pies, c.out, c.hits]).toEqual([0, 2, false, 0])
  }
})
