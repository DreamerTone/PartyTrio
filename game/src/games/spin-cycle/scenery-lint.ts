import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import {
  berry,
  bolt,
  cord,
  cream,
  disc,
  dot,
  gold,
  group,
  half,
  hoop,
  ice,
  lit,
  marine,
  mint,
  puff,
  red,
  sheet,
  sides,
  tau,
  type Motion,
} from './scenery-kit'

const purple = 0x8752c9,
  lilac = 0xbe8de6,
  plum = 0x60389a,
  grape = 0x482561,
  sunny = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    toneMapped: false,
  })

function button(b: Batch, color: number, r: number, close = false) {
  if (close) {
    b.cyl(color, 0, 0, 0, r, 0.29 * r, 0.04 * r, half)
    hoop(b, color, 0, 0, 0.12 * r, r * 0.911, 0.02 * r)
  } else {
    b.cyl(ink, 0, 0, 0, r, 0.25 * r, 0, half).add(
      disc,
      color,
      0,
      0,
      0.14 * r,
      r * 0.915,
      r * 0.915,
      1,
    )
  }
  for (const x of sides) {
    for (const y of sides)
      b.add(
        dot,
        ink,
        x * r * 0.341,
        y * r * 0.341,
        r * 0.16,
        r * 0.2,
        r * 0.2,
        1,
      )
    b.box(
      cream,
      0,
      0,
      r * 0.24,
      r * 1.23,
      r * 0.163,
      r * 0.142,
      0.028 * r,
      0,
      0,
      (x * Math.PI) / 4,
    )
  }
}

function chest(parent: T.Group) {
  const throat = new Batch()
    .oval(plum, 0, -0.61, -0.21, 5.89, 5.26, 4.09, 0.132)
    .oval(lilac, 0, -1.74, 1.67, 3.82, 3.48, 2.47, 0.076)
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    throat.add(
      shape.ball,
      i % 3 === 0 ? purple : plum,
      4.84 * Math.cos(a),
      -1.72 + 2.93 * Math.sin(a),
      1.31,
      1.87,
      1.97,
      1.77,
      0.069,
    )
  }
  throat.cyl(ink, 0, -0.44, 4.19, 2.91, 1.59, 0.13, half)
  hoop(throat, 0xcf6049, 0, -0.44, 4.98, 2.74, 0.065)
  throat.mesh(parent, false)
  // A stitched heart in the mouth of the filter.
  const core = group(parent, 0, -0.44, 5.11)
  const drawing = new T.Shape()
  drawing.moveTo(0, -1.08)
  drawing.bezierCurveTo(-0.19, -0.82, -1.21, -0.13, -1.21, 0.47)
  drawing.bezierCurveTo(-1.21, 1.18, -0.39, 1.39, 0, 0.76)
  drawing.bezierCurveTo(0.39, 1.39, 1.21, 1.18, 1.21, 0.47)
  drawing.bezierCurveTo(1.21, -0.13, 0.19, -0.82, 0, -1.08)
  const heart = new T.ShapeGeometry(drawing, 10)
  new Batch()
    .add(heart, 0xffec96, 0, 0, 0, 1.84, 1.84, 1)
    .add(heart, 0xff263c, 0, 0, 0.041, 1.56, 1.56, 1)
    .add(heart, 0xff5b75, 0, 0.22, 0.086, 1.27, 1.22, 1)
    .add(dot, 0xffffff, -0.95, 1.09, 0.12, 0.26, 0.14, 1, 0, 0, 0, 0.57)
    .mesh(core, false, lit)
  const plate = new Batch()
  button(plate, gold, 2.88, true)
  const cover = plate.mesh(parent, false)
  const ropes = new Batch()
  for (const side of sides) {
    for (const i of [0, 1]) {
      ropes.add(
        cord,
        i ? ice : mint,
        0,
        -0.54,
        0.74,
        11,
        6.34,
        6.76,
        0.047,
        half,
        0,
        side * (0.31 + 0.079 * i),
      )
    }
  }
  const trap = ropes.mesh(parent, false)
  return { core, cover, trap }
}

