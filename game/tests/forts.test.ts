import { expect, it } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { rules, type Match } from '../src/games/pillow-fort/rules'

const game = 'Pillow Fort'
register(game, rules)
function play(seed: number, seats: number, noBuild: boolean) {
  const s = create()
  for (let i = 0; i < seats; i++)
    add(s, 'p' + i, { name: 'Pal' + i, hat: 2, animal: i })
  Object.assign(s, { game, frame: seed * 149, time: 25, phase: 'warm' })
  const index = seed % seats,
    actor = s.players[index]
  let frame = 0,
    climbs = 0,
    hits = 0,
    walls = 0,
    ramps = 0,
    socks = 0,
    pillows = 0,
    peak = 0,
    lift = 0
  let last: Match | undefined
  while (s.phase !== 'results' && frame++ < 22000) {
    const d = s.data as Match
    if (s.phase === 'play' && d !== last) {
      last = d
      if (s.round === 4) {
        // Capture deterministic state through an ordinary network snapshot.
        s.data = JSON.parse(JSON.stringify(d))
        last = s.data
      }
    }
    const input = s.phase === 'play' ? rules.bot(s, actor, index) : undefined
    if (input && noBuild) input.action = false
    tick(s, input ? { [actor.id]: input } : {})
    if (s.phase !== 'play') continue
    const now = s.data as Match
    const c = now.crew[actor.id]
    if (frame % 25 === 0) peak = Math.max(peak, JSON.stringify(s).length)
    if (!now.finished && actor.ground && actor.y > 0.65) lift++
    if (now === d && now.finished && hits !== s.round) {
      hits = s.round
      climbs += Number(lift > 0)
      lift = 0
      walls += Number(c.wall)
      ramps += Number(c.ramp)
      socks += Number(c.sock)
      pillows += Number(c.pillow)
    }
  }
  expect(s.phase).toBe('results')
  return {
    points: actor.score,
    kos: actor.stat,
    walls,
    ramps,
    socks,
    pillows,
    climbs,
    peak,
  }
}
it('tracks cover, high ground and final points for a builder and an empty-handed rival', () => {
  for (const seats of [2, 3]) {
    for (const noBuild of [false, true]) {
      const a = Array.from({ length: 9 }, (_, i) => play(i + 1, seats, noBuild))
      const sum = (key: keyof (typeof a)[number]) =>
        a.reduce((n, p) => n + p[key], 0)
      const peak = Math.max(...a.map((p) => p.peak))
      console.log(seats, noBuild ? 'without building' : 'all tools', {
        points: sum('points'),
        kos: sum('kos'),
        walls: sum('walls'),
        ramps: sum('ramps'),
        socks: sum('socks'),
        pillows: sum('pillows'),
        climbs: sum('climbs'),
        peak,
      })
      expect(peak).toBeLessThan(40000)
      if (noBuild) expect(sum('walls') + sum('ramps')).toBe(0)
      else expect(sum('walls') + sum('ramps')).toBeGreaterThan(0)
    }
  }
}, 60000)
