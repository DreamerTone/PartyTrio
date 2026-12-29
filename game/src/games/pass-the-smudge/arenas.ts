import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { State } from '../../kit/types'
import { easel, type Match } from './rules'

const gold = 0xffbf29,
  peach = 0xff8a47,
  cream = 0xfff0c8,
  dark = 0x492344,
  brass = 0xbb6136
const red = 0xf74855,
  mint = 0x13cba0,
  blue = 0x2997ff,
  rose = 0xff65b2
const swatches = [red, mint, blue, gold, rose]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const sides = [-1, 1]
const tin = new T.CylinderGeometry(1, 1, 1, 8)
const bead = new T.SphereGeometry(1, 4, 2)

function jar(b: Batch, x: number, y: number, z: number, tint: number) {
  b.add(tin, cream, x, y + 0.149, z, 0.161, 0.29, 0.161, 0.016)
  b.add(tin, tint, x, y + 0.161, z, 0.164, 0.143, 0.164)
  b.add(tin, ink, x, y + 0.293, z, 0.173, 0.043, 0.173)
  b.add(tin, tint, x, y + 0.318, z, 0.135, 0.016, 0.135)
}

function frame(scene: T.Scene, seat: number) {
  const group = new T.Group(),
    trim = new Batch(),
    timber = new Batch(),
    props = new Batch(),
    museum = new Batch()
  const { x, z } = easel(seat)
  group.position.set(x, 0, z)
  scene.add(group)
  const tint = swatches[seat]
  // Canvas face is at local z=.10. The backing extends uninterrupted behind it,
  // with a narrow inlaid lip around the 4.4 by 3.3 sheet.
  timber.box(0x87412a, 0, 2.45, -0.064, 4.895, 3.791, 0.234, 0.036)
  timber.box(gold, 0, 2.45, 0.064, 4.547, 3.442, 0.027)
  timber.box(ink, 0, 2.45, 0.079, 4.468, 3.372, 0.021)
  for (const q of sides) {
    timber.box(
      0xc66b39,
      q * 1.574,
      0.453,
      -0.122,
      0.287,
      1.015,
      0.295,
      0.028,
      0,
      0,
      q * 0.226,
    )
    timber.box(0x793e32, q * 1.65, 0.083, -0.112, 0.436, 0.112, 0.477, 0.027)
    trim.box(0xe69145, q * 2.369, 2.45, 0.061, 0.146, 3.79, 0.167, 0.017)
    trim.box(
      0xffaf58,
      0,
      2.45 + q * 1.811,
      q > 0 ? -0.016 : 0.064,
      4.65,
      0.14,
      0.161,
      0.016,
    )
    for (const r of sides) {
      trim.box(
        tint,
        2.333 * q,
        2.45 + r * 1.768,
        0.135,
        0.218,
        0.226,
        0.071,
        0.015,
      )
      trim.add(
        bead,
        cream,
        2.333 * q,
        2.45 + r * 1.768,
        0.18,
        0.069,
        0.069,
        0.023,
      )
    }
    // A gilded rail and silk corners replace the paint-stained wood for the show.
    museum.box(gold, q * 2.361, 2.45, 0.067, 0.162, 3.794, 0.159, 0.017)
    museum.box(
      gold,
      0,
      2.45 + q * 1.809,
      q > 0 ? -0.024 : 0.065,
      4.642,
      0.153,
      0.175,
      0.017,
    )
    museum.box(cream, q * 2.364, 2.45, 0.154, 0.062, 3.508, 0.047)
    museum.box(
      cream,
      0,
      2.45 + q * 1.815,
      q > 0 ? 0.064 : 0.164,
      4.47,
      0.064,
      0.048,
    )
    for (const r of sides) {
      museum.box(
        peach,
        q * 2.354,
        2.45 + r * 1.808,
        0.163,
        0.268,
        0.28,
        0.078,
        0.012,
        0,
        0,
        0.785,
      )
      museum.add(
        bead,
        gold,
        q * 2.354,
        2.45 + r * 1.808,
        0.225,
        0.129,
        0.131,
        0.056,
      )
      for (let i = 1; i <= 4; i++)
        museum.add(
          bead,
          gold,
          q * 2.357,
          2.45 + i * 0.356 * r,
          0.192,
          0.067,
          0.068,
          0.05,
        )
    }
  }
  timber.box(0x87412a, 0, 0.299, -0.167, 3.214, 0.181, 0.148, 0.014)
  timber.box(0xb45d33, 0, 0.54, 0.126, 5.14, 0.163, 0.559, 0.025)
  timber.box(0xffbf73, 0, 0.604, 0.144, 5.045, 0.048, 0.503)
  timber.box(tint, 0, 0.457, 0.419, 1.113, 0.16, 0.048, 0.014)
  for (let i = -2; i <= 2; i++)
    props.add(
      tin,
      swatches[i + 2],
      i * 0.298,
      0.644,
      0.277,
      0.108,
      0.026,
      0.092,
    )
  // Pigment pots and a pair of splayed brushes sit on the floor beside the legs.
  jar(props, -2.126, 0, 0.353, gold)
  jar(props, -2.494, 0, 0.28, tint)
  props.add(tin, blue, 2.616, 0.22, 0.19, 0.197, 0.427, 0.197, 0.019)
  props.add(tin, gold, 2.616, 0.33, 0.19, 0.201, 0.069, 0.201)
  props.add(tin, ink, 2.616, 0.442, 0.19, 0.167, 0.027, 0.167)
  for (const q of sides) {
    const a = q * 0.222,
      h = q < 0 ? 0.964 : 1.11
    props.box(
      0xffcf76,
      2.616 + q * 0.109,
      h * 0.552,
      0.19,
      0.068,
      h * 0.842,
      0.079,
      0.012,
      0,
      0,
      -a,
    )
    props.add(
      tin,
      cream,
      2.616 + q * 0.202,
      h - 0.048,
      0.19,
      0.064,
      0.157,
      0.067,
      0,
      0,
      0,
      -a,
    )
    props.add(
      shape.cone,
      q === 1 ? tint : gold,
      2.616 + q * 0.244,
      h + 0.119,
      0.19,
      0.093,
      0.217,
      0.09,
      0,
      0,
      0,
      -a,
    )
  }
  timber.mesh(group)
  const painted = trim.mesh(group, false),
    paint = props.mesh(group, false),
    gilded = museum.mesh(group, false)
  return (available: boolean, gallery: boolean) => {
    group.visible = available
    painted.visible = paint.visible = !gallery
    gilded.visible = gallery
  }
}

