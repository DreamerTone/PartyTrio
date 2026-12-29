import { it, expect } from 'vitest'
import { add, create, register, tick, towards } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import {
  rules,
  nearStand,
  stands,
  gates,
  forks,
  type Match,
} from '../src/games/meltdown/rules'

const game = 'Meltdown'
register(game, rules)

// Walk two helpers through all the same choices by input alone. After the
// fork, give both the same driving policy, optionally withholding big moves.
function escort(
  pair: number[],
  road: number,
  power: boolean,
  seed: number,
  upgrade = road,
) {
  const s = create()
  Object.assign(s, { game, phase: 'warm', frame: seed * 197, time: 25 })
  for (let n = 0; n < pair.length; n++)
    add(s, 'p' + n, { name: 'Bird' + n, hat: n, animal: n })
  let stop = 0,
    frames = 0,
    saved = 0,
    combos = 0,
    casts = 0,
    seconds = 0,
    heat = 0,
    peak = 0,
    choices = 0
  let boss = false
  const picks = new Set<number>()
  while (s.phase !== 'results' && frames++ < 23600) {
    const d = s.data as Match
    const inputs: Record<string, Input> = {}
    if (s.phase === 'play') {
      for (const [n, p] of s.players.entries()) {
        const c = d.crew[p.id],
          role = pair[n]
        let i = idle()
        if (d.prep > 0) {
          if (c.role < 0) {
            if (nearStand(s, p) === role) i.action = true
            else i = towards(p, stands[role])
          } else if (s.round > 1) {
            if (c.upgrade < 0) i = towards(p, gates[upgrade])
            else if (c.vote < 0) i = towards(p, forks[road])
          }
        } else {
          i = rules.bot(s, p, n)
          if (!power) i.special = false
          if (i.special) casts++
          if (d.ticks % 30 === 0 && !d.finished) {
            picks.add(c.role)
            peak = Math.max(peak, JSON.stringify(s).length)
          }
        }
        inputs[p.id] = i
      }
      if (d.finished && stop !== s.round) {
        stop = s.round
        for (const [n, p] of s.players.entries()) {
          const c = d.crew[p.id]
          expect(c.role).toBe(pair[n])
          if (stop > 1 && c.vote === road && c.upgrade === upgrade) choices++
        }
        heat += d.heat
        saved += Number(d.won)
        combos += d.combos
        seconds += d.ticks / 30
        if (stop === 9) boss = d.won
      }
    }
    tick(s, inputs)
  }
  expect(s.phase).toBe('results')
  expect(stop).toBe(9)
  expect([...picks].sort()).toEqual(pair)
  return {
    saved,
    win: +(s.winner === 'team'),
    combos,
    heat: Math.round(heat),
    casts,
    choices,
    seconds: Math.round(seconds),
    boss: +boss,
    peak,
  }
}
it('measures both roads and the value of combining powers with every two-helper pairing', () => {
  let helped = 0,
    basic = 0
  for (const pair of [
    [0, 1],
    [0, 2],
    [1, 2],
    [0, 1, 2],
  ]) {
    for (const road of [0, 1]) {
      const a = escort(pair, road, true, 7),
        b = escort(pair, road, false, 7)
      helped += a.saved
      basic += b.saved
      expect(a.boss).toBe(1)
      expect(a.choices).toBe(pair.length * 8)
      console.log(pair.join(''), road ? 'short' : 'quiet', {
        saved: a.saved,
        without: b.saved,
        heat: a.heat,
        withoutHeat: b.heat,
        combos: a.combos,
        seconds: a.seconds,
        boss: a.boss,
        choices: a.choices,
        peak: a.peak,
      })
      expect(a.casts).toBeGreaterThan(0)
    }
  }
  expect(helped).toBeGreaterThan(basic)
}, 60000)
it('isolates road and upgrade choices by repeating the drive with the same three helpers', () => {
  const trips = []
  for (const route of [0, 1]) {
    for (const upgrade of [0, 1]) {
      const a = escort([0, 1, 2], route, true, 7, upgrade)
      expect(a.choices).toBe(24)
      trips.push(a)
      console.log(route ? 'Short' : 'Quiet', upgrade ? 'Quick' : 'Wide', a)
    }
  }
  const [quietWide, quietQuick, shortWide, shortQuick] = trips
  expect(quietWide.seconds).toBeGreaterThan(shortWide.seconds)
  expect(quietQuick.seconds).toBeGreaterThan(shortQuick.seconds)
  expect(quietQuick.heat).toBeLessThan(shortQuick.heat)
  expect(quietWide.heat).toBeLessThan(shortWide.heat)
  expect(quietQuick.casts).toBeGreaterThan(quietWide.casts)
  expect(shortQuick.casts).toBeGreaterThan(shortWide.casts)
}, 60000)
