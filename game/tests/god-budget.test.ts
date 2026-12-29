import * as T from 'three'
import { it, expect, vi } from 'vitest'
import { create, add } from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { critter } from '../src/kit/art'
import { make, rules } from '../src/games/petty-gods/view'
import { pos, index, type Planet } from '../src/games/petty-gods/rules'
import { plant, onMap } from '../src/games/petty-gods/sphere'
import { count } from './mesh-budget'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('keeps the navigation ring on all 216 tiles even over the seam and polar rows', () => {
  for (let i = 0; i < 216; i++) {
    const { x, z } = pos(i)
    const pose = plant(x, z, 2.5, 1, -0.4, 0.15)
    const resolved = onMap(pose.position)
    expect(index(resolved)).toBe(i)
    expect(resolved.y).toBeCloseTo(2.5)
    expect(resolved.z).toBeCloseTo(z)
  }
})
it('fits the entire sphere, crowded fields, full herd, frogs, busy weather and even off-camera shadows', () => {
  const s = create(),
    scene = new T.Scene()
  const actors = [0, 1, 2].map((n) => {
    const profile = { name: 'Planet', animal: 2, hat: 3 }
    add(s, 'p' + n, profile)
    const a = critter(profile, n, true)
    scene.add(a.group)
    return a.group
  })
  const view = make(scene)
  for (let k = 0; k < 3; k++) {
    Object.assign(s, {
      phase: 'play',
      game: 'Petty Gods',
      twist: 5,
      round: 1 + 3 * k,
      data: {},
    })
    rules.start(s)
    const d = s.data as Planet
    d.tribes.forEach((t, i) => {
      t.people = Array.from({ length: 7 }, (_, j) => ({
        x: j + i * 20,
        z: 0,
        to: t.home,
        job: 'build',
      }))
      for (let j = 0; j < 3; j++)
        d.frogs.push({
          owner: i,
          from: t.home + j,
          to: t.home + j + 1,
          age: 12,
          hops: 3,
        })
    })
    for (let j = 0; j < 9; j++)
      d.drops.push({ at: 96 + j, age: j * 3, power: j % 6, owner: j % 3 })
    const base = JSON.stringify(d.tiles)
    const costs = []
    for (let variant = 0; variant < 4; variant++) {
      d.tiles = JSON.parse(base)
      let herd = 0
      for (const [i, a] of d.tiles.entries()) {
        if (!a.land) {
          if (variant === 1) a.ice = 590
          else if (variant !== 3) a.bridge = true
          continue
        }
        delete a.tree
        if (herd++ < 24) {
          a.farm = 3
          a.cow = 1
          delete a.house
        } else if (variant === 2) {
          a.farm = 3
          delete a.house
        } else {
          a.house = i % 3
          delete a.farm
        }
        if (variant === 0) a.fire = 144
        else a.wet = 90
      }
      let calls = 0,
        triangles = 0
      for (let j = 0; j < 8; j++) {
        const me = s.players[0]
        me.x = j * 7.5
        me.z = j % 2 ? 0 : -5
        view.ride!(s, me, idle(), 0.11, actors)
        view.arrange!(
          s,
          me,
          actors.map((a) => a.position),
        )
        const h = view.update(j * 0.4, s, me, 'touch', 0)
        expect(h[3]).toContain('pg-power')
        const c = count(scene)
        calls = Math.max(calls, c.calls)
        triangles = Math.max(triangles, c.triangles)
      }
      costs.push([calls, triangles])
    }
    console.log(
      'Biome',
      k,
      'burning towns and bridges / ice-covered / full crops / wet towns',
      costs,
    )
    expect(Math.max(...costs.map((v) => v[1]))).toBeLessThan(150000)
    expect(Math.max(...costs.map((v) => v[0]))).toBeLessThan(150)
  }
}, 30000)
