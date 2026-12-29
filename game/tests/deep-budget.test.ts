import * as T from 'three'
import { it, expect, vi } from 'vitest'
import { create, add } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { make, rules } from '../src/games/deep-trouble/view'
import type { Mine } from '../src/games/deep-trouble/rules'
import { count } from './mesh-budget'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('counts the full ore field, debris, cart and shadows at each site', () => {
  const scene = new T.Scene(),
    s = create()
  const hands = []
  for (let n = 0; n < 3; n++) {
    const profile = { name: 'Coal', animal: 2, hat: 3 }
    add(s, 'p' + n, profile)
    const actor = critter(profile, n, true)
    scene.add(actor.group)
    hands.push(actor.rightHand)
  }
  const view = make(scene)
  view.hands!(hands)
  for (let k = 0; k < 3; k++) {
    Object.assign(s, {
      game: 'Deep Trouble',
      round: 1 + 3 * k,
      phase: 'play',
      twist: 3,
    })
    rules.start(s)
    const d = s.data as Mine
    d.miners.forEach((a, i) => Object.assign(a, { target: i, progress: 0.68 }))
    let calls = 0,
      triangles = 0
    for (let j = 0; j < 18; j++) {
      if (j === 3) d.cells.fill(6)
      if (j === 4) {
        d.cart = -20
        for (let r = 0; r < 10; r++) d.cells[r * 15 + 7] = 0
      }
      const info = view.update(0.09 * j, s, s.players[0], 'touch', 0)
      expect(info[3]).toContain('0/' + d.quota)
      const c = count(scene)
      calls = Math.max(calls, c.calls)
      triangles = Math.max(triangles, c.triangles)
    }
    console.log(
      'Mine including full gold layer, three miners, all shadows',
      k,
      calls,
      triangles,
    )
    expect(calls).toBeLessThan(150)
    expect(triangles).toBeLessThan(150000)
  }
})

it('waits for the first warm-up snapshot before looking for any miners', () => {
  const scene = new T.Scene(),
    s = create()
  add(s, 'p0', { name: 'Miner', hat: 0, animal: 0 })
  Object.assign(s, { game: 'Deep Trouble', phase: 'warm', time: 25 })
  const view = make(scene),
    p = s.players[0]
  expect(view.observe!(s, p)).toBeUndefined()
  expect(view.visible!(s, p, p)).toBe(false)
  expect(view.update(0, s, p, 'touch', 0)[2]).toBe('Get ready')
  rules.start(s)
  expect(view.visible!(s, p, p)).toBe(true)
  expect(view.update(0.1, s, p, 'touch', 0)[0]).toBe('Dig')
})