function paintSpots(b: Batch) {
  for (let i = 0; i < 18; i++) {
    const x = Math.sin(i * 7.31) * 8.541,
      z = 0.83 + Math.cos(3.92 * i) * 2.349
    const tint = swatches[i % 5]
    b.add(
      tin,
      tint,
      x,
      0.008,
      z,
      0.107 + (i % 4) * 0.069,
      0.014,
      0.149 + (i % 3) * 0.058,
      0,
      0,
      i,
    )
    for (const q of sides)
      b.add(tin, tint, x + q * 0.31, 0.009, z + 0.197 * q, 0.063, 0.012, 0.052)
  }
}

function canal(group: T.Group) {
  const tile = new Batch(),
    city = new Batch(),
    water = new Batch(),
    boats = new Batch()
  tile.box(0xb45e40, 0, -0.442, 1.23, 20.56, 0.734, 11.818)
  for (let i = -8; i < 8; i++)
    for (let j = -3; j < 5; j++) {
      const x = i * 1.25 + 0.625,
        z = j * 1.4 + 0.701
      tile.box(
        [0xffcf8c, 0xffbe6f, 0xffcc82][(i + j * 4 + 21) % 3],
        x,
        -0.064,
        z,
        1.227,
        0.125,
        1.377,
      )
      if (j === -1 || j === 4)
        tile.box(0xf38d4f, x, 0.009, z, 0.338, 0.015, 0.338, 0, 0, 0.786)
    }
  for (const q of sides) {
    tile.box(0xe47446, q * 9.659, 0.016, 1.29, 0.404, 0.034, 11.44)
    tile.box(cream, q * 9.36, 0.012, 1.29, 0.119, 0.031, 11.44)
  }
  paintSpots(tile)
  tile.mesh(group, false)
  water.box(0x19cace, 0, -1.211, -7, 105, 0.28, 98)
  for (let j = 0; j < 102; j++) {
    const x = 29 * Math.cos(j * 3.681),
      z = -5.663 - (j % 12) * 0.818
    water.box(
      j % 2 ? 0x6ce9e4 : 0xf2fcd7,
      x,
      -1.049,
      z,
      1 + (j % 4) * 0.543,
      0.031,
      0.082,
    )
  }
  const ripple = water.mesh(group, false, flat)
  // The opposite bank is a row of brightly painted narrow houses.
  city.box(0xeb9d72, 0, -0.604, -18.1, 94, 1.486, 7.11)
  city.box(cream, 0, 0.195, -14.67, 94, 0.239, 0.618)
  for (let i = -7; i <= 7; i++) {
    const x = i * 5.844,
      h = 4.685 + ((i * 7 + 65) % 5) * 0.714
    const face = [0xf78372, 0x69d2ce, 0xffc040, 0x809ced, 0xff9557][
      (i + 10) % 5
    ]
    city.box(face, x, h * 0.5, -18.623, 5.643, h, 5.155)
    for (const q of sides)
      city.box(
        0xe04d42,
        x + q * 1.487,
        h + 0.268,
        -18.633,
        3.23,
        0.306,
        5.78,
        0,
        0,
        0,
        -q * 0.312,
      )
    city.box(cream, x, h - 0.176, -15.98, 5.649, 0.19, 0.241)
    for (const j of [-1, 0, 1]) {
      const w = x + j * 1.583
      city.box(cream, w, h - 1.657, -15.944, 1.17, 1.77, 0.198)
      city.box(0x256195, w, h - 1.673, -15.829, 0.88, 1.491, 0.089)
      city.box(cream, w, h - 1.491, -15.761, 0.942, 0.089, 0.049)
      city.box(cream, w, h - 2.518, -15.699, 1.288, 0.143, 0.419)
    }
    city.box(0x6564a7, x, 1.223, -15.917, 3.784, 2.037, 0.393)
    for (let j = -3; j <= 3; j++)
      city.box(
        j % 2 ? red : cream,
        x + j * 0.619,
        2.493,
        -15.483,
        0.625,
        0.248,
        1.494,
        0,
        0.266,
      )
  }
  for (const q of sides)
    for (let i = 0; i < 3; i++) {
      const x = q * (10.63 + i * 3.07),
        z = -6.17 - i * 1.23
      city.cyl(red, x, 0.861, z, 0.291, 4.153, 0.024)
      for (let j = 0; j < 4; j++) city.cyl(cream, x, j - 0.496, z, 0.302, 0.442)
      city.add(shape.cone, gold, x, 3.297, z, 0.436, 0.888, 0.431)
    }
  city.mesh(group, false)
  for (const q of sides) {
    boats.setFrame(q * 7.687, -0.76, -10.228 - q * 0.742)
    boats.add(shape.ball, ink, 0, 0, 0, 3.341, 0.621, 0.927)
    boats.add(shape.ball, red, 0, 0.343, 0, 2.813, 0.329, 0.841)
    boats.box(gold, 0, 0.69, 0, 4.619, 0.236, 1.29)
    for (const s of sides)
      boats.box(
        ink,
        s * 2.93,
        0.412,
        0,
        0.208,
        1.708,
        0.234,
        0,
        0,
        0,
        -s * 0.682,
      )
  }
  const gondolas = boats.mesh(group, false)
  return (t: number) => {
    ripple.position.x = 1.01 * Math.sin(t * 0.773)
    gondolas.position.set(
      5.2 * Math.sin(t * 0.296),
      0.088 * Math.cos(t * 1.59),
      0,
    )
  }
}

