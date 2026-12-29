import { expect, it } from 'vitest'
import { create, add, register, tick, picker } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  pos,
  index,
  near,
  delta,
  shrine,
  costs,
  type Planet,
} from '../src/games/petty-gods/rules'
const game = 'Petty Gods'
register(game, rules)
function room(n = 2, round = 1, twist = -1, seed = 0) {
  const s = create()
  Object.assign(s, {
    game,
    round,
    phase: round ? 'play' : 'warm',
    twist,
    frame: seed * 97,
  })
  for (let j = 0; j < n; j++)
    add(s, 'p' + j, { name: 'Pal' + j, animal: j, hat: j })
  rules.start(s)
  if (!round) s.data.started = true
  const d: Planet = s.data
  const step = (
    frames = 1,
    i: Partial<Input> = {},
    j: Partial<Input> = {},
    k: Partial<Input> = {},
  ) => {
    const inputs = {
      p0: { ...idle(), ...i },
      p1: { ...idle(), ...j },
      p2: { ...idle(), ...k },
    }
    for (let f = 0; f < frames; f++) tick(s, inputs)
  }
  const cast = (power: number, at: number, n = 0) => {
    const p = s.players[n],
      t = d.tribes[n]
    p.x = pos(at).x
    p.z = pos(at).z
    p.cool = 0
    t.power = power
    t.charge = 6
    const input = [idle(), idle(), idle()]
    input[n].action = true
    step(1, ...input)
  }
  return {
    s,
    d,
    step,
    cast,
    a: d.tribes[0],
    b: d.tribes[1],
    home: d.tribes[0].home,
  }
}

function full(n: number, seed: number, policy: 'mash' | 'idle' | 'all') {
  const { s } = room(n, 0, -1, seed)
  const host = seed % n
  const inputs: Record<string, Input> = {}
  const roll = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8
  const scores: number[][] = [],
    powers = new Set<number>(),
    twists = new Set<number>(),
    arenas: number[] = []
  let play = 0,
    frames = 0
  while (s.phase !== 'results' && frames++ < 22000) {
    const d: Planet = s.data,
      phase = s.phase
    if (policy !== 'all')
      for (let j = 0; j < n; j++) {
        if (policy === 'idle' ? j !== host : j === host) continue
        const id = s.players[j].id
        if (!inputs[id]) inputs[id] = idle()
        const i = inputs[id]
        i.special = i.action = i.jump = false
        if (policy === 'mash' && phase === 'play' && frames % 6 === 1) {
          const x = roll()
          i.x = (x % 3) - 1
          i.z = ((x >> 3) % 3) - 1
          i.jump = !!(x & 128)
          i.action = !!(x & 256)
          i.special = !!(x & 512)
        }
        if (policy !== 'idle' && phase === 'twist')
          i.choice = String(s.round % 2)
      }
    tick(s, inputs)
    if (phase === 'play') {
      play++
      for (const drop of d.drops)
        if (drop.age === 0 && s.players[drop.owner].bot) powers.add(drop.power)
      if (s.phase !== 'play') {
        scores.push(s.players.map((p) => p.score))
        arenas.push(d.arena)
        if (s.twist >= 0) twists.add(s.twist)
        if (s.phase === 'twist')
          expect(picker(s).score).toBe(Math.min(...scores.at(-1)!))
      }
    }
  }
  expect(s.phase).toBe('results')
  expect(play).toBe(18000)
  expect(arenas).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2])
  expect(frames / 30).toBeGreaterThanOrEqual(600)
  expect(frames / 30).toBeLessThan(720)
  const high = Math.max(...scores.at(-1)!)
  const leaders = s.players.filter((p) => p.score === high)
  expect(s.winner).toBe(leaders.length === 1 ? leaders[0].id : 'tie')
  expect(s.players.every((p, n) => s.data.tribes[n].pop === p.score)).toBe(true)
  return {
    scores,
    powers,
    twists,
    winner: s.winner,
    host: s.players[host].id,
    seconds: Math.round(frames / 30),
    size: JSON.stringify(s.data).length,
  }
}
for (const n of [2, 3]) {
  it(
    'samples full matches for ' + n + ' seats',
    () => {
      const runs = Array.from({ length: 50 }, (_, seed) => full(n, seed, 'all'))
      const wins = Array.from(
        { length: n },
        (_, j) => runs.filter((r) => r.winner === 'p' + j).length,
      )
      console.log(
        'bot wins by seat',
        wins,
        'ties',
        runs.filter((r) => r.winner === 'tie').length,
        'sample',
        n,
        runs[0],
      )
      expect(wins.every((w) => w > 0)).toBe(true)
      expect(new Set(runs.flatMap((r) => [...r.powers])).size).toBe(6)
      expect(new Set(runs.flatMap((r) => [...r.twists])).size).toBe(6)
    },
    120000,
  )
  it(
    'beats random movement and button mashing in 50 matches with ' +
      n +
      ' seats',
    () => {
      for (const policy of ['idle', 'mash'] as const) {
        const runs = Array.from({ length: 50 }, (_, seed) =>
          full(n, seed, policy),
        )
        const wins = runs.filter((r) => r.host === r.winner).length
        console.log(
          'Tribes',
          n,
          policy === 'idle'
            ? 'idle player wins versus bots'
            : 'skilled bot wins versus mashers',
          wins,
          '/50, seconds',
          Math.min(...runs.map((r) => r.seconds)),
          Math.max(...runs.map((r) => r.seconds)),
          'sample',
          runs[0].scores.at(-1),
          'powers',
          new Set(runs.flatMap((r) => [...r.powers])),
          'twists',
          new Set(runs.flatMap((r) => [...r.twists])),
        )
        if (policy === 'idle') expect(wins).toBe(0)
        else expect(wins).toBeGreaterThanOrEqual(40)
      }
    },
    120000,
  )
}

