import * as T from 'three'
import { Batch, ink, shape, toon } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State } from '../../kit/types'
import { road, width, type Match } from './rules'

const tau = Math.PI * 2,
  half = Math.PI / 2,
  sides = [-1, 1]
const cream = 0xfff5d2,
  coral = 0xff514d,
  mango = 0xffb427,
  teal = 0x0acdae,
  raspberry = 0xff568e
const donut = new T.TorusGeometry(1, 0.303, 5, 14)
const tube = new T.CylinderGeometry(1, 1, 1, 7)
const stone = new T.CylinderGeometry(0.86, 1, 1, 7)
const gem = new T.SphereGeometry(1, 4, 2)
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const skies = [
  {
    horizon: 0x99e4ff,
    zenith: 0x208aff,
    sun: 0xfff5e2,
    ground: 0xd9beb2,
    near: 33,
    far: 91,
  },
  {
    horizon: 0xffd291,
    zenith: 0x735fca,
    sun: 0xffd390,
    ground: 0xc97654,
    near: 29,
    far: 106,
  },
  {
    horizon: 0xff9168,
    zenith: 0x7a428f,
    sun: 0xffcfad,
    ground: 0x1378ac,
    near: 26,
    far: 96,
  },
]

// Only roadside details within sight of the van are submitted. World-space
// indices keep the scene fixed even after a checkpoint skip or a new trip.
function stretch(d: Match, step: number, draw: (m: number, index: number) => void) {
  const first = Math.floor((d.progress - 16) / step)
  const end = Math.ceil((d.progress + skies[d.arena].far + 4) / step)
  for (let j = first; j <= end; j++) draw(j * step, j + 128)
}

function horizon(group: T.Group, id: number) {
  const theme = skies[id],
    dome = new T.SphereGeometry(133, 24, 34)
  const low = new T.Color(),
    high = new T.Color(theme.zenith)
  const values = [],
    pos = dome.attributes.position
  for (let i = 0; i < pos.count; i++) {
    low.setHex(theme.horizon).lerp(high, Math.min(1, Math.max(0, pos.getY(i) / 40)))
    values.push(low.r, low.g, low.b)
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(values, 3))
  const sky = new T.Mesh(
    dome,
    new T.MeshBasicMaterial({
      side: T.BackSide,
      toneMapped: false,
      fog: false,
      depthWrite: false,
      vertexColors: true,
    }),
  )
  sky.renderOrder = -14
  const clouds = new Batch()
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.395,
      c = [cream, 0xffb389, 0xf37498][id]
    clouds.setFrame(
      Math.sin(a) * 83,
      6 + Math.cos(i * 7.777) * 4.883,
      -Math.cos(a) * 83,
      -a,
    )
    for (let j = -1; j <= 1; j++)
      clouds.add(shape.ball, c, j * 4, j ? 0 : 1, 0, 6.929, j ? 1.875 : 3.718, 4.997)
  }
  if (id !== 0) {
    const x = id === 1 ? -26 : 33,
      y = id === 1 ? 9 : 4
    clouds.setFrame()
    clouds.oval(id === 1 ? 0xffefb6 : 0xffdb71, x, y, -76, 9.876, 9.873, 5.768)
  }
  const layer = clouds.mesh(
    group,
    false,
    new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true, fog: false }),
  )
  group.add(sky)
  const ground = new Batch()
  ground.box(theme.ground, 0, -0.445, -41, 280, 0.59, 244)
  const floor = ground.mesh(group, false, id === 2 ? flat : undefined)
  return (d: Match) => {
    sky.position.set(d.van.x, 0, d.van.z)
    layer.position.set(d.van.x * 0.761, 0, d.van.z)
    floor.position.z = d.van.z
  }
}

