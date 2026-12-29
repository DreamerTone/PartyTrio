import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { State } from '../../kit/types'
import { boat, fish, banned, ice, band, type Match } from './rules'

const coral = 0xff5449,
  gold = 0xffbf24,
  cream = 0xfff2ca,
  mint = 0x38e6b5,
  cyan = 0x66eaff,
  rose = 0xff6299
const tau = Math.PI * 2,
  half = Math.PI * 0.5,
  sides = [-1, 1]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const hoop = new T.TorusGeometry(1, 0.25, 5, 16)
const glint = new T.SphereGeometry(1, 4, 2)
const ports = [
  {
    sky: 0xafeef3,
    sea: 0x139eb8,
    foam: 0x84ffea,
    sun: 0xffefc7,
    wood: [0xf9c582, 0xfabc77, 0xffcf8c],
    trim: 0x0ba595,
    paint: coral,
  },
  {
    sky: 0xffb591,
    sea: 0xb64b82,
    foam: 0xffbf73,
    sun: 0xffd397,
    wood: [0xd58c62, 0xd58059, 0xdb936c],
    trim: 0x743b65,
    paint: gold,
  },
  {
    sky: 0x594982,
    sea: 0x164990,
    foam: 0x42d9ec,
    sun: 0xc3caff,
    wood: [0x837eba, 0x8988ca, 0x8e8bc6],
    trim: 0x433578,
    paint: rose,
  },
]
type Port = (typeof ports)[number]

// Show guidance all the way around the dock. Pull signs out of view when
// they would hang between the camera and the player or an inspection.
function sign(
  scene: T.Scene,
  title: string,
  tint: number,
  x: number,
  y: number,
  z: number,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 144
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapNearestFilter
  const draw = () => {
    const c = canvas.getContext('2d')!
    c.clearRect(0, 0, 384, 144)
    for (const [pad, color] of [
      [0, '#1b1440'],
      [8, '#' + tint.toString(16).padStart(6, '0')],
      [16, '#1b1440'],
    ] as const) {
      c.fillStyle = color
      c.beginPath()
      c.roundRect(pad, pad, 384 - 2 * pad, 144 - 2 * pad, 56 - pad)
      c.fill()
    }
    c.font = '92px "Lilita One",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fffbdf'
    c.fillText(title, 192, 78, 292)
    map.needsUpdate = true
  }
  draw()
  if (!document.fonts.check('40px "Lilita One"'))
    void document.fonts.load('40px "Lilita One"').then(draw)
  const label = new T.Mesh(
    new T.PlaneGeometry(2.27, 0.851),
    new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.43 }),
  )
  label.position.set(x, y, z)
  scene.add(label)
  const projected = new T.Vector3()
  return (camera: T.Camera, active = true) => {
    const reach = camera.userData.reach || 8.4
    projected.copy(label.position).project(camera)
    label.visible =
      active &&
      reach > 6 &&
      label.position.distanceTo(camera.position) > reach * 0.972 &&
      (Math.abs(projected.x) > 0.51 || projected.y < 0.44) &&
      (projected.x > -0.51 || projected.y < -0.07) &&
      Math.abs(projected.x) < 0.84 &&
      Math.abs(projected.y) < 0.76
    label.quaternion.copy(camera.quaternion)
    label.updateMatrixWorld(true)
  }
}

function dashes(
  b: Batch,
  x: number,
  z: number,
  r: number,
  count: number,
  tint: number,
  start = 0,
  span = tau,
) {
  for (let j = 0; j < count; j++) {
    const a = start + (span * (j + 0.5)) / count
    b.box(
      tint,
      x + r * Math.cos(a),
      0.032,
      z + r * Math.sin(a),
      0.088,
      0.018,
      (0.657 * r * span) / count,
      0,
      0,
      -a,
    )
  }
}

