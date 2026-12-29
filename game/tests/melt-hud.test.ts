import { it, expect, vi } from 'vitest'
import { add, create } from '../src/kit/rules'
import { hud } from '../src/games/meltdown/hud'
import { rules, type Match, waveSpeed } from '../src/games/meltdown/rules'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

function escort() {
  const s = create()
  Object.assign(s, { phase: 'play', game: 'Meltdown', round: 3 })
  for (let n = 0; n < 2; n++)
    add(s, 'p' + n, { name: 'Pal' + n, hat: n, animal: n })
  rules.start(s)
  const me = s.players[0],
    d = s.data as Match,
    c = d.crew[me.id]
  c.role = 1
  d.prep = 0
  d.moving = true
  me.x = d.truck.x - 2
  me.z = d.truck.z
  me.ground = true
  return { d, c, s, me, read: (device = 'touch') => hud(s, me, device, 0) }
}
it('separates early wave warnings from the moment to jump, and accounts for a shield expiring', () => {
  const { d, c, me, read } = escort()
  d.wave = me.z - 0.98 * waveSpeed
  expect(read()[2]).toContain('Get ready')
  d.wave = me.z - 0.44 * waveSpeed
  expect(read()[2]).toBe('Jump now!')
  expect(read('pad')[2]).toBe('A now!')
  expect(read('keys')[2]).toBe('Space now!')
  d.shield = 1
  expect(read()[2]).not.toContain('now!')
  d.shield = 0.1
  expect(read()[2]).toBe('Jump now!')
  me.ground = false
  expect(read()[2]).toContain('Above')
  c.crossed = true
  expect(read()[3]).not.toContain('wave in')
})
it('shows the delivery requirement and the road choice before departure', () => {
  const { d, c, s, read } = escort()
  d.prep = 3
  c.upgrade = 1
  c.vote = 1
  expect(read()[2]).toContain('Shortcut')
  c.vote = 0
  expect(read()[2]).toContain('Quiet road')
  d.prep = 0
  s.round = 1
  d.ticks = 440
  expect(read()[3]).toContain('One tub per stop')
  s.phase = 'warm'
  s.time = 3
  d.moving = false
  expect(read()[3]).toContain('Save five tubs, including the beach')
  d.saved = 7
  expect(read()[3]).toContain('7 cold tubs')
})
