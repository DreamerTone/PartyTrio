import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'

// All models face local +Z. Keep the little ones rounded with smooth normals
// on a few rings of vertices. The frog gets the most detail.
const bean = new T.SphereGeometry(1, 8, 4)
const pea = new T.SphereGeometry(1, 6, 3)
const bead = new T.IcosahedronGeometry(1, 0)
// Shared radial normals keep the ink shell continuous around the corners.
bead.setAttribute('normal', bead.attributes.position.clone())
const dot = new T.CircleGeometry(1, 8)
const spike = new T.ConeGeometry(1, 1, 5)
const cream = 0xffefbf,
  pink = 0xff7889,
  gold = 0xffbd26,
  white = 0xffffff
const wood = 0xb7592d,
  plum = 0x352451
const lime = 0x87ee31,
  green = 0x43ce43,
  lemon = 0xcdff40
const sides = [-1, 1]

export function villagers() {
  // The hood and tunic take the tribe's colour at draw time.
  const hood = new Batch()
    .add(
      new T.CylinderGeometry(0.66, 1, 1, 6, 1, true),
      white,
      0,
      0.27,
      0,
      0.211,
      0.294,
      0.174,
      0.022,
    )
    .add(bean, white, 0, 0.571, 0, 0.32, 0.267, 0.29, 0.023)
  const face = new Batch()
    .add(bean, cream, 0, 0.577, 0.182, 0.256, 0.194, 0.145)
    .add(dot, ink, 0, 0.521, 0.317, 0.032, 0.029, 1, 0, 0.15)
    .add(bead, green, -0.061, 0.869, 0, 0.063, 0.128, 0.057, 0, 0, 0, 0.927)
    .add(bead, lemon, 0.055, 0.89, 0, 0.063, 0.149, 0.064, 0, 0, 0, -0.62)
  for (const k of sides) {
    face.add(
      dot,
      ink,
      k * 0.092,
      0.604,
      0.307,
      0.043,
      0.062,
      1,
      0,
      -0.15,
      k * 0.24,
    )
    face.add(
      dot,
      pink,
      k * 0.154,
      0.546,
      0.288,
      0.041,
      0.022,
      1,
      0,
      0.12,
      k * 0.42,
    )
  }
  const boot = new Batch().add(bead, ink, 0, 0.107, 0.025, 0.095, 0.123, 0.142)
  const mitten = new Batch().add(
    bead,
    cream,
    0,
    0,
    0,
    0.092,
    0.104,
    0.106,
    0.017,
  )
  const shaft = () =>
    new Batch().box(wood, 0, 0.104, 0, 0.05, 0.54, 0.05, 0.013)
  const farm = shaft().box(gold, 0, 0.37, 0, 0.29, 0.06, 0.064)
  for (const k of [-1, 0, 1])
    farm.box(gold, k * 0.113, 0.47, 0, 0.054, 0.175, 0.06)
  const build = shaft()
    .box(0x6885cd, 0, 0.351, 0, 0.212, 0.21, 0.406, 0.02)
    .box(gold, 0, 0.353, 0, 0.222, 0.216, 0.084)
  const raid = new Batch()
    .box(gold, 0, 0.089, 0, 0.289, 0.069, 0.089, 0.013)
    .box(0xc9fbff, 0, 0.284, 0, 0.146, 0.33, 0.066, 0.014)
    .add(spike, 0xc9fbff, 0, 0.477, 0, 0.103, 0.144, 0.052, 0.014)
  return { hood, face, boot, mitten, farm, build, raid }
}

