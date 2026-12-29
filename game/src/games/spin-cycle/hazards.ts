import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Player } from '../../kit/types'
import type { Spin } from './rules'
import { half, pi, tau, ring, red, cream, paint } from './tokens'

const hot = 0xff8123,
  pink = 0xff3382,
  aqua = 0x55efff,
  gold = 0xffdb4a
// Strips with separate end caps so the depth and rim read consistently
// on the 6m and 15m sweeps.
function slab(press = false) {
  const b = new Batch()
  b.box(ink, 0, 0.505, 0, 1, 1, 1.52)
    .box(press ? 0xb92f60 : red, 0, 0.53, 0, 0.989, 0.842, 1.59)
    .box(press ? 0xfc8a36 : 0xff8978, 0, 0.966, 0, 0.956, 0.071, 1.396)
  for (let i = -5; i <= 5; i++) {
    b.box(ink, i * 0.087, 0.444, 0.816, 0.04, 0.69, 0.117, 0, 0, 0, -0.052)
    b.box(
      gold,
      i * 0.087 + 0.01,
      0.48,
      0.874,
      0.032,
      0.537,
      0.091,
      0,
      0,
      0,
      -0.052,
    )
  }
  return b
}
function monster() {
  const b = new Batch()
  for (let k = 0; k < 5; k++)
    b.add(
      shape.ball,
      k % 2 ? 0x7944ac : 0x9b63b8,
      0.164 * (k - 2),
      k % 2 ? 0.58 : 0.44,
      0,
      0.176,
      0.536,
      0.64,
      0.032,
    )
  for (const k of [-1, 1]) {
    b.add(shape.ball, cream, k * 0.076, 0.631, 0.6, 0.057, 0.278, 0.155, 0.026)
    b.add(shape.ball, ink, k * 0.074, 0.628, 0.737, 0.025, 0.153, 0.081)
    b.add(
      shape.cone,
      cream,
      k * 0.045,
      0.22,
      0.59,
      0.032,
      0.285,
      0.151,
      0.02,
      pi,
    )
  }
  return b
}
function tube() {
  const b = new Batch()
  b.cyl(red, 0, 0, 0, 0.523, 1, 0.021, 0, half)
  for (let i = -3; i <= 3; i++)
    b.cyl(i % 2 ? cream : hot, i * 0.144, 0, 0, 0.542, 0.058, 0, 0, half)
  return b
}
function tumbler() {
  const b = new Batch().cyl(0x4b55a5, 0, 0, 0, 0.815, 4, 0.043, 0, half)
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10
    b.box(
      j % 2 ? aqua : paint[1],
      0,
      Math.sin(a) * 0.778,
      Math.cos(a) * 0.778,
      3.696,
      0.221,
      0.126,
      0.023,
      -a,
    )
  }
  for (const k of [-1, 1]) {
    b.cyl(gold, 1.94 * k, 0, 0, 0.878, 0.25, 0.05, 0, half)
    b.cyl(ink, k * 2.086, 0, 0, 0.684, 0.102, 0, 0, half)
  }
  return b
}