function dock(group: T.Group, port: Port, n: number) {
  const b = new Batch()
  b.box(port.trim, 0, -0.49, 1.18, 19.58, 0.81, 12.06)
  for (let row = 0; row < 16; row++)
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 3.834,
        z = row * 0.742 - 4.385
      b.box(port.wood[(row + j * 7) % 3], x, -0.083, z, 3.812, 0.162, 0.721)
      for (const s of sides)
        b.box(port.trim, x + s * 1.699, 0.001, z, 0.068, 0.01, 0.068)
    }
  for (const s of sides) {
    b.box(port.trim, s * 9.34, 0.013, 1.18, 0.419, 0.052, 11.954)
    b.box(cream, s * 9.03, 0.011, 1.18, 0.097, 0.025, 11.882)
    for (let j = 0; j < 4; j++) {
      const z = j * 3.79 - 4.5
      b.cyl(0x733d45, 9.474 * s, -0.25, z, 0.257, 1.491, 0.019)
      b.cyl(cream, 9.474 * s, 0.335, z, 0.269, 0.15)
      b.cyl(port.paint, 9.474 * s, 0.49, z, 0.292, 0.191)
      if (j !== 3)
        for (const q of sides)
          b.box(
            0xe5ad65,
            9.474 * s,
            0.21,
            z + 1.895 + q * 0.947,
            0.071,
            0.059,
            1.93,
            0,
            -q * 0.174,
          )
    }
    for (let j = 0; j < 14; j++) {
      const z = -3.88 + j * 0.768
      if (n === 1)
        b.box(gold, 8.544 * s, 0.019, z, 0.332, 0.022, 0.332, 0, 0, 0.785)
      if (n === 2) b.add(glint, cyan, 8.512 * s, 0.031, z, 0.167, 0.018, 0.167)
    }
  }
  dashes(b, boat.x, boat.z, 2.3, 14, mint, 0, Math.PI)
  for (let k = 0; k < 2; k++)
    for (const s of sides)
      b.box(
        0x1b987b,
        0.32 * s,
        0.026,
        -4.205 + k * 0.553,
        0.774,
        0.031,
        0.184,
        0,
        0,
        -s * 0.477,
      )
  // The shed floor matches the actual privacy boundary, including the exit.
  b.box(port.trim, 0, 0.007, 5.049, 10, 0.013, 4.098)
  for (let i = -6; i <= 6; i++)
    b.box(
      n === 2 ? 0x6959a4 : 0x975246,
      i * 0.738,
      0.015,
      5.052,
      0.718,
      0.013,
      3.808,
    )
  for (const s of sides) {
    b.box(gold, s * 4.934, 0.027, 5.044, 0.123, 0.019, 4.074)
    b.box(gold, s * 3.025, 0.027, 3.09, 3.851, 0.019, 0.169)
    b.box(cream, s * 0.246, 0.031, 3.345, 0.626, 0.016, 0.124, 0, 0, -s * 0.463)
    for (const z of [3.12, 6.925]) {
      b.box(ink, s * 5.029, 0.4, z, 0.229, 0.837, 0.217)
      b.box(gold, s * 5.029, 0.71, z, 0.259, 0.125, 0.252)
      b.add(shape.ball, cream, s * 5.029, 0.899, z, 0.129, 0.162, 0.126)
    }
  }
  // The two packing trays stay identical even while a smuggler is choosing.
  for (const { x, z } of [fish, banned]) {
    dashes(b, x, z, 1.95, 18, gold)
    b.box(0x653740, x, 0.198, z, 2.267, 0.353, 1.496, 0.028)
    b.box(gold, x, 0.366, z, 2.41, 0.19, 1.627, 0.022)
    b.box(0xffe4ae, x, 0.446, z, 2.119, 0.051, 1.403)
    for (const q of sides)
      for (const s of sides)
        b.box(
          0xef8846,
          x + s * 0.881,
          0.212,
          z + q * 0.769,
          0.163,
          0.297,
          0.067,
        )
  }
  b.mesh(group, false)
}

