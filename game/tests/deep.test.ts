import { expect, it } from 'vitest'
import { create, add, register, tick, body } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  ALARM,
  COLS,
  ROWS,
  LIMIT,
  atCart,
  buttons,
  onRope,
  openShaft,
  rules,
  type Mine,
} from '../src/games/deep-trouble/rules'

const game = 'Deep Trouble'
register(game, rules)

function room(n = 2, round = 1, twist = -1, seed = 0) {
  const s = create()
  Object.assign(s, {
    game,
    round,
    twist,
    phase: round ? 'play' : 'warm',
    frame: seed * 97,
  })
  for (let k = 0; k < n; k++)
    add(s, 'p' + k, { name: 'Pal' + k, animal: k, hat: k })
  rules.start(s)
  if (!round) s.data.started = true
  const [p, q] = s.players,
    d: Mine = s.data,
    [a, b] = d.miners
  function step(frames = 1, i: Partial<Input> = {}, j: Partial<Input> = {}) {
    for (let k = 0; k < frames; k++)
      tick(s, { p0: { ...idle(), ...i }, p1: { ...idle(), ...j }, p2: idle() })
  }
  // Prepare flat-bottomed shafts to isolate the interaction under test.
  function clear(c: number, depth: number) {
    for (let r = 0; r < depth; r++) d.cells[c + COLS * r] = 0
    if (d.rope === 2 * c - 14) d.cart = -depth * 2
  }
  return { s, p, q, d, a, b, step, clear }
}

type Policy = 'strategic' | 'mash' | 'idle' | 'solo' | 'human'
function expedition(n: number, seed: number, policy: Policy) {
  const { s } = room(n, 0, -1, seed)
  const human = seed % n
  const input: Record<string, Input> = {}
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8
  const digs: number[] = [],
    arenas: number[] = []
  const twists = new Set<number>()
  let frames = 0,
    gold = 0,
    escapes = 0
  while (s.phase !== 'results' && frames++ < 22000) {
    const phase = s.phase,
      d: Mine = s.data
    if (policy !== 'strategic')
      s.players.forEach((p, j) => {
        if ((policy === 'solo' || policy === 'idle') && j !== human) return
        const id = p.id
        if (policy === 'mash') {
          // Five changes per second, varying direction, taps and continuous holds.
          if (frames % 6 === 1) {
            const r = random()
            input[id] = {
              ...idle(),
              x: (r % 3) - 1,
              z: ((r >> 3) % 3) - 1,
              jump: !!(r & 128),
              action: !!(r & 256),
              held: !!(r & 256),
              special: !!(r & 512),
            }
          } else input[id].jump = input[id].action = input[id].special = false
        } else if (policy === 'idle') input[id] = idle()
        else input[id] = rules.bot(s, p, j)
        if (phase === 'twist' && policy !== 'idle')
          input[id].choice = String(s.round % 2)
      })
    tick(s, input)
    if (phase === 'play' && s.phase !== 'play') {
      expect(d.bank).toBe(d.miners.reduce((sum, m) => sum + m.banked, 0))
      const saved = d.miners.filter((m) => m.safe).length
      expect(d.miners.every((m) => m.safe !== m.lost)).toBe(true)
      escapes += saved
      digs.push(+(d.bank >= d.quota && saved > 0))
      arenas.push(d.arena)
      if (s.twist >= 0) twists.add(s.twist)
      const earned = s.players.reduce((sum, p) => sum + p.score, 0)
      expect(earned).toBeGreaterThanOrEqual(gold)
      gold = earned
    }
  }
  expect(s.phase).toBe('results')
  expect(arenas).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2])
  expect(frames / 30).toBeGreaterThanOrEqual(480)
  expect(frames / 30).toBeLessThanOrEqual(720)
  const saved = digs.reduce((a, b) => a + b)
  expect(s.players.every((p) => p.rounds === saved)).toBe(true)
  expect(s.winner).toBe(saved >= 5 ? 'team' : '')
  return {
    saved,
    won: +(s.winner === 'team'),
    gold,
    escapes,
    twists,
    seconds: Math.round(frames / 30),
  }
}
for (const n of [2, 3]) {
  it(
    'tests 50 full matches per policy with ' + n + ' seats',
    () => {
      for (const policy of ['strategic', 'mash', 'idle'] as const) {
        const runs = Array.from({ length: 50 }, (_, seed) =>
          expedition(n, seed, policy),
        )
        const wins = runs.reduce((t, r) => t + r.won, 0)
        const durations = runs.map((r) => r.seconds)
        console.log(
          n,
          policy,
          'wins',
          wins,
          '/50, digs saved',
          runs.reduce((t, r) => t + r.saved, 0),
          '/450, escapes',
          runs.reduce((t, r) => t + r.escapes, 0),
          'gold',
          runs.reduce((t, r) => t + r.gold, 0),
          'seconds',
          Math.min(...durations),
          Math.max(...durations),
        )
        if (policy === 'strategic') {
          expect(wins).toBeGreaterThanOrEqual(40)
          expect(runs.every((r) => r.gold > 0)).toBe(true)
        } else if (policy === 'idle')
          expect(runs.every((r) => !r.saved)).toBe(true)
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
        const run = expedition(n, seed, policy)
        expect(run.won).toBe(1)
        expect(run.twists.size).toBe(6)
      }
    }
}, 30000)

