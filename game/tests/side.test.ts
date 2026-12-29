import { expect, it } from 'vitest'
import {
  add,
  create,
  dt,
  register,
  tick,
  towards,
  picker,
} from '../src/kit/rules'
import { idle, type State, type Input } from '../src/kit/types'
import {
  rules,
  stations,
  buttons,
  capacity,
  trickCost,
  radius,
  hasCook,
  COOK,
  TRAYS,
  type Market,
  type Station,
} from '../src/games/side-hustle/rules'

const game = 'Side Hustle'
register(game, rules)
const data = (s: State): Market => s.data
function match(size = 2, seed = 0) {
  const s = create()
  Object.assign(s, { phase: 'warm', game, frame: seed * 197 })
  for (let i = 0; i < size; i++)
    add(s, 'p' + i, { name: 'Pal' + i, animal: i, hat: 0 })
  return s
}
function shift(round = 1, twist = -1) {
  const s = match()
  Object.assign(s, { phase: 'play', round, twist })
  rules.start(s)
  return s
}
function idleTicks(s: State, frames: number) {
  for (let f = 0; f < frames; f++)
    tick(s, { p0: idle(), p1: idle(), p2: idle() })
}
function at(s: State, kind: Station['kind'], n = 0, owner = n) {
  const point = stations(s).find((q) => q.n === owner && q.kind === kind)!
  const p = s.players[n]
  Object.assign(p, { x: point.x, z: point.z + 1.25, vx: 0, vz: 0, cool: 0 })
  return buttons(s, p)
}
function press(s: State, key: 'action' | 'special' | 'jump' = 'action', n = 0) {
  tick(s, { p0: idle(), p1: idle(), ['p' + n]: { ...idle(), [key]: true } })
}
// One smart bot vs one or two mashers. The latter know their own stations,
// pursue walkers, wander and press every button on independent short cycles.
function run(size: number, seed: number, other: 'mash' | 'idle' | 'bot') {
  const s = match(size, seed),
    smart = seed % size
  const goals = s.players.map(() => ({ x: 0, z: 0 }))
  let randomSeed = seed + 101
  const random = () =>
    (randomSeed = (Math.imul(1664525, randomSeed) + 1013904223) >>> 0) /
    4294967296
  let frames = 0,
    peak = 0,
    attacks = 0,
    flips = 0,
    calls = 0,
    summaryRound = 0
  const shifts: number[][] = []
  while (s.phase !== 'results' && frames++ < 22000) {
    const input: Record<string, Input> = {}
    const d = data(s)
    if (other !== 'bot')
      s.players.forEach((p, n) => {
        if (n === smart) return
        let i = idle()
        if (other === 'mash' && d.stands && !d.summary) {
          if (frames % 32 === 1 || frames === 2) {
            const a = d.stands[n]
            const r = random()
            const guest = d.guests[Math.floor(random() * d.guests.length)]
            goals[n] =
              r < 0.57
                ? stations(s)[5 * n + Math.floor(random() * 5)]
                : r < 0.8 && guest
                  ? { x: guest.x, z: guest.z }
                  : { x: a.x + random() * 12 - 6, z: random() * 18 - 9 }
          }
          i = towards(p, goals[n])
          i.action = frames % 5 === 0
          i.special = frames % 7 === 0
          i.jump = frames % 11 === 0
        }
        if (s.phase === 'twist') i.choice = String((s.round + seed) % 2)
        input[p.id] = i
      })
    tick(s, input)
    if (d.guests) peak = Math.max(peak, d.guests.length)
    if (
      d === s.data &&
      d.summary &&
      summaryRound < s.round &&
      s.phase === 'play'
    ) {
      summaryRound = s.round
      shifts.push(s.players.map((p) => p.score))
      attacks += d.stands.filter((a) => a.used).length
      flips += d.stands.filter((a) => a.changed).length
      calls += d.stands.reduce((sum, a) => sum + a.called, 0)
    }
  }
  expect(s.phase).toBe('results')
  expect(shifts).toHaveLength(9)
  expect(frames * dt).toBeGreaterThanOrEqual(480)
  expect(frames * dt).toBeLessThanOrEqual(720)
  expect(peak).toBeLessThanOrEqual(12)
  return {
    s,
    smart,
    cash: s.players.map((p) => p.score),
    serves: s.players.map((p) => p.stat),
    seconds: Math.round(frames * dt),
    peak,
    attacks,
    flips,
    calls,
    shifts,
  }
}
for (const size of [2, 3]) {
  it(
    'plays nine complete shifts with ' +
      size +
      ' active sellers and beats idle',
    () => {
      const bots = run(size, 1, 'bot')
      console.log(
        size,
        'bots',
        bots.seconds,
        'seconds, cash by shift',
        bots.shifts,
        'serves',
        bots.serves,
        'peak walkers',
        bots.peak,
        'attacks',
        bots.attacks,
        'price changes in shifts',
        bots.flips,
        'calls',
        bots.calls,
      )
      expect(bots.serves.every((n) => n > 0)).toBe(true)
      expect(bots.attacks).toBeGreaterThan(0)
      expect(bots.flips).toBeGreaterThan(0)
      expect(bots.calls).toBeGreaterThan(0)
      const idleRun = run(size, 1, 'idle')
      console.log(
        size,
        'idle opposition cash',
        idleRun.cash,
        'serves',
        idleRun.serves,
      )
      expect(idleRun.s.winner).toBe('p' + idleRun.smart)
      expect(idleRun.cash.filter((n) => n > 0)).toHaveLength(1)
    },
  )
  it(
    'beats wandering and pursuing mashers over 50 full matches at ' +
      size +
      ' seats',
    () => {
      let wins = 0,
        smarts = 0,
        mash = 0,
        maxSeconds = 0,
        minSeconds = Infinity
      for (let seed = 0; seed < 50; seed++) {
        const { s, cash, smart, seconds } = run(size, seed, 'mash')
        if (s.winner === 'p' + smart) wins++
        smarts += cash[smart]
        mash += Math.max(...cash.filter((_, n) => n !== smart))
        maxSeconds = Math.max(maxSeconds, seconds)
        minSeconds = Math.min(minSeconds, seconds)
      }
      console.log(
        size,
        'seats, smart wins',
        wins,
        '/ 50, mean cash smart',
        smarts / 50,
        'best masher',
        mash / 50,
        'elapsed',
        minSeconds,
        maxSeconds,
      )
      expect(wins).toBeGreaterThanOrEqual(40)
    },
    60000,
  )
}
it('measures comparable earnings across three all-bot seats', () => {
  const runs = Array.from({ length: 18 }, (_, i) => run(3, i * 5, 'bot'))
  const means = [0, 1, 2].map((n) =>
    Math.round(runs.reduce((sum, r) => sum + r.cash[n], 0) / runs.length),
  )
  const wins = [0, 1, 2].map(
    (n) => runs.filter((r) => r.s.winner === 'p' + n).length,
  )
  console.log('18 full all-bot trios, mean per seat', means, 'wins', wins)
  expect(Math.max(...means)).toBeLessThan(1.2 * Math.min(...means))
}, 30000)
it('uses 25 seconds of live practice then resets hands, sales, prices and spending', () => {
  const s = match(),
    p = s.players[0]
  idleTicks(s, 1)
  const a = data(s).stands[0]
  expect(at(s, 'help')).toEqual(['Hire', 'Grow'])
  press(s)
  expect(p.score).toBe(0)
  expect(a.helper).toBe(false)
  expect(at(s, 'pop')).toEqual(['Pop', 'Call'])
  press(s)
  expect(a.stock).toEqual([2, 0])
  expect(at(s, 'bell')).toEqual(['Fancy', 'Call'])
  press(s, 'special')
  idleTicks(s, 27)
  expect([p.score, p.stat]).toEqual([3, 1])
  press(s)
  expect(buttons(s, p)).toEqual(['Cheap', 'Call'])
  press(s, 'jump')
  expect(p.y).toBeGreaterThan(0)
  expect([a.cooked, a.called, a.changed, a.jumped]).toEqual([1, 1, true, true])
  while (s.phase === 'warm') idleTicks(s, 1)
  expect(s.frame * dt).toBeCloseTo(25, 1)
  expect(s.round).toBe(1)
  expect([p.score, p.stat, p.z]).toEqual([0, 0, 6])
  expect(data(s).stands[0]).toMatchObject({
    stock: [0, 0],
    price: 3,
    helper: false,
    trays: false,
    cooked: 0,
    called: 0,
  })
  console.log(
    'practice seconds',
    s.frame * dt,
    'cooked, called, changed price, jumped, served; reset to $0',
  )
  const skip = match()
  tick(skip, { p0: { ...idle(), choice: 'skip' }, p1: idle() })
  expect(skip.phase).toBe('warm')
  tick(skip, { p0: idle(), p1: { ...idle(), choice: 'skip' } })
  expect(skip.round).toBe(1)
})

