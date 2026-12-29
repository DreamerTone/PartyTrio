import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { State } from '../../kit/types'

const cream = 0xfff8de,
  coral = 0xff4e44,
  gold = 0xffcc40,
  pink = 0xff528e,
  aqua = 0x59efe7
const half = Math.PI / 2,
  tau = 2 * Math.PI,
  sides = [-1, 1]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const ring = new T.TorusGeometry(1, 0.225, 6, 18)
const disc = new T.CylinderGeometry(1, 1, 1, 64)

type Stage = T.Group
type Animate = (t: number, s: State) => void

// The horizon and water tint are specific to each time of day.
function bay(group: Stage, stage: number) {
  const horizon = [0x95efff, 0xffad5a, 0x769db6][stage]
  const sky = [0x36afff, 0xa747aa, 0x213858][stage]
  const water = [0x10cace, 0xaa4f9d, 0x0c607d][stage]
  const foam = [0x9ffff3, 0xffac9c, 0x91c6db][stage]
  const dome = new T.SphereGeometry(103, 28, 42),
    color = new T.Color(),
    high = new T.Color(sky)
  const bands = []
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const h = dome.attributes.position.getY(i) / 103
    color.setHex(horizon).lerp(high, Math.min(1, Math.max(0, h * 3.77)))
    bands.push(color.r, color.g, color.b)
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(bands, 3))
  const skyMesh = new T.Mesh(
    dome,
    new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  )
  skyMesh.renderOrder = -12
  group.add(skyMesh)
  const cloud = new Batch()
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4
    cloud.setFrame(Math.sin(a) * 54, 6 + ((i * 7) % 9), Math.cos(a) * 54, a)
    for (let j = -1; j <= 1; j++)
      cloud.add(
        shape.ball,
        [0xfff9f3, 0xff918e, i % 2 ? 0x2b4169 : 0x496481][stage],
        j * 4.6,
        Math.cos(i * j) * 1.45,
        0,
        stage === 2 ? 9 : 5.6,
        stage === 2 ? 3.96 : 2.27,
        3.132,
      )
  }
  if (stage !== 2)
    cloud.oval(
      stage === 0 ? 0xfffbce : 0xffee88,
      -18,
      stage === 0 ? 16 : 5.5,
      -62,
      stage === 0 ? 4 : 7.25,
      stage === 0 ? 4 : 7.25,
      5,
    )
  cloud.mesh(
    group,
    false,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }),
  )
  const sea = new Batch()
  sea.box(water, 0, -0.372, 0, 173, 0.29, 173)
  for (let j = 0; j < 352; j++) {
    const x = Math.sin(j * 4.52) * (5 + (j % 48)),
      z = Math.cos(j * 2.54) * (j % 39)
    sea.box(
      foam,
      x,
      -0.218,
      z,
      0.7 + (j % 4) * 0.58,
      0.016,
      0.074 + (j % 5) * 0.023,
      0,
      0,
      (j % 3) * 0.021,
    )
  }
  const surf = sea.mesh(group, false, flat)
  const waves = new Batch()
  for (let i = 0; i < 54; i++) {
    const a = i * 2.39,
      d = 17 + (i % 16)
    waves.setFrame(Math.sin(a) * d, -0.58, Math.cos(a) * d, a)
    const h = (stage === 2 ? 1.095 : 0.266) * (1 + (i % 3) * 0.36)
    waves.add(shape.ball, foam, 0, -0.08, 0, 4, h, 1.386)
    waves.add(shape.ball, water, 0, -0.303, -0.34, 4.41, h + 0.063, 1.593)
  }
  const swell = waves.mesh(group, false, flat)
  return (t: number, s: State) => {
    const rock = stage === 2 ? 0.022 * (s.data.slope || 0) : 0
    const peak = stage === 2 ? 0.35 : 0.066
    surf.position.set(
      Math.sin(t * 0.72) * 1.46,
      -0.552 + peak * Math.cos(t * 1.563),
      0.545 * Math.sin(t * 1.547),
    )
    swell.position.y = -0.233 + Math.cos(t * 1.31) * peak
    swell.rotation.z = rock
    surf.rotation.z = rock
  }
}

