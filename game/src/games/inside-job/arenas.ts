import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, ink, toon } from '../../kit/art'
import type { State, Player } from '../../kit/types'
import { DARK, X, Z, type Job, type Rect } from './rules'

const pi = Math.PI,
  half = pi / 2,
  sides = [-1, 1]
const cream = 0xffefc6,
  gold = 0xffbe3a,
  cherry = 0xef3a55,
  mint = 0x64ffdc
const panel = new T.PlaneGeometry(),
  disc = new T.CircleGeometry(1, 16)
const bead = new T.SphereGeometry(1, 7, 4)
const flame = new T.ConeGeometry(1, 1, 5)
const places = [
  // Planetarium, midnight library, pastry works.
  {
    sky: 0x172459,
    wall: 0x20649b,
    trim: 0x192955,
    cap: 0x72f7ec,
    accent: gold,
    floor: [0x608fb2, 0x6799bc],
    joint: 0x476e95,
    sun: 0xfff1df,
    fill: 0xd4ebff,
  },
  {
    sky: 0x341a4c,
    wall: 0x99295a,
    trim: 0x552540,
    cap: 0xffbb6a,
    accent: gold,
    floor: [0xaa5d47, 0xbf714f, 0xae6045, 0xb66a54],
    joint: 0x843e42,
    sun: 0xffe1bf,
    fill: 0xffdcea,
  },
  {
    sky: 0x373579,
    wall: 0x45bec6,
    trim: 0xab324d,
    cap: 0xfff4cc,
    accent: cherry,
    floor: [0xe69482, 0xf7c39f],
    joint: 0xba6f72,
    sun: 0xfff6e9,
    fill: 0xe2ffff,
  },
]
function tile(
  b: Batch,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
) {
  b.add(panel, c, x, y, z, w, h, 1, 0, -half, 0, angle)
}

function floor(b: Batch, id: number) {
  const p = places[id]
  b.box(ink, 0, -0.65, 0, 2 * X + 2, 1, 2 * Z + 2)
  b.box(p.joint, 0, -0.11, 0, 2 * X + 1.7, 0.21, 2 * Z + 1.7)
  if (id === 1) {
    // Basketweave parquet, with the grain running across alternate blocks.
    for (let i = 0; i < 19; i++)
      for (let j = 0; j < 12; j++)
        for (let k = -1; k <= 1; k++) {
          const cross = (i + j) % 2
          const c = p.floor[(i * 31 + j * 3 + k + 1) % 4]
          tile(
            b,
            c,
            2 * i - 18 + (cross * k * 2) / 3,
            0,
            2 * j - 11 + ((1 - cross) * k * 2) / 3,
            cross ? 0.646 : 1.97,
            cross ? 1.97 : 0.646,
          )
        }
    for (const s of sides) {
      const x = s * 9.1
      tile(b, 0x431d58, x, 0.004, 0, 6.15, 23.99)
      tile(b, 0x873d9d, x, 0.007, 0, 5.91, 23.99)
      for (const q of sides) {
        tile(b, 0xffb954, x + q * 2.66, 0.01, 0, 0.085, 23.99)
        for (let j = -7; j <= 7; j++)
          tile(b, 0xf47b56, x + q * 2.3, 0.01, j * 1.54, 0.24, 0.24, pi / 4)
      }
    }
    return
  }
  const nx = id === 2 ? 28 : 19,
    nz = id === 2 ? 18 : 12
  const w = (2 * X) / nx,
    h = (2 * Z) / nz
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      tile(
        b,
        p.floor[(i + j) % 2],
        -X + (i + 0.5) * w,
        0,
        -Z + (j + 0.5) * h,
        w - 0.028,
        h - 0.028,
      )
      if (id === 0 && i && j)
        tile(b, 0xaee5ec, -X + i * w, 0.005, -Z + j * h, 0.22, 0.22, pi / 4)
    }
  if (id === 0) {
    // Eight point compass roses set into the gallery mosaic.
    for (const x of [-12, 0, 12]) {
      for (const [i, r] of [3.17, 3.1, 2.76, 2.69].entries())
        b.add(
          disc,
          [0xeebb66, 0x386694, 0xeebb66, 0x467ca6][i],
          x,
          0.007 + i * 0.0017,
          0,
          r,
          r,
          1,
          0,
          -half,
        )
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4,
          r = i % 2 ? 0.72 : 1.02
        b.setFrame(x, 0, 0, a)
        tile(b, 0x93c9df, 0, 0.014, 1.2, 0.5 * r, 1.9 * r)
        tile(b, 0xffcc69, 0, 0.014, 2.915, 0.21, 0.21, pi / 4)
      }
      b.setFrame()
      tile(b, 0xeebb66, x, 0.016, 0, 1.18, 1.18, pi / 4)
    }
  }
}

