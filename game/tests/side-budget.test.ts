import * as T from 'three'
import { it, expect, vi } from 'vitest'
import { add, create } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { count } from './mesh-budget'
import { rules, type Market } from '../src/games/side-hustle/rules'
import { make } from '../src/games/side-hustle/view'
vi.mock('../src/kit/menu', () => ({ escape: (x: string) => x }))
it('fits a full festival rush, expanded trays, cooks and three simultaneous tricks on phone', () => {
  const s = create(),
    scene = new T.Scene()
  for (let n = 0; n < 3; n++) {
    const profile = { name: 'Seller' + n, animal: 2, hat: 3 }
    add(s, 'p' + n, profile)
    scene.add(critter(profile, n, true).group)
  }
  const view = make(scene)
  for (const round of [2, 5, 9]) {
    Object.assign(s, { game: 'Side Hustle', phase: 'play', round, twist: 4 })
    rules.start(s)
    const d = s.data as Market
    for (const h of d.stands)
      Object.assign(h, {
        stock: [12, 12],
        trouble: 9,
        call: 2.75,
        noteTime: 1.73,
        note: 'Pop +$6',
        helper: true,
        trays: true,
        price: 6,
      })
    d.guests = Array.from({ length: 12 }, (_, id) => ({
      id,
      x: -11 + id * 2,
      z: -4,
      vx: 1,
      food: 1,
      rich: true,
      slot: -1,
      target: -1,
      wait: 0,
      age: 2,
    }))
    const me = s.players[0]
    me.x = d.stands[0].x - 2
    me.z = 4.3
    let calls = 0,
      triangles = 0
    for (let t = 0; t < 24; t++) {
      s.time = 51 - t * 2
      view.update(t / 3, s, me, 'touch', 0.32 * t)
      const c = count(scene)
      triangles = Math.max(triangles, c.triangles)
      calls = Math.max(calls, c.calls)
    }
    console.log(
      'Market',
      d.arena,
      '12 rich shoppers and three full carts incl shadows',
      { calls, triangles },
    )
    expect(calls).toBeLessThan(150)
    expect(triangles).toBeLessThan(150000)
  }
})