it('resolves competing pitches by distance and serves only affordable snacks', () => {
  const s = shift(),
    d = data(s)
  d.guests = d.guests.slice(0, 1)
  const g = d.guests[0]
  Object.assign(g, { x: 0, z: -4 })
  Object.assign(s.players[0], { x: -1, z: -4 })
  Object.assign(s.players[1], { x: 3, z: -4 })
  tick(s, {
    p0: { ...idle(), special: true },
    p1: { ...idle(), special: true },
  })
  expect(g.target).toBe(0)
  at(s, 'waffle')
  press(s)
  idleTicks(s, 36)
  expect(g.wait).toBeGreaterThan(0)
  expect(s.players[0].score).toBe(0)
  at(s, 'bell')
  press(s)
  at(s, 'pop')
  press(s)
  expect(s.players[0].score).toBe(0)
  at(s, 'bell')
  press(s)
  expect(s.players[0].score).toBe(3)
  expect(d.stands[0].stock).toEqual([1, 2])
  const fancy = shift()
  data(fancy).guests[0].rich = true
  at(fancy, 'pop')
  press(fancy)
  at(fancy, 'bell')
  press(fancy)
  press(fancy, 'special')
  idleTicks(fancy, 29)
  expect(fancy.players[0].score).toBe(6)
})

