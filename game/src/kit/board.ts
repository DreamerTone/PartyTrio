import * as T from 'three'
import { Batch, ink, shape, accents } from './art'
import { doors, open, trampoline, type State } from './types'

const pi = Math.PI,
  tau = 2 * pi,
  cream = 0xfff5d5,
  red = 0xff5153,
  gold = 0xffc22e,
  mint = 0x15d5ae
const colors = [
  red,
  mint,
  0x9c75ff,
  0x28b4ef,
  0xfd8437,
  0x3683ff,
  0xff84ac,
  gold,
]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const pick = (i: number) => colors[i % colors.length]

function sign(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = Math.round((512 * h) / w)
  const context = cv.getContext('2d')!
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      alphaTest: 0.4,
      toneMapped: false,
    }),
  )
  m.position.set(x, y, z)
  parent.add(m)
  return (
    draw: (c: CanvasRenderingContext2D, width: number, height: number) => void,
  ) => {
    const f = () => {
      draw(context, cv.width, cv.height)
      map.needsUpdate = true
    }
    f()
    if (!document.fonts.check('40px "Lilita One"'))
      void document.fonts.load('40px "Lilita One"').then(f)
  }
}

function shop(parent: T.Object3D, i: number) {
  const { name, x, z } = doors[i]
  const group = new T.Group()
  group.position.set(x, 0, z)
  group.rotation.y = i < 5 ? 0 : i < 10 ? pi * 0.5 : -pi * 0.5
  parent.add(group)
  const active = open.includes(name)
  const sundae = active && name === 'Meltdown'
  const b = new Batch(),
    tint = sundae ? 0xf93d7b : pick(i)
  const roof = i % 3 !== 0 || i === 3
  const height = 3.65 + ((i * 7) % 3) * 0.18
  // A broad front, striped canvas valance and a framed doorway.
  if (i !== 0) {
    b.box(tint, 0, 1.9, -2.5, 5.45, 3.42, 3.38, 0.046)
    b.box(cream, 0, 0.34, -0.815, 5.52, 0.342, 0.19, 0.025)
    for (const s of [-1, 1]) {
      b.box(cream, s * 1.985, 1.72, -0.774, 1.07, 1.725, 0.191, 0.039)
      b.box(0x366497, s * 1.985, 1.72, -0.656, 0.84, 1.487, 0.053)
      b.box(
        0x6ba9db,
        s * 1.985,
        1.43,
        -0.624,
        0.136,
        0.748,
        0.024,
        0,
        0,
        0,
        -0.694,
      )
      b.box(
        0x6ba9db,
        s * 1.85,
        1.33,
        -0.624,
        0.068,
        0.546,
        0.024,
        0,
        0,
        0,
        -0.694,
      )
      b.box(0xb5f3ff, s * 1.985, 1.95, -0.61, 0.84, 0.056, 0.044)
      b.box(tint, s * 1.985, 0.976, -0.565, 1.19, 0.186, 0.383, 0.028)
      if (i === 1 || sundae) {
        b.cyl(ink, s * 1.991, 0.405, -0.706, 0.469, 0.367, 0, pi / 2)
        b.cyl(0x8ab9ce, s * 1.991, 0.405, -0.502, 0.226, 0.056, 0, pi / 2)
      }
    }
    b.box(cream, 0, height, -2.48, 5.71, 0.37, 3.72, 0.044)
    if (roof) {
      for (let j = -4; j <= 4; j++) {
        const stripe = j % 2 ? cream : tint
        b.box(
          stripe,
          j * 0.637,
          height - 0.444,
          -0.683,
          0.638,
          0.22,
          1.36,
          0,
          0.307,
        )
        b.box(stripe, j * 0.637, height - 0.826, -0.066, 0.638, 0.213, 0.152)
      }
    }
    b.box(cream, 0, 1.54, -0.646, 2.497, 3.088, 0.276, 0.025)
    b.box(active ? 0x183966 : ink, 0, 1.446, -0.489, 2.139, 2.892, 0.111)
  } else {
    b.box(0xb96935, 0, -0.15, -6, 5.43, 0.275, 11.84, 0.03)
    for (const s of [-1, 1]) {
      b.cyl(red, s * 2.45, 2.26, -0.746, 0.204, 4.52, 0.034)
      for (let k = 0; k < 4; k++)
        b.cyl(cream, s * 2.45, 0.69 + k, -0.746, 0.213, 0.36)
      b.add(
        shape.ball,
        gold,
        s * 2.45,
        4.64,
        -0.746,
        0.327,
        0.327,
        0.327,
        0.028,
      )
      b.box(cream, s * 2.45, 0.796, -6.61, 0.242, 0.18, 11.77)
      for (let k = 0; k < 4; k++)
        b.cyl(0xb96935, s * 2.45, 0.391, -(k + 1) * 2.791, 0.18, 1.374)
    }
    b.box(red, 0, 3.42, -0.638, 5.34, 0.51, 0.422, 0.04)
    // Giant golden fries in a striped carton above the pier.
    for (let j = -2; j <= 2; j++)
      b.box(
        gold,
        j * 0.257,
        5.82,
        -0.624,
        0.225,
        1.351 - 0.145 * Math.abs(j),
        0.244,
        0.029,
        0,
        0,
        -0.145 * j,
      )
    b.box(red, 0, 5.22, -0.597, 1.62, 1, 0.741, 0.04)
    b.add(shape.ball, cream, 0, 5.33, -0.235, 0.286, 0.26, 0.071)
  }
  if (i === 1) {
    b.oval(0xffae34, 0, 5.385, -1.876, 1.406, 0.543, 1.126, 0.039)
    b.oval(mint, 0, 5.101, -1.876, 1.512, 0.116, 1.18)
    b.oval(0x844136, 0, 4.89, -1.876, 1.39, 0.223, 1.19)
    b.oval(0xffae34, 0, 4.69, -1.876, 1.36, 0.201, 1.058)
  }
  if (i === 2)
    for (let j = -2; j <= 2; j++) {
      b.cyl(
        pick(j + 4),
        j * 0.561,
        5.012,
        -1.923,
        0.185,
        1.73,
        0,
        0,
        -j * 0.256,
      )
      b.add(
        shape.cone,
        cream,
        j * 0.807,
        5.951 - Math.abs(j) * 0.062,
        -1.923,
        0.209,
        0.525,
        0.209,
        0,
        0,
        0,
        -j * 0.256,
      )
    }
  if (i === 3) {
    b.oval(0x31b8fd, -0.21, 4.98, -1.41, 1.25, 0.674, 0.578, 0.049)
    b.oval(cream, -0.776, 5.146, -0.938, 0.243, 0.259, 0.179, 0.021)
    b.oval(ink, -0.82, 5.152, -0.779, 0.096, 0.112, 0.096)
    b.box(
      0x31b8fd,
      1.079,
      4.98,
      -1.41,
      0.929,
      0.929,
      0.285,
      0.026,
      0,
      0,
      pi / 4,
    )
  }
  if (active && name === 'Petty Gods') {
    b.setFrame(0.05, height + 1.411, -1.412, 0, 0, 0.387)
    b.add(shape.sphere, 0x45acf1, 0, 0, 0, 1.383, 1.362, 1.362, 0.049)
    b.add(
      shape.ball,
      0x82cf46,
      -0.636,
      0.444,
      0.873,
      0.715,
      0.501,
      0.421,
      0.029,
      0,
      -0.511,
      -0.576,
    )
    b.add(
      shape.ball,
      0x54d475,
      0.594,
      -0.253,
      1.025,
      0.567,
      0.672,
      0.384,
      0.028,
      0,
      0.689,
      0.67,
    )
    b.add(
      new T.TorusGeometry(2.063, 0.16, 6, 24),
      gold,
      0,
      0,
      0,
      1,
      1,
      1,
      0.039,
      1.297,
    )
    b.setFrame()
    for (const sign of [-1, 1])
      b.add(
        new T.OctahedronGeometry(1),
        cream,
        sign * 1.375,
        height + 2.609,
        -0.907,
        0.216,
        0.371,
        0.218,
        0.03,
      )
  }
  if (active && name === 'Inside Job') {
    b.setFrame(-0.06, height + 1.63, -1.532, 0, 0, 0.61)
    b.box(gold, -0.59, 0, 0, 3.34, 0.442, 0.46, 0.04)
    for (const x of [-2.03, -1.311])
      b.box(gold, x, -0.38, 0, 0.382, 0.838, 0.449, 0.04)
    b.add(
      new T.TorusGeometry(0.844, 0.284, 7, 14),
      gold,
      1.631,
      0,
      0,
      1,
      1,
      1,
      0.05,
    )
    b.box(cream, 1.631, 0.85, 0.275, 0.348, 0.104, 0.066)
    b.box(cream, 1.631, 0.85, 0.275, 0.093, 0.38, 0.064)
    b.setFrame()
  }
  if (active && name === 'Deep Trouble') {
    b.setFrame(-0.43, height + 1.426, -1.48, 0, 0, -0.61)
    b.box(0x974831, 0, 0, 0, 0.343, 3.276, 0.289, 0.037)
    b.box(0xb2deff, 0, 1.34, 0, 2.217, 0.641, 0.425, 0.04)
    for (const side of [-1, 1])
      b.add(
        shape.cone,
        0x8dbde5,
        side * 1.192,
        1.061,
        0,
        0.344,
        1.332,
        0.32,
        0.039,
        0,
        0,
        -side * 2.104,
      )
    b.box(gold, 0, 1.299, 0, 0.551, 0.796, 0.628, 0.046)
    b.setFrame()
    b.add(
      new T.OctahedronGeometry(1),
      0x22ffe1,
      -1.154,
      height + 1.285,
      -1.242,
      0.919,
      1.317,
      0.823,
      0.06,
      0.19,
      0.174,
      0.25,
    )
  } else if (active && name === 'Side Hustle') {
    b.setFrame(-0.79, height + 1.75, -1.36, 0, 0, 0.296)
    b.box(0xd37b41, 0, -0.93, 0, 0.28, 1.75, 0.181, 0.031)
    b.box(0xff4483, 0, 0.074, 0, 1.17, 1.602, 0.493, 0.05)
    for (const k of [-1, 1])
      b.box(0xbe1956, k * 0.239, 0.105, 0.25, 0.145, 0.942, 0.054)
    b.setFrame(0.753, height + 1.368, -1.41, 0, 0, -0.343)
    b.box(0xb45222, 0, 0, 0, 1.918, 1.861, 0.344, 0.042)
    for (let k = -1; k <= 1; k++) {
      b.box(gold, k * 0.602, 0, 0.198, 0.166, 1.882, 0.104)
      b.box(gold, 0, k * 0.602, 0.203, 1.911, 0.166, 0.13)
    }
    b.box(cream, 0.132, 0.074, 0.282, 0.543, 0.534, 0.132, 0.023, 0, 0, 0.512)
    b.setFrame()
  } else if (sundae) {
    // Match the truck's three flavours and cherry, even at plaza distance.
    const base = height + 0.185
    b.cyl(0xf9a243, 0, base + 0.32, -1.71, 1.2, 0.642, 0.048)
    b.cyl(gold, 0, base + 0.644, -1.71, 1.32, 0.213, 0.041)
    for (const side of [-1, 1])
      b.add(
        shape.ball,
        side < 0 ? mint : cream,
        side * 0.58,
        base + 1.015,
        -1.66,
        0.738,
        0.672,
        0.702,
        0.048,
      )
    b.add(
      shape.ball,
      0xff7ea5,
      0,
      base + 1.783,
      -1.71,
      0.811,
      0.714,
      0.78,
      0.048,
    )
    b.add(
      shape.ball,
      0xe81843,
      0,
      base + 2.55,
      -1.71,
      0.247,
      0.237,
      0.234,
      0.033,
    )
    b.cyl(0x5a4925, 0.082, base + 2.844, -1.71, 0.043, 0.346, 0, 0, -0.44)
  } else if (active && name === 'Spin Cycle') {
    // A foaming washer, with a striped sock escaping through the porthole.
    b.setFrame(0, height + 1.48, -1.71, 0, 0, -0.09)
    b.box(cream, 0, 0, 0, 2.95, 2.86, 1.77, 0.056)
    b.box(0x25b3da, 0, 1.107, 0.918, 2.84, 0.51, 0.099, 0.026)
    b.cyl(ink, -0.89, 1.11, 0.985, 0.171, 0.17, 0, pi / 2)
    b.box(gold, 0.67, 1.11, 0.983, 0.934, 0.177, 0.096, 0.035)
    b.cyl(0x72e7f2, 0, -0.163, 1.008, 1.019, 0.299, 0.05, pi / 2)
    b.cyl(0x30307b, 0, -0.163, 1.173, 0.789, 0.117, 0, pi / 2)
    for (let n = 0; n < 6; n++) {
      b.add(
        shape.ball,
        n % 2 ? 0xa0f2ff : cream,
        0.53 * Math.sin(n),
        -0.42 + 0.12 * Math.cos(1.7 * n),
        1.273,
        0.272,
        0.225,
        0.201,
        0.022,
      )
    }
    b.box(red, 0.09, -0.677, 1.355, 0.591, 1.451, 0.386, 0.038, 0, 0, -0.16)
    for (const i of [0, 1])
      b.box(
        cream,
        0.168 - i * 0.048,
        -0.168 - i * 0.273,
        1.364,
        0.597,
        0.138,
        0.405,
        0,
        0,
        0,
        -0.16,
      )
    b.add(shape.ball, red, -0.336, -1.294, 1.361, 0.561, 0.35, 0.239, 0.034)
    b.add(shape.ball, gold, -0.688, -1.312, 1.365, 0.282, 0.325, 0.246, 0.029)
    b.setFrame()
  } else if (i >= 4) {
    b.cyl(ink, 0, height + 0.346, -1.85, 0.061, 2.79)
    b.box(tint, 0.64, height + 1.364, -1.85, 1.28, 0.624, 0.056, 0.037)
  }
  if (!active) {
    const width = i === 0 ? 5.121 : 2.513
    for (const s of [-1, 1]) {
      b.box(
        0xbd6735,
        0,
        1.438,
        -0.201 + s * 0.093,
        width,
        0.501,
        0.153,
        0.023,
        0,
        0,
        s * 0.489,
      )
      b.box(
        0xe19956,
        0,
        0.511,
        -0.201 + s * 0.093,
        width,
        0.348,
        0.146,
        0.019,
        0,
        0,
        s * 0.023,
      )
    }
    b.box(0xffbe63, 0, 1.49, 0.035, 2.442, 0.597, 0.137, 0.032)
    for (const s of [-1, 1])
      b.cyl(ink, s * 1.076, 1.484, 0.11, 0.056, 0.02, 0, pi / 2)
    sign(
      group,
      0,
      1.49,
      0.118,
      1.783,
      0.438,
    )((c, w, h) => {
      c.fillStyle = '#321b42'
      c.font = '79px "Lilita One",sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('COMING SOON', w * 0.5, h * 0.52, w * 0.948)
    })
  } else {
    b.cyl(mint, 0, 0.023, 0.819, 1.82, 0.035)
    b.cyl(0x09776d, 0, 0.044, 0.819, 1.602, 0.026)
    for (const s of [-1, 1])
      b.box(
        cream,
        s * 0.231,
        0.07,
        0.819,
        0.733,
        0.022,
        0.208,
        0,
        0,
        -s * 0.618,
      )
  }
  const sy = i === 0 ? 3.92 : height - 0.088
  b.box(ink, 0, sy, -0.14, 5.613, 1.299, 0.281, 0.033)
  for (const side of [-1, 1])
    for (let j = -1; j <= 1; j++)
      b.add(
        shape.ball,
        active ? mint : gold,
        side * 2.602,
        sy + j * 0.368,
        0.035,
        0.078,
        0.078,
        0.041,
      )
  sign(
    group,
    0,
    sy,
    0.049,
    4.874,
    1.115,
  )((c, w, h) => {
    c.fillStyle = active ? '#44ffc9' : '#fff6dc'
    c.font = '91px "Lilita One",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(name, w * 0.5, h * 0.52, w * 0.97)
  })
  b.mesh(group)
  return group
}