// Two continuous strips per side run parallel to the playable surface.
// Reuse the same buffer for curbs, grassy verges and moving breakers.
function edges(scene: T.Scene) {
  const rows = 140,
    lanes = 4
  const vertices = new T.BufferAttribute(new Float32Array(rows * lanes * 2 * 3), 3)
  vertices.setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', vertices)
  const faces = []
  for (let j = 0; j < rows - 1; j++)
    for (let s = 0; s < 2; s++)
      for (let k = 0; k < lanes; k += 2) {
        const i = j * lanes * 2 + s * lanes + k,
          l = i + 2 * lanes
        if (s === 0) faces.push(i, l, i + 1, l, l + 1, i + 1)
        else faces.push(i, i + 1, l, l, i + 1, l + 1)
      }
  geo.setIndex(faces)
  const colors = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  geo.setAttribute('color', colors)
  const normals = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let i = 0; i < vertices.count; i++) normals.setY(i, 1)
  geo.setAttribute('normal', normals)
  const mesh: T.Mesh<T.BufferGeometry, T.Material> = new T.Mesh(geo, toon)
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  scene.add(mesh)
  let previous = -1
  return (d: Match) => {
    const n = d.arena,
      start = Math.floor(d.progress) - 19
    if (previous !== n) {
      mesh.material = n === 2 ? flat : toon
      const a = new T.Color([0xffedcd, 0xb1ce55, 0xfff8da][n]),
        b = new T.Color([0xe8d5be, 0x86b943, 0x51cdd6][n])
      for (let i = 0; i < colors.count; i++) {
        const c = i % 4 < 2 ? a : b
        colors.setXYZ(i, c.r, c.g, c.b)
      }
      colors.needsUpdate = true
      previous = n
    }
    const tick = d.ticks * 0.052
    for (let j = 0; j < rows; j++) {
      const m = start + j,
        x = road(m, n),
        r = width(m, n, d.ticks)
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1,
          base = j * 2 * lanes + i * lanes
        const foam = n === 2 ? 0.13 * Math.cos(m * 2.693 + tick * s) : 0
        const a = x + (r - 0.125) * s,
          b = x + (r + 0.363 + foam) * s
        const c =
          x +
          (r +
            (n === 0
              ? 4.739
              : n === 1
                ? 6.213
                : 1.463 + Math.sin(m * 0.641 + tick) * 0.453)) *
            s
        vertices.setXYZ(base, a, -0.077, -m)
        vertices.setXYZ(base + 1, b, -0.079, -m)
        vertices.setXYZ(base + 2, b, -0.079, -m)
        vertices.setXYZ(base + 3, c, -0.147, -m)
      }
    }
    vertices.needsUpdate = true
  }
}

