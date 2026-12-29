import { it, expect } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { type Input, idle } from '../src/kit/types'
import { rules, type Match } from '../src/games/rigged/rules'

register('Rigged', rules)
// Play the same field with and without building. A skipped build isn't an
// empty gesture if it changes how many racers fall or make the flag.
function heat(n: number, seed: number, allow: boolean) {
  const s = create()
  s.frame = seed * 113
  s.phase = 'warm'
  s.time = 25
  s.game = 'Rigged'
  for (let j = 0; j < n; j++)
    add(s, 'p' + j, { name: 'Crew' + j, animal: j, hat: j })
  let count = 0,
    scored = 0,
    finished = 0,
    previous = 0
  const sets = new Set<number>()
  const stages = [0, 0, 0]
  for (; String(s.phase) !== 'results' && count < 22600; count++) {
    const d = s.data as Match
    const ins: Record<string, Input> = {}
    if (!allow && String(s.phase) === 'play' && d.stage === 'build')
      for (const p of s.players) ins[p.id] = idle()
    tick(s, ins)
    if (d.stage !== 'race' || d.round <= previous) continue
    if (!['twist', 'results'].includes(s.phase)) continue
    previous = d.round
    sets.add(d.arena)
    const arrived = s.players.filter((p) => d.racers[p.id]?.done)
    if (arrived.length !== n) scored += arrived.length
    finished += arrived.length
    stages[d.arena] += arrived.length
  }
  expect(s.phase).toBe('results')
  expect(sets.size).toBe(3)
  const sum = s.players.reduce((m, p) => m + p.score, 0)
  expect(sum).toBe(scored)
  return {
    duration: Math.round(count / 30),
    scored,
    finished,
    stages,
    falls: s.players.reduce((m, p) => m + p.stat, 0),
    pieces: s.data.pieces.length,
  }
}
it('building changes the course, and unanimous finishes never earn points', () => {
  for (const n of [2, 3]) {
    const paired = [1, 9, 23].map((seed) => ({
      bare: heat(n, seed, false),
      built: heat(n, seed, true),
    }))
    console.log(n, 'runners with and without traps', paired)
    expect(paired.every(({ built }) => built.pieces > 0)).toBe(true)
    expect(
      paired.some(
        ({ built, bare }) =>
          built.falls !== bare.falls || built.finished !== bare.finished,
      ),
    ).toBe(true)
  }
}, 30000)

it('adaptive runners can finish all three courses with 36 pieces in the last heat', () => {
  const totals = [0, 0, 0]
  const finalRuns = []
  for (let seed = 1; seed <= 15; seed++) {
    const match = heat(3, seed, true)
    expect(match.pieces).toBe(36)
    match.stages.forEach((n, i) => (totals[i] += n))
    finalRuns.push(match.stages[2])
  }
  console.log(
    'Flags in 180 attempts per arena',
    totals,
    'Caldera by match',
    finalRuns,
  )
  expect(totals.every((n) => n > 0)).toBe(true)
}, 30000)