// The background has no lights of its own. Soft bands at the horizon tie the
// water, fog and late afternoon sky together.
export function seaside(scene: T.Scene) {
  const sky = new T.SphereGeometry(119, 24, 36)
  const bands = []
  const c = new T.Color()
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const t = sky.attributes.position.getY(i) / 119
    c.setHex(0xffd292)
    if (t > 0) c.lerp(new T.Color(0x63d6fa), Math.min(1, t * 3))
    if (t > 0.33) c.lerp(new T.Color(0x3297ed), Math.min(1, (t - 0.33) * 1.8))
    bands.push(c.r, c.g, c.b)
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(bands, 3))
  const skyDome = new T.Mesh(
    sky,
    new T.MeshBasicMaterial({
      side: T.BackSide,
      vertexColors: true,
      toneMapped: false,
      fog: false,
      depthWrite: false,
    }),
  )
  skyDome.renderOrder = -10
  scene.add(skyDome)
  const clouds = new Batch()
  clouds.oval(0xfff9be, -26, 11, -74, 6.98, 6.98, 6.98)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39
    const x = 67 * Math.sin(a),
      z = 68 * Math.cos(a),
      y = 7 + ((i * 7) % 12)
    clouds.setFrame(x, y, z, a)
    for (let k = -2; k <= 2; k++) {
      const h = 1.3 + Math.abs(Math.sin(i + k)) * 1.82
      clouds.add(shape.ball, 0xfff5dd, k * 2.94, 0, 0, 3.935, h, 2.36)
    }
  }
  clouds.mesh(
    scene,
    false,
    new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      fog: false,
    }),
  )
  const water = new Batch()
  water.box(0x15c9ce, 0, -1.441, 0, 201, 0.091, 201)
  for (let i = 0; i < 256; i++) {
    const x = Math.sin(i * 1.348) * (27 + (i % 44)),
      z = Math.cos(i * 3.17) * (22 + (i % 40))
    water.box(
      i % 4 ? 0x42d9dd : 0xa9fcf9,
      x,
      -1.37,
      z,
      0.833 + (i % 5),
      0.016,
      0.108 + (i % 3) * 0.053,
    )
  }
  water.mesh(scene, false, flat)
  const distance = new Batch()
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39
    distance.setFrame(53 * Math.sin(a), -1.04, 52 * Math.cos(a), a)
    distance.add(shape.ball, 0x71b7b1, 0, -0.54, 0, 7.43, 3 + (i % 5), 4.54)
    distance.add(shape.ball, 0x71b7b1, 6.3, -0.36, 0, 4.94, 3 + (i % 3), 3.52)
    if (i % 3 === 0) {
      distance.box(0x90483e, 1, 0, -15, 3.932, 1.065, 1.494)
      distance.box(ink, 1, 2.043, -15, 0.109, 4.365, 0.099)
      distance.add(
        shape.cone,
        cream,
        0.349,
        2.427,
        -15,
        0.885,
        3.428,
        0.298,
        0,
        0,
        -0.307,
      )
    }
  }
  // Harbour beacon.
  distance.setFrame(-21, -1, -35)
  distance.add(shape.ball, 0x97738a, 0, -0.391, 0, 7.324, 2.6, 5.425)
  for (let i = 0; i < 6; i++)
    distance.cyl(
      i % 2 ? red : cream,
      0,
      2.3 + i * 1.713,
      0,
      1.917 - 0.134 * i,
      1.713,
    )
  distance.cyl(ink, 0, 11.954, 0, 1.89, 0.437)
  distance.cyl(gold, 0, 13.04, 0, 1.189, 1.754)
  distance.add(shape.cone, red, 0, 14.448, 0, 1.895, 1.758, 1.895)
  distance.cyl(ink, 0, 15.391, 0, 0.083, 0.92)
  distance.mesh(scene, false)
}

