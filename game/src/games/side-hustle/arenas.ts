import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { Player, State } from '../../kit/types'

const half = Math.PI / 2,
  turn = 2 * Math.PI,
  signs = [-1, 1],
  ivory = 0xfff6da,
  snow = 0xf4fbff,
  cherry = 0xfa3554,
  gold = 0xffb424,
  lagoon = 0x04beae,
  grape = 0x9254db,
  oak = 0x9c4a38
const flat = new T.PlaneGeometry(1, 1),
  disc = new T.CircleGeometry(1, 10),
  ball = new T.SphereGeometry(1, 8, 5),
  drop = new T.SphereGeometry(1, 6, 3),
  drum = new T.CylinderGeometry(1, 1, 1, 8),
  taper = new T.CylinderGeometry(0.71, 1, 1, 8),
  triangle = new T.CircleGeometry(1, 3, half),
  stars = new T.Shape()
for (let j = 0; j < 10; j++) {
  const a = (j * turn) / 10,
    r = j % 2 ? 0.465 : 1
  if (j === 0) stars.moveTo(0, 1)
  else stars.lineTo(r * Math.sin(a), r * Math.cos(a))
}
const star = new T.ShapeGeometry(stars)
const lightMaterial = new T.MeshBasicMaterial({
  vertexColors: true,
  toneMapped: false,
})

function paint(
  b: Batch,
  c: number,
  x: number,
  z: number,
  w: number,
  d: number,
  y = 0.006,
  yaw = 0,
  g: T.BufferGeometry = flat,
) {
  b.add(g, c, x, y, z, w, d, 1, 0, -half, yaw)
}

function flake(b: Batch, c: number, x: number, z: number, r: number) {
  for (let i = 0; i < 6; i++) {
    const a = (i * turn) / 6
    const dx = Math.sin(a) * r,
      dz = Math.cos(a) * r
    paint(b, c, x + dx * 0.5, z + dz * 0.5, r * 0.11, r, 0.011, a)
    for (const s of signs)
      paint(
        b,
        c,
        x + dx * 0.73 + dz * s * 0.105,
        z + dz * 0.73 - dx * s * 0.105,
        r * 0.088,
        r * 0.354,
        0.011,
        a + s * 0.79,
      )
  }
}

// The curb, crosswalks and inlaid motifs are all paint. Guests and cooks
// can walk from the crowd to the stalls without stepping through a mesh.
function pavement(group: T.Group, k: number) {
  const b = new Batch()
  const colors = [
    [0xf4c07e, 0xedb574, 0xecac68, 0xf0b876],
    [0xe29275, 0xe7927d, 0xeb9e84, 0xe99c7d],
    [0xb8d1ed, 0xcbd9ec, 0xc0d9ef, 0xc3d3ea],
  ][k]
  const lane = [0x499eaf, 0x8971a6, 0x7995c0][k],
    line = [0xa2e0cf, 0xf0b5b2, 0xc4e0fa][k],
    accent = [lagoon, cherry, 0x3587bd][k],
    joint = [0xcf8853, 0xc17164, 0x97b7dd][k]
  // Three rows of pavers separate the street from the beach,
  // fairground or chalet steps, so the far edge reads from high angles.
  for (const s of signs) {
    const back = s < 0
    const rows = back ? 3 : 12
    const depth = (back ? 2.7 : 11.28) / rows,
      w = [4, 1.66, 2.33][k]
    for (let j = 0; j < rows; j++) {
      const z = back ? -10.35 + (j + 0.5) * depth : -0.93 + (j + 0.5) * depth
      paint(b, joint, 0, z, 35.2, depth, 0)
      for (let i = -Math.ceil(17.6 / w); i <= Math.ceil(17.6 / w); i++) {
        const mid = (i + 0.35 * Math.sin(j * 8.67)) * w
        const l = Math.max(-17.6, mid - w / 2),
          r = Math.min(17.6, mid + w / 2)
        if (r - l < 0.05) continue
        const c =
          colors[Math.floor(Math.abs(Math.sin(i * 22.3 + j * 6.55)) * 3.99)]
        paint(b, c, (r + l) / 2, z, r - l - 0.027, depth - 0.027, 0.005)
        if (k === 0) {
          for (const x of [l + 0.123, r - 0.123])
            paint(b, joint, x, z, 0.048, 0.048, 0.01)
          paint(
            b,
            0xf8c887,
            l + (r - l) * 0.35,
            z + 0.24,
            (r - l) * 0.34,
            0.023,
            0.01,
          )
        } else if ((j * 3 + i) % 4 === 0) {
          paint(
            b,
            k === 1 ? 0xf5b68d : 0xe0ebff,
            (r + l) / 2,
            z,
            0.152,
            0.152,
            0.01,
            0.785,
          )
        }
      }
    }
    for (let j = 0; j < 44; j++) {
      paint(
        b,
        j % 2 ? ivory : accent,
        j * 0.8 - 17.2,
        back ? -7.5 : -1.08,
        0.798,
        0.3,
        0.005,
      )
    }
    paint(b, line, 0, -4.29 + s * 2.875, 35.2, 0.066)
    // Continue the street out through the entrances.
    const tail = k ? 18 : 5.4
    paint(b, lane, s * (17.6 + tail / 2), -4.29, tail, 6.72, 0)
    for (let j = 0; j < tail / 1.5; j++)
      paint(b, line, s * (18.28 + j * 1.5), -4.29, 0.78, 0.098)
    for (const sign of signs)
      paint(b, line, s * (17.6 + tail / 2), -4.29 + sign * 2.875, tail, 0.066)
    for (let i = -3; i <= 3; i++)
      paint(b, line, s * 16.9, i * 0.764 - 4.29, 1.198, 0.39, 0.01)
    for (const z of [-8.98, 8.937]) {
      paint(b, ivory, s * 17.39, z, 0.13, 2.4, 0.012)
    }
  }
  paint(b, lane, 0, -4.29, 35.2, 6.12, 0)
  for (let i = -10; i <= 10; i++) paint(b, line, i * 1.525, -4.29, 0.78, 0.098)
  for (let i = 0; i < 100; i++) {
    const x = ((i * 19.238) % 31) - 15.5,
      z = ((i * 37.453) % 5.4) - 6.99
    if (Math.abs(z + 4.29) < 0.21) continue
    paint(
      b,
      k === 1
        ? [0xfed584, 0xf087a7, 0x6fcebe][i % 3]
        : k === 2
          ? 0xa4bddf
          : 0x67b4c3,
      x,
      z,
      0.063,
      0.16,
      0.008,
      i * 1.56,
    )
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 4
    if (k === 2) flake(b, snow, x, -8.97, 0.68)
    else {
      paint(
        b,
        k ? 0xfbd299 : 0xff9359,
        x,
        -8.97,
        0.64,
        0.64,
        0.011,
        i * 0.55,
        star,
      )
      paint(
        b,
        k ? 0xe09a69 : 0xffba74,
        x,
        -8.97,
        0.37,
        0.37,
        0.014,
        i * 0.55,
        star,
      )
    }
  }
  for (const s of signs) {
    b.box(ink, 0, 0.032, s * 10.505, 35.75, 0.135, 0.312)
    b.box(ivory, 0, 0.091, s * 10.505, 35.715, 0.211, 0.264)
    for (const [z, len] of [
      [4.71, 11.28],
      [-9, 2.7],
    ]) {
      b.box(ink, s * 17.76, 0.032, z, 0.312, 0.135, len)
      b.box(ivory, s * 17.76, 0.091, z, 0.264, 0.211, len)
    }
  }
  b.mesh(group, false)
}