it('teaches digging, banking, climbing and jumping, then starts a fresh dig', () => {
  const { s, d, p, a, step } = room(3, 0)
  expect(s.time).toBe(25)
  expect(buttons(s, p)).toEqual(['Dig', 'Rope'])
  step(1, { action: true })
  expect(a.target).toBe(4)
  expect(a.progress).toBeGreaterThan(0)
  step(31, { held: true })
  expect(p.y).toBe(-2)
  expect(a.value).toBe(1)
  step(1, { special: true })
  expect(atCart(d, p)).toBe(true)
  expect(buttons(s, p)[1]).toBe('Bank')
  step(1, { special: true })
  expect(d.bank).toBe(1)
  step(12, { z: -1 })
  expect(p.y).toBe(0)
  step(30)
  expect(p.y).toBe(0)
  expect(a.climb).toBe(true)
  step(1, { jump: true, x: 1 })
  expect(p.y).toBeGreaterThan(0)
  expect(a.jumped && a.climbed && a.used && a.dug === 1).toBe(true)
  step(189)
  expect(d.alarm).toBe(false)
  tick(s, { p0: { ...idle(), choice: 'skip' } })
  expect(s.round).toBe(1)
  expect(s.time).toBe(65)
  expect(
    s.data.bank + s.data.cooldown + s.data.miners[0].dug + p.stat + p.score,
  ).toBe(0)
  expect(s.data.cells.every(Boolean)).toBe(true)
})
it('uses fresh layouts, split granite seams and richer bottom layers', () => {
  const boards = [1, 4, 7].map((round) => room(2, round).d)
  for (const [arena, d] of boards.entries()) {
    expect(d.arena).toBe(arena)
    expect(d.cells).toHaveLength(COLS * ROWS)
    expect(d.cells.filter((c) => c === 6)).toHaveLength(6)
    expect(d.cells).not.toEqual(room(2, 3 * arena + 1, -1, 1).d.cells)
    expect(d.quota).toBe(20 + 4 * arena)
    expect(room(3, 3 * arena + 1).d.quota).toBe(30 + 6 * arena)
  }
  const hard = boards.map((d) => d.cells.filter((c) => c === 2).length)
  const rich = boards.map((d) => d.cells.filter((c) => c === 5).length)
  expect(hard[1]).toBeGreaterThan(hard[0] + 15)
  expect(rich[2]).toBeGreaterThan(rich[0] + 8)
})
it('only the breaking pick gets the shared stone and never digs through a neighbour', () => {
  const { step, d, p, q, a, b } = room()
  q.x = p.x
  step(30, { held: true }, { held: true })
  expect(a.bag + b.bag).toBe(1)
  expect(a.dug + b.dug).toBe(1)
  expect(d.cells.filter((c) => !c)).toHaveLength(1)
  expect(p.y).toBe(-2)
  d.cells[5] = 2
  step(30, { x: 1, held: true })
  expect(d.cells[5]).toBe(2)
  expect(a.target).toBe(5)
  step(15, { x: 1, held: true })
  expect(d.cells[5]).toBe(0)
  step(12, { x: 1 })
  expect(p.x).toBeGreaterThan(-5)
  expect(openShaft(d, p)).toBe(true)
  step(1, { jump: true, x: 1 })
  step(28, { x: 1 })
  expect(p.y).toBe(0)
  expect(p.x).toBeGreaterThan(-3)
})
it('shares the one cart, refuses closed shafts and lets the rope be stolen after cooldown', () => {
  const { s, step, d, p, q, a, clear } = room()
  clear(4, 6)
  Object.assign(p, body(-6, 0, -12))
  step(1, { special: true })
  expect(d.cooldown).toBe(5)
  expect(d.rope).toBe(-6)
  expect(d.cart).toBe(-12)
  expect(atCart(d, p)).toBe(true)
  expect(onRope(d, p)).toBe(true)
  step(1, {}, { special: true })
  expect(d.rope).toBe(-6)
  step(155)
  d.cells[5 * COLS + 10] = 0
  Object.assign(q, body(6, 0, -12))
  step(1, {}, { special: true })
  expect(openShaft(d, q)).toBe(false)
  expect(d.rope).toBe(-6)
  expect(d.miners[1].note).toContain('open shaft')
  step(21, { z: -1 })
  expect(a.climb).toBe(true)
  expect(p.y).toBeGreaterThan(-10)
  clear(10, 6)
  step(1, { z: -1 }, { special: true })
  expect(s.event).toBe('rope')
  expect(d.rope).toBe(6)
  step(60, { z: -1 })
  expect(a.climb).toBe(false)
  expect(p.y).toBe(-12)
  expect(onRope(d, p)).toBe(false)
})
it('banks only gems at the cart, then awards personal gold at the surface across rounds', () => {
  const { s, step, d, p, q, a, clear } = room()
  clear(4, 1)
  Object.assign(p, body(-6, 0, -2))
  d.cells[5] = 6
  step(18, { x: 1, held: true })
  expect(a.gold).toBe(1)
  expect(p.score).toBe(0)
  d.cells[COLS + 4] = 4
  step(30, { held: true })
  expect(a.value).toBe(2)
  step(1, { special: true })
  step(1, { special: true })
  expect(d.bank).toBe(2)
  expect(a.gold).toBe(1)
  expect(a.bag + a.value + p.score).toBe(0)
  step(25, { z: -1 })
  expect(p.score).toBe(1)
  expect(q.score + a.gold).toBe(0)
  step(20, { x: -1 })
  expect(p.ground).toBe(true)
  expect(p.y).toBe(0)
  s.time = 1
  step(90)
  expect(s.phase).toBe('twist')
  step(310)
  expect(s.round).toBe(2)
  expect(s.data.bank).toBe(0)
  expect(p.score).toBe(1)
  expect(p.stat).toBe(2)
})
it('applies every twist to movement, pick speed, yield or the lava front', () => {
  const digs = Array.from({ length: 7 }, (_, i) => room(2, 1, i - 1))
  const [plain, double, giant, feather, fast, slow, power] = digs
  for (const t of digs) t.step(7, { held: true })
  expect(plain.a.dug).toBe(0)
  expect(power.a.dug).toBe(1)
  for (const t of digs) t.step(23, { held: true })
  expect(double.a.value).toBe(2 * plain.a.value)
  for (const t of digs) {
    t.step(1, { jump: true })
    t.step(13)
  }
  expect(plain.p.y).toBeGreaterThan(0)
  expect(plain.p.y).toBeLessThan(2)
  expect(giant.p.y).toBeGreaterThan(2)
  for (const t of digs) {
    t.a.bag = LIMIT
    t.clear(4, 10)
    t.d.rope = -6
    t.d.cart = -20
    Object.assign(t.p, body(-6, 0, -20))
    t.step(30, { z: -1 })
  }
  expect(plain.p.y).toBeCloseTo(-16.4)
  expect(feather.p.y).toBeCloseTo(-14.2)
  expect(fast.p.y).toBeGreaterThan(-13)
  for (const t of digs) {
    t.s.time = 5
    t.p.y = -12
    t.step()
  }
  expect(slow.d.lava).toBeLessThan(plain.d.lava - 5)
  expect(plain.a.lost).toBe(true)
  expect(slow.a.lost).toBe(false)
})
it('slows a full miner, stops at six stones and loses unbanked gems and gold to lava', () => {
  const { s, d, p, q, a, step, clear } = room()
  a.bag = LIMIT
  a.value = 10
  a.gold = 2
  step(30, { x: 1 }, { x: 1 })
  expect(q.x - 6).toBeGreaterThan(p.x + 6 + 2)
  clear(4, 9)
  Object.assign(p, body(-6, 0, -18))
  d.cells[9 * COLS + 4] = 5
  step(31, { held: true })
  expect(a.bag).toBe(LIMIT)
  expect(a.value).toBe(10)
  d.bank = d.quota
  s.time = ALARM + 0.05
  step(3)
  expect(d.alarm).toBe(true)
  expect(d.miners[1].safe).toBe(true)
  step(110)
  expect(a.lost).toBe(true)
  expect(a.value + a.gold + a.bag + p.score).toBe(0)
  expect(a.note).toContain('Lost 10 gems')
  expect(d.summary).toContain('Haul saved')
  expect(d.bank).toBe(d.quota)
  step(90)
  expect(s.winner).toBe('team')
})
it('requires at least one escape and five successful digs even with a gold lead', () => {
  for (const [previous, survivors, banked] of [
    [3, 1, 1],
    [4, 0, 1],
    [4, 1, 0],
    [4, 1, 1],
  ]) {
    const { s, d, p, q, step, clear } = room(2, 9)
    p.rounds = q.rounds = previous
    p.score = 20
    clear(4, 9)
    Object.assign(p, body(-6, 0, -18))
    if (!survivors) {
      clear(10, 9)
      Object.assign(q, body(6, 0, -18))
    }
    d.bank = d.quota * banked
    s.time = 0.05
    step(3)
    if (!survivors) expect(d.summary).toContain('Nobody escaped')
    if (!banked) expect(d.summary).toContain('Short by')
    step(85)
    expect(s.phase).toBe('results')
    expect(s.winner === 'team').toBe(previous === 4 && !!survivors && !!banked)
    tick(s, { p0: { ...idle(), choice: 'again' } })
    expect(s.round).toBe(1)
    expect(s.phase).toBe('play')
    expect(
      p.score + p.rounds + p.stat + s.data.bank + s.data.miners[0].gold,
    ).toBe(0)
  }
})
it('replays a disconnected dig from a plain JSON snapshot and restores control', () => {
  const { s, step, a } = room(3, 9)
  step(12, { held: true })
  expect(a.progress).toBeGreaterThan(0)
  const restored = JSON.parse(JSON.stringify(s))
  for (let k = 0; k < 2200 && s.phase !== 'results'; k++) {
    const input: Record<string, Input> = {}
    if (k === 120) input.p0 = idle()
    tick(s, input)
    tick(restored, input)
    if (k === 120) expect(s.players[0].bot).toBe(false)
    if (k === 122) expect(s.players[0].bot).toBe(true)
  }
  expect(s.phase).toBe('results')
  expect(restored).toEqual(s)
  tick(s, { p0: { ...idle(), choice: 'board' } })
  expect(s.phase).toBe('board')
})