// All the scenery uses the kit's ramp. Tint in world space so a blackout
// crosses the parquet, furniture and walls at exactly the gameplay radius.
function lighting() {
  const shade = toon.clone()
  const power = new T.Vector3(0, 0, -1)
  shade.onBeforeCompile = (shader) => {
    shader.uniforms.blackout = { value: power }
    shader.vertexShader =
      'varying vec2 ground;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ground = (modelMatrix * vec4(position, 1.)).xz;',
      )
    shader.fragmentShader =
      'varying vec2 ground; uniform vec3 blackout;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float edge = length(ground - blackout.xy) - blackout.z;
      outgoingLight = mix(outgoingLight * vec3(.045,.09,.22) + vec3(.009,.01,.047), outgoingLight, smoothstep(-.15,.14,edge));
      outgoingLight += vec3(.08,.66,.96)*(1. - smoothstep(.04,.1,abs(edge)));
      #include <opaque_fragment>`,
      )
  }
  return { shade, power }
}

// Midnight blue with a crescent means a permanent place to hide.
function shelter(b: Batch, { x, z, w, h }: Rect) {
  tile(b, 0x202052, x, 0.018, z, w, h)
  tile(b, 0x303875, x, 0.02, z, w - 0.13, h - 0.13)
  const r = Math.min(0.52, w * 0.23, h * 0.23)
  b.add(disc, 0xb4e6ff, x, 0.022, z, r, r, 1, 0, -half)
  b.add(
    disc,
    0x303875,
    x + 0.36 * r,
    0.024,
    z - 0.24 * r,
    r * 0.91,
    r * 0.91,
    1,
    0,
    -half,
  )
  tile(
    b,
    0xb4e6ff,
    x + 0.86 * r,
    0.026,
    z - 0.24 * r,
    0.42 * r,
    0.42 * r,
    pi / 4,
  )
  for (const a of sides)
    for (const c of sides) {
      tile(
        b,
        0x84ccff,
        x + a * (w / 2 - 0.31),
        0.023,
        z + c * (h / 2 - 0.12),
        0.49,
        0.085,
      )
      tile(
        b,
        0x84ccff,
        x + a * (w / 2 - 0.12),
        0.023,
        z + c * (h / 2 - 0.31),
        0.085,
        0.49,
      )
    }
}

function burner(b: Batch, fire: Batch, heat: Batch, { x, z, w, h }: Rect) {
  const l = Math.max(w, h),
    d = Math.min(w, h),
    yaw = h > w ? half : 0
  b.setFrame(x, 0, z, yaw)
  fire.setFrame(x, 0, z, yaw)
  heat.setFrame(x, 0, z, yaw)
  tile(b, ink, 0, 0.025, 0, l, d)
  tile(fire, 0xff4225, 0, 0.027, 0, l - 0.14, d - 0.14)
  tile(fire, 0xffb126, 0, 0.029, 0, l - 0.34, d - 0.37)
  const bars = Math.round(l / 0.37)
  for (let i = 1; i < bars; i++)
    tile(b, 0x512347, (i / bars - 0.5) * l, 0.032, 0, 0.149, d - 0.12)
  for (let i = 0; i < bars; i++) {
    const x = ((i + 0.5) / bars - 0.5) * l
    const h = 0.29 + 0.115 * Math.sin(i * 9)
    heat.add(
      flame,
      0xff5a22,
      x,
      h / 2,
      0,
      0.136,
      h,
      0.146,
      0,
      0,
      0,
      0.19 * Math.cos(i * 4),
    )
    for (const s of sides)
      heat.add(flame, 0xffcf3e, x, h * 0.335, s * 0.075, 0.09, h * 0.62, 0.112)
  }
  for (const s of sides) {
    tile(b, ink, 0, 0.034, s * (d / 2 - 0.135), l - 0.1, 0.141)
    for (let j = 0; j < bars / 2; j++)
      tile(
        b,
        gold,
        -l / 2 + 0.3 + j * 0.74,
        0.036,
        s * (d / 2 - 0.126),
        0.24,
        0.132,
        0.28,
      )
  }
}