// A single sky follows all nine shifts. Its horizon and the fog share a
// colour so turning at the edge of the market never reveals a seam.
function sky(scene: T.Scene) {
  const sky = new T.CylinderGeometry(112, 112, 110, 32, 8, true)
  const colors = new T.BufferAttribute(
    new Float32Array(sky.attributes.position.count * 3),
    3,
  )
  sky.setAttribute('color', colors)
  scene.add(
    new T.Mesh(
      sky,
      new T.MeshBasicMaterial({
        vertexColors: true,
        toneMapped: false,
        fog: false,
        side: T.BackSide,
      }),
    ),
  )
  const clouds = new Batch()
  for (let i = 0; i < 11; i++) {
    const a = (turn * i) / 11
    clouds.setFrame(
      Math.sin(a) * 79,
      6 + 5 * Math.sin(i * 4.71),
      Math.cos(a) * 79,
      a,
    )
    for (let j = -1; j <= 1; j++) {
      clouds.add(
        drop,
        0xffffff,
        j * 6,
        j ? 0 : 1.4,
        0,
        j ? 6 : 8,
        j ? 1.8 : 3.9,
        5,
      )
    }
  }
  const cloud = new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    fog: false,
  })
  const bank = clouds.mesh(scene, false, cloud)
  const disk = new Batch()
  disk.add(new T.CircleGeometry(1, 40), 0xffd37c, 0, 0, 0, 10.4, 10.4, 1)
  disk.add(new T.CircleGeometry(1, 40), 0xfffcc7, 0, 0, 0.1, 9.4, 9.4, 1)
  const sun = disk.mesh(
    scene,
    false,
    new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      fog: false,
    }),
  )
  const key = scene.children.find((o) => o instanceof T.DirectionalLight)
  const ambient = scene.children.find((o) => o instanceof T.HemisphereLight)
  const fog = new T.Fog(0xa1ecff, 18, 74)
  scene.fog = fog
  scene.background = fog.color
  const c = new T.Color(),
    top = new T.Color(),
    end = new T.Color()
  return (t: number, s: State, k: number) => {
    const day = T.MathUtils.clamp(
      (s.round - (s.phase === 'play' ? s.time / 52 : 0)) / 9,
      0,
      1,
    )
    const dusk = T.MathUtils.smoothstep(day, 0.41, 1)
    const amber = T.MathUtils.smoothstep(day, 0.75, 1)
    key?.color.setHex(0xffefda).lerp(end.setHex(0xffc394), dusk)
    ambient?.groundColor.setHex(0xffcd9c).lerp(end.setHex(0xf0acce), dusk)
    ambient?.color.setHex(0xe2faff).lerp(end.setHex(0xe7d4ff), dusk)
    fog.color
      .setHex([0x92ecff, 0xffe6aa, 0xc3eaff][k])
      .lerp(end.setHex(0xffc289), dusk)
      .lerp(end.setHex(0xff908a), amber)
    top
      .setHex([0x379cff, 0x8274f6, 0x6780e3][k])
      .lerp(end.setHex(0x7945b7), dusk)
    for (let j = 0; j <= 8; j++) {
      c.copy(fog.color).lerp(top, T.MathUtils.clamp((4 - j) * 0.43, 0, 1))
      for (let i = 0; i < 33; i++) colors.setXYZ(j * 33 + i, c.r, c.g, c.b)
    }
    colors.needsUpdate = true
    cloud.color.setHex(0xfff7e3).lerp(end.setHex(0xffceb1), dusk)
    bank.rotation.y = t * 0.004
    sun.position.set(-38 + 56 * day, 24 - 23 * day, -88)
  }
}

