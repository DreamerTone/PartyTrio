import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { Player, State } from '../../kit/types'
import { path, type Match } from './rules'

const half = Math.PI / 2,
  turn = Math.PI * 2,
  signs = [-1, 1],
  vanilla = 0xfff7da,
  caramel = 0xffa82b,
  raspberry = 0xf7446b,
  cherry = 0xff3633,
  mint = 0x22d4af,
  cocoa = 0x6a3546,
  leaf = 0x16b174
const flat = new T.PlaneGeometry(1, 1),
  dot = new T.CircleGeometry(1, 8),
  bun = new T.SphereGeometry(1, 7, 4),
  seed = new T.SphereGeometry(1, 5, 3),
  barrel = new T.CylinderGeometry(1, 1, 1, 8),
  slope = new T.CylinderGeometry(0.71, 1, 1, 8)
const skyMaterial = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    toneMapped: false,
    side: T.BackSide,
  }),
  cloudMaterial = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    toneMapped: false,
  })

const days = [
  { sky: 0x9aeafa, top: 0x4597f8, sun: 0xffead7, ground: 0xf6ba97 },
  { sky: 0xffcf88, top: 0x9676e6, sun: 0xffd69d, ground: 0xfdac81 },
  { sky: 0xffb49a, top: 0x8c74ed, sun: 0xffdcc2, ground: 0xf0babb },
]

function horizon(parent: T.Group, k: number) {
  const g = new T.CylinderGeometry(119, 119, 100, 28, 10, true)
  const c = new T.Color(),
    sky = new T.Color(days[k].top),
    colors = []
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    c.setHex(days[k].sky).lerp(sky, T.MathUtils.clamp(p.getY(i) / 32, 0, 1))
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  parent.add(new T.Mesh(g, skyMaterial))
  const b = new Batch()
  for (let i = 0; i < 13; i++) {
    const a = (turn * i) / 13,
      h = 4 + 4 * Math.sin(i * 8.31)
    b.setFrame(80 * Math.sin(a), h, 80 * Math.cos(a), a)
    for (let j = -1; j <= 1; j++)
      b.add(
        bun,
        [0xfff7e1, 0xffddb5, 0xffd1be][k],
        j * 5.6,
        j ? 0 : 1.3,
        0,
        7.5,
        j ? 1.64 : 3.66,
        5,
      )
  }
  const bank = b.mesh(parent, false, cloudMaterial)
  return (t: number) => {
    bank.rotation.y = t * 0.006
  }
}

// Decals share the shadows of the surface below them. Keep the play field
// level all the way out to the curb, even where sand covers the last planks.
function paint(
  b: Batch,
  color: number,
  x: number,
  z: number,
  w: number,
  d: number,
  y = 0.007,
  yaw = 0,
) {
  b.add(flat, color, x, y, z, w, d, 1, 0, -half, yaw)
}

