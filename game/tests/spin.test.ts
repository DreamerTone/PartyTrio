import { it, expect } from 'vitest'
import { add, body, create, dt, register, tick } from '../src/kit/rules'
import { idle, type Input, type State } from '../src/kit/types'
import {
  hint,
  names,
  pilot,
  power,
  resumePad,
  rules,
  target,
  track,
  type Spin,
} from '../src/games/spin-cycle/rules'
const game = 'Spin Cycle'
register(game, rules)
function room(n: number, seed = 0, round = 0, twist = -1) {
  const s = create()
  Object.assign(s, {
    game,
    round,
    twist,
    frame: seed,
    phase: round ? 'play' : 'warm',
  })
  for (let k = 0; k < n; k++)
    add(s, 'p' + k, { name: 'Friend' + k, animal: k, hat: k })
  rules.start(s)
  if (!round) s.data.started = true
  return s
}
function drive(s: State, frames = 1, ...controls: Partial<Input>[]) {
  const inputs: Record<string, Input> = {}
  s.players.forEach((p, j) => (inputs[p.id] = { ...idle(), ...controls[j] }))
  for (let k = 0; k < frames; k++) tick(s, inputs)
}

type Policy = 'solo' | 'team' | 'mash'
function run(n: number, seed: number, policy: Policy) {
  const s = room(n, seed)
  const elapsed: number[] = []
  const twists = new Set<number>()
  const chapters = new Set<number>()
  const titles = new Set<string>()
  const human = seed % n
  let state = seed
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) >>> 8
  const input: Record<string, Input> = {}
  // A failed adventure has no loss timer. Give each mashed team a full
  // hour, considerably longer than a fast clear from the same start.
  let frames = 0
  while (s.phase !== 'results' && frames < 30 * 3600) {
    const phase = s.phase,
      d: Spin = s.data
    if (policy !== 'mash' && d.clock > 48) {
      throw Error(
        JSON.stringify({
          seed,
          round: s.round,
          twist: s.twist,
          d,
          players: s.players,
        }),
      )
    }
    s.players.forEach((p, j) => {
      if (policy === 'solo' && j !== human) return
      if (policy === 'mash') {
        if (frames % 6 === 0) {
          const a = random()
          input[p.id] = {
            ...idle(),
            x: (a % 3) - 1,
            z: ((a >> 3) % 3) - 1,
            jump: !!(a & 128),
            action: !!(a & 256),
            held: !!(a & 256),
            special: !!(a & 512),
          }
        } else
          input[p.id].jump = input[p.id].action = input[p.id].special = false
      } else input[p.id] = pilot(s, p, j)
      if (phase === 'twist') input[p.id].choice = String((seed + s.round) % 2)
    })
    tick(s, input)
    if (phase === 'play' && policy !== 'mash') {
      titles.add(d.title)
      if (s.phase !== 'play') {
        elapsed.push(Math.round(d.elapsed))
        twists.add(s.twist)
        chapters.add(d.chapter)
        if (
          s.players.some(
            (p) =>
              p.rounds !== s.round || p.score !== 10 || p.stat !== s.round * 10,
          )
        )
          throw Error('A team member missed a power before the zip')
      }
    }
    frames++
  }
  if (policy !== 'mash') {
    expect(s.phase).toBe('results')
    expect(s.winner).toBe('team')
    expect(elapsed).toHaveLength(24)
    expect(chapters.size).toBe(4)
    expect(titles.size).toBe(40)
    expect(twists.size).toBe(7)
    expect(frames / 30).toBeGreaterThan(45 * 60)
    expect(s.players.every((p) => p.rounds === 24 && p.wins === 1)).toBe(true)
    drive(s, 1, { choice: 'board' }, { choice: 'board' }, { choice: 'board' })
    expect(s.phase).toBe('board')
    expect(s.game).toBe('')
  }
  return {
    won: s.players.every((p) => p.wins === 1),
    time: Math.round(frames / 30),
    rounds: s.players[0].rounds,
  }
}
const runsPerSeat = process.env.SPIN_FULL === '1' ? 50 : 2
for (const n of [2, 3]) {
  it(
    'escapes with every ' +
      n +
      '-player crew including the Catapult regression seeds',
    () => {
      const runs = Array.from({ length: runsPerSeat }, (_, k) =>
        run(n, k === 0 ? 151 : k === 1 ? 157 : k * 19, 'team'),
      )
      const times = runs.map((r) => r.time)
      console.log(
        n,
        'seats, coordinated clears',
        runs.filter((r) => r.won).length,
        '/' + runsPerSeat + '. Seconds',
        Math.min(...times),
        Math.max(...times),
      )
      expect(runs.every((r) => r.won)).toBe(true)
    },
    180000,
  )
  it(
    'tests ' +
      runsPerSeat +
      ' mashed teams with ' +
      n +
      ' seats for a full hour each',
    () => {
      const runs = Array.from({ length: runsPerSeat }, (_, k) =>
        run(n, k * 19, 'mash'),
      )
      const wins = runs.filter((r) => r.won).length
      console.log(
        n,
        'seats, mashed clears',
        wins,
        '/' + runsPerSeat + '. Most stretches completed',
        Math.max(...runs.map((r) => r.rounds)),
      )
      expect(wins).toBeLessThanOrEqual(runsPerSeat * 0.2)
    },
    180000,
  )
  it(
    'does not carry an idle player in any chapter with ' + n + ' seats',
    () => {
      for (let chapter = 0; chapter < 4; chapter++)
        for (let human = 0; human < n; human++) {
          const s = room(n, chapter * 91, 1 + chapter * 6)
          const input = { ['p' + human]: idle() }
          for (let k = 0; k < 30 * 180; k++) tick(s, input)
          expect(s.phase).toBe('play')
          expect(s.data.beat).toBe(0)
          expect(s.players[human].stat).toBe(0)
          expect(s.players.every((p) => !p.wins && !p.rounds)).toBe(true)
        }
    },
  )
}
it('takes a solo player all the way with two bot partners in every seat', () => {
  const runs = [0, 1, 2].map((k) => run(3, k, 'solo'))
  expect(runs.every((r) => r.won)).toBe(true)
  console.log(
    'Solo clear times',
    runs.map((r) => r.time),
  )
}, 30000)

