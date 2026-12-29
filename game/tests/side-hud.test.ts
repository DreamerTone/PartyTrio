import { it, expect, vi } from 'vitest'
import { create, add } from '../src/kit/rules'
import { rules, type Market } from '../src/games/side-hustle/rules'
import { hud } from '../src/games/side-hustle/hud'
vi.mock('../src/kit/menu', () => ({ escape: (txt: string) => txt }))

it('shows a trick only for an affordable target, then points the owner to clear it', () => {
  const s = create()
  Object.assign(s, { phase: 'play', round: 4, game: 'Side Hustle' })
  for (const n of ['Pat', 'Jo', 'Sam'])
    add(s, n, { name: n, animal: 1, hat: 1 })
  rules.start(s)
  const d = s.data as Market,
    [p, q] = s.players,
    [a, b] = d.stands
  Object.assign(p, { x: b.x + 3.5, z: 7 })
  const read = () => hud(s, p, 'touch', 0)
  expect(read()[0]).toBe('')
  expect(read()[2]).toContain('Need $6')
  p.score = 6
  expect(read()[0]).toBe('Trick')
  expect(read()[2]).toContain('Salt')
  b.trouble = 3
  expect(read()[0]).toBe('')
  expect(read()[2]).toContain('already hit')
  Object.assign(q, { x: p.x, z: p.z })
  const other = hud(s, q, 'pad', 0)
  expect(other[0]).toBe('Clear')
  expect(other[2]).toContain('X')
  expect(other[3]).toContain('Salt stops cooking')
  a.used = true
  expect(read()[2]).toContain('One trick')
})
it('separates the last sale from a current event and shows budget mismatches', () => {
  const s = create()
  Object.assign(s, { phase: 'play', round: 3, game: 'Side Hustle' })
  for (const n of ['Pat', 'Bo']) add(s, n, { name: n, animal: 1, hat: 1 })
  rules.start(s)
  const d = s.data as Market,
    [a] = d.stands
  const read = () => hud(s, s.players[0], 'touch', 0)[3]
  d.guests[0].target = 0
  a.price = 6
  a.note = 'Pop +$3'
  expect(read()).toContain('Last • Pop +$3')
  expect(read()).toContain('One-coin shopper')
  a.price = 3
  expect(read()).toContain('Waiting for ice pops')
  a.stock[0] = 2
  expect(read()).toContain('Sales happen at the bell')
})
