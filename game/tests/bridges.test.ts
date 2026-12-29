import { it, expect } from 'vitest'
import {
  add,
  create,
  distance,
  register,
  tick,
  towards,
} from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { rules, type Match } from '../src/games/nest-egg/rules'

const game = 'Nest Egg'
register(game, rules)

// Same pilot after the opening, with different priorities on the way out.
// The defender spends three sticks at home and detours to replace them.
function play(seats: number, seed: number, protect: boolean) {
  const s = create()
  for (let i = 0; i < seats; i++)
    add(s, 'p' + i, { name: 'Bird' + i, animal: i, hat: 2 })
  Object.assign(s, { game, frame: seed * 137, phase: 'warm', time: 25 })
  const seat = seed % seats,
    p = s.players[seat]
  let last: Match | undefined,
    phase = 0,
    frames = 0,
    arrived = 0,
    protectedEggs = 0,
    geared = 0,
    peak = 0,
    first = 0,
    alive = 0,
    jumps = 0
  const middle = { x: 0, z: 0 }
  while (s.phase !== 'results' && frames++ < 23000) {
    if (s.phase !== 'play') {
      tick(s, {})
      continue
    }
    const d = s.data as Match
    if (last !== d) {
      if (s.round === 4) s.data = JSON.parse(JSON.stringify(d))
      last = s.data
      phase = protect ? 0 : 3
      if (last !== d) continue
    }
    const c = d.crew[p.id],
      h = d.homes[seat]
    const inLane = (radius: number) => ({
      x: Math.sin(h.angle) * radius,
      z: Math.cos(h.angle) * radius,
    })
    let input = idle()
    if (phase === 0) {
      input.action = true
      phase++
    } else if (phase === 1) {
      const twigs = d.pickups.find((a) => !a.gold && a.owner === p.id)!
      input = towards(p, twigs)
      if (twigs.cool > 0 || distance(p, twigs) < 0.54) phase++
    } else if (phase === 2) {
      const point = inLane(d.radius - 1.64)
      input = towards(p, point)
      if (distance(p, point) < 0.38) phase++
    } else if (phase === 3) {
      input = towards(p, middle)
      if (distance(p, middle) < d.radius - 1.81) input.held = true
      if (distance(p, middle) < 3.46 || d.ticks > 186 || c.respawn > 0) phase++
    } else input = rules.bot(s, p, seat)
    if (d.ticks === 1 && c.armour) protectedEggs++
    if (input.jump && p.ground) jumps++
    if (d.ticks % 33 === 0) peak = Math.max(peak, JSON.stringify(s).length)
    if (d.ticks > 0 && c.egg > 0) alive++
    if (first !== s.round && distance(p, middle) < 4) {
      first = s.round
      arrived++
    }
    if (c.gear) geared++
    tick(s, { [p.id]: input })
  }
  expect(s.phase).toBe('results')
  return {
    frames,
    points: p.score,
    smashes: p.stat,
    arrived,
    protectedEggs,
    geared,
    peak,
    alive,
    jumps,
  }
}

it('compares a detour to armour the nest with a race for gold', () => {
  for (const seats of [2, 3]) {
    for (const protect of [false, true]) {
      const matches = Array.from({ length: 6 }, (_, i) =>
        play(seats, i + 1, protect),
      )
      const sum = (k: keyof (typeof matches)[number]) =>
        matches.reduce((v, m) => v + m[k], 0)
      console.log(seats, protect ? 'defend' : 'rush', {
        points: sum('points'),
        eggs: sum('smashes'),
        hub: sum('arrived'),
        protection: sum('protectedEggs'),
        gearSeconds: Math.round(sum('geared') / 30),
        eggSeconds: Math.round(sum('alive') / 30),
        jumps: sum('jumps'),
        peak: Math.max(...matches.map((m) => m.peak)),
      })
      expect(sum('arrived')).toBeGreaterThan(0)
      if (protect) expect(sum('protectedEggs')).toBeGreaterThan(0)
    }
  }
}, 35000)
