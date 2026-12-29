import { it, expect } from 'vitest'
import {
  register,
  towards,
  create,
  add,
  tick,
  distance,
} from '../src/kit/rules'
import { idle } from '../src/kit/types'
import {
  rules,
  near,
  type Market,
  capacity,
  trickCost,
  COOK,
} from '../src/games/side-hustle/rules'

const game = 'Side Hustle'
register(game, rules)
type Policy =
  'cheap' | 'fancy' | 'hire' | 'raid' | 'seasonal' | 'pitch' | 'chef'
function trade(n: number, seed: number, policy: Policy) {
  const street = policy === 'pitch' || policy === 'chef'
  const s = create()
  Object.assign(s, { game, phase: 'warm', frame: seed * 197 })
  for (let i = 0; i < n; i++)
    add(s, 'p' + i, { name: 'Seller' + i, animal: i, hat: 0 })
  const p = s.players[0]
  let cooldown = 0,
    peak = 0,
    raids = 0,
    frames = 0,
    hired = false,
    flips = 0
  const profit: number[] = []
  // The seller only sees stock, customer wants, prices, money and their own cooldowns.
  let target = 'pop',
    prevRound = 0,
    next = 'pop'
  while (s.phase !== 'results' && frames++ < 25000) {
    const d = s.data as Market
    let input = idle()
    if (s.phase === 'play' && !d.summary) {
      const a = d.stands[0],
        b = d.stands[1]
      const fancy =
        policy === 'fancy' ||
        ((policy === 'seasonal' || street) && d.arena === 2)
      const at = near(s, p)
      const cap = street ? 1 : capacity(s, a)
      if (prevRound !== s.round) {
        target = fancy ? 'bell' : 'pop'
        prevRound = s.round
        cooldown = 0
      }
      if (frames % 30 === 0) peak = Math.max(peak, JSON.stringify(s).length)
      if (target === 'choose') {
        if (
          (policy === 'hire' || policy === 'chef') &&
          !a.helper &&
          p.score >= COOK &&
          s.twist !== 1
        )
          target = 'help'
        else if (
          policy === 'raid' &&
          s.round > 1 &&
          !a.used &&
          p.score >= trickCost(s) &&
          s.time > 25
        )
          target = 'back'
        else if (a.price !== (fancy ? 6 : 3)) target = 'bell'
        else if (a.stock[0] < cap || a.stock[1] < cap)
          target =
            a.stock[0] === a.stock[1]
              ? next
              : a.stock[0] < a.stock[1]
                ? 'pop'
                : 'waffle'
      }
      const place: Record<string, [number, number]> = {
        pop: [a.x - 1.47, 4.25],
        waffle: [a.x + 1.47, 4.25],
        bell: [a.x, 1.25],
        help: [a.x - 2.54, 5.8],
        back: [a.x, 7.55],
        steal: [b.x + 3.5, 7.42],
        home: [a.x, 7.55],
        choose: street ? [a.x + 1.85, -2.1] : [a.x, 4.2],
      }
      const [x, z] = place[target]
      input = towards(p, { x, z })
      if (street && target !== 'bell' && p.ground && distance(p, { x, z }) > 3)
        input.jump = true
      if (target === 'bell' && p.z > 3.3 && Math.abs(p.x - a.x) > 0.76)
        input = towards(p, { x: a.x, z: 4.16 })
      if (target === 'back' && distance(p, { x, z }) < 0.3) target = 'steal'
      if (target === 'home' && distance(p, { x, z }) < 0.3) target = 'choose'
      if (
        cooldown-- <= 0 &&
        at &&
        ((at.n === 0 && at.kind === target) ||
          (target === 'steal' && at.n === 1 && at.kind === 'box'))
      ) {
        input.action = true
        cooldown = 16
        next = target === 'pop' ? 'waffle' : 'pop'
        target = target === 'steal' ? 'home' : 'choose'
      }
      if (
        !a.call &&
        at?.kind !== 'help' &&
        a.stock[0] + a.stock[1] > 0 &&
        (!street ||
          (p.z < 1 &&
            d.guests.some(
              (g) =>
                g.target === -1 &&
                distance(p, g) < 8.75 &&
                (g.rich || a.price === 3),
            )))
      )
        input.special = true
      if (a.helper) hired = true
      const price = a.price,
        used = a.used
      tick(s, { p0: input })
      if (used !== a.used && a.used) raids++
      if (a.price !== price) flips++
    } else {
      if (s.phase === 'twist') input.choice = String((s.round + seed) % 2)
      if (s.phase === 'play' && d.summary && profit.length < s.round)
        profit.push(p.score)
      tick(s, { p0: input })
    }
  }
  expect(s.phase).toBe('results')
  return {
    cash: p.score,
    guest: p.stat,
    margin: p.score - Math.max(...s.players.slice(1).map((q) => q.score)),
    raids,
    flips,
    hired,
    profit,
    peak,
  }
}
it('compares hiring, pricing and disruption from the same starting money and stands', () => {
  for (const n of [2, 3]) {
    for (const policy of [
      'cheap',
      'fancy',
      'seasonal',
      'hire',
      'raid',
      'pitch',
      'chef',
    ] as const) {
      const runs = Array.from({ length: 3 }, (_, seed) =>
        trade(n, seed, policy),
      )
      console.log(
        n,
        policy,
        'cash',
        runs.map((r) => r.cash),
        'margin',
        runs.map((r) => r.margin),
        'sales',
        runs.map((r) => r.guest),
        'raids',
        runs.map((r) => r.raids),
        'flips',
        runs.map((r) => r.flips),
        'hired',
        runs.map((r) => r.hired),
        'first run',
        runs[0].profit,
        'max state',
        Math.max(...runs.map((r) => r.peak)),
      )
      expect(runs.every((r) => r.guest > 0)).toBe(true)
    }
  }
}, 60000)
it('gives every seller three shifts in the middle across the three venues', () => {
  const s = create()
  Object.assign(s, { game, phase: 'play' })
  for (let i = 0; i < 3; i++)
    add(s, 'p' + i, { name: 'Seller' + i, animal: i, hat: 0 })
  const spots: number[][] = [[], [], []]
  for (let round = 1; round <= 9; round++) {
    s.round = round
    rules.start(s)
    s.players.forEach((p, i) => {
      spots[i].push(p.x)
      expect(p.x).toBe((s.data as Market).stands[i].x)
    })
  }
  for (const row of spots)
    expect(row.sort((a, b) => a - b)).toEqual([
      -10, -10, -10, 0, 0, 0, 10, 10, 10,
    ])
})
