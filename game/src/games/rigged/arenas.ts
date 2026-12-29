import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { State } from '../../kit/types'
import type { Match } from './rules'

const cream = 0xfff7da,
  gold = 0xffc12d,
  red = 0xff5254,
  teal = 0x19d2bb,
  blue = 0x35a4e4,
  pink = 0xff79ab
const sides = [-1, 1],
  tau = 2 * Math.PI,
  half = Math.PI / 2
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const bead = new T.SphereGeometry(1, 4, 2)
const log = new T.CylinderGeometry(1, 1, 1, 8)

// Yellow bath toys sit low in the water so even a low chase camera can
// orbit the outside lanes without a duck getting between it and the track.
function duck(b: Batch, cap: number) {
  const yellow = 0xffd11e
  b.oval(yellow, 0, 0.087, -0.284, 1.66, 1.48, 2.164, 0.058)
  b.oval(yellow, 0, 1.711, 0.792, 1.422, 1.374, 1.395, 0.056)
  b.add(shape.ball, yellow, 0, 0.745, -2.035, 0.721, 0.678, 0.772, 0.048, 0.332)
  b.add(shape.ball, 0xe84a30, 0, 1.425, 2.19, 0.729, 0.193, 0.516, 0.031)
  b.add(shape.ball, 0xff8a21, 0, 1.566, 2.21, 0.811, 0.209, 0.599, 0.038)
  for (const s of sides) {
    b.add(shape.ball, 0xffaf18, s * 1.4, 0.094, -0.398, 0.395, 0.831, 1.34, 0.038, -0.29)
    b.add(shape.ball, ink, s * 0.685, 1.988, 1.962, 0.171, 0.23, 0.127)
    b.add(bead, cream, s * 0.685 - 0.027, 2.08, 2.067, 0.071, 0.082, 0.054)
    b.add(shape.ball, 0xff935d, s * 0.984, 1.504, 1.742, 0.223, 0.121, 0.105)
  }
  b.cyl(cap, 0, 2.967, 0.79, 0.837, 0.24, 0.034)
  b.cyl(cream, 0, 3.227, 0.79, 0.691, 0.36, 0.025)
  b.add(shape.ball, cap, 0, 3.504, 0.79, 0.207, 0.181, 0.213)
}