function face(parent: T.Group) {
  const g = group(parent, 0, 5, 0)
  const b = new Batch().oval(purple, 0, 0, 0, 6.31, 4.33, 3.8, 0.118)
  for (let i = 0; i < 17; i++) {
    const a = (i * tau) / 17
    const r = 1.53 + 0.31 * Math.sin(i * 1.39)
    const x = 5.82 * Math.cos(a),
      y = 3.29 * Math.sin(a)
    b.add(
      shape.ball,
      i % 4 === 0 ? lilac : purple,
      x,
      y,
      0.73,
      r * 1.19,
      r * 1.04,
      r * 1.33,
      0.092,
    )
    if (i % 2 === 0)
      b.add(
        shape.cone,
        purple,
        x * 1.19,
        y * 1.3,
        0.41,
        0.91,
        4.61,
        1.29,
        0.068,
        0,
        0,
        a - half - 0.37,
      )
  }
  // A working eye and a mismatched, crudely sewn replacement.
  b.oval(0xffdb59, -2.61, 0.43, 3.32, 2.03, 2.16, 1.13, 0.142)
  b.setFrame(2.53, 0.43, 3.79, 0.16, 0, 0.19)
  button(b, 0xff704b, 2.04, true)
  b.setFrame()
  for (const s of sides) {
    b.add(shape.ball, 0xfe819b, 4.37 * s, -1.21, 2.86, 0.93, 0.39, 0.45)
    for (let i = 0; i < 3; i++)
      b.box(
        grape,
        s * (4.01 + 0.36 * i),
        -1.19,
        3.29,
        0.086,
        0.38,
        0.093,
        0,
        0,
        0,
        s * 0.36,
      )
  }
  b.oval(ink, 0, -1.79, 3.37, 2.89, 1.23, 0.85)
    .oval(berry, 0, -2.32, 4, 1.44, 0.48, 0.26)
    .oval(grape, 0, -0.86, 4.39, 0.69, 0.39, 0.43, 0.061)
  for (const s of sides) {
    b.box(
      cream,
      s * 0.47,
      -1.32,
      4.26,
      0.88,
      1.13,
      0.47,
      0.057,
      0,
      0,
      0.086 * s,
    ).add(
      shape.cone,
      cream,
      s * 1.89,
      -1.73,
      3.98,
      0.48,
      1.49,
      0.47,
      0.044,
      Math.PI,
      0,
      s * 0.16,
    )
  }
  b.mesh(g, false)
  const pupil = new Batch()
    .oval(ink, 0, 0, 0, 1.01, 1.31, 0.46)
    .add(shape.ball, 0xffffff, -0.31, 0.43, 0.41, 0.31, 0.38, 0.11)
    .add(puff, cream, 0.43, -0.63, 0.37, 0.13, 0.14, 0.096)
    .mesh(g, false)
  const ears = sides.map((s) => {
    const brow = new Batch()
      .add(shape.ball, ink, 0, 0, 0, 2.31, 0.39, 0.43)
      .add(
        shape.ball,
        grape,
        1.23 * s,
        0.24,
        0,
        1.46,
        0.36,
        0.42,
        0.047,
        0,
        0,
        s * 0.18,
      )
      .mesh(g, false)
    brow.position.set(s * 2.37, 1.91, 4.69)
    const ear = new Batch()
      .oval(purple, 0, 2.39, 0, 1.71, 4.18, 1.16, 0.119)
      .oval(0xff88ae, 0, 2.56, 0.59, 1.06, 3.21, 0.84, 0.086)
    for (let k = 0; k < 3; k++)
      ear.box(
        cream,
        1.11 * s,
        2.31 + k * 0.49,
        1.21,
        0.69,
        0.167,
        0.18,
        0.04,
        0,
        0,
        s * 0.21,
      )
    if (s === 1) {
      ear
        .oval(purple, 1.17, 5.11, 0.39, 2.17, 1.34, 1.29, 0.094, 0, 0, -0.44)
        .box(ink, 2.86, 4.92, 0.58, 0.31, 2.39, 1.34, 0.043, 0, 0, -0.56)
        .box(gold, 2.71, 5.27, 0.67, 0.57, 3.11, 0.82, 0.065, 0, 0, -0.56)
    }
    const pinna = ear.mesh(g, false)
    pinna.position.set(s * 3.76, 2.92, 0.31)
    return { s, pinna, brow }
  })
  const shield = new Batch()
  for (const s of sides)
    shield
      .box(
        0xa0c6df,
        s * 2.16,
        3.43,
        3.17,
        4.94,
        1.14,
        1.58,
        0.091,
        0,
        0,
        s * 0.19,
      )
      .add(bolt, marine, s * 3.45, 3.69, 4.07, 0.32, 0.51, 0.32, 0.041, half)
  shield
    .cyl(gold, 0, 3.37, 4.07, 1.07, 0.64, 0.099, half)
    .box(ink, 0, 3.37, 4.44, 1.46, 0.26, 0.11, 0, 0, 0, 0.64)
  const helmet = shield.mesh(g, false)
  return { g, ears, pupil, helmet }
}