function crate(parent: Stage, x: number, stage: number) {
  const b = new Batch().setFrame(x)
  if (stage === 0) {
    // Two orange-coded freight crates, each diagonally braced on all four sides.
    for (const s of sides) {
      const z = s * 0.793
      b.box(0xba552a, 0, 0.901, z, 1.86, 1.746, 1.518, 0.033)
      for (const e of sides) {
        b.box(0xff9653, e * 0.892, 0.884, z, 0.163, 1.762, 1.513, 0.018)
        for (const r of sides) {
          b.box(0xffb76b, e * 0.939, 0.896, z + r * 0.652, 0.081, 1.627, 0.145, 0.014)
          b.box(0xffb76b, 0, 0.884 + r * 0.744, z + s * 0.743, 1.859, 0.16, 0.123, 0.016)
        }
        b.box(
          0x9c4529,
          0,
          0.878,
          z + s * (0.744 + e * 0.009),
          2.247,
          0.183,
          0.138,
          0.022,
          0,
          0,
          e * 0.681,
        )
        b.box(0x9c4529, e * 0.943, 0.865, z, 0.071, 0.164, 1.711, 0.018, -0.883)
        b.box(ink, e * 0.667, 1.631, z + s * 0.812, 0.089, 0.092, 0.023)
      }
      b.box(0xff9d55, 0, 1.759, z, 1.912, 0.062, 1.472)
      b.box(0xffcc7c, 0, 1.786, z, 0.169, 0.029, 1.428)
    }
    b.box(ink, 0, 0.823, 0, 1.414, 0.421, 3.311)
    for (const s of sides) b.add(ring, coral, 0, 0.867, s * 1.691, 0.431, 0.431, 0.38, 0.016)
  } else if (stage === 1) {
    b.box(ink, 0, 0.807, 0, 1.837, 1.589, 3.034, 0.036)
    for (const s of sides) {
      b.box(s < 0 ? 0x903ccc : 0x631aaf, 0, 0.815 + s * 0.392, 0, 1.942, 0.66, 3.097, 0.015)
      b.box(aqua, 0, 0.787 + s * 0.516, 0, 1.99, 0.073, 3.188)
      for (const r of sides) {
        b.cyl(pink, s * 0.785, 0.835, r * 1.386, 0.194, 1.584, 0.017)
        b.add(shape.ball, cream, s * 0.785, 1.627, r * 1.386, 0.159, 0.159, 0.159)
      }
    }
    b.box(pink, 0, 1.611, 0, 1.932, 0.276, 3.091, 0.026)
    b.box(cream, 0, 1.745, 0, 0.885, 0.049, 0.885, 0.008, 0, 0.785)
  } else {
    b.box(ink, 0, 0.873, 0, 1.958, 1.715, 3.131, 0.019)
    b.box(0x33829a, 0, 0.88, 0, 1.989, 1.391, 3.166)
    b.box(0x6bbacc, 0, 1.67, 0, 1.944, 0.189, 3.173, 0.026)
    for (const s of sides) {
      b.box(0x07405a, 0, 1.771, s * 0.774, 1.442, 0.026, 1.186)
      for (let k = -2; k <= 2; k++)
        b.box(0x70c7d3, 0, 1.787, s * 0.774 + k * 0.211, 1.39, 0.021, 0.084)
      for (const d of sides) b.box(gold, s * 0.838, 0.854, d * 1.497, 0.312, 1.599, 0.206, 0.018)
      b.add(ring, coral, 0, 0.883, s * 1.607, 0.414, 0.414, 0.392, 0.021)
      for (const d of sides) {
        b.box(cream, d * 0.414, 0.883, s * 1.614, 0.211, 0.211, 0.218)
        b.box(cream, 0, 0.883 + d * 0.414, s * 1.614, 0.211, 0.211, 0.218)
      }
      for (let k = -2; k <= 2; k++)
        b.box(0x1c3d5f, s * 1.001, 0.865, k * 0.455, 0.023, 1.236, 0.144)
    }
  }
  const mesh = b.mesh(parent)
  const solid = mesh.material
  const glass = solid.clone()
  glass.transparent = true
  glass.opacity = 0.125
  const box = new T.Box3(new T.Vector3(x - 1.11, 0, -1.72), new T.Vector3(x + 1.11, 1.92, 1.72))
  const hit = new T.Vector3()
  return (ray: T.Ray, reach: number) => {
    const blocks =
      box.containsPoint(ray.origin) ||
      (ray.intersectBox(box, hit) && ray.origin.distanceTo(hit) < reach)
    mesh.material = blocks ? glass : solid
  }
}