type Border = (x: number, z: number, yaw: number) => T.Group

// Arched palm leaves with a raised central rib and a tapered end.
function leaf() {
  const g = new T.BufferGeometry()
  const points = [],
    indices = []
  for (let i = 0; i <= 5; i++) {
    const w = [0.08, 0.43, 0.62, 0.49, 0.37, 0.014][i],
      y = 0.61 * i - 0.155 * i * i
    for (let j = -1; j <= 1; j++)
      points.push(j * w, y - Math.abs(j) * w * 0.56, i * 0.62)
    if (i)
      for (let j = i * 3 - 3; j < i * 3 - 1; j++)
        indices.push(j, j + 3, j + 1, j + 3, j + 4, j + 1)
  }
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([...points, ...points], 3),
  )
  g.setIndex([
    ...indices,
    ...indices.reverse().map((i) => i + points.length / 3),
  ])
  g.computeVertexNormals()
  return g
}
const frond = leaf()
function palm(b: Batch, h: number) {
  for (let i = 0; i < 6; i++) {
    const r = 0.46 - i * 0.026
    b.add(
      taper,
      i % 2 ? 0xab613c : 0xc27641,
      i * 0.105,
      ((i + 0.47) * h) / 6,
      0,
      r,
      h / 5.55,
      r,
      0.033,
      0,
      0,
      -0.124,
    )
  }
  for (let i = 0; i < 9; i++)
    b.add(
      frond,
      [0x10a561, 0x89db38, 0x3ac844][i % 3],
      0.57,
      h,
      0,
      1,
      i % 2 ? 0.79 : 1,
      1,
      0,
      i % 2 ? -0.26 : 0.03,
      (i * turn) / 9,
    )
  for (let i = 0; i < 3; i++)
    b.add(
      drop,
      oak,
      0.67 + (i - 1) * 0.49,
      h - 0.282 - (i % 2) * 0.27,
      0.25 + (i % 2) * 0.31,
      0.35,
      0.38,
      0.35,
      0.032,
    )
  for (const side of signs)
    b.add(
      drop,
      0x45b850,
      side * 0.59,
      0.453,
      0,
      0.345,
      0.866,
      0.393,
      0.025,
      0,
      0,
      -side * 0.77,
    )
}
const panel = new T.CylinderGeometry(0.07, 1, 1, 2, 1, true, 0, turn / 10)
const fringe = new T.CylinderGeometry(1, 1, 1, 2, 1, true, 0, turn / 10)

function parasol(b: Batch, c: number) {
  b.add(drum, ivory, 0, 1.565, 0, 0.082, 3.26, 0.082, 0.031)
  b.add(drop, gold, 0, 3.42, 0, 0.188, 0.205, 0.188, 0.022)
  for (let i = 0; i < 10; i++) {
    const a = (i * turn) / 10
    const stripe = i % 2 ? c : ivory
    b.add(panel, stripe, 0, 2.972, 0, 1.91, 0.894, 1.91, 0, 0, a)
    b.add(fringe, stripe, 0, 2.378, 0, 1.91, 0.309, 1.91, 0, 0, a)
  }
  b.add(disc, c, 0, 2.255, 0, 1.901, 1.901, 1, 0, half)
  b.box(c, -0.63, 0.022, 0.18, 1.09, 0.055, 2.93, 0.019)
  for (const s of signs)
    b.box(ivory, -0.63, 0.055, 0.18 + s * 1.23, 1.098, 0.02, 0.194)
  // A pair of flip flops on a beach towel.
  for (const s of signs) {
    b.add(
      drop,
      0xffc533,
      0.5 + s * 0.232,
      0.069,
      1.07,
      0.176,
      0.089,
      0.392,
      0.02,
      0,
      -s * 0.21,
    )
    b.add(drop, ivory, 0.5 + s * 0.217, 0.127, 1.022, 0.187, 0.104, 0.085)
  }
}