function ferry(group: T.Group, port: Port) {
  const hull = new Batch(),
    cabin = new Batch()
  const z = -6.21
  for (const [y, r, h, color] of [
    [-0.681, 1.364, 0.718, ink],
    [-0.338, 1.513, 0.52, port.paint],
    [-0.057, 1.537, 0.213, cream],
  ]) {
    hull.box(color, 0, y, z, 15.124, h, r * 2)
    for (const s of sides) hull.cyl(color, s * 7.556, y, z, r, h)
  }
  hull.box(0xa96042, 0, 0.057, z, 15.182, 0.052, 2.877)
  for (const q of sides) {
    hull.cyl(0xa96042, q * 7.54, 0.057, z, 1.437, 0.052)
    hull.box(port.paint, q * 4.725, 0.142, -4.768, 5.687, 0.184, 0.161, 0.016)
    for (let j = 0; j < 3; j++) {
      const x = q * (j * 2.5 + 1.25)
      hull.box(ink, x, 0.093, -5.85, 1.543, 0.045, 1.507)
      hull.box(0xeeb86b, x, 0.128, -5.85, 1.447, 0.035, 1.421)
      for (const s of sides)
        hull.box(cream, x + s * 0.591, 0.151, -5.85, 0.127, 0.026, 1.224)
      hull.cyl(ink, x, 0.338, -7.5, 0.059, 0.618)
    }
  }
  hull.box(cream, 0, 0.596, -7.5, 15.43, 0.113, 0.125)
  hull.box(0xe0aa6b, 0, 0.061, -4.754, 3.517, 0.09, 0.776)
  for (let i = -5; i <= 5; i++)
    hull.box(
      i % 2 ? ink : gold,
      i * 0.307,
      0.119,
      -4.483,
      0.236,
      0.027,
      0.257,
      0,
      0,
      0.312,
    )
  hull.cyl(ink, -8.221, 0.336, z, 0.155, 0.55)
  hull.cyl(gold, -8.221, 0.563, z, 0.235, 0.101)
  hull.add(hoop, coral, -7.588, 0.178, z, 0.409, 0.408, 0.398, 0, half)
  hull.mesh(group, false)
  // Wheelhouse on the far tip, outside the six inspection positions.
  cabin.setFrame(8.003, 0, z)
  cabin.box(cream, 0, 0.814, 0, 1.277, 1.537, 1.876, 0.022)
  cabin.box(ink, 0, 1.228, 0, 1.313, 0.54, 1.922)
  cabin.box(0x44a2ce, 0, 1.224, 0, 1.329, 0.36, 1.932)
  cabin.box(port.paint, 0, 1.71, 0, 1.576, 0.287, 2.116, 0.035)
  cabin.cyl(ink, 0, 2.069, -0.374, 0.252, 0.531)
  cabin.cyl(port.paint, 0, 2.225, -0.374, 0.273, 0.184)
  cabin.cyl(ink, 0, 2.371, -0.374, 0.283, 0.122)
  cabin.add(hoop, coral, 0, 0.542, 0.977, 0.28, 0.28, 0.28, 0.012)
  cabin.mesh(group, false)
}