function saltPier(group: Stage): Animate {
  const board = new Batch(),
    timber = [0xffcd81, 0xfabb6b, 0xffc565, 0xf7ae5d, 0xffcc80]
  // Build the planks from contiguous spans so the water is genuinely open.
  for (let j = 0; j < 16; j++) {
    const z = j - 7.5
    const spans = [
      [-11, -5],
      [-2, 2],
      [5, 11],
    ]
    if (z >= 1) spans.push([-5, -2])
    if (z <= -1) spans.push([2, 5])
    for (const [a, b] of spans) {
      const x = (a + b) / 2
      board.box(timber[(j * 7 + a + 15) % 5], x, -0.183, z, b - a - 0.018, 0.361, 0.984)
      for (const edge of [a + 0.15, b - 0.15])
        board.box(0xbb723d, edge, 0.004, z, 0.065, 0.012, 0.071)
      board.box(0xe89958, x + 0.144, 0.002, z + 0.28, 0.752, 0.007, 0.023)
    }
  }
  for (const s of sides) {
    // Lifeguard red and white paint marks both drop-offs from either direction.
    for (const x of [s * 1.883, s * 5.118]) {
      for (let j = 0; j < 12; j++)
        board.box(j % 2 ? coral : cream, x, 0.011, s * (j * 0.75 - 0.627), 0.234, 0.019, 0.743)
      board.box(0xa55032, x, -0.571, s * 3.5, 0.148, 0.421, 9)
    }
    for (let j = 0; j < 4; j++)
      board.box(
        j % 2 ? coral : cream,
        s * (2.375 + j * 0.75),
        0.013,
        -s * 1.134,
        0.739,
        0.022,
        0.251,
      )
    for (const x of [-11, -6, 0, 6, 11]) {
      board.cyl(0xb5552d, x, -0.457, s * 8.146, 0.308, 1.975, 0.025)
      board.cyl(cream, x, 0.226, s * 8.146, 0.325, 0.209)
      board.cyl(0xffbe6a, x, 0.528, s * 8.146, 0.297, 0.031)
    }
    for (const z of [-5, -1.7, 1.7, 5]) {
      board.cyl(0xb5552d, s * 11.213, -0.498, z, 0.311, 2.074, 0.023)
      board.cyl(cream, s * 11.213, 0.291, z, 0.328, 0.214)
    }
    board.box(cream, s * 10.587, 0.007, 0, 0.097, 0.016, 15.252)
  }
  board.mesh(group)
  const bayView = new Batch()
  for (let i = 0; i < 5; i++) {
    const a = 0.463 + i * 1.26
    bayView.setFrame(32 * Math.sin(a), 0, 32 * Math.cos(a), a)
    bayView.add(shape.ball, 0xffcc80, 0, -0.76, 0, 6.232, 1.812, 3.565)
    bayView.add(shape.ball, 0x00b483, 2, 0.171, 0, 2.447, 1.765, 1.633)
    bayView.cyl(0xab5727, -1.325, 2.907, 0, 0.264, 5.069, 0, 0, -0.198)
    for (let j = 0; j < 8; j++) {
      const p = j * 0.785
      bayView.add(
        shape.ball,
        j % 2 ? 0x24ce76 : 0x048b63,
        -0.854 + Math.sin(p) * 1.169,
        5.248,
        Math.cos(p) * 1.169,
        0.631,
        0.409,
        1.781,
        0,
        0.38,
        p,
      )
    }
  }
  bayView.setFrame(-10, -0.7, -29)
  bayView.add(shape.ball, 0x917970, 0, 0.017, 0, 5.122, 2.24, 3.318)
  for (let k = 0; k < 5; k++)
    bayView.cyl(k % 2 ? coral : cream, 0, 2 + k * 1.252, 0, 1.721 - k * 0.129, 1.272)
  bayView.cyl(ink, 0, 7.718, 0, 1.648, 0.379)
  bayView.cyl(gold, 0, 8.558, 0, 1, 1.332)
  bayView.add(shape.cone, coral, 0, 9.776, 0, 1.77, 1.34, 1.77)
  bayView.mesh(group, false)
  const fleet = new Batch()
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.299
    fleet.setFrame(24 * Math.sin(a), 0, 24 * Math.cos(a), a)
    fleet.box(i % 2 ? coral : 0x1f99d5, 0, 0.156, 0, 3.857, 1.025, 1.369, 0.024)
    fleet.box(cream, 0, 0.531, 0, 3.922, 0.184, 1.39)
    fleet.cyl(ink, 0, 2.359, 0, 0.068, 4.627)
    fleet.add(shape.cone, cream, 0.686, 2.687, 0, 1.041, 3.526, 0.246, 0, 0, 0.371)
    fleet.add(shape.cone, i % 2 ? gold : coral, -0.65, 2.212, 0, 0.913, 2.581, 0.24, 0, 0, -0.46)
  }
  const boats = fleet.mesh(group, false)
  return (t) => {
    boats.position.y = -0.623 + Math.sin(t * 1.54) * 0.118
    boats.rotation.y = Math.sin(t * 0.09) * 0.17
  }
}

