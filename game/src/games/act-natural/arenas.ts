import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { stations, effects, type Match } from './rules'

export const stationColors = ['#ff7993', '#ffb347', '#ffe65e', '#5cf5b7', '#53dcff', '#cd99ff']
const padColors = stationColors.map((c) => parseInt(c.slice(1), 16))
const pi = Math.PI,
  half = pi / 2,
  tau = pi * 2
const sides = [-1, 1]
const cream = 0xfff4d3,
  gold = 0xffbb26,
  candy = 0xff3e78,
  mint = 0x24d69a,
  ice = 0x74ecff,
  grape = 0x7039b9,
  blue = 0x3162ba,
  red = 0xfb3a42
const bead = new T.SphereGeometry(1, 7, 4)
const gem = new T.SphereGeometry(1, 6, 2)
const tube = new T.CylinderGeometry(1, 1, 1, 8)
const bell = new T.CylinderGeometry(0.47, 1, 1, 10)
const loop = new T.TorusGeometry(1, 0.21, 5, 14)
const coin = new T.CircleGeometry(1, 36)
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
type Effect = ReturnType<typeof effects>

// Number the floor with seven-segment digits that turn to face the player.
function digit(i: number) {
  const b = new Batch()
  if (!i) {
    b.box(ink, 0, 0, 0, 0.31, 0.009, 2)
    b.box(ink, -0.2, 0, -0.768, 0.53, 0.009, 0.276, 0, 0, 0.436)
    b.box(ink, 0, 0, 0.855, 1, 0.009, 0.29)
  } else {
    const mask = ['', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg'][i]
    for (const [n, [x, z]] of [
      [0, -2],
      [1, -1],
      [1, 1],
      [0, 2],
      [-1, 1],
      [-1, -1],
      [0, 0],
    ].entries()) {
      if (mask.includes('abcdefg'[n]))
        b.box(ink, x * 0.443, 0, z * 0.428, x ? 0.294 : 1.18, 0.009, x ? 0.89 : 0.284)
    }
  }
  return b
}

function pads(scene: T.Scene, copies: Copies) {
  const rims = new Batch(),
    tops = new Batch()
  const numbers = stations(0).map(({ x, z }, i) => {
    const color = padColors[i]
    const edge = Math.sign(z)
    rims.box(ink, x, 0.014, edge * 8.41, 0.72, 0.007, 3.32)
    rims.box(color, x, 0.019, edge * 8.41, 0.5, 0.006, 3.32)
    rims.add(coin, ink, x, 0.024, z, 1.83, 1.83, 1, 0, -half)
    rims.add(coin, color, x, 0.028, z, 1.735, 1.735, 1, 0, -half)
    rims.add(coin, ink, x, 0.032, z, 1.507, 1.507, 1, 0, -half)
    tops.add(coin, color, x, 0.036, z, 1.435, 1.435, 1, 0, -half)
    const num = digit(i).mesh(scene, false, flat)
    num.position.set(x, 0.042, z)
    return num
  })
  rims.mesh(scene, false, flat)
  tops.mesh(scene, false)
  const glow = new Batch()
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    glow
      .setFrame(Math.sin(a) * 1.627, 0, Math.cos(a) * 1.627, a)
      .box(cream, 0, 0, 0, 0.4, 0.012, 0.124)
  }
  const highlight = copies.part(glow, 3)
  return { numbers, highlight }
}

function heart(b: Batch, x: number, y: number, z: number, size: number) {
  b.box(candy, x, y, z, 0.97 * size, 0.97 * size, 0.31 * size, 0.03 * size, 0, 0, pi / 4)
  for (const q of sides)
    b.add(
      tube,
      candy,
      x + q * size * 0.342,
      y + size * 0.342,
      z,
      0.48 * size,
      0.311 * size,
      0.48 * size,
      0.029 * size,
      half,
    )
  b.add(
    bead,
    0xffbfd0,
    x - size * 0.44,
    y + size * 0.54,
    z + size * 0.16,
    0.126 * size,
    0.085 * size,
    0.02 * size,
  )
}

function flower(b: Batch, color: number, x: number, y: number, z: number, size: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    b.add(
      bead,
      color,
      x + size * 0.53 * Math.sin(a),
      y + size * 0.53 * Math.cos(a),
      z,
      size * 0.48,
      size * 0.53,
      size * 0.27,
    )
  }
  b.add(bead, gold, x, y, z + size * 0.14, size * 0.4, size * 0.4, size * 0.32)
}