it('keeps boots on a ledge and slides under a low ceiling after a jump', () => {
  const { s, d, p, a, step, clear } = room()
  clear(4, 2)
  p.x = -5.2
  step(1, { held: true })
  expect(a.target).toBe(5)
  step(45, { held: true })
  expect(d.cells[5]).toBe(0)
  d.cells[5] = 1
  d.cells[COLS + 5] = d.cells[COLS + 6] = 0
  Object.assign(p, body(-4, 0, -4), { ground: true })
  step(1, { jump: true, x: 1 })
  step(7, { x: 1 })
  expect(p.x).toBeGreaterThan(-3.1)
  expect(p.y).toBeGreaterThanOrEqual(-4)
  expect(p.y).toBeLessThan(-3.5)
  s.time = ALARM
  step()
  expect(s.event).toBe('alarm')
  expect(s.news).toContain('Lava')
})

it('holds the rope at the lip until a move, dig, jump or stolen cart', () => {
  const { step, clear, p, d, a } = room()
  clear(7, 6)
  Object.assign(p, body(0, 0, -12))
  step(70, { z: -1 })
  step(25)
  expect(a.climb).toBe(true)
  step(2, {}, { special: true })
  expect(d.rope).toBe(6)
  expect(p.y).toBeLessThan(0)
  expect(a.climb).toBe(false)
})