it('wraps every longitude seamlessly, clamps the poles and teaches each control before play', () => {
  for (let j = 0; j < 216; j++) {
    expect(index(pos(j))).toBe(j)
    for (const i of near(j)) {
      expect(near(i)).toContain(j)
      expect(
        Math.abs(delta(pos(i).x - pos(j).x)) + Math.abs(pos(i).z - pos(j).z),
      ).toBe(2.5)
    }
  }
  const { s, d, step, a, home } = room(3, 0)
  expect(s.time).toBe(25)
  expect(d.tribes.map((t) => pos(t.home).x)).toEqual([0, 20, 40])
  step(1, { action: true })
  expect(d.tiles[home].wet).toBeGreaterThan(0)
  step(1, { special: true })
  step(12, { x: -1 })
  expect(s.players[0].x).toBeCloseTo(56.4)
  step(1, { action: true })
  expect(d.tiles[index(s.players[0])].farm).toBe(3)
  step(50, { z: -1 })
  expect(s.players[0].z).toBe(-10)
  step(1, { jump: true })
  expect(index(s.players[0])).toBe(home)
  expect(a.lesson).toBe(31)
  expect(a.charge).toBe(6)
  expect(s.players[0].stat).toBe(2)
  const skip = { choice: 'skip' }
  step(1, skip, skip, skip)
  expect(s.phase).toBe('play')
  expect(s.round).toBe(1)
  expect(s.data.free).toBe(false)
  expect(s.data.tribes[0].lesson).toBe(0)
  expect(s.data.tick).toBe(0)
  expect(s.players[0].stat).toBe(0)
})

it('requires a human majority to start or finish free play and awards no winner or wins', () => {
  for (const n of [2, 3]) {
    const { s, d, step } = room(n, 0)
    const vote = { action: true },
      skip = { choice: 'skip' }
    function toShrines() {
      s.players.forEach((p, n) => {
        const at = pos(shrine(d.tribes[n]))
        p.x = at.x
        p.z = at.z
      })
    }
    toShrines()
    step(1, vote)
    expect(d.tribes[0].vote).toBe(true)
    step(1, vote)
    expect(d.tribes[0].vote).toBe(false)
    step(1, vote, vote)
    step(1, skip, skip, skip)
    expect(s.data.free).toBe(true)
    expect(s.data.tribes[0].vote).toBe(false)
    step(4000)
    expect(s.data.arena).toBe(2)
    step(15000)
    expect(s.phase).toBe('play')
    expect(s.round).toBe(1)
    toShrines()
    step(1, vote)
    expect(s.phase).toBe('play')
    step(1, {}, vote)
    expect(s.phase).toBe('results')
    expect(s.winner).toBe('')
    expect(s.players.every((p) => p.wins === 0 && p.rounds === 0)).toBe(true)
    const again = { choice: 'again' }
    step(1, again, again, again)
    expect(s.phase).toBe('play')
    expect(s.data.free).toBe(true)
    expect(s.data.tick).toBe(0)
  }
  const { step, s } = room(3, 0)
  step(17, { z: 1 })
  step(1, { action: true })
  const skip = { choice: 'skip' }
  step(1, skip, skip, skip)
  expect(s.data.free).toBe(false)
})
it('lets a single human play and finish a sandbox alongside bots', () => {
  const { s } = room(3, 0)
  const move = (i: Partial<Input>) => tick(s, { p0: { ...idle(), ...i } })
  for (let j = 0; j < 17; j++) move({ z: 1 })
  move({ action: true })
  move({ choice: 'skip' })
  expect(s.data.free).toBe(true)
  for (let j = 0; j < 300; j++) move({})
  expect(s.players.slice(1).every((p) => p.stat > 0)).toBe(true)
  for (let j = 0; j < 17; j++) move({ z: 1 })
  move({ action: true })
  expect(s.phase).toBe('results')
  move({ choice: 'board' })
  expect(s.phase).toBe('board')
})