// All display pieces sit beyond the collision limit. Their colored plinths
// are connected to the walkable discs by a matching inlay.
function weddingGift(b: Batch, i: number) {
  if (i === 0) {
    for (let tier = 0; tier < 3; tier++) {
      const r = 0.778 - tier * 0.166,
        y = tier * 0.347
      b.cyl(cream, 0, y + 0.181, 0, r, 0.355, 0.018)
      b.cyl(candy, 0, y + 0.088, 0, r + 0.009, 0.089)
      b.cyl(0xffafc5, 0, y + 0.295, 0, r + 0.03, 0.102)
    }
    heart(b, 0, 1.292, 0, 0.38)
  } else if (i === 1) {
    b.add(bell, cream, 0, 0.413, 0, 0.52, 0.82, 0.52, 0.024, pi)
    b.cyl(mint, 0, 0.378, 0, 0.399, 0.154)
    for (const s of sides) {
      b.add(bead, mint, s * 0.538, 0.895, -0.057, 0.193, 0.555, 0.162, 0, 0, 0, -s * 0.77)
      flower(b, s < 0 ? candy : red, s * 0.414, 1.014, 0.11, 0.399)
    }
    flower(b, 0xff87ac, 0, 1.333, 0.07, 0.428)
    flower(b, cream, 0, 0.89, 0.293, 0.333)
  } else if (i === 2) {
    b.add(loop, gold, 0, 0.628, 0, 0.526, 0.526, 0.595, 0.036)
    b.add(gem, ice, 0, 1.274, 0, 0.408, 0.34, 0.303, 0.023)
    b.add(bead, cream, -0.095, 1.399, 0.135, 0.089, 0.064, 0.045)
  } else if (i === 3) {
    for (const s of sides) {
      b.cyl(gold, 0.543 * s, 0.058, 0, 0.29, 0.096, 0.017)
      b.cyl(gold, 0.455 * s, 0.326, 0, 0.079, 0.589, 0.015, 0, s * 0.289)
      b.add(bell, 0xffb33b, 0.298 * s, 0.838, 0, 0.324, 0.637, 0.324, 0.021, pi, 0, s * 0.289)
      b.cyl(cream, 0.217 * s, 1.128, 0, 0.348, 0.122, 0.013, 0, s * 0.289)
      b.add(bead, cream, 0.514 * s, 1.401, 0, 0.074, 0.119, 0.082)
    }
  } else if (i === 4) {
    b.box(candy, 0, 0.527, 0, 1.341, 1.046, 1.049, 0.039)
    b.box(red, 0, 0.963, 0, 1.482, 0.237, 1.19, 0.027)
    b.box(gold, 0, 0.546, 0, 0.256, 1.102, 1.214)
    b.box(gold, 0, 1.091, 0, 1.484, 0.047, 0.253)
    for (const s of sides)
      b.add(loop, gold, 0.267 * s, 1.274, 0, 0.265, 0.143, 0.442, 0.013, 0, 0, s * 0.362)
  } else {
    for (let j = -1; j <= 1; j++) {
      const h = j ? 1.023 : 1.344
      b.box(ink, j * 0.227, 0.46, 0, 0.028, 1.009, 0.028, 0, 0, 0, -0.51 * j)
      b.add(bead, [candy, gold, ice][j + 1], j * 0.505, h, 0, 0.378, 0.456, 0.342, 0.021)
      b.add(bead, cream, j * 0.505 - 0.1, h + 0.177, 0.267, 0.073, 0.116, 0.051)
    }
  }
}

function exhibit(b: Batch, i: number) {
  if (i === 0) {
    for (const s of sides) b.add(loop, gold, s * 0.512, 0.959, 0, 0.201, 0.364, 0.212, 0.018)
    b.cyl(gold, 0, 0.085, 0, 0.328, 0.171, 0.02)
    b.add(shape.ball, blue, 0, 0.596, 0, 0.611, 0.605, 0.611, 0.025)
    b.cyl(blue, 0, 1.151, 0, 0.334, 0.524, 0.021)
    for (const [r, y] of [
      [0.623, 0.604],
      [0.41, 1.41],
    ])
      b.cyl(gold, 0, y, 0, r, 0.133, 0.015)
  } else if (i === 1) {
    b.add(bead, mint, -0.088, 0.444, 0, 0.589, 0.512, 0.419, 0.023)
    b.add(bead, mint, 0.255, 0.967, 0, 0.243, 0.596, 0.286, 0.02, 0, 0, -0.3)
    b.add(shape.cone, mint, -0.6, 0.434, 0, 0.251, 0.743, 0.258, 0.02, 0, 0, 1.031)
    for (const q of sides)
      b.add(bead, mint, q * 0.257 - 0.073, 0.185, 0.226, 0.163, 0.201, 0.223, 0.017)
    for (let j = 0; j < 3; j++)
      b.add(
        shape.cone,
        gold,
        -0.457 + j * 0.219,
        0.877 + j * 0.061,
        0,
        0.121,
        0.314,
        0.144,
        0.012,
      )
    b.box(mint, 0.519, 1.357, 0, 0.743, 0.395, 0.446, 0.027)
    b.add(bead, ink, 0.377, 1.395, 0.217, 0.076, 0.103, 0.049)
    b.box(ink, 0.804, 1.27, 0.228, 0.17, 0.032, 0.018)
  } else if (i === 2) {
    b.box(gold, 0, 0.807, 0, 1.361, 1.608, 0.239, 0.034)
    b.box(0x2e796d, 0, 0.806, 0.133, 1.128, 1.384, 0.065)
    b.add(bead, ink, 0, 0.728, 0.164, 0.466, 0.621, 0.08)
    b.box(grape, 0, 0.29, 0.218, 0.809, 0.296, 0.123)
    b.add(shape.ball, 0xffba78, 0.025, 0.841, 0.25, 0.344, 0.431, 0.092)
    for (const s of sides)
      b.add(bead, ink, s * 0.128 + 0.068, 0.892, 0.343, 0.045, 0.084, 0.021)
    b.box(red, 0.062, 0.68, 0.346, 0.171, 0.058, 0.019, 0, 0, 0, -0.123)
  } else if (i === 3) {
    b.add(bell, gold, 0, 0.175, 0, 0.479, 0.346, 0.477, 0.031)
    b.add(gem, 0x20facf, 0, 0.874, 0, 0.821, 0.764, 0.799, 0.029)
    b.add(gem, cream, -0.217, 1.066, 0.39, 0.075, 0.192, 0.1)
  } else if (i === 4) {
    b.add(bell, ice, 0, 0.325, 0, 0.457, 0.641, 0.456)
    b.add(shape.ball, mint, 0, 1.021, 0, 0.484, 0.492, 0.484, 0.03)
    b.add(tube, grape, 0, 0.738, 0, 0.896, 0.335, 0.895, 0.049)
    for (const s of sides) b.add(bead, ink, s * 0.147, 1.144, 0.409, 0.066, 0.128, 0.057)
    for (let j = -2; j <= 2; j++)
      b.add(
        bead,
        gold,
        Math.sin(j * 0.676) * 0.872,
        0.745,
        Math.cos(j * 0.676) * 0.872,
        0.108,
        0.087,
        0.108,
      )
  } else {
    b.cyl(cream, 0, 0.197, 0, 0.453, 0.394, 0.025)
    b.add(bead, cream, 0, 0.478, 0, 0.711, 0.284, 0.377, 0.023)
    b.box(cream, 0, 1.02, 0, 0.726, 0.869, 0.663, 0.033)
    b.add(bead, cream, 0, 1.018, 0.332, 0.107, 0.158, 0.15, 0.014)
    for (const s of sides) b.box(ink, s * 0.178, 1.135, 0.337, 0.115, 0.045, 0.023)
    for (let j = -2; j <= 2; j++)
      b.add(
        bead,
        0xffd7b3,
        j * 0.174,
        1.499 - j * j * 0.042,
        0.111,
        0.169,
        0.224,
        0.327,
        0.014,
      )
  }
}