it('teaches three real controls over 25 seconds then keeps the starting roles', () => {
  const s = room(3, 1),
    d: Spin = s.data
  expect(s.time).toBe(25)
  expect(d.roles).toEqual([1, 2, 0])
  expect(power(s, s.players[0], 0)).toBe('Bubble')
  expect(d.pads[0].needs).toBe(1)
  expect(track(d).left).toBe(-8)
  expect(track(d).right).toBe(8)
  drive(s, 1, { jump: true, action: true, special: true, z: -1 })
  expect(d.riders[0]).toMatchObject({ jumped: true, used: true, dashed: true })
  expect(s.players[0].y).toBeGreaterThan(0)
  expect(s.players[1].vy).toBeGreaterThan(0)
  drive(s, 748)
  expect(s.phase).toBe('warm')
  drive(s, 2)
  expect(s.phase).toBe('play')
  expect(s.round).toBe(1)
  expect(s.data.roles).toEqual(d.roles)
  expect(s.players.every((p) => !p.stat && !p.score)).toBe(true)
  expect(s.data.riders[0]).toMatchObject({
    jumped: false,
    used: false,
    dashed: false,
  })
})
it('rejects forged bookmarks and requires someone to physically step on Continue', () => {
  const s = room(3)
  drive(s, 1, { checkpoint: 1.5 }, { checkpoint: -1 }, { checkpoint: 25 })
  expect(s.data.save).toBe(0)
  drive(s, 1, { checkpoint: 7 }, { checkpoint: 21 }, { checkpoint: 3 })
  expect(s.data.save).toBe(21)
  expect(s.data.resume).toBe(0)
  drive(s, 33, { x: 1 })
  expect(s.players[0].x).toBeCloseTo(resumePad.x, 0)
  expect(s.data.resume).toBe(21)
  drive(s, 1, { action: true })
  expect(s.data.resume).toBe(0)
  const skip = { choice: 'skip' }
  drive(s, 1, skip, skip, skip)
  expect(s.round).toBe(1)
  expect(s.players.every((p) => !p.rounds)).toBe(true)
})
it('resumes at the next stretch, still requires every last contribution, and replays from scratch', () => {
  const s = room(3, 3)
  drive(s, 28, { x: 1 }, { checkpoint: 24 })
  const skip = { choice: 'skip' }
  drive(s, 1, skip, skip, skip)
  expect(s.round).toBe(24)
  expect(s.data.chapter).toBe(3)
  expect(s.twist).toBe(-1)
  expect(s.players.every((p) => p.rounds === 23 && !p.wins)).toBe(true)
  for (let k = 0; k < 30 * 45; k++) tick(s, { p0: idle() })
  expect(s.phase).toBe('play')
  expect(s.data.beat).toBe(0)
  for (let k = 0; k < 30 * 220 && s.phase === 'play'; k++)
    tick(s, { p0: pilot(s, s.players[0], 0) })
  expect(s.phase).toBe('results')
  expect(s.winner).toBe('team')
  expect(
    s.players.every((p) => p.rounds === 24 && p.stat === 10 && p.wins === 1),
  ).toBe(true)
  const again = { choice: 'again' }
  drive(s, 1, again, again, again)
  expect(s.round).toBe(1)
  expect(s.data.chapter).toBe(0)
  expect(s.players.every((p) => !p.rounds && !p.stat)).toBe(true)
})
// Position actors at a fixture while preserving the course's own rules.
function at(s: State, n: number, to: { x: number; z: number }, height = 0) {
  Object.assign(s.players[n], body(to.x, to.z, height), {
    ground: height === 0,
  })
}
const action = { action: true }
it('requires a lift, an actual wall climb and a launch, then allows a zip rescue', () => {
  const s = room(3, 0, 1),
    d: Spin = s.data
  d.pads.forEach((p, j) => at(s, j, p))
  drive(s, 1, action, {}, action)
  expect(d.pads.every((p) => !p.on)).toBe(true)
  expect(hint(s, s.players[0], 0)).toContain(names[0][1])
  drive(s, 1, {}, action)
  expect(d.pads[1].on).toBe(true)
  drive(s, 1, action)
  expect(d.pads[0].on).toBe(false)
  drive(s, 14)
  expect(s.players[0].y).toBeGreaterThan(2)
  expect(d.pads[0].on).toBe(true)
  expect(d.hazards.every((h) => h.off)).toBe(true)
  at(s, 0, d.exit)
  drive(s, 2, action)
  expect(d.riders[0].arrived).toBe(true)
  expect(d.beat).toBe(0)
  drive(s, 1, {}, {}, action)
  expect(s.players[1].vy).toBeGreaterThan(0)
  expect(d.riders[1].boost).toBeGreaterThan(0)
  expect(d.beat).toBe(0)
  drive(s, 1, action)
  expect(d.beat).toBe(1)
  expect(s.players.every((p) => p.score === 1 && p.stat === 1)).toBe(true)
})
it('makes duo machinery cover only the missing third job', () => {
  const s = room(2, 0, 1),
    d: Spin = s.data
  at(s, 0, d.pads[0])
  at(s, 1, d.pads[1])
  expect(d.pads.map((p) => p.auto)).toEqual([false, false, true])
  drive(s, 10, {}, action)
  expect(d.pads.map((p) => p.on)).toEqual([false, true, false])
  drive(s, 1, action)
  expect(d.pads.every((p) => p.on)).toBe(true)
  expect(d.riders[0].boost).toBeGreaterThan(0)
})
it('steers the runaway sock, kicks loose riders sideways, and stitches a real bridge', () => {
  const s = room(3, 0, 7),
    d: Spin = s.data
  d.surge.phase = 0.94
  drive(s)
  expect(s.players.every((p) => Math.abs(p.vx) > 8)).toBe(true)
  expect(d.riders[0].hit).toBeGreaterThan(0)
  drive(s, 20)
  d.pads.forEach((p, j) => at(s, j, p))
  drive(s, 1, { action: true, x: -1 }, action, action)
  expect(d.steer).toBe(-1)
  expect(d.patched).toBe(true)
  expect(d.wind).toBeGreaterThan(0)
  at(s, 2, { x: 0, z: d.gap })
  d.surge.phase = 0.95
  drive(s, 25)
  expect(d.surge.active).toBe(false)
  expect(d.riders[2].falls).toBe(0)
  expect(s.players[2].ground).toBe(true)
})
it('moves live valves, freezes a hot press and launches riders from a working jet', () => {
  const s = room(3, 0, 13),
    d: Spin = s.data
  const x = d.pads[1].x
  drive(s, 10)
  expect(d.pads[1].x).not.toBe(x)
  d.hazards[0].kind = 'press'
  at(s, 0, d.pads[0])
  drive(s, 1, action)
  expect(d.pads[0].on).toBe(true)
  drive(s)
  at(s, 1, d.pads[1])
  drive(s, 1, {}, action)
  expect(d.surge.active).toBe(true)
  at(s, 0, d.surge)
  drive(s)
  expect(d.hazards[0].off).toBe(true)
  expect(s.players[0].vy).toBeGreaterThan(10)
  at(s, 2, d.pads[2])
  drive(s, 1, {}, {}, action)
  expect(s.players[1].vy).toBeGreaterThan(12)
})
it('telegraphs each heart pulse, lets Hook shield the crew, and ends the waves on a hit', () => {
  const s = room(3, 0, 19),
    d: Spin = s.data
  d.surge.phase = 0.85
  drive(s, 1, { jump: true })
  expect(hint(s, s.players[1], 1)).toContain('wave')
  drive(s, 18)
  expect(d.riders[0].hit).toBe(0)
  expect(d.riders[1].hit).toBeGreaterThan(0)
  drive(s, 18)
  at(s, 0, d.pads[0])
  drive(s, 1, action)
  expect(d.pads[1].swing).toBe(0)
  expect(d.riders.every((r) => r.shield > 0)).toBe(true)
  at(s, 1, d.pads[1])
  at(s, 2, d.pads[2])
  drive(s, 1, {}, action, action)
  drive(s)
  expect(d.surge.active).toBe(false)
  expect(d.hazards.every((h) => h.off)).toBe(true)
})
it('hands off a live fuse and rewards staying together to carry it back', () => {
  const s = room(2, 1, 2),
    d: Spin = s.data
  expect(d.pads[0].source).toBe(1)
  at(s, 0, target(s, s.players[0], 0))
  at(s, 1, target(s, s.players[1], 1))
  drive(s)
  expect(d.riders[0].carry).toBe(false)
  expect(d.riders[1].carry).toBe(true)
  expect(hint(s, s.players[0], 0)).toContain('Bubble')
  at(s, 1, d.pads[1])
  drive(s, 1, {}, action)
  drive(s)
  expect(d.riders[0].carry).toBe(true)
  expect(d.parcels[0]).toBeNull()
  const far = JSON.parse(JSON.stringify(s)) as State
  at(far, 1, d.exit)
  drive(far, 9, { z: -1 })
  drive(s, 9, { z: -1 }, { z: -1 })
  expect(s.players[0].vz).toBeLessThan(far.players[0].vz)
})