function musicians(scene: T.Scene) {
  const instrument = new Batch(),
    players = new Batch(),
    notes = new Batch()
  instrument.cyl(ink, 0, 0.069, 0, 1.31, 0.121)
  instrument.cyl(0xd04561, 0, 0.141, 0, 1.225, 0.11)
  dashes(instrument, 0, 0, 3, 28, gold)
  // Two rosy crabs play a drum kit under a pair of flared gramophone horns.
  for (const s of sides) {
    instrument.cyl(ink, 0.51 * s, 0.331, 0.419, 0.278, 0.257)
    instrument.cyl(coral, 0.51 * s, 0.346, 0.419, 0.284, 0.18)
    instrument.cyl(cream, 0.51 * s, 0.476, 0.419, 0.296, 0.062)
    const x = 0.822 * s
    instrument.cyl(gold, x, 0.457, -0.476, 0.085, 0.644)
    instrument.add(
      shape.cone,
      gold,
      x,
      0.734,
      -0.287,
      0.293,
      0.557,
      0.293,
      0.019,
      -half,
    )
    instrument.cyl(0xa1492f, x, 0.734, 0.002, 0.206, 0.023, 0, half)
    players.add(
      shape.ball,
      coral,
      s * 0.48,
      0.506,
      -0.113,
      0.362,
      0.296,
      0.314,
      0.021,
    )
    for (const q of sides) {
      players.add(
        shape.ball,
        cream,
        s * 0.481 + q * 0.127,
        0.72,
        0.07,
        0.104,
        0.153,
        0.108,
        0.017,
      )
      players.add(
        shape.ball,
        ink,
        s * 0.481 + q * 0.127,
        0.739,
        0.172,
        0.053,
        0.079,
        0.043,
      )
      players.add(
        shape.ball,
        coral,
        s * 0.48 + q * 0.326,
        0.614,
        0.259,
        0.119,
        0.151,
        0.138,
        0.017,
      )
    }
    notes.add(
      shape.ball,
      gold,
      s * 1.078,
      1.058,
      0.203,
      0.128,
      0.083,
      0.064,
      0.016,
    )
    notes.box(gold, s * 1.078 + 0.085, 1.193, 0.203, 0.053, 0.29, 0.067, 0.013)
    notes.box(
      gold,
      s * 1.078 + 0.153,
      1.334,
      0.203,
      0.19,
      0.06,
      0.073,
      0.012,
      0,
      0,
      -0.366,
    )
  }
  const podium = instrument.mesh(scene, false),
    duo = players.mesh(scene, false),
    music = notes.mesh(scene, false)
  for (const m of [podium, duo, music]) m.position.set(band.x, 0, band.z)
  return (t: number, active: boolean) => {
    podium.visible = duo.visible = music.visible = active
    duo.rotation.z = 0.069 * Math.sin(t * 9)
    duo.position.y = 0.052 + 0.072 * Math.cos(t * 15)
    music.position.y = 0.109 * Math.cos(t * 4)
  }
}

function iceTub(scene: T.Scene) {
  const b = new Batch(),
    spark = new Batch()
  dashes(b, ice.x, ice.z, 2.1, 23, cyan)
  b.setFrame(ice.x, 0, ice.z)
  b.cyl(0x285092, 0, 0.272, 0, 0.909, 0.478, 0.028)
  b.cyl(0x23a8dd, 0, 0.262, 0, 0.922, 0.269)
  b.cyl(cream, 0, 0.487, 0, 0.986, 0.125, 0.022)
  b.cyl(cyan, 0, 0.559, 0, 0.872, 0.136)
  for (let j = 0; j < 7; j++) {
    const x = 0.542 * Math.sin(j * 2.399),
      z = 0.542 * Math.cos(j * 2.399)
    b.box(
      j % 2 ? 0xabfdff : 0x71d4fc,
      x,
      0.671,
      z,
      0.35,
      0.298,
      0.364,
      0.012,
      j * 0.756,
      j * 1.659,
    )
    b.box(0xebfeff, x, 0.827, z, 0.167, 0.04, 0.143, 0, 0, j * 0.733)
    spark.add(
      glint,
      cream,
      x * 1.496,
      0.859 + (j % 3) * 0.174,
      z * 1.496,
      0.058,
      0.116,
      0.062,
    )
  }
  b.box(cream, 0, 0.788, 0, 0.479, 0.399, 0.46, 0.011, 0.486, 0.474)
  b.mesh(scene, true)
  const frost = spark.mesh(scene, false, flat)
  frost.position.x = ice.x
  return (t: number) => {
    frost.rotation.y = 0.716 * t
    frost.position.y = 0.095 * Math.sin(t * 3.307)
  }
}