function instrument(b: Batch, i: number) {
  if (i === 0) {
    b.box(grape, 0, 0.195, 0, 1.644, 0.389, 1.147, 0.024)
    b.cyl(ink, -0.194, 0.449, 0, 0.552, 0.085, 0.017)
    b.cyl(candy, -0.194, 0.5, 0, 0.231, 0.028)
    b.cyl(cream, -0.194, 0.549, 0, 0.071, 0.099)
    b.cyl(ice, 0.564, 0.507, -0.217, 0.063, 0.267)
    b.box(ice, 0.383, 0.623, 0.018, 0.078, 0.086, 0.633, 0.019, 0, -0.675)
    for (const s of sides)
      b.box(s > 0 ? red : mint, 0.539 + s * 0.118, 0.421, 0.35, 0.18, 0.088, 0.18)
  } else if (i === 1) {
    b.cyl(ink, 0, 0.077, 0, 0.376, 0.153, 0.021)
    b.cyl(blue, 0, 0.571, 0, 0.074, 1.071, 0.023)
    b.cyl(ink, 0.023, 1.188, 0, 0.152, 0.787, 0.026, 0, 1.024)
    b.add(shape.ball, ice, -0.284, 1.391, 0, 0.323, 0.343, 0.314, 0.026)
    b.cyl(ink, -0.284, 1.391, 0, 0.334, 0.074, 0, 0, 1.024)
  } else if (i === 2) {
    b.cyl(candy, 0, 0.434, 0.132, 0.437, 0.572, 0.022, half)
    b.cyl(cream, 0, 0.434, 0.441, 0.393, 0.047, 0, half)
    for (const q of sides) {
      b.cyl(ink, q * 0.532, 0.412, -0.193, 0.042, 0.828)
      b.cyl(blue, q * 0.459, 0.827, -0.074, 0.321, 0.38, 0.018)
      b.cyl(cream, q * 0.459, 1.018, -0.074, 0.324, 0.057)
    }
    b.cyl(ink, 0.75, 0.72, -0.307, 0.035, 1.433)
    b.cyl(gold, 0.75, 1.395, -0.307, 0.369, 0.072, 0.016, 0, -0.203)
  } else if (i === 3) {
    b.cyl(ice, 0, 0.129, 0, 0.492, 0.259, 0.022)
    b.add(bell, ice, 0, 0.547, 0, 0.761, 0.589, 0.761, 0.034, pi)
    b.cyl(red, 0, 0.862, 0, 0.715, 0.042)
    for (let j = 0; j < 5; j++)
      b.add(
        bead,
        j % 2 ? gold : mint,
        0.462 * Math.sin(1.257 * j),
        0.901,
        0.462 * Math.cos(1.257 * j),
        0.171,
        0.094,
        0.172,
      )
    b.cyl(cream, 0.391, 1.151, 0, 0.064, 0.814, 0.018, 0, -0.429)
    b.add(bead, cream, 0.61, 1.544, 0, 0.119, 0.168, 0.129)
  } else if (i === 4) {
    b.add(loop, candy, 0, 1.223, 0, 0.226, 0.337, 0.318, 0.031)
    b.add(bell, gold, 0, 0.655, 0, 0.557, 0.844, 0.557, 0.035)
    b.cyl(gold, 0, 0.262, 0, 0.621, 0.157, 0.02)
    b.add(bead, ink, 0, 0.144, 0, 0.154, 0.169, 0.158)
  } else {
    b.add(bead, candy, -0.309, 0.435, 0, 0.534, 0.452, 0.256, 0.031)
    b.add(bead, candy, 0.034, 0.717, 0, 0.366, 0.393, 0.209, 0.027)
    b.box(ink, 0.288, 1.001, 0.097, 0.171, 1.384, 0.131, 0.016, 0, 0, -0.756)
    b.cyl(cream, -0.227, 0.505, 0.234, 0.174, 0.067, 0.018, half)
    b.box(gold, 0.763, 1.532, 0.097, 0.238, 0.377, 0.146, 0.026, 0, 0, -0.756)
    for (let j = 0; j < 3; j++)
      b.box(
        cream,
        0.166 + 0.141 * j,
        0.865 + 0.146 * j,
        0.168,
        0.171,
        0.042,
        0.033,
        0,
        0,
        0,
        -0.756,
      )
  }
}

