import { it, expect, vi } from 'vitest'
import { add, create } from '../src/kit/rules'
import { hud } from '../src/games/pillow-fort/hud'
import { rules } from '../src/games/pillow-fort/rules'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('shows positive shield time, reload and build timers right up to expiry', () => {
  const s = create()
  Object.assign(s, { phase: 'play', round: 1, game: 'Pillow Fort' })
  for (let n = 0; n < 2; n++)
    add(s, 'p' + n, { name: 'Pal' + n, animal: n, hat: n })
  rules.start(s)
  const me = s.players[0],
    c = s.data.crew[me.id]
  c.shield = c.build = me.cool = 1 / 30
  const [, , tip, display] = hud(s, me, 'touch', 0, me)
  expect(tip).toBe('Protected for 0.1s')
  expect(display.match(/0[.]1s/g)).toHaveLength(2)
  c.shield = c.build = me.cool = 0
  const [, , after, ready] = hud(s, me, 'touch', 0, me)
  expect(after).not.toContain('Protected')
  expect(ready).not.toContain('0.0s')
})
