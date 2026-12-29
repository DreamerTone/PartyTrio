import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { Copies } from '../../kit/copies'
import type { Mine } from './rules'
const iron = 0x544473,
  brass = 0xffb429,
  lemon = 0xfff094,
  cheek = 0xff664d
const quarter = Math.PI / 2
const oct = new T.OctahedronGeometry(1)

function lift() {
  const b = new Batch().box(cheek, 0, 0.485, -0.54, 1.51, 0.62, 0.692, 0.031)
  b.box(iron, 0, 0.824, -0.54, 1.702, 0.14, 0.79, 0.033)
  for (const side of [-1, 1]) {
    b.cyl(iron, side * 0.499, 0.187, -0.238, 0.179, 0.171, 0.023, quarter)
    b.cyl(lemon, side * 0.499, 0.187, -0.123, 0.068, 0.101, 0.012, quarter)
    b.box(brass, side * 0.642, 0.489, -0.16, 0.114, 0.569, 0.074, 0.019)
    b.box(
      brass,
      side * 0.362,
      1.299,
      -0.489,
      0.099,
      1.13,
      0.113,
      0.017,
      0,
      0,
      side * 0.632,
    )
  }
  b.add(oct, 0x5cfff5, 0, 0.498, -0.154, 0.237, 0.228, 0.173, 0.041)
  b.cyl(iron, 0, 1.809, -0.44, 0.244, 0.271, 0.037, quarter)
  b.cyl(brass, 0, 1.809, -0.277, 0.107, 0.087, 0.016, quarter)
  return b
}
function gantry() {
  const b = new Batch()
  for (const side of [-1, 1]) {
    b.cyl(brass, side * 0.56, 0, -0.582, 0.38, 0.316, 0.05, quarter)
    b.cyl(iron, side * 0.56, 0, -0.334, 0.137, 0.197, 0.024, quarter)
  }
  b.box(cheek, 0, -0.36, -0.54, 2.26, 0.26, 0.47, 0.04)
  b.box(iron, 0, -0.689, -0.54, 0.9, 0.364, 0.42, 0.04)
  for (let i = -2; i <= 2; i++)
    b.box(ink, i * 0.44, -0.36, -0.292, 0.145, 0.254, 0.048, 0, 0, 0, 0.426)
  return b
}
function pickaxe() {
  const b = new Batch().box(0xab4a32, 0, 0.187, 0, 0.123, 1.27, 0.12, 0.031)
  b.box(brass, 0, -0.396, 0, 0.178, 0.164, 0.184, 0.026)
  b.box(0xb0cbe6, 0, 0.67, 0, 0.731, 0.222, 0.157, 0.031)
  for (const side of [-1, 1])
    b.add(
      oct,
      0x91c4dc,
      side * 0.452,
      0.548,
      0,
      0.291,
      0.138,
      0.152,
      0.034,
      0,
      0,
      -side * 0.664,
    )
  b.box(brass, 0, 0.665, 0, 0.264, 0.326, 0.227, 0.037)
  return b
}
export function rig(pool: Copies) {
  const raft = pool.part(
    new Batch()
      .box(iron, 0, -0.194, 0, 1.85, 0.344, 1.31, 0.044)
      .box(0x5affb6, 0, -0.108, 0.665, 1.763, 0.144, 0.046, 0.019)
      .box(0x72ffe6, 0, -0.349, 0, 1.098, 0.246, 0.762, 0.043),
    3,
  )
  const cart = pool.part(lift(), 1, true),
    engine = pool.part(gantry(), 1, true)
  const cable = pool.part(
    new Batch().box(iron, 0, 0, 0, 1, 0.158, 0.156, 0.036),
    1,
  )
  const braid = pool.part(
    new Batch().box(brass, 0, 0, -0.643, 0.132, 1, 0.15, 0.03),
    1,
  )
  const knot = pool.part(
    new Batch().box(
      lemon,
      0,
      0,
      -0.584,
      0.189,
      0.135,
      0.114,
      0.019,
      0,
      0,
      0.396,
    ),
    38,
  )
  const pick = pool.part(pickaxe(), 3, true)
  const chips = [0xeda35d, 0x8afffe, lemon].map((c) =>
    pool.part(new Batch().add(oct, c, 0, 0, 0, 0.092, 0.141, 0.111, 0.021), 48),
  )
  const pointer = pool.part(
    new Batch().add(
      shape.prism,
      0xffff83,
      0,
      0,
      0,
      0.45,
      0.122,
      0.377,
      0.062,
      quarter,
      Math.PI,
    ),
    1,
  )
  const v = new T.Vector3(),
    now = new T.Vector3()
  const hit = new Map<number, { start: number; kind: number }>()
  let prev: number[] = []
  return (d: Mine, t: number, anchors: T.Object3D[], local: number) => {
    cable(0, 4.9, -0.624, 0, 34, 1, 0, 0, 1)
    engine(d.rope, 4.9, 0)
    const length = 4.16 - (d.cart + 1.72)
    braid(d.rope, 4.16 - length / 2, 0, 0, 1, length, 0, 0, 1)
    for (let i = d.cart + 2; i < 4.16; i += 0.661) knot(d.rope, i, 0)
    cart(d.rope, d.cart, 0)
    if (prev.length && d.cells.some((v, i) => v && !prev[i])) hit.clear()
    else if (prev.length)
      d.cells.forEach((v, i) => {
        if (!v && prev[i])
          hit.set(i, {
            start: t,
            kind: prev[i] === 6 ? 2 : prev[i] >= 3 ? 1 : 0,
          })
      })
    prev = d.cells.slice()
    hit.forEach(({ start, kind: n }, j) => {
      const u = (t - start) * 2
      if (u > 1) {
        hit.delete(j)
        return
      }
      for (let k = 0; k < 7; k++) {
        const r = k * 2.4 + j
        chips[n](
          -14 + 2 * (j % 15) + 1.157 * u * Math.cos(r),
          -1 - 2 * Math.floor(j / 15) + u * (1.46 + Math.sin(r)) - 2 * u * u,
          0.646 + u * 0.47,
          1.23 * r + u * 4,
          1 - u,
        )
      }
    })
    d.miners.forEach((m, n) => {
      const hand = anchors[n]
      if (!hand || m.lost) return
      const base = hand.parent!.parent!
      base.getWorldPosition(now)
      if (m.safe && !d.cells[Math.floor((now.x + 15) / 2)]) raft(now.x, 0, 0)
      if (n === local)
        pointer(now.x, now.y + 2.252 + Math.sin(t * 5) * 0.094, 1.09)
      if (m.climb || m.safe) return
      hand.localToWorld(v.set(0.05, -0.31, -0.07))
      const sign = v.x > now.x ? 1 : -1,
        active = m.target >= 0
      const side = active ? Math.sign((m.target % 15) * 2 - 14 - now.x) : sign
      const toolDir = side || sign
      const lean = active
        ? toolDir * (1.16 + 1.19 * Math.sin(t * 22))
        : 0.56 * sign
      pick(v.x, v.y, v.z + 0.31, 0, 0.918, 0.918, 0, -lean)
    })
  }
}