it('separates three competing orders and lets unfilled guests leave', () => {
  const s = shift(4),
    d = data(s)
  d.guests = d.guests.filter((_, n) => n % 2 === 0)
  at(s, 'bell')
  press(s, 'special')
  idleTicks(s, 60)
  expect(d.guests).toHaveLength(3)
  expect(d.guests.every((g) => g.wait > 0)).toBe(true)
  expect(new Set(d.guests.map((g) => g.slot))).toEqual(new Set([0, 1, 2]))
  expect(new Set(d.guests.map((g) => Math.round(g.x))).size).toBe(3)
  idleTicks(s, 120)
  expect(d.guests).toHaveLength(0)
  expect(s.players[0].stat).toBe(0)
})

it('carries cash, hired cook and trays but clears shift stock and temporary effects', () => {
  const s = shift(),
    p = s.players[0],
    a = data(s).stands[0]
  p.score = COOK + TRAYS + 9
  at(s, 'help')
  press(s)
  expect([a.helper, p.score]).toEqual([true, TRAYS + 9])
  idleTicks(s, 16)
  press(s, 'special')
  expect([a.trays, p.score]).toEqual([true, 9])
  at(s, 'pop')
  press(s)
  expect(a.stock).toEqual([4, 0])
  a.trouble = 8
  a.used = true
  s.round = 2
  rules.start(s)
  const b = data(s).stands[0]
  expect(b).toMatchObject({
    helper: true,
    trays: true,
    stock: [0, 0],
    start: 9,
    used: false,
    trouble: 0,
  })
  expect(p.score).toBe(9)
  idleTicks(s, 121)
  expect(b.stock).toEqual([0, 1])
  expect(capacity(s, b)).toBe(6)
  idleTicks(s, 180)
  expect(p.score).toBe(9)
  expect(p.stat).toBe(0)
})

it('makes all six twists measurable in play', () => {
  function sample(twist: number) {
    const s = shift(1, twist)
    const a = data(s).stands[0],
      p = s.players[0]
    if (twist === 0 || twist === -1) {
      at(s, 'pop')
      press(s)
      at(s, 'bell')
      press(s, 'special')
      idleTicks(s, 30)
    }
    return { s, a, p }
  }
  const compare = (id: number, measure: (s: State) => number) => {
    const normal = measure(shift()),
      twisted = measure(shift(1, id))
    console.log(rules.twists[id], normal, '→', twisted)
    return [normal, twisted]
  }
  const pay = [sample(-1).p.score, sample(0).p.score]
  console.log(rules.twists[0], pay[0], '→', pay[1])
  expect(pay).toEqual([3, 6])
  expect(
    compare(1, (s) => {
      idleTicks(s, 121)
      const a = data(s).stands[0]
      expect(hasCook(s, a)).toBe(s.twist === 1)
      return a.stock[0] + a.stock[1]
    }),
  ).toEqual([0, 1])
  expect(
    compare(2, (s) => {
      expect(radius(s)).toBe(s.twist === 2 ? 18 : 9)
      press(s, 'special')
      return data(s).guests.filter((g) => g.target === 0).length
    }),
  ).toEqual([0, 2])
  expect(
    compare(3, (s) => {
      s.players[0].score = 9
      at(s, 'box', 0, 1)
      press(s)
      expect(data(s).stands[1].trouble).toBeGreaterThan(9)
      return 9 - s.players[0].score
    }),
  ).toEqual([6, 3])
  expect(
    compare(4, (s) => {
      at(s, 'pop')
      press(s)
      return data(s).stands[0].stock[0]
    }),
  ).toEqual([2, 4])
  expect(
    compare(5, (s) => {
      for (let f = 0; f < 6; f++)
        tick(s, { p0: { ...idle(), x: 1 }, p1: idle() })
      return Number(s.players[0].vx.toFixed(1))
    }),
  ).toEqual([7, 11.5])
})

