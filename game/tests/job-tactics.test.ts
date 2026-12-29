import { expect, it } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { idle, type Input } from '../src/kit/types'
import { rules, type Job } from '../src/games/inside-job/rules'

const game = 'Inside Job'
register(game, rules)
function trial(size: number, seed: number, variant: string) {
  const s = create()
  for (let n = 0; n < size; n++)
    add(s, 'p' + n, { name: 'Player' + n, hat: n, animal: n })
  Object.assign(s, { game, phase: 'warm', time: 25, frame: seed })
  let busts = 0,
    haul = 0,
    big = 0,
    blackouts = 0,
    shadows = 0
  for (let j = 0; j < 22800 && s.phase !== 'results'; j++) {
    const d = s.data as Job,
      was = s.phase
    const input: Record<string, Input> = {}
    for (const [i, p] of s.players.entries()) {
      const a = (input[p.id] = was === 'play' ? rules.bot(s, p, i) : idle())
      if (was === 'warm') a.choice = 'skip'
      if (was === 'twist') a.choice = String(s.round % 2)
      if (was !== 'play') continue
      if (i === d.op) {
        if (variant === 'locked') a.action = false
        if (variant === 'bright') a.special = false
        if (a.special) blackouts++
      } else {
        if (variant === 'loud') a.special = false
        if (variant === 'quiet') a.special = !d.crew[i].sneak
        if (d.crew[i].sneak) shadows++
      }
    }
    tick(s, input)
    if (was === 'play' && s.phase !== 'play') {
      haul += d.bank
      busts += d.crew.reduce((n, m) => n + m.busts, 0)
      big += d.loot.filter((l) => l.big && l.banked).length
    }
  }
  expect(s.phase).toBe('results')
  return [
    s.players[0].rounds,
    haul,
    busts,
    big,
    blackouts,
    Math.round(shadows / 30),
  ]
}
it('changes one part of a practiced route to compare the costs of waiting, sprinting and cutting the power', () => {
  for (const size of [2, 3]) {
    const rows: Record<string, number[][]> = {}
    for (const tactic of ['crew', 'locked', 'bright', 'loud', 'quiet']) {
      rows[tactic] = [0, 71, 421].map((seed) => trial(size, seed, tactic))
    }
    console.log(
      size,
      'crew, jobs / bank / catches / large prizes left banked / cuts / sneak sec',
      JSON.stringify(rows),
    )
    expect(rows.locked.every((r) => r[0] === 0)).toBe(true)
    expect(rows.crew.some((r) => r[1] > 0)).toBe(true)
  }
}, 60000)