// A wall ornament is built in local coordinates facing +Z. The decoration
// starts inside the wall slab so its relief never occupies a walking lane.
function planet(b: Batch, i: number) {
  const planet = [0xfc7354, 0x78f5e3, 0xffbc42, 0xc093ff][i % 4]
  b.box(gold, 0, 1.96, 0.014, 2.65, 2.24, 0.088, 0.038)
  b.box(0x1b245c, 0, 1.96, 0.064, 2.48, 2.07, 0.05)
  b.add(disc, 0x3f458f, 0, 1.98, 0.092, 0.948, 0.946, 1)
  b.add(disc, planet, 0, 1.98, 0.109, 0.635, 0.635, 1)
  b.add(disc, cream, -0.21, 2.29, 0.118, 0.222, 0.087, 1, 0, 0, 0, 0.57)
  // Ring passes behind the northern hemisphere.
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) * pi) / 6,
      x = 1.04 * Math.cos(a),
      y = 0.253 * Math.sin(a)
    const tilt = i % 2 ? 0.34 : -0.34,
      c = Math.cos(tilt),
      s = Math.sin(tilt)
    b.add(
      panel,
      cream,
      x * c - y * s,
      1.98 + x * s + y * c,
      y > 0 ? 0.102 : 0.13,
      0.56 * Math.hypot(Math.sin(a), 0.26 * Math.cos(a)),
      0.112,
      1,
      0,
      0,
      0,
      tilt + Math.atan2(0.253 * Math.cos(a), -Math.sin(a)),
    )
  }
  for (const s of sides) {
    b.add(
      panel,
      cream,
      s * 0.91,
      1.96 + s * 0.73,
      0.101,
      0.19,
      0.19,
      1,
      0,
      0,
      0,
      pi / 4,
    )
    b.add(
      panel,
      mint,
      s * 0.74,
      1.96 - s * 0.71,
      0.101,
      0.105,
      0.105,
      1,
      0,
      0,
      0,
      pi / 4,
    )
  }
  b.box(gold, 0, 0.639, 0.031, 0.79, 0.212, 0.046)
  b.box(ink, 0, 0.652, 0.059, 0.54, 0.042, 0.016)
}

function library(b: Batch, i: number) {
  b.box(0x8c403c, 0, 1.8, 0.024, 2.77, 2.68, 0.09, 0.035)
  b.box(0x42203c, 0, 1.8, 0.073, 2.49, 2.41, 0.029)
  const leather = [0xea6343, 0x238e86, 0x6e4c9e, 0xd34057, 0xe6a250]
  for (let j = 0; j < 3; j++) {
    const y = 0.58 + j * 0.794
    for (let k = 0; k < 8; k++) {
      const x = k * 0.3 - 1.05,
        h = 0.47 + 0.07 * ((11 * i + 3 * k + j) % 4)
      b.add(
        panel,
        leather[(i + j * 7 + k * 3) % 5],
        x,
        y + h / 2,
        0.149,
        0.273,
        h,
        1,
      )
      b.add(panel, gold, x, y + h - 0.126, 0.153, 0.23, 0.05, 1)
    }
    b.box(0xac5642, 0, y - 0.036, 0.109, 2.62, 0.102, 0.142)
  }
  b.box(gold, 0, 3.12, 0.08, 2.85, 0.11, 0.174)
}