export function ferris(parent: T.Object3D, x: number, y: number, z: number) {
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
    wheel.add(shape.ball, pick(i), 0, 9.305, 0.036, 1.166, 1.029, 0.924, 0.046)
    wheel.add(shape.ball, cream, 0, 9.305, 0.848, 0.735, 0.628, 0.132)
  }
  const mesh = wheel.mesh(parent, false)
  mesh.position.set(x, y, z)
  return mesh
}

function deck(parent: T.Object3D) {
  const floor = new Batch()
  floor.box(0x96503a, 0, -0.51, 0, 44, 0.738, 36)
  const maple = [0xffc682, 0xffc783, 0xf9bb79, 0xffcc88, 0xf5b876]
  for (let row = 0; row < 36; row++) {
    const offset = (row * 5) % 7
    for (let col = -1; col < 7; col++) {
      const start = Math.max(0, col * 7 + offset),
        end = Math.min(44, (col + 1) * 7 + offset)
      if (end <= start) continue
      const tint = maple[(row * 7919 + (col + 1) * 1367 + row * col) % 5]
      const z = row - 17.5
      floor.box(
        tint,
        (start + end) * 0.5 - 22,
        -0.083,
        z,
        end - start - 0.019,
        0.166,
        0.981,
      )
      for (const x of [start + 0.148, end - 0.148])
        floor.box(0xb9764d, x - 22, 0.003, z, 0.064, 0.008, 0.066)
      if (end - start > 6)
        floor.box(
          0xedaa6f,
          start - 20.435,
          0.003,
          z + 0.287,
          0.579,
          0.009,
          0.021,
        )
    }
  }
  floor.mesh(parent, false)
  let edge = new Batch()
  for (let i = -5; i <= 5; i++) {
    const x = i * 4
    edge.cyl(0x974434, x, 0.051, 17.466, 0.297, 2.26, 0.018)
    edge.cyl(cream, x, 0.805, 17.466, 0.311, 0.257)
    if (i === 5) continue
    edge.box(0xb06442, x + 2, 0.741, 17.466, 4.159, 0.156, 0.187)
  }
  for (const s of [-1, 1]) {
    edge.setFrame(s * 17.818, 0, 16.636)
    edge.cyl(0xb76734, 0, 3.48, 0, 0.328, 7.367)
    edge.add(shape.ball, 0x35b176, 0, 6.72, 0, 1.24, 1.042, 1.292)
    for (let i = 0; i < 8; i++) {
      const a = i * pi * 0.25
      edge.add(
        shape.ball,
        i % 2 ? mint : 0x009e73,
        Math.sin(a) * 1.703,
        6.53,
        Math.cos(a) * 1.703,
        0.852,
        0.436,
        2.13,
        0.019,
        0.354,
        a,
      )
    }
    edge.add(shape.ball, 0xbc6544, 0.285, 5.98, -0.486, 0.472, 0.553, 0.474)
  }
  const south = edge.mesh(parent)
  edge = new Batch()
  // Festival flags hang in shallow arcs between the lampposts.
  for (let i = 0; i < 5; i++) {
    const x = i * 8 - 16
    edge.setFrame(x - 4, 0, -16.585)
    edge.cyl(0x954529, 0, 2.948, 0, 0.139, 6, 0.036)
    edge.cyl(ink, 0, 5.937, 0, 0.316, 0.361)
    edge.add(shape.ball, 0xffed8c, 0, 6.376, 0, 0.56, 0.633, 0.56, 0.023)
    if (i === 4) {
      edge.cyl(0x954529, 8, 2.948, 0, 0.139, 6, 0.036)
      edge.add(shape.ball, 0xffed8c, 8, 6.376, 0, 0.56, 0.633, 0.56, 0.023)
    }
    for (let j = 0; j < 8; j++) {
      const h = 5.796 - 0.77 * Math.sin(((j + 0.5) * pi) / 8)
      const a = -0.304 * Math.cos(((j + 0.5) * pi) / 8)
      edge.box(ink, j + 0.5, h, 0, 1.065, 0.052, 0.047, 0, 0, 0, a)
      edge.add(
        shape.prism,
        pick(i * 3 + j),
        j + 0.5,
        h - 0.203,
        0,
        0.436,
        0.045,
        0.449,
        0,
        pi / 2,
        0,
        0,
      )
    }
  }
  return { south, north: edge.mesh(parent) }
}