function sunsetWheel(group: Stage): Animate {
  const floor = new Batch()
  floor.box(0x7239ae, 0, -0.565, 0, 22, 1.04, 16)
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j < 4; j++) {
      const x = i * 2,
        z = j * 2 + 1
      if (x * x + z * z > 23)
        floor.box((i + j) % 2 ? 0xc082dc : 0xba74d0, x, -0.083, z, 1.977, 0.161, 1.978)
    }
  for (const s of sides) {
    for (let j = -10; j <= 10; j++) {
      floor.box(j % 2 ? cream : pink, j, 0.114, s * 8.019, 0.998, 0.463, 0.389)
      floor.add(shape.ball, gold, j, 0.389, s * 8.019, 0.114, 0.112, 0.114)
    }
    for (let j = -7; j <= 7; j++) {
      floor.box(j % 2 ? cream : pink, s * 11.001, 0.114, j, 0.387, 0.463, 0.996)
      floor.add(shape.ball, gold, s * 11.001, 0.389, j, 0.114, 0.112, 0.114)
    }
  }
  floor.add(disc, ink, 0, -0.109, 0, 6.754, 0.222, 6.754)
  floor.add(disc, gold, 0, -0.109, 0, 6.665, 0.232, 6.665)
  floor.mesh(group, false)
  const discPaint = new Batch()
  // The deck and the padded beam share a transform, matching collision angle.
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16
    const wedge = new T.CylinderGeometry(6.5, 6.5, 0.069, 5, 1, false, a, tau / 16)
    discPaint.add(wedge, j % 2 ? 0xed4984 : 0xff8265, 0, -0.016, 0, 1, 1, 1)
    discPaint.setFrame(0, 0, 0, a + tau / 32)
    discPaint.box(cream, 0, 0.023, 5.762, 0.354, 0.018, 0.352, 0, 0, 0.785)
    discPaint.box(0xffaf70, 0, 0.022, 3.883, 0.074, 0.016, 1.264)
    discPaint.setFrame()
  }
  discPaint.add(disc, pink, 0, -0.028, 0, 1.891, 0.118, 1.891)
  discPaint.add(disc, cream, 0, -0.042, 0, 1.673, 0.155, 1.673)
  discPaint.cyl(ink, 0, 0.038, 0, 0.582, 0.012)
  discPaint.cyl(aqua, 0, 0.047, 0, 0.555, 0.009)
  discPaint.cyl(cream, 0, 0.057, 0, 0.329, 0.008)
  for (const s of sides) {
    discPaint.cyl(ink, s * 3.953, 0.354, 0, 0.289, 4.759, 0.018, 0, half)
    for (let j = 0; j < 7; j++)
      discPaint.cyl(
        j % 2 ? aqua : 0x613696,
        s * (j * 0.641 + 1.924),
        0.354,
        0,
        0.296,
        0.611,
        0,
        0,
        half,
      )
    discPaint.oval(gold, s * 6.148, 0.369, 0, 0.356, 0.359, 0.359, 0.021)
  }
  const wheel = discPaint.mesh(group)
  const skyWheel = ferris(group, 12, 7, -27)
  const midway = new Batch()
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      d = 26 + 2 * Math.sin(i * 10)
    if (i === 7) continue
    midway.setFrame(d * Math.sin(a), 0, d * Math.cos(a), a)
    const tint = [0xac2a74, 0x87358c, 0x983481, 0x8f3cab][i % 4]
    midway.cyl(tint, 0, 0.87, 0, 3.356, 3.982)
    midway.cyl(0x712769, 0, 2.461, 0, 3.418, 0.239)
    for (let j = 0; j < 10; j++)
      midway.add(
        new T.CylinderGeometry(0.08, 3.758, 3.864, 2, 1, false, (j * tau) / 10, tau / 10),
        j % 2 ? 0xffcfa4 : 0xe74488,
        0,
        4.651,
        0,
        1,
        1,
        1,
      )
    midway.cyl(ink, 0, 7.012, 0, 0.069, 1.763)
    midway.box(gold, 0.781, 7.488, 0, 1.543, 0.719, 0.094)
    for (let j = -2; j <= 2; j++)
      midway.add(
        shape.ball,
        j % 2 ? gold : cream,
        j * 1.122,
        2.461,
        -Math.sqrt(3.43 ** 2 - (j * 1.122) ** 2),
        0.238,
        0.241,
        0.239,
      )
  }
  midway.mesh(group, false)
  return (t, s) => {
    skyWheel.rotation.z = t * 0.233
    wheel.rotation.y = -(s.data.angle || 0)
  }
}