function clock(b: Batch, i: number) {
  b.box(0x52203e, 0, 1.67, 0.032, 1.72, 2.94, 0.116, 0.04)
  b.box(0xb74d34, 0, 1.52, 0.088, 1.53, 2.71, 0.084)
  b.box(0x57213a, 0, 1.32, 0.131, 1.18, 1.52, 0.047)
  b.box(gold, 0, 1.47, 0.153, 0.079, 0.98, 0.036)
  b.add(disc, gold, 0, 0.97, 0.185, 0.28, 0.28, 1)
  for (const [i, r] of [0.98, 0.93, 0.81].entries())
    b.add(disc, [ink, gold, cream][i], 0, 2.49, 0.16 + i * 0.012, r, r, 1)
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 6
    b.add(
      panel,
      ink,
      0.674 * Math.sin(a),
      2.49 + 0.674 * Math.cos(a),
      0.19,
      0.049,
      0.14,
      1,
      0,
      0,
      0,
      -a,
    )
  }
  b.add(panel, ink, 0, 2.76, 0.193, 0.089, 0.58, 1)
  const hour = (((i % 11) + 1) * pi) / 6
  b.add(
    panel,
    ink,
    0.191 * Math.sin(hour),
    2.49 + 0.191 * Math.cos(hour),
    0.196,
    0.092,
    0.44,
    1,
    0,
    0,
    0,
    -hour,
  )
  b.add(disc, cherry, 0, 2.49, 0.2, 0.111, 0.111, 1)
}

function bread(b: Batch, i: number) {
  b.box(0x755057, 0, 1.596, 0.002, 2.82, 2.136, 0.088, 0.032)
  b.box(0xa75b43, 0, 1.625, 0.057, 2.61, 1.94, 0.066)
  for (let j = 0; j < 2; j++) {
    const y = 0.71 + j * 0.966
    b.box(cream, 0, y, 0.088, 2.81, 0.136, 0.161)
    for (let k = 0; k < 2; k++) {
      const x = k * 1.25 - 0.62
      b.add(
        bead,
        (k + j + i) % 2 ? 0xffbd49 : 0xe78937,
        x,
        y + 0.352,
        0.119,
        0.565,
        0.334,
        0.089,
      )
      for (let q = -1; q <= 1; q++)
        b.add(
          panel,
          cream,
          x + 0.224 * q,
          y + 0.51,
          0.203,
          0.081,
          0.244,
          1,
          0,
          0,
          0,
          -0.409,
        )
    }
  }
  for (let j = -3; j <= 3; j++)
    b.box(
      j % 2 ? cherry : cream,
      j * 0.43,
      2.757,
      0.092,
      0.43,
      0.41,
      0.19,
      0,
      0.27,
    )
}

function donut(b: Batch, i: number) {
  b.add(disc, ink, 0, 1.97, 0.048, 1.301, 1.301, 1)
  b.add(disc, 0xf49d3d, 0, 1.97, 0.07, 1.253, 1.253, 1)
  b.add(disc, i % 3 ? 0xff5489 : 0x8e463c, 0, 2.026, 0.08, 1.135, 1.135, 1)
  b.add(disc, 0xcc6938, 0, 1.944, 0.089, 0.394, 0.394, 1)
  b.add(disc, ink, 0, 1.971, 0.098, 0.301, 0.301, 1)
  for (let j = 0; j < 14; j++) {
    const a = (j * pi) / 7,
      r = 0.74 + 0.167 * Math.sin(j * 7)
    b.add(
      panel,
      [mint, cream, gold][j % 3],
      r * Math.sin(a),
      2 + r * Math.cos(a),
      0.103,
      0.246,
      0.084,
      1,
      0,
      0,
      0,
      j * 2.7,
    )
  }
}

