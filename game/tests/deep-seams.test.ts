import { it, expect } from 'vitest'
import { register, create, tick, add } from '../src/kit/rules'
import { idle } from '../src/kit/types'
import {
  rules,
  type Mine,
  atCart,
  onRope,
} from '../src/games/deep-trouble/rules'

register('Deep Trouble', rules)
function expedition(n: number, seed: number, policy: string) {
  const s = create()
  for (let i = 0; i < n; i++)
    add(s, 'p' + i, { name: 'Player ' + i, animal: i, hat: i })
  Object.assign(s, {
    game: 'Deep Trouble',
    phase: 'warm',
    time: 0.01,
    frame: seed,
  })
  const p = s.players[0]
  const tally = { team: 0, earned: 0, gold: 0, losses: 0, returned: 0, dug: 0 }
  let dir = 0
  for (let i = 0; i < 21000; i++) {
    const d = s.data as Mine,
      m = d.miners?.[0]
    if (s.phase === 'results') break
    const a = idle()
    if (s.phase === 'play' && m && !m.lost && !m.safe) {
      const near = onRope(d, p),
        load = m.bag + m.gold
      const ascending = d.alarm || s.time < (policy === 'late' ? 12 : 21)
      if (policy === 'crew') Object.assign(a, rules.bot(s, p, 0))
      else if (ascending) {
        if (!near) a.special = !(s.frame % 9)
        else a.z = -1
        a.jump = !!p.ground && !near
      } else {
        const shift = policy === 'drift' && p.y < -5 && p.y > -16
        if (shift && p.x >= 8) dir = -1
        if (shift && p.x <= -8) dir = 1
        const bank = policy === 'cart' || policy === 'late'
        if (bank && m.bag > 0 && (load >= 4 || atCart(d, p)))
          a.special = s.frame % 6 === 0
        a.action = a.held = true
        if (shift) a.x = dir || 1
      }
    }
    const prev = s.phase
    tick(s, { p0: a })
    if (prev === 'play' && s.phase !== 'play') {
      tally.earned += d.bank
      tally.losses += Number(m.lost)
      tally.returned += Number(m.safe)
    }
  }
  expect(s.phase).toBe('results')
  tally.team = p.rounds
  tally.gold = p.score
  tally.dug = p.stat
  return tally
}
it('compares when to leave and where to cash out with one or two partners', () => {
  for (const n of [2, 3]) {
    const totals: Record<string, number[][]> = {}
    for (const policy of ['straight', 'drift', 'cart', 'late', 'crew']) {
      totals[policy] = [0, 43, 109].map((seed) =>
        Object.values(expedition(n, seed, policy)),
      )
    }
    console.log(
      'Miners, rounds / team bank / gold / burns / rescued / dug',
      n,
      JSON.stringify(totals),
    )
    expect(totals.straight).not.toEqual(totals.cart)
    expect(totals.crew).not.toEqual(totals.drift)
  }
})
