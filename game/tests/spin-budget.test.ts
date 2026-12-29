import * as T from 'three'
import { it, expect, vi } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { make, rules } from '../src/games/spin-cycle/view'
import type { Spin } from '../src/games/spin-cycle/rules'
import { count } from './mesh-budget'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))
const game = 'Spin Cycle'
register(game, rules)
it('counts all 240 encounters, including both zips, every cast, three shields and shadows', () => {
  const s = create(),
    scene = new T.Scene()
  const hands = [0, 1, 2].map((i) => {
    const profile = { name: 'Sock', animal: 2, hat: 3 }
    add(s, 'p' + i, profile)
    const a = critter(profile, i, true)
    scene.add(a.group)
    return a.rightHand
  })
  const view = make(scene)
  const maxima = Array.from({ length: 4 }, () => ({
    triangles: 0,
    calls: 0,
    encounters: 0,
  }))
  let last = ''
  Object.assign(s, { game, phase: 'warm', time: 25 })
  for (let f = 0; f < 30 * 4700 && s.phase !== 'results'; f++) {
    tick(s, {})
    if (s.phase !== 'play') continue
    const d = s.data as Spin,
      key = s.round + '/' + d.beat
    if (last === key) continue
    last = key
    const item = maxima[d.chapter]
    item.encounters++
    for (const mode of [0, 1, 2]) {
      const snap = structuredClone(s)
      const sd = snap.data as Spin
      if (mode) {
        for (const r of sd.riders)
          Object.assign(r, {
            shield: 1,
            cast: 0.5,
            dash: 0.2,
            carry: mode === 2,
            hit: 0.2,
          })
        sd.surge.active = true
        sd.surge.phase = 0.95
        if (mode === 2) sd.pads.forEach((p) => (p.on = true))
      }
      view.hands!(hands)
      view.update(f / 30 + mode, snap, snap.players[0], 'touch', 0)
      const { triangles, calls } = count(scene)
      item.triangles = Math.max(item.triangles, triangles)
      item.calls = Math.max(item.calls, calls)
    }
  }
  console.log(
    'Chapter peak with all off-camera objects and every shadow caster',
    maxima,
  )
  for (const m of maxima) {
    expect(m.encounters).toBe(60)
    expect(m.triangles).toBeLessThan(150000)
    expect(m.calls).toBeLessThan(150)
  }
}, 45000)