// The museum's second exhibit, a gold cat in a striped pharaoh's headdress.
function pharaoh(b: Batch) {
  b.box(0x192657, 0, 1.64, 0, 2.32, 2.56, 0.102, 0.04)
  b.box(gold, 0, 0.68, 0.06, 2.12, 0.179, 0.062)
  for (const s of sides) {
    b.add(
      panel,
      0x1bc2be,
      s * 0.73,
      1.842,
      0.066,
      0.46,
      1.66,
      1,
      0,
      0,
      0,
      s * 0.139,
    )
    for (let j = 0; j < 4; j++)
      b.add(
        panel,
        gold,
        s * (0.82 - j * 0.055),
        1.24 + j * 0.38,
        0.074,
        0.462,
        0.152,
        1,
        0,
        0,
        0,
        s * 0.139,
      )
    b.add(
      panel,
      gold,
      s * 0.55,
      2.49,
      0.086,
      0.568,
      0.723,
      1,
      0,
      0,
      0,
      s * 0.294,
    )
  }
  b.add(disc, gold, 0, 2.01, 0.119, 0.821, 0.777, 1)
  for (const s of sides) {
    b.add(disc, ink, s * 0.33, 2.067, 0.127, 0.149, 0.226, 1)
    b.add(disc, cream, s * 0.33 - 0.03, 2.14, 0.134, 0.057, 0.071, 1)
  }
  b.add(panel, ink, 0, 1.8, 0.128, 0.178, 0.178, 1, 0, 0, 0, pi / 4)
  b.add(panel, 0x11aba5, 0, 2.553, 0.132, 0.221, 0.221, 1, 0, 0, 0, pi / 4)
}

function sconce(b: Batch, x: number, c: number) {
  b.box(ink, x, 2.291, 0.02, 0.362, 1.213, 0.135)
  b.box(c, x, 2.291, 0.109, 0.239, 0.916, 0.146)
  b.box(cream, x, 2.291, 0.187, 0.094, 0.837, 0.011)
  for (const y of [1.792, 2.79]) b.box(gold, x, y, 0.117, 0.366, 0.12, 0.184)
}

function facade(b: Batch, r: Rect, id: number, n: number, outer: boolean) {
  const p = places[id],
    across = r.w > r.h
  const w = Math.max(r.w, r.h),
    d = Math.min(r.w, r.h)
  const yaw = across ? 0 : half
  const high = outer ? 5.12 : 3.66
  b.setFrame(r.x, 0, r.z, yaw)
  b.box(p.wall, 0, (high + 0.29) / 2, 0, w - 0.044, high - 0.29, d - 0.19)
  b.box(p.trim, 0, 0.642, 0, w - 0.024, 0.42, d - 0.121)
  b.box(p.accent, 0, 0.866, 0, w, 0.087, d - 0.046)
  b.box(p.trim, 0, high - 0.17, 0, w - 0.015, 0.39, d + 0.012, 0.031)
  b.box(p.cap, 0, high - 0.14, 0, w + 0.018, 0.13, d + 0.052)
  const count = Math.max(1, Math.floor(w / 3.915))
  const span = w / count
  for (const side of sides) {
    if (outer && side * (across ? r.z : r.x) > 0) continue
    const angle = yaw + (side < 0 ? pi : 0)
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * span - w / 2
      b.setFrame(
        r.x + u * c + s * (d / 2 - 0.112),
        0,
        r.z - u * s + c * (d / 2 - 0.112),
        angle,
      )
      const i = n * 3 + j + (side < 0 ? 1 : 0)
      if (outer) {
        // Upper fanlights and the striped cornice sit above the vault doors.
        b.box(p.trim, 0, 4.009, 0.021, span - 0.19, 1.152, 0.085)
        for (let k = -1; k <= 1; k++)
          b.add(
            panel,
            id === 2 && k % 2 ? cherry : p.cap,
            (k * (span - 0.27)) / 3,
            4.013,
            0.076,
            (span - 0.48) / 3,
            0.859,
            1,
          )
      }
      if (span > 3.11) {
        if (id === 0) i % 3 === 1 ? pharaoh(b) : planet(b, i)
        if (id === 1) i % 2 ? library(b, i) : clock(b, i)
        if (id === 2) i % 2 ? donut(b, i) : bread(b, i)
      }
      if (span > 3.825 || span <= 3.11)
        sconce(b, span > 3.825 ? 0.5 * span - 0.4 : 0, p.cap)
    }
  }
}