// The same 22 by 18 playing area is a terrace, an exhibition gallery and
// a dance floor. Keep all tall scenery well outside the swing of the camera.
function floor(group: T.Group, arena: number) {
  const b = new Batch()
  const palettes = [
    [0xffdbad, 0xfff3cc],
    [0x4a849a, 0x5e94a3],
    [0x44307d, 0x312167],
  ]
  b.box([0xd48278, 0x21486c, ink][arena], 0, -0.294, 0, 24, 0.56, 20, 0.033)
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 10; j++) {
      const x = i * 2 - 11,
        z = j * 2 - 9
      b.box(palettes[arena][(i + j) % 2], x, -0.084, z, 1.976, 0.168, 1.976)
      if (arena === 1) {
        b.box(0x295377, x, 0.001, z, 0.317, 0.003, 0.317, 0, 0, pi / 4)
        b.box(0x7fbdb9, x, 0.003, z, 0.198, 0.003, 0.198, 0, 0, pi / 4)
      }
    }
  for (const q of sides) {
    const line = [0xf7787d, gold, ice][arena]
    b.box(line, 11.19 * q, 0.003, 0, 0.159, 0.006, 18.541)
    b.box(line, 0, 0.003, 9.19 * q, 22.206, 0.006, 0.159)
  }
  if (arena === 0) {
    b.box(0xcf275c, 0, 0.004, 0, 4.552, 0.009, 20)
    b.box(0xeb3463, 0, 0.007, 0, 3.97, 0.005, 20)
    for (const s of sides) {
      b.box(gold, 2.07 * s, 0.009, 0, 0.091, 0.004, 20)
      b.add(
        new T.RingGeometry(0.814, 0.951, 28),
        cream,
        0.516 * s,
        0.012,
        0,
        1,
        1,
        1,
        0,
        -half,
      )
    }
    for (let i = 0; i < 92; i++) {
      const x = (i % 2 ? 1 : -1) * (2.08 + Math.cos(i * 1.272) * 1.03)
      b.add(
        gem,
        i % 3 ? 0xff81a1 : 0xffded3,
        x,
        0.014,
        8.8 * Math.sin(2.867 * i),
        0.071,
        0.007,
        0.131,
        0,
        0,
        i * 1.28,
      )
    }
  }
  if (arena === 1) {
    for (const s of sides) {
      b.box(gold, 0, 0.009, 3.29 * s, 22.2, 0.006, 0.053)
      b.box(gold, 0, 0.009, 3.52 * s, 22.2, 0.006, 0.12)
      for (const q of sides)
        for (let i = 0; i < 3; i++)
          b.box(gold, s * (3.667 + i * 0.423), 0.009, q * 6, 0.122, 0.008, 4.944)
    }
    for (const [r, c, h] of [
      [2.841, 0x14466b, 0.003],
      [2.767, gold, 0.006],
      [2.715, 0x245078, 0.009],
    ])
      b.add(coin, c, 0, h, 0, r, r, 1, 0, -half)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      b.setFrame(0, 0, 0, a).add(
        gem,
        i % 2 ? 0x448798 : 0xfabb5c,
        0,
        0.013,
        1.161,
        0.367,
        0.001,
        i % 2 ? 0.719 : 1.093,
      )
    }
  }
  b.mesh(group, false)

  const plinths = new Batch()
  const pieces = stations(arena).map(({ x, z }, i) => {
    const along = Math.sign(z) * 10.75
    const color = padColors[i]
    plinths.box(ink, x, 0.161, along, 2.227, 0.425, 1.911, 0.031)
    plinths.box(color, x, 0.28, along, 2.25, 0.111, 1.938)
    plinths.box(color, x, 0.469, along, 2.366, 0.171, 2.063, 0.027)
    const model = new Batch()
    const decorate = [weddingGift, exhibit, instrument][arena]
    decorate(model, i)
    const prop = model.mesh(group)
    prop.position.set(x, 0.554, along)
    if (z > 0) prop.rotation.y = pi
    return prop
  })
  plinths.mesh(group, false)
  return pieces
}

function newlyweds(b: Batch) {
  for (const [y, r, h] of [
    [0.42, 4, 0.85],
    [1.14, 3.56, 0.591],
  ]) {
    b.cyl(cream, 0, y, 0, r, h, 0.041)
    b.cyl(0xff6492, 0, y - 0.057, 0, r + 0.033, 0.175)
    b.cyl(gold, 0, y - 0.176, 0, r + 0.033, 0.068)
  }
  for (const s of sides) {
    const x = s * 1.218
    b.box(s > 0 ? cream : ink, x, 2.194, 0, 1.6, 1.456, 1.011, 0.067)
    b.box(ice, x, 3.551, 0, 2.011, 1.499, 1.311, 0.066)
    b.box(ink, x, 3.557, 0.552, 1.768, 1.173, 0.347, 0.038)
    for (const q of sides) {
      b.add(bead, s > 0 ? 0xff75a7 : ice, x + 0.39 * q, 3.62, 0.75, 0.174, 0.29, 0.156)
      b.add(bead, cream, x + 0.39 * q + 0.031, 3.724, 0.883, 0.069, 0.09, 0.042)
      b.add(
        shape.cone,
        candy,
        x + 0.23 * q,
        2.396,
        0.533,
        0.213,
        0.456,
        0.199,
        0.021,
        0,
        0,
        q * half,
      )
      b.add(tube, gold, x + 1.039 * q, 3.501, 0, 0.318, 0.237, 0.322, 0.027, 0, half)
    }
    if (s < 0) {
      b.cyl(ink, x, 4.378, 0, 1.011, 0.177)
      b.cyl(ink, x, 4.863, 0, 0.726, 0.91)
      b.cyl(candy, x, 4.548, 0, 0.741, 0.183)
    } else {
      b.add(bell, cream, x, 1.879, 0, 1.153, 0.896, 0.991, 0.051)
      b.add(bead, cream, x + 0.223, 3.982, -0.333, 1.211, 0.75, 0.802)
      flower(b, candy, x + 0.565, 4.337, 0.501, 0.527)
    }
  }
}

// Pass between the three plinths on the long edges, and bridge each end.
function stretches(side: boolean) {
  return side
    ? [[0, 20.624]]
    : [
        [-10.709, 3.078],
        [-4, 5.66],
        [4, 5.66],
        [10.709, 3.078],
      ]
}

