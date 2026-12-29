import { expect, it } from 'vitest'
import {
  botSketch,
  decode,
  encode,
  type Stroke,
} from '../src/games/pass-the-smudge/sketch'
import { Controller } from '../src/kit/wire'
import { idle } from '../src/kit/types'
it('serializes pressure, brush lifts and color across two sampling clocks', () => {
  const ctl = new Controller()
  const lines: Stroke[] = [
    {
      color: 1,
      dots: [
        [1, 0, 0],
        [190, 191, 7],
      ],
    },
    { color: 3, dots: [[120, 61, 4]] },
  ]
  const ink = encode(lines)
  ctl.write({ ...idle(), ink }, 1)
  ctl.write(idle(), 2)
  const saved = ctl.read(3)!.ink
  expect(saved).toBe(ink)
  expect(decode(saved)[0]).toEqual(lines[0])
  expect(decode(saved)[1].color).toBe(3)
  expect(encode(decode(saved))).toBe(ink)
  ctl.write({ ...idle(), ink: '' }, 4)
  expect(ctl.read(5)?.ink).toBe('')
  ctl.write({ ...idle(), ink: '<b>' }, 6)
  expect(ctl.read(7)?.ink).toBeUndefined()
})
it('artists draw different characters and reinterpret a copy without leaking its prompt', () => {
  const subjects = [
    'cat',
    'bird',
    'fish',
    'frog',
    'crab',
    'ice cream',
    'snail',
    'rocket',
    'pizza',
    'ghost',
    'cactus',
    'whale',
  ]
  const art = subjects.map((s) => botSketch(s, '', 0, 2, 1))
  expect(new Set(art).size).toBe(subjects.length)
  for (const ink of art) {
    expect(ink.length).toBeLessThan(2400)
    expect(decode(ink).length).toBeGreaterThan(2)
    const redrawn = botSketch('ghost', ink, 1, 1, 1)
    expect(redrawn).toBe(botSketch('fish', ink, 1, 1, 1))
    expect(redrawn).not.toBe(ink)
  }
})