function toys(parent: T.Object3D) {
  const b = new Batch()
  // Painted landing circle and brass wheels.
  b.cyl(cream, 0, 0.011, 0, 2.625, 0.015)
  b.cyl(0xff7044, 0, 0.022, 0, 2.411, 0.016)
  b.cyl(cream, 0, 0.031, 0, 1.777, 0.012)
  b.cyl(0xff7044, 0, 0.042, 0, 1.66, 0.016)
  for (let i = 0; i < 12; i++) {
    const angle = (i * pi) / 6
    b.cyl(
      cream,
      2.109 * Math.cos(angle),
      0.036,
      2.109 * Math.sin(angle),
      0.094,
      0.014,
    )
  }
  for (const side of [-1, 1]) {
    b.cyl(ink, side * 0.784, 0.618, 0.098, 0.56, 0.434, 0.035, 0, pi * 0.5)
    b.cyl(red, side * 0.921, 0.618, 0.098, 0.446, 0.209, 0, 0, pi * 0.5)
    b.cyl(gold, side * 1.05, 0.618, 0.098, 0.18, 0.071, 0.023, 0, pi * 0.5)
  }
  b.setFrame(trampoline.x, 0, trampoline.z)
  b.cyl(ink, 0, 0.216, 0, 2.078, 0.393, 0.033)
  b.cyl(0x2fcffe, 0, 0.291, 0, 2.148, 0.278, 0.03)
  b.cyl(0x332b64, 0, 0.393, 0, 1.839, 0.104)
  for (const side of [-1, 1])
    for (const z of [-0.47, 0.366])
      b.box(
        gold,
        side * 0.493,
        0.454,
        z,
        0.33,
        0.018,
        1.348,
        0,
        -0,
        side * 1.032,
      )
  b.mesh(parent)

  const barrel = new Batch()
  barrel.setFrame(0, 0, 0, 0, -1.041)
  barrel.oval(0x383067, 0, -0.439, 0, 0.712, 0.724, 0.716, 0.046)
  barrel.cyl(0x383067, 0, 0.317, 0, 0.715, 1.628, 0.049)
  barrel.cyl(red, 0, 0.52, 0, 0.73, 0.682)
  barrel.cyl(gold, 0, 1.096, 0, 0.83, 0.431, 0.036)
  barrel.cyl(ink, 0, 1.33, 0, 0.671, 0.049)
  barrel.cyl(gold, 0, -0.392, 0, 0.764, 0.246, 0.017)
  barrel.cyl(ink, 0, -1.019, 0, 0.087, 1.244)
  barrel.oval(red, 0, -1.671, 0, 0.178, 0.178, 0.174, 0.039)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    barrel.box(
      cream,
      0.729 * Math.cos(a),
      0.527,
      0.729 * Math.sin(a),
      0.041,
      0.216,
      0.216,
      0,
      pi * 0.25,
      -a,
      0,
    )
  }
  const tube = barrel.mesh(parent)
  tube.position.set(0, 1.04, 0)
  const blast = new Batch()
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39
    blast.box(
      pick(i),
      Math.cos(a) * (1 + (i % 3)),
      Math.sin(a) * (1 + (i % 3)),
      -0.7 - (i % 4),
      0.213,
      0.342,
      0.052,
      0,
      a,
      a * 3,
    )
  }
  const sparks = blast.mesh(parent, false)
  const beach = new Batch()
  for (let j = 0; j < 8; j++) {
    beach.add(
      new T.SphereGeometry(0.645, 4, 10, (j * pi) / 4, pi / 4 + 0.001),
      j % 2 ? cream : pick(j / 2),
      0,
      0,
      0,
      1,
      1,
      1,
    )
  }
  beach.cyl(cream, 0, 0.577, 0, 0.201, 0.109)
  const ball = beach.mesh(parent)
  ball.receiveShadow = false
  return { ball, sparks, tube }
}