const sail = new T.BufferGeometry()
sail.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0],
    3,
  ),
)
sail.computeVertexNormals()
const belt = new T.TorusGeometry(1, 0.244, 5, 16),
  band = new T.TorusGeometry(1, 0.266, 5, 2, 0.461)
function sloop(group: T.Group, c: number) {
  const b = new Batch()
  b.add(taper, c, 0, 0.26, 0, 2.81, 1.04, 1.11, 0.049, Math.PI)
  b.add(drum, ivory, 0, 0.834, 0, 2.898, 0.29, 1.145, 0.039)
  b.box(oak, 0, 3.64, 0, 0.118, 5.57, 0.119)
  // Show both sides of the sails as the boat rounds the headland.
  for (const dir of signs) {
    b.add(
      sail,
      dir > 0 ? ivory : c,
      dir * 0.049,
      1.327,
      0,
      2.457,
      dir > 0 ? 4.389 : 3.668,
      1,
      0,
      0,
      dir > 0 ? 0 : Math.PI,
    )
  }
  b.box(cherry, 0.583, 6.092, 0, 1.25, 0.626, 0.09)
  return b.mesh(group, false)
}

function beach(group: T.Group, border: Border) {
  const b = new Batch(),
    surf = new Batch()
  paint(b, 0x10cbd4, 0, 0, 182, 182, -0.36)
  b.box(0xffd591, 0, -0.391, 0, 46, 0.742, 32)
  for (const s of signs) {
    for (let i = -11; i <= 11; i++) {
      const r = Math.cos(i * 1.73)
      paint(surf, ivory, i * 2, 16 * s, 1.84, 1.21 + 0.51 * r, -0.226, 0, disc)
      if (Math.abs(i) < 8)
        paint(
          surf,
          ivory,
          23 * s,
          i * 2,
          1.14 + 0.47 * r,
          2.12,
          -0.226,
          0,
          disc,
        )
    }
    const row = border(0, 10.49 * s, s < 0 ? 0 : Math.PI)
    const deck = new Batch()
    for (const sign of signs) {
      deck.setFrame(sign * 14.57, 0, -3.483, sign * 0.408)
      palm(deck, sign > 0 ? 5.76 : 4.945)
      deck.setFrame(sign * 6.59, 0, -2.84, 0.368 * sign)
      parasol(deck, sign > 0 ? cherry : lagoon)
      deck.setFrame(10.424 * sign, 0, -1.73, -sign * 0.28, 0, -sign * 0.24)
      deck.add(
        ball,
        sign > 0 ? 0xff8032 : 0x1d9de6,
        0,
        1.493,
        0,
        0.614,
        1.91,
        0.201,
        0.044,
      )
      deck.add(ball, ivory, 0, 1.531, 0.056, 0.103, 1.862, 0.166)
      deck.add(star, ivory, 0, 2.21, 0.223, 0.32, 0.32, 1)
    }
    deck.setFrame()
    for (let j = -5; j <= 5; j++) {
      const x = j * 3.41
      deck.add(drum, oak, x, 0.47, -0.57, 0.185, 1.03, 0.185, 0.028)
      deck.add(drum, ivory, x, 0.77, -0.57, 0.197, 0.103, 0.197)
      if (j < 5)
        for (const dir of signs)
          deck.box(
            0xe9ad6b,
            x + 1.705 + dir * 0.85,
            0.5,
            -0.57,
            1.77,
            0.092,
            0.093,
            0,
            0,
            0,
            0.22 * dir,
          )
    }
    deck.add(belt, cherry, 0, 0.836, -0.219, 0.633, 0.633, 0.633, 0.026)
    for (let i = 0; i < 4; i++)
      deck.add(
        band,
        ivory,
        0,
        0.836,
        -0.219,
        0.634,
        0.634,
        0.634,
        0,
        0,
        0,
        i * half - 0.23,
      )
    deck.mesh(row)
    const side = border(17.75 * s, 0, -s * half)
    const grove = new Batch()
    for (const sign of signs) {
      grove.setFrame(sign * 8.87, 0, -3.04)
      palm(grove, 5.336)
    }
    grove.setFrame(s * 3.396, 0, -3.355)
    parasol(grove, grape)
    grove.setFrame(-s * 4.29, 0, -4.865)
    for (let j = -2; j <= 2; j++) {
      grove.add(drum, oak, j * 1.544, 0.437, 0, 0.164, 1.38, 0.166, 0.023)
      grove.add(drum, ivory, j * 1.544, 0.829, 0, 0.175, 0.198, 0.175)
    }
    grove.box(oak, 0, 0.643, 0, 6.39, 0.168, 0.152)
    grove.mesh(side, false)
    for (let i = 0; i < 4; i++) {
      b.setFrame(s * (44 + i * 2.357), 0, -33 + i * 23, s * 1.082)
      b.add(ball, 0x468498, 0, 0.53, 0, 8, 4.084, 5)
      b.add(ball, 0x68c775, 0, 2.81, 0, 6.959, 2.93, 4.114)
      b.add(taper, 0x447294, -1.44, 4.43, 0, 2.744, 6.81 + i, 2.352)
      b.add(ball, 0x75db67, -1.44, 7.714 + i / 2, 0, 2.28, 1.155, 2.14)
    }
    b.setFrame()
    for (let j = 0; j < 28; j++) {
      const x = -21 + j * 1.563
      paint(
        b,
        0xfbb963,
        x,
        s * (13.36 + 1.974 * Math.cos(j * 8.157)),
        0.289,
        0.13,
        -0.012,
        0,
        disc,
      )
      paint(
        b,
        0xf5be71,
        x + 0.262,
        s * (13.51 + 1.974 * Math.cos(j * 8.157)),
        0.124,
        0.083,
        -0.012,
        0,
        disc,
      )
    }
  }
  for (let i = 0; i < 211; i++) {
    const x = ((i * 23.897) % 90) - 45,
      z = ((i * 47.863) % 90) - 45 + 5 * Math.sin(i * 3.446)
    if (Math.abs(x) < 24.7 && Math.abs(z) < 17.82) continue
    paint(b, i % 3 ? 0x7debe0 : ivory, x, z, 2.17 + Math.sin(i), 0.166, -0.31)
  }
  b.mesh(group, false)
  const foam = surf.mesh(group, false)
  const boats = [cherry, lagoon, grape, gold].map((c) => sloop(group, c))
  return (t: number) => {
    foam.scale.x = foam.scale.z = 1 + 0.019 * Math.sin(t * 1.86)
    boats.forEach((boat, i) => {
      const a = i * half + t * 0.039
      boat.position.set(
        34 * Math.sin(a),
        -0.392 + 0.083 * Math.cos(t * 2 + i),
        30 * Math.cos(a),
      )
      boat.rotation.set(0, a, Math.sin(t * 1.98 + i) * 0.063, 'YXZ')
    })
  }
}