function mitten(parent: T.Group, side: number) {
  const b = new Batch()
  for (let i = 0; i < 4; i++)
    b.add(
      shape.ball,
      i % 2 ? plum : purple,
      0,
      0,
      -3.86 + i,
      1.84,
      1.69,
      1.34,
      0.089,
    )
  b.cyl(ink, 0, 0, -1.07, 2.21, 1.33, 0.11, half)
    .cyl(gold, 0, 0, -1.07, 2.28, 0.67, 0.064, half)
    .oval(lilac, 0, 0, 0.66, 2.53, 2.46, 1.78, 0.13)
    .add(shape.ball, lilac, -1.9 * side, -0.77, 1.31, 1.16, 1.22, 1.31, 0.11)
  for (let i = -1; i <= 1; i++)
    b.add(shape.ball, purple, i * 1.39, 0.49, 1.71, 1, 1.53, 1.21, 0.099).add(
      shape.cone,
      cream,
      i * 1.39,
      -0.81,
      2.62,
      0.56,
      2.49,
      0.57,
      0.08,
      Math.PI - 0.31,
    )
  const fist = b.mesh(parent, false)
  return { side, fist }
}

function monster(parent: T.Group) {
  const beast = group(parent, 0, 0, -87)
  const { core, cover, trap } = chest(beast)
  const { g, ears, pupil, helmet } = face(beast)
  const paws = sides.map((s) => mitten(beast, s))
  const debris: T.Mesh[] = []
  for (let i = 0; i < 11; i++) {
    const b = new Batch()
    if (i % 3 === 0) button(b, i % 2 ? berry : gold, 0.64)
    else b.add(puff, i % 2 ? lilac : purple, 0, 0, 0, 1.16, 1.01, 0.99, 0.073)
    debris.push(b.mesh(parent, false))
  }
  let peel = 0,
    snare = 0,
    hit = 0
  const animate: Motion = (t, d, me, round) => {
    const hooked = d.pads[0].on,
      caught = d.pads[1].on,
      blasted = d.pads[2].on
    if (!hooked) peel = t
    if (!caught) snare = t
    if (!blasted) hit = t
    const pop = Math.min(1, (t - peel) * 1.38)
    const squeeze = Math.min(1, (t - snare) * 2.4)
    const shot = Math.min(1, (t - hit) * 1.2)
    const last = round === 24 && d.beat === 9
    const swallowed = d.beat >= 7
    const anger = Math.max(0, (round - 19 + d.beat / 10) / 6)
    const pulse = Math.sin((2.11 + anger) * t)
    const recoil = Math.sin(shot * Math.PI)
    const size =
      (0.84 + anger * 0.31 + 0.035 * pulse) *
      (1 - shot * (swallowed ? 1 : 0.26))
    beast.visible = size > 0.01
    beast.position.set(
      (caught ? 0.25 : 1.39) * Math.sin(t * 1.37),
      0.65 + pulse * 0.43 + shot * 3,
      -87 - shot * 7 + Math.sin(t * 1.21) * 0.91,
    )
    beast.scale.set(
      size * (1 - squeeze * 0.04),
      size * (1 + squeeze * 0.027 + 0.024 * pulse),
      size,
    )
    beast.rotation.set(
      -0.092 * recoil,
      0.12 * Math.sin(t * 0.99),
      shot * (swallowed ? tau * 1.44 : 0.42) + 0.031 * pulse,
    )
    g.rotation.z = Math.sin(t * 1.32) * 0.091 - 0.085 * squeeze
    g.position.y = 5 + recoil * 0.87 + pulse * 0.187
    pupil.position.set(-2.61 + me.x * 0.069, 0.32 + recoil * 0.43, 4.31)
    pupil.scale.y = Math.min(1, 0.071 + Math.abs((t % 3.76) - 1.88) * 14)
    for (const { s, brow, pinna } of ears) {
      brow.rotation.z =
        s * (0.24 + anger * 0.35 - squeeze * 0.14 - 0.39 * recoil)
      pinna.rotation.z =
        -s * (0.46 + 0.15 * Math.sin(t * 2.62 + s * 0.52) + recoil * 0.39)
    }
    for (const { side, fist } of paws) {
      const jab = caught
        ? 0
        : (0.5 + 0.5 * Math.sin(t * (1.91 + anger) + side * half)) ** 4
      fist.position.set(
        side * (7.65 - 0.61 * jab),
        0.94 + 2.32 * jab - squeeze,
        2.06 + jab * (2.83 + anger),
      )
      fist.rotation.set(
        0.29 + 0.47 * jab,
        side * 0.49,
        side * (0.26 + 0.13 * pulse),
      )
    }
    cover.visible = pop < 1
    cover.position.set(
      -12 * pop,
      -0.44 + 6 * pop - 25 * pop * pop,
      5.74 + 6 * pop,
    )
    cover.rotation.z = pop * 7
    helmet.visible = d.beat < 3 && pop < 1
    helmet.position.y = pop * 20
    helmet.rotation.z = pop * 0.86
    core.visible = hooked
    core.scale.setScalar(
      1 + 0.097 * Math.sin(7 * t) + squeeze * 0.087 + recoil * 0.32,
    )
    trap.visible = caught
    trap.scale.setScalar(1.67 - 0.67 * squeeze)
    trap.rotation.z = pulse * 0.027
    debris.forEach((m, i) => {
      m.visible = shot > 0 && shot < 1
      if (!m.visible) return
      const a = i * 2.39
      m.position.set(
        Math.sin(a) * 15 * shot,
        1.97 + Math.cos(a) * 12 * shot - 5 * shot * shot,
        -80 + 6 * shot,
      )
      m.rotation.set(i * shot, a, shot * 7)
      m.scale.setScalar(1 - shot)
    })
    if (last && blasted) beast.visible = shot < 0.875
  }
  return animate
}

