import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { create } from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { Controller } from '../src/kit/wire'
import {
  progress,
  bookmark,
  trailKey,
  chapter,
  stretch,
  pace,
} from '../src/kit/checkpoints'

const s = create()
const memory = new Map<string, string>()
beforeEach(() => {
  memory.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => memory.get(k),
    setItem: (k: string, v: string) => memory.set(k, v),
  })
  Object.assign(s, create(), {
    game: 'Spin Cycle',
    round: 1,
    phase: 'play',
    data: { elapsed: 126.49 },
  })
})
afterEach(() => vi.unstubAllGlobals())

it('a fresh game cannot delete a save, a faster time replaces only that record', () => {
  expect(progress().next).toBe(1)
  s.round = 13
  bookmark(s)
  expect(progress().next).toBe(13)
  s.phase = 'twist'
  bookmark(s)
  expect(progress().next).toBe(14)
  expect(chapter(progress().next)).toBe(3)
  expect(stretch(progress().next)).toBe(2)
  s.round = 1
  bookmark(s)
  expect(progress().next).toBe(14)
  expect(pace(progress().records[12])).toBe('2m 06s')
  s.data.elapsed = 91
  bookmark(s)
  s.data.elapsed = 123
  bookmark(s)
  expect(progress().records[0]).toBe(91)
  expect(progress().records[12]).toBe(126.49)
  s.round = 24
  s.phase = 'results'
  s.winner = 'team'
  bookmark(s)
  expect(progress()).toMatchObject({ completed: true, next: 24 })
})

it('accepts only whole stretch numbers on the controller and only once', () => {
  const pad = new Controller()
  for (const bad of [NaN, 0, -1, 4.25, Infinity, 25, '6', {}, null]) {
    pad.write({ ...idle(), checkpoint: bad as number })
    expect(pad.read()?.checkpoint).toBeUndefined()
  }
  pad.write({ ...idle(), checkpoint: 17 })
  pad.write(idle())
  expect(pad.read()?.checkpoint).toBe(17)
  expect(pad.read()?.checkpoint).toBeUndefined()
})

it('recovers from corrupted and unavailable storage without stopping play', () => {
  for (const bad of ['null', '{', '{"next":25}', '{"next":"8"}']) {
    memory.set(trailKey, bad)
    expect(progress().next).toBe(1)
  }
  vi.stubGlobal('localStorage', {
    getItem() {
      throw Error('disabled')
    },
    setItem() {
      throw Error('full')
    },
  })
  s.phase = 'twist'
  expect(() => bookmark(s)).not.toThrow()
  expect(progress().next).toBe(1)
})