function workshop(group: T.Group) {
  const floor = new Batch(),
    loft = new Batch(),
    glow = new Batch()
  floor.box(0x26194d, 0, -0.241, 1.041, 26, 0.296, 14.324)
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 8; j++) {
      floor.box(
        (j + i) % 2 ? 0x7672b5 : 0x796eb1,
        i * 2,
        -0.085,
        j,
        1.953,
        0.167,
        0.98,
      )
      if (j % 2)
        floor.box(0x9689c3, i * 2 + 0.685, 0.006, j + 0.15, 0.32, 0.012, 0.035)
    }
  paintSpots(floor)
  floor.mesh(group, false)
  // A wall of tall loft windows, with rooftops and the moon outside.
  loft.box(0x36285a, 0, 3.624, -10.95, 52, 10.3, 0.383)
  loft.box(dark, 0, 0.713, -8.326, 50, 1.425, 4.956)
  loft.box(brass, 0, 1.44, -8.338, 50, 0.18, 4.992)
  for (let i = -4; i <= 4; i++) {
    const x = i * 5.236
    glow.box(0x2a3473, x, 4.864, -10.688, 4.684, 6.357, 0.106)
    for (let j = -1; j <= 1; j++) {
      const h = 1.876 + Math.cos(i * 19 + j) * 0.925
      const u = x + j * 1.49
      glow.box(0x141946, u, 1.652 + h * 0.5, -10.581, 1.47, h, 0.079)
      for (const q of sides)
        glow.box(0xffdd83, u + q * 0.42, 1.272 + h, -10.524, 0.26, 0.348, 0.061)
    }
    loft.box(0x17173d, x, 4.9, -10.476, 0.097, 6.55, 0.16)
    loft.box(0x17173d, x, 4.148, -10.475, 4.847, 0.136, 0.145)
    loft.box(0x553769, x, 7.363, -10.34, 5.309, 0.224, 0.461)
    loft.box(0x58376c, x, 1.763, -10.332, 5.304, 0.233, 0.468)
    for (let j = 0; j < 8; j++)
      glow.add(
        bead,
        0xdee8ff,
        x + Math.sin(j * 125 + i) * 1.986,
        5.37 + Math.cos(j * 78 + i) * 1.045,
        -10.556,
        0.045,
        0.05,
        0.022,
      )
  }
  glow.oval(0xfff9ba, -3.774, 5.565, -10.539, 0.912, 0.912, 0.063)
  glow.oval(0x2a3473, -3.392, 5.857, -10.496, 0.774, 0.79, 0.052)
  for (const s of sides) {
    loft.setFrame(s * 10.88, 0, -3.431, -s * 0.437)
    loft.box(0x5a306c, 0, 2.655, 0, 3.756, 5.239, 0.325)
    for (let j = 0; j < 4; j++) {
      const y = 0.897 + j * 1.175
      loft.box(brass, 0, y, 0.294, 3.794, 0.224, 0.863, 0.023)
      for (let k = 0; k < 5; k++) {
        if (k % 3)
          loft.box(
            swatches[(j + k) % 5],
            k * 0.581 - 1.177,
            y + 0.476,
            0.479,
            0.384,
            0.737,
            0.427,
            0.012,
            0,
            0,
            0.094 * (k % 2),
          )
        else jar(loft, k * 0.58 - 1.178, y + 0.11, 0.498, swatches[(j + k) % 5])
      }
    }
  }
  loft.setFrame()
  for (let i = 0; i < 4; i++) {
    const x = (i * 6 - 9) * 1.212
    loft.cyl(ink, x, 7.063, -5.623, 0.031, 4.932)
    loft.add(shape.cone, 0xf58a3f, x, 4.655, -5.623, 0.706, 0.831, 0.704, 0.024)
    glow.add(shape.ball, 0xffdf6a, x, 4.18, -5.624, 0.357, 0.349, 0.346)
  }
  loft.mesh(group, false)
  glow.mesh(group, false, flat)
  const fireflies = new Batch()
  for (let i = 0; i < 48; i++)
    fireflies.add(
      bead,
      0xffef9e,
      Math.sin(i * 2.41) * 9.954,
      1 + ((i * 8) % 19) * 0.246,
      -4 - (i % 6),
      0.049,
      0.061,
      0.045,
    )
  const motes = fireflies.mesh(group, false, flat)
  return (t: number) => {
    motes.position.set(
      Math.sin(t * 0.627) * 0.441,
      Math.sin(t * 0.809) * 0.36,
      0,
    )
  }
}

