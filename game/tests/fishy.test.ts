import { expect, it } from 'vitest'
import { create, add, register, tick, towards } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  fish,
  banned,
  ice,
  band,
  boat,
  bluff,
  prompts,
  hidden,
  nearest,
  type Match,
} from '../src/games/fishy-business/rules'

register('Fishy Business', rules)

function dock(n = 2, round = 1, twist = -1) {
  const s = create()
  s.game = 'Fishy Business'
  s.phase = 'play'
  s.round = round
  s.twist = twist
  for (let k = 0; k < n; k++)
    add(s, 'P' + k, { name: 'Pal' + k, animal: k, hat: k })
  rules.start(s)
  const d = s.data as Match
  const inspector = s.players.find((p) => p.id === d.inspector)!
  const runner = s.players.find((p) => p !== inspector)!
  const step = (
    run: Partial<Input> = {},
    watch: Partial<Input> = {},
    frames = 1,
  ) => {
    const inputs = {
      [runner.id]: { ...idle(), ...run },
      [inspector.id]: { ...idle(), ...watch },
    }
    for (let j = 0; j < frames; j++) tick(s, inputs)
  }
  const pack = (illegal = true) => {
    Object.assign(runner, illegal ? banned : fish)
    step({ action: true })
    return d.crates.at(-1)!
  }
  const load = () => {
    Object.assign(runner, { x: 0, z: -4.35 })
    step({ action: true })
  }
  return { s, d, runner, inspector, step, pack, load }
}

function match(
  seed: number,
  n: number,
  style: 'crew' | 'solo' | 'idle' | 'mash',
) {
  const { s } = dock(n)
  s.phase = 'warm'
  s.time = 25
  s.round = 0
  s.data = {}
  s.frame = seed * 211
  const human = s.players[seed % n]
  let steps = 0,
    turn = 0,
    opened = 0,
    loaded = 0,
    first = -1
  const seats: string[] = []
  const ports: number[] = []
  const inputs: Record<string, Input> = {}
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)
  while ((s.phase as string) !== 'results' && steps++ < 25500) {
    const d = s.data as Match
    if (style === 'mash' && steps % 5 === 1) {
      const r = random() >>> 8
      let travel = { ...idle(), x: (r & 3) - 1.5, z: ((r >> 2) & 3) - 1.5 }
      // Even a masher can find the shed and boat. Give them navigation
      // assistance, but no understanding of clues, timing or cargo value.
      if (d.crew?.[human.id] && human.id !== d.inspector && r % 4) {
        travel = towards(
          human,
          d.crew[human.id].carrying >= 0 ? boat : r & 128 ? banned : fish,
        )
      }
      inputs[human.id] = {
        ...travel,
        jump: !!(r & 16),
        action: !!(r & 32),
        held: !!(r & 32),
        special: !!(r & 64),
      }
    }
    if (style === 'idle') inputs[human.id] = idle()
    if (style === 'solo')
      inputs[human.id] = rules.bot(s, human, s.players.indexOf(human))
    tick(s, inputs)
    if (s.round !== turn) {
      turn = s.round
      seats.push(s.data.inspector)
      ports.push(s.data.arena)
      first = -1
    }
    if ((s.phase as string) === 'play' && s.data.opened !== -1) {
      if (first < 0) {
        first = s.data.opened
        opened++
      }
      if (s.data.opened !== first) throw Error('Second lid opened')
    }
  }
  expect(s.phase).toBe('results')
  expect(seats).toHaveLength(n === 2 ? 8 : 9)
  for (const p of s.players) {
    expect(seats.filter((id) => id === p.id)).toHaveLength(n === 2 ? 4 : 3)
    loaded += p.stat
  }
  const best = Math.max(...s.players.map((p) => p.score))
  expect(
    s.winner === 'tie' ||
      s.players.find((p) => p.id === s.winner)?.score === best,
  ).toBe(true)
  return {
    wonByBot: s.winner !== 'tie' && s.winner !== human.id,
    wonByHuman: s.winner === human.id,
    opened,
    loaded,
    seconds: Math.round(steps / 30),
    scores: s.players.map((p) => p.score),
    seats,
    ports,
  }
}

it('full shifts rotate inspectors, cargo and tally cumulative coins', () => {
  for (const n of [2, 3]) {
    const results = Array.from({ length: 6 }, (_, j) =>
      match(j, n, j % 2 ? 'solo' : 'crew'),
    )
    const { ports, seats } = results[0]
    console.log(
      n,
      'seats',
      results.map(({ seconds, scores, loaded, opened }) => ({
        seconds,
        scores,
        loaded,
        opened,
      })),
    )
    expect(results.every((r) => r.seconds >= 480 && r.seconds <= 720)).toBe(
      true,
    )
    expect(results.every((r) => r.loaded >= (n === 2 ? 21 : 48))).toBe(true)
    for (const id of new Set(seats))
      expect(new Set(ports.filter((_, i) => seats[i] === id)).size).toBe(3)
  }
}, 60000)
it('beats a button masher across 50 two-player matches', () => {
  const results = Array.from({ length: 50 }, (_, n) => match(n, 2, 'mash'))
  const wins = results.filter((r) => r.wonByBot).length
  console.log(
    'Skilled vs mash',
    wins,
    '/50',
    results.slice(0, 6).map((x) => x.scores),
  )
  expect(wins).toBeGreaterThanOrEqual(40)
}, 60000)
it('an idle player never wins', () => {
  for (let i = 0; i < 10; i++)
    expect(match(i, 2 + (i % 2), 'idle').wonByHuman).toBe(false)
}, 60000)