function road(parent: T.Group, k: number) {
  const b = new Batch()
  const edge = [0xffdebe, 0xf1ac64, 0xffcf89][k]
  // A single ground layer, in short, adjoining strips. A giant quad under
  // the entire road can fight the asphalt for depth on a grazing camera.
  if (k === 2) {
    for (const side of signs) paint(b, edge, 11.95 * side, 0, 10.1, 56, 0)
    paint(b, edge, 0, -20, 13.8, 16, 0)
    for (let j = 0; j < 8; j++) paint(b, 0x9c615e, 0, j * 5 - 9.5, 13.8, 5, 0)
    for (let i = 0; i < 40; i++) {
      const x = Math.sin(i * 3.72) * 4,
        z = i - 11.5
      for (const s of signs) {
        const w = 6.87 - s * x
        paint(
          b,
          [0xd58c68, 0xd68c6f, 0xdd976e, 0xd88e67][(i * 3 + s + 1) % 4],
          x + s * w * 0.5,
          z,
          w - 0.035,
          0.975,
          0.006,
        )
        paint(b, 0x9c615e, x + s * 0.21, z, 0.066, 0.066, 0.011)
      }
    }
    for (let i = -4; i <= 4; i++)
      b.add(
        dot,
        edge,
        i * 1.56,
        0.011,
        -12.3,
        1.68,
        1.36 + 0.67 * Math.cos(i * 2.36),
        1,
        0,
        -half,
      )
  } else {
    for (let i = -8; i < 8; i++) {
      const z = i * 8 + 4
      paint(b, k ? 0xcd7758 : 0x777391, 0, z, 8.62, 8, 0)
      for (const s of signs) {
        paint(b, k ? 0xda8150 : 0x827e9e, s * 5.605, z, 2.59, 8, 0)
        paint(b, edge, s * 12.95, z, 12.1, 8, 0)
      }
    }
    for (const s of signs) {
      paint(b, edge, s * 57.5, 0, 77, 128, 0)
      paint(b, edge, 0, s * 80, 192, 32, 0)
      if (!k) {
        paint(b, 0xc18486, s * 6.94, 0, 0.13, 96)
        for (let j = -12; j <= 12; j++)
          paint(b, 0xecbdac, s * 8.23, 2 * j, 2.45, 0.047)
      }
    }
  }
  for (const s of signs) {
    const length = k === 2 ? 34 : 48
    paint(b, vanilla, 6.49 * s, 24 - length / 2, 0.13, length, 0.012)
    paint(
      b,
      k === 2 ? 0xffcf7a : 0xffb64f,
      6.25 * s,
      24 - length / 2,
      0.075,
      length,
      0.012,
    )
    if (k === 0) {
      // A crosswalk at each end carries the street beyond the playable curb.
      for (let i = 0; i < 14; i++)
        paint(b, 0xffefd6, (i - 6.5) * 0.957, s * 26, 0.566, 2.41, 0.011)
      for (let i = 0; i < 10; i++)
        paint(b, vanilla, 0, s * (29 + i * 2.55), 0.191, 1.41, 0.011)
    }
    // The raised curb starts beyond the players' radius.
    b.box(ink, s * 9.73, 0.027, 0, 0.67, 0.137, 48.06)
    for (let i = 0; i < 32; i++)
      b.box(
        i % 2 ? vanilla : [raspberry, 0xda5035, 0x008d96][k],
        s * 9.73,
        0.113,
        i * 1.5 - 23.25,
        0.61,
        0.206,
        1.48,
      )
    for (let i = 0; i < 60; i++) {
      const z = i * 0.804 - 23.8,
        x = s * (5.38 + 3.56 * ((i * 0.618) % 1))
      if ((k === 0 && x * s > 6.79) || Math.abs(x * s - 6.36) < 0.38) continue
      const sand = k === 2 && (z < -10.4 || x * s > 6.9)
      const c = sand
        ? 0xe9a560
        : [0x9991ac, x * s > 6.9 ? 0xcb8051 : 0xe79053, 0xbd765f][k]
      b.add(dot, c, x, 0.014, z, 0.106, 0.051, 1, 0, -half)
      b.add(dot, c, x - 0.12, 0.014, z + 0.106, 0.043, 0.033, 1, 0, -half)
    }
  }
  for (const sign of signs) {
    for (let i = -8; i <= 8; i++)
      paint(b, vanilla, i * 1.06, sign * 24, 0.6, 0.106, 0.011)
    for (let i = -7; i <= 7; i++)
      paint(
        b,
        (i + 7 + (sign + 1) / 2) % 2 ? ink : vanilla,
        i * 0.72,
        -19.04 + sign * 0.18,
        0.718,
        0.36,
        0.016,
      )
  }
  b.mesh(parent, false)
}

// Bake the three possible paths in vanilla and both choices in gate colors
// for the fork. Reuse the truck path so the turn and its arrows agree.
function routes(scene: T.Scene) {
  return [-1, 0, 1, 0, 1].map((route, index) => {
    const pigment = index < 3 ? vanilla : route ? 0xffbc28 : 0x21f2bf
    const b = new Batch()
    for (let j = 1; j < 17; j++) {
      const p = j / 17,
        center = path(route, p),
        step = path(route, p + 0.001)
      const yaw = Math.atan2(center.x - step.x, center.z - step.z)
      b.setFrame(center.x, 0, center.z, yaw)
      for (let layer = index < 3 ? 1 : 0; layer <= 1; layer++) {
        const color = layer ? pigment : 0x593751,
          y = layer ? 0.018 : 0.014
        if (j % 3)
          paint(b, color, 0, 0, layer ? 0.21 : 0.315, layer ? 0.97 : 1.092, y)
        else
          for (const s of signs)
            paint(
              b,
              color,
              0.281 * s,
              0,
              layer ? 0.23 : 0.33,
              layer ? 0.82 : 0.938,
              y,
              0.89 * s,
            )
      }
    }
    return b.mesh(scene, false)
  })
}

