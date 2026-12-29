import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { gates, stands, forks, type Match } from './rules'
import type { Player, State } from '../../kit/types'

const berry = 0xf93d7b,
  vanilla = 0xfff5c8,
  mint = 0x38e6ba,
  gold = 0xffb438,
  sky = 0x37cff5
const tau = Math.PI * 2
const rod = new T.CylinderGeometry(1, 1, 1, 8)
const rim = new T.TorusGeometry(1, 0.034, 4, 40)
function spatula(r: number) {
  const b = new Batch()
  b.add(rod, ink, 0, 0.09, 0, 0.072, 0.559, 0.072, 0.017)
  if (!r) {
    b.cyl(0x92a2ce, 0, 0.366, 0, 0.15, 0.236, 0.016)
      .add(rod, gold, 0, 0.462, -0.24, 0.208, 0.69, 0.208, 0.026, Math.PI / 2)
      .add(
        rod,
        vanilla,
        0,
        0.462,
        -0.585,
        0.249,
        0.12,
        0.249,
        0.02,
        Math.PI / 2,
      )
      .add(shape.ball, berry, 0, 0.476, -0.663, 0.167, 0.19, 0.186, 0.019)
      .box(mint, 0, 0.652, -0.15, 0.205, 0.132, 0.218, 0.022)
  } else if (r === 1) {
    b.add(
      new T.CylinderGeometry(0.25, 1, 1, 10),
      gold,
      0,
      0.124,
      -0.366,
      0.398,
      0.678,
      0.398,
      0.034,
      Math.PI / 2,
    )
      .add(
        rod,
        berry,
        0,
        0.124,
        -0.465,
        0.432,
        0.083,
        0.432,
        0.027,
        Math.PI / 2,
      )
      .add(shape.ball, vanilla, 0, 0.124, -0.568, 0.393, 0.392, 0.299, 0.025)
    for (const side of [-1, 1])
      b.box(
        0xb85a2d,
        0.226 * side,
        0.123,
        -0.301,
        0.055,
        0.152,
        0.27,
        0,
        0.372,
        -0.378 * side,
      )
  } else {
    b.add(rod, sky, 0, 0.442, -0.043, 0.204, 0.52, 0.204, 0.024, Math.PI / 2)
      .add(
        rod,
        0x7661be,
        0,
        0.458,
        -0.236,
        0.089,
        0.451,
        0.089,
        0.025,
        Math.PI / 2,
      )
      .add(rod, mint, 0, 0.463, -0.524, 0.336, 0.144, 0.336, 0.024, Math.PI / 2)
      .add(shape.ball, vanilla, 0, 0.738, 0, 0.101, 0.143, 0.11, 0.018)
    for (let i = 0; i < 5; i++)
      b.box(
        ink,
        0.197 * Math.cos((tau * i) / 5),
        0.464 + 0.197 * Math.sin((tau * i) / 5),
        -0.598,
        0.066,
        0.07,
        0.026,
      )
  }
  return b
}
function token(color: number) {
  return new Batch()
    .cyl(ink, 0, 0.044, 0, 1.04, 0.068, 0.02)
    .cyl(color, 0, 0.094, 0, 0.971, 0.073, 0.018)
    .cyl(0xfff3dc, 0, 0.151, 0, 0.773, 0.051, 0.015)
}
function upgrade(n: number) {
  const b = token(n ? gold : mint)
  if (n)
    b.box(ink, -0.134, 0.186, -0.224, 0.31, 0.028, 0.534, 0, 0, -0.5).box(
      ink,
      0.126,
      0.186,
      0.217,
      0.31,
      0.028,
      0.534,
      0,
      0,
      -0.5,
    )
  else
    for (const s of [-1, 1])
      for (const m of [-1, 1])
        b.box(
          ink,
          0.377 * s,
          0.186,
          0.116 * m,
          0.143,
          0.026,
          0.418,
          0,
          0,
          -0.86 * m * s,
        )
  return b
}
function sign(n: number) {
  // A roadside pennant sits just outside the voting circle.
  const b = new Batch(),
    side = n ? 1 : -1
  b.cyl(ink, side * 1.52, 1, 0, 0.046, 2.01)
    .cyl(ink, side * 1.52, 0.144, 0, 0.251, 0.29)
    .box(n ? gold : mint, side * 2.055, 1.633, 0, 1.08, 0.741, 0.153, 0.032)
  for (const s of [-1, 1])
    b.box(
      ink,
      2.036 * side,
      1.63 + s * 0.121,
      0.083,
      0.412,
      0.143,
      0.04,
      0,
      0,
      0,
      -s * side * 0.72,
    )
  b.add(rim, n ? gold : mint, 0, 0.072, 0, 1.46, 1.46, 1.46, 0.016, Math.PI / 2)
  return b
}