function bathroom(b: Batch) {
  const porcelain = 0xd1fbff,
    grout = 0x73b8dc
  for (const s of sides) {
    // Giant ceramic wall tiles. The lip of the tub is below eye level.
    b.box(grout, s * 27, 8, 0, 0.42, 25.4, 92)
    b.box(grout, 0, 8, s * 46, 54, 25.4, 0.42)
    for (let row = 0; row < 4; row++) {
      const y = 0.3 + row * 5.702
      for (let j = -8; j < 8; j++)
        b.box(
          (j + row) % 2 ? 0x90edf4 : 0x79d8e9,
          s * 26.72,
          y,
          j * 5.708 + 2.854,
          0.29,
          5.51,
          5.555,
        )
      for (let j = -5; j < 5; j++)
        b.box(
          (j + row) % 2 ? 0x81e4ef : 0x6bcfdf,
          j * 5.315 + 2.657,
          y,
          s * 45.666,
          5.145,
          5.535,
          0.35,
        )
    }
    b.box(porcelain, s * 23.3, -2.162, 0, 6.709, 6.162, 82)
    b.box(cream, s * 23.12, 0.918, 0, 7.168, 0.626, 83.697, 0.069)
    b.box(porcelain, 0, -2.162, s * 42.244, 52.25, 6.372, 6.674)
    b.box(cream, 0, 0.923, s * 41.942, 39.119, 0.623, 7.217, 0.063)
    b.box(0x7fd6fa, s * 19.913, -2.346, 0, 0.224, 0.352, 77.939)
    b.box(0x7fd6fa, 0, -2.346, s * 38.873, 39.997, 0.352, 0.24)
    // Shampoo bottles and soap bars alternate on the ledge.
    for (let i = -3; i <= 3; i++) {
      const z = i * 10 + s * 2.5,
        c = [blue, red, gold, pink, teal][(i + 5 + s) % 5]
      if (i % 2) {
        const h = 4.04 + Math.cos(7 * i + s)
        b.cyl(c, s * 24, 1.24 + h * 0.5, z, 1.677, h, 0.069)
        b.cyl(cream, s * 24, 1.24 + h * 0.5, z, 1.714, h * 0.488)
        b.add(shape.ball, c, s * 22.316, 1.24 + h * 0.5, z, 0.137, h * 0.182, 0.637)
        b.cyl(cream, s * 24, 1.554 + h, z, 0.757, 0.617, 0.04)
        b.box(c, s * 24, 1.936 + h, z + 0.54, 0.844, 0.323, 2.152, 0.042)
      } else {
        b.box(0x5283c6, s * 23.491, 1.417, z, 4.56, 0.363, 5.96, 0.062)
        b.box(c, s * 23.491, 2.069, z, 3.51, 1.046, 4.844, 0.055)
        b.add(shape.ball, cream, s * 23.491, 2.576, z, 1.32, 0.124, 1.731)
      }
    }
  }
  // The tap is just past the finish, with a cascade in front of the rim.
  const chrome = 0x81add8
  b.cyl(chrome, 0, 4.043, -41.32, 1.123, 5.702, 0.064)
  b.cyl(cream, 0, 1.632, -41.32, 1.578, 0.758, 0.052)
  b.cyl(chrome, 0, 6.759, -38.764, 1.113, 5.156, 0.052, half)
  b.cyl(0xe0f6ff, 0, 7.449, -38.763, 0.582, 5.106, 0, half)
  for (const z of [-41.32, -36.192])
    b.oval(chrome, 0, 6.749, z, 1.124, 1.109, 1.129, 0.054)
  b.cyl(0x437198, 0, 5.994, -36.19, 1.081, 1.393, 0.045)
  b.cyl(cream, 0, 5.284, -36.19, 1.261, 0.588, 0.048)
  for (const q of sides) {
    b.cyl(chrome, 5 * q, 1.859, -41.1, 0.931, 1.279, 0.034)
    for (const a of [0, half])
      b.box(q === 1 ? red : blue, 5 * q, 2.821, -41.1, 3.596, 0.799, 1.348, 0.053, 0, a)
    b.cyl(cream, 5 * q, 3.29, -41.1, 0.637, 0.236)
  }
}

