import { it, expect } from 'vitest'
import * as T from 'three'
import { add, create } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { rules, type Match } from '../src/games/nest-egg/rules'
import { arenas } from '../src/games/nest-egg/arenas'
import { playfield } from '../src/games/nest-egg/playfield'
import { count } from './mesh-budget'
it('keeps a full set of bridges, eggs, helmets and hammers in budget on every island', () => {
  const scene = new T.Scene(),
    s = create()
  const actors = Array.from({ length: 3 }, (_, i) => {
    const profile = { name: 'Bird' + i, animal: 2, hat: 3 }
    add(s, 'p' + i, profile)
    const avatar = critter(profile, i, true)
    scene.add(avatar.group)
    return avatar
  })
  s.game = 'Nest Egg'
  const sky = arenas(scene),
    draw = playfield(scene),
    me = s.players[0]
  const grips = actors.map((a) => a.rightHand)
  let triangles = 0,
    calls = 0
  for (const round of [0, 1, 2, 3]) {
    s.phase = round ? 'play' : 'warm'
    s.round = round
    rules.start(s)
    const d = s.data as Match
    for (const [i, p] of s.players.entries()) {
      const c = d.crew[p.id]
      Object.assign(c, {
        swing: 0.17,
        gear: i > 0,
        hit: 0.44,
        shield: 1.33,
        armour: 4,
        crack: 0.27,
      })
      const h = d.homes[i]
      h.spring = 0.42
      for (let n = 0; n < 5; n++) {
        const r = 4 + (n + 0.5) * 1.8
        d.blocks.push({
          x: Math.sin(h.angle) * r,
          y: 0,
          z: Math.cos(h.angle) * r,
          owner: p.id,
          angle: h.angle,
          index: n,
          lane: i,
          depth: 1.8,
          w: 2.6,
          life: 1,
        })
      }
    }
    for (let step = 0; step < 36; step++) {
      d.ticks = step * 5
      d.warning = step < 18
      d.wind = d.warning ? 0 : 2.6
      if (step === 22) for (const c of Object.values(d.crew)) c.egg = 0
      sky(step / 8, s, me)
      draw(
        step / 8,
        s,
        me,
        actors.map((a) => a.group.position),
        grips,
      )
      const totals = count(scene)
      calls = Math.max(calls, totals.calls)
      triangles = Math.max(triangles, totals.triangles)
    }
  }
  console.log(
    'Full Nest Egg stress, includes offscreen models and all shadow casters',
    { calls, triangles },
  )
  // Leave room for a targeting circle and a placement preview.
  expect(calls + 2).toBeLessThan(150)
  expect(triangles + 800).toBeLessThan(150000)
})