function wedding(group: T.Group, copies: Copies) {
  const b = new Batch(),
    lights = new Batch()
  b.box(0x61bd80, 0, -0.956, 0, 68, 1.484, 68)
  for (const s of sides) {
    b.setFrame(0, -0.228, -23.25 * s, s === 1 ? 0 : pi)
    newlyweds(b)
    heart(b, 0, 6.062, 0, 1.324)
    for (const q of sides) {
      b.box(cream, q * 4.631, 2.495, 0, 0.594, 5.046, 0.646, 0.067)
      b.box(gold, q * 4.631, 4.963, 0, 0.982, 0.383, 0.817, 0.042)
    }
    for (let j = 0; j < 11; j++) {
      const a = (pi * (j + 0.5)) / 11
      b.box(
        cream,
        4.62 * Math.cos(a),
        5 + 3.85 * Math.sin(a),
        0,
        1.374,
        0.7,
        0.659,
        0.03,
        0,
        0,
        a - half,
      )
      b.add(
        bead,
        0x269470,
        4.62 * Math.cos(a),
        5 + 3.85 * Math.sin(a),
        0.332,
        0.963,
        0.494,
        0.464,
        0,
        0,
        0,
        a - half,
      )
      b.add(
        bead,
        j % 2 ? 0xff6d9e : 0xffc5dd,
        4.62 * Math.cos(a),
        5 + 3.85 * Math.sin(a),
        0.679,
        0.47,
        0.522,
        0.416,
      )
    }
    for (const q of sides) {
      const rail = q === 1 ? 12.18 : 10.32
      const yaw = q === 1 ? half * s : s === 1 ? 0 : pi
      b.setFrame(q === 1 ? -rail * s : 0, 0, q === 1 ? 0 : -rail * s, yaw)
      for (const [center, length] of stretches(q === 1)) {
        b.box(cream, center, 0.11, 0, length, 0.193, 0.543, 0.028)
        b.box(0xff879f, center, 0.591, 0, length, 0.126, 0.438, 0.023)
        const count = Math.ceil(length / 1.054)
        for (let j = 0; j < count; j++) {
          b.box(
            cream,
            center - length / 2 + ((j + 0.5) * length) / count,
            0.369,
            0,
            0.186,
            0.514,
            0.303,
          )
        }
      }
      for (const x of q === 1 ? [-9, -6, -3, 0, 3, 6, 9] : [-11, -4, 4, 11]) {
        b.add(bead, 0x18846a, x, 0.218, -1.218, 1.841, 0.919, 0.964)
        for (let k = -1; k <= 1; k++) {
          b.add(
            bead,
            k ? candy : 0xffc1cc,
            x + 0.68 * k,
            1.016 - 0.266 * k * k,
            -0.866,
            0.459,
            0.423,
            0.428,
          )
          b.add(gem, gold, x + 0.68 * k, 1.109 - 0.266 * k * k, -0.505, 0.174, 0.17, 0.146)
        }
      }
      // Behind the terrace, strands of garden lights droop between tall topiary.
      const wall = q === 1 ? 23 : 21
      const wx = q === 1 ? -wall * s : 0,
        wz = q === 1 ? 0 : -wall * s
      b.setFrame(wx, 0, wz, yaw)
      lights.setFrame(wx, 0, wz, yaw)
      for (let j = -2; j <= 2; j++) {
        const x = j * 9.56
        if (q === 1 || j !== 0) {
          b.add(coin, 0x32996d, x, -0.198, -0.218, 1.941, 1.347, 1, 0, -half)
          b.add(bell, 0xf27065, x, 0.651, 0, 1.586, 1.77, 1.56, 0.07, pi)
          b.cyl(cream, x, 1.367, 0, 1.68, 0.348, 0.047)
          b.add(tube, 0x704054, x, 2.576, 0, 0.357, 3.279, 0.358)
          b.add(shape.ball, 0x109573, x, 4.748, 0, 2.166, 2.509, 2.139, 0.043)
          b.add(bead, 0x55bf72, x, 6.889, 0, 1.428, 1.934, 1.428)
          for (let k = 0; k < 5; k++)
            b.add(
              bead,
              k % 2 ? 0xff89a6 : candy,
              x + 1.683 * Math.sin(2.462 * k),
              3.675 + 0.477 * k,
              1.156,
              0.516,
              0.487,
              0.43,
            )
        }
        if (j === 2) continue
        for (let k = 0; k < 6; k++) {
          const p = x + (k + 0.5) * 1.594
          const y = 5.217 - 1.225 * Math.sin(((k + 0.5) * pi) / 6)
          b.box(
            0xb45a68,
            p,
            y,
            0,
            1.73,
            0.059,
            0.06,
            0,
            0,
            0,
            -0.397 * Math.cos(((k + 0.5) * pi) / 6),
          )
          lights.add(gem, k % 2 ? 0xffd244 : cream, p, y - 0.182, 0, 0.173, 0.241, 0.165)
        }
      }
    }
  }
  b.setFrame()
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36,
      r = 35 + 5.31 * Math.cos(1.25 * j)
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    b.add(bead, j % 3 ? 0x079486 : 0x077a8b, x, 2, z, 6, 5 + 3.8 * Math.cos(2.347 * j), 6)
    b.add(
      shape.ball,
      j % 3 ? 0xff8ba5 : 0xffc486,
      x,
      6.769 + 2.441 * Math.cos(j * 1.524),
      z,
      5.254,
      4.424,
      5.223,
    )
    b.add(bead, cream, x * 1.5, 14 + 4 * Math.sin(a * 7), z * 1.5, 12, 3, 7)
  }
  b.mesh(group, false)
  lights.mesh(group, false, flat)
  const petal = copies.part(
    new Batch()
      .box(0xff7096, 0, 0, 0, 0.121, 0.241, 0.056)
      .box(gold, 0.436, 0.281, 0.027, 0.142, 0.217, 0.046),
    54,
  )
  return (t: number, e: Effect) => {
    if (e.toast && !e.mob)
      for (let j = 0; j < 54; j++) {
        const x = 9.786 * Math.sin(j * 2.91),
          z = 8.42 * Math.cos(j * 1.714)
        petal(
          x + Math.sin(t * 3 + j),
          5.74 - ((t * 3.386 + j * 0.987) % 5.58),
          z,
          t * 6 + j,
          1,
          1,
          j * 4 + t * 4,
          t * 3 + j,
        )
      }
  }
}