const topPanel = new T.CylinderGeometry(0.106, 1, 1, 2, 1, true, 0, turn / 12)
const canvas = new T.CylinderGeometry(1, 1, 1, 2, 1, true, 0, turn / 12)
function tent(b: Batch, c: number) {
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12
    b.add(topPanel, i % 2 ? c : ivory, 0, 4.42, 0, 3.697, 3.316, 3.697, 0, 0, a)
    b.add(canvas, i % 2 ? c : ivory, 0, 1.278, 0, 3.37, 2.94, 3.37, 0, 0, a)
    b.add(canvas, i % 2 ? gold : c, 0, 2.654, 0, 3.697, 0.298, 3.697, 0, 0, a)
    const x = Math.sin(a),
      z = Math.cos(a)
    b.add(drop, ivory, 3.634 * x, 2.496, 3.634 * z, 0.143, 0.143, 0.143)
  }
  b.box(ink, 0, 1, 3.249, 2.274, 2.36, 0.462, 0.036)
  for (const s of signs) {
    b.box(c, s * 1.039, 1.154, 3.481, 0.542, 2.58, 0.211, 0.032, 0, 0, s * 0.3)
    b.add(star, gold, s * 1.872, 1.236, 2.887, 0.424, 0.424, 1, 0, 0, s * 0.588)
  }
  b.box(c, 0, 2.291, 3.47, 2.484, 0.483, 0.203, 0.035)
  b.add(star, gold, 0, 2.43, 3.63, 0.561, 0.561, 1)
  b.add(drum, oak, 0, 6.578, 0, 0.073, 1.28, 0.073)
  b.add(triangle, c, 0.417, 6.898, 0, 0.568, 1, 1, 0, 0, 0, -half)
  b.add(drop, gold, 0, 7.207, 0, 0.158, 0.166, 0.158)
}

