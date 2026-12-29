import { it, expect, vi } from 'vitest'
import { add, create } from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { hud } from '../src/games/nest-egg/hud'
import { rules, type Match } from '../src/games/nest-egg/rules'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('points to gold after finishing a bridge, including on the last life', () => {
  const s = create()
  Object.assign(s, { phase: 'play', round: 1, game: 'Nest Egg' })
  for (let n = 0; n < 2; n++)
    add(s, 'p' + n, { name: 'Pal' + n, animal: n, hat: n })
  rules.start(s)
  const me = s.players[0],
    d = s.data as Match,
    c = d.crew[me.id]
  c.egg = 0
  expect(hud(s, me, 'touch', 0, me)[2]).toContain('Hold Bridge')
  const spawn = { ...me }
  for (let i = 0; i < 75; i++)
    rules.step(s, { p0: { ...idle(), z: -1, held: true }, p1: idle() })
  expect(d.blocks).toHaveLength(5)
  Object.assign(me, spawn)
  expect(hud(s, me, 'touch', 0, me)[2]).toContain('Gold island')
  d.blocks.pop()
  expect(hud(s, me, 'touch', 0, me)[2]).toContain('Twigs')
  c.twigs = 1
  expect(hud(s, me, 'touch', 0, me)[2]).toContain('Hold Bridge')
  c.twigs = 0
  s.twist = 1
  expect(hud(s, me, 'touch', 0, me)[2]).toContain('Hold Bridge')
})
it('teaches the look control and price, then avoids repeating the winner', () => {
  const s = create()
  Object.assign(s, { phase: 'warm', game: 'Nest Egg', news: 'Nest Egg' })
  for (let n = 0; n < 2; n++)
    add(s, 'p' + n, { name: 'Pal' + n, animal: n, hat: n })
  rules.start(s)
  const me = s.players[0],
    read = () => hud(s, me, 'touch', 0, me)[3]
  expect(read()).toContain('Drag right side')
  rules.step(s, { p0: { ...idle(), action: true }, p1: idle() })
  s.time = 20
  expect(read()).toContain('One twig per block')
  s.phase = 'play'
  s.round = 1
  s.data.finished = true
  s.data.reason = s.news = 'Pal0 +3'
  expect(read().split('Pal0 +3')).toHaveLength(2)
})