export function obstacles(scene: T.Scene) {
  const copies = new Copies(scene)
  const rib = copies.part(tube(), 9)
  const wall = copies.part(slab(), 6, true)
  const lint = copies.part(monster(), 8)
  const press = copies.part(slab(true), 4)
  const rod = copies.part(new Batch().cyl(0xb4cbde, 0, 0, 0, 0.206, 1, 0.032))
  const plate = copies.part(new Batch().box(ink, 0, 0, 0, 1, 0.083, 1.673))
  const cold = copies.part(
    new Batch().box(0x4be8ef, 0, 0, 0, 1, 0.118, 1.464, 0.014),
  )
  const bolt = copies.part(
    new Batch()
      .add(shape.ball, 0xf9ede9, 0, 0, 0, 0.379, 0.379, 0.378, 0.026)
      .add(shape.ball, ink, 0, 0, 0, 0.157, 0.153, 0.438),
  )
  const roller = copies.part(tumbler(), 1, true)
  const grate = copies.part(
    new Batch()
      .cyl(ink, 0, 0, 0, 1.82, 0.098)
      .cyl(0xaccbde, 0, 0.071, 0, 1.724, 0.06)
      .cyl(ink, 0, 0.104, 0, 1.352, 0.053)
      .add(ring, aqua, 0, 0.162, 0, 1.208, 1.208, 1.208, 0.018, half),
  )
  const spray = copies.part(
    new Batch().add(ring, aqua, 0, 0, 0, 1, 1, 1, 0.019, half),
  )
  const cloud = copies.part(
    new Batch().add(shape.ball, cream, 0, 0, 0, 0.312, 0.372, 0.318, 0.018),
  )
  const alarm = copies.part(
    new Batch()
      .box(pink, 0, 0, 0, 0.47, 0.057, 1.819, 0.034, 0, 0.65)
      .box(cream, 0.193, 0.04, 0.13, 0.145, 0.052, 1.801, 0, 0, 0.65),
  )
  const wave = copies.part(
    new Batch()
      .cyl(pink, 0, 0, 0, 0.335, 16, 0.041, 0, half)
      .cyl(cream, 0, 0.291, 0, 0.11, 16, 0.02, 0, half),
  )
  const heart = copies.part(
    new Batch()
      .box(pink, 0, 0, 0, 0.51, 0.51, 0.203, 0.029, 0, 0, pi / 4)
      .add(shape.ball, pink, -0.156, 0.168, 0, 0.224, 0.237, 0.168, 0.028)
      .add(shape.ball, pink, 0.156, 0.168, 0, 0.224, 0.237, 0.168, 0.028),
  )
  return (t: number, d: Spin, me: Player, yaw: number) => {
    copies.begin()
    const view = Math.cos(yaw)
    const close = (z: number) =>
      view * (z - me.z) > -0.85 && Math.abs(z - me.z) < 14
    for (const h of d.hazards) {
      const { x, y, z, width: w, off, kind } = h
      const around = close(z)
      if (off && kind !== 'press') {
        if (d.chapter === 0) {
          plate(x, 0.062, z, 0, w, 1, 0, 0, 1)
          cold(x, 0.081, z, 0, w * 0.947, 1, 0, 0, 1)
        }
        continue
      }
      // Flatten the portion of a bar crossing the local character. A
      // striped trail still marks it when the camera has passed over it.
      const passed = (z - me.z) * view
      const crossing =
        Math.abs(me.x - x) < w / 2 + 1 &&
        me.y < 1.18 &&
        passed > -0.68 &&
        passed < 2.1
      if (crossing && kind !== 'press') {
        plate(x, 0.037, z, 0, w, 1, 0, 0, 0.807)
        for (let j = 0; j < 6; j++)
          alarm(x + (w * (j - 2.5)) / 6, 0.103, z, 0, 0.479)
        continue
      }
      if (kind === 'press') {
        const bottom = off ? 5.45 : y
        if (!around) {
          press(x, bottom, z, 0, w, 1.5, 0, 0, 1)
          if (off) cold(x, bottom, z, 0, w * 0.962, 1, 0, 0, 1)
          for (const k of [-1, 1]) {
            rod(x + k * w * 0.29, (bottom + 16) / 2, z, 0, 1, 16 - bottom)
            bolt(x + k * w * 0.41, bottom + 0.827, z + 1.18, 0, 1)
          }
        }
        // The outline on the ground warns where the descending plate lands.
        for (const k of [-1, 1])
          plate(x, 0.076, z + k * 0.919, 0, w, 1, 0, 0, 0.083)
        if (!off && y < 3.2)
          for (let j = 0; j < 6; j++)
            alarm(x + (w * (j - 2.5)) / 6, 0.113, z, 0, 0.78)
      }
      if (kind === 'wall' && !around) {
        wall(x, 0, z, 0, w, 3.6, 0, 0, 1)
        for (const k of [-1, 1]) {
          bolt(x + k * w * 0.417, 3.293, z + 0.856, 0, 0.74)
          bolt(x + k * w * 0.417, 0.375, z + 0.856, 0, 0.74)
        }
      }
      if (kind === 'rib') rib(x, 0.548, z, 0, w, 1, -t * 4, 0, 1)
      if (kind === 'lint')
        lint(x, 0.042 + 0.053 * Math.sin(t * 9 + h.phase), z, 0, w, 1, 0, 0, 1)
    }
    const h = d.surge
    if (h.kind === 'roller' && h.active)
      roller(h.x, 0.875, h.z, 0, 1, 1, -d.turn * 2)
    if (h.kind === 'jolt' && !d.patched && h.phase >= 0.66) {
      for (const k of [-1, 1])
        for (let i = 0; i < 12; i++) {
          const z = (Math.floor(me.z / 3) + 2 - i) * 3
          if (
            z < 8 &&
            z > -69 &&
            (Math.abs(z - d.gap) > d.span / 2 + 0.75 || k === d.lane)
          )
            alarm(k * 6.5, 0.074, z, k * half, h.active ? 1.293 : 0.963)
        }
    }
    if (h.kind === 'geyser') {
      grate(h.x, 0.06, h.z)
      for (let i = 0; i < (h.active ? 6 : 2); i++) {
        const age = (t * 1.743 + i / 6) % 1,
          y = 0.22 + age * (h.active ? 3.63 : 0.682)
        if (i % 2 === 0) spray(h.x, y, h.z, 0, 1.12 - 0.56 * age)
        for (let j = 0; j < 2; j++) {
          const a = i * 2.09 + j * pi
          cloud(
            h.x + Math.cos(a) * 0.841,
            y,
            h.z + Math.sin(a) * 0.68,
            0,
            (1 - age) * 1.44,
          )
        }
      }
    }
    if (h.kind === 'wave' && h.active) {
      wave(0, 0.364, h.z)
      for (let j = 0; j < 10; j++)
        heart(
          -7.2 + j * 1.6,
          0.674 + 0.165 * Math.sin(t * 8 + j),
          h.z,
          0,
          0.928,
        )
    }
    copies.end()
  }
}
