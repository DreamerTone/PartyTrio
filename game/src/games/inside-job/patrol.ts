import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { type Player, type State } from '../../kit/types'
import {
  ARC,
  RANGE,
  X,
  Z,
  los,
  darkened,
  visible,
  type Job,
  type Guard,
  type Spot,
} from './rules'
const half = Math.PI * 0.5,
  white = 0xfff4e1,
  red = 0xff3152,
  metal = 0x413262,
  cyan = 0x68f6ff,
  yellow = 0xffbf1b
const oct = new T.OctahedronGeometry(1)
function guard() {
  const b = new Batch()
  b.add(shape.ball, metal, 0, 0.44, 0, 0.713, 0.358, 0.596, 0.041)
  b.cyl(0xb32646, 0, 0.778, 0, 0.621, 0.678, 0.041)
  b.box(yellow, 0, 0.832, -0.597, 0.427, 0.244, 0.101, 0.03)
  b.add(shape.ball, red, 0, 1.465, 0, 0.929, 0.741, 0.728, 0.05)
  b.add(shape.ball, ink, 0, 1.446, -0.494, 0.783, 0.443, 0.286, 0.026)
  for (const i of [-1, 1]) {
    b.add(
      shape.ball,
      0xfff198,
      i * 0.286,
      1.48,
      -0.728,
      0.151,
      0.172,
      0.086,
      0.016,
      0,
      0,
      i * 0.369,
    )
    b.box(
      ink,
      i * 0.273,
      1.667,
      -0.801,
      0.552,
      0.135,
      0.052,
      0,
      0,
      0,
      i * 0.312,
    )
    b.add(shape.ball, metal, i * 0.644, 1.838, 0, 0.219, 0.291, 0.173, 0.033)
    b.cyl(ink, i * 0.615, 0.278, 0, 0.285, 0.312, 0.036, 0, half)
  }
  b.cyl(ink, 0, 2.07, 0, 0.343, 0.202, 0.032)
  b.add(shape.ball, yellow, 0, 2.258, 0, 0.242, 0.271, 0.227, 0.031)
  b.box(white, 0, 1.213, -0.751, 0.376, 0.091, 0.073)
  return b
}