// Street-facing model space is +Z. Different rooflines and 3D shop
// emblems break up the blocks as the road weaves between them.
function storefront(wall: number, awning: number, id: number) {
  const b = new Batch(),
    glass = 0x276694
  const h = [8.438, 12.147, 10.205, 7.437][id]
  b.box(wall, 0, h * 0.5, 0, 10.765, h, 8.834, 0.061)
  b.box(cream, 0, h, 0, 11.226, 0.587, 9.381, 0.046)
  b.box(wall, 0, h + 0.374, 0, 10.561, 0.371, 8.936)
  b.box(0x703c5b, 0, 0.227, 4.428, 10.842, 0.486, 0.317)
  b.box(cream, 0, 3.951, 4.419, 10.982, 0.586, 0.582, 0.036)
  for (const q of sides) {
    b.box(cream, q * 4.997, 2.029, 4.511, 0.427, 3.994, 0.764)
    b.box(ink, q * 2.812, 1.929, 4.526, 3.427, 2.771, 0.217)
    b.box(glass, q * 2.812, 1.925, 4.662, 3.224, 2.571, 0.111)
    b.box(0x66bee5, q * 2.812, 2.84, 4.734, 3.129, 0.267, 0.072)
    b.box(cream, q * 2.812, 0.598, 4.818, 3.618, 0.22, 0.791)
  }
  b.box(ink, 0, 1.526, 4.501, 1.871, 3.256, 0.319)
  b.box(awning, 0, 1.421, 4.681, 1.443, 3.037, 0.168)
  b.box(glass, 0, 1.959, 4.786, 1.213, 1.807, 0.061)
  b.add(gem, mango, 0.487, 1.164, 4.902, 0.093, 0.101, 0.103)
  for (let j = -5; j <= 5; j++) {
    const c = j % 2 ? awning : cream
    b.box(c, 0.877 * j, 3.713, 5.369, 0.884, 0.241, 2.173, 0, 0.287)
    b.box(c, 0.877 * j, 3.256, 6.381, 0.886, 0.494, 0.211)
  }
  for (let row = 0; row < (id === 1 ? 2 : 1); row++)
    for (let j = -1; j <= 1; j++) {
      const x = j * 3.226,
        y = 5.934 + row * 3.239
      b.box(cream, x, y, 4.438, 2.223, 2.131, 0.228)
      b.box(glass, x, y, 4.574, 1.834, 1.831, 0.082)
      b.box(cream, x, y + 0.236, 4.642, 1.872, 0.113, 0.077)
      b.box(cream, x, y - 1.057, 4.722, 2.484, 0.188, 0.733)
    }
  b.box(ink, 4.432, 5.34, 5.878, 0.129, 0.138, 3.111)
  b.cyl(awning, 4.432, 4.715, 6.839, 0.897, 0.107, 0.023, 0, half)
  b.cyl(cream, 4.432, 4.715, 6.839, 0.767, 0.13, 0, 0, half)
  b.setFrame(4.432, 4.715, 6.839, half)
  if (id % 2) {
    b.add(shape.cone, 0xd47934, 0, -0.29, 0, 0.291, 0.607, 0.255, 0, Math.PI)
    b.add(shape.ball, raspberry, 0, 0.208, 0, 0.383, 0.343, 0.325)
    b.add(shape.ball, coral, 0.077, 0.551, 0, 0.093, 0.117, 0.095)
  } else {
    b.add(donut, id ? teal : raspberry, 0, 0, 0, 0.454, 0.457, 0.67, 0.031)
    for (const q of sides)
      b.box(mango, q * 0.328, 0.234, 0, 0.271, 0.109, 0.508, 0, 0, 0, 0.536)
  }
  return b
}