function garlands(b: Batch) {
  for (let i = -2; i <= 2; i++) {
    const x = i * 8.24
    b.add(drum, grape, x, 1.188, 0, 0.126, 2.451, 0.126, 0.032)
    b.add(drum, gold, x, 0.312, 0, 0.24, 0.656, 0.24, 0.025)
    b.add(drop, gold, x, 2.434, 0, 0.239, 0.254, 0.239, 0.021)
    if (i === 2) break
    for (let j = 0; j < 9; j++) {
      const a = (j + 0.5) / 9
      const y = 2.27 - Math.sin(a * Math.PI) * 0.809
      b.box(
        ink,
        x + 8.24 * a,
        y,
        0,
        0.966,
        0.061,
        0.055,
        0,
        0,
        0,
        -0.297 * Math.cos(a * Math.PI),
      )
      b.add(
        triangle,
        [cherry, gold, lagoon, grape][(j + i + 2) % 4],
        x + 8.24 * a,
        y - 0.27,
        0.04,
        0.423,
        0.524,
        1,
        0,
        0,
        0,
        Math.PI - 0.297 * Math.cos(a * Math.PI),
      )
    }
  }
}
function ferris(group: T.Group) {
  const b = new Batch(),
    wheel = new Batch()
  const ring = new T.TorusGeometry(1, 0.033, 5, 32)
  for (const s of signs) {
    b.box(
      0x754295,
      s * 2.883,
      4.669,
      -28,
      0.798,
      11.8,
      0.986,
      0.077,
      0,
      0,
      s * 0.548,
    )
    wheel.add(ring, s < 0 ? cherry : gold, 0, 0, s * 0.36, 8.52, 8.52, 8.52)
  }
  for (let i = 0; i < 14; i++) {
    wheel.setFrame(0, 0, 0, 0, 0, (i * turn) / 14)
    wheel.box(ivory, 0, 4.139, 0, 0.188, 8.641, 0.235)
    wheel.add(
      drum,
      [lagoon, cherry, grape, gold][i % 4],
      0,
      8.565,
      0,
      0.937,
      1.378,
      0.937,
      0.042,
      half,
    )
    wheel.add(drum, ivory, 0, 8.565, 0.707, 0.601, 0.125, 0.601, 0, half)
    wheel.add(star, gold, 0, 8.565, 0.803, 0.481, 0.481, 1)
  }
  wheel.setFrame()
  wheel.add(drum, cherry, 0, 0, 0, 2.461, 1.743, 2.461, 0.044, half)
  wheel.add(star, gold, 0, 0, 0.923, 2.298, 2.298, 1)
  b.mesh(group, false)
  const node = wheel.mesh(group, false)
  node.position.set(0, 9.441, -28)
  return node
}

function festival(group: T.Group, border: Border) {
  const b = new Batch()
  paint(b, 0xd98b7b, 0, 0, 140, 140, -0.051)
  for (let i = 0; i < 27; i++) {
    const a = (turn * i) / 27,
      h = 10 + 6 * Math.sin(i * 9.25)
    b.setFrame(49 * Math.sin(a), 0, 44 * Math.cos(a), a)
    b.box(
      [0xa174bf, 0x7085c3, 0xd377a1][i % 3],
      0,
      h * 0.5 - 0.122,
      0,
      11.077,
      h,
      11,
    )
    b.box(0xffc385, 0, h, 0, 11.44, 0.565, 11.43)
    for (let j = 1; j * 3 < h; j++)
      b.box(0xfeb883, 0, j * 3 - 0.786, -5.524, 9.148, 1.308, 0.108)
  }
  b.setFrame()
  for (const s of signs) {
    const row = border(0, 10.5 * s, s < 0 ? 0 : Math.PI)
    const tents = new Batch(),
      flags = new Batch()
    flags.setFrame(0, 0, -0.428)
    garlands(flags)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 8.53
      tents.setFrame(x, 0, -6.17 - (j % 2), 0.24 * Math.sin(j * 8))
      tent(tents, [grape, cherry, lagoon, gold][j])
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 8.24
      for (let j = -1; j <= 1; j++) {
        const y = 4.047 + Math.cos(i + 2 * j) * 0.552
        flags.setFrame(x, 0, -1.513)
        flags.box(
          ink,
          j * 0.232,
          y / 2,
          0,
          0.033,
          y,
          0.043,
          0,
          0,
          0,
          -j * 0.115,
        )
        flags.add(
          ball,
          [gold, cherry, lagoon][j + 1],
          j * 0.49,
          y,
          j * 0.31,
          0.476,
          0.631,
          0.494,
          0.033,
          0,
          0,
          -j * 0.26,
        )
        flags.add(
          drop,
          ivory,
          j * 0.49 - 0.12,
          y + 0.22,
          j * 0.31 + 0.402,
          0.113,
          0.181,
          0.069,
        )
      }
    }
    tents.mesh(row, false)
    flags.mesh(row)
    const side = border(17.77 * s, 0, -s * half)
    const end = new Batch()
    for (const sign of signs) {
      end.setFrame(sign * 12.321, 0, -6.578)
      tent(end, sign < 0 ? 0xf56831 : grape)
    }
    // A walk-through striped gate at either end of the midway.
    end.setFrame(-s * 4.291, 0, -3.477)
    for (const sign of signs) {
      end.box(cherry, sign * 3.54, 2.547, 0, 0.69, 5.38, 0.797, 0.044)
      for (let j = 0; j < 5; j++)
        end.box(ivory, sign * 3.54, j + 0.42, 0, 0.696, 0.466, 0.811)
      end.add(ball, gold, sign * 3.54, 5.595, 0, 0.474, 0.595, 0.474, 0.033)
    }
    end.box(grape, 0, 4.917, 0, 8.147, 1.134, 1.145, 0.045)
    for (let j = -3; j <= 3; j++)
      end.add(star, gold, j * 1.082, 4.92, 0.583, 0.468, 0.468, 1)
    end.mesh(side)
  }
  b.mesh(group, false)
  const wheel = ferris(group)
  return (t: number) => {
    wheel.rotation.z = t * 0.153
  }
}

