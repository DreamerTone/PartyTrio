import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { Copies } from '../../kit/copies'
import type { Mine } from './rules'

const stone = new T.Shape()
const square = [
  [-0.8, -0.91],
  [0.63, -0.91],
  [0.91, -0.71],
  [0.91, 0.77],
  [0.71, 0.91],
  [-0.62, 0.91],
  [-0.91, 0.69],
  [-0.91, -0.77],
]
square.forEach(([x, y], j) => (j ? stone.lineTo(x, y) : stone.moveTo(x, y)))
stone.closePath()
const tile = new T.ExtrudeGeometry(stone, {
  depth: 2.14,
  bevelSize: 0.06,
  bevelThickness: 0.128,
  bevelSegments: 1,
})
const facet = new T.OctahedronGeometry(1),
  patch = new T.CircleGeometry(1, 5)
const colors = [
  [0xe58550, 0xd26842, 0xae4a46, 0x95424b, 0xb04744, 0x873c53],
  [0x4b95ae, 0x42859e, 0x5161a2, 0x665898, 0x69498d, 0x49467e],
  [0xaf515a, 0xac4962, 0x8e4463, 0x8a3d52, 0x713059, 0x623357],
]
const chips = [
  [0xffb765, 0x982f36, 0x723042],
  [0x8faad9, 0x42377c, 0x2c295f],
  [0xdd765c, 0x6e2946, 0x552241],
]
function rock(arena: number, id: number) {
  const b = new Batch(),
    iron = id === 6
  const hue = iron ? 0x404562 : colors[arena][id]
  b.box(ink, 0, 0, -0.84, 2, 2, 2.28)
  b.add(tile, hue, 0, 0, -1.87, 1, 1, 1)
  const [light, mid, dark] = chips[arena]
  for (const sign of [-1, 1]) {
    const x = sign * (0.61 + 0.098 * Math.sin(id + sign)),
      y = 0.56 * Math.sin(sign * 2.7 + id)
    b.add(
      patch,
      iron ? 0x8795ac : id < 3 ? mid : dark,
      x,
      y,
      0.402,
      0.187,
      0.097,
      1,
      0,
      0,
      0,
      0.58 * sign,
    )
    b.add(
      patch,
      iron ? ink : light,
      x - sign * 0.179,
      y - 0.165,
      0.403,
      0.089,
      0.058,
      1,
    )
  }
  if (iron) {
    for (const i of [-1, 1])
      b.box(
        0x9296b7,
        i * 0.18,
        i * 0.2,
        0.42,
        0.143,
        1.08,
        0.046,
        0.027,
        0,
        0,
        -0.62,
      )
    b.box(0xbbb8d1, 0, 0, 0.49, 1.14, 0.14, 0.055, 0.021, 0, 0, -0.53)
  }
  return b
}
function crystal(j: number) {
  const b = new Batch(),
    color = [0x2fffc0, 0x33cdff, 0xff65d9, 0xffba0b][j]
  if (j === 3) {
    for (const [x, y, r, size] of [
      [-0.261, -0.239, 0.129, 0.34],
      [0.235, -0.175, -0.204, 0.306],
      [-0.044, 0.256, 0.038, 0.404],
    ]) {
      b.add(
        facet,
        color,
        x,
        y,
        0.54,
        size,
        size * 0.9,
        0.398,
        0.069,
        0.384,
        r,
        0.637 + r,
      )
      b.add(
        patch,
        0xffff87,
        x - 0.03,
        y + 0.069,
        0.792,
        0.146,
        0.07,
        1,
        0,
        0,
        0,
        -0.34,
      )
    }
  } else {
    for (let n = 0; n <= j; n++) {
      const side = n === 0 ? 0 : n === 1 ? 1 : -1
      b.add(
        facet,
        color,
        side * 0.36,
        -Math.abs(side) * 0.144,
        side ? 0.449 : 0.619,
        side ? 0.259 : 0.407,
        side ? 0.42 : 0.643,
        0.28,
        0.059,
        0.149,
        0.14,
        -0.18 - side * 0.445,
      )
    }
    b.add(
      facet,
      0xfcffff,
      -0.112,
      0.188,
      0.842,
      0.057,
      0.233,
      0.033,
      0,
      0,
      0,
      -0.44,
    )
  }
  return b
}