function city(copies: Copies) {
  const shops = [
    [0xff9d68, coral],
    [0x7ee3db, teal],
    [0xffda66, 0x469bef],
    [0xff8ca3, raspberry],
  ].map(([wall, awning], n) => copies.part(storefront(wall, awning, n), 12))
  const skyline = new Batch()
  skyline.box(0x548fc2, 0, 7.032, 0, 11.637, 14.359, 9.533)
  skyline.box(0x7180af, 0, 14.876, 0, 8.283, 1.849, 7.847)
  for (let i = 0; i < 5; i++)
    skyline.box(0x94f0f1, 0, 3.026 + i * 2.195, 0, 11.842, 1.218, 9.775)
  const office = copies.part(skyline, 28)
  const b = new Batch()
  b.box(ink, 0, 1.932, 0, 0.153, 3.911, 0.155)
  b.box(ink, 0, 3.849, 0.33, 0.214, 0.218, 0.957)
  b.box(mango, 0, 3.846, 0.835, 0.61, 0.265, 0.722, 0.031)
  b.box(cream, 0, 3.681, 0.842, 0.506, 0.16, 0.661)
  b.box(ink, 0, 0.297, 0, 0.324, 0.691, 0.336)
  b.box(coral, 0, 2.91, 0, 0.683, 0.982, 0.203, 0.018)
  b.box(cream, 0, 2.911, 0, 0.529, 0.136, 0.241)
  const light = copies.part(b, 28, true)
  const tree = new Batch()
  tree.box(0x806569, 0, 0.212, 0, 1.984, 0.499, 1.662, 0.038)
  tree.box(0x85c64b, 0, 0.481, 0, 1.877, 0.114, 1.511)
  tree.add(tube, 0x793e38, 0, 1.124, 0, 0.221, 1.662, 0.238)
  tree.add(shape.ball, 0x36b576, 0, 2.361, 0, 1.33, 1.207, 1.121, 0.033)
  tree.add(shape.ball, 0x99d847, 0.26, 2.928, 0, 0.944, 0.984, 0.895)
  const bush = copies.part(tree, 26, true)
  const bench = new Batch()
  for (const q of sides) {
    bench.box(ink, q * 1.177, 0.354, 0, 0.203, 0.757, 0.705)
    bench.box(ink, q * 1.177, 0.767, -0.313, 0.113, 1.535, 0.126)
  }
  bench.box(0xe27b49, 0, 0.769, 0, 2.836, 0.182, 0.844, 0.025)
  bench.box(0xfaa556, 0, 1.354, -0.336, 2.897, 0.453, 0.134, 0.028)
  const seat = copies.part(bench, 16, true)
  return (d: Match) => {
    stretch(d, 12, (m, j) => {
      for (const s of sides) {
        const k = j + (s > 0 ? 2 : 0),
          v = m + s * 2.42
        const yaw = -s * half
        const r = road(v, 0),
          w = width(v, 0)
        shops[(k * 3 + Math.floor(j / 5)) % 4](
          r + s * (w + 13.313),
          -0.183,
          -v,
          yaw,
          1,
          0.965 + 0.106 * Math.sin(k * 17.71),
        )
        office(r + s * 32.197, -0.188, -v, yaw, 1, 1.53 + 0.547 * Math.cos(j * 7.85 + s))
        if (k % 2) light(r + s * (w + 4.984), -0.142, -v, yaw)
        else bush(r + s * (w + 5.322), -0.141, -v, yaw)
        if (k % 3 === 0)
          seat(road(v + 4, 0) + s * (width(v + 4, 0) + 2.528), -0.119, -v - 4, yaw)
      }
    })
  }
}