it('both bins lead to the same hidden exit without telling the inspector', () => {
  const a = dock(),
    b = dock()
  const honest = a.pack(false),
    illegal = b.pack()
  expect(a.s.news).toBe(b.s.news)
  expect(a.runner).toEqual(b.runner)
  expect(hidden(honest) && hidden(illegal)).toBe(true)
  expect(nearest(a.s, a.inspector)).toBe(-1)
  expect(a.d.crew[a.runner.id].carrying).toBe(0)
  expect(honest.banned).toBe(false)
  expect(illegal.banned).toBe(true)
})

it('a shake and sniff provide clues. Holding must be continuous for 1.1s on one box', () => {
  const { s, d, runner, inspector, pack, load, step } = dock()
  const box = pack()
  load()
  Object.assign(inspector, { x: box.x, z: -4.35 })
  step({}, { action: true })
  expect(box.shake).toBeGreaterThan(0)
  expect(box.clue).toMatch(/^Shake/)
  step({}, { special: true })
  expect(box.clue).toMatch(/^Sniff/)
  expect(s.news).toContain(runner.profile.name + ' #1')
  expect(s.news).not.toMatch(/jellyfish|contraband/i)
  step({}, { held: true }, 30)
  expect(d.opened).toBe(-1)
  step()
  expect(d.hold).toBe(0)
  step({}, { held: true }, 32)
  expect(box.revealed).toBe(false)
  step({}, { held: true })
  expect(box.revealed).toBe(true)
  expect(d.opened).toBe(0)
  expect(s.focusTime).toBeGreaterThan(1)
  expect(s.focus?.x).toBe(box.x)
  expect(inspector.score).toBe(3)
  expect(runner.score).toBe(0)
  const second = pack(false)
  load()
  inspector.x = second.x
  step({}, { held: true }, 42)
  expect(d.opened).toBe(0)
  expect(second.revealed).toBe(false)
})

it('keeps a held lid selected when a closer crate passes, until release or loss of reach', () => {
  const { s, d, runner, inspector, pack, load, step } = dock()
  const first = pack()
  load()
  const passing = pack(false)
  Object.assign(inspector, { x: first.x, z: -4.35 })
  step({}, { held: true }, 12)
  Object.assign(runner, { x: first.x, z: -4.35 })
  step({}, { held: true, special: true })
  expect(first.sniffed).toBe(true)
  expect(passing.sniffed).toBe(false)
  expect(nearest(s, inspector)).toBe(0)
  expect(prompts(s, inspector)[0]).toBe('Open')
  expect(d.hold).toBeCloseTo(13 / 30)
  step()
  expect(d.target).toBe(1)
  expect(d.hold).toBe(0)
  step({}, { held: true }, 12)
  runner.z = 0
  step({}, { held: true })
  expect(d.target).toBe(0)
  expect(d.hold).toBeCloseTo(1 / 30)
  runner.z = inspector.z
  step({}, { held: true }, 32)
  expect(d.opened).toBe(0)
  expect(passing.revealed).toBe(false)
})
it('honest cargo costs the inspector two, even when opened before delivery', () => {
  for (const twist of [-1, 5]) {
    const { d, runner, inspector, pack, load, step } = dock(2, 1, twist)
    pack(false)
    runner.z = 0
    inspector.z = 0.5
    step({}, { held: true }, 33)
    expect(d.opened).toBe(0)
    expect(inspector.score).toBe(-2)
    expect(runner.score).toBe(2)
    load()
    expect(runner.score).toBe(twist === 5 ? 4 : 3)
  }
})

it('the inspector bot reacts to evidence, never to a hidden cargo bit', () => {
  const { s, d, inspector, pack, load } = dock()
  const a = pack(false)
  load()
  const b = pack()
  load()
  s.time = 6
  a.smell = 1
  b.smell = -1
  const decide = () => rules.bot(s, inspector, 1)
  const initial = decide()
  expect(initial.x).toBeLessThan(0)
  a.banned = true
  b.banned = false
  expect(decide()).toEqual(initial)
  a.smell = -1
  b.smell = 1
  expect(decide().x).toBeGreaterThan(0)
  expect(d.opened).toBe(-1)
})

it('owners can challenge with a false tell only once per loaded crate', () => {
  const { s, d, runner, inspector, pack, load, step } = dock()
  const box = pack(false)
  load()
  expect(bluff(s, runner)).toBe(0)
  expect(bluff(s, inspector)).toBe(-1)
  expect(prompts(s, runner)[0]).toBe('Bluff')
  step({ action: true })
  expect(box.tell).toBeGreaterThan(1)
  expect(box.tells).toBe(2)
  expect(box.banned).toBe(false)
  expect(box.revealed).toBe(false)
  expect(bluff(s, runner)).toBe(-1)
  expect(d.crew[runner.id].loaded).toBe(1)
})