it('makes each twist a different movement, collision or reach decision', () => {
  const [base, high, rocket, tiny, slow, spring, magnet] = Array.from(
    { length: 7 },
    (_, k) => room(2, 0, 1, k - 1),
  )
  const first = base.data.turn
  for (const s of [base, high, slow, spring]) {
    drive(s, 1, { jump: true })
    drive(s, 10)
  }
  expect(high.players[0].y).toBeGreaterThan(base.players[0].y + 1.6)
  expect(slow.data.turn - first).toBeLessThan((base.data.turn - first) / 2)
  drive(spring, 22, { z: -1 })
  expect(spring.players[0].vy).toBeGreaterThan(8)
  const plain = room(2, 0, 1)
  for (const s of [plain, rocket]) {
    drive(s, 1, { z: -1, special: true })
    drive(s, 8, { z: -1 })
  }
  expect(rocket.players[0].z).toBeLessThan(plain.players[0].z - 1.8)
  expect(rocket.data.riders[0].cool).toBeLessThan(plain.data.riders[0].cool)
  for (const s of [tiny, plain]) {
    const p = s.data.hazards[0]
    at(s, 1, p, 0.8)
    drive(s)
  }
  expect(plain.data.riders[1].hit).toBeGreaterThan(0)
  expect(tiny.data.riders[1].hit).toBe(0)
  for (const s of [magnet, base]) {
    const p = s.data.pads[1]
    at(s, 1, { x: p.x, z: p.z + 4 })
    drive(s, 1, {}, action)
  }
  expect(magnet.data.pads[1].on).toBe(true)
  expect(base.data.pads[1].on).toBe(false)
})
it('requires the far lip to unlock a shortcut, only loses ground on a fall, and lets the bot recover', () => {
  for (const seed of [151, 157]) {
    const s = room(3, seed, 1),
      d: Spin = s.data
    for (let k = 0; k < 30 * 150 && d.beat < 6; k++) tick(s, {})
    expect(d.title).toBe('Catapult')
    const player = d.roles.indexOf(0),
      r = d.riders[player]
    expect(d.short).not.toBeNull()
    at(s, player, { x: -d.lane * 5, z: d.gap + 0.05 }, 0.5)
    s.players[player].vy = -1
    s.players[player].vz = -5
    drive(s, 1, { z: -1 }, { z: -1 }, { z: -1 })
    expect(r.airborne).toBe(true)
    expect(r.shortcut).toBe(false)
    drive(s, 20)
    expect(r.airborne || r.shortcut).toBe(false)
    expect(r.falls).toBeGreaterThan(0)
    expect(d.beat).toBe(6)
    // Reproduce a disconnect after the job was done, near the failed jump.
    d.pads[0].on = true
    for (let k = 0; k < 30 * 40 && d.beat === 6; k++) tick(s, {})
    expect(d.beat).toBe(7)
  }
})
it('takes the fast exit on a real leap and the outside lane without jumping', () => {
  const s = room(2, 1, 2),
    d: Spin = s.data
  d.pads.forEach((p) => (p.on = true))
  d.parcels.fill(null)
  expect(d.short).not.toBeNull()
  const edge = d.gap + d.span / 2 + 1.2
  at(s, 0, { x: d.short!.x, z: edge })
  at(s, 1, { x: 6 * d.lane, z: edge })
  drive(s, 1, { z: -1, jump: true, special: true }, { z: -1 })
  drive(s, 31, { z: -1 }, { z: -1 })
  expect(d.riders[0].shortcut).toBe(true)
  expect(target(s, s.players[0], 0)).toBe(d.short)
  expect(d.riders[1].shortcut).toBe(false)
  expect(d.riders[1].falls).toBe(0)
  expect(target(s, s.players[1], 1)).toBe(d.exit)
  drive(s, 18, { z: -1 }, { z: -1 })
  expect(d.riders[0].arrived).toBe(true)
  expect(d.riders[1].arrived).toBe(false)
})
it('replays live inputs and a mid-course disconnect from a plain JSON snapshot', () => {
  const s = room(3, 151, 23, 4)
  for (let k = 0; k < 123; k++) tick(s, {})
  const restored: State = JSON.parse(JSON.stringify(s))
  for (let k = 0; k < 30 * 175 && s.phase === 'play'; k++) {
    const controls: Record<string, Input> = {}
    if (k < 67 || k >= 280) controls.p1 = pilot(s, s.players[1], 1)
    tick(s, controls)
    tick(restored, controls)
    if (k === 67) expect(s.players[1].bot).toBe(true)
    if (k === 280) expect(s.players[1].bot).toBe(false)
  }
  expect(s.phase).toBe('twist')
  expect(s.time).toBe(10)
  expect(restored).toEqual(s)
  const choice = { choice: '1' }
  drive(s, 63, choice, choice)
  expect(s.phase).toBe('play')
  expect(s.round).toBe(24)
  expect(s.twist).toBe(3)
  expect(s.data.chapterTime).toBeGreaterThan(60)
  expect(s.data.elapsed).toBeLessThan(3 * dt + 0.01)
})
