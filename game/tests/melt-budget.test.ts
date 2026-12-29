import { it, expect } from 'vitest'
import * as T from 'three'
import { critter } from '../src/kit/art'
import { create, add } from '../src/kit/rules'
import { van } from '../src/games/meltdown/van'
import { arenas } from '../src/games/meltdown/arenas'
import { swarm } from '../src/games/meltdown/swarm'
import { tools, circle } from '../src/games/meltdown/kit'
import { rules, type Match, type Enemy } from '../src/games/meltdown/rules'
import { count } from './mesh-budget'

it('keeps the beach boss, beam, melting waves and a frozen swarm in phone budget', () => {
  const scene = new T.Scene()
  const s = create()
  const birds = Array.from({ length: 3 }, (_, i) => {
    const profile = { name: 'Sun', animal: 2, hat: 3 }
    add(s, 'p' + i, profile)
    const a = critter(profile, i, true)
    scene.add(a.group)
    return a
  })
  const hands = birds.map((a) => a.rightHand),
    positions = birds.map((a) => a.group.position)
  const draw = arenas(scene),
    serve = van(scene),
    power = tools(scene),
    rush = swarm(scene),
    ring = circle(scene)
  let calls = 0,
    triangles = 0
  for (const round of [2, 5, 9]) {
    s.game = 'Meltdown'
    s.phase = 'play'
    s.round = round
    rules.start(s)
    const d = s.data as Match
    for (let step = 0; step < 40; step++) {
      if (step === 1) {
        d.prep = 0
        d.moving = true
        d.wave = 0
        d.shield = 1
        d.charge = 0.32
        d.beam = 0.5
        for (let j = 0; j < 10; j++) {
          const e: Enemy = {
            x: 0,
            y: 1,
            z: j,
            hp: 10,
            max: 10,
            boss: j === 0,
            brute: j > 0,
            id: j,
            hit: 0.12,
            slow: 1,
            frozen: 2,
            shoved: 0.2,
            vx: 0,
            vz: 0,
          }
          d.enemies.push(e)
          if (j < 9)
            d.shots.push({
              from: { x: 1, y: 1, z: 0 },
              to: { x: 3, y: 2, z: 10 },
              role: j % 3,
              power: true,
              life: 0.13,
            })
        }
        s.players.forEach((p, i) => {
          const c = d.crew[p.id]
          Object.assign(c, { role: i, stun: 0.2, swing: 0.22, cast: 0.21 })
        })
      }
      const t = step / 15
      draw(t, s, s.players[0])
      serve(t, d, false)
      power(t, s, positions, hands)
      rush(t, d, 0)
      ring(t, d, s.players[0])
      const c = count(scene)
      calls = Math.max(calls, c.calls)
      triangles = Math.max(triangles, c.triangles)
    }
  }
  console.log('Meltdown stress including off-camera props and shadow passes', {
    calls,
    triangles,
  })
  expect(calls).toBeLessThan(150)
  expect(triangles).toBeLessThan(150000)
})
