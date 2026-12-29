import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Stamps } from './stamps'
import { radius, tints, plant } from './sphere'
import { pos, shrine, type Planet } from './rules'
import type { Player } from '../../kit/types'
const cream = 0xfff2cb,
  wood = 0xa74d32,
  gold = 0xffc42e,
  leaf = 0x098658,
  coral = 0xfa6651
const half = Math.PI / 2
const gem = new T.OctahedronGeometry(1)
const low = new T.IcosahedronGeometry(1)
function cottage(c: number) {
  const b = new Batch()
  b.box(cream, 0, 0.409, 0, 0.954, 0.868, 0.838, 0.032)
  for (const k of [-1, 1]) {
    b.box(c, 0.29 * k, 0.932, 0, 0.796, 0.178, 1.101, 0.036, 0, 0, -k * 0.637)
    b.box(wood, k * 0.469, 0.417, 0.412, 0.092, 0.841, 0.095)
    b.box(ink, 0.294 * k, 0.484, 0.43, 0.201, 0.228, 0.042)
    b.box(gold, 0.294 * k, 0.484, 0.459, 0.132, 0.173, 0.025)
  }
  b.box(coral, -0.335, 1.021, -0.246, 0.203, 0.683, 0.206, 0.027)
  b.box(cream, -0.335, 1.329, -0.246, 0.281, 0.125, 0.276, 0.017)
  b.box(wood, 0, 0.221, 0.45, 0.266, 0.473, 0.071, 0.02)
  b.box(gold, 0.071, 0.244, 0.496, 0.05, 0.055, 0.036)
  b.box(cream, 0, 0.88, 0, 0.5, 0.322, 0.811)
  b.box(c, 0, 0.095, 0, 1, 0.172, 0.857)
  return b
}
function grove(k: number) {
  const b = new Batch()
  b.box(wood, 0, 0.335, 0, 0.263, 0.808, 0.231, 0.032)
  for (const dx of [-1, 1])
    b.box(
      wood,
      dx * 0.209,
      0.538,
      0,
      0.128,
      0.51,
      0.156,
      0.024,
      0,
      0,
      -0.76 * dx,
    )
  if (k === 1) {
    b.add(shape.cone, leaf, 0, 1.024, 0, 0.792, 1.02, 0.71, 0.035)
    b.add(shape.cone, 0xfffaff, 0, 1.507, 0, 0.613, 1.365, 0.556, 0.03)
  } else {
    const cl = k
      ? [0xe4473c, 0xf5792e, 0xffbd25]
      : [0x1ba94c, 0x84de31, 0x56c64c]
    b.add(low, cl[0], 0, 1.285, 0, 0.667, 0.748, 0.631, 0.044)
    for (const n of [-1, 1])
      b.add(
        low,
        cl[n === 1 ? 2 : 1],
        n * 0.439,
        1.038,
        0.113,
        0.364,
        0.447,
        0.462,
        0.032,
      )
    for (const n of [-1, 1])
      b.add(
        gem,
        k ? 0xffdc51 : coral,
        n * 0.249,
        1.209 + 0.168 * n,
        0.543,
        0.146,
        0.151,
        0.118,
        0.026,
      )
  }
  return b
}
function furrow(k: number) {
  const b = new Batch()
  b.box(wood, 0, 0.044, 0, 1.014, 0.142, 1.197, 0.028)
  for (const side of [-1, 1]) {
    b.box(0xdb7f39, 0.281 * side, 0.119, 0, 0.382, 0.123, 1.13)
    for (const row of [-1, 1]) {
      const x = side * 0.255,
        z = row * 0.29
      b.box(leaf, x, 0.297, z, 0.076, 0.378, 0.061)
      b.add(
        gem,
        0x88f037,
        x + 0.083 * side,
        0.297,
        z,
        0.105,
        0.216,
        0.13,
        0,
        0,
        0,
        -0.756 * side,
      )
      if (k >= 2)
        b.add(
          gem,
          k === 3 ? gold : 0xb1ed3a,
          x,
          0.499,
          z,
          0.156,
          0.271,
          0.132,
          0.022,
        )
      if (k === 3)
        b.add(gem, cream, x + 0.036, 0.649, z + 0.049, 0.069, 0.137, 0.074)
    }
  }
  return b
}
function pier() {
  const b = new Batch()
  b.box(ink, 0, -0.147, 0, 2.284, 0.153, 2.493)
  for (let j = -2; j <= 2; j++)
    b.box(
      j % 2 ? 0xc27c3d : 0xffbe5a,
      0,
      -0.067,
      0.493 * j,
      2.354,
      0.141,
      0.423,
    )
  for (const n of [-1, 1]) {
    b.box(wood, n * 1.004, 0.077, 0, 0.107, 0.154, 2.321)
    for (const m of [-1, 1])
      b.box(cream, n * 1.004, 0.092, m * 0.965, 0.186, 0.303, 0.197)
  }
  return b
}
function flag(c: number) {
  const b = new Batch()
  b.box(ink, 0, 0.8, 0, 0.076, 1.662, 0.076, 0.019)
  b.add(gem, gold, 0, 1.745, 0, 0.124, 0.174, 0.124, 0.021)
  b.box(c, 0.364, 1.398, 0, 0.74, 0.522, 0.055, 0.035)
  b.add(gem, cream, 0.38, 1.406, 0, 0.162, 0.173, 0.054)
  b.box(0xe9d29e, 0, 0.131, 0, 0.344, 0.32, 0.349, 0.03)
  return b
}
function infinity() {
  const b = new Batch()
  b.box(ink, 0, 0.054, 0, 1.986, 0.185, 1.927, 0.025)
  for (let n = -2; n <= 2; n++)
    b.box(n % 2 ? 0x36eddf : 0xfffbcd, n * 0.384, 0.155, 0, 0.361, 0.042, 1.88)
  b.box(ink, 0, 0.522, 0, 0.131, 1.003, 0.112, 0.02)
  for (const n of [-1, 1]) {
    b.add(shape.ring, ink, n * 0.346, 1.187, 0, 0.343, 0.334, 0.637, 0.029)
    b.add(shape.ring, gold, n * 0.346, 1.187, 0.101, 0.343, 0.334, 0.483)
  }
  return b
}