function perimeter(): Rect[] {
  return [
    { x: 0, z: -Z - 0.4, w: 2 * X + 1.6, h: 0.8 },
    ...sides.map((side) => ({ x: side * (X + 0.4), z: 0, w: 0.8, h: 2 * Z })),
    ...sides.map((side) => ({
      x: (side * (X + 3.8)) / 2,
      z: Z + 0.4,
      w: X - 2.2,
      h: 0.8,
    })),
  ]
}

// A low sill remains in the drone plan and wherever a full-height wall
// would block the chase camera. Only rebuild the index when the cut changes.
function partitions(
  group: T.Group,
  base: Batch,
  id: number,
  job: Job,
  material: T.Material,
) {
  const walls = [...job.walls, ...perimeter()]
  const p = places[id]
  const shapes = walls.map((r, i) => {
    const { x, z, w, h } = r
    tile(base, p.joint, x, 0.016, z, w + 0.43, h + 0.43)
    base.box(ink, x, 0.201, z, w, 0.402, h, 0.028)
    base.box(p.cap, x, 0.41, z, w - 0.073, 0.106, h - 0.073)
    base.box(p.trim, x, 0.469, z, w - 0.322, 0.04, h - 0.322)
    const b = new Batch()
    facade(b, r, id, i, i >= job.walls.length)
    return b.mesh(new T.Object3D(), false).geometry
  })
  const g = mergeGeometries(shapes, true)
  const mesh = new T.Mesh(g, material)
  mesh.receiveShadow = true
  group.add(mesh)
  const index = g.index!,
    full = index.array.slice()
  index.setUsage(T.DynamicDrawUsage)
  let lastMask = 0
  return (me: Player, yaw: number, overhead: boolean, feed: boolean) => {
    mesh.visible = !overhead
    if (overhead) return
    const dx = Math.sin(yaw) * (feed ? 3.5 : 8),
      dz = Math.cos(yaw) * (feed ? 3.5 : 8)
    let mask = 0
    walls.forEach(({ x, z, w, h }, i) => {
      // Both halves of the exit need to clear when the camera is outside.
      if (
        i >= job.walls.length &&
        (w > h
          ? (me.z + dz) * Math.sign(z) > Z
          : (me.x + dx) * Math.sign(x) > X)
      ) {
        mask |= 1 << i
        return
      }
      const mx = me.x - x,
        mz = me.z - z
      const ax = Math.max(-w / 2, Math.min(w / 2, mx)) - mx
      const az = Math.max(-h / 2, Math.min(h / 2, mz)) - mz
      if ((ax || az) && ax * dx + az * dz < 0.001) return
      // Expand each side by just over half a doorway so the camera clears
      // both jambs while crossing the threshold.
      const a = mx * 2 + dx,
        b = mz * 2 + dz,
        width = w + 4.8,
        depth = h + 4.8
      if (
        Math.abs(a) < width + Math.abs(dx) &&
        Math.abs(b) < depth + Math.abs(dz) &&
        Math.abs(a * dz - b * dx) < width * Math.abs(dz) + depth * Math.abs(dx)
      )
        mask |= 1 << i
    })
    if (mask === lastMask) return
    lastMask = mask
    let cursor = 0
    g.groups.forEach(({ start, count }, i) => {
      if (mask & (1 << i)) return
      index.array.set(full.subarray(start, start + count), cursor)
      cursor += count
    })
    index.needsUpdate = true
    g.setDrawRange(0, cursor)
  }
}