function trawler(group: Stage): Animate {
  const b = new Batch()
  b.box(0x1b3a57, 0, -0.733, 0, 22, 1.236, 16)
  for (let j = -5; j <= 5; j++)
    for (let i = -4; i < 4; i++) {
      b.box((i + j) % 2 ? 0x4d8398 : 0x527d90, j * 2, -0.077, i * 2 + 1, 1.959, 0.146, 1.961)
      for (const s of sides)
        b.box(0x8aafbe, j * 2 + s * 0.816, 0.004, i * 2 + 0.188, 0.084, 0.014, 0.085)
    }
  for (const s of sides) {
    b.box(coral, 0, -0.181, s * 8.059, 22.268, 0.481, 0.274)
    b.box(coral, s * 11.062, -0.181, 0, 0.264, 0.482, 16.27)
    b.box(gold, 0, 0.014, s * 7.659, 21.387, 0.022, 0.26)
    b.box(gold, s * 10.649, 0.014, 0, 0.265, 0.022, 15.538)
    for (let j = -5; j <= 5; j++) {
      b.box(ink, j * 2, 0.029, s * 7.666, 0.881, 0.016, 0.253)
      if (j % 2 === 0) {
        b.cyl(cream, j * 2, 0.244, s * 8.076, 0.107, 0.478, 0.016)
        b.cyl(coral, j * 2, 0.517, s * 8.076, 0.161, 0.166)
      }
    }
    b.box(cream, 0, 0.514, s * 8.064, 21.986, 0.155, 0.126, 0.012)
    for (let j = -3; j <= 3; j++) b.box(ink, s * 10.648, 0.029, j * 2, 0.252, 0.016, 0.88)
  }
  // A tapered bow, wheelhouse, twin exhaust stacks and a radio aerial.
  b.box(ink, 0, -0.435, -12.598, 15.784, 0.747, 9.16)
  b.box(0x4a6a83, 0, -0.368, -17.287, 10.621, 0.692, 5.762)
  b.box(0xb63945, 0, 1.252, -17.312, 8.872, 2.595, 4.228, 0.025)
  b.box(cream, 0, 3.791, -17.171, 9.263, 2.654, 4.45, 0.043)
  b.box(coral, 0, 5.287, -17.158, 10.248, 0.439, 4.861, 0.057)
  for (let k = -2; k <= 2; k++) {
    b.box(ink, k * 1.738, 3.772, -14.947, 1.512, 1.867, 0.134)
    b.box(gold, k * 1.738, 3.811, -14.849, 1.216, 1.512, 0.124)
    b.box(cream, k * 1.738 - 0.185, 3.692, -14.781, 0.13, 1.257, 0.025, 0, 0, -0.469)
  }
  b.cyl(ink, 0, 7.373, -17.296, 0.14, 4.113)
  b.box(cream, 0, 8.791, -17.282, 4.726, 0.17, 0.164)
  b.cyl(coral, 0, 9.566, -17.291, 0.227, 0.446)
  for (const s of sides) {
    b.cyl(ink, s * 3.435, 6.682, -17.421, 0.78, 2.876)
    b.cyl(coral, s * 3.435, 7.413, -17.421, 0.836, 0.778)
    b.cyl(cream, s * 3.435, 7.393, -17.421, 0.86, 0.239)
    b.box(0x145470, s * 5.336, 0.73, -11.138, 2.854, 1.594, 3.119, 0.026)
    b.box(gold, s * 5.336, 0.739, -11.138, 0.247, 1.653, 3.147)
  }
  b.mesh(group)
  const arrows = new Batch()
  for (const s of sides)
    for (let j = -2; j <= 2; j++)
      for (const k of sides)
        arrows.box(aqua, j * 3.6, 0.017, s * 4.722 + k * 0.31, 0.924, 0.021, 0.307, 0, 0, k * 0.786)
  const current = arrows.mesh(group, false, flat)
  const cloud = new Batch()
  for (let i = 0; i < 178; i++) {
    const x = Math.sin(i * 11.979) * 17,
      z = Math.cos(i * 12.167) * 14
    cloud.box(0xbce7fa, x, (i * 3.427) % 15, z, 0.018, 0.511, 0.019, 0, 0.004, 0, 0.248)
  }
  const rain = cloud.mesh(
    group,
    false,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  )
  const strike = new Batch()
  strike.box(0xb7feff, 0, 8, 0, 0.395, 8.57, 0.344, 0, 0, 0, 0.466)
  strike.box(0xb7feff, 0.75, 4.285, 0, 2.444, 0.412, 0.392)
  strike.box(0xb7feff, 1.791, 2, 0, 0.312, 5.462, 0.372, 0, 0, 0, 0.459)
  const bolt = strike.mesh(group, false, flat)
  const signal = new T.PointLight(0x85deff, 0, 36)
  signal.position.set(1, 8, -7)
  group.add(signal)
  return (t, s) => {
    const slope = s.data.slope || 0
    current.visible = Math.abs(slope) > 0.065
    current.rotation.y = slope < 0 ? Math.PI : 0
    current.position.x = (((t * 3.6) % 3.6) - 1.8) * slope
    rain.position.set((t * 2) % 2, -((t * 9) % 6), 0)
    const pulse = Math.max(0, 1 - (t % 9) / 0.6)
    signal.intensity = 125 * pulse
    bolt.visible = pulse > 0.37
    bolt.position.set(Math.sin(Math.floor(t / 9) * 818 - 1) * 17, -0.37, -24)
  }
}

