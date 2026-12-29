import { it, expect, vi } from 'vitest'
import { create, add } from '../src/kit/rules'
import { rules } from '../src/games/deep-trouble/rules'
import { hud } from '../src/games/deep-trouble/hud'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('shows the number saved, the shortfall, and what to do next', () => {
  const s = create()
  for (let i = 0; i < 3; i++)
    add(s, 'p' + i, { name: 'Runner' + i, animal: 1, hat: i })
  Object.assign(s, { phase: 'play', game: 'Deep Trouble', round: 4 })
  rules.start(s)
  Object.assign(s.data, {
    bank: 35,
    summary: 'Short by 1 gem! · 35/36 banked',
    alarm: true,
  })
  s.time = 1.7
  s.data.miners[0].safe = s.data.miners[2].safe = true
  const [a, b, tip, banner] = hud(s, s.players[0], 'touch')
  expect(a + b).toBe('')
  expect(tip).toContain('Vote together')
  expect(banner).toContain('2 / 3 escaped')
  expect(banner).toContain('Next 2s')
  expect(banner.match(/Short by 1 gem!/g)).toHaveLength(1)
})
it('gives an escape cue at the alarm, with the right button when the player is still down', () => {
  const s = create()
  add(s, 'a', { name: 'Rope', animal: 0, hat: 0 })
  add(s, 'b', { name: 'Gold', animal: 0, hat: 2 })
  Object.assign(s, { phase: 'play', game: 'Deep Trouble', round: 5 })
  rules.start(s)
  const p = s.players[0]
  s.data.miners[0].dug = 2
  s.time = 18
  expect(hud(s, p, 'keys')[2]).toContain('Stay above ground')
  s.data.alarm = true
  s.time = 12.5
  p.x = s.data.rope
  p.y = s.data.cart = -4
  for (const [device, text] of [
    ['keys', 'W'],
    ['pad', 'Left stick up'],
    ['touch', 'Stick up'],
  ]) {
    expect(hud(s, p, device)[2]).toContain(text + ' to climb')
  }
})

it('shows a clear number of successful digs and a safe option once the team has enough', () => {
  const s = create()
  add(s, 'p0', { name: 'Rope', hat: 0, animal: 0 })
  add(s, 'p1', { name: 'Gold', hat: 0, animal: 1 })
  Object.assign(s, { game: 'Deep Trouble', phase: 'play', round: 8 })
  rules.start(s)
  s.players[0].rounds = 6
  s.data.bank = s.data.quota
  const [, , tip, banner] = hud(s, s.players[0], 'touch')
  expect(tip).toContain('Stay safe')
  expect(banner).toContain('6 saved')
  expect(banner).not.toContain('6/5')
})