function leaderboard(parent: T.Object3D) {
  const panel = new T.Group()
  parent.add(panel)
  panel.position.set(9, 0, 17.89)
  panel.rotation.y = pi
  const frame = new Batch()
  for (const s of [-1, 1])
    frame.cyl(0xa35c32, s * 2.679, 2.4, 0, 0.213, 4.8, 0.032)
  frame.box(gold, 0, 3, 0.054, 5.932, 3.843, 0.466, 0.046)
  frame.box(ink, 0, 3, 0.29, 5.55, 3.493, 0.13)
  frame.mesh(panel)
  const paint = sign(panel, 0, 3, 0.367, 5.394, 3.32)
  let last = '-'
  const update = (s: State) => {
    const key = s.players
      .map((p) => p.id + ':' + p.wins + p.profile.name)
      .join()
    if (key === last) return
    last = key
    paint((c, w, h) => {
      c.fillStyle = '#1b1440'
      c.fillRect(0, 0, w, h)
      c.font = '54px "Lilita One",sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#ffdc6b'
      c.fillText('Tonight’s wins', w * 0.5, 59, w * 0.9)
      c.font = '43px "Lilita One",sans-serif'
      s.players.forEach((p, i) => {
        const y = i * 71 + 128
        c.fillStyle = '#' + accents[i].toString(16).padStart(6, '0')
        c.beginPath()
        c.arc(33, y - 14, 12, 0, tau)
        c.fill()
        c.textAlign = 'left'
        c.fillStyle = '#fff5d7'
        c.fillText(p.profile.name, 63, y, 332)
        c.textAlign = 'right'
        c.fillText(String(p.wins), w - 26, y)
      })
    })
  }
  return { panel, update }
}