export function cattle() {
  const body = new Batch()
    .add(bean, white, 0, 0.411, -0.059, 0.311, 0.288, 0.443, 0.025)
    .add(pea, plum, 0.101, 0.599, -0.134, 0.203, 0.139, 0.214)
    .box(gold, 0, 0.258, 0.334, 0.148, 0.163, 0.102, 0.016)
  const tail = new Batch()
    .box(cream, 0, -0.115, -0.054, 0.044, 0.27, 0.049, 0, 0.448)
    .add(bead, plum, 0, -0.251, -0.116, 0.069, 0.104, 0.066)
  const head = new Batch()
    .add(bean, white, 0, 0.048, 0.096, 0.298, 0.261, 0.237, 0.023)
    .add(pea, pink, 0, -0.048, 0.269, 0.256, 0.14, 0.144, 0.017)
  for (const k of sides) {
    body.add(
      bead,
      plum,
      k * 0.233,
      0.448,
      k * 0.115 - 0.079,
      0.111,
      0.171,
      0.182,
    )
    for (const j of sides)
      body.box(
        plum,
        k * 0.157,
        0.153,
        j * 0.208 - 0.046,
        0.117,
        0.301,
        0.133,
        0,
        j * 0.12,
      )
    head.add(
      bead,
      plum,
      k * 0.282,
      0.168,
      0.031,
      0.162,
      0.081,
      0.078,
      0,
      0,
      0,
      k * 0.26,
    )
    head.add(
      spike,
      gold,
      k * 0.165,
      0.29,
      0.055,
      0.062,
      0.188,
      0.065,
      0,
      0,
      0,
      -k * 0.389,
    )
    head.add(
      dot,
      ink,
      k * 0.114,
      0.109,
      0.286,
      0.044,
      0.054,
      1,
      0,
      -0.328,
      k * 0.43,
    )
    head.add(
      dot,
      plum,
      k * 0.089,
      -0.034,
      0.393,
      0.031,
      0.028,
      1,
      0,
      -0.24,
      k * 0.343,
    )
  }
  return { body, head, tail }
}

export function bullfrog() {
  const smile = new T.CatmullRomCurve3(
    [-1, -0.5, 0, 0.5, 1].map(
      (k) =>
        new T.Vector3(k * 0.48, 0.651 + k * k * 0.078, 0.739 - k * k * 0.12),
    ),
  )
  const body = new Batch()
    .add(
      new T.SphereGeometry(1, 12, 7),
      lime,
      0,
      0.687,
      0,
      0.936,
      0.66,
      0.748,
      0.044,
    )
    .add(shape.ball, cream, 0, 0.401, 0.316, 0.684, 0.387, 0.419)
    .add(new T.TubeGeometry(smile, 8, 0.037, 5, false), ink, 0, 0, 0, 1, 1, 1)
  for (const k of sides) {
    body.add(
      pea,
      pink,
      k * 0.569,
      0.799,
      0.541,
      0.159,
      0.083,
      0.068,
      0,
      -0.23,
      k * 0.56,
    )
    body.add(bead, ink, k * 0.092, 0.862, 0.699, 0.037, 0.036, 0.038)
    body.add(
      pea,
      green,
      k * 0.592,
      0.78,
      -0.493,
      0.178,
      0.153,
      0.095,
      0,
      0,
      -k * 0.65,
    )
    body.add(pea, green, k * 0.305, 1.095, -0.487, 0.119, 0.121, 0.103)
    body.add(pea, green, k * 0.166, 0.684, -0.697, 0.212, 0.173, 0.084)
  }
  const eye = new Batch()
    .add(bean, lime, 0, 0, 0, 0.357, 0.389, 0.314, 0.034)
    .add(shape.ball, white, 0, 0.015, 0.154, 0.322, 0.339, 0.291, 0.029)
    .add(bean, ink, 0, 0.059, 0.396, 0.181, 0.224, 0.109)
    .add(pea, white, -0.046, 0.143, 0.483, 0.067, 0.068, 0.033)
    .add(bead, white, 0.061, 0.049, 0.501, 0.023, 0.026, 0.022)
  const tongue = new Batch()
    .add(bean, 0xff4371, 0, 0, 0.483, 0.176, 0.086, 0.548, 0.018)
    .add(pea, 0xffb4ab, -0.044, 0.071, 0.629, 0.063, 0.024, 0.216)
  const arm = new Batch().add(
    bean,
    green,
    0,
    -0.2,
    0.012,
    0.143,
    0.338,
    0.148,
    0.029,
  )
  const leg = new Batch().add(
    shape.ball,
    green,
    0,
    -0.089,
    0,
    0.317,
    0.385,
    0.37,
    0.031,
  )
  for (const k of [-1, 0, 1]) {
    arm.add(
      bead,
      lemon,
      k * 0.122,
      -0.466,
      0.072,
      0.093,
      0.079,
      0.189,
      0.019,
      0,
      k * 0.395,
    )
    leg.add(
      bead,
      lemon,
      k * 0.151,
      -0.397,
      0.072,
      0.127,
      0.089,
      0.282,
      0.019,
      0,
      k * 0.391,
    )
  }
  return { body, eye, tongue, arm, leg }
}