function bath(group: T.Group) {
  const room = new Batch(),
    water = new Batch(),
    stream = new Batch()
  bathroom(room)
  room.mesh(group, false)
  water.box(0x219acd, 0, -5.607, 0, 48, 1.451, 85)
  for (let i = 0; i < 178; i++) {
    const x = 18.389 * Math.sin(3.454 * i),
      z = (i % 37) * 1.996 - 35.491
    water.box(
      i % 5 ? 0x52dce8 : 0x9ff9fb,
      x,
      -4.86,
      z,
      0.576 + (i % 4) * 0.637,
      0.032,
      0.083 + 0.037 * (i % 3),
    )
  }
  const ripples = water.mesh(group, false, flat)
  // Soap suds are piled up at the edges. Leave deep blue under the gaps.
  for (let i = 0; i < 64; i++) {
    const s = i % 2 ? 1 : -1,
      r = 1.08 + 0.631 * Math.cos(i * 1.317)
    stream.add(
      shape.ball,
      i % 3 ? 0xe7ffff : 0xbbfaff,
      s * (17.954 + Math.sin(i * 7.12)),
      -4.472,
      -36.1 + Math.floor(i / 2) * 2.29,
      1.68,
      r,
      2.123,
    )
  }
  stream.cyl(0x60dfff, 0, 0.173, -36.192, 0.921, 9.951)
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5
    stream.cyl(
      0xbaffff,
      0.89 * Math.cos(a),
      0.133,
      -36.192 + 0.89 * Math.sin(a),
      0.066,
      9.866,
    )
  }
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11
    stream.add(
      shape.ball,
      0xeaffff,
      Math.sin(a) * 1.714,
      -4.38,
      -36.192 + 1.794 * Math.cos(a),
      1.294,
      1.357 + 0.531 * Math.cos(i * 3.71),
      1.224,
    )
  }
  stream.mesh(group, false, flat)
  const toys: { s: number; i: number; m: T.Mesh; z: number }[] = []
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const b = new Batch(),
        z = (i - 1) * 20 + s * 3.375
      duck(b, [red, teal, pink, blue][i + Number(s > 0)])
      const m = b.mesh(group, false)
      m.scale.setScalar(1.32)
      m.position.set(s * 13.516, -4.436, z)
      toys.push({ s, i, m, z })
    }
  const soap = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
    toneMapped: false,
  })
  const suds = [0, 1].map((k) => {
    const air = new Batch(),
      spec = new Batch()
    for (let j = 0; j < 12; j++) {
      const x = (j % 2 ? 1 : -1) * (11.41 + ((j + k * 5) % 4) * 1.829),
        y = -1.76 + Math.sin(j * 7.296 + k) * 3.828,
        z = j * 5.572 - 32.97 + 3.171 * k
      const r = 0.38 + ((j + k) % 3) * 0.251
      air.add(shape.ball, j % 3 ? 0xaffcff : 0xffa8db, x, y, z, r, r, r)
      spec.add(
        bead,
        cream,
        x - r * 0.397,
        y + r * 0.613,
        z + r * 0.59,
        r * 0.143,
        r * 0.221,
        r * 0.194,
      )
      spec.add(
        bead,
        cream,
        x - r * 0.091,
        y + r * 0.72,
        z + r * 0.645,
        r * 0.087,
        r * 0.096,
        r * 0.079,
      )
    }
    const cloud = new T.Group()
    group.add(cloud)
    air.mesh(cloud, false, soap)
    spec.mesh(cloud, false, flat)
    return cloud
  })
  return (t: number) => {
    ripples.position.set(
      0.724 * Math.sin(t * 0.751),
      0.076 * Math.cos(t * 1.656),
      0.401 * Math.cos(t * 0.631),
    )
    for (const { s, i, m, z } of toys) {
      const a = t * 0.992 + i * 7.65 + s
      m.position.set(
        (13.516 + Math.sin(a * 0.71) * 0.632) * s,
        -4.436 + 0.149 * Math.cos(a * 1.844),
        z + 0.735 * Math.sin(a * 0.517),
      )
      m.rotation.set(
        0.064 * Math.sin(a * 2.11),
        -s * 0.913 + Math.cos(a * 0.651) * 0.28,
        0.064 * Math.sin(a * 1.953),
      )
    }
    for (const [n, b] of suds.entries()) {
      const a = t * 0.836 + n * 3.247
      b.position.set(
        0.673 * Math.sin(a * 0.812),
        2.57 + 1.973 * Math.sin(a),
        0.657 * Math.sin(a * 0.554),
      )
    }
  }
}