// Each marker stands on an outlying reef, well outside camera travel.
function beacon(b: Batch, light: Batch, n: number) {
  if (n === 0) {
    for (let j = 0; j < 4; j++)
      b.cyl(
        j % 2 ? cream : coral,
        0,
        0.864 + j * 1.321,
        0,
        1.324 - j * 0.112,
        1.35,
      )
    b.cyl(ink, 0, 5.427, 0, 1.354, 0.321)
    light.cyl(0xffe768, 0, 6.127, 0, 0.854, 1.239)
    b.add(shape.cone, coral, 0, 7.088, 0, 1.374, 1.191, 1.371)
    b.cyl(ink, 0, 7.776, 0, 0.113, 0.884)
    for (const q of sides) {
      b.box(ink, q * 0.603, 6.133, 0.569, 0.103, 1.266, 0.107)
      b.box(
        0x264677,
        0,
        2.264 + q * 1.176,
        1.226 - q * 0.093,
        0.494,
        0.833,
        0.211,
      )
    }
  } else if (n === 1) {
    b.box(0x60365a, 0, 2.993, 0, 3.167, 6.101, 2.912)
    for (const q of sides) {
      b.box(gold, q * 1.515, 2.929, 1.447, 0.183, 5.982, 0.158)
      for (let j = 0; j < 3; j++)
        light.box(
          0xffd347,
          q * 0.606,
          1.284 + j * 0.808,
          1.477,
          0.496,
          0.496,
          0.1,
        )
    }
    b.box(0xe47336, 0, 6.011, 0, 3.414, 0.399, 3.172)
    b.add(shape.cone, 0x29657b, 0, 7.367, 0, 2.284, 2.471, 2.32)
    b.add(shape.ball, gold, 0, 8.586, 0, 0.231, 0.333, 0.231)
    b.cyl(gold, 0, 4.531, 1.555, 1.361, 0.194, 0, half)
    b.cyl(cream, 0, 4.531, 1.69, 1.169, 0.103, 0, half)
    b.box(ink, 0.308, 4.697, 1.776, 0.814, 0.127, 0.142, 0, 0, 0, 0.493)
    b.box(ink, 0, 4.956, 1.776, 0.161, 0.988, 0.14)
    for (let j = 0; j < 12; j++)
      b.box(
        ink,
        Math.sin((j * tau) / 12),
        4.531 + Math.cos((j * tau) / 12),
        1.771,
        0.084,
        0.181,
        0.108,
        0,
        0,
        0,
        (-j * tau) / 12,
      )
  } else {
    // A chain of red gates carries little paper lights above the lily beds.
    for (const q of sides) {
      b.cyl(0xb5266a, q * 1.963, 2.801, 0, 0.263, 5.627)
      b.cyl(ink, q * 1.963, 0.524, 0, 0.321, 0.927)
      b.cyl(gold, q * 1.963, 4.92, 0, 0.3, 0.224)
      b.box(
        0x34204e,
        q * 2.062,
        6.043,
        0,
        2.276,
        0.315,
        1.495,
        0,
        0,
        0,
        q * 0.251,
      )
      b.box(ink, q * 1.377, 3.274, 0, 0.062, 1.728, 0.062)
      light.add(shape.ball, 0xff9a65, q * 1.377, 2.749, 0, 0.449, 0.743, 0.451)
      b.cyl(gold, q * 1.377, 2.091, 0, 0.283, 0.169)
      b.cyl(gold, q * 1.377, 3.376, 0, 0.28, 0.188)
    }
    b.box(0x34204e, 0, 5.761, 0, 2.143, 0.335, 1.472)
    b.box(0xdf367e, 0, 5.35, 0, 5.614, 0.479, 0.561)
    b.box(0xdf367e, 0, 4.262, 0, 5.212, 0.413, 0.418)
    b.add(hoop, gold, 0, 4.885, 0.394, 0.49, 0.494, 0.471)
  }
}