export function flood(pool: Copies) {
  const base = new Batch().box(0xef1e24, 0, -11.5, 0, 30.09, 23, 3.55, 0.047)
  base.box(0xff8e00, 0, -0.429, 1.781, 30.09, 0.866, 0.131)
  base.box(0xffec32, 0, -0.133, 1.871, 30.09, 0.232, 0.133)
  for (let i = 0; i < 74; i++)
    base.box(
      i % 3 ? 0xff7730 : 0xff5122,
      Math.sin(i * 76.84) * 14.46,
      -0.856 - (i % 13) * 0.96,
      1.817,
      0.871 + Math.sin(i) * 0.41,
      0.178,
      0.116,
      0,
      0,
      0,
      0.12 * Math.cos(i),
    )
  const hot = pool.part(base, 1)
  const bulbs = pool.part(
    new Batch().add(
      shape.ball,
      0xffca25,
      0,
      -0.178,
      1.704,
      0.693,
      0.341,
      0.324,
    ),
    34,
  )
  const sparks = pool.part(
    new Batch().add(oct, lemon, 0, 0, 0, 0.094, 0.163, 0.092),
    26,
  )
  return (y: number, t: number) => {
    hot(0, y, 0)
    for (let i = 0; i < 34; i++)
      bulbs(-14.48 + i * 0.879, y + 0.115 * Math.sin(i * 7.441 + t * 5), 0)
    for (let i = 0; i < 26; i++) {
      const u = (0.64 * t + i * 0.533) % 1
      sparks(
        Math.sin(i * 27.4) * 14.51 + 0.31 * Math.sin(t * 2 + i),
        y + u * 2.51,
        1.921,
        t + i,
        1 - u,
      )
    }
  }
}
