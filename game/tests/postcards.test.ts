import { expect, it } from 'vitest'
import { create, register, add, tick } from '../src/kit/rules'
import { rules, type Match } from '../src/games/pass-the-smudge/rules'
import { decode } from '../src/games/pass-the-smudge/sketch'
register('Pass the Smudge', rules)
it.each([2, 3])(
  'simulates %i artists and checks each guess and replay',
  (n) => {
    const s = create()
    for (let i = 0; i < n; i++)
      add(s, 'p' + i, { name: 'Artist ' + i, animal: i, hat: i })
    s.game = 'Pass the Smudge'
    s.time = 25
    s.phase = 'warm'
    let elapsed = 0
    const seen = new Set<number>()
    for (; elapsed < 24000 && String(s.phase) !== 'results'; elapsed++) {
      tick(s, {})
      const d = s.data as Match
      if (d.stage === 'guess' && s.time === 14) {
        for (const [i, chain] of d.chains.entries()) {
          expect(chain).toHaveLength(6)
          expect(chain.every((ink) => decode(ink).length > 0)).toBe(true)
          expect(d.authors[i]).not.toBe(i)
        }
        d.effects.slice(1).forEach((x) => seen.add(x))
      }
    }
    expect(s.phase).toBe('results')
    expect(seen.size).toBe(8)
    console.log(
      n,
      'artists',
      Math.round(elapsed / 30),
      'seconds',
      JSON.stringify(s.data).length,
      'bytes',
    )
    expect(s.players.every((p) => !p.wins && !p.rounds)).toBe(true)
  },
)
