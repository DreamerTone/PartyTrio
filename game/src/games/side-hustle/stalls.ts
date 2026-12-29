import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { snack, coin, cream, butter, rose, honey } from './snacks'
import { near, hasCook, type Market } from './rules'
import type { State, Player } from '../../kit/types'

const colors = [0xf03d50, 0x00c69c, 0x238dff],
  mint = 0x45efb7
const half = Math.PI / 2,
  disk = new T.CylinderGeometry(1, 1, 1, 9)
const arc = new T.TorusGeometry(1, 0.025, 4, 26)
function base(color: number) {
  const b = new Batch()
  // Flush painted borders leave an aisle from the cookers to the bell.
  b.box(color, 0, 0.023, 3.52, 8.91, 0.018, 7.93).box(
    0xeac593,
    0,
    0.037,
    3.52,
    8.67,
    0.017,
    7.68,
  )
  for (let j = -4; j <= 4; j++)
    b.box(
      j % 2 ? 0xffd59c : 0xffe1af,
      j * 0.955,
      0.051,
      3.52,
      0.941,
      0.013,
      7.58,
    )
  for (const k of [-1, 1]) {
    b.box(color, k * 2.57, 0.068, 0.434, 3.47, 0.018, 0.968)
    for (let q = 0; q < 6; q++)
      b.box(cream, k * (1.17 + q * 0.56), 0.083, 0.436, 0.26, 0.014, 0.85)
    b.box(color, k * 2.96, 0.064, 7, 2.73, 0.011, 0.42)
  }
  return b
}
function counter(side: number) {
  const b = new Batch(),
    tint = side ? butter : rose
  b.box(ink, 0, 0.176, 0, 1.392, 0.243, 1.12, 0.033)
  b.box(tint, 0, 0.601, 0, 1.5, 0.817, 1.251, 0.045)
  for (const k of [-1, 0, 1])
    b.box(cream, k * 0.456, 0.651, 0.647, 0.23, 0.64, 0.04)
  b.box(cream, 0, 1.055, 0, 1.8, 0.196, 1.435, 0.035)
  b.box(0x543251, 0, 1.158, 0, 1.47, 0.049, 1.125, 0.019)
  for (const k of [-1, 1]) {
    b.box(ink, k * 0.653, 1.39, -0.56, 0.076, 0.795, 0.076)
    b.box(cream, k * 0.653, 1.388, -0.56, 0.036, 0.73, 0.086)
  }
  b.box(tint, 0, 1.735, -0.57, 1.692, 0.214, 0.22, 0.028)
  snack(b.setFrame(0, 1.871, -0.51, 0, -0.35, side ? -0.18 : 0.13), side)
  b.setFrame()
  return b
}
function bell() {
  const b = new Batch()
  b.add(disk, ink, 0, 0.224, 0, 0.695, 0.394, 0.695, 0.028)
  b.add(disk, 0xf95453, 0, 0.472, 0, 0.651, 0.28, 0.651, 0.036)
  b.add(shape.ball, butter, 0, 0.627, 0, 0.523, 0.405, 0.523, 0.04)
  b.cyl(honey, 0, 1.032, 0, 0.132, 0.265, 0.022)
  b.cyl(butter, 0, 1.19, 0, 0.226, 0.088, 0.022)
  return b
}
function kiosk(green: boolean) {
  const b = new Batch(),
    bg = green ? 0x178564 : 0x7137b4,
    tint = green ? mint : 0xb07bea
  b.box(bg, 0, 0.516, 0, 1.339, 0.933, 1.155, 0.045)
  b.box(tint, 0, 1, 0, 1.473, 0.173, 1.26, 0.032)
  for (const k of [-1, 1])
    b.box(tint, k * 0.452, 0.547, 0, 0.139, 0.863, 1.199, 0.023)
  b.box(ink, 0, 1.31, -0.199, 0.146, 0.569, 0.097)
  b.box(bg, 0, 1.67, -0.187, 1.252, 0.86, 0.128, 0.04, -0.51)
  b.setFrame(0, 1.691, -0.09, 0, -0.51)
  if (green) {
    b.box(cream, 0, 0, 0, 0.719, 0.213, 0.097)
    b.box(cream, 0, 0, 0.014, 0.217, 0.667, 0.099)
  } else {
    for (const k of [-1, 1]) {
      b.box(cream, k * 0.268, 0.09, 0.031, 0.224, 0.131, 0.053, 0, 0, k * 0.462)
      b.box(
        cream,
        k * 0.123,
        -0.181,
        0.021,
        0.293,
        0.083,
        0.055,
        0,
        0,
        k * 0.327,
      )
    }
  }
  b.setFrame()
  return b
}
function robot() {
  const b = new Batch()
  b.box(ink, 0, 0.322, 0, 0.594, 0.316, 0.601, 0.038)
  b.box(mint, 0, 0.614, 0, 0.821, 0.563, 0.596, 0.044)
  b.box(ink, 0, 0.637, 0.285, 0.693, 0.356, 0.146, 0.024)
  for (const k of [-1, 1])
    b.box(cream, k * 0.149, 0.652, 0.368, 0.07, 0.184, 0.03)
  b.cyl(cream, 0, 0.989, 0, 0.366, 0.226, 0.022)
  for (let k = -1; k <= 1; k++)
    b.add(shape.ball, cream, k * 0.193, 1.144, 0, 0.226, 0.203, 0.27, 0.017)
  return b
}
export function stalls(scene: T.Scene) {
  const group = new Copies(scene),
    floors = colors.map((c) => group.part(base(c), 1))
  const carts = [0, 1].map((i) => group.part(counter(i), 3, true))
  const plates = [0, 1].map((i) => group.part(snack(new Batch(), i, false), 18))
  const shops = [bell(), kiosk(true), kiosk(false)].map((b) =>
    group.part(b, 3, true),
  )
  const chef = group.part(robot(), 3, true)
  const shelf = group.part(
    new Batch().box(mint, 0, 0, 0, 1.79, 0.081, 0.44, 0.025),
    6,
    true,
  )
  const badges = [1, 2].map((amount) => {
    const b = new Batch().box(ink, 0, 0, 0, 1.02, 0.55, 0.115, 0.038)
    for (let j = 0; j < amount; j++)
      coin(b, (j - (amount - 1) / 2) * 0.404, 0, 0.079, 0.172)
    b.box(ink, 0, -0.414, -0.047, 0.097, 0.358, 0.094)
    return group.part(b, 3)
  })
  const circle = group.part(
    new Batch().add(arc, cream, 0, 0, 0, 1, 1, 1, 0.023, half),
    1,
  )
  const rays = group.part(
    new Batch().add(arc, 0xffe56f, 0, 0, 0, 1, 1, 1, 0, half),
    6,
  )
  const cartColor = colors.map((c) =>
    group.part(
      new Batch().box(c, 0, 0.551, 0.635, 1.368, 0.21, 0.07, 0.017),
      6,
    ),
  )
  return (t: number, s: State, p: Player, yaw: number) => {
    // Drop a fixture below waist height while it sits between you and the lens.
    const height = (x: number, z: number) => {
      const side = Math.abs(
        (x - p.x) * Math.cos(yaw) - (z - p.z) * Math.sin(yaw),
      )
      const depth = (x - p.x) * Math.sin(yaw) + (z - p.z) * Math.cos(yaw)
      return (
        1 -
        0.76 *
          Math.max(
            0,
            Math.min(
              1,
              (1.54 - side) * 2.3,
              (depth - 0.04) * 2.3,
              (3.62 - depth) * 1.1,
            ),
          )
      )
    }
    const d = s.data as Market
    group.begin()
    for (const [i, a] of d.stands.entries()) {
      const x = a.x
      floors[i](x, 0, 0)
      const f = height(x, 0),
        g = height(x - 3.5, 6)
      shops[0](x, 0.067, 0, 0, 1, f)
      shops[1](x - 3.5, 0.061, 6, 0, 1, g)
      shops[2](x + 3.5, 0.061, 6, 0, 1, height(x + 3.5, 6))
      badges[a.price === 3 ? 0 : 1](
        x,
        0.067 + 1.407 * f,
        -0.229,
        0,
        1,
        f,
        -0.418,
      )
      if (hasCook(s, a))
        chef(
          x - 3.5,
          0.061 + 1.012 * g,
          6.319,
          0.3,
          0.667,
          g * (0.657 + 0.039 * Math.sin(6 * t)),
        )
      for (const [side, num] of a.stock.entries()) {
        const xx = x + (side ? 2 : -2)
        const k = height(xx, 3)
        carts[side](xx, 0.062, 3, 0, 1, k)
        cartColor[i](xx, 0.062, 3, 0, 1, k)
        if (a.trays) shelf(xx, 0.062 + 0.675 * k, 3.807, 0, 1, k)
        const top = Math.min(num, a.trays ? 6 : 3)
        for (let j = 0; j < top; j++) {
          const lower = j >= 3
          plates[side](
            xx + ((j % 3) - 1) * 0.445,
            0.062 + k * (lower ? 0.814 : 1.255),
            lower ? 3.807 : 3.054,
            0,
            0.409,
            0.424 * k,
            -1.175,
            -0.056 + j * 0.019,
          )
        }
      }
      const actor = s.players[i]
      const age = 3 - a.call
      if (age >= 0 && age < 0.7) {
        rays(actor.x, 0.11, actor.z, 0, 0.69 + age * 5)
        if (age > 0.156) rays(actor.x, 0.12, actor.z, 0, 0.42 + age * 3)
      }
    }
    const point = near(s, p)
    if (point)
      circle(point.x, 0.123, point.z, 0, 1.164 + 0.041 * Math.sin(6 * t))
    group.end()
  }
}