it('three ports change the tell: time, stride, sharp turn. Ice and sneaking help', () => {
  for (const n of [1, 2, 3]) {
    const { runner, d, pack, step } = dock(2, n)
    const box = pack()
    runner.z = 0
    step({}, {}, 35)
    expect(box.tells).toBe(n === 1 ? 1 : 0)
    step({ x: 1 })
    expect(box.tells).toBe(n === 2 ? 0 : 1)
    step({ x: 1 }, {}, 10)
    expect(box.tells).toBe(1)
  }
  for (const twist of [-1, 0]) {
    const { runner, pack, step } = dock(2, 1, twist)
    const box = pack()
    expect(box.iced).toBe(twist === 0)
    Object.assign(runner, ice)
    step({ action: true })
    expect(box.iced).toBe(true)
    step({}, {}, 70)
    expect(box.tells).toBe(0)
  }
  const { runner, pack, step } = dock(2, 1)
  const box = pack()
  runner.z = 0
  step({ special: true })
  step({}, {}, 35)
  expect(box.tells).toBe(0)
})

it('the band masks jumps. No band, high water and heavy cargo change the route', () => {
  for (const twist of [-1, 1]) {
    const { runner, pack, step } = dock(2, 1, twist)
    const box = pack(false)
    Object.assign(runner, band)
    step({ jump: true })
    expect(box.tells).toBe(twist === 1 ? 1 : 0)
  }
  const flood = dock(2, 1, 2)
  flood.runner.z = 0
  flood.step()
  expect(flood.runner.x).toBeGreaterThan(0)
  const normal = dock(),
    heavy = dock(2, 1, 4)
  for (const t of [normal, heavy]) {
    t.pack()
    t.step({ z: -1 }, {}, 30)
  }
  expect(heavy.runner.z - normal.runner.z).toBeGreaterThan(1)
})

it('a fog bank forces a patrol closer before the inspector notices a crate', () => {
  const { s, d, inspector, pack, load } = dock()
  pack()
  load()
  inspector.x = 7
  const patrol = () => rules.bot(s, inspector, 1)
  const clear = patrol()
  s.twist = 3
  expect(patrol()).not.toEqual(clear)
  expect(d.crates[0].shaken).toBe(false)
})

it('late loads receive a final inspection window and an individual reveal per lid', () => {
  const { runner, pack, load, step, d, s } = dock()
  for (const illegal of [false, true, false]) {
    pack(illegal)
    load()
  }
  expect(d.crew[runner.id].packed).toBe(3)
  s.time = 0
  step()
  expect(d.grace).toBe(true)
  expect(s.time).toBeGreaterThan(4.8)
  expect(runner.score).toBe(0)
  for (let i = 0; i < 160 && d.stage === 'run'; i++) step()
  expect(d.stage).toBe('reveal')
  expect(d.reveal).toBe(0)
  expect(runner.score).toBe(1)
  step({}, {}, 41)
  expect(d.reveal).toBe(1)
  expect(runner.score).toBe(4)
  step({}, {}, 41)
  expect(d.reveal).toBe(2)
  expect(runner.score).toBe(5)
  step({}, {}, 41)
  expect(s.phase).toBe('twist')
  expect(s.winner).toBe(runner.id)
})

it('practice switches roles with 12 seconds left and never changes coin scores', () => {
  const { s, runner, step } = dock()
  s.phase = 'warm'
  s.time = 12.08
  s.data = {}
  s.round = 0
  step({}, {}, 4)
  expect(s.data.inspector).toBe(runner.id)
  expect(s.data.crates[0]).toMatchObject({ x: -1.25, z: -5.85 })
  expect(nearest(s, runner)).toBe(0)
  step({ held: true }, {}, 33)
  expect(s.data.opened).toBe(0)
  expect(s.players.every((p) => p.score === 0)).toBe(true)
})
it('gives a third human 5.5 seconds to inspect without shortening solo practice', () => {
  for (const human of [false, true]) {
    const { s } = dock(3)
    s.phase = 'warm'
    s.time = 25
    s.round = 0
    s.data = {}
    const inputs: Record<string, Input> = { P0: idle(), P1: idle() }
    if (human) inputs.P2 = idle()
    const counts = [0, 0, 0]
    while ((s.phase as string) === 'warm') {
      tick(s, inputs)
      if ((s.phase as string) === 'warm') counts[Number(s.data.inspector[1])]++
    }
    expect(counts[0]).toBeCloseTo((human ? 6.5 : 12) * 30, -1)
    expect(counts[1]).toBeCloseTo(13 * 30, -1)
    expect(counts[2]).toBeCloseTo((human ? 5.5 : 0) * 30, -1)
    expect(s.data.inspector).toBe('P1')
  }
})
