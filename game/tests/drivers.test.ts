import { expect, it } from 'vitest'
import { create, add, tick, register } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  role,
  road,
  width,
  finish,
  fork,
  prompts,
  type Match,
  type Obstacle,
} from '../src/games/backseat-drivers/rules'
register('Backseat Drivers', rules)
function trip(n = 3, round = 1, twist = -1) {
  const s = create()
  s.game = 'Backseat Drivers'
  s.phase = 'play'
  s.round = round
  s.twist = twist
  for (let j = 0; j < n; j++)
    add(s, 'P' + j, { name: 'Pal' + j, animal: j, hat: j })
  rules.start(s)
  const d = s.data as Match
  function step(
    driver: Partial<Input> = {},
    pedals: Partial<Input> = {},
    roof: Partial<Input> = {},
    steps = 1,
  ) {
    const inputs: Record<string, Input> = {
      [d.driver]: { ...idle(), ...driver },
      [d.pedals]: { ...idle(), ...pedals },
      [d.roof]: { ...idle(), ...roof },
    }
    for (let j = 0; j < steps; j++) tick(s, inputs)
  }
  function obstacle(kind: Obstacle['kind'], gap: number, x = 0) {
    const a: Obstacle = {
      kind,
      x: d.van.x + x,
      z: -d.progress - gap,
      vx: 0,
      gone: false,
    }
    d.objects = [a]
    return a
  }
  return { s, d, step, obstacle }
}

function match(
  seed: number,
  n: number,
  style: 'bots' | 'solo' | 'idle' | 'mash' | 'group' | 'paced',
) {
  const { s } = trip(n)
  s.phase = 'warm'
  s.time = 25
  s.data = {}
  s.round = 0
  s.frame = seed * 211
  const passenger = s.players[seed % n]
  const inputs: Record<string, Input> = {}
  let frames = 0,
    round = 0
  const choices: number[] = [],
    arenas: number[] = [],
    ends: number[] = [],
    damage: number[] = [],
    times: number[] = []
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)
  while ((s.phase as string) !== 'results' && frames++ < 24600) {
    for (let j = 0; j < n; j++) {
      const p = s.players[j]
      if (style === 'mash' && frames % 6 === 1) {
        // The mashers understand forward and the location of the buttons.
        // They have no timing or awareness of what surrounds their van.
        const r = random() >>> 8
        inputs[p.id] = {
          ...idle(),
          x: r % 3 ? (r & 4 ? 1 : -1) : 0,
          z: r % 7 ? -1 : 0,
          jump: !!(r & 8),
          action: !!(r & 16),
          special: !!(r & 32),
        }
      }
      if (style === 'idle' && p === passenger) inputs[p.id] = idle()
      if (style === 'paced') {
        // Four or five direction changes per second, one button edge at a
        // time and no advance notice of role changes at a checkpoint.
        if (frames % 7 === 1) inputs[p.id] = rules.bot(s, p, j)
        else inputs[p.id] = { ...idle(), x: inputs[p.id].x, z: inputs[p.id].z }
      }
      if ((style === 'solo' && p === passenger) || style === 'group') {
        inputs[p.id] = rules.bot(s, p, j)
        if ((s.phase as string) === 'twist')
          inputs[p.id].choice = seed % 2 ? '1' : '0'
      }
    }
    tick(s, inputs)
    if (round < s.round && ['results', 'twist'].includes(s.phase as string)) {
      round = s.round
      const d = s.data as Match
      choices.push(s.twist)
      arenas.push(d.arena)
      ends.push(Math.round(d.progress))
      damage.push(d.hp)
      times.push(Math.round(d.ticks / 30))
    }
  }
  expect(s.phase).toBe('results')
  expect(round).toBe(9)
  expect(s.winner === 'team').toBe(s.players[0].rounds >= 5)
  expect(arenas).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2])
  expect(frames / 30).toBeGreaterThanOrEqual(480)
  expect(frames / 30).toBeLessThanOrEqual(720)
  return {
    seconds: Math.round(frames / 30),
    wins: s.players[0].rounds,
    choices,
    arenas,
    ends,
    damage,
    times,
  }
}
it('plays full matches with two or three seats, real inputs and bot help', () => {
  for (const n of [2, 3]) {
    for (const style of ['bots', 'solo', 'group', 'paced'] as const) {
      const results = Array.from({ length: 2 }, (_, seed) =>
        match(seed, n, style),
      )
      console.log(
        n,
        style,
        results.map(({ seconds, wins, damage }) => [
          seconds,
          wins,
          Math.min(...damage),
        ]),
      )
      for (const r of results) expect(r.wins).toBeGreaterThanOrEqual(5)
    }
  }
}, 60000)
it('button mashers fail at least 40 of 50 matches', () => {
  const runs = Array.from({ length: 50 }, (_, seed) =>
    match(seed, (seed % 2) + 2, 'mash'),
  )
  console.log('mash', runs.filter((a) => a.wins >= 5).length, '/50', runs[1])
  expect(runs.filter((a) => a.wins >= 5).length).toBeLessThanOrEqual(10)
}, 60000)
it('one idle human cannot win even with bot teammates', () => {
  for (let seed = 0; seed < 50; seed++) {
    const result = match(seed, (seed % 2) + 2, 'idle')
    expect(result.wins).toBe(0)
  }
}, 60000)

