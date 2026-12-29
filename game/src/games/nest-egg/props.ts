import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'

export const team = [0xff626b, 0x38dfa6, 0x569efe]
const sun = 0xffc024,
  cream = 0xfff6d4,
  wood = 0xb95226,
  metal = 0x746392
const half = Math.PI / 2
const twig = new T.CylinderGeometry(1, 1, 1, 6)
const hoop = new T.TorusGeometry(1, 0.102, 4, 16)
const shell = new T.SphereGeometry(1, 14, 10)
const points = shell.attributes.position
for (let j = 0; j < points.count; j++) {
  const k = 1 - points.getY(j) * 0.21
  points.setX(j, points.getX(j) * k)
  points.setZ(j, points.getZ(j) * k)
}
shell.computeVertexNormals()

// The eyes turn towards the approaching raider.
export function birdEgg() {
  const b = new Batch()
  b.add(shell, cream, 0, 0.95, 0, 0.58, 0.8, 0.58, 0.039)
  for (const side of [-1, 1]) {
    b.add(shape.ball, ink, 0.21 * side, 1.058, 0.519, 0.064, 0.124, 0.056)
    b.add(
      shape.ball,
      0xffffff,
      0.21 * side + 0.013,
      1.103,
      0.564,
      0.028,
      0.032,
      0.021,
    )
    b.add(
      shape.ball,
      0xff8c86,
      0.34 * side,
      0.912,
      0.489,
      0.081,
      0.046,
      0.037,
      0,
      0,
      side * 0.5,
    )
  }
  b.add(shape.cone, sun, 0, 0.908, 0.627, 0.122, 0.208, 0.084, 0.016, half)
  b.add(
    shape.ball,
    0xf7c686,
    -0.18,
    1.55,
    0.303,
    0.115,
    0.127,
    0.05,
    0,
    -0.59,
    -0.43,
  )
  b.add(
    shape.ball,
    0xf7c686,
    0.07,
    1.633,
    0.253,
    0.049,
    0.055,
    0.03,
    0,
    -0.59,
    0.12,
  )
  return b
}

export function nest(color: number) {
  const b = new Batch()
  b.cyl(wood, 0, 0.09, 0, 0.67, 0.16, 0.022)
  b.add(hoop, color, 0, 0.241, 0, 0.82, 0.82, 0.82, 0.028, half)
  for (let j = 0; j < 10; j++) {
    b.setFrame(0, 0.128, 0, (j * Math.PI) / 5)
    b.box(
      j % 2 ? 0xf69a31 : 0xffcb64,
      -0.021,
      0.027,
      0.72,
      0.724,
      0.164,
      0.175,
      0.02,
      0.14,
      0,
      0.24,
    )
    if (j % 3 === 1)
      b.add(
        shape.ball,
        0x7ace51,
        0.067,
        0.163,
        0.798,
        0.096,
        0.212,
        0.067,
        0.012,
        -0.31,
        0,
        -0.7,
      )
  }
  return b
}

export function helmet() {
  const b = new Batch()
  b.add(
    new T.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, half),
    metal,
    0,
    1.34,
    0,
    0.621,
    0.56,
    0.621,
    0.033,
  )
  b.cyl(0xbec7ff, 0, 1.342, 0, 0.664, 0.124, 0.032)
  for (let i = -1; i <= 1; i++)
    b.add(
      shape.ball,
      sun,
      i * 0.361,
      1.37,
      i === 0 ? 0.654 : 0.54,
      0.051,
      0.055,
      0.051,
      0.013,
    )
  b.box(sun, 0, 1.921, 0, 0.124, 0.141, 0.549, 0.023)
  return b
}

export function stripes() {
  const b = new Batch()
  b.add(hoop, 0xff4943, 0, 1.356, 0, 0.464, 0.464, 0.464, 0.016, half)
  b.add(hoop, 0xff4943, 0, 0.562, 0, 0.562, 0.562, 0.562, 0.016, half)
  b.cyl(0xffbe57, 0, 0.103, 0, 0.708, 0.18, 0.028)
  return b
}

export function lumber() {
  const b = new Batch()
  for (const side of [-1, 1]) {
    b.add(
      twig,
      wood,
      0,
      0.116,
      0.097 * side,
      0.105,
      0.94,
      0.105,
      0.017,
      0,
      0.08 * side,
      half,
    )
    b.add(
      twig,
      0xffbc72,
      0.47,
      0.116,
      0.097 * side,
      0.077,
      0.024,
      0.077,
      0,
      0,
      0.08 * side,
      half,
    )
  }
  b.add(twig, 0xe2883f, 0, 0.265, 0, 0.09, 0.803, 0.09, 0.018, 0, -0.24, half)
  b.box(0x75d7d2, 0, 0.194, 0, 0.142, 0.347, 0.423, 0.019)
  b.add(
    shape.ball,
    0x81de4f,
    -0.244,
    0.337,
    -0.064,
    0.221,
    0.082,
    0.104,
    0.016,
    0,
    0.12,
    -0.55,
  )
  return b
}

export function bars() {
  const b = new Batch()
  for (const z of [-0.168, 0.168])
    b.box(0xfc9a15, 0, 0.136, z, 0.74, 0.238, 0.315, 0.024)
  b.box(sun, 0, 0.362, 0, 0.724, 0.208, 0.337, 0.022)
  b.box(0xfffa9a, -0.152, 0.471, 0, 0.148, 0.015, 0.282, 0, 0, -0.25)
  return b
}

export function walkway() {
  const b = new Batch()
  for (let j = 0; j < 3; j++) {
    const z = (j - 1) / 3
    b.box(
      [0xe99242, 0xffb65b, 0xf6a25a][j],
      0,
      -0.106,
      z,
      2.59,
      0.204,
      0.319,
      0.025,
    )
    for (const side of [-1, 1])
      b.box(0x633343, side * 1.008, 0.008, z, 0.089, 0.014, 0.076)
  }
  for (const side of [-1, 1]) {
    b.box(0x813d39, side * 0.948, -0.269, 0, 0.205, 0.155, 0.98, 0.02)
    b.box(0x8ad6bd, side * 1.178, 0.021, 0, 0.134, 0.044, 0.979, 0.019)
  }
  return b
}

export function hammer(heavy: boolean) {
  const b = new Batch()
  b.add(twig, wood, 0, 0.245, 0, 0.078, 0.968, 0.078, 0.019)
  b.add(twig, 0xffc860, 0, -0.179, 0, 0.115, 0.115, 0.115, 0.018)
  const head = heavy ? sun : 0xf7a058
  const cap = heavy ? 0xffe579 : 0xde6937
  b.box(head, 0, 0.699, 0, 0.365, 0.368, 0.617, 0.032)
  for (const side of [-1, 1]) {
    b.box(cap, 0, 0.699, 0.312 * side, 0.433, 0.438, 0.124, 0.028)
    b.box(
      heavy ? 0xfffcde : wood,
      0.19 * side,
      0.699,
      0,
      0.018,
      0.162,
      0.162,
      0.012,
      Math.PI / 4,
    )
  }
  return b
}