const walls = [
  [0, -22, 0],
  [0, 22, pi],
  [-23, 0, half],
  [23, 0, -half],
]
function fossil(b: Batch) {
  b.box(0x311e59, 0, 0.336, 0, 16, 1.096, 3.292, 0.063)
  b.box(gold, 0, 0.879, 0, 16.341, 0.233, 3.421)
  for (let j = -6; j <= 4; j++) {
    const h = 4.24 + 0.36 * Math.sin(j * 0.561) - 0.13 * Math.min(0, j + 2) ** 2
    b.add(bead, cream, j * 0.945, h, 0, 0.669, 0.401, 0.518, 0.028)
    if (j >= -2 && j <= 2)
      for (const q of sides)
        b.add(
          tube,
          cream,
          j * 0.945,
          h - 0.697,
          q * 0.382,
          0.162,
          1.586,
          0.16,
          0.025,
          -q * 0.352,
        )
  }
  for (const s of sides) {
    b.box(cream, -2.353 + s * 0.314, 2.569, s * 0.483, 0.523, 3.061, 0.648, 0.05, 0, 0, -0.365)
    b.box(cream, -2.014 + s * 0.314, 1.176, s * 0.483, 1.631, 0.501, 0.661, 0.048)
    b.box(cream, 2.291, 3.13, s * 0.629, 1.285, 0.297, 0.293, 0.026, 0, 0, 0.713)
  }
  b.add(bead, cream, 3.927, 5.116, 0, 0.54, 1.153, 0.652)
  b.box(cream, 5.342, 6.151, 0, 3.711, 1.551, 1.576, 0.077)
  b.box(cream, 5.067, 4.819, 0, 3.062, 0.378, 1.213, 0.046, 0, 0, -0.147)
  b.add(bead, ink, 4.537, 6.166, 0.742, 0.423, 0.464, 0.174)
  b.add(bead, ink, 6.68, 5.919, 0.763, 0.197, 0.23, 0.111)
  for (let k = 0; k < 5; k++)
    b.add(shape.cone, cream, 4.894 + k * 0.482, 5.173, 0.482, 0.231, 0.563, 0.193, 0.017, pi)
}

function museum(group: T.Group) {
  const b = new Batch()
  b.box(0x29264b, 0, -0.319, 0, 46, 0.508, 44)
  for (const [x, z, yaw] of walls) {
    b.setFrame(x, 0, z, yaw)
    b.box(0x453064, 0, 7, 0, 46.29, 15, 0.627)
    b.box(0x1f3057, 0, 1.052, 0.297, 46, 2.216, 0.293)
    for (const y of [0.375, 2.216, 9.675, 10.157]) b.box(gold, 0, y, 0.415, 46, 0.194, 0.528)
    for (let k = -3; k <= 3; k++) {
      if (!k) continue
      const cx = k * 6.04
      b.box(0xeacb9a, cx, 4.937, 0.764, 1.072, 10.069, 0.988, 0.054)
      for (const h of [0.508, 9.54]) {
        b.box(cream, cx, h, 0.798, 1.619, 0.86, 1.484, 0.043)
        b.box(gold, cx, h < 1 ? 1.112 : 8.937, 0.809, 1.211, 0.243, 1.252)
      }
      if (Math.abs(k) === 1) continue
      const px = cx - 3 * Math.sign(k)
      b.box(gold, px, 5.831, 0.517, 3.827, 5.608, 0.408, 0.058)
      b.box(ink, px, 5.831, 0.717, 3.442, 5.197, 0.148)
      b.box(k % 2 ? 0x216989 : 0xbb4872, px, 5.831, 0.776, 3.217, 4.958, 0.169)
      b.add(bead, k % 2 ? gold : 0x61f7eb, px, 6.264, 0.925, 1.339, 1.67, 0.102)
      b.box(0x333657, px, 5.769, 1, 2, 1.529, 0.183, 0.063, 0, 0, k * 0.064)
      for (const q of sides)
        b.add(bead, ice, px + q * 0.434, 5.871 + q * k * 0.031, 1.106, 0.163, 0.346, 0.111)
      b.box(cream, px, 4.501, 1.081, 1.612, 0.317, 0.151)
    }
    fossil(b.setFrame(x * 0.934, 0, z * 0.934, yaw))
    const side = x === 0 ? 10.311 : 12.343
    b.setFrame(Math.sign(x) * side, 0, Math.sign(z) * side, yaw)
    for (const [center, length] of stretches(x !== 0)) {
      const count = Math.round(length / 2.8)
      const gap = length / count
      for (let j = 0; j <= count; j++) {
        const u = center - length / 2 + j * gap
        b.add(tube, gold, u, 0.434, 0, 0.081, 1.005, 0.081)
        b.add(bead, gold, u, 0.931, 0, 0.144, 0.141, 0.146)
        if (j !== count)
          for (const s of sides)
            b.box(
              0xc52759,
              u + gap * (0.5 + 0.25 * s),
              0.592,
              0,
              gap * 0.516,
              0.159,
              0.143,
              0,
              0,
              0,
              s * 0.243,
            )
      }
    }
    // Gilt steps lead to each exhibit beyond the velvet ropes.
    for (let j = 0; j < 3; j++) {
      const w = 17.734 - 0.758 * j
      b.box(0x4e325e, 0, j * 0.131, -6.418 - j * 0.62, w, 0.221, 0.796)
      b.box(0xf4b940, 0, j * 0.131 + 0.073, -6.053 - j * 0.62, w, 0.052, 0.094)
    }
    b.box(0x79244c, 0, -0.043, -3.018, 6.83, 0.071, 5.937)
    for (const q of sides) {
      b.box(0xffaa72, q * 3.169, 0.003, -3.021, 0.08, 0.013, 5.938)
      for (let j = 0; j < 4; j++)
        b.box(0x583669, q * (6 + j * 3.2), -0.041, -3.097, 1.657, 0.065, 1.657, 0, 0, pi / 4)
    }
  }
  b.mesh(group, false)
  const beam = new Batch()
  for (const s of sides) {
    beam.box(0xff2b38, 0.652 * s, 0.075, 0, 0.1, 0.015, 19.372)
    beam.box(cream, 0.578 * s, 0.08, 0, 0.046, 0.016, 19.372)
    beam.box(ink, 0, 0.192, 9.623 * s, 1.464, 0.386, 0.232, 0.034)
    beam.box(red, 0, 0.24, 9.491 * s, 1.231, 0.144, 0.056)
  }
  for (let j = -9; j <= 9; j++)
    beam.box(0xff6349, 0, 0.074, j, 1.172, 0.016, 0.201, 0, 0, -0.316)
  const light = beam.mesh(group, false, flat)
  const sheet = new Batch()
    .box(red, 0, 0.062, 0, 1.396, 0.011, 19.034)
    .box(0xff4945, 0, 0.893, 0, 0.034, 1.719, 19.034)
    .mesh(
      group,
      false,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        toneMapped: false,
      }),
    )
  return (_t: number, e: Effect) => {
    light.visible = sheet.visible = e.beam !== null
    light.position.x = sheet.position.x = e.beam ?? 0
  }
}

