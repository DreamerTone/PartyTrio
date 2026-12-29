import { it, expect } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { rules, type Match } from '../src/games/fishy-business/rules'
register('Fishy Business', rules)

// Benchmark real inspections against the expected success of opening
// one of the same delivered boxes at random. No help from a hidden flag.
it('observing tells improves on blind guesses', () => {
  let catches = 0,
    blind = 0,
    trials = 0,
    inspected = 0
  for (let seed = 0; seed < 30; seed++) {
    const s = create()
    s.game = 'Fishy Business'
    s.phase = 'warm'
    s.frame = seed * 79
    s.time = 25
    for (let n = 0; n < 2 + (seed % 2); n++)
      add(s, 'guest' + n, { name: 'sailor' + n, animal: n, hat: 0 })
    const seen = new Map<string, Set<number>>()
    let previous = 0
    for (let k = 0; k < 24000 && String(s.phase) !== 'results'; k++) {
      tick(s, {})
      const d = s.data as Match
      if (d.stage !== 'reveal' || previous === s.round) continue
      previous = s.round
      if (!seen.has(d.inspector)) seen.set(d.inspector, new Set())
      seen.get(d.inspector)!.add(d.arena)
      const cargo = d.crates.filter((c) => c.loaded)
      if (d.opened >= 0) inspected++
      const illegal = cargo.filter((c) => c.banned).length
      if (!illegal || illegal === cargo.length) continue
      trials++
      blind += illegal / cargo.length
      if (d.opened >= 0 && d.crates[d.opened].banned) catches++
    }
    expect(s.phase).toBe('results')
    if (s.players.length === 3)
      expect([...seen.values()].every((set) => set.size === 3)).toBe(true)
  }
  console.log('Inspector evidence', { inspected, trials, catches, blind })
  expect(trials).toBeGreaterThan(50)
  expect(catches).toBeGreaterThan(blind)
}, 30000)