it('tends a field, milks cows, wanders, builds homes and loses population after a drought', () => {
  const { cast, step, d, a, home, s } = room()
  const seen = new Set<string>()
  cast(1, home)
  expect(d.tiles[home].farm).toBe(1)
  cast(0, home)
  expect(d.tiles[home].farm).toBe(3)
  cast(2, home)
  expect(d.tiles[home].cow).toBe(1)
  for (let j = 0; j < 15; j++) {
    step(30)
    for (const p of a.people) seen.add(p.job)
  }
  expect(seen).toEqual(new Set(['farm', 'build', 'roam']))
  expect(d.tiles[home].cow).toBeUndefined()
  expect(a.cap).toBeGreaterThan(8)
  expect(a.pop).toBeGreaterThan(4)
  expect(s.players[0].score).toBe(a.pop)
  expect(a.food).toBeGreaterThan(0)
  const before = a.pop
  step(1500)
  expect(a.pop).toBeLessThan(before)
})
it('connects workers to three distant farms by bridge or ice, then thaws the temporary route', () => {
  for (const climate of [1, 4]) {
    for (const connect of [false, true]) {
      const { cast, step, d, home, a } = room(2, climate)
      const ocean = d.tiles[home - 72]
      cast(0, home - 96)
      if (climate === 1 && connect) cast(3, home - 72)
      if (climate === 4 && !connect) cast(4, home - 72)
      expect(!!ocean.bridge).toBe(climate === 1 && connect)
      expect(!!ocean.ice).toBe(climate === 4 && connect)
      let reached = false
      for (let j = 0; j < 22; j++) {
        step(30)
        reached ||= a.people.some((p) => p.z === -10)
      }
      expect(reached).toBe(connect)
      expect(ocean.ice).toBeUndefined()
      expect(!!ocean.bridge).toBe(climate === 1 && connect)
    }
  }
})
it('lights a forest, spreads faster in Cinder Orchard, and lets rain save it', () => {
  for (const round of [1, 7]) {
    const { step, d, cast } = room(2, round)
    const forest = index({ x: 5, z: 0 })
    expect(d.tiles[forest].tree).toBe(true)
    cast(4, forest)
    expect(d.tiles[forest].fire).toBeGreaterThan(0)
    step(31)
    expect(!!d.tiles[forest - 24].fire).toBe(round === 7)
    step(60)
    expect(d.tiles[forest - 24].fire).toBeGreaterThan(0)
    cast(0, forest)
    expect(d.tiles[forest - 24].fire).toBeUndefined()
    cast(4, forest)
    expect(d.tiles[forest].fire).toBeUndefined()
    step(180)
    expect(d.tiles[forest].tree).toBe(true)
    expect(d.tiles[forest - 48].tree === undefined).toBe(round === 7)
  }
})
it('a frog takes the next cow, then raiders retaliate against the right cloud', () => {
  const { s, d, cast, step, a, b } = room(3)
  const field = b.home - 24
  cast(2, field, 1)
  cast(5, b.home)
  expect(a.charge).toBe(6 - costs[5])
  expect(s.focus).toEqual(pos(b.home))
  expect(d.frogs).toHaveLength(1)
  step(30)
  expect(d.frogs[0].to).toBe(field)
  step(30)
  expect(d.tiles[field].cow).toBeUndefined()
  expect(d.tiles[field].farm).toBeUndefined()
  expect(b.grudge).toBe(0)
  step(30)
  expect(b.people.some((p) => p.job === 'raid')).toBe(true)
  step(119)
  expect(d.frogs).toHaveLength(0)
  a.food = 15
  step(65)
  expect(b.grudge).toBe(-1)
  expect(a.food).toBeLessThan(10)
  expect(s.news).toContain('Pal1 raided Pal0')
})
it('applies six different twists to the intended miracles', () => {
  for (let twist = 0; twist < 6; twist++) {
    const { d, cast, home } = room(2, 1, twist)
    switch (twist) {
      case 0:
        cast(0, home)
        expect(d.tiles[home - 48].wet).toBeGreaterThan(0)
        break
      case 1:
        cast(2, home)
        expect(d.tiles[home].cow).toBe(2)
        break
      case 2:
        cast(1, home)
        expect(d.tiles.filter((a) => a.farm === 3).length).toBe(4)
        break
      case 3:
        cast(4, index({ x: 5, z: -2.5 }))
        expect(d.tiles.filter((a) => a.fire).length).toBe(3)
        break
      case 4:
        cast(3, home - 72)
        expect(d.tiles.filter((a) => a.bridge).length).toBe(3)
        break
      case 5:
        cast(5, home)
        expect(d.frogs).toHaveLength(3)
        break
    }
    console.log(rules.twists[twist], {
      wetTwoAway: !!d.tiles[home - 48].wet,
      cows: d.tiles[home].cow || 0,
      ripe: d.tiles.filter((v) => v.farm === 3).length,
      onFire: d.tiles.filter((v) => v.fire).length,
      bridgeTiles: d.tiles.filter((v) => v.bridge).length,
      frogs: d.frogs.length,
    })
  }
})
it('respects charge, cast cooldown and invalid drops, then replenishes charge', () => {
  const { s, d, a, home, cast, step } = room()
  cast(3, home)
  expect(s.players[0].stat).toBe(0)
  expect(a.charge).toBe(6)
  cast(5, home)
  step(10, { action: true })
  expect(d.drops.length).toBe(1)
  step(5, { action: true })
  expect(a.note).toContain('Need 5')
  expect(a.charge).toBe(1)
  step(75)
  expect(a.charge).toBe(2)
  step(1, { action: true, special: true })
  expect(a.charge).toBe(1)
  expect(a.power).toBe(0)
  expect(s.players[0].stat).toBe(2)
})
it('replays from a JSON snapshot during a fire, with a frog and a temporary bot replacement', () => {
  const { s, cast, d } = room(3, 5)
  cast(4, index({ x: 25, z: 0 }))
  cast(5, d.tribes[2].home, 1)
  cast(0, d.tribes[2].home - 72, 2)
  const copy = JSON.parse(JSON.stringify(s))
  for (let j = 0; j < 3400; j++) {
    const inputs: Record<string, Input> = { p1: idle() }
    if (j >= 179)
      inputs.p0 = {
        ...idle(),
        jump: j === 179,
        x: 1,
        special: j % 90 === 0,
        action: j % 87 === 0,
      }
    tick(s, inputs)
    tick(copy, inputs)
    if (j === 100) expect(s.players[0].bot).toBe(true)
  }
  expect(s.players[0].bot).toBe(false)
  expect(s.round).toBe(6)
  expect(JSON.parse(JSON.stringify(s))).toEqual(copy)
})