// All façades face local +Z. There is enough room under each striped awning
// for a display case of three flavors and a matching glass door.
const arch = new T.CircleGeometry(1, 8, 0, Math.PI)
function parlour(b: Batch, n: number) {
  const wall = [0xff8899, 0x84ddcb, 0xffbc54, 0xb495fc][n]
  const trim = [0xef2a67, 0x00a8ae, 0xfb5524, 0x8066e3][n]
  const windows = 0x33587f,
    shine = 0x6cceda
  const h = [7.31, 9.4, 7.9, 6.93][n]
  b.box(wall, 0, h / 2 - 0.06, -4.3, 11.91, h, 8.6, 0.059)
  b.box(vanilla, 0, h - 0.15, -4.3, 12.15, 0.54, 9.18, 0.042)
  b.box(trim, 0, h + 0.27, -4.3, 11.87, 0.36, 8.89)
  b.box(vanilla, 0, 0.19, 0, 11.9, 0.38, 0.42)
  b.box(windows, 0, 1.69, 0.16, 10.9, 2.84, 0.17, 0.038)
  b.box(trim, -2.68, 1.54, 0.31, 2.22, 3.13, 0.26, 0.049)
  b.box(shine, -2.68, 1.96, 0.455, 1.73, 1.79, 0.05)
  b.add(seed, caramel, -1.82, 1.22, 0.54, 0.13, 0.13, 0.16)
  for (const x of [-4.54, -0.59, 1.05, 2.72, 4.43]) {
    b.add(flat, shine, x, 2.41, 0.26, 1.57, 1.11, 1)
    b.add(flat, vanilla, x - 0.43, 2.47, 0.27, 0.174, 0.977, 1, 0, 0, 0, -0.51)
  }
  b.box(vanilla, 1.89, 0.52, 0.34, 6.68, 0.86, 0.49)
  b.box(trim, 1.89, 1.03, 0.46, 6.85, 0.21, 0.9, 0.041)
  for (let i = 0; i < 3; i++) {
    const x = 1.89 + (i - 1) * 1.96
    b.add(
      bun,
      [raspberry, mint, caramel][(i + n) % 3],
      x,
      1.38,
      0.498,
      0.61,
      0.41,
      0.43,
    )
    b.box(vanilla, x, 1.253, 0.51, 1.46, 0.301, 0.739, 0.023)
  }
  for (let i = -6; i <= 6; i++) {
    const color = i % 2 ? vanilla : trim
    b.box(color, 0.858 * i, 3.42, 0.946, 0.855, 0.18, 2.21, 0, 0.361)
    b.box(color, 0.858 * i, 2.846, 1.927, 0.853, 0.396, 0.205)
    b.add(
      arch,
      color,
      0.858 * i,
      2.709,
      2.031,
      0.42,
      0.267,
      1,
      0,
      0,
      0,
      Math.PI,
    )
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 3.39,
      y = h - 2.14
    b.box(vanilla, x, (y + 4.24) / 2, 0.028, 2.127, y - 4.24, 0.145)
    b.add(arch, vanilla, x, y, 0.103, 1.06, 1.06, 1)
    b.box(windows, x, (y + 4.24) / 2, 0.13, 1.746, y - 4.24, 0.119)
    b.add(arch, shine, x, y, 0.2, 0.87, 0.87, 1)
    b.box(vanilla, x, (y + 4.96) / 2, 0.21, 0.088, y - 3.5, 0.105)
    b.box(trim, x, 4.254, 0.24, 2.32, 0.178, 0.57, 0.032)
  }
  // A double scoop on a bracket, with a cherry, stalk and candy sprinkles.
  b.box(cocoa, 4.84, 4.755, 1.6, 0.17, 0.221, 3.32, 0.022)
  b.add(
    shape.cone,
    caramel,
    4.84,
    4.535,
    2.95,
    0.814,
    2.07,
    0.814,
    0.046,
    Math.PI,
  )
  b.add(barrel, vanilla, 4.84, 5.43, 2.95, 0.838, 0.221, 0.838, 0.036)
  b.add(shape.ball, trim, 4.84, 5.985, 2.95, 1.095, 0.921, 1.095, 0.047)
  b.add(
    shape.ball,
    n % 2 ? 0xffb8db : 0x8ffdd1,
    4.84,
    6.923,
    2.95,
    0.843,
    0.857,
    0.843,
    0.036,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8
    b.box(
      i % 2 ? vanilla : caramel,
      4.84 + 1.038 * Math.sin(a),
      6.127,
      2.95 + 1.038 * Math.cos(a),
      0.319,
      0.108,
      0.111,
      0,
      0,
      a,
      Math.sin(i * 8) * 0.89,
    )
  }
  b.add(bun, cherry, 4.82, 7.768, 2.95, 0.351, 0.356, 0.35, 0.023)
  b.box(cocoa, 4.71, 8.231, 2.95, 0.071, 0.458, 0.059, 0, 0, 0, 0.43)
}
function planter(b: Batch) {
  b.add(slope, cocoa, 0, 0.323, 0, 0.86, 0.71, 0.86, 0.031, Math.PI)
  b.add(barrel, vanilla, 0, 0.66, 0, 0.96, 0.215, 0.96, 0.029)
  b.add(barrel, cocoa, 0, 1.52, 0, 0.202, 2.13, 0.202)
  b.add(bun, leaf, 0, 2.79, 0, 1.376, 1.33, 1.364, 0.048)
  b.add(bun, 0x85d92e, -0.16, 3.69, 0, 1.13, 0.87, 1.057)
  for (let i = 0; i < 6; i++) {
    const a = (turn * i) / 6
    b.add(
      seed,
      0xff9252,
      1.26 * Math.sin(a),
      2.97 + 0.232 * Math.cos(i * 7.37),
      1.26 * Math.cos(a),
      0.245,
      0.25,
      0.245,
    )
  }
}
type Wings = (side: number, z: number, yaw: number) => T.Group
function town(parent: T.Group, wing: Wings): undefined {
  const city = new Batch()
  for (let i = 0; i < 26; i++) {
    const a = (turn * i) / 26,
      h = 11 + 7 * Math.cos(i * 9.73)
    city.setFrame(38 * Math.sin(a), 0, 58 * Math.cos(a), a)
    city.box(
      [0xb8a0cb, 0x80cbe0, 0xedbeb7][i % 3],
      0,
      h / 2 - 0.03,
      0,
      12.07,
      h,
      10.22,
    )
    city.box(0xf7eaf0, 0, h, 0, 12.65, 0.742, 10.44)
    for (let j = 1; j * 3 < h; j++)
      city.box(0x9298bc, 0, j * 3 - 0.68, 0, 12.11, 1.354, 10.26)
  }
  for (const s of signs) {
    const end = new Batch()
    city.setFrame(0, 0, s * 43, s < 0 ? 0 : Math.PI)
    for (const sign of signs) {
      end.setFrame(sign * 12.85, 0, 0)
      parlour(end, sign < 0 ? 1 : 3)
      end.setFrame(sign * 10.166, 0, 3.183)
      planter(end)
      city.box(0x3a244b, sign * 9.211, 3.028, 0, 4.516, 6.2, 5.355)
      city.box(0xf05676, sign * 8.621, 2.882, 2.695, 2.848, 5.911, 0.924, 0.068)
      for (let j = 0; j < 3; j++)
        city.box(
          vanilla,
          sign * 8.621,
          j * 1.86 + 1.079,
          3.23,
          2.879,
          0.882,
          0.214,
        )
    }
    city.box(0xe34a72, 0, 6.673, 0, 23.87, 2.543, 5.556, 0.082)
    city.box(vanilla, 0, 8.156, 0, 24.41, 0.647, 6.372, 0.056)
    for (let i = -4; i <= 4; i++) {
      city.add(
        bun,
        i % 2 ? mint : raspberry,
        i * 2.534,
        6.766,
        2.872,
        0.919,
        0.91,
        0.27,
        0.037,
      )
      city.add(
        shape.cone,
        caramel,
        i * 2.534,
        6.169,
        3.013,
        0.371,
        0.714,
        0.15,
        0.033,
        Math.PI,
      )
      city.add(seed, vanilla, i * 2.534, 6.829, 3.114, 0.433, 0.364, 0.184)
    }
    end.mesh(wing(0, 33.3 * s, s < 0 ? 0 : Math.PI), false)
    for (let j = 0; j < 4; j++) {
      const z = 12 * j - 18,
        shop = wing(s, z, -s * half)
      const b = new Batch()
      b.setFrame(0, 0, -14.12)
      parlour(b, (j + 1 + s) % 4)
      b.setFrame(-3.86, 0, -11.41)
      planter(b)
      b.mesh(shop, false)
      // Cast the building and tree silhouette without drawing all the trim
      // into the shadow map.
      new Batch()
        .box(0xf4d7d8, 0, 3.474, -18, 11.74, 6.92, 7.51)
        .add(bun, leaf, -3.86, 2.98, -11.41, 1.186, 1.465, 1.186)
        .mesh(shop)
    }
  }
  city.mesh(parent, false)
}