function city(group: T.Group, id: number) {
  const b = new Batch()
  // The loading bay faces an alley. The marked drop pad sits on the inside.
  b.box(0x34385c, 0, -1.87, 0, 61, 1.82, 59)
  b.box(0x596389, 0, -0.574, 15, 46, 1.018, 5)
  for (const side of sides) {
    const x = side * 2.727
    b.box(ink, x, 0.46, 13.08, 0.44, 1.08, 0.439, 0.026)
    for (const y of [0.21, 0.74]) b.box(gold, x, y, 13.08, 0.455, 0.22, 0.46)
    b.box(mint, x, 1.06, 13.08, 0.432, 0.118, 0.417)
    for (let j = 0; j < 3; j++)
      tile(
        b,
        gold,
        side * 0.684,
        -0.052,
        13.707 + j * 1.109,
        1.635,
        0.234,
        -side * 0.566,
      )
  }
  for (let i = -6; i <= 6; i++)
    tile(b, 0xe7c896, i * 3.911, -0.95, 21, 2.71, 0.163)
  for (let i = 0; i < 40; i++) {
    const a = (i * pi) / 20,
      r = 32 + 4 * Math.sin(i * 2.3),
      h = 4 + 3 * Math.cos(i * 6.03) + 1.7 * Math.sin(i * 1.67)
    b.setFrame(Math.sin(a) * r, 0, Math.cos(a) * r, a + pi)
    b.box(i % 2 ? 0x2f3967 : 0x1f2a52, 0, (h - 12) / 2, 0, 5.46, h + 12, 4.8)
    for (let j = -1; j <= 1; j++)
      for (let k = 0; k < 4; k++)
        if ((i + j + 3 * k) % 4 === 0)
          b.add(
            panel,
            k % 2 ? places[id].cap : gold,
            j * 1.4,
            h - 1 - k * 1.35,
            2.41,
            0.87,
            0.64,
            1,
          )
  }
  return b.mesh(group, false)
}

function interior(group: T.Group, id: number, d: Job, shade: T.Material) {
  const base = new Batch(),
    fire = new Batch(),
    heat = new Batch()
  floor(base, id)
  for (const r of d.shadows) shelter(base, r)
  const cut = partitions(group, base, id, d, shade)
  for (const r of d.ovens) burner(base, fire, heat, r)
  base.mesh(group, false, shade)
  const glow = d.ovens.length
    ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
    : undefined
  const flames = glow ? heat.mesh(group, false, glow) : undefined
  if (glow) fire.mesh(group, false, glow)
  const skyline = city(group, id)
  return (
    me: Player,
    yaw: number,
    overhead: boolean,
    feed: boolean,
    t: number,
  ) => {
    cut(me, yaw, overhead, feed)
    skyline.visible = !overhead
    if (glow && flames) {
      glow.color.setRGB(1, 0.78 + 0.22 * Math.cos(t * 12), 0.86)
      flames.scale.y = 0.95 + 0.26 * Math.sin(t * 12) + 0.13 * Math.cos(t * 23)
    }
  }
}

const active = new WeakMap<T.Scene, T.Group>()
export function arena(scene: T.Scene, site: number) {
  const group = new T.Group(),
    p = places[site]
  scene.add(group)
  group.visible = false
  const sun = scene.children.find((o) => o instanceof T.DirectionalLight)
  const hemi = scene.children.find((o) => o instanceof T.HemisphereLight)
  const sky = new T.Color(p.sky),
    fog = new T.Fog(p.sky, 17, 51)
  const { shade, power } = lighting()
  let key = '',
    draw: ReturnType<typeof interior>
  return (s: State, me: Player, yaw: number, t: number, feed = false) => {
    const d = s.data as Job
    if (!d.walls || d.arena !== site) return
    const current = active.get(scene)
    if (current !== group) {
      if (current) current.visible = false
      active.set(scene, group)
      group.visible = true
    }
    const layout = JSON.stringify([d.walls, d.shadows, d.ovens])
    if (layout !== key) {
      group.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          if (o.material !== toon && o.material !== shade) o.material.dispose()
        }
      })
      group.clear()
      draw = interior(group, site, d, shade)
      key = layout
    }
    const overhead = !feed && s.players[d.op].id === me.id
    scene.background = sky
    scene.fog = overhead ? null : fog
    if (sun) {
      sun.color.setHex(p.sun)
      sun.intensity = 1.92
    }
    if (hemi) {
      hemi.color.setHex(p.fill)
      hemi.groundColor.setHex(0xe3bfff)
      hemi.intensity = 1.43
    }
    power.set(d.dark.x, d.dark.z, d.darkTime > 0 ? DARK : -1)
    draw(me, feed ? 0 : yaw, overhead, feed, t)
  }
}