function disco(group: T.Group, copies: Copies) {
  const b = new Batch(),
    neon = new Batch()
  const panels = Array.from({ length: 2 }, () => new Batch())
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 10; j++) {
      const k = Math.floor(Math.hypot(i - 5.5, j - 4.5)) % 2
      panels[k].box(
        [0x633cbe, 0x2760a1, 0xbc428c, 0x6640d0][(i + j * 5) % 4],
        i * 2 - 11,
        0.003,
        j * 2 - 9,
        1.837,
        0.004,
        1.837,
      )
    }
  const tiles = panels.map((p) => p.mesh(group, false))
  b.box(0x8b4b83, 0, -0.36, 0, 46, 0.595, 44)
  const glitter = new Batch()
  for (let i = 0; i < 10; i++) {
    const a = (pi * (i + 0.5)) / 10
    const r = 1.751 * Math.sin(a),
      y = 1.751 * Math.cos(a)
    const count = Math.round(21 * Math.sin(a))
    for (let j = 0; j < count; j++) {
      const turn = (j * tau) / count
      glitter.setFrame(Math.sin(turn) * r, y, Math.cos(turn) * r, turn, a - half)
      glitter.box(
        [cream, ice, 0x9788f1, 0xf479d5, 0x3d9bff][(i + j * 3) % 5],
        0,
        0,
        0,
        0.494,
        0.529,
        0.147,
      )
    }
  }
  glitter.setFrame().add(shape.ball, ink, 0, 0, 0, 1.745, 1.745, 1.745)
  const mirror = copies.part(glitter, 2)
  const bars = copies.part(
    new Batch()
      .box(ice, 0, 0.5, 0, 0.46, 1, 0.326)
      .box(candy, 0, 1.056, 0, 0.46, 0.074, 0.326),
    42,
  )
  for (const [x, z, yaw] of walls) {
    b.setFrame(x, 0, z, yaw)
    neon.setFrame(x, 0, z, yaw)
    b.box(0x341f68, 0, 6, 0, 46, 13, 0.629)
    b.box(grape, 0, 1.216, 0.26, 46, 2.618, 0.314)
    for (const h of [2.537, 2.89, 9.232])
      neon.box(h === 2.89 ? candy : ice, 0, h, 0.465, 46, 0.132, 0.149)
    for (const q of sides) {
      for (let k = 0; k < 5; k++)
        b.box(
          k % 2 ? grape : 0xbe4878,
          q * 13.748,
          0.386 * k,
          4.76 - k * 0.893,
          11,
          0.749,
          1.037,
          0.041,
        )
      for (let k = 0; k < 6; k++) {
        const u = q * (9.29 + 1.793 * k)
        b.box(k % 2 ? blue : 0x2488ad, u, 4.893, 0.972, 1.751, 4.672, 0.967, 0.042)
        b.box(gold, u - 0.494, 4.704, 1.533, 0.258, 0.546, 0.193, 0.03)
        for (const h of [5.879, 6.224, 6.569]) b.box(ink, u, h, 1.474, 1.033, 0.144, 0.133)
      }
      b.box(ink, q * 5.661, 2.617, 1.027, 2.689, 5.376, 1.921, 0.058)
      for (const h of [1.324, 3.852]) {
        b.cyl(candy, q * 5.661, h, 2.029, 1.134, 0.258, 0, half)
        b.cyl(grape, q * 5.661, h, 2.169, 0.955, 0.122, 0, half)
        b.cyl(ink, q * 5.661, h, 2.238, 0.553, 0.116, 0, half)
        b.add(bead, blue, q * 5.661, h, 2.419, 0.324, 0.324, 0.216)
      }
    }
    if (x) {
      b.box(cream, 0, 5.371, 1.18, 6.413, 4.18, 0.581, 0.091)
      b.box(red, 0, 5.205, 1.437, 3.291, 2.316, 0.172)
      b.box(cream, 0, 5.205, 1.524, 2.907, 1.962, 0.121)
      b.add(loop, red, 0, 4.253, 2.647, 1.037, 1.063, 0.59, 0.052, half)
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12
        b.add(
          tube,
          cream,
          0.867 * Math.sin(a),
          3.474,
          2.647 + 0.867 * Math.cos(a),
          0.046,
          1.491,
          0.048,
          0,
          0,
          a,
          0.214,
        )
      }
    } else {
      b.box(ink, 0, 2.003, 0.68, 8.332, 4.018, 1.189, 0.058)
      b.box(ice, 0, 9.313, 1.831, 0.089, 4.94, 0.094)
    }
    const side = x === 0 ? 10.311 : 12.343
    b.setFrame(Math.sign(x) * side, 0, Math.sign(z) * side, yaw)
    neon.setFrame(Math.sign(x) * side, 0, Math.sign(z) * side, yaw)
    for (const [center, length] of stretches(x !== 0)) {
      b.box(ink, center, 0.077, 0, length, 0.241, 0.398)
      neon.box(candy, center, 0.204, 0, length, 0.056, 0.331)
      const n = Math.ceil(length / 0.758)
      for (let j = 0; j < n; j++)
        neon.box(
          j % 2 ? ice : cream,
          center + length * ((j + 0.5) / n - 0.5),
          0.074,
          0.203,
          0.346,
          0.055,
          0.028,
        )
    }
    for (let j = -5; j <= 5; j++)
      b.box(0xc37498, j * 3.476, -0.047, -3.647, 0.061, 0.061, 6.54)
    b.box(0xe9b5c1, 0, -0.02, -3.177, 14.656, 0.028, 0.155)
    for (const q of sides) {
      b.box(0xe9b5c1, q * 7.267, -0.026, -3.899, 0.13, 0.03, 7.222)
      for (let j = -4; j <= 4; j++) {
        const a = (j * pi) / 9
        b.box(
          0xe9b5c1,
          q * (3.931 + 1.729 * Math.sin(a)),
          -0.012,
          -3.153 - 1.73 * Math.cos(a),
          0.643,
          0.027,
          0.154,
          0,
          0,
          -q * a,
        )
      }
    }
    b.setFrame(x, 0, z, yaw)
    for (let j = -12; j <= 12; j++) {
      const h = 7.401 + Math.abs(j) * 0.291
      b.box(cream, j * 1.719, h, 1.414, 1.771, 0.065, 0.06, 0, 0, 0, 0.166 * Math.sign(j))
      b.add(
        shape.prism,
        [gold, candy, ice][(12 + j) % 3],
        j * 1.719,
        h - 0.644,
        1.409,
        1.016,
        0.104,
        0.997,
        0,
        half,
        0,
        0,
      )
    }
  }
  b.mesh(group, false)
  const strips = neon.mesh(group, false, flat)
  const flashlight = new T.Mesh(
    new T.CircleGeometry(2.8, 48),
    new T.MeshBasicMaterial({
      color: 0x84dcff,
      opacity: 0.209,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  flashlight.rotation.x = -half
  group.add(flashlight)
  return (t: number, e: Effect, me: Player) => {
    flashlight.visible = e.dark
    flashlight.position.set(me.x, 0.061, me.z)
    strips.visible = !e.dark
    tiles.forEach((m, i) => (m.visible = !e.dark && i === Number(e.beat >= 0.4)))
    for (const q of sides) {
      mirror(0, 5.323, q * 20.169, t * 1.429)
      if (!e.dark)
        for (let k = -6; k <= 6; k++) {
          const h = 0.764 + 1.189 * (1 - e.beat) + 0.653 * Math.cos(k * 1.073 + t * 5.1)
          bars(k * 0.604, 0.31, q * 20.518, 0, 1, h)
        }
    }
  }
}

export function arenas(scene: T.Scene) {
  const copies = new Copies(scene)
  const { numbers, highlight } = pads(scene, copies)
  const places = [wedding, museum, disco].map((build, i) => {
    const group = new T.Group()
    scene.add(group)
    const pieces = floor(group, i)
    return { group, pieces, update: build(group, copies) }
  })
  const sky = new T.Color()
  const fog = new T.Fog(0xffffff, 18, 72)
  scene.background = sky
  scene.fog = fog
  const sun = scene.children.find((o) => o instanceof T.DirectionalLight)
  const hemi = scene.children.find((o) => o instanceof T.HemisphereLight)
  const project = scene.onBeforeRender
  const forward = new T.Vector3()
  const center = new T.Vector3()
  scene.onBeforeRender = function (...args) {
    project.apply(this, args)
    const camera = args[2]
    const reach = camera.userData.reach || 8.4
    camera.getWorldDirection(forward)
    const yaw = reach > 20 ? 0 : Math.atan2(-forward.x, -forward.z)
    for (const num of numbers) {
      num.rotation.y = yaw
      num.updateMatrixWorld()
    }
    // Hide only the sculpture between a close follower camera and its suit.
    for (const place of places)
      if (place.group.visible)
        for (const piece of place.pieces) {
          center.copy(piece.position)
          center.y += 0.893
          piece.visible = reach > 20 || center.distanceTo(camera.position) > reach + 0.49
        }
  }

  const flags = new Batch()
  for (const s of sides)
    flags.box(cream, 0.224 * s, 0, 0, 0.57, 0.024, 0.182, 0, 0, -s * 0.676)
  const arrow = copies.part(flags, 12)
  return (t: number, s: State, me: Player) => {
    const d = s.data as Match,
      id = d.arena
    const live = d.stage === 'party'
    const e = live
      ? effects(d)
      : { dark: false, beam: null, toast: false, mob: false, beat: 0.5 }
    sky.setHex([0x9aeeee, 0x584772, e.dark ? 0x170939 : 0x5e328d][id])
    fog.color.copy(sky)
    fog.near = live ? 19 : 34
    fog.far = e.dark ? 46 : 72
    if (sun) {
      sun.color.setHex([0xffebcf, 0xffedc9, 0xffbff3][id])
      sun.intensity = e.dark ? 0.286 : 1.9
    }
    if (hemi) {
      hemi.color.setHex([0xe4faff, 0xc1ecff, 0x8ad6ff][id])
      hemi.groundColor.setHex([0xffb484, 0xe7a1ad, 0xfd89e4][id])
      hemi.intensity = e.dark ? 0.457 : 1.15
    }
    copies.begin()
    for (const [i, place] of places.entries()) {
      place.group.visible = i === id
      if (place.group.visible) place.update(t, e, me)
    }
    const crew = d.crew[me.id]
    if (live && crew && !crew.out)
      for (const j of crew.jobs)
        if (!crew.done.includes(j)) {
          const { x, z } = stations(id)[j]
          highlight(x, 0.041, z, t * 0.864)
        }
    if (e.mob)
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12
        const r = 5.16 - e.beat * 1.587
        arrow(Math.sin(a) * r, 0.069, Math.cos(a) * r, a)
      }
    copies.end()
  }
}