export function seams(pool: Copies, k: number) {
  const tiles = Array.from({ length: 7 }, (_, j) => pool.part(rock(k, j), 150))
  const ore = Array.from({ length: 4 }, (_, j) => pool.part(crystal(j), 150))
  const tuft = new Batch().box(
    [0x82cf47, 0x3adbb9, 0xf57449][k],
    0,
    -0.108,
    0.008,
    1.965,
    0.216,
    1.062,
    0.027,
  )
  for (const i of [-1, 0, 1])
    tuft.box(
      [0x82cf47, 0x3adbb9, 0xf57449][k],
      0.476 * i,
      -0.238,
      0.449,
      0.215,
      0.198 + 0.098 * i,
      0.162,
      0,
      0,
      0,
      -0.13 * i,
    )
  const top = pool.part(tuft, 15)
  const splinter = new Batch()
  for (const [x, y, angle, h] of [
    [-0.31, 0.52, -0.573, 0.91],
    [-0.35, -0.049, 0.918, 0.56],
    [-0.33, -0.471, -0.472, 0.661],
    [0.269, 0.022, -1.38, 0.731],
    [0.638, 0.21, 0.554, 0.48],
  ])
    splinter.box(ink, x, y, 0, 0.079, h, 0.04, 0, 0, 0, angle)
  const crack = pool.part(splinter, 3)
  const glint = pool.part(
    new Batch()
      .add(facet, 0xfff6a2, 0, 0, 0, 0.078, 0.271, 0.073)
      .add(facet, 0xffffff, 0, 0, 0, 0.231, 0.061, 0.063),
    60,
  )
  const base = new Batch().box(
    0x301f40,
    0,
    -21.061,
    -0.827,
    30.022,
    2.1,
    2.526,
    0.024,
  )
  for (let i = 0; i < 23; i++) {
    const x = 1.303 * (i - 11),
      h = 0.657 + Math.sin(i * 3.83) * 0.157
    base.box(
      i % 2 ? 0x51416b : 0x52395f,
      x,
      -20.049 - h / 2,
      0.451,
      1.29,
      h,
      0.24,
      0.039,
    )
    base.add(
      facet,
      0x692d47,
      x,
      -20.46,
      0.52,
      0.617,
      0.786,
      0.299,
      0,
      0.369,
      0,
      Math.sin(i) * 0.27,
    )
  }
  const bed = pool.part(base, 1)
  return (d: Mine, t: number) => {
    if (d.lava < -19.84) bed(0, 0, 0)
    for (let i = 0; i < d.cells.length; i++) {
      const v = d.cells[i]
      if (!v) continue
      const x = (i % 15) * 2 - 14,
        r = Math.floor(i / 15),
        y = -1 - r * 2
      if (y + 1 < d.lava - 0.3) continue
      const id =
        v === 2 ? 6 : (r < 3 ? 0 : r < 7 ? 2 : 4) + Number(Math.sin(i * 37) > 0)
      tiles[id](x, y, 0)
      if (!r) top(x, 0, 0.004)
      if (v > 2) {
        ore[v - 3](x, y, 0, 0, 1, 1, 0, 0.256 * Math.sin(i))
        const size = Math.sin(0.83 * i + 2.43 * t)
        if (size > 0.693)
          glint(x + 0.319, y + 0.456, 0.937, 0, (size - 0.693) * 3.076)
      }
    }
    for (const m of d.miners) {
      const j = m.target
      if (j < 0 || m.progress < 0.08) continue
      crack(
        -14 + 2 * (j % 15),
        -1 - 2 * Math.floor(j / 15),
        0.991,
        0,
        0.4 + 0.6 * m.progress,
      )
    }
  }
}