function treehouse(b: Batch, roof: number) {
  const bark = 0x703b2e,
    rail = 0xe29546
  b.add(log, bark, 0, -6.057, 0, 1.607, 12.21, 1.632, 0.059)
  b.add(log, bark, 0, 4.168, -2.668, 1.021, 10.273, 1.036)
  for (const s of sides) {
    b.box(0x9e5537, s * 2.123, -2.758, 0, 0.569, 4.131, 0.724, 0.041, 0, 0, -s * 0.577)
    b.add(shape.ball, 0x379350, s * 2.594, 8.683, -2.666, 4.294, 2.236, 3.557)
    b.add(shape.ball, 0x7cc644, s * 1.214, 10.722, -2.111, 3.356, 2.223, 3.026)
  }
  b.box(bark, 0, -0.702, 0, 7.867, 0.794, 6.707, 0.053)
  for (let j = -3; j <= 3; j++)
    b.box(j % 2 ? rail : 0xf1aa58, j * 1.009, -0.211, 0, 0.986, 0.294, 6.923, 0.022)
  b.box(0xe7a452, 0, 1.547, -0.348, 4.919, 3.29, 4.493, 0.061)
  b.add(shape.prism, 0xffce74, 0, 3.657, -0.348, 2.922, 4.507, 1.586, 0, -half, 0, 0)
  b.box(bark, 0, 1.151, 1.973, 1.203, 2.436, 0.225, 0.028)
  b.box(0x663242, 0, 1.097, 2.124, 0.895, 2.127, 0.14)
  b.add(bead, gold, 0.276, 1.108, 2.207, 0.126, 0.109, 0.11)
  for (const s of sides) {
    b.box(roof, s * 1.474, 4.062, -0.356, 3.854, 0.415, 5.805, 0.073, 0, 0, -s * 0.674)
    b.box(bark, s * 1.474, 4.038, 2.594, 3.899, 0.353, 0.247, 0.028, 0, 0, -s * 0.674)
    b.box(bark, s * 2.314, 1.589, 1.967, 0.206, 3.367, 0.247)
    b.box(bark, s * 1.513, 1.867, 1.932, 1.29, 1.46, 0.188, 0.022)
    b.box(0xffe972, s * 1.513, 1.867, 2.044, 1.117, 1.296, 0.091)
    b.box(bark, s * 1.512, 1.856, 2.114, 0.086, 1.379, 0.084)
    b.box(bark, s * 1.512, 1.856, 2.114, 1.224, 0.102, 0.091)
    b.box(cream, s * 1.516, 1.032, 2.164, 1.481, 0.217, 0.423)
    b.box(bark, s * 3.163, 0.551, 3.16, 0.21, 1.192, 0.233, 0.028)
    b.box(rail, s * 1.926, 1.139, 3.16, 2.736, 0.19, 0.242, 0.023)
    b.box(0xd75a3c, s * 2.801, 0.113, 3.03, 0.684, 0.354, 0.489)
    b.box(0x38753a, s * 2.845, 0.796, 3.034, 0.146, 1.129, 0.127)
    for (let j = 0; j < 4; j++)
      b.add(
        bead,
        j % 2 ? 0x88ce48 : 0x429849,
        s * (2.62 + (j % 2) * 0.476),
        0.405 + 0.311 * j,
        3.035,
        0.254,
        0.466,
        0.221,
        0,
        0,
        0,
        s * (j % 2 ? 0.528 : -0.528),
      )
  }
  b.add(log, roof, 0, 5.274, -0.368, 0.269, 5.827, 0.247, 0, half)
  b.box(bark, -1.823, 5.127, -1.432, 0.717, 1.863, 0.727)
  b.box(cream, -1.823, 6.172, -1.432, 0.946, 0.308, 0.933)
  for (let j = 0; j < 7; j++)
    b.box(rail, 0, -0.607 - j * 0.873, 3.459, 1.218, 0.179, 0.19, 0.026)
  for (const q of sides) b.box(bark, q * 0.594, -3.216, 3.457, 0.135, 6.971, 0.171)
}

function bridge(b: Batch) {
  const sag = (z: number) => -0.209 - 1.213 * Math.cos((z * Math.PI) / 11)
  for (let i = -5; i <= 5; i++) {
    const y = sag(i),
      tilt = Math.atan(sag(i - 0.5) - sag(i + 0.5))
    b.box(i % 2 ? 0xd59247 : 0xe99459, 0, y, i, 2.221, 0.212, 0.917, 0.027, tilt)
    for (const q of sides) {
      if (i % 2 === 0) b.box(0x924433, q * 1.041, y + 0.597, i, 0.1, 1.294, 0.123)
      b.box(0xffc780, q * 1.041, y + 1.202, i, 0.114, 0.124, 1.061, 0, tilt)
    }
  }
}