function prize(k: number) {
  const b = new Batch()
  b.cyl(ink, 0, 0.091, 0, 0.738, 0.17, 0.025)
  b.cyl(yellow, 0, 0.199, 0, 0.699, 0.16, 0.026)
  if (!k) {
    b.add(shape.ball, 0xf7a21b, 0, 0.625, 0, 0.424, 0.52, 0.374, 0.037)
    b.add(shape.ball, yellow, 0, 1.276, 0, 0.651, 0.592, 0.518, 0.034)
    for (const i of [-1, 1]) {
      b.add(
        shape.cone,
        yellow,
        i * 0.404,
        1.794,
        0,
        0.248,
        0.655,
        0.257,
        0.033,
        0,
        0,
        -i * 0.269,
      )
      b.add(shape.ball, ink, i * 0.213, 1.337, 0.478, 0.088, 0.137, 0.065)
    }
    b.add(oct, red, 0, 0.77, 0.422, 0.157, 0.165, 0.137, 0.022)
    b.add(oct, 0xfffc93, 0, 1.628, 0.461, 0.127, 0.121, 0.126)
  } else if (k === 1) {
    b.add(
      oct,
      0xfcb526,
      0,
      1.026,
      0,
      0.78,
      1.052,
      0.739,
      0.044,
      0.074,
      0.51,
      0.129,
    )
    b.add(oct, 0xff4076, 0, 1.145, 0, 0.651, 0.706, 0.776, 0.038, 0, 0.42)
    b.add(
      oct,
      white,
      -0.211,
      1.365,
      0.527,
      0.063,
      0.262,
      0.121,
      0,
      0,
      0,
      -0.281,
    )
  } else {
    b.cyl(0xffad47, 0, 0.613, 0, 0.563, 0.664, 0.029)
    b.cyl(0xbd3c54, 0, 0.622, 0, 0.576, 0.103)
    b.cyl(white, 0, 0.957, 0, 0.593, 0.219, 0.031)
    b.add(shape.ball, 0xff2551, 0, 1.251, 0, 0.276, 0.266, 0.273, 0.027)
    b.cyl(yellow, 0, 1.619, 0, 0.029, 0.437, 0.012, 0, -0.235)
  }
  return b
}
function visibleLength(d: Job, g: Guard, delta: Spot) {
  const q = { x: g.x + delta.x * RANGE, z: g.z + delta.z * RANGE }
  const clear = () => Math.abs(q.x) < X && Math.abs(q.z) < Z && los(d, g, q)
  if (clear()) return RANGE
  let a = 0,
    b = RANGE
  for (let j = 0; j < 7; j++) {
    const n = (a + b) / 2
    q.x = g.x + n * delta.x
    q.z = g.z + n * delta.z
    if (clear()) a = n
    else b = n
  }
  return a
}
function beams(scene: T.Scene) {
  const seg = 20
  const attr = new T.BufferAttribute(new Float32Array(4 * seg * 9), 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', attr)
  const mat = new T.MeshBasicMaterial({
    color: 0xff1745,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    toneMapped: false,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  scene.add(mesh)
  return (d: Job, show: (v: Spot) => boolean) => {
    let count = 0
    for (const guard of d.guards) {
      if (darkened(d, guard)) continue
      let x = 0,
        z = 0
      const seen = show(guard)
      for (let i = 0; i <= seg; i++) {
        const a = guard.angle - ARC + (2 * ARC * i) / seg
        const v = { x: -Math.sin(a), z: -Math.cos(a) },
          r = visibleLength(d, guard, v)
        const xx = guard.x + v.x * r,
          zz = guard.z + v.z * r
        if (i && (seen || show({ x: xx, z: zz }))) {
          attr.setXYZ(count++, guard.x, 0.066, guard.z)
          attr.setXYZ(count++, x, 0.066, z)
          attr.setXYZ(count++, xx, 0.066, zz)
        }
        x = xx
        z = zz
      }
    }
    attr.needsUpdate = true
    mesh.visible = !!count
    g.setDrawRange(0, count)
  }
}

export function patrol(scene: T.Scene, pool: Copies) {
  const watch = pool.part(guard(), 4, true)
  const awards = [0, 1, 2].map((k) => pool.part(prize(k), 5))
  const handle = pool.part(
    new Batch()
      .box(yellow, 0, 0.625, 0, 3.15, 0.253, 0.297, 0.048)
      .box(red, -1.296, 0.625, 0, 0.432, 0.331, 0.333, 0.036)
      .box(red, 1.296, 0.625, 0, 0.432, 0.331, 0.333, 0.036),
    1,
  )
  const rail = pool.part(
    new Batch()
      .box(yellow, 0, 0, 0, 1.91, 0.178, 0.21, 0.035)
      .box(red, -0.786, 0, 0, 0.354, 0.24, 0.269, 0.033)
      .box(red, 0.786, 0, 0, 0.354, 0.24, 0.269, 0.033)
      .box(metal, 0, 0.189, 0, 0.276, 0.365, 0.217, 0.028),
    1,
  )
  const shine = pool.part(
    new Batch()
      .add(oct, white, 0, 0, 0, 0.103, 0.443, 0.104)
      .add(oct, 0xffff92, 0, 0, 0, 0.393, 0.103, 0.126),
    10,
  )
  const star = pool.part(
    new Batch().add(oct, cyan, 0, 0, 0, 0.172, 0.223, 0.214, 0.025),
    12,
  )
  const marker = pool.part(
    new Batch().add(
      shape.ring,
      0xffff47,
      0,
      0,
      0,
      0.782,
      0.841,
      0.63,
      0.036,
      half,
    ),
    5,
  )
  const cone = beams(scene)
  return (
    s: State,
    p: Player,
    yaw: number,
    t: number,
    op: boolean,
    positions: T.Vector3[],
  ) => {
    const d = s.data as Job
    const show = (v: Spot) => op || visible(d, p, v, yaw)
    cone(d, show)
    for (const g of d.guards) {
      if (!show(g)) continue
      const blind = darkened(d, g)
      watch(g.x, 0, g.z, g.angle, op ? 1.12 : 1, blind ? 0.78 : 1)
      if (blind)
        for (let i = 0; i < 3; i++)
          star(
            g.x + 0.64 * Math.sin(i * 2.09 + t * 3),
            2.426,
            g.z + 0.64 * Math.cos(i * 2.09 + t * 3),
            t,
          )
    }
    d.loot.forEach((l, j) => {
      if (l.banked) return
      const carrying = l.carriers.length > 0
      const own = l.carriers.includes(s.players.indexOf(p))
      if (!own && !show(l)) return
      let x = l.x,
        z = l.z,
        y = 0.036,
        angle = p.angle
      if (carrying) {
        const i = l.carriers[0],
          j =
            l.big && l.carriers.length === 2 && s.players.length === 3
              ? l.carriers[1]
              : i
        const a = positions[i],
          b = positions[j]
        angle = j === i ? s.players[i].angle : Math.atan2(a.z - b.z, b.x - a.x)
        x = (a.x + b.x) / 2
        z = (a.z + b.z) / 2
        y = (a.y + b.y) / 2 + 0.74
        if (i !== j) {
          const reach = Math.hypot(a.x - b.x, a.z - b.z)
          // The padded grips sit between the carriers at hand height.
          const height = (index: number) =>
            positions[index].y + (d.crew[index].sneak ? 0.504 : 0.717)
          const x1 = height(i),
            x2 = height(j)
          y = (x1 + x2) / 2 + 0.354
          rail(
            x,
            y - 0.354,
            z,
            angle,
            Math.hypot(reach, x2 - x1) / 2.82,
            1,
            0,
            Math.atan2(x2 - x1, reach),
            1,
          )
        }
        if (i === j) {
          x -= Math.sin(angle) * 0.856
          z -= Math.cos(angle) * 0.856
        }
      }
      const size = carrying
        ? l.big
          ? 0.687
          : 0.588
        : l.big
          ? 1.38
          : op
            ? 1.2
            : 1
      if (l.big && !carrying) handle(x, y, z, angle)
      if (
        l.big &&
        carrying &&
        (s.players.length === 2 || l.carriers.length < 2)
      )
        rail(x, y - 0.186, z, angle, 0.847, 0.66, 0, 0, 0.84)
      awards[d.arena](x, y, z, carrying ? angle + Math.PI : t * 0.86 + j, size)
      if (!carrying) {
        marker(x, 0.108, z, 0, size)
        const u = 0.89 + 0.198 * Math.sin(t * 5 + j)
        shine(x + 0.432 * size, y + 1.92 * size, z + 0.328, t * 0.65, u)
      }
    })
  }
}