it('rotates all practice jobs and lets the van coast during the full 25 seconds', () => {
  const { s, step } = trip()
  s.phase = 'warm'
  s.round = 0
  s.time = 25
  s.data = {}
  step({}, {}, {}, 239)
  expect(s.data.progress).toBeGreaterThan(10)
  expect(role(s.data, s.players[0])).toBe('Driver')
  step()
  expect(role(s.data, s.players[0])).toBe('Roof')
  step({}, {}, {}, 240)
  expect(role(s.data, s.players[0])).toBe('Pedals')
  step({}, {}, {}, 269)
  expect(s.phase).toBe('warm')
  step({}, {}, {}, 2)
  expect(s.round).toBe(1)
  expect(s.data.progress).toBe(0)
  expect(s.data.hp).toBe(100)
  expect(s.players.every((p) => p.stat === 0)).toBe(true)
})
it('one van seats everyone, switches controls at both checkpoints and supports a reconnect', () => {
  const { s, d, step } = trip()
  const [a, b, c] = s.players
  expect(prompts(s, a)).toEqual(['', ''])
  expect(prompts(s, c)).toEqual(['Horn', 'Next'])
  step({ z: -1, action: true }, { x: 1 }, { special: true })
  expect(d.steering).toBe(0)
  expect(d.progress).toBe(0)
  expect(d.horn).toBe(0)
  expect(prompts(s, c)).toEqual(['Wipe', 'Next'])
  step({}, {}, { action: true })
  expect(d.wipe).toBeGreaterThan(0)
  step({ x: 1 }, { z: -1 }, {}, 15)
  expect(d.steering).toBeGreaterThan(0.8)
  for (const p of s.players) {
    expect(p.x).toBe(d.van.x)
    expect(p.z).toBe(-d.progress)
    expect(p.angle).toBeLessThan(0)
  }
  tick(s, { P1: idle(), P2: idle() })
  expect(a.bot).toBe(true)
  step({}, {}, {}, 30)
  expect(a.bot).toBe(false)
  expect(Math.abs(d.steering)).toBeLessThan(0.01)
  for (const [j, p] of [b, c].entries()) {
    d.progress = 240 * (j + 1) - 0.1
    d.speed = 12
    d.van.x = road(d.progress, 0)
    step({}, { z: -1 })
    expect(d.driver).toBe(p.id)
    expect(d.checkpoint).toBe(j + 1)
  }
})
it('duos split the tools. A horn clears the pair ahead and Wipe restores grip', () => {
  const { s, d, step, obstacle } = trip(2)
  expect(prompts(s, s.players[0])).toEqual(['Horn', 'Wipe'])
  expect(prompts(s, s.players[1])).toEqual(['Boost', 'Grab'])
  const first = obstacle('traffic', 14)
  d.objects.push({ ...first, z: -24 }, { ...first, z: -31 })
  step({ action: true })
  expect(d.objects.map((a) => a.gone)).toEqual([true, true, false])
  obstacle('splash', 2)
  step()
  expect(d.splat).toBeGreaterThan(5)
  step({ x: 1 }, { z: -1 })
  const wet = d.steering
  d.steering = 0
  step({ x: 1, special: true }, { z: -1 })
  expect(d.steering).toBeGreaterThan(wet)
  expect(d.splat).toBe(0)
  step({}, { action: true, z: -1 })
  expect(d.boost).toBeGreaterThan(1)
  d.hp = 52
  const box = obstacle('repair', 10)
  step({}, { special: true })
  expect(box.gone).toBe(true)
  expect(d.hp).toBe(76)
  expect(d.armTarget).toBe(0)
})
it('a clean jump has a visible windup, clears a low barrier and settles leaning cake', () => {
  const { d, step, obstacle } = trip()
  d.speed = 13
  d.hp = 86
  d.sway = 0.5
  const bar = obstacle('barrier', 11)
  step({}, { z: -1 }, { jump: true })
  expect(d.hop).toBeGreaterThan(0)
  expect(d.air).toBe(false)
  step({}, { z: -1 }, {}, 19)
  expect(d.van.y).toBeGreaterThan(1)
  expect(bar.gone).toBe(true)
  expect(d.hopped).toBe(true)
  step({}, { z: -1 }, {}, 13)
  expect(d.air).toBe(false)
  expect(d.sway).toBe(0)
  expect(d.hp).toBe(90)
})
it('fork decisions trade speed for access to a repair, with a divider between lanes', () => {
  const travel = (sign: number) => {
    const { d, step } = trip(2),
      r = fork(125)
    d.progress = 125
    d.speed = 13
    d.van.x = road(125, 0) + sign * r * 3.8
    d.hp = 60
    step({}, { z: -1 }, {}, 28)
    const speed = d.speed
    step({}, { z: -1, special: true })
    const recovered = d.hp
    d.van.x = road(d.progress, 0) - sign * r * 3
    step({}, { z: -1 })
    expect(d.side).toBe(sign * r)
    expect(Math.abs(d.van.x - road(d.progress, 0))).toBeCloseTo(1.8)
    return { speed, recovered }
  }
  const slow = travel(-1),
    fast = travel(1)
  expect(slow.recovered).toBeGreaterThan(fast.recovered)
  expect(fast.speed).toBeGreaterThan(slow.speed + 3)
  expect([126, 366, 606].map(fork)).toEqual([-1, 1, -1])
})
it('cargo responds to the kind of impact and a second collision has a grace period', () => {
  const crash = (round: number, kind: Obstacle['kind'], speed: number) => {
    const { d, step, obstacle, s } = trip(2, round)
    d.speed = speed
    obstacle(kind, 2)
    step({}, { z: -1 })
    expect(s.focusTime).toBeGreaterThan(1)
    const health = d.hp
    obstacle('rock', 2)
    step({}, { z: -1 })
    expect(d.hp).toBe(health)
    return health
  }
  expect(crash(2, 'barrier', 13)).toBeLessThan(crash(1, 'barrier', 13))
  expect(crash(3, 'rock', 13)).toBeLessThan(crash(3, 'rock', 10))
  const { s, d, step } = trip(2)
  d.speed = 13
  for (let n = 0; n < 5; n++) step({ x: n % 2 ? 1 : -1 }, { z: -1 }, {}, 7)
  expect(d.hp).toBeLessThan(100)
  expect(s.news).toContain('Cake tipped')
})
it('giant tires flatten bumps and a long arm reaches repairs beyond a normal grab', () => {
  const tryLoad = (twist: number) => {
    const { d, step, obstacle } = trip(2, 2, twist)
    d.speed = 13
    obstacle('rough', 2)
    step({}, { z: -1 })
    const hp = d.hp
    d.hp = 41
    const crate = obstacle('repair', 20, 7)
    step({}, { special: true })
    return { hp, grabbed: crate.gone }
  }
  expect(tryLoad(0).hp).toBe(100)
  expect(tryLoad(-1).hp).toBeLessThan(100)
  expect(tryLoad(5).grabbed).toBe(true)
  expect(tryLoad(-1).grabbed).toBe(false)
})
it('ice prolongs slides, heavy loads accelerate slower, moon jumps last longer and endless boost refills sooner', () => {
  const drive = (twist: number) => {
    const { d, step } = trip(2, 1, twist)
    d.steering = 1
    step({}, { z: -1 }, {}, 10)
    const speed = d.speed,
      steering = d.steering
    step({ jump: true }, { action: true, z: -1 })
    step({}, { z: -1 }, {}, 32)
    return { speed, steering, air: d.air, cool: d.cooldowns[2] }
  }
  const normal = drive(-1)
  expect(drive(2).speed).toBeLessThan(normal.speed)
  expect(drive(3).steering).toBeGreaterThan(normal.steering)
  expect(drive(1).cool).toBeLessThan(normal.cool / 4)
  expect(drive(4).air).toBe(true)
  expect(normal.air).toBe(false)
})
it('city traffic moves, mountains have boulders and the tide narrows beach roads', () => {
  const city = trip(),
    mountain = trip(2, 4),
    beach = trip(2, 7)
  const vehicle = city.d.objects.find((a) => a.kind === 'traffic')!
  const x = vehicle.x
  city.step()
  expect(vehicle.x).not.toBe(x)
  expect(mountain.d.objects.some((a) => a.kind === 'rock')).toBe(true)
  expect(road(21, 1)).toBeGreaterThan(road(21, 0))
  expect(beach.d.arena).toBe(2)
  expect(width(1, 2, 0) - width(1, 2, 179)).toBeGreaterThan(2)
})
it('braking works through a boost and a broken load can recover before the deadline', () => {
  const { s, d, step, obstacle } = trip(2)
  d.speed = 13
  step({}, { z: 1, action: true })
  step({}, { z: 1 }, {}, 24)
  expect(d.speed).toBe(0)
  expect(d.boost).toBeGreaterThan(1.5)
  d.hp = 0
  step({}, {}, {}, 50)
  expect(d.stage).toBe('run')
  obstacle('repair', 10)
  step({}, { special: true })
  expect(d.hp).toBe(24)
  d.progress = finish - 0.05
  d.van.x = road(finish, 0)
  d.speed = 12
  step({}, { z: -1 })
  expect(d.stage).toBe('delivery')
  expect(d.cleared).toBe(true)
  expect(s.focusTime).toBeGreaterThan(1)
  step({}, {}, {}, 54)
  expect(s.winner).toBe('team')
  expect(s.players.every((p) => p.rounds === 1)).toBe(true)
})
it('finishing with zero health or running out of time gives no delivery', () => {
  for (const broken of [false, true]) {
    const { s, d, step } = trip()
    if (broken) {
      d.hp = 0
      d.progress = finish
      d.van.x = road(finish, 0)
    } else s.time = 0.01
    step()
    expect(d.reason).toContain(broken ? 'fell apart' : 'Time up')
    expect(d.cleared).toBe(false)
    step({}, {}, {}, 55)
    expect(s.winner).toBe('')
    expect(s.phase).toBe('twist')
    expect(s.players.every((p) => p.rounds === 0)).toBe(true)
  }
})