it('gives identical harvests, food, homes and population to mirrored human play across the seam', () => {
  for (const n of [2, 3]) {
    const { s, d, step } = room(n)
    const input = (i: Partial<Input>) => step(1, i, i, i)
    while (s.phase !== 'results' && s.frame < 22000) {
      if (s.phase === 'twist') {
        input({ choice: '0' })
        continue
      }
      const t = d.tribes[0]
      const goal = [1, 0, 2, 0][Math.floor(d.tick / 120) % 4]
      input({ special: t.power !== goal, action: d.tick % 120 === 12 })
      if (d.tick % 120 === 0) {
        const counts = d.tribes.map((t) => [t.food, t.cap, t.pop])
        expect(counts).toEqual(Array(n).fill(counts[0]))
      }
    }
    expect(s.phase).toBe('results')
    expect(s.winner).toBe('tie')
    expect(s.players[0].score).toBeGreaterThan(20)
  }
})

it('resolves simultaneous frog casts for every god even with three frog parades', () => {
  for (const n of [2, 3]) {
    for (const twist of [-1, 5]) {
      const { s, d, step } = room(n, 1, twist)
      for (const [j, t] of d.tribes.entries()) {
        t.power = 5
        const target = d.tribes[(j + 1) % n].home - 24
        Object.assign(s.players[j], pos(target))
      }
      const drop = { action: true }
      step(1, drop, drop, drop)
      const count = twist === 5 ? 3 : 1
      const amounts = d.tribes.map(
        (_, i) => d.frogs.filter((f) => f.owner === i).length,
      )
      console.log(n, 'casters, twist', twist, 'frogs from each seat', amounts)
      expect(amounts).toEqual(Array(n).fill(count))
      step(30)
      expect(d.tribes.every((t) => !d.tiles[t.home - 24].farm)).toBe(true)
      expect(d.tribes.map((t) => t.grudge)).toEqual(
        d.tribes.map((_, n0) => (n0 + n - 1) % n),
      )
      step(120)
      expect(d.frogs.length).toBe(0)
    }
  }
})

it('uses the same granary balances when retaliations land at mealtime', () => {
  for (const n of [2, 3]) {
    const { d, step } = room(n)
    d.tick = 239
    d.tribes.forEach((t, j) => {
      t.food = 5
      t.grudge = (j + 1) % n
      t.revenge = 240
    })
    step(1)
    console.log(
      'After simultaneous raids',
      d.tribes.map((t) => [t.food, t.pop]),
    )
    expect(d.tribes.map((t) => t.food)).toEqual(Array(n).fill(4))
    expect(d.tribes.map((t) => t.pop)).toEqual(Array(n).fill(4))
  }
})