function wood(group: T.Group) {
  const forest = new Batch()
  forest.box(0x175d56, 0, -11.266, 0, 157, 1.649, 168)
  // A shaded lower canopy fills the gaps. The brighter tree crowns and
  // bridges frame the playable tiles from higher up on either side.
  for (let j = 0; j < 98; j++) {
    const a = j * 2.399,
      b = 12 + (j % 10)
    const x = b * Math.sin(a),
      z = (j % 15) * 5.173 - 36.201
    forest.add(
      shape.ball,
      [0x35935b, 0x226d50, 0x197860][j % 3],
      x,
      -9.28 + Math.cos(j * 5.722),
      z,
      5.291,
      2.883,
      5.023,
    )
  }
  for (const s of sides)
    for (let j = 0; j < 14; j++) {
      const x = s * (24.233 + Math.cos(j * 2.17) * 1.932)
      forest.add(
        shape.ball,
        [0x33885a, 0x3caa53, 0x198564][j % 3],
        x,
        -9.067 + Math.sin(j * 3.245 + s),
        j * 5.05 - 32.825,
        6.77,
        3.761,
        6.323,
      )
    }
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24,
      d = 39 + (j % 5) * 3.671,
      x = d * Math.sin(a),
      z = d * 1.413 * Math.cos(a)
    forest.setFrame(x, 0, z, a)
    forest.add(log, 0x236065, 0, -0.443, 0, 2.12, 21.033, 2.12)
    for (const q of sides)
      forest.add(
        shape.ball,
        q > 0 ? 0x2f9466 : 0x288779,
        q * 3.828,
        6.763 + q * 1.786,
        0,
        8.69,
        6.029,
        6.87,
      )
  }
  forest.mesh(group, false)
  const rows: T.Mesh[] = []
  for (const s of sides) {
    const b = new Batch()
    // Both houses and bridges sway as one about a common pivot at root level.
    for (let i = 0; i < 4; i++) {
      b.setFrame(25.314 * s, 9.11, i * 18 - 27, -s * half)
      treehouse(b, [red, blue, gold, pink][(i + Number(s > 0)) % 4])
      if (i !== 3) {
        b.setFrame(25.314 * s, 9.11, i * 18 - 18)
        bridge(b)
      }
    }
    b.setFrame(0, 9.11, s * 42.433, s > 0 ? Math.PI : 0)
    treehouse(b, s > 0 ? blue : red)
    const m = b.mesh(group, false)
    m.position.y = -10.937
    rows.push(m)
  }
  const leaves: T.Mesh[] = []
  for (let k = 0; k < 4; k++) {
    const b = new Batch()
    for (let i = 0; i < 30; i++) {
      const x = (10.774 + ((i * 7) % 13)) * (i % 2 ? 1 : -1),
        y = Math.sin(i * 7.71) * 4.971,
        z = i * 2.131 - 30.531
      b.add(
        bead,
        [0xfac02a, 0xbfe53b, 0x5deb99][i % 3],
        x,
        y,
        z,
        0.153,
        0.071,
        0.387,
        0,
        i * 0.918,
        i * 2.11,
      )
    }
    leaves.push(b.mesh(group, false))
  }
  return (t: number, d: Match) => {
    const wind = d.wind / 3.4
    for (const [i, m] of rows.entries())
      m.rotation.z = -0.027 * wind + 0.009 * Math.sin(t * 1.183 + i * 2.771)
    for (const [i, m] of leaves.entries()) {
      const a = t * 0.907 + i * 2.372
      // Integral of the gameplay gust. Drifting leaves track the direction
      // of the push, including the short lull before the wind changes.
      const drift =
        d.stage === 'race' ? -2.38 * Math.cos(d.ticks / 21) : 0.77 * Math.sin(a)
      m.position.set(drift, 0.649 + 2.411 * Math.cos(a), 1.308 * Math.sin(a * 0.693))
      m.rotation.z = 0.046 * Math.sin(a * 2.41)
    }
  }
}