// Twists are visible even with the HUD hidden. Two fries and the jumbo fry are
// rendered by the game view because their position depends on possession.
function twists(scene: T.Scene): Animate {
  const rails = new Batch(),
    tide = new Batch(),
    moon = new Batch(),
    butter = new Batch()
  for (const s of sides) {
    rails.box(ink, 0, 0.286, s * 8.04, 22.388, 0.614, 0.355)
    rails.box(ink, s * 11.04, 0.286, 0, 0.355, 0.614, 16.347)
    for (let j = -11; j <= 11; j++) {
      const tint = j % 2 ? 0xdcff47 : 0x46ffdc
      rails.box(tint, j, 0.308, s * 8.04, 0.802, 0.706, 0.411)
      if (Math.abs(j) < 8) rails.box(tint, s * 11.04, 0.308, j, 0.411, 0.706, 0.802)
    }
    tide.box(0x07badd, 0, 0.028, s * 6.799, 22, 0.226, 2.397)
    tide.box(0x07badd, s * 9.8, 0.028, 0, 2.4, 0.225, 11.22)
    tide.box(0xd0feff, 0, 0.129, s * 5.684, 17.473, 0.09, 0.197)
    tide.box(0xd0feff, s * 8.69, 0.129, 0, 0.196, 0.091, 11.2)
    for (let j = -5; j <= 5; j++) {
      tide.box(0x94f2ff, j * 2, 0.15, s * (6.8 + Math.sin(j) * 0.731), 1.1, 0.044, 0.089)
      if (Math.abs(j) <= 3)
        tide.box(0x94f2ff, s * (9.782 + Math.sin(j) * 0.496), 0.151, j * 1.5, 0.091, 0.045, 1.286)
    }
    for (const x of [-9, -6, 0, 6, 9])
      for (const z of [3, 6]) {
        butter.add(shape.ball, 0xffcc2b, x, 0.035, s * z, 0.889, 0.022, 0.561)
        butter.add(shape.ball, 0xffec8c, x + 0.342, 0.051, s * z + 0.149, 0.421, 0.018, 0.274)
        butter.box(0xfff4aa, x - 0.234, 0.067, s * z - 0.116, 0.621, 0.014, 0.069)
      }
  }
  moon.oval(0xfffdcc, 7, 6.229, -31, 3.586, 3.586, 3.586)
  for (let i = 0; i < 106; i++) {
    const a = i * 2.4
    moon.box(
      cream,
      23 * Math.cos(a),
      1 + ((i * 7) % 12),
      23 * Math.sin(a),
      0.182,
      0.18,
      0.179,
      0,
      0,
      0,
      0.785,
    )
  }
  const neon = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const spring = rails.mesh(scene, false, neon)
  const flood = tide.mesh(scene, false, flat)
  const stars = moon.mesh(scene, false, flat)
  const slick = butter.mesh(scene, false, flat)
  return (t, s) => {
    spring.visible = s.twist === 2
    flood.visible = s.twist === 5
    stars.visible = s.twist === 0
    slick.visible = s.twist === 3
    if (spring.visible) neon.color.setScalar(0.78 + 0.216 * Math.sin(t * 9))
    if (flood.visible) flood.position.y = 0.038 * Math.sin(t * 4.137)
  }
}