// Each butte has a flared base, a stripe of pale sandstone between two red
// layers and a cap that sticks out well past the sides of the column.
function mesa(b: Batch, x: number, z: number, r: number, h: number) {
  b.add(slope, 0xa24745, x, h * 0.167 - 0.12, z, r, h * 0.335 + 0.24, r, 0.048)
  b.add(barrel, 0xd65b38, x, h * 0.48, z, r * 0.711, h * 0.302, r * 0.711)
  b.add(barrel, 0xffac59, x, h * 0.655, z, r * 0.713, h * 0.051, r * 0.713)
  b.add(slope, 0xe77143, x, h * 0.8, z, r * 0.712, h * 0.247, r * 0.712)
  b.add(
    barrel,
    0xff9853,
    x,
    h * 0.951,
    z,
    r * 0.591,
    h * 0.109,
    r * 0.591,
    0.041,
  )
}
function cactus(b: Batch, h: number) {
  const green = 0x008468,
    lime = 0x83cf37,
    r = 0.104 * h
  b.add(barrel, green, 0, h * 0.5, 0, r, h + 0.2, r, 0.04)
  b.add(bun, green, 0, h, 0, r, r, r, 0.035)
  b.box(lime, 0, h * 0.5, r, r * 0.23, h, 0.037)
  for (const s of signs) {
    const y = (0.438 + 0.11 * s) * h,
      x = s * 0.285 * h,
      a = r * 0.72
    b.add(barrel, green, x / 2, y, 0, a, Math.abs(x), a, 0.033, 0, 0, half)
    b.add(bun, green, x, y, 0, a, a, a)
    b.add(barrel, green, x, y + h * 0.14, 0, a, h * 0.28, a, 0.035)
    b.add(bun, green, x, y + h * 0.28, 0, a, a, a)
    b.box(lime, x, y + h * 0.13, a, 0.083, h * 0.305, 0.03)
    for (const j of signs)
      b.add(
        seed,
        raspberry,
        x + j * 0.119,
        y + h * 0.28 + a,
        0,
        0.123,
        0.221,
        0.153,
        0,
        0,
        0,
        -j * 0.566,
      )
    b.add(seed, caramel, x, y + h * 0.28 + a + 0.133, 0, 0.145, 0.148, 0.13)
  }
}
function pump(parent: T.Group, x: number, z: number, yaw: number) {
  const stand = new Batch()
  stand.setFrame(x, 0, z, yaw)
  for (const s of signs) {
    stand.box(
      cocoa,
      s * 1.069,
      4.1,
      0,
      0.337,
      8.71,
      0.402,
      0.046,
      0,
      0,
      0.137 * s,
    )
    stand.box(
      0xb05e44,
      0,
      3.582,
      -0.24 * s,
      0.211,
      4.761,
      0.132,
      0,
      0,
      0,
      0.44 * s,
    )
  }
  stand.box(cocoa, 0, 7.89, 0, 2.04, 0.775, 1.179, 0.044)
  stand.box(vanilla, 0, 7.969, 0.737, 0.494, 0.514, 1.345)
  stand.mesh(parent, false)
  const b = new Batch()
  for (let j = 0; j < 10; j++) {
    b.setFrame(0, 0, 0, 0, 0, (j * turn) / 10)
    b.box(cocoa, 0, 1.257, 0, 0.143, 2.536, 0.124)
    b.box(
      j % 2 ? vanilla : cherry,
      0,
      2.379,
      0,
      0.92,
      1.84,
      0.173,
      0.037,
      0,
      0,
      0.158,
    )
    b.box(caramel, 0, 3.046, 0.142, 0.932, 0.271, 0.057, 0, 0, 0, 0.158)
  }
  b.setFrame().add(barrel, cherry, 0, 0, 0, 0.559, 0.435, 0.559, 0.043, half)
  b.add(bun, caramel, 0, 0, 0.217, 0.323, 0.323, 0.239)
  const blades = b.mesh(parent, false)
  blades.position.set(x + Math.sin(yaw) * 1.35, 7.969, z + Math.cos(yaw) * 1.35)
  blades.rotation.y = yaw
  return (t: number) => {
    blades.rotation.z = t * 0.756
  }
}
function canyon(parent: T.Group, wing: Wings) {
  const b = new Batch(),
    pass = new Batch()
  for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) * turn) / 22,
      h = 17 + 8 * Math.cos(i * 5.511)
    b.setFrame(47 * Math.sin(a), 0, 63 * Math.cos(a), a)
    b.add(slope, 0xad515b, 0, h * 0.48 - 0.1, 0, 10.37, h * 0.98, 10.37)
    b.add(barrel, 0xdf7759, 0, h * 0.961, 0, 7.92, h * 0.082, 7.92)
  }
  for (const s of signs) {
    for (let j = 0; j < 4; j++) {
      const z = 12 * j - 18,
        stone = wing(s, z, -half * s)
      b.setFrame(s * 30, 0, z, -s * half)
      mesa(b, 0, 0, 8.53, 11.67 + Math.cos(j * 51 + s) * 4.41)
      if (j !== (s < 0 ? 2 : 0))
        mesa(b, -5, 6.5, 4.67, 7 + Math.cos(j * 31 + s) * 3.92)
      const c = new Batch()
      c.setFrame(-2.84, 0, -12.36, 0.589 * s)
      cactus(c, 3.36 + 1.027 * Math.cos(j * 21 + s))
      c.setFrame(2.51, 0, -16.34, -0.289 * s)
      mesa(c, 0, 0, 4.25, 3.45 + Math.cos(j * 8 + s) * 1.56)
      c.setFrame()
      for (let i = 0; i < 6; i++) {
        const x = i * 1.75 - 4.97,
          r = 0.46 + 0.216 * Math.sin(i * 4.79)
        c.add(
          slope,
          i % 2 ? 0xf08a4d : 0xbe5736,
          x,
          r * 0.5 - 0.056,
          -11.2 + 0.19 * Math.cos(i * 7),
          r * 1.38,
          r,
          r,
          0.025,
        )
        if (i % 2) continue
        for (let j = -1; j <= 1; j++)
          c.add(
            seed,
            0x9ba632,
            x + 0.23 * j,
            0.46,
            -10.66,
            0.113,
            0.613,
            0.2,
            0,
            0,
            0,
            -j * 0.538,
          )
      }
      c.mesh(stone)
    }
    // Frame the pass with two leaning stacks and an enormous keystone.
    pass.setFrame(s * 10.62, 0, 0)
    mesa(pass, 0, 0, 6.86, s > 0 ? 16.98 : 12.93)
    pass.add(
      slope,
      0xd05c35,
      -3.77 * s,
      8.486,
      0,
      4.016,
      6.177,
      4.122,
      0.05,
      0,
      0,
      0.81 * s,
    )
    pass.setFrame(s * 7.981, 0, 6.667, -s * 0.45)
    cactus(pass, 4.48 + s)
  }
  pass.setFrame()
  pass.add(slope, 0xe16739, 0, 10.4, 0, 4.19, 4.07, 3.946, 0.061, Math.PI)
  pass.add(slope, 0xff9951, 0, 12.5, 0, 5.586, 1.319, 4.183, 0.04)
  pass.mesh(wing(0, -34.741, 0), false).scale.y = 0.696
  b.mesh(parent, false)
  const a = pump(wing(1, -23.66, 0), 16.83, 0, -0.417),
    c = pump(wing(-1, 9.31, 0), -17.3, 0, 0.68)
  return (t: number) => {
    a(t)
    c(t)
  }
}