export function village(scene: T.Scene) {
  const set = new Stamps(scene)
  const cottages = tints.map((c) => set.add(cottage(c), 25, true))
  const trees = [0, 1, 2].map((k) => set.add(grove(k), 25, true))
  const flags = tints.map((c) => set.add(flag(c), 1, true))
  const grain = [1, 2, 3].map((k) => set.add(furrow(k), 70))
  const port = set.add(infinity(), 3, true)
  const grass = set.add(
    new Batch()
      .add(gem, 0x57a62a, 0.104, 0.102, 0, 0.065, 0.146, 0.048, 0, 0, 0, -0.583)
      .add(gem, 0x298a4c, 0, 0.074, 0, 0.061, 0.197, 0.054, 0, 0, 0, 0.248)
      .add(low, cream, -0.07, 0.236, 0.018, 0.08, 0.078, 0.068),
    60,
  )
  const snow = set.add(
    new Batch().add(gem, 0xe9ffff, 0, 0.082, 0, 0.212, 0.189, 0.162),
    60,
  )
  const bridge = set.add(pier(), 216)
  const wave = set.add(
    new Batch()
      .box(0xb0ffff, 0, 0, 0, 0.515, 0.026, 0.057)
      .box(0x8df7fc, 0.279, 0, -0.109, 0.251, 0.036, 0.074),
    144,
  )
  const smoke = set.add(
    new Batch().add(low, 0xffecde, 0, 0, 0, 0.129, 0.173, 0.113),
    52,
  )
  const view = new T.Vector3()
  return (d: Planet, p: Player, time: number, showPort: boolean) => {
    set.begin()
    view.copy(plant(p.x, p.z - 2.3, 0).position).normalize()
    const ports = d.tribes.map((t) => shrine(t))
    d.tiles.forEach((a, i) => {
      const { x, z } = pos(i)
      const front = view.dot(plant(x, z, 0).position)
      if (front < -3.6) return
      const span = Math.cos(z / radius)
      if (a.land) {
        const shift = span < 0.648 ? 0.64 : 1
        if (a.house != null) {
          cottages[a.house](x - 0.392, z - 0.34, -0.043, 0, shift, 1, shift)
          if ((d.tribes[a.house].pop > 5 || i % 3 === 1) && !a.fire) {
            const f = (time * 0.553 + i * 0.173) % 1
            smoke(
              x - 0.38 - (0.32 * shift) / span + 0.23 * f,
              z - 0.33 - 0.184 * shift,
              1.328 + 0.679 * f,
              0,
              1.14 - f,
            )
          }
        }
        if (a.tree)
          trees[d.arena](x - 0.176, z - 0.245, -0.058, i * 21, shift, 1, shift)
        if (a.farm)
          grain[a.farm - 1](x + 0.411, z - 0.104, 0.005, 0, shift, 1, shift)
        if (
          !a.tree &&
          a.house == null &&
          !a.cow &&
          !(showPort && ports.includes(i))
        ) {
          if (d.arena === 1) snow(x - 0.685, z + 0.494)
          else grass(x - 0.711, z + 0.471, 0.003, i * 4, 0.886)
        }
      } else if (a.bridge) {
        if (front > -1.7) bridge(x, z, 0.088, 0, span, 1, 1)
      } else if (!a.ice && front > -1.4 && i % 3 !== 2)
        wave(
          x + 0.32 * Math.sin(0.93 * time + i),
          z,
          0.016 - 0.209,
          0,
          0.911 + Math.sin(time * 1.243 + i) * 0.287,
        )
    })
    d.tribes.forEach((t, n) => {
      const v = pos(t.home)
      flags[n](v.x - 0.874, v.z - 0.728, 0, Math.sin(time * 2 + n) * 0.171)
      if (showPort) port(v.x, v.z + 5)
    })
    set.end()
  }
}