export function arenas(scene: T.Scene): Animate {
  const fx = twists(scene)
  const stages = [saltPier, sunsetWheel, trawler].map((build, i) => {
    const group = new T.Group()
    const water = bay(group, i)
    const update = build(group)
    const walls = sides.map((s) => crate(group, s * 7, i))
    scene.add(group)
    return { group, update, water, walls }
  })
  const sun = scene.children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight)
  // Keep the local critter readable when the camera swings behind a wall.
  const sight = new T.Ray()
  scene.onBeforeRender = (_, __, camera) => {
    sight.origin.copy(camera.position)
    camera.getWorldDirection(sight.direction)
    const reach = camera.userData.reach ?? 8.4
    for (const stage of stages)
      if (stage.group.visible) {
        for (const wall of stage.walls) wall(sight, reach)
      }
  }
  const fog = new T.Fog(0x95efff, 28, 84)
  scene.fog = fog
  return (t, s) => {
    const arena = s.data.arena ?? 0
    for (const [i, stage] of stages.entries()) {
      stage.group.visible = i === arena
      if (i === arena) {
        stage.water(t, s)
        stage.update(t, s)
      }
    }
    fog.color.setHex([0x95efff, 0xffad5a, 0x769db6][arena])
    if (sun) sun.color.setHex([0xfff5dc, 0xffdba7, 0xdfecff][arena])
    fx(t, s)
  }
}

function ferris(parent: T.Object3D, x: number, y: number, z: number) {
  const pi = Math.PI,
    red = coral
  const colors = [
    red,
    aqua,
    0x9c75ff,
    0x28b4ef,
    0xfd8437,
    0x3683ff,
    0xff84ac,
    gold,
  ]
  const base = new Batch().setFrame(x, y, z)
  for (const side of [-1, 1])
    base.box(
      red,
      side * 2.464,
      -5.293,
      0,
      0.535,
      12.454,
      0.524,
      0.035,
      0,
      0,
      side * 0.425,
    )
  base.cyl(cream, 0, 0, 0, 1.289, 1.344, 0, pi / 2)
  base.cyl(red, 0, 0, 0.719, 0.984, 0.539, 0, pi / 2)
  base.mesh(parent, false)
  const wheel = new Batch()
  for (const r of [8.25, 9.26])
    wheel.add(new T.TorusGeometry(r, 0.179, 5, 48), cream, 0, 0, 0, 1, 1, 1)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    wheel.setFrame(0, 0, 0, 0, 0, a)
    wheel.box(i % 2 ? cream : 0x4ab4ed, 0, 4.677, 0, 0.185, 9.472, 0.254)
    wheel.add(
      shape.ball,
      colors[i % colors.length],
      0,
      9.305,
      0.036,
      1.166,
      1.029,
      0.924,
      0.046,
    )
    wheel.add(shape.ball, cream, 0, 9.305, 0.848, 0.735, 0.628, 0.132)
  }
  const mesh = wheel.mesh(parent, false)
  mesh.position.set(x, y, z)
  return mesh
}