// A palm leaf folds down either side of its raised midrib, with a drooping
// tip. Keep it double sided so a camera at beach level sees the canopy too.
function leafShape() {
  const g = new T.BufferGeometry(),
    p = [],
    tri = []
  for (let i = 0; i <= 4; i++) {
    const a = i / 4,
      w = Math.sin(a * Math.PI) ** 0.489 * (i === 3 ? 0.442 : 0.69)
    const y = 2.22 * a - 3.02 * a * a
    for (let j = -1; j <= 1; j++)
      p.push(j * w, y - 0.43 * Math.abs(j) * w, a * 3.25)
    if (i > 0)
      for (let j = 3 * i - 3; j < 3 * i - 1; j++)
        tri.push(j, j + 3, j + 1, j + 3, j + 4, j + 1)
  }
  const n = p.length / 3
  g.setAttribute('position', new T.Float32BufferAttribute([...p, ...p], 3))
  g.setIndex([...tri, ...tri.reverse().map((j) => j + n)])
  g.computeVertexNormals()
  return g
}
const frond = leafShape()
function palm(b: Batch, x: number, z: number, h: number) {
  for (let j = 0; j < 6; j++) {
    const a = j / 6,
      r = 0.436 - a * 0.141
    const dx = 0.05 * (j * 2 + 1),
      dy = h / 6
    b.add(
      slope,
      j % 2 ? 0xb95030 : 0xd97a34,
      x + 0.05 * j * j + dx / 2,
      h * (a + 0.083),
      z,
      r,
      Math.hypot(dx, dy) + 0.105,
      r,
      0.025,
      0,
      0,
      -Math.atan2(dx, dy),
    )
  }
  const end = x + 1.82
  for (let j = 0; j < 9; j++) {
    const a = (j * turn) / 9,
      rise = j % 3 === 0
    b.add(
      frond,
      [0x91df3d, 0x04af83, 0x51cf47][j % 3],
      end,
      h,
      z,
      1,
      1,
      rise ? 0.846 : 1,
      0,
      rise ? -0.557 : 0.104 * Math.sin(j * 5),
      a,
    )
  }
  for (let j = -1; j <= 1; j++)
    b.add(
      bun,
      cocoa,
      end + j * 0.361,
      h - 0.22,
      z + (j ? 0.22 : 0.497),
      0.348,
      0.387,
      0.342,
      0.032,
    )
}
const panels = Array.from(
  { length: 10 },
  (_, j) =>
    new T.CylinderGeometry(0.011, 1, 1, 2, 1, true, (j * turn) / 10, turn / 10),
)
function shade(b: Batch, color: number) {
  b.add(barrel, cocoa, 0, 1.347, 0, 0.091, 2.82, 0.091, 0.024)
  for (const [j, p] of panels.entries()) {
    const a = ((j + 0.5) * turn) / 10
    b.add(p, j % 2 ? vanilla : color, 0, 2.512, 0, 1.98, 0.814, 1.98)
    b.box(
      j % 2 ? vanilla : color,
      Math.sin(a) * 1.9,
      2.018,
      Math.cos(a) * 1.9,
      1.216,
      0.236,
      0.213,
      0,
      0,
      a,
    )
  }
  b.add(bun, caramel, 0, 2.937, 0, 0.175, 0.193, 0.176)
  for (const s of signs) {
    b.box(color, s * 0.94, 0.018, 1.386, 1.16, 0.091, 2.691, 0.016)
    for (const j of signs)
      b.box(vanilla, s * 0.94, 0.061, 1.386 + j * 1.117, 1.15, 0.014, 0.137)
  }
}
function lighthouse(b: Batch) {
  b.add(slope, 0x784469, 0, 0.27, 0, 7.51, 2.172, 6.46, 0.083)
  b.add(bun, 0x91c945, 0, 1.34, 0, 5.71, 0.618, 4.95)
  for (let j = 0; j < 6; j++) {
    const r = 2.57 - 0.193 * j
    b.add(
      barrel,
      j % 2 ? cherry : vanilla,
      0,
      2.45 + j * 1.837,
      0,
      r,
      1.897,
      r,
      0.054,
    )
    if (j % 2 === 0)
      b.cyl(ink, 0, 2.72 + j * 1.837, r - 0.026, 0.463, 0.37, 0.021, half)
  }
  b.add(barrel, ink, 0, 12.789, 0, 2.354, 0.443, 2.354, 0.051)
  b.add(barrel, 0xffc832, 0, 14.017, 0, 1.33, 2.33, 1.33)
  for (let j = 0; j < 6; j++) {
    const a = (j * turn) / 6
    b.box(
      ink,
      Math.cos(a) * 1.248,
      14.076,
      Math.sin(a) * 1.248,
      0.245,
      2.429,
      0.248,
    )
  }
  b.add(shape.cone, cherry, 0, 16.073, 0, 2.404, 2.117, 2.404, 0.053)
  b.add(bun, caramel, 0, 17.179, 0, 0.463, 0.49, 0.48)
}
function sailcloth(side: number) {
  const g = new T.BufferGeometry()
  const points = [0, 0, 0, 2.6 * side, 0, 0, 0, 1, 0]
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([...points, ...points], 3),
  )
  g.setIndex([0, 1, 2, 3, 5, 4])
  g.computeVertexNormals()
  return g
}
function yacht(parent: T.Group, c: number) {
  const b = new Batch()
  b.add(slope, cocoa, 0, 0.497, 0, 3.21, 1.43, 1.436, 0.075, Math.PI)
  b.add(barrel, vanilla, 0, 1.24, 0, 3.29, 0.338, 1.466)
  b.box(cocoa, 0, 4.321, 0, 0.13, 6.22, 0.181)
  for (const s of signs) {
    const h = s === 1 ? 1 : 0.673
    b.add(
      sailcloth(s),
      s > 0 ? c : vanilla,
      0.056 * s,
      1.753,
      0,
      1,
      5.29 * h,
      1,
    )
  }
  return b.mesh(parent, false)
}
function beach(parent: T.Group, wing: Wings) {
  const b = new Batch()
  paint(b, 0x0888b6, 0, 0, 233, 233, -0.473)
  const ripple = new T.CircleGeometry(1, 32)
  b.add(ripple, 0x0fc2cd, 0, -0.397, 0, 41, 48, 1, 0, -half)
  b.add(ripple, 0x69ecca, 0, -0.247, 0, 26, 37, 1, 0, -half)
  const foam = new Batch(),
    castles = new Batch()
  for (const s of signs) {
    castles.setFrame(7.322 * s, 0, 0, -s * 0.518)
    castles.box(0xe6994a, 0, 0.423, 0, 2.416, 0.96, 0.961, 0.032)
    for (const q of signs) {
      const x = 1.193 * q,
        h = q === 1 ? 1.35 : 1.711
      castles.add(slope, 0xf6b156, x, h / 2 - 0.073, 0, 0.692, h, 0.692, 0.04)
      castles.add(barrel, 0xfcc976, x, h, 0, 0.605, 0.241, 0.605, 0.025)
      for (let i = 0; i < 6; i++) {
        const a = (i * turn) / 6
        castles.box(
          0xfbc466,
          x + 0.464 * Math.sin(a),
          h + 0.224,
          0.462 * Math.cos(a),
          0.211,
          0.224,
          0.211,
          0,
          0,
          a,
        )
      }
    }
    castles.box(cocoa, 0, 0.354, 0.492, 0.61, 0.724, 0.042)
    castles.box(cocoa, -1.193, 2.203, 0, 0.056, 1.195, 0.056)
    castles.box(
      s < 0 ? raspberry : mint,
      -0.704,
      2.587,
      0,
      0.986,
      0.445,
      0.049,
      0.032,
    )
    for (let i = -15; i <= 15; i++) {
      const a = 0.601 * Math.cos(i * 4.137)
      foam.add(
        dot,
        vanilla,
        s * (16.64 + a),
        -0.086,
        1.78 * i,
        1.69,
        2.241,
        1,
        0,
        -half,
      )
      if (Math.abs(i) < 10)
        foam.add(
          dot,
          vanilla,
          1.78 * i,
          -0.086,
          s * (27.86 + a),
          2.131,
          1.446,
          1,
          0,
          -half,
        )
    }
    for (let j = 0; j < 4; j++) {
      const z = 12 * j - 18,
        dune = wing(s, z, -s * half)
      const c = new Batch()
      palm(c, -4.188, -13.893, 5.26 + 1.168 * Math.cos(j * 8.1))
      c.setFrame(2.36, 0, -13.55)
      shade(c, [raspberry, 0x08a9cc, caramel, 0x764cec][(j + s + 1) % 4])
      c.setFrame()
      for (let i = 0; i < 3; i++) {
        const h = i === 1 ? 1.31 : 0.877
        c.add(
          barrel,
          cocoa,
          -0.29 + i * 0.519,
          h / 2 - 0.02,
          -10.58,
          0.246,
          h,
          0.246,
          0.028,
        )
        c.add(
          barrel,
          vanilla,
          -0.29 + i * 0.519,
          h - 0.296,
          -10.58,
          0.257,
          0.138,
          0.257,
        )
      }
      for (let i = 0; i < 5; i++) {
        const a = (i * turn) / 5
        c.add(
          seed,
          0xf75232,
          -3 + 0.22 * Math.sin(a),
          0.027,
          -10.811 + 0.22 * Math.cos(a),
          0.127,
          0.138,
          0.314,
          0,
          0,
          a,
        )
      }
      c.mesh(dune, j !== 3)
    }
    b.setFrame(-s * 13.7, 0, 45.8 * s)
    lighthouse(b)
    for (let j = 0; j < 4; j++) {
      b.setFrame(s * (42 + j * 5.28), 0, j * 22 - 31, j * 1.35)
      b.add(bun, 0x507096, 0, 0, 0, 9.848, 3.432, 7.431)
      b.add(bun, 0x51bb70, 0, 1.686, 0, 7.313, 3.456, 6.456)
      b.add(slope, 0x587594, -2.743, 3, 1.57, 3.145, 7.76 + j, 2.46)
      b.add(bun, 0x4eaa56, -2.743, 6.851 + 0.51 * j, 1.57, 2.246, 0.942, 1.824)
    }
  }
  b.setFrame()
  for (let i = 0; i < 228; i++) {
    const z = ((i * 9.431) % 110) - 55,
      x = ((i * 7.492) % 91) - 46
    if (Math.abs(z) < 28 && Math.abs(x) < 18) continue
    b.add(
      dot,
      i % 3 ? 0x9bf5ea : vanilla,
      x,
      -0.159,
      z,
      1.02 + Math.sin(i * 1.386) * 0.691,
      0.116,
      1,
      0,
      -half,
    )
  }
  b.mesh(parent, false)
  castles.mesh(wing(0, -26.2, 0), true)
  const tide = foam.mesh(parent, false)
  const fleet = [cherry, caramel, raspberry, 0x8290ff].map((color) =>
    yacht(parent, color),
  )
  return (t: number) => {
    tide.scale.set(
      1 + 0.027 * Math.sin(t * 1.923),
      1,
      1 + 0.018 * Math.sin(t * 1.572),
    )
    fleet.forEach((m, i) => {
      const a = i * half + t * 0.064
      m.position.set(
        24 * Math.sin(a),
        -0.363 + 0.097 * Math.cos(t * 3 + i),
        34.4 * Math.cos(a),
      )
      m.rotation.set(0, a, 0.046 * Math.sin(t * 1.753 + i), 'YXZ')
    })
  }
}