function watercraft(b: Batch, n: number, i: number) {
  if (n === 0) {
    // Bright triangular sails among the sand bars.
    b.add(shape.ball, 0x285477, 0, -0.064, 0, 1.77, 0.674, 0.752)
    b.box(coral, 0, 0.208, 0, 2.926, 0.285, 1.252)
    b.cyl(ink, 0, 1.81, 0, 0.067, 3.801)
    for (const s of sides)
      b.add(
        shape.cone,
        s > 0 ? cream : i % 3 ? gold : mint,
        s * 0.605,
        1.827,
        0,
        0.724,
        s > 0 ? 2.899 : 2.449,
        0.277,
        0,
        0,
        0,
        s * 0.282,
      )
  } else if (n === 1) {
    b.cyl(ink, 0, 0.063, 0, 1.129, 0.882)
    b.cyl(coral, 0, 0.322, 0, 1.161, 0.336)
    b.cyl(gold, 0, 0.549, 0, 1.222, 0.199)
    b.cyl(cream, 0, 1.91, 0, 0.072, 3.715)
    for (let j = 0; j < 3; j++)
      b.box(
        [rose, gold, mint][j],
        0.612,
        j * 0.525 + 2.286,
        0,
        1.25,
        0.517,
        0.099,
      )
    b.add(shape.ball, gold, 0, 3.997, 0, 0.159, 0.211, 0.161)
  } else {
    b.add(shape.ball, 0x138a92, 0, 0, 0, 1.766, 0.214, 1.334)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      b.add(
        shape.ball,
        i % 2 ? rose : 0xa95dff,
        0.413 * Math.sin(a),
        0.372,
        0.413 * Math.cos(a),
        0.318,
        0.246,
        0.624,
        0,
        -0.356,
        a,
      )
    }
    b.add(shape.ball, gold, 0, 0.673, 0, 0.414, 0.31, 0.403)
  }
}

function portScene(scene: T.Scene, n: number) {
  const group = new T.Group(),
    port = ports[n]
  scene.add(group)
  dock(group, port, n)
  ferry(group, port)
  const sea = new Batch(),
    reef = new Batch(),
    shine = new Batch(),
    floating = new Batch()
  sea.box(port.sea, 0, -1.152, 0, 130, 0.43, 130)
  for (let j = 0; j < 173; j++) {
    const a = j * 2.39,
      d = 9 + (j % 27)
    sea.box(
      j % 7 ? port.foam : cream,
      d * Math.sin(a),
      -0.919,
      d * Math.cos(a),
      0.794 + (j % 5) * 0.417,
      0.028,
      0.052 + (j % 3) * 0.052,
    )
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6 + 0.293,
      d = 22.472 + (j % 3) * 1.955
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d
    reef.setFrame(x, 0, z, Math.PI + a)
    shine.setFrame(x, 0, z, Math.PI + a)
    reef.add(
      shape.ball,
      n === 0 ? 0xe7ab6d : 0x48345f,
      0,
      -0.754,
      0,
      4.68,
      1.271,
      3.535,
    )
    for (const q of sides) {
      reef.add(
        shape.ball,
        n === 0 ? 0x51b77c : 0x623c81,
        q * 2.817,
        0.214,
        0,
        1.151,
        1.166,
        1.471,
      )
      reef.add(
        shape.ball,
        n === 0 ? 0x286d58 : 0x3d3966,
        q * 3.665,
        0.076,
        0.895,
        0.813,
        0.964,
        1.087,
      )
    }
    beacon(reef, shine, n)
  }
  for (let j = 0; j < 10; j++) {
    const a = ((j + 0.392) * tau) / 10,
      d = 14.961 + (j % 3) * 1.874
    floating.setFrame(Math.sin(a) * d, -0.891, Math.cos(a) * d, a + Math.PI)
    watercraft(floating, n, j)
  }
  // Sea fog softens the distant capes. Pinlights in the cove are unlit
  // material so they remain visible under the blue evening sun.
  for (let j = 0; j < 29; j++) {
    const a = j * 2.4,
      d = 33 + (j % 11)
    reef.setFrame(Math.sin(a) * d, 0, Math.cos(a) * d)
    reef.add(
      shape.ball,
      [0x2d9489, 0x883752, 0x291748][n],
      0,
      -1,
      0,
      5.184,
      4 + (j % 8),
      5.816,
    )
  }
  shine.setFrame()
  if (n === 2) {
    shine.oval(0xfff5ae, -3, 5.44, -25.6, 2.524, 2.524, 0.452)
    shine.oval(port.sky, -2.066, 6.022, -25.114, 2.314, 2.403, 0.454)
    for (let j = 0; j < 108; j++) {
      const a = j * 2.397
      shine.add(
        glint,
        j % 2 ? gold : cream,
        18 * Math.sin(a),
        0.411 + (j % 11) * 0.56,
        18 * Math.cos(a),
        0.087,
        0.137,
        0.073,
      )
    }
  }
  const waves = sea.mesh(group, false, flat),
    boats = floating.mesh(group, false)
  reef.mesh(group, false)
  shine.mesh(group, false, flat)
  return {
    group,
    update(t: number) {
      waves.position.set(
        0.696 * Math.sin(t * 0.739),
        0.071 * Math.cos(t * 1.83),
        0.342 * Math.cos(t * 0.639),
      )
      boats.position.set(
        0.543 * Math.sin(t * 0.607),
        0.142 * Math.sin(t * 2.04),
        0.197 * Math.cos(t * 0.477),
      )
      boats.rotation.z = 0.009 * Math.cos(t * 1.56)
    },
  }
}

