import { it, expect } from 'vitest'
import * as T from 'three'
import { add, create } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { battle } from '../src/games/pillow-fort/battle'
import { quilts } from '../src/games/pillow-fort/quilts'
import { night } from '../src/games/pillow-fort/night'
import { rules, aim, type Match } from '../src/games/pillow-fort/rules'
import { count } from './mesh-budget'

it('keeps nine walls and the busiest possible pillow fight within the phone budget', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const s = create()
  for (let i = 0; i < 3; i++) {
    const profile = { name: 'Test', animal: 2, hat: 3 }
    add(s, 'p' + i, profile)
    scene.add(critter(profile, i, true).group)
  }
  const draw = quilts(scene),
    paint = battle(scene),
    light = night(scene)
  s.phase = 'play'
  s.round = 2
  s.twist = 4
  rules.start(s)
  const d = s.data as Match,
    me = s.players[0]
  const pos = s.players.map((q) => new T.Vector3(q.x, q.y, q.z))
  camera.position.set(0, 6, 15)
  for (const [i, p] of s.players.entries()) {
    d.crew[p.id].hit = 0.25
    d.crew[p.id].shield = 1
    for (let j = 0; j < 3; j++) {
      d.blocks.push({
        owner: p.id,
        x: -6 + 6 * i,
        y: 0,
        z: -7 + j * 3.5,
        angle: 0,
        w: 3.6,
        h: 2.3,
        depth: 0.9,
        ramp: false,
        hp: 1,
        life: 5,
      })
    }
    for (let j = 0; j < 2; j++) {
      const a = aim(s, p)
      a.sock = j === 0
      d.shots.push(a)
      d.bursts.push({
        owner: p.id,
        x: p.x,
        y: 1,
        z: p.z,
        life: 0.3,
        sock: true,
      })
    }
  }
  d.dark = true
  d.radius = 6
  light(5, d)
  draw(s, me)
  paint(5, s, me, pos, 0)
  scene.onBeforeRender(
    {} as T.WebGLRenderer,
    scene,
    camera,
    {} as T.BufferGeometry,
    {} as T.Material,
    {} as T.Group,
  )
  const load = count(scene)
  // Include a further 26,000 triangles and 30 calls for the room itself.
  const triangles = load.triangles + 26000,
    calls = load.calls + 30
  console.log('Pillow stress including room allowance', { triangles, calls })
  expect(triangles).toBeLessThan(150000)
  expect(calls).toBeLessThan(150)
})
