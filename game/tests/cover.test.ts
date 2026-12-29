import { it, expect } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import {
  rules,
  robots,
  replay,
  type Match,
} from '../src/games/act-natural/rules'

const game = 'Act Natural'
register(game, rules)
function match(seed: number, n: number, pies: boolean) {
  const s = create()
  for (let j = 0; j < n; j++)
    add(s, 'p' + j, { name: 'Buddy' + j, hat: j, animal: j })
  Object.assign(s, { frame: seed * 191, game, phase: 'warm', time: 25 })
  let peak = 0,
    frames = 0,
    shots = 0,
    hits = 0,
    jobs = 0,
    caught = 0,
    misses = 0,
    rounds = 0
  for (; s.phase !== 'results' && frames < 22500; frames++) {
    if (!pies && s.phase === 'play') {
      // Empty hands change both the throw and the decision to pursue.
      for (const c of Object.values((s.data as Match).crew)) c.pies = 0
    }
    tick(s, {})
    const d = s.data as Match
    if (s.phase !== 'play' || d.stage !== 'replay' || s.round === rounds)
      continue
    rounds = s.round
    const full = robots(s)
    const encoded = JSON.stringify(s)
    peak = Math.max(peak, new TextEncoder().encode(encoded).length)
    const copy = JSON.parse(encoded)
    const trace = replay(copy.data, 1)
    expect(trace).toHaveLength(n + 25)
    expect(
      replay(copy.data, 0.5).every((q) => Number.isFinite(q.x + q.z)),
    ).toBe(true)
    expect(full).toHaveLength(n + 25)
    for (const p of s.players) {
      const c = d.crew[p.id]
      if (pies) shots += 2 + Number(s.twist === 2) - c.pies
      jobs += c.done.length
      caught += Number(c.out)
    }
  }
  expect(rounds).toBe(10)
  expect(s.phase).toBe('results')
  hits = s.players.reduce((t, p) => t + p.stat, 0)
  misses = shots - hits
  return { frames, shots, hits, misses, jobs, caught, peak }
}
it('checks player and crowd paths after a network round trip, and compares parties with and without pies', () => {
  for (const n of [2, 3]) {
    const samples = Array.from({ length: 6 }, (_, i) => match(i + 1, n, true))
    const quiet = Array.from({ length: 6 }, (_, i) => match(i + 1, n, false))
    const sum = (k: keyof (typeof samples)[number], runs = samples) =>
      runs.reduce((t, r) => t + r[k], 0)
    const hits = sum('hits')
    const maxPacket = Math.max(...samples.map((a) => a.peak))
    console.log(n, 'seats, 60 parties', {
      maxPacket,
      hits,
      shots: sum('shots'),
      caught: sum('caught'),
      jobs: sum('jobs'),
      quietJobs: sum('jobs', quiet),
      misses: sum('misses'),
    })
    expect(hits).toBeGreaterThan(0)
    expect(sum('jobs')).toBeGreaterThan(0)
    expect(sum('hits', quiet)).toBe(0)
    expect(sum('caught')).toBeGreaterThan(0)
    expect(maxPacket).toBeLessThan(50000)
  }
}, 60000)