function flood(scene: T.Scene) {
  const water = new Batch(),
    foam = new Batch()
  water.box(0x24bde2, 0, 0.057, 0, 19.11, 0.078, 1.607)
  for (const q of sides) {
    water.box(0x92f6fa, 0, 0.097, 0.676 * q, 19.13, 0.058, 0.206)
    for (let i = -10; i <= 10; i++) {
      water.add(glint, cream, 0.92 * i, 0.124, 0.726 * q, 0.522, 0.143, 0.162)
      if (i >= -5 && i <= 4)
        foam.box(
          0xe3fff6,
          i * 1.791,
          0.112,
          q * 0.147,
          0.449,
          0.032,
          0.079,
          0,
          0,
          q * 0.672,
        )
    }
  }
  const tide = water.mesh(scene, false, flat),
    ripples = foam.mesh(scene, false, flat)
  return (t: number, z: number) => {
    tide.visible = ripples.visible = Math.abs(z) < 8
    tide.position.z = ripples.position.z = z
    ripples.position.x = (t * 3.75) % 1.791
  }
}

export function arenas(scene: T.Scene) {
  const docks = ports.map((_, n) => portScene(scene, n))
  const play = musicians(scene),
    chill = iceTub(scene),
    tide = flood(scene)
  const iceLabel = sign(scene, 'Ice', cyan, ice.x, 1.74, ice.z)
  const bandLabel = sign(scene, 'Band', gold, band.x, 1.74, band.z)
  const loadLabel = sign(scene, 'Load', mint, boat.x, 2.179, -7.152)
  const fog = new T.Fog(ports[0].sky, 15, 49)
  const sky = new T.Color()
  scene.fog = fog
  scene.background = sky
  const sun = scene.children.find(
    (child): child is T.DirectionalLight => child instanceof T.DirectionalLight,
  )
  let music = true,
    shift = true,
    showLoad = true
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    iceLabel(camera, shift)
    bandLabel(camera, shift && music)
    loadLabel(camera, shift && showLoad)
  }
  return (t: number, s: State) => {
    const d = s.data as Match
    const port = ports[d.arena]
    for (const [n, dock] of docks.entries()) {
      dock.group.visible = n === d.arena
      if (dock.group.visible) dock.update(t)
    }
    if (sun) sun.color.setHex(port.sun)
    sky.setHex(port.sky)
    fog.color.copy(sky)
    fog.near = s.twist === 3 ? 7.8 : 14.8
    fog.far = s.twist === 3 ? 17.55 : 49
    shift = d.stage !== 'reveal'
    showLoad = !d.crates.some((c) => c.loaded || c.z < -2.3)
    music = s.twist !== 1
    play(t, music)
    chill(t)
    tide(t, d.flood)
  }
}