function night(group: T.Group) {
  const sky = new T.SphereGeometry(105, 26, 32)
  const shade = new T.Color(),
    zenith = new T.Color(0x1c164f),
    colors = []
  const pos = sky.attributes.position
  for (let i = 0; i < pos.count; i++) {
    shade.setHex(0x8c3269).lerp(zenith, Math.min(1, Math.max(0, pos.getY(i) / 31)))
    colors.push(shade.r, shade.g, shade.b)
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const dome = new T.Mesh(
    sky,
    new T.MeshBasicMaterial({
      side: T.BackSide,
      vertexColors: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  )
  dome.renderOrder = -20
  group.add(dome)
  const stars = new Batch()
  for (let i = 0; i < 186; i++) {
    const a = i * 2.398,
      y = 6 + (i % 29) * 1.131
    stars.add(
      bead,
      i % 4 ? cream : 0xffb077,
      53 * Math.sin(a),
      y,
      53 * Math.cos(a),
      0.093,
      0.142,
      0.089,
    )
  }
  stars.mesh(
    group,
    false,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }),
  )
}

function volcano(group: T.Group) {
  night(group)
  const rock = new Batch(),
    glow = new Batch(),
    river = new Batch()
  const orange = 0xff641c,
    fire = 0xffb533,
    lava = 0xe53327,
    coal = 0x341c4e
  river.box(lava, 0, -5.43, 0, 158, 1.074, 166)
  // Amber sheets of moving lava carry dark fragments of crust.
  for (let j = 0; j < 119; j++) {
    const x = 18 * Math.cos(j * 1.947),
      z = (j % 21) * 4.071 - 40.243
    river.add(log, orange, x, -4.9, z, 1.642, 0.153, 2.473, 0, 0, j * 3.17)
    river.add(
      bead,
      j % 4 ? fire : 0x842242,
      x,
      -4.738,
      z,
      0.972,
      0.176,
      1.138,
      0,
      0,
      j * 3.17,
    )
  }
  const current = river.mesh(group, false, flat)
  // Hexagonal basalt shelves flank the course below camera height.
  const column = new T.CylinderGeometry(1, 1, 1, 6)
  for (const s of sides)
    for (let j = 0; j < 24; j++) {
      const x = s * (15.947 + 1.194 * Math.cos(j * 7.917)),
        z = j * 3.451 - 39.571
      const h = 2.36 + 2.75 * (0.5 + 0.5 * Math.cos(j * 4.723 + s)),
        r = 1.438 + 0.381 * Math.sin(j * 3.98)
      rock.add(column, coal, x, h / 2 - 5.409, z, r, h + 1.21, r, 0.056)
      rock.add(column, 0x593368, x, h - 4.697, z, 1.027 * r, 0.531, 1.027 * r)
      glow.add(column, fire, x, h - 5.079, z, 1.024 * r, 0.191, 1.024 * r)
      rock.add(column, 0x542454, x + 2.213 * s, -3.223, z + 1.22, r, 4.5, r)
    }
  const crater = new T.CylinderGeometry(2.3, 8.6, 13.75, 16)
  const vents = [
    [0, -46.5],
    [0, 46.5],
  ]
  for (const s of sides) for (const z of [-19.93, 0, 19.93]) vents.push([s * 31.769, z])
  for (const [x, z] of vents) {
    rock.add(crater, coal, x, 1.375, z, 1, 1, 1, 0.057)
    glow.cyl(orange, x, 8.17, z, 2.481, 0.486)
    glow.cyl(fire, x, 8.476, z, 2.107, 0.361)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        rad = 5.473
      glow.setFrame(x + rad * Math.sin(a), 1.375, z + rad * Math.cos(a), a, -0.4297)
      glow.box(lava, 0, 0, 0, 0.783 + (i % 3) * 0.28, 15.149, 0.188)
      glow.box(fire, 0, 1.443, 0.107, 0.303, 12.119, 0.098)
    }
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5
      rock.add(
        shape.ball,
        0x51204d,
        x + 1.427 * Math.sin(a),
        12.086 + j * 1.624,
        z + 1.653 * Math.cos(a),
        2.671 + j * 0.511,
        2.516 + j * 0.57,
        2.843 + j * 0.639,
      )
    }
  }
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36
    rock.add(
      shape.cone,
      j % 3 ? 0x2a194b : 0x512761,
      49 * Math.sin(a),
      0.835,
      61 * Math.cos(a),
      6.273,
      12.493 + (j % 5) * 6.657,
      7.993,
    )
  }
  rock.mesh(group, false)
  glow.mesh(group, false, flat)
  const sparks: T.Mesh[] = []
  for (let k = 0; k < 3; k++) {
    const b = new Batch()
    for (const [x, z] of vents)
      for (let j = 0; j < 11; j++) {
        const a = (tau * j) / 11 + 0.81 * k,
          r = 0.481 + (j % 3) * 0.46
        b.add(
          bead,
          j % 3 ? fire : orange,
          x + r * Math.cos(a),
          7.318 + (j % 4) * 0.718,
          z + r * Math.sin(a),
          0.34,
          0.792,
          0.354,
        )
      }
    for (let j = 0; j < 63; j++) {
      const x = (10.174 + (j % 12)) * (j % 2 ? 1 : -1),
        z = j * 1.287 - 39.905
      b.add(
        bead,
        j % 2 ? gold : orange,
        x,
        -3.05 + (j % 7) * 1.245,
        z,
        0.074,
        0.194,
        0.071,
      )
    }
    sparks.push(b.mesh(group, false, flat))
  }
  // Steam jets erupt just outside the playable strip in time with the wave.
  const steam = new Batch()
  for (const s of sides)
    for (let j = -3; j <= 3; j++) {
      const x = (10.983 + j * 0.476) * s,
        h = 5.27 - Math.abs(j) * 0.706
      steam.add(log, j % 2 ? fire : orange, x, h * 0.5 - 5.5, j * 0.089, 0.391, h, 0.352)
      steam.add(bead, cream, x, h - 4.763, j * 0.092, 0.133, 0.309, 0.147)
    }
  const jets = steam.mesh(group, false, flat)
  return (t: number, d: Match) => {
    current.position.set(
      Math.sin(t * 0.848) * 1.083,
      0.082 * Math.sin(t * 1.87),
      0.669 * Math.sin(t * 1.513),
    )
    for (const [i, cloud] of sparks.entries()) {
      const a = 2.747 * t + (i * tau) / 3
      cloud.position.set(
        0.588 * Math.sin(a * 0.477),
        0.782 + 2.256 * Math.sin(a),
        Math.cos(a * 0.327) * 0.861,
      )
    }
    jets.visible = d.stage === 'race' && d.lava >= -22
    jets.position.set(0, -0.311 + 0.319 * Math.sin(t * 21.974), d.lava)
  }
}

export function arenas(scene: T.Scene) {
  const locations = [bath, wood, volcano].map((build) => {
    const group = new T.Group()
    scene.add(group)
    return { group, update: build(group) }
  })
  const sky = new T.Color()
  const fog = new T.Fog(0xd7ffff, 19, 74)
  scene.fog = fog
  scene.background = sky
  const sun = scene.children.find(
    (child): child is T.DirectionalLight => child instanceof T.DirectionalLight,
  )
  return (t: number, s: State) => {
    const d = s.data as Match
    const id = d.arena
    sky.setHex([0xcaefff, 0xadefdd, 0x8c3269][id])
    fog.color.copy(sky)
    fog.near = id === 0 ? 26 : 18
    fog.far = id === 0 ? 84 : 75
    if (sun) sun.color.setHex([0xfff3db, 0xffe8a8, 0xffb489][id])
    for (const [i, room] of locations.entries()) {
      room.group.visible = i === id
      if (room.group.visible) room.update(t, d)
    }
  }
}
