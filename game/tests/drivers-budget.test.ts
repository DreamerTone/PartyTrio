import * as T from 'three'
import { it, expect } from 'vitest'
import { critter } from '../src/kit/art'
import { create, add } from '../src/kit/rules'
import { arenas } from '../src/games/backseat-drivers/arenas'
import { street } from '../src/games/backseat-drivers/street'
import { decorate } from '../src/games/backseat-drivers/van'
import { rules, road, type Match } from '../src/games/backseat-drivers/rules'

// Upper bound for an arbitrary chase camera. Count everything submitted,
// even behind the camera, then add a second pass for every shadow caster.
function count(scene: T.Scene) {
  let triangles = 0,
    calls = 0
  scene.traverseVisible((child) => {
    if (!(child instanceof T.Mesh)) return
    const g = child.geometry
    const elements = Math.min(
      g.index?.count ?? g.attributes.position.count,
      g.drawRange.count,
    )
    const passes = child.castShadow ? 2 : 1
    calls += passes
    triangles +=
      ((passes * elements) / 3) *
      (child instanceof T.InstancedMesh ? child.count : 1)
  })
  return { triangles, calls }
}

it('stays inside the rendering budget around every bend with horn, grab and boost together', () => {
  const scene = new T.Scene(),
    van = new T.Group()
  scene.add(van, new T.DirectionalLight())
  const s = create()
  for (let n = 0; n < 3; n++) {
    const profile = { animal: 3, hat: 3, name: 'Test' }
    add(s, 'p' + n, profile)
    scene.add(critter(profile, n, n === 0).group)
  }
  const paint = arenas(scene),
    route = street(scene),
    pickup = decorate(van)
  let calls = 0,
    triangles = 0,
    samples = 0
  for (let r = 1; r <= 9; r++) {
    s.phase = 'play'
    s.round = r
    rules.start(s)
    const d = s.data as Match
    d.boost = 1
    d.horn = 0.44
    d.grab = 0.32
    d.speed = 17
    for (let m = 0; m <= 720; m += 3) {
      d.ticks = m * 2
      d.progress = m
      van.position.set(road(m, d.arena), 0, -m)
      d.van.z = -m
      d.van.x = van.position.x
      paint(m / 16, s)
      route(d, false)
      pickup(m / 16, d, true)
      const cost = count(scene)
      triangles = Math.max(triangles, cost.triangles)
      calls = Math.max(calls, cost.calls)
      samples++
    }
  }
  console.log('Drivers conservative rendering estimate', {
    triangles,
    calls,
    samples,
  })
  expect(triangles).toBeLessThan(150000)
  expect(calls).toBeLessThan(150)
}, 30000)