export function tools(scene: T.Scene) {
  const parts = new Copies(scene)
  const items = [0, 1, 2].map((i) => parts.part(spatula(i), 3, true))
  const bases = [gold, berry, sky].map((c) => parts.part(token(c), 1))
  const leftRight = [0, 1].map((i) => [
    parts.part(upgrade(i), 1),
    parts.part(sign(i), 1, true),
  ])
  const stun = parts.part(
    new Batch().add(shape.prism, gold, 0, 0, 0, 0.105, 0.081, 0.137, 0.021),
    12,
  )
  const pellets = [berry, gold, sky].map((color, i) =>
    parts.part(
      new Batch()
        .add(shape.ball, color, 0, 0, 0, 0.181, 0.198, 0.201, 0.024)
        .add(shape.ball, vanilla, 0, 0.09, 0.089, 0.114, 0.098, 0.101),
      16,
    ),
  )
  const wave = parts.part(
    new Batch().add(rim, gold, 0, 0, 0, 1, 1, 1, 0.014, Math.PI / 2),
    3,
  )
  const palm = new T.Vector3()
  return (t: number, s: State, pos: T.Vector3[], hands: T.Object3D[]) => {
    const d = s.data as Match
    parts.begin()
    if (d.prep) {
      stands.forEach((p, i) => {
        if (Object.values(d.crew).some((c) => c.role === i)) return
        bases[i](p.x, 0, p.z)
        items[i](p.x, 0.553, p.z, Math.PI / 2, 1.72, 1.72)
      })
      if (s.round >= 2)
        for (const i of [0, 1]) {
          leftRight[i][0](gates[i].x, 0, gates[i].z)
          leftRight[i][1](forks[i].x, 0, forks[i].z)
        }
    }
    for (const [n, p] of s.players.entries()) {
      const c = d.crew[p.id]
      if (c.role < 0) continue
      const kick = Math.sin((Math.PI * c.swing) / 0.28)
      const v = pos[n]
      hands[n].localToWorld(palm.set(0.057, -0.278, -0.043))
      const size = 1 + 0.157 * kick + 0.17 * Math.sin((c.cast / 0.55) * Math.PI)
      items[c.role](
        palm.x,
        palm.y,
        palm.z,
        p.angle,
        size,
        size,
        -0.22 - kick * 0.366,
        -0.32,
      )
      if (c.role === 1 && c.swing > 0)
        wave(v.x, v.y + 0.183, v.z, t, 1.08 + 2.27 * (1 - c.swing / 0.28))
      if (c.stun)
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + 7 * t
          stun(
            v.x + Math.sin(a) * 0.614,
            v.y + 2.42,
            v.z + Math.cos(a) * 0.614,
            a,
            1,
            1,
            a,
          )
        }
    }
    for (const [j, b] of d.shots.entries()) {
      const age = 1 - b.life / 0.28
      const scale = b.power ? 1.42 : 1
      const w = b.power ? Math.sin(Math.PI * age) * ((j % 3) - 1) * 0.583 : 0
      const x = b.from.x * (1 - age) + b.to.x * age + w
      const z = b.from.z * (1 - age) + b.to.z * age
      const y =
        b.from.y * (1 - age) + b.to.y * age + 0.592 * Math.sin(Math.PI * age)
      pellets[b.role](x, y, z, t * 13, scale, scale, t * 6)
    }
    parts.end()
  }
}

export function circle(scene: T.Scene) {
  const parts = new Copies(scene)
  const edge = new T.TorusGeometry(1, 0.0124, 4, 64)
  const outer = [0x28fdc8, 0xff8231, 0x60d6ff].map((c) =>
    parts.part(
      new Batch().add(edge, c, 0, 0, 0, 1, 1, 1, 0.005, Math.PI / 2),
      1,
    ),
  )
  const protect = parts.part(
    new Batch().add(rim, sky, 0, 0, 0, 1, 1, 1, 0.012, Math.PI / 2),
    3,
  )
  const dot = parts.part(
    new Batch().box(vanilla, 0, 0, 0, 0.418, 0.045, 0.106, 0.011),
    36,
  )
  return (t: number, d: Match, me: Player) => {
    parts.begin()
    const { x, z } = d.truck
    const inside = Math.hypot(me.x - x, me.z - z) <= d.ring
    outer[d.shield ? 2 : inside ? 0 : 1](x, 0.124, z, 0, d.ring)
    for (let k = 0; k < 28; k++) {
      const a = (k * tau) / 28 + t * 0.155
      const r = d.ring - 0.225
      dot(x + Math.sin(a) * r, 0.088, z + Math.cos(a) * r, a)
    }
    if (d.shield > 0)
      for (let j = 0; j < 3; j++)
        protect(
          x,
          0.427 + ((0.58 * j + t * 1.19) % 1.79),
          z,
          t,
          2.413 + 0.073 * Math.sin(t * 10),
        )
    parts.end()
  }
}
