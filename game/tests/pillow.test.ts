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
  aim,
  blast,
  darkTime,
  effects,
  intercept,
  mattress,
  placement,
  point,
  rules,
  type Match,
} from '../src/games/pillow-fort/rules'

const game = 'Pillow Fort'
register(game, rules)

function room(people = 2, round = 1, twist = -1) {
  const s = create()
  Object.assign(s, { game, round, twist, phase: round ? 'play' : 'warm' })
  for (let n = 0; n < people; n++)
    add(s, 'p' + n, { name: 'Pal' + n, animal: n, hat: n })
  rules.start(s)
  if (!round) s.data.started = true
  const d = s.data as Match
  const [p, q] = s.players
  const c = d.crew[p.id],
    rival = d.crew[q.id]
  function step(frames = 1, a: Partial<Input> = {}, b: Partial<Input> = {}) {
    for (let n = 0; n < frames; n++)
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
    kos = 0,
    hits = 0,
    blocks = 0,
    blocked = 0,
    survived = 0
  const arenas = new Set<number>()
  while (s.phase !== 'results' && frames++ < 22200) {
    const d = s.data as Match
    if (mode === 'idle') inputs[subject.id] = idle()
    if (mode === 'mash') {
      // Give the masher a rival to chase 3/4 of the time. Every 0.2s
      // they mash buttons independently without judging cover or reloads.
      if (frames % 6 === 1) {
        const r = random() >>> 8
        const rival = s.players.find((p) => p !== subject)!
        const i =
          r % 4
            ? towards(subject, rival)
            : { ...idle(), x: Math.sin(r), z: Math.cos(r) }
        inputs[subject.id] = {
          ...i,
          action: !!(r & 4),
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
    if (mode === 'solo' || mode === 'party') {
      s.players.forEach((p, n) => {
        if (mode === 'party' || p === subject) inputs[p.id] = rules.bot(s, p, n)
      })
    }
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
        kos += c.kos
        hits += c.hits
        blocks += c.blocks
        blocked += c.blocked
      }
    }
  }
  expect(s.phase).toBe('results')
  expect(rounds).toBe(9)
  expect(arenas.size).toBe(3)
  const scores = s.players.map((p) => p.score)
  expect(scores.reduce((a, b) => a + b, 0)).toBe(kos * 2 + survived * 3)
  expect(s.players.reduce((a, p) => a + p.stat, 0)).toBe(kos)
  expect(
    s.winner === 'tie' ||
      s.players.find((p) => p.id === s.winner)?.score === Math.max(...scores),
  ).toBe(true)
  if (mode === 'idle') expect(subject.score).toBe(0)
  return {
    duration: Math.round(frames / 30),
    scores,
    kos,
    hits,
    blocks,
    blocked,
    survived,
    won: s.winner === subject.id,
    lost: s.winner !== subject.id && s.winner !== 'tie',
  }
}

it('plays nine nights with simulated solo, duel and trio inputs', () => {
  for (const seats of [2, 3]) {
    const runs = Array.from({ length: 6 }, (_, i) =>
      simulate(i + 1, seats, i % 2 ? 'solo' : 'party'),
    )
    const mean = runs.reduce((a, r) => a + r.duration, 0) / runs.length
    console.log(
      'Pillow Fort',
      seats,
      'seats, mean seconds',
      mean,
      runs.map(
        ({ duration, scores, kos, hits, blocks, blocked, survived }) => ({
          duration,
          scores,
          kos,
          hits,
          blocks,
          blocked,
          survived,
        }),
      ),
    )
    expect(mean).toBeGreaterThanOrEqual(480)
    expect(
      runs.every(
        (r) =>
          r.duration <= 720 && r.hits > 10 && r.blocks > 10 && r.blocked > 0,
      ),
    ).toBe(true)
  }
}, 60000)

it('a tactical bot beats a navigating masher in at least 40 of 50 duels', () => {
  const runs = Array.from({ length: 50 }, (_, i) => simulate(i, 2, 'mash'))
  const wins = runs.filter((r) => r.lost).length
  console.log(
    'Skilled wins',
    wins,
    '/ 50, sample scores',
    runs.slice(0, 6).map((r) => r.scores),
  )
  expect(wins).toBeGreaterThanOrEqual(40)
}, 120000)

it('an idle player gets no points and never wins', () => {
  const runs = Array.from({ length: 12 }, (_, i) =>
    simulate(i, 2 + (i % 2), 'idle'),
  )
  const wins = runs.filter((r) => r.won).length
  console.log('Idle wins', wins, '/', runs.length)
  expect(wins).toBe(0)
}, 60000)

it('practices all five actions on stationary targets, with no incoming damage or carryover', () => {
  const { s, d, p, q, c, step } = room(3, 0)
  expect(s.time).toBe(25)
  for (const [n, player] of s.players.entries()) {
    expect(aim(s, player).target).toBe('target' + n)
    expect(placement(s, player)).not.toBeNull()
  }
  const targets = structuredClone(d.targets)
  step(1, { special: true })
  expect(c.pillow).toBe(true)
  expect(p.cool).toBeGreaterThan(1)
  step(1, { special: true })
  expect(d.shots).toHaveLength(1)
  step(40)
  expect(c.hits).toBe(1)
  expect(s.news).toBe('Bullseye!')
  step(1, { action: true })
  expect(c.wall).toBe(true)
  expect(s.news).toContain('Wall')
  step(1, { jump: true, special: true })
  expect(c.jump && c.sock).toBe(true)
  step(35)
  expect(c.hits).toBe(2)
  step(1, { jump: true, action: true })
  expect(c.ramp).toBe(true)
  expect(d.blocks).toHaveLength(1)
  expect(d.blocks[0].ramp).toBe(true)
  Object.assign(q, body(p.x, p.z - 2))
  step(100, { special: true }, { special: true })
  expect(d.targets).toEqual(targets)
  expect(
    s.players.every((r) => r.stat + r.score === 0 && d.crew[r.id].hp === 3),
  ).toBe(true)
  while (s.phase === 'warm') tick(s, { p0: idle() })
  expect(s.time).toBe(56)
  expect(s.round).toBe(1)
  expect(s.data.targets).toEqual([])
  expect(s.data.blocks).toEqual([])
  expect(s.data.crew.p0.active).toBe(false)
})

it('fires forward, leads a runner, commits to a fixed mark and allows sidesteps', () => {
  const { s, p, q, d, step, rival } = room(3)
  const other = s.players[2]
  Object.assign(other, body(0, 9))
  expect(aim(s, p).target).toBe(q.id)
  Object.assign(q, body(0, -3))
  q.vx = 6
  const lead = aim(s, p)
  expect(lead.end.x).toBeGreaterThan(1)
  q.vx = 0
  const preview = aim(s, p)
  step(1, { special: true })
  const shot = d.shots[0]
  expect(shot.target).toBe(q.id)
  expect(shot.end).toEqual(preview.end)
  expect(point(shot, 0)).toEqual(shot.start)
  expect(point(shot, 1)).toEqual(shot.end)
  step(30, {}, { x: 1 })
  expect(rival.hp).toBe(3)
  expect(shot.end.x).toBe(0)
  p.angle = Math.PI
  expect(aim(s, p).target).toBe(other.id)
  p.angle = Math.PI / 2
  expect(aim(s, p).target).toBe('')
  expect(aim(s, p).end.x).toBe(-10)
})

it('a wall stops walking and two direct shots, then bursts and opens the lane', () => {
  const { s, p, q, c, d, step, rival } = room()
  const preview = placement(s, q)
  step(1, {}, { action: true })
  expect(d.blocks[0]).toEqual(preview)
  expect(intercept(d, aim(s, p))).toBeLessThan(1)
  expect(rival.build).toBe(2.4)
  step(25, { special: true }, { z: 1 })
  expect(rival.hp).toBe(3)
  expect(rival.blocked).toBe(1)
  expect(s.news).toContain('blocked')
  expect(q.z).toBeLessThan(d.blocks[0].z - 0.8)
  expect(d.blocks[0].hp).toBe(1)
  step(40, { special: true })
  expect(d.blocks).toHaveLength(0)
  expect(s.news).toContain('popped')
  step(40, { special: true })
  expect(rival.hp).toBe(2)
  expect(c.hits).toBe(1)
  expect(s.news).toContain('hit')
  expect(p.score).toBe(0)
})

it('a lob clears a fresh wall, lands behind it and pushes the rival back', () => {
  const { s, p, q, d, step, rival } = room()
  step(1, {}, { action: true })
  step(6, { jump: true })
  const arc = aim(s, p)
  expect(arc.sock).toBe(true)
  expect(intercept(d, arc)).toBe(1)
  expect(point(arc, 0.5).y).toBeGreaterThan(5)
  expect(arc.end.z).toBe(q.z)
  step(1, { special: true })
  step(33)
  expect(rival.hp).toBe(2)
  expect(rival.blocked).toBe(0)
  expect(d.bursts[0].sock).toBe(true)
  expect(d.bursts[0].z).toBeCloseTo(arc.end.z)
  expect(q.z).toBeLessThan(-7)
})

it('a defender can raise cover after the shot leaves the cannon', () => {
  const { s, d, p, step, rival } = room()
  expect(intercept(d, aim(s, p))).toBe(1)
  step(1, { special: true })
  step(8)
  expect(d.shots).toHaveLength(1)
  step(1, {}, { action: true })
  step(20)
  expect(d.shots).toHaveLength(0)
  expect(rival.hp).toBe(3)
  expect(rival.blocked).toBe(1)
})

it('a diagonal ramp is walkable up, supports high shots, and blocks entry from the tall end', () => {
  const { p, q, d, s, step } = room()
  Object.assign(p, body(5, 5), { angle: Math.PI / 4 })
  const run = { x: -1, z: -1 }
  step(1, { jump: true, action: true })
  const ramp = d.blocks[0]
  expect(ramp.ramp).toBe(true)
  step(30)
  expect(p.ground).toBe(true)
  let climbed = 0
  for (let n = 0; n < 21; n++) {
    step(1, run)
    expect(p.ground).toBe(true)
    expect(p.y).toBeGreaterThanOrEqual(climbed)
    climbed = p.y
  }
  expect(p.y).toBeCloseTo(ramp.h)
  expect(aim(s, p).sock).toBe(false)
  expect(aim(s, p).start.y).toBeGreaterThan(3)
  Object.assign(p, body(9, 9))
  Object.assign(q, body(0, 0))
  step(40, {}, { x: 1, z: 1 })
  expect(q.y).toBe(0)
  expect(distance(q, ramp)).toBeGreaterThan(2.3)
})

it('respects edges and occupied space, then recycles a seat’s oldest of three cushions', () => {
  const { s, p, q, d, step } = room(2, 1, 3)
  p.angle = Math.PI
  p.z = 9
  expect(placement(s, p)).toBeNull()
  Object.assign(p, body(0, 2), { angle: 0 })
  Object.assign(q, body(0, 0))
  expect(placement(s, p)).toBeNull()
  Object.assign(q, body(8, 8))
  for (const z of [8, 5, 2, -1]) {
    Object.assign(p, body(0, z))
    step(1, { action: true })
  }
  expect(d.blocks).toHaveLength(3)
  expect(d.blocks.every((b) => b.z < 5)).toBe(true)
  step(301)
  expect(d.blocks).toEqual([])
})

it('three hits pay two, then a safe respawn takes two seconds in the light', () => {
  const { s, p, q, d, step, c, rival } = room()
  Object.assign(p, body(0, 3))
  Object.assign(q, body(0, -3))
  for (let n = 0; n < 3; n++) {
    step(1, { special: true })
    while (d.shots.length) step()
    expect(rival.hp).toBe(2 - n)
    if (n < 2) step(40)
  }
  expect(rival.out).toBe(true)
  expect(rival.reason).toContain('Pillow')
  expect(c.kos).toBe(1)
  expect(p.stat).toBe(1)
  expect(p.score).toBe(2)
  expect(s.focusTime).toBeGreaterThan(1)
  step(59)
  expect(rival.out).toBe(true)
  step()
  expect(rival.out).toBe(false)
  expect(rival.hp).toBe(3)
  expect(rival.shield).toBeGreaterThan(1)
  expect(distance(p, q)).toBeGreaterThan(10)
})

it('the final life refreshes everyone, then the edge drains health and a knockout is permanent', () => {
  const { s, p, q, d, step, c, rival } = room(3)
  const r = s.players[2]
  const third = d.crew[r.id]
  s.time = 17.01
  c.hp = 1
  rival.out = true
  rival.respawn = 1
  step()
  expect(d.dark).toBe(true)
  expect(!rival.out && rival.hp === 3 && c.hp === 3).toBe(true)
  const radius = d.radius
  Object.assign(p, body(0, 0))
  Object.assign(q, body(0, 2))
  Object.assign(r, body(8, 8))
  s.time = 8
  step(96, { action: true })
  expect(d.radius).toBeLessThan(radius)
  expect(third.hp).toBe(0)
  expect(third.out).toBe(true)
  expect(third.respawn).toBe(0)
  expect(third.reason).toContain('dark')
  step(64)
  expect(third.out).toBe(true)
  expect(d.finished).toBe(false)
  step(90)
  expect(d.finished).toBe(true)
  expect(p.score).toBe(3)
  expect(q.score + r.score).toBe(0)
  expect(d.reason).toContain('last in the light')
})

it('a push into the dark pays the attacker and announces the cause', () => {
  const { s, p, q, d, step, rival } = room()
  s.time = 4
  step()
  Object.assign(p, body(0, 0.5))
  Object.assign(q, body(0, -3.85))
  rival.hp = 2
  step(1, { special: true })
  step(45)
  expect(rival.reason).toContain('dark')
  expect(p.score).toBe(5)
  expect(p.stat).toBe(1)
  expect(d.finished).toBe(true)
})

it('scores both in-flight final hits and gives no survival bonus for a trade', () => {
  const { s, p, q, d, step, c, rival } = room()
  s.time = 16
  step()
  c.hp = rival.hp = 1
  step(1, { special: true })
  step(4)
  step(1, {}, { special: true })
  while (!rival.out && d.shots.length) step()
  expect(rival.out).toBe(true)
  expect(d.finished).toBe(false)
  step(8)
  expect(c.out).toBe(true)
  expect(d.victor).toBe('tie')
  expect([p.score, q.score]).toEqual([2, 2])
})

it('uses hearts then distance at the horn, ignoring stationary players who never acted', () => {
  for (const mode of ['hearts', 'distance', 'idle', 'tie']) {
    const { s, p, q, d, step, c, rival } = room()
    s.time = 1
    step()
    Object.assign(p, body(0, mode === 'hearts' || mode === 'idle' ? 1.5 : 0.7))
    Object.assign(
      q,
      body(
        0,
        mode === 'hearts' || mode === 'idle'
          ? -0.7
          : mode === 'tie'
            ? -0.7
            : -1.5,
      ),
    )
    rival.hp = mode === 'hearts' ? 1 : 3
    c.active = true
    rival.active = mode !== 'idle'
    s.time = 0
    step()
    expect(d.finished).toBe(true)
    expect(p.score).toBe(mode === 'tie' ? 0 : 3)
    expect(q.score).toBe(0)
    expect(d.reason).toContain(
      (
        {
          hearts: 'hearts',
          distance: 'closest',
          idle: 'last',
          tie: 'Dead heat',
        } as Record<string, string>
      )[mode],
    )
  }
})

it('a bedroom bounce, a train that clears walls, and a fan gust change the routes', () => {
  const bed = room()
  Object.assign(bed.p, body(mattress.x, mattress.z))
  bed.step()
  expect(bed.p.vy).toBe(14)
  bed.step(14)
  expect(bed.p.y).toBeGreaterThan(4)
  const train = room(2, 2)
  Object.assign(train.p, body(0, 0))
  Object.assign(train.q, body(-4, 1.65), { angle: 0 })
  train.d.ticks = 89
  train.step(1, {}, { action: true })
  expect(train.d.blocks).toHaveLength(1)
  expect(effects(train.d).warning).toBe(true)
  train.step(75)
  expect(train.d.blocks).toHaveLength(0)
  expect(train.p.x).toBeGreaterThan(1)
  expect(train.p.y).toBeGreaterThan(0.5)
  const fan = room(2, 3)
  fan.d.ticks = 89
  fan.step()
  expect(effects(fan.d).warning).toBe(true)
  fan.step(59)
  expect(effects(fan.d).wind).toBeGreaterThan(0)
  expect(fan.p.x).toBeCloseTo(4.8)
})

it('all six twists affect motion, block height, explosive reach, reloads or the dark clock', () => {
  const regular = room(),
    moon = room(2, 1, 0),
    tall = room(2, 1, 1),
    instant = room(2, 1, 3),
    rapid = room(2, 1, 4),
    early = room(2, 1, 5)
  for (const h of [regular, tall, instant, rapid]) {
    h.step(1, { action: true, special: true })
  }
  expect(tall.d.blocks[0].h).toBeCloseTo(regular.d.blocks[0].h * 2)
  expect(instant.c.build).toBe(0)
  expect(regular.c.build).toBeGreaterThan(2)
  expect(rapid.p.cool).toBeLessThan(regular.p.cool / 2)
  for (const h of [regular, moon]) {
    h.step(1, { jump: true })
    h.step(23)
  }
  expect(regular.p.ground).toBe(true)
  expect(moon.p.y).toBeGreaterThan(3)
  for (const twist of [-1, 2]) {
    const { s, q, step, rival } = room(2, 1, twist)
    step(1, { jump: true, special: true })
    q.x = 3.6
    step(32)
    expect(rival.hp).toBe(blast(s) > 3.6 ? 2 : 3)
    expect(rival.hp).toBe(twist === 2 ? 2 : 3)
  }
  expect(darkTime(early.s)).toBe(24)
  expect(darkTime(regular.s)).toBe(17)
  early.s.time = regular.s.time = 22
  early.step()
  regular.step()
  expect([early.d.dark, regular.d.dark]).toEqual([true, false])
})

it('bots wait for the opening, never jump and shoot together and react to incoming shots after a delay', () => {
  const { s, d, p, q } = room()
  for (let n = 0; n < 550; n++) {
    const i = rules.bot(s, p, 0)
    if (d.ticks < 114) expect(i.special).toBe(false)
    expect(i.jump && i.special).toBe(false)
    tick(s, {})
  }
  Object.assign(p, body(0, 4), { ground: true, angle: 0 })
  Object.assign(q, body(0, -4), { ground: true, angle: Math.PI })
  d.blocks = []
  d.shots = []
  d.crew[p.id].build = 0
  d.crew[p.id].out = d.crew[q.id].out = false
  s.frame = 421
  const shot = aim(s, q)
  const before = rules.bot(s, p, 0)
  d.shots.push(shot)
  shot.life = shot.duration - 0.24
  expect(rules.bot(s, p, 0)).toEqual(before)
  shot.life = shot.duration - 0.27
  expect(rules.bot(s, p, 0).action).toBe(true)
})

it('changes the room order each cycle so the same twists meet different hazards', () => {
  const arenas = Array.from({ length: 9 }, (_, i) => room(2, i + 1).d.arena)
  expect(arenas).toEqual([0, 1, 2, 1, 2, 0, 2, 0, 1])
})

it('takes over from a serialized room mid-flight, then Again clears combat but keeps the crown', () => {
  const { s, p } = room(3, 9, 4)
  p.score = 400
  for (let n = 0; n < 900 && (n < 250 || !s.data.shots.length); n++) tick(s, {})
  expect(s.data.shots.length).toBeGreaterThan(0)
  const copy = JSON.parse(JSON.stringify(s))
  for (let n = 0; n < 1800 && s.phase !== 'results'; n++) {
    tick(s, {})
    tick(copy, {})
  }
  expect(copy).toEqual(s)
  expect(s.phase).toBe('results')
  expect(s.winner).toBe(p.id)
  tick(s, { p0: { ...idle(), choice: 'again' } })
  expect([s.phase, s.round, s.twist, s.leader]).toEqual(['play', 1, -1, p.id])
  expect(s.players.every((q) => q.score === 0 && q.stat === 0)).toBe(true)
  expect(s.data.shots).toEqual([])
  expect(s.data.blocks).toEqual([])
  expect(s.data.crew.p0.kos).toBe(0)
})