function mountains(copies: Copies) {
  const mountain = new Batch()
  mountain.add(shape.cone, 0x7a5385, 0, 6.558, 0, 13.691, 19.714, 10.531)
  mountain.add(shape.cone, 0xffdebe, 0, 13.104, 0, 4.724, 6.811, 3.676)
  mountain.add(shape.cone, 0x975671, -6.193, 3.888, 2.773, 7.679, 11.697, 6.785)
  const peak = copies.part(mountain, 24)
  const wall = new Batch()
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.701,
      h = 5.913 + (i % 2) * 2.921
    wall.add(stone, 0x984d48, x, h * 0.48, 0, 3.494, h, 3.447, 0.042)
    wall.add(stone, 0xd1694b, x, h * 0.617, 0, 3.254, 0.435, 3.236)
    wall.add(stone, 0xeca053, x, h * 0.937, 0, 3.212, 0.802, 3.194)
    wall.add(stone, 0x97bf48, x, h + 0.066, 0, 3.261, 0.467, 3.208)
  }
  const crag = copies.part(wall, 16)
  const pine = new Batch()
  pine.add(tube, 0x5e3540, 0, 0.91, 0, 0.19, 1.906, 0.181)
  for (let k = 0; k < 3; k++) {
    const r = 1.628 - k * 0.314
    pine.add(
      shape.cone,
      [0x195653, 0x227259, 0x32a362][k],
      0,
      1.935 + k * 1.037,
      0,
      r,
      2.658,
      r,
      0.029,
    )
  }
  const fir = copies.part(pine, 76, true)
  const gravel = new Batch()
  gravel.add(stone, 0x934343, 0, 0.396, 0, 1.458, 1.041, 0.94, 0.018, 0, 0, 0.137)
  gravel.add(stone, 0xeb8b54, 0.889, 0.139, 0.341, 0.786, 0.733, 0.916)
  for (const s of sides)
    gravel.add(
      shape.cone,
      0x658e47,
      -0.937,
      0.397 + s * 0.131,
      0.357 * s,
      0.31,
      1.371,
      0.292,
      0,
      0,
      0,
      s * 0.352,
    )
  for (const q of sides) {
    const x = -0.937 - q * 0.171,
      y = 0.863 + q * 0.131
    gravel.add(gem, cream, x, y, q * 0.357, 0.164, 0.193, 0.181)
    gravel.add(gem, mango, x + 0.063, y + 0.077, q * 0.336, 0.105, 0.091, 0.094)
  }
  const stones = copies.part(gravel, 30, true)
  const rail = new Batch()
  rail.box(0x643343, 0, 0.561, 0, 0.211, 1.328, 0.221)
  rail.box(cream, 0, 1.087, 0, 0.234, 0.262, 0.234)
  rail.box(coral, 0, 1.292, 0, 0.273, 0.147, 0.273)
  const post = copies.part(rail, 40)
  const beam = copies.part(
    new Batch().box(0xeac095, 0, 0.848, 0, 0.131, 0.268, 4.159, 0.017),
    40,
  )
  // Canvas balloon drifting over the lower valley on the outside of a turn.
  const balloon = new Batch()
  balloon.oval(coral, 0, 0, 0, 2.372, 2.841, 2.386, 0.056)
  balloon.cyl(cream, 0, 0, 0, 2.423, 0.762)
  balloon.cyl(mango, 0, -0.391, 0, 2.384, 0.327)
  balloon.box(0x8f5638, 0, -3.974, 0, 1.432, 0.903, 1.083, 0.034)
  for (const s of sides)
    balloon.box(ink, 0.664 * s, -3.032, 0, 0.058, 1.818, 0.06, 0, 0, 0, -s * 0.151)
  const floating = copies.part(balloon, 5)
  return (d: Match, t: number) => {
    stretch(d, 15, (m, j) => {
      for (const s of sides)
        peak(
          s * (36.927 + 5.213 * Math.cos(j * 1.747)),
          0,
          -m,
          0,
          1,
          1.051 + 0.432 * Math.sin(j * 4.687 + s),
        )
    })
    stretch(d, 11.28, (m, j) => {
      const h = 0.794 + 0.233 * Math.sin(j * 2.439)
      const x = road(m, 1) - width(m, 1) - 10.719
      crag(x, -0.35, -m, half, 1, h)
      fir(x, 8.98 * h - 0.397, -m, 0.923 * j, 0.828)
      if (j % 4 === 0)
        floating(
          23.163 + 1.476 * Math.sin(t * 0.376 + j),
          8.392 + 1.37 * Math.sin(t * 0.837 + j),
          -m,
          0,
          1.138 + 0.311 * Math.cos(j * 2.14),
        )
    })
    stretch(d, 6.5, (m, j) => {
      const c = road(m, 1),
        w = width(m, 1)
      fir(c - w - 5.269, -0.165, -m, j * 0.837, 0.75 + Math.cos(j * 3.751) * 0.173)
      fir(c + w + 6.348, -0.218, -m, j * 0.285, 0.961 + Math.cos(j * 3.482) * 0.264)
      if (j % 2 === 0)
        fir(
          c + w + 11.624,
          -0.177,
          -m + 1.873,
          j * 2.478,
          1.646 + 0.354 * Math.cos(j * 2.536),
        )
      if (j % 3 !== 1)
        stones(
          c - w - 2.927,
          -0.061,
          -m - 2.251,
          j * 1.463,
          0.72 + 0.144 * Math.cos(j * 6.973),
        )
    })
    const railX = (m: number) => road(m, 1) + width(m, 1) + 1.713
    stretch(d, 4, (m) => {
      const a = railX(m),
        b = railX(m + 4)
      post(a, -0.105, -m)
      beam(
        (a + b) * 0.5,
        -0.105,
        -m - 2,
        Math.atan2(a - b, 4),
        Math.hypot(4, b - a) / 4,
        1,
      )
    })
  }
}