export function board(scene: T.Scene) {
  seaside(scene)
  const { south, north } = deck(scene)
  const wheel = ferris(scene, 14.75, 9.113, -34)
  const { ball, sparks, tube } = toys(scene)
  const { panel, update } = leaderboard(scene)
  const shops = doors.map((_, i) => shop(scene, i))
  // The chase camera can cross a wall when a player turns back onto the deck.
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    const { x, z } = camera.position
    south.visible = z < 16.53
    north.visible = z > -16.54
    for (const g of shops) {
      const a = g.position
      g.visible =
        (a.z === -16 ? z > -16 : Math.sign(a.x) * x < 20) ||
        Math.hypot(x - a.x, z - a.z) > 8
    }
    panel.visible =
      z < 16.8 || Math.hypot(x - panel.position.x, z - panel.position.z) > 8
  }
  let lastEvent = 0,
    fired = -10
  return (t: number, s: State) => {
    wheel.rotation.z = t * 0.126
    ball.position.copy(s.ball)
    ball.rotation.z = -s.ball.x * 1.54
    ball.rotation.x = s.ball.z * 1.54
    if (lastEvent !== s.eventId && s.event === 'fire') fired = t
    lastEvent = s.eventId
    const delay = t - fired
    tube.scale.setScalar(
      delay < 0.3
        ? 1 - 0.243 * Math.sin((delay * pi) / 0.3)
        : s.loaded
          ? 1.091 + 0.055 * Math.sin(t * 21)
          : 1,
    )
    tube.rotation.z = s.loaded ? 0.083 * Math.sin(t * 17) : 0
    sparks.visible = delay < 0.743
    sparks.scale.setScalar(Math.min(1, delay * 4))
    sparks.position.set(
      0,
      1.694 + 8 * delay - 9 * delay * delay,
      -1.171 - delay * 5,
    )
    sparks.rotation.z = delay
    update(s)
  }
}
