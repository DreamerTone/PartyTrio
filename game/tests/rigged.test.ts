import { expect, it } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  base,
  solid,
  center,
  snap,
  free,
  prompts,
  type Match,
  type Piece,
} from '../src/games/rigged/rules'
register('Rigged', rules)
function course(n = 2, round = 1, twist = -1) {
  const s = create()
  s.game = 'Rigged'
  s.phase = 'play'
  s.round = round
  s.twist = twist
  for (let j = 0; j < n; j++)
    add(s, 'P' + j, { name: 'Pal' + j, animal: j, hat: j })
  rules.start(s)
  const p = s.players[0],
    d = s.data as Match
  const step = (i: Partial<Input> = {}, frames = 1) => {
    const inputs: Record<string, Input> = {
      P0: { ...idle(), ...i },
      P1: idle(),
      P2: idle(),
    }
    for (let j = 0; j < frames; j++) tick(s, inputs)
  }
  const race = () => {
    s.time = 0.01
    step()
  }
  const piece = (kind: number, tile: number, dir = 1) => {
    const a: Piece = {
      tile,
      dir,
      kind,
      owner: p.id,
      round: s.round,
      windup: 0,
      active: 0,
      cool: 0,
    }
    d.pieces.push(a)
    return a
  }
  return { s, p, d, step, race, piece, r: d.racers.P0 }
}

function match(
  seed: number,
  n: number,
  style: 'cpu' | 'solo' | 'mash' | 'idle',
) {
  const { s } = course(n)
  s.phase = 'warm'
  s.round = 0
  s.time = 25
  s.data = {}
  s.frame = seed * 373
  const seat = seed % n,
    human = s.players[seat]
  let t = 0,
    turn = 0
  const inputs: Record<string, Input> = {}
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)
  const heats: number[] = [],
    builds: number[] = [],
    arenas: number[] = []
  while ((s.phase as string) !== 'results' && ++t < 24000) {
    if (style === 'solo') inputs[human.id] = rules.bot(s, human, seat)
    if (style === 'idle') inputs[human.id] = idle()
    if (style === 'mash' && t % 6 === 1) {
      const r = random() >>> 9
      // Even the masher knows which way the flag lies and usually runs
      // towards it. They have no idea when to jump, dash or brace.
      inputs[human.id] = {
        ...idle(),
        x: r % 3 === 0 ? (r & 16 ? 1 : -1) : 0,
        z: r % 5 ? -1 : 0,
        jump: !!(r & 32),
        action: !!(r & 64),
        special: !!(r & 128),
      }
    }
    tick(s, inputs)
    if (s.round > turn && ['twist', 'results'].includes(s.phase as string)) {
      const d = s.data as Match
      heats.push(Math.round(d.ticks / 30))
      builds.push(d.pieces.length)
      arenas.push(d.arena)
      turn = s.round
    }
  }
  expect(s.phase).toBe('results')
  expect(heats).toHaveLength(12)
  const scores = s.players.map((p) => p.score)
  if (s.winner !== 'tie')
    expect(s.players.find((p) => p.id === s.winner)?.score).toBe(
      Math.max(...scores),
    )
  return {
    scores,
    heats,
    builds,
    arenas,
    secs: Math.round(t / 30),
    winner: s.winner,
    botWon: s.winner !== 'tie' && s.winner !== human.id,
    humanWon: s.winner === human.id,
    falls: s.players.map((p) => p.stat),
  }
}
it('whole matches run on all three courses, add one piece per seat per heat and award points', () => {
  for (const n of [2, 3]) {
    const results = Array.from({ length: 6 }, (_, seed) =>
      match(seed, n, seed % 2 ? 'solo' : 'cpu'),
    )
    console.log(
      n,
      results.map(({ secs, scores, falls, builds }) => ({
        secs,
        scores,
        falls,
        pieces: builds.at(-1),
      })),
    )
    for (const r of results) {
      expect(r.arenas).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2])
      expect(r.builds).toEqual(
        Array.from({ length: 12 }, (_, j) => (j + 1) * n),
      )
      expect(r.secs).toBeGreaterThanOrEqual(480)
      expect(r.secs).toBeLessThanOrEqual(720)
      expect(Math.max(...r.scores)).toBeGreaterThan(0)
    }
  }
}, 60000)
it('skilled racers beat button mashers across 50 duels', () => {
  const results = Array.from({ length: 50 }, (_, seed) =>
    match(seed, 2, 'mash'),
  )
  const wins = results.filter((r) => r.botWon).length
  console.log(
    'Skilled vs mash',
    wins,
    '/50',
    results.slice(0, 8).map((r) => r.scores),
  )
  expect(wins).toBeGreaterThanOrEqual(40)
}, 60000)
it('an idle player never wins', () => {
  for (let j = 0; j < 50; j++)
    expect(match(j, 2 + (j % 2), 'idle').humanWon).toBe(false)
}, 60000)