export function arenas(scene: T.Scene) {
  const routesOnRoad = routes(scene)
  const places = [town, canyon, beach].map((make, k) => {
    const group = new T.Group()
    group.visible = false
    scene.add(group)
    road(group, k)
    const drift = horizon(group, k)
    const pieces: { node: T.Group; side: number; z: number }[] = []
    const wing: Wings = (side, z, yaw) => {
      const node = new T.Group()
      node.position.z = z
      node.rotation.y = yaw
      group.add(node)
      pieces.push({ node, side, z })
      return node
    }
    const update = make(group, wing)
    return { group, pieces, drift, update }
  })
  const sun = scene.children.find((o) => o instanceof T.DirectionalLight)
  const sky = scene.children.find((o) => o instanceof T.HemisphereLight)
  const fog = new T.Fog(days[0].sky, 23, 90)
  scene.fog = fog
  scene.background = fog.color
  let active = places[0]
  let subjectZ = 0
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    before.apply(this, args)
    const eye = args[2].position
    // Hide only the section of a side street between the lens and the action.
    for (const { node, side, z } of active.pieces)
      node.visible =
        side !== 0
          ? eye.x * side < 9.55 ||
            (Math.abs(eye.z - z) > 13.5 && Math.abs(subjectZ - z) > 9.75)
          : eye.z * Math.sign(z) < 24.82
  }
  return (t: number, s: State, me: Player) => {
    subjectZ = me.z
    const d = s.data as Match,
      k = d.arena,
      light = days[k]
    active.group.visible = false
    active = places[k]
    active.group.visible = true
    fog.color.setHex(light.sky)
    sun?.color.setHex(light.sun)
    sky?.groundColor.setHex(light.ground)
    const fork = s.round >= 2 && d.prep > 0
    routesOnRoad.forEach(
      (m, i) => (m.visible = fork ? i > 2 : i === d.route + 1),
    )
    active.drift(t)
    active.update?.(t)
  }
}