const wreath = new T.TorusGeometry(1, 0.24, 4, 12)
function chalet(b: Batch, c: number) {
  b.box(0xc36945, 0, 1.47, -2.267, 6.672, 3.181, 4.535, 0.058)
  b.add(shape.prism, c, 0, 3.868, -2.273, 3.838, 4.55, 1.663, 0, -half)
  b.box(0xaf523f, 1.864, 4.371, -2.416, 0.856, 3.332, 0.925, 0.038)
  b.box(snow, 1.864, 6.036, -2.416, 1.102, 0.351, 1.188, 0.03)
  for (const s of signs) {
    b.box(
      snow,
      s * 1.891,
      4.291,
      -2.272,
      4.682,
      0.409,
      5.821,
      0.043,
      0,
      0,
      -s * 0.575,
    )
    b.box(c, s * 2.733, 1.59, 0.096, 0.273, 3.24, 0.295)
    b.box(0x683655, s * 1.91, 1.698, 0.092, 1.361, 1.859, 0.204, 0.026)
    b.box(0xffba46, s * 1.91, 1.698, 0.222, 1.112, 1.553, 0.063)
    b.box(ivory, s * 1.91, 1.698, 0.277, 1.143, 0.11, 0.075)
    b.box(ivory, s * 1.91, 1.698, 0.275, 0.105, 1.539, 0.075)
    b.box(snow, s * 1.91, 0.822, 0.335, 1.464, 0.196, 0.396, 0.019)
  }
  b.box(c, 0, 1.341, 0.114, 1.73, 2.681, 0.316, 0.04)
  b.add(drop, gold, 0.586, 1.126, 0.362, 0.127, 0.117, 0.12)
  b.add(wreath, 0x16705c, 0, 1.887, 0.321, 0.367, 0.367, 0.367)
  b.add(drop, cherry, 0, 1.464, 0.41, 0.171, 0.157, 0.11)
  b.box(0x6b3943, 0, 2.973, 0.345, 7.333, 0.194, 0.428)
  for (let j = -5; j <= 5; j++)
    b.add(
      drop,
      j % 2 ? gold : ivory,
      j * 0.598,
      2.805,
      0.451,
      0.144,
      0.19,
      0.142,
    )
  b.add(star, ivory, 0, 3.91, 0.082, 0.639, 0.639, 1)
}
function pine(b: Batch, h: number) {
  b.add(drum, oak, 0, h * 0.188, 0, h * 0.061, h * 0.44, h * 0.059)
  for (let j = 0; j < 3; j++) {
    const r = h * (0.314 - 0.062 * j),
      y = h * (0.407 + 0.191 * j)
    b.add(
      shape.cone,
      j % 2 ? 0x087769 : 0x127264,
      0,
      y,
      0,
      r,
      0.446 * h,
      r,
      0.033,
    )
    b.add(
      shape.cone,
      snow,
      0,
      y + 0.062 * h,
      0,
      r * 0.946,
      0.438 * h,
      r * 0.946,
      0.028,
    )
  }
}
function fir(group: T.Group) {
  const b = new Batch(),
    lights = new Batch()
  pine(b, 12)
  for (let j = 0; j < 3; j++) {
    const n = 16 - 3 * j,
      r = 3.25 - j * 0.678
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n,
        x = r * Math.sin(a),
        z = r * Math.cos(a)
      lights.add(
        ball,
        [gold, cherry, 0x49fadb, ivory][i % 4],
        x,
        3.24 + j * 2.32,
        z,
        0.328,
        0.34,
        0.342,
      )
    }
  }
  lights.add(star, gold, 0, 13, 0, 1.55, 1.55, 0.7)
  lights.add(star, ivory, 0, 13, 0.13, 0.953, 0.953, 0.7)
  b.mesh(group, false).position.z = -6.24
  const bulbs = lightMaterial.clone()
  lights.mesh(group, false, bulbs).position.z = -6.24
  return bulbs
}