it('lets the practice crew build, race and start a clean course in 25 seconds', () => {
  const { s, p, step } = course()
  s.phase = 'warm'
  s.round = 0
  s.time = 25
  s.data = {}
  step({ action: true, special: true })
  expect(s.data.pieces).toHaveLength(1)
  expect(s.data.pieces[0].kind).toBe(1)
  step({}, 358)
  expect(s.data.stage).toBe('build')
  step()
  expect(s.data.stage).toBe('race')
  expect(s.time).toBeCloseTo(13)
  p.z = -23
  step({}, 389)
  expect(s.phase).toBe('warm')
  expect(s.data.racers[p.id].done).toBe(true)
  step({}, 2)
  expect(s.round).toBe(1)
  expect(s.data.stage).toBe('build')
  expect(s.data.pieces).toHaveLength(0)
  expect(p.score).toBe(0)
})

it('supports building on gaps, moves only the new piece and keeps checkpoints free', () => {
  const { s, p, d, step, race } = course()
  for (let t = 0; t < 65; t++) expect(snap(center(t))).toBe(t)
  expect(prompts(s, p)).toEqual(['Place', 'Next'])
  Object.assign(p, center(12))
  expect(base(12)).toBe(false)
  step({}, 10)
  expect(p.ground).toBe(true)
  step({ action: true })
  expect(solid(d, 12)).toBe(true)
  Object.assign(p, center(22))
  expect(free(d, p)).toBe(false)
  step({ action: true })
  expect(d.pieces[0].tile).toBe(12)
  Object.assign(p, center(17))
  step({ action: true, special: true })
  expect(solid(d, 12)).toBe(false)
  expect(d.pieces).toHaveLength(1)
  expect(d.pieces[0]).toMatchObject({ tile: 17, kind: 1 })
  Object.assign(s.players[1], center(17))
  expect(free(d, s.players[1])).toBe(false)
  race()
  expect(prompts(s, p)).toEqual(['Dash', 'Brace'])
  expect(p.z).toBe(24)
  s.round++
  rules.start(s)
  Object.assign(p, center(17))
  expect(free(s.data, p)).toBe(false)
  step({ action: true })
  Object.assign(p, center(16))
  step({ action: true })
  expect(s.data.pieces.map((a: Piece) => a.tile)).toEqual([17, 16])
})
it('a running jump or dash crosses the first gap. Falling returns to the latest checkpoint', () => {
  for (const strategy of [{ jump: true }, { action: true }]) {
    const { p, step, race, r } = course()
    race()
    p.z = 14.35
    p.vz = -4.2
    step({ ...strategy, z: -1 })
    step({ z: -1 }, 32)
    expect(r.falls).toBe(0)
    expect(p.z).toBeLessThan(10.5)
    expect(p.ground).toBe(true)
  }
  const { p, step, race, r } = course()
  race()
  for (const [j, z] of [24, 6, -6].entries()) {
    p.z = z
    step()
    expect(r.checkpoint).toBe(j)
    p.z = [12, 3, -12][j]
    step({}, 22)
    expect(r.falls).toBe(j + 1)
    expect(p.z).toBe(z)
    expect(r.guard).toBeGreaterThan(0)
  }
})
it('honey slows a runner until a dash. A platform puts the dash back', () => {
  const { p, r, piece, step, race } = course()
  piece(2, 2)
  piece(0, 12)
  race()
  p.z = 18
  step({ z: -1 }, 4)
  expect(r.sticky).toBeGreaterThan(0)
  expect(Math.abs(p.vz)).toBeLessThan(1.5)
  step({ action: true, z: -1 })
  expect(r.sticky).toBe(0)
  expect(r.charges).toBe(0)
  step({ z: -1 }, 14)
  expect(r.charges).toBe(1)
  expect(r.reload).toBe(0)
})
it('gloves wind up, giant gloves reach farther and a timed brace absorbs either punch', () => {
  for (const [twist, x, brace, hit] of [
    [-1, 0, 0, 1],
    [-1, 0, 1, 0],
    [-1, 2.15, 0, 0],
    [3, 2.15, 0, 1],
    [3, 2.15, 1, 0],
  ]) {
    const { p, r, piece, race, step } = course(2, 1, twist)
    const a = piece(3, 2)
    race()
    p.z = 18
    p.x = x
    step()
    expect(a.windup).toBeGreaterThan(0)
    expect(r.stun).toBe(0)
    step({ special: !!brace })
    step({}, 15)
    expect(a.active).toBeGreaterThan(0)
    expect(r.stun > 0).toBe(!!hit)
    if (hit) expect(p.vx).toBeGreaterThan(6)
    if (brace) expect(r.guard).toBeGreaterThan(0)
  }
})
it('cannon balls travel across lanes and rapid fire shortens the reload', () => {
  function shot(twist: number) {
    const { d, p, r, piece, race, step } = course(2, 1, twist)
    const a = piece(4, 0)
    race()
    p.z = 18
    step({}, 25)
    expect(d.balls).toHaveLength(1)
    expect(d.balls[0].x).toBeLessThan(-3)
    step({}, 17)
    expect(d.balls).toHaveLength(0)
    expect(r.stun).toBeGreaterThan(0)
    expect(p.vx).toBeGreaterThan(0)
    return a.cool
  }
  expect(shot(2)).toBeLessThan(shot(-1) * 0.5)
})
it('respects reversed fans, moon jumps, sticky floors and double dash', () => {
  function trial(twist: number) {
    const { p, r, piece, race, step } = course(2, 1, twist)
    piece(1, 2)
    race()
    p.z = 18
    step({}, 18)
    const drift = p.x
    p.x = 0
    p.z = 24
    step({ z: -1 }, 10)
    const pace = Math.abs(p.vz)
    step({ jump: true, z: -1 })
    step({ z: -1 }, 12)
    const height = p.y
    step({ action: true })
    return { pace, drift, height, charges: r.charges }
  }
  const normal = trial(-1)
  expect(normal.drift).toBeGreaterThan(0)
  expect(trial(5).drift).toBeLessThan(0)
  expect(trial(0).height).toBeGreaterThan(normal.height + 1)
  expect(trial(4).pace).toBeLessThan(normal.pace * 0.7)
  expect(trial(1).charges).toBe(1)
  expect(normal.charges).toBe(0)
})
it('soap carries momentum, treehouse gusts move racers, volcano waves are jumpable', () => {
  function slide(round: number) {
    const { p, race, step } = course(2, round)
    race()
    p.vz = -4
    step({}, 4)
    return Math.abs(p.vz)
  }
  expect(slide(1)).toBeGreaterThan(slide(5) * 3)
  const tree = course(2, 5)
  tree.race()
  tree.step({}, 30)
  expect(tree.p.x).toBeGreaterThan(1)
  for (const jump of [false, true]) {
    const { p, d, r, race, step } = course(2, 9)
    race()
    p.z = 0
    d.ticks = 87
    step({ jump })
    step({}, 13)
    expect(r.stun > 0).toBe(!jump)
  }
})
it('the first flag gets a camera beat, finishers spring their own traps and share points', () => {
  const { p, s, piece, race, step } = course(3)
  const a = piece(4, 0)
  const rival = piece(4, 4, -1)
  rival.owner = 'P2'
  race()
  p.z = -22.1
  step()
  expect(s.focusTime).toBeGreaterThan(1)
  expect(s.focus?.z).toBeCloseTo(p.z)
  expect(prompts(s, p)[0]).toBe('Fire')
  step({ action: true })
  expect(a.windup).toBeGreaterThan(0)
  expect(rival.windup).toBe(0)
  step({}, 8)
  expect(a.active).toBeGreaterThan(0)
  s.players[1].z = -22.2
  s.players[1].x = 1.6
  s.time = 0.01
  step()
  expect(s.phase).toBe('twist')
  expect(s.players.map((q) => q.score)).toEqual([1, 1, 0])
})
it('all racers finishing ends the heat immediately with no new points', () => {
  const { p, s, race, step } = course()
  race()
  p.score = 3
  p.z = -23
  Object.assign(s.players[1], { x: 1, z: -23 })
  step()
  expect(s.phase).toBe('twist')
  expect(s.players.map((q) => q.score)).toEqual([3, 0])
  expect(s.news).toContain('Nobody scores')
})