function palm(b: Batch) {
  b.add(tube, 0x924133, -0.312, 2.114, 0, 0.227, 4.724, 0.207, 0.026, 0, 0, 0.137)
  for (let i = 0; i < 5; i++) {
    const y = 0.773 + i * 0.696
    b.add(tube, 0xe68d44, -0.012 - y * 0.137, y, 0, 0.249, 0.166, 0.231, 0, 0, 0, 0.137)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    b.add(
      shape.ball,
      i % 2 ? 0x14955f : 0x5ec54a,
      -0.637 + Math.sin(a) * 1.173,
      4.452 + 0.161 * (i % 2),
      Math.cos(a) * 1.173,
      0.392,
      0.176,
      1.536,
      0,
      0.213 + a * 0.015,
      a,
    )
  }
  for (const s of sides)
    b.add(shape.ball, 0x9b5330, -0.616 + s * 0.357, 4.162, 0.311, 0.324, 0.379, 0.369)
}

function parasol(b: Batch, tint: number) {
  b.cyl(cream, 0, 1.288, 0, 0.082, 2.816)
  b.add(shape.cone, tint, 0, 2.658, 0, 2.096, 0.977, 2.092, 0.032)
  b.add(shape.cone, cream, 0, 2.94, 0, 1.04, 0.547, 1.041)
  b.add(gem, mango, 0, 3.233, 0, 0.147, 0.217, 0.146)
  for (const s of sides) {
    b.box(cream, s * 1.23, 0.487, 0.984, 1.721, 0.132, 0.86, 0.023)
    b.box(tint, s * 1.23, 0.58, 0.984, 1.533, 0.076, 0.722)
    b.box(cream, s * 1.23, 0.881, 0.373, 1.685, 0.138, 0.937, 0.022, 1.091)
    b.box(tint, s * 1.23, 0.931, 0.433, 1.476, 0.12, 0.821, 0, 1.091)
    for (const q of sides)
      b.box(0xa95333, s * 1.23, 0.268, 0.974 + q * 0.316, 0.971, 0.419, 0.141)
  }
}