function gallery(group: T.Group) {
  const floor = new Batch(),
    walls = new Batch(),
    light = new Batch()
  floor.box(0x74384e, 0, -0.262, 1.533, 38, 0.357, 15.552)
  for (let j = -3; j <= 5; j++) {
    floor.box(
      j % 2 ? 0x794264 : 0x844562,
      0,
      -0.084,
      j * 1.494,
      31.235,
      0.161,
      1.478,
    )
  }
  floor.box(0xd62758, 0, 0.003, 1.583, 18.435, 0.021, 9.115)
  for (const s of sides) {
    floor.box(gold, 0, 0.024, 1.584 + 4.336 * s, 18.102, 0.012, 0.091)
    floor.box(gold, 8.992 * s, 0.023, 1.584, 0.091, 0.014, 8.665)
    for (let j = -8; j <= 8; j++) {
      floor.box(
        0xff9957,
        j,
        0.028,
        1.584 + s * 4.072,
        0.162,
        0.015,
        0.161,
        0,
        0,
        0.785,
      )
    }
  }
  for (let j = -2; j < 3; j++)
    for (let i = -5; i <= 5; i++)
      floor.box(
        0xe03b5f,
        i * 1.606,
        0.019,
        j * 1.44 + 1.583,
        0.443,
        0.008,
        0.444,
        0,
        0,
        0.785,
      )
  floor.mesh(group, false)
  walls.box(0x411746, 0, 5.086, -9.44, 50, 13, 0.783)
  // Velvet drapes, golden pilasters and tasseled lanterns.
  for (let i = -4; i <= 4; i++) {
    const x = i * 6
    for (let j = -2; j <= 2; j++)
      walls.cyl(
        j % 2 ? 0xaa2955 : 0x9f1d4d,
        x + j * 1.084,
        4.757,
        -8.677,
        0.768,
        10.874,
      )
    walls.cyl(0x672051, x - 3, 4.483, -7.579, 0.44, 10.241)
    for (const y of [0.388, 1.384, 6.416, 7.038])
      walls.cyl(gold, x - 3, y, -7.579, 0.538, 0.231)
    walls.box(brass, x, 1.25, -7.693, 5.361, 2.49, 0.256, 0.025)
    walls.box(gold, x, 2.477, -7.551, 5.61, 0.102, 0.254)
    for (const q of sides) {
      walls.add(
        shape.ball,
        0xdb3052,
        x + q * 1.418,
        7.931,
        -7.363,
        2.424,
        1.971,
        0.892,
        0.019,
        0,
        0,
        q * 0.731,
      )
      light.add(bead, gold, x + q * 1.219, 5.684, -7.018, 0.128, 0.214, 0.127)
    }
    const X = (x - 3) * 1.269
    if (Math.abs(X) > 12) continue
    walls.cyl(ink, X, 7.241, -6.665, 0.044, 6.018)
    walls.cyl(gold, X, 4.518, -6.667, 0.445, 0.173)
    walls.cyl(gold, X, 3.065, -6.667, 0.447, 0.156)
    walls.cyl(red, X, 2.663, -6.667, 0.097, 0.701)
    light.oval(
      i % 2 ? 0xff932e : 0xff5952,
      X,
      3.799,
      -6.661,
      0.573,
      0.843,
      0.576,
    )
    for (let j = -2; j <= 2; j++)
      light.cyl(
        0xffec8b,
        X,
        3.804 + j * 0.237,
        -6.661,
        0.59 - 0.026 * j * j,
        0.051,
      )
  }
  for (const s of sides) {
    // Return the velvet side walls behind the rope barriers.
    walls.setFrame(s * 13.6, 0, 0)
    walls.box(0x501444, 0, 4, 0, 0.55, 11, 22)
    walls.box(brass, -s * 0.44, 1.13, 0, 0.55, 2.32, 22)
    walls.box(gold, -s * 0.8, 2.35, 0, 0.15, 0.14, 22)
    for (let j = -7; j < 9; j++) {
      walls.cyl(
        j % 2 ? 0xb51e57 : 0x8c214c,
        -s * 0.1,
        5.6,
        j * 1.23,
        0.73,
        6.47,
      )
      if (j % 3 === 0) {
        walls.cyl(0x612040, -s * 0.66, 4.4, j * 1.23, 0.42, 9)
        for (const y of [0.32, 1.58, 5.96])
          walls.cyl(gold, -s * 0.66, y, j * 1.23, 0.51, 0.21)
      }
    }
    walls.setFrame(s * 9.72, 0, 0)
    for (let j = -1; j < 4; j++) {
      walls.cyl(gold, 0, 0.597, j * 1.9, 0.071, 1.178)
      walls.add(shape.ball, gold, 0, 1.207, j * 1.9, 0.167, 0.169, 0.165)
      walls.cyl(0xaa642a, 0, 0.094, j * 1.9, 0.32, 0.184)
      if (j < 3)
        for (const k of sides)
          walls.box(
            red,
            0,
            0.932,
            j * 1.9 + 0.95 + k * 0.459,
            0.119,
            0.117,
            1.021,
            0,
            -k * 0.426,
          )
    }
  }
  walls.mesh(group, false)
  light.mesh(group, false, flat)
  const motes = new Batch()
  for (let i = 0; i < 54; i++) {
    const x = Math.cos(i * 1.932) * 10.087,
      z = -3.918 - (i % 3)
    motes.add(
      bead,
      i % 2 ? cream : gold,
      x,
      0.52 + (i % 8) * 0.748,
      z,
      0.059,
      0.086,
      0.058,
    )
  }
  const dust = motes.mesh(group, false, flat)
  return (t: number) => {
    dust.position.set(
      Math.sin(t * 0.772) * 0.847,
      0.293 * Math.cos(t * 1.055),
      0,
    )
  }
}

export function arenas(scene: T.Scene) {
  const rooms = [canal, workshop, gallery].map((build) => {
    const group = new T.Group()
    scene.add(group)
    return { group, update: build(group) }
  })
  const easels = [0, 1, 2].map((seat) => frame(scene, seat))
  const fog = new T.Fog(0x8adfff, 19, 66)
  const background = new T.Color()
  scene.fog = fog
  scene.background = background
  const sun = scene.children.find(
    (child): child is T.DirectionalLight => child instanceof T.DirectionalLight,
  )
  return (t: number, s: State) => {
    const isGallery = (s.data as Match).stage === 'gallery'
    const arena = isGallery ? 2 : s.round === 2 ? 1 : 0
    for (const [index, room] of rooms.entries()) {
      room.group.visible = index === arena
      if (room.group.visible) room.update(t)
    }
    for (const [seat, draw] of easels.entries())
      draw(seat < s.players.length, isGallery)
    background.setHex([0x94e7ff, 0x1a1946, 0x401536][arena])
    fog.color.copy(background)
    if (sun) sun.color.setHex([0xffefbc, 0xe4eaff, 0xffd29d][arena])
  }
}