function market(group: T.Group, border: Border) {
  const ridge = new Batch()
  paint(ridge, 0xcedffb, 0, 0, 154, 154, -0.049)
  for (let i = 0; i < 20; i++) {
    const a = (i * turn) / 20,
      h =
        i === 9 || i === 10
          ? 2.729
          : 17 + 8 * Math.cos(i * 9.412) + 5 * Math.sin(i * 6.731)
    ridge.setFrame(45 * Math.sin(a), 0, 36 * Math.cos(a), a)
    ridge.add(
      shape.cone,
      i % 2 ? 0x8784c5 : 0x677ec4,
      0,
      h * 0.46,
      0,
      12,
      h,
      11,
    )
    ridge.add(shape.cone, snow, 0, h * 0.783, 0, 5.126, h * 0.408, 4.53)
  }
  ridge.mesh(group, false)
  for (const s of signs) {
    const row = border(0, 10.51 * s, s < 0 ? 0 : Math.PI),
      b = new Batch()
    for (const sign of signs) {
      b.setFrame(sign * 8.013, 0, -4.643, -sign * 0.227)
      chalet(b, sign < 0 ? cherry : 0x008485)
      b.setFrame(sign * 14.427, 0, -4.112)
      pine(b, 6.458 + s * 0.788)
      b.setFrame(sign * 17.66, 0, -6.177)
      pine(b, 4.891 - sign * 0.982)
    }
    if (s > 0) {
      b.setFrame(0, 0, -4.26)
      chalet(b, grape)
    }
    b.setFrame()
    for (let j = -8; j <= 8; j++) {
      const x = j * 2.089
      b.add(
        drop,
        snow,
        x,
        0.031,
        -1.646,
        1.767,
        0.546 + 0.307 * Math.sin(j * 8),
        1.462,
      )
      b.box(oak, x, 0.72, -0.816, 0.211, 1.582, 0.216, 0.022)
      b.box(snow, x, 1.5, -0.816, 0.286, 0.156, 0.268)
      if (j < 8) b.box(oak, x + 1.044, 0.943, -0.829, 2.096, 0.188, 0.132)
      if (j % 4 === 0) {
        b.box(ink, x, 1.815, -0.816, 0.368, 0.832, 0.364, 0.021)
        b.box(0xffb82b, x, 2.243, -0.816, 0.483, 0.578, 0.483, 0.023)
        b.add(shape.cone, cherry, x, 2.681, -0.816, 0.511, 0.405, 0.511, 0.034)
        b.add(drop, snow, x, 2.787, -0.816, 0.223, 0.121, 0.224)
      }
    }
    b.mesh(row)
    const side = border(17.77 * s, 0, -s * half)
    const end = new Batch()
    end.setFrame(s * 4.98, 0, -6.011)
    chalet(end, cherry)
    for (const sign of signs) {
      end.setFrame(sign * 12.89, 0, -3.003)
      pine(end, 6.38)
      end.setFrame(sign * 9.54, 0, -1.919)
      pine(end, 4.298)
    }
    end.setFrame(-s * 4.29, 0, -5.602)
    for (const sign of signs) {
      end.box(oak, sign * 3.495, 2.412, 0, 0.427, 4.952, 0.394, 0.038)
      end.box(cherry, sign * 3.495, 1.4, 0, 0.466, 1.036, 0.483)
    }
    end.box(oak, 0, 4.61, 0, 8.781, 0.476, 0.482, 0.047)
    end.box(snow, 0, 4.94, 0, 8.938, 0.337, 0.662, 0.026)
    for (let j = -3; j <= 3; j++) {
      end.box(ivory, j * 1.096, 4.107, 0, 0.062, 0.675, 0.067)
      end.add(
        star,
        j % 2 ? gold : ivory,
        j * 1.096,
        3.731,
        0.081,
        0.419,
        0.42,
        1,
      )
    }
    end.mesh(side, false)
  }
  const tree = fir(border(0, -10.51, 0)),
    flakes = new Batch(),
    dot = new T.OctahedronGeometry(1)
  // Keep falling snow outside of the street and the customer's order icons.
  for (let i = 0; i < 336; i++) {
    const x = ((i * 51.87) % 58) - 29,
      z = ((i * 16.986) % 48) - 24
    if (Math.abs(x) < 19 && Math.abs(z) < 12) continue
    const r = 0.057 + 0.037 * Math.sin(i * 4.98)
    flakes.add(dot, snow, x, ((i * 3.262) % 11) + 0.12, z, r, r * 1.397, r)
  }
  const fall = flakes.mesh(group, false, lightMaterial)
  const p = fall.geometry.attributes.position,
    initial = p.array.slice()
  fall.frustumCulled = false
  return (t: number) => {
    tree.color.setScalar(0.881 + 0.118 * Math.sin(t * 2.864))
    fall.position.x = 0.38 * Math.cos(t * 0.94)
    const dy = (t * 1.368) % 11
    const step = dot.attributes.position.count
    for (let i = 0; i < p.count; i += step) {
      const move = initial[i * 3 + 1] < dy ? 11 - dy : -dy
      for (let j = i; j < i + step; j++) p.setY(j, initial[j * 3 + 1] + move)
    }
    p.needsUpdate = true
  }
}

export function arenas(scene: T.Scene) {
  const weather = sky(scene)
  const sites = [beach, festival, market].map((build, k) => {
    const group = new T.Group()
    scene.add(group)
    group.visible = false
    pavement(group, k)
    const walls: T.Group[] = []
    const border: Border = (x, z, yaw) => {
      const wall = new T.Group()
      wall.position.set(x, 0, z)
      wall.rotation.y = yaw
      walls.push(wall)
      group.add(wall)
      return wall
    }
    const move = build(group, border)
    return { group, walls, move }
  })
  let active = sites[0]
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    before.apply(this, args)
    // Each wall faces the market. Cull it as the chase camera crosses
    // its plane, including both sides when the player is in a corner.
    const eye = args[2].position
    for (const wall of active.walls) {
      const { x, z } = wall.position
      wall.visible = x
        ? eye.x * Math.sign(x) < 17.45
        : eye.z * Math.sign(z) < 10.15
    }
  }
  return (t: number, s: State, _me: Player) => {
    const k = s.data.arena ?? 0
    active.group.visible = false
    active = sites[k]
    active.group.visible = true
    weather(t, s, k)
    active.move(t)
  }
}