function beach(copies: Copies) {
  const island = new Batch()
  island.add(stone, 0x91fbff, 0, -0.236, 0, 6.506, 0.282, 6.244)
  island.add(stone, 0xf1aa55, 0, -0.476, 0, 5.623, 1.029, 5.412)
  island.add(stone, 0xffdc84, 0, 0.059, 0, 5.086, 0.279, 4.97)
  island.add(shape.ball, 0xe88661, -2.217, 0.216, -2.96, 1.018, 0.751, 0.884)
  island.add(shape.ball, 0xfeac5f, -0.821, 0.274, -3.216, 0.799, 0.491, 0.744)
  const atoll = copies.part(island, 18)
  const fronds = new Batch()
  palm(fronds)
  const tree = copies.part(fronds, 26)
  const colors = [coral, teal].map((tint) => {
    const b = new Batch()
    parasol(b, tint)
    return copies.part(b, 12)
  })
  const boat = new Batch()
  boat.add(shape.ball, 0xe44c42, 0, 0.114, 0, 2.588, 0.66, 1.051, 0.035)
  boat.box(cream, 0, 0.611, 0, 4.166, 0.253, 1.725)
  boat.cyl(ink, 0, 2.871, 0, 0.072, 4.938)
  for (const q of sides)
    boat.add(
      shape.prism,
      q === 1 ? cream : mango,
      q * 0.813,
      2.423,
      0,
      1.052,
      0.124,
      2.349,
      0,
      -half,
      0,
      q * 0.311,
    )
  const yacht = copies.part(boat, 14)
  const waves = new Batch(),
    streak = new T.PlaneGeometry(1, 1)
  for (let i = -5; i <= 5; i++) {
    const x = 14.671 + 6.141 * (i + 5),
      z = Math.sin(i * 2.22) * 3.914
    waves.add(
      streak,
      i % 3 ? 0xffc68f : 0x82f1ed,
      x,
      0,
      z,
      1.51 + (i % 2) * 0.873,
      0.148,
      1,
      0,
      -half,
    )
    waves.add(streak, 0x7ed3dd, x + 1.754, 0.006, z + 0.292, 1.926, 0.129, 1, 0, -half)
  }
  const sheen = copies.part(waves, 42)
  const buoy = new Batch()
  buoy.add(tube, cream, 0, 0.232, 0, 0.311, 0.251, 0.309)
  buoy.add(tube, coral, 0, 0.531, 0, 0.271, 0.363, 0.275)
  buoy.add(shape.cone, coral, 0, 0.893, 0, 0.264, 0.435, 0.268)
  buoy.add(tube, coral, 0, 0.063, 0, 0.363, 0.201, 0.357)
  buoy.add(tube, 0x7de2f3, 0, 0.024, 0, 0.529, 0.063, 0.51)
  const marker = copies.part(buoy, 26)
  return (d: Match, t: number) => {
    stretch(d, 18, (m, j) => {
      for (const s of sides) {
        const v = m + s * 5.903,
          k = j + Number(s > 0)
        const x = road(v, 2) + s * (17.637 + 1.387 * Math.cos(j * 3.619 + s))
        const yaw = -s * 1.119
        atoll(x, -0.022, -v, 0)
        const breeze = 0.062 * Math.sin(t * 1.85 + j * 0.446)
        tree(
          x + s * 0.934,
          0.166,
          -v - 1.582,
          j * 3.719,
          1.112 + 0.172 * Math.sin(k * 2.003),
          1.313,
          0,
          breeze,
        )
        if (k % 3) colors[k % 2](x - s * 0.944, 0.165, -v + 1.194, yaw)
        else tree(x - s * 1.456, 0.126, -v + 1.234, k * 0.872, 0.846, 0.904, 0, -breeze)
        if (k % 2)
          yacht(
            x + s * 13.727,
            0.043 + 0.081 * Math.sin(t * 2.08 + j),
            -v,
            Math.sin(k * 9.14) * 0.725,
            1,
            1,
            0,
            0.108 * Math.sin(t * 2.16 + k),
          )
      }
    })
    stretch(d, 7, (m, j) => {
      for (const s of sides)
        sheen(Math.sin(j * 7.32 + t * 0.737) * 1.786, -0.127, -m, s < 0 ? Math.PI : 0)
    })
    stretch(d, 13, (m, j) => {
      for (const s of sides) {
        const x = road(m, 2) + s * (width(m, 2, d.ticks) + 1.998)
        marker(
          x,
          -0.108 + 0.071 * Math.cos(t * 1.793 + j),
          -m,
          0,
          1,
          1,
          0,
          0.127 * Math.sin(t * 2.129 + j),
        )
      }
    })
  }
}

export function arenas(scene: T.Scene) {
  const copies = new Copies(scene)
  const updateEdges = edges(scene)
  const lights = scene.children.find(
    (c): c is T.DirectionalLight => c instanceof T.DirectionalLight,
  )
  const fog = new T.Fog(0xffffff, 25, 100),
    sky = new T.Color()
  scene.fog = fog
  scene.background = sky
  const rooms = [city, mountains, beach].map((build, id) => {
    const group = new T.Group()
    scene.add(group)
    return { group, paint: horizon(group, id), place: build(copies) }
  })
  return (t: number, s: State) => {
    const d = s.data as Match
    const theme = skies[d.arena]
    sky.setHex(theme.horizon)
    fog.color.copy(sky)
    fog.near = theme.near
    fog.far = theme.far
    if (lights) lights.color.setHex(theme.sun)
    updateEdges(d)
    copies.begin()
    for (const [i, room] of rooms.entries()) {
      room.group.visible = i === d.arena
      if (!room.group.visible) continue
      room.paint(d)
      room.place(d, t)
    }
    copies.end()
  }
}
