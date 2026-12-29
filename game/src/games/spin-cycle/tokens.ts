import * as T from 'three'
import { Batch, shape, ink } from '../../kit/art'

// Each machine wears the emblem on its owner's tool. Keep both readable
// from behind the player, even when the camera is looking down the track.
export const paint = [0xffb920, 0x16e7cc, 0xf953a4],
  rim = [0xbc5309, 0x087a9d, 0x8e2a88]
export const cream = 0xfff6d9,
  red = 0xff4544,
  lime = 0x81ff64,
  blue = 0x3985f1
export const pi = Math.PI,
  half = pi / 2,
  tau = 2 * pi
export const ring = new T.TorusGeometry(1, 0.073, 4, 20)
const boltShape = new T.Shape()
boltShape.moveTo(0.17, 0.66)
for (const [x, y] of [
  [-0.41, -0.06],
  [-0.05, -0.06],
  [-0.19, -0.67],
  [0.46, 0.1],
  [0.08, 0.1],
  [0.24, 0.66],
])
  boltShape.lineTo(x, y)
boltShape.closePath()
const bolt = new T.ExtrudeGeometry(boltShape, {
  depth: 0.1,
  bevelEnabled: false,
})

export function medal(chapter: number, role: number) {
  const b = new Batch(),
    tone = paint[role],
    edge = rim[role]
  b.cyl(ink, 0, 0, -0.07, 0.829, 0.238, 0.028, half)
    .cyl(tone, 0, 0, 0.035, 0.757, 0.148, 0, half)
    .cyl(edge, 0, 0, 0.108, 0.602, 0.038, 0, half)
  const line = (x: number, y: number, l: number, h: number, a = 0, c = cream) =>
    b.box(c, x, y, 0.172, l, h, 0.083, 0, 0, 0, a)
  const disc = (x: number, y: number, r: number, c = cream, z = 0.206) =>
    b.cyl(c, x, y, z, r, 0.064, 0, half)
  switch (chapter * 3 + role) {
    case 0:
      b.add(bolt, cream, 0, 0, 0.148, 0.901, 0.897, 0.74)
      break
    case 1:
      for (const [x, y, r] of [
        [-0.13, -0.102, 0.331],
        [0.26, 0.248, 0.172],
        [-0.282, 0.333, 0.072],
      ]) {
        disc(x, y, r)
        disc(x, y, r * 0.741, 0x81f7ff, 0.247)
        disc(x - r * 0.28, y + r * 0.36, r * 0.236, cream, 0.281)
      }
      break
    case 2:
      line(0, -0.34, 0.726, 0.13)
      for (const k of [-1, 0, 1]) {
        line(0.23 * k - 0.03, -0.122, 0.113, 0.222, 0.38)
        line(0.23 * k, 0.06, 0.116, 0.23, -0.52)
        line(0.23 * k - 0.019, 0.257, 0.11, 0.232, 0.32)
      }
      break
    case 3:
      b.add(shape.ring, cream, 0, 0, 0.201, 0.36, 0.36, 0.358)
      for (let i = 0; i < 4; i++) line(0, 0, 0.982, 0.08, (i * pi) / 4)
      disc(0, 0, 0.144)
      break
    case 4:
      line(0, 0, 0.672, 0.664, 0.26)
      for (let i = -1; i <= 1; i++)
        b.box(
          edge,
          i * 0.154,
          0.037 * i,
          0.241,
          0.062,
          0.44,
          0.091,
          0,
          0,
          0,
          0.29,
        )
      break
    case 5:
      line(0, -0.266, 0.832, 0.131)
      line(-0.09, 0.039, 0.082, 0.675)
      b.add(
        shape.prism,
        cream,
        0.162,
        0.052,
        0.182,
        0.267,
        0.096,
        0.338,
        half,
        0,
        0,
      )
      break
    case 6:
      line(0, -0.145, 0.461, 0.559)
      line(0, 0.246, 0.103, 0.3)
      line(0, 0.363, 0.552, 0.13)
      break
    case 7:
      for (let i = 0; i < 3; i++) {
        line(0, 0, 0.905, 0.107, (i * pi) / 3)
        for (const k of [-1, 1])
          disc(
            0.37 * k * Math.cos((i * pi) / 3),
            0.37 * k * Math.sin((i * pi) / 3),
            0.097,
          )
      }
      break
    case 8:
      line(0, -0.36, 0.694, 0.153)
      line(0, 0.057, 0.147, 0.577)
      line(-0.138, 0.258, 0.427, 0.137, 0.81)
      line(0.138, 0.258, 0.427, 0.137, -0.81)
      break
    case 9:
      disc(-0.074, 0.359, 0.13)
      line(-0.074, 0.076, 0.116, 0.606)
      line(0.021, -0.288, 0.355, 0.168, -0.36)
      line(0.276, -0.214, 0.133, 0.375, -0.501)
      break
    case 10:
      for (const k of [-1, 0, 1]) {
        line(0, k * 0.206, 0.718, 0.083, -0.27)
        line(k * 0.206, 0, 0.089, 0.718, -0.27)
      }
      break
    default:
      disc(-0.18, 0.141, 0.231)
      disc(0.18, 0.141, 0.231)
      line(0, -0.073, 0.535, 0.535, pi / 4)
  }
  return b
}
export function zipline(fast: boolean) {
  const b = new Batch(),
    c = fast ? red : 0xffc422
  b.cyl(ink, 0, 0.042, 0, 2.33, 0.099)
  b.cyl(c, 0, 0.108, 0, 2.18, 0.074)
  b.cyl(ink, 0, 0.16, 0, 1.764, 0.082)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < (fast ? 2 : 1); i++)
      b.box(
        cream,
        0.447 * sign,
        0.207,
        fast ? i * 1.1 - 0.62 : 0,
        1.242,
        0.07,
        0.327,
        0,
        -sign * 0.58,
      )
    b.cyl(ink, sign * 2.15, 1.993, -0.547, 0.121, 3.986, 0.029)
    b.add(shape.ball, c, sign * 2.15, 4.09, -0.547, 0.225, 0.225, 0.225, 0.032)
    b.box(c, sign * 1.921, 3.533, -0.548, 0.476, 0.862, 0.211, 0.03)
    for (let k = 0; k < 3; k++)
      b.box(
        cream,
        sign * (2.087 - (k % 2) * 0.26),
        3.272 + k * 0.26,
        -0.432,
        0.242,
        0.258,
        0.025,
      )
  }
  b.box(c, 0, 4.05, -0.55, 4.293, 0.48, 0.292, 0.045)
  for (let k = 0; k < 13; k++)
    b.box(
      k % 2 ? ink : cream,
      (k - 6) * 0.313,
      4.05,
      -0.387,
      0.314,
      0.29,
      0.047,
    )
  // Giant zipper pull.
  b.add(
    new T.TorusGeometry(1, 0.205, 5, 14),
    c,
    0,
    3.185,
    -0.507,
    0.433,
    0.69,
    0.654,
    0.04,
  )
  b.box(c, 0, 3.875, -0.509, 0.748, 0.541, 0.368, 0.046)
  return b
}
export function crate(role: number) {
  const b = new Batch()
  b.box(rim[role], 0, 0, 0, 1, 0.977, 0.922, 0.05).box(
    paint[role],
    0,
    0.05,
    0,
    1.068,
    0.748,
    0.993,
    0.032,
  )
  for (const sign of [-1, 1]) {
    b.box(cream, sign * 0.314, 0, 0, 0.121, 1.015, 1.03, 0.018)
    b.box(ink, sign * 0.317, 0.067, 0.538, 0.069, 0.235, 0.032)
  }
  b.box(cream, 0, 0.62, 0, 0.481, 0.135, 0.119, 0.035)
  for (const sign of [-1, 1])
    b.box(ink, sign * 0.188, 0.53, 0, 0.087, 0.19, 0.124)
  return b
}