// When the last plug is pulled the extractor opens up to the sea. The
// cabins pivot independently so they stay upright on the turning wheel.
function seaside(parent: T.Group) {
  const horizon = group(parent, 0, 0, -119)
  const sky = new T.PlaneGeometry(106, 55)
  const colors = [0xfc777d, 0xfc777d, 0xffde95, 0xffde95].flatMap((x) =>
    new T.Color(x).toArray(),
  )
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const dome = new T.Mesh(sky, sunny)
  dome.position.set(0, 19, -16)
  horizon.add(dome)
  const b = new Batch()
  b.add(disc, 0xfff3c2, 5, 5.03, -15, 8.56, 8.56, 1).add(
    sheet,
    0x33bacc,
    0,
    -1.29,
    0,
    98,
    33,
    1,
    0,
    -half,
  )
  for (let j = 0; j < 38; j++) {
    const w = 0.86 + 0.53 * Math.cos(j * 8.3)
    b.add(
      sheet,
      j % 3 ? ice : cream,
      5 + Math.sin(j * 1.71) * 10,
      -1.19,
      -13 + j * 0.73,
      w * 3.16,
      w * 0.37,
      1,
      0,
      -half,
    )
  }
  for (let i = -3; i <= 3; i++) {
    const k = 2 * i
    b.box(0xac5357, -10 + k, -0.57, 1, 0.69, 2.1, 0.68)
    if (i < 3) b.box(0xffbb63, -9 + k, 0.69, 1, 2, 0.67, 4.17)
  }
  for (const sign of sides)
    b.box(
      marine,
      -10.1 + sign * 2.58,
      6.32,
      0,
      0.81,
      12.63,
      0.84,
      0,
      0,
      0,
      sign * 0.397,
    )
  b.add(sheet, 0x169cbb, 0, -11, -16, 100, 19.47, 1)
  b.mesh(horizon, false, sunny)
  const wheel = new Batch()
  wheel.add(cord, marine, 0, 0, 0, 8.41, 8.41, 8.41)
  for (let i = 0; i < 6; i++)
    wheel.box(red, 0, 0, 0, 16.74, 0.253, 0.37, 0, 0, 0, (i * Math.PI) / 6)
  wheel
    .add(disc, gold, 0, 0, 0.42, 1.96, 1.96, 1)
    .add(disc, red, 0, 0, 0.53, 1.32, 1.32, 1)
  const spin = wheel.mesh(horizon, false, sunny)
  spin.position.set(-10.1, 11.47, 1)
  const gondolas: T.Mesh[] = []
  for (let i = 0; i < 12; i++) {
    const car = new Batch()
      .box(marine, 0, 0.91, 0, 0.21, 1.67, 0.25)
      .box(marine, 0, 0, 0, 2.41, 1.65, 1.28)
      .box([mint, berry, gold][i % 3], 0, 0, 0.63, 2.06, 1.27, 0.38)
      .mesh(horizon, false, sunny)
    gondolas.push(car)
  }
  const deck = new Batch()
  for (let i = 0; i < 29; i++)
    deck.box(
      i % 2 ? 0xffb764 : 0xef9955,
      0,
      -0.31,
      48 - i * 1.36,
      12,
      0.55,
      1.33,
      0.02,
    )
  for (const side of sides) {
    for (let i = 0; i <= 6; i++)
      deck.cyl(0xb15c48, 6 * side, 0, 47.49 - i * 6, 0.37, 3.36, 0.05)
    deck.box(0xef9657, 6 * side, 1.36, 29.5, 0.51, 0.41, 36, 0.071)
  }
  deck.mesh(horizon, false)
  return (t: number, open: boolean) => {
    horizon.visible = open
    if (!open) return
    spin.rotation.z = t * 0.13
    gondolas.forEach((m, i) => {
      const a = (i * tau) / 12 - spin.rotation.z
      m.position.set(
        -10.1 + Math.sin(a) * 8.41,
        10.31 + Math.cos(a) * 8.41,
        1.51,
      )
    })
  }
}