it('changes street demand and timing across three neighbourhoods', () => {
  const beach = shift(1),
    festival = shift(4),
    winter = shift(7)
  const waves = [beach, festival, winter].map((s) => {
    const d = data(s),
      initial = d.guests.length
    idleTicks(s, 100)
    return [initial, d.guests.length]
  })
  expect(waves).toEqual([
    [2, 4],
    [6, 6],
    [2, 4],
  ])
  const counts = [beach, festival, winter].map((s) => {
    while (s.time > 3) idleTicks(s, 1)
    const d = data(s)
    return d.nextId
  })
  expect(counts[1]).toBeGreaterThan(counts[0])
  let waffles = 0,
    wealthy = 0,
    total = 0
  for (let i = 0; i < 40; i++) {
    winter.frame = i * 3889
    rules.start(winter)
    for (const g of data(winter).guests) {
      total++
      waffles += g.food
      wealthy += Number(g.rich)
    }
  }
  console.log(
    'First 3.3s beach/festival/winter',
    waves,
    'arrivals in 49s',
    counts,
    'winter waffles',
    waffles,
    'two-coin',
    wealthy,
    'of',
    total,
  )
  expect(waffles / total).toBeGreaterThan(0.65)
  expect(wealthy / total).toBeGreaterThan(0.65)
})

for (const round of [1, 4, 7]) {
  it(
    'charges once for a trick in shift ' +
      round +
      ' and lets the rival clear it',
    () => {
      const s = shift(round),
        d = data(s),
        a = d.stands[0],
        b = d.stands[1]
      s.players[0].score = 30
      expect(at(s, 'box', 0, 1)[0]).toBe('Trick')
      press(s)
      expect(s.players[0].score).toBe(30 - trickCost(s))
      expect(b.trouble).toBeGreaterThan(9)
      expect(a.used).toBe(true)
      at(s, 'pop', 1)
      press(s, 'action', 1)
      at(s, 'bell', 1)
      press(s, 'special', 1)
      idleTicks(s, 42)
      if (round === 1) {
        expect(s.players[1].stat).toBe(0)
        expect(d.guests[1].wait).toBeGreaterThan(0)
      }
      if (round === 4) expect(b.stock).toEqual([0, 0])
      if (round === 7) expect(b.called).toBe(0)
      expect(at(s, 'box', 1)[0]).toBe('Clear')
      press(s, 'action', 1)
      expect(b.trouble).toBe(0)
      if (round === 1) expect(s.players[1].score).toBe(3)
      if (round === 4) {
        at(s, 'pop', 1)
        press(s, 'action', 1)
        expect(b.cooked).toBe(1)
      }
      if (round === 7) {
        press(s, 'special', 1)
        expect(b.called).toBe(1)
      }
      at(s, 'box', 0, 1)
      press(s)
      expect(b.trouble).toBe(0)
      expect(s.players[0].score).toBe(24)
    },
  )
}

it('restores serialized mid-shift state, hands off to a bot and returns control', () => {
  const s = shift(4)
  for (let i = 0; i < 358; i++) tick(s, {})
  const clone = JSON.parse(JSON.stringify(s)) as State
  const before = clone.players[0].stat
  for (let i = 0; i < 420; i++) {
    tick(s, {})
    tick(clone, {})
  }
  expect(clone).toEqual(s)
  expect(clone.players[0].bot).toBe(true)
  expect(clone.players[0].stat).toBeGreaterThan(before)
  tick(clone, { p0: idle() })
  expect(clone.players[0].bot).toBe(false)
  console.log(
    'Serialized snapshot restored; 420 bot ticks agree; control returned',
  )
})

it('freezes net earnings for two seconds, lets the trailing wallet choose, ties on equal cash', () => {
  const s = shift(8),
    d = data(s)
  d.stands[0].start = 60
  s.players[0].score = 54
  s.players[1].score = 6
  s.time = 2
  idleTicks(s, 1)
  expect(d.summary).toContain('Pal0 −$6')
  expect(d.summary).toContain('Pal1 +$6')
  at(s, 'pop')
  press(s)
  expect(d.stands[0].stock).toEqual([0, 0])
  idleTicks(s, 59)
  expect(s.phase).toBe('twist')
  expect(s.winner).toBe('p1')
  expect(picker(s)).toBe(s.players[1])
  const chosen = s.options[1]
  tick(s, { p0: { ...idle(), choice: '0' }, p1: { ...idle(), choice: '1' } })
  idleTicks(s, 60)
  expect(s.round).toBe(9)
  expect(s.twist).toBe(chosen)
  s.players[1].score = 54
  s.time = dt
  idleTicks(s, 1)
  expect(s.phase).toBe('results')
  expect(s.winner).toBe('tie')
  expect(s.players.every((p) => !p.wins)).toBe(true)
  tick(s, {
    p0: { ...idle(), choice: 'again' },
    p1: { ...idle(), choice: 'again' },
  })
  expect(s.round).toBe(1)
  expect(s.players.map((p) => p.score)).toEqual([0, 0])
})