function extractor(room: T.Group) {
  const portal = group(room, 0, 4, -99)
  const port = new Batch().add(
    new T.RingGeometry(15, 59, 48),
    grape,
    0,
    0,
    0,
    1,
    1,
    1,
  )
  hoop(port, ink, 0, 0, 0, 16.36)
  hoop(port, purple, 0, 0, 0.73, 16.37, 0.08)
  const lights = new Batch()
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const x = 16.34 * Math.cos(a),
      y = 16.34 * Math.sin(a)
    port.add(bolt, grape, x, y, 2.11, 0.74, 0.65, 0.74, 0.089, half)
    lights.add(dot, i % 2 ? gold : berry, x, y, 2.51, 0.49, 0.49, 1)
  }
  port.mesh(portal, false)
  lights.mesh(portal, false, lit)
  const rotor = new Batch().add(
    new T.CircleGeometry(15.29, 48),
    ink,
    0,
    0,
    -0.48,
    1,
    1,
    1,
  )
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    rotor
      .setFrame(0, 0, 0, 0, 0, a)
      .add(
        shape.ball,
        plum,
        0,
        7.94,
        -0.06,
        2.55,
        7.54,
        0.72,
        0.075,
        0,
        0,
        -0.25,
      )
    for (let j = 0; j < 3; j++)
      rotor.add(
        sheet,
        0xa756ba,
        0.41 * j,
        8.39 + 1.59 * j,
        0.75,
        2.97,
        0.43,
        1,
        0,
        0,
        0,
        -0.26,
      )
  }
  rotor.setFrame().cyl(grape, 0, 0, 0.43, 3.18, 1.86, 0.09, half)
  hoop(rotor, berry, 0, 0, 1.33, 2.32)
  return rotor.mesh(portal, false)
}

function filter(room: T.Group) {
  const b = new Batch()
  b.box(0x382455, 0, 2, 23, 57, 42, 4).box(plum, 0, -7.17, -36, 48, 3.24, 134)
  const dust = new Batch()
  for (const s of sides) {
    b.setFrame(23 * s, 0, -36, -s * half)
      .box(grape, 0, 3, 0, 132, 44, 2)
      .box(plum, 0, -5.07, 5.72, 131, 3.76, 11.49)
    for (let i = 0; i < 11; i++) {
      const x = -55 + 11 * i
      b.box(plum, x, 2, 1.03, 9.31, 27, 1.6, 0.119)
      for (let j = 0; j < 6; j++) {
        const y = -1.25 + j * 2.1
        b.box(ink, x, y, 1.79, 7.42, 1.35, 0.45).box(
          purple,
          x,
          y + 0.41,
          2.04,
          7.94,
          0.57,
          0.74,
          0.053,
          0.44,
        )
      }
      b.cyl(0x6e4895, x + 5.52, 3.62, 3.59, 1.34, 32, 0.096).cyl(
        berry,
        x + 5.52,
        6.37,
        3.59,
        1.51,
        0.52,
        0.073,
      )
      if (i % 2 === 0) {
        const z = 11 * i - 88
        b.setFrame(16.95 * s, 0.081, z, -s * 1.14, 0.29, 0.33 * Math.sin(i))
        button(b, [berry, marine, gold][i % 3], 2.57)
        b.setFrame(23 * s, 0, -36, -s * half)
      }
    }
    for (let i = 0; i < 36; i++) {
      const x = -56 + i * 3.31
      const ry = 1.43 + Math.sin(i * 3.54)
      b.add(
        puff,
        i % 3 ? purple : lilac,
        x,
        -2.37,
        8,
        3.12,
        1.08 + ry,
        2.46,
        0.086,
      )
      dust.add(
        puff,
        i % 2 ? lilac : cream,
        s * (13 + 1.21 * Math.sin(i * 1.54)),
        1.62 + 5.48 * Math.cos(i * 1.3),
        x - 34,
        0.17,
        0.16,
        0.24,
      )
    }
  }
  b.mesh(room, false)
  return dust.mesh(room, false)
}

export function chute(room: T.Group): Motion {
  const animate = monster(room)
  const fan = extractor(room)
  const escape = seaside(room)
  const dust = filter(room)
  let seal = 0
  return (t, d, me, round) => {
    animate(t, d, me, round)
    const open = round === 24 && d.beat === 9 && d.pads[2].on
    if (!open) seal = t
    fan.rotation.z = -0.61 * d.turn - 0.93 * t * Number(d.beat >= 7)
    fan.visible = !open || t - seal < 0.71
    fan.scale.setScalar(Math.max(0.001, 1 - (t - seal) * 1.42))
    escape(t, open)
    dust.position.set(
      Math.sin(t * 2) * 0.43,
      Math.sin(t) * 0.63,
      Math.cos(t * 0.8) * 4.3,
    )
  }
}
