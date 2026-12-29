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
  mulberry,
  puff,
  red,
  sheet,
  sides,
  tau,
  type Motion,
} from './scenery-kit'

function duck(parent: T.Group) {
  const b = new Batch()
    .oval(gold, 0, 0, 0, 1.55, 1.09, 1.83, 0.07)
    .oval(0xffd22c, 0, 1.23, 0.71, 1.34, 1.22, 1.28, 0.073)
    .oval(0xfb6322, 0, 0.96, 1.94, 0.68, 0.21, 0.69, 0.06)
    .oval(0xff9128, 0, 1.14, 1.94, 0.73, 0.19, 0.76, 0.048)
    .add(shape.cone, gold, 0, 0.46, -1.39, 0.82, 1.68, 0.65, 0.054, -0.56)
  for (const s of sides) {
    b.add(shape.ball, ink, 0.69 * s, 1.56, 1.75, 0.17, 0.26, 0.14)
      .add(puff, cream, 0.69 * s - 0.044, 1.62, 1.86, 0.058, 0.085, 0.058)
      .add(
        shape.ball,
        0xff9064,
        0.99 * s,
        1.19,
        1.51,
        0.2,
        0.101,
        0.09,
        0,
        0,
        0.69 * s,
      )
      .add(
        shape.ball,
        0xffd22c,
        1.33 * s,
        0.11,
        -0.22,
        0.38,
        0.66,
        1.06,
        0.05,
        0.29,
      )
  }
  return b.mesh(parent, false)
}

// Two shells of highlights and the reflection of the water give the
// impression of glass without transparent objects sorting over players.
function porthole(room: T.Group) {
  const b = new Batch()
  for (const side of sides) {
    b.setFrame(0, 5, -32 + side * 54, side === 1 ? Math.PI : 0)
    b.add(disc, marine, 0, 0, 0, 19, 19, 1)
      .add(disc, ink, 0, 0, 0.28, 14.6, 14.6, 1)
      .add(disc, 0x3079b4, 0, 0, 0.6, 13, 13, 1)
      .add(disc, 0x52bfe0, 0, -0.5, 0.64, 12.2, 12.2, 1)
      .add(disc, 0x81e8ee, 0, -2.7, 0.67, 9.9, 9.9, 1)
    hoop(b, ice, 0, 0, 0.3, 15.9, 0.12)
    hoop(b, 0x89aecf, 0, 0, 0.75, 13.35, 0.09)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      b.add(
        bolt,
        marine,
        15.76 * Math.cos(a),
        15.76 * Math.sin(a),
        1.72,
        0.51,
        0.27,
        0.51,
        0.055,
        half,
      )
    }
    b.box(marine, 13.38 * side, 0, 1.45, 3.78, 6.44, 2, 0.13).box(
      ice,
      13.63 * side,
      0,
      2.49,
      2.88,
      5.25,
      1.02,
      0.076,
    )
    for (const x of [-6, -4.3, 6])
      b.add(
        sheet,
        0xd4ffff,
        x,
        x < 0 ? 3 : -4,
        0.78,
        x === -6 ? 1.8 : 0.52,
        x === -4.3 ? 8 : 6.2,
        1,
        0,
        0,
        0,
        -0.59,
      )
    for (let j = 0; j <= 7; j++) {
      const a = j * 0.121 + 0.23
      b.add(
        sheet,
        ice,
        10.7 * Math.cos(a),
        10.7 * Math.sin(a),
        0.81,
        0.36,
        1.35,
        1,
        0,
        0,
        0,
        a,
      )
    }
  }
  b.mesh(room, false)
}

export function drum(room: T.Group): Motion {
  porthole(room)
  const wall = new Batch(),
    holes = new T.CircleGeometry(1, 7)
  const glints = new Batch()
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    wall
      .setFrame(17.6 * Math.sin(a), -17.6 * Math.cos(a), 0, 0, 0, a)
      .box(i % 3 === 0 ? 0x80c7e8 : 0x8ed8f0, 0, -0.38, 0, 4.8, 0.76, 108)
      .box(0x4c88b1, 2.29, 0, 0, 0.12, 0.14, 108)
    if (i % 8 === 0) {
      // Long lifters carrying the wash around the cylindrical wall.
      wall
        .box(marine, 0, 0.53, 0, 3.61, 1.6, 104, 0.068)
        .box(0x198da8, 0, 1.06, 0, 3.39, 1.86, 104, 0.06)
        .box(mint, 0, 1.91, 0, 2.97, 0.46, 104, 0.066)
      for (let z = -48; z <= 48; z += 8)
        wall.box(cream, 0, 2.14, z, 1.36, 0.067, 0.36, 0, 0, 0.46)
      continue
    }
    for (let row = -8; row <= 8; row++)
      for (let j = -1; j <= 1; j++) {
        const z = row * 6 + (j ? 0 : 1.95)
        wall
          .add(holes, ice, j * 1.34, 0.039, z, 0.564, 0.564, 1, 0, -half)
          .add(
            holes,
            0x42769f,
            j * 1.34,
            0.05,
            z - 0.11,
            0.51,
            0.51,
            1,
            0,
            -half,
          )
      }
    glints
      .setFrame(17.54 * Math.sin(a), -17.54 * Math.cos(a), 0, 0, 0, a)
      .add(sheet, ice, -2.07, 0, 0, 0.156, 108, 1, 0, -half)
  }
  for (let z = -45; z <= 45; z += 18) {
    wall
      .setFrame(0, 0, z)
      .add(cord, 0x376697, 0, 0, 0, 17.4, 17.4, 22)
      .add(cord, 0x98dbf1, 0, 0, 0, 17.03, 17.03, 14, 0.074)
  }
  const rotor = group(room, 0, 5, -32)
  wall.mesh(rotor, false)
  glints.mesh(rotor, false, lit)
  const water = new Batch().box(0x0cb9d2, 0, -4, -32, 31, 7.7, 108)
  for (let i = 0; i < 130; i++) {
    const x = Math.sin(i * 4.13) * 14,
      z = ((i * 5.419) % 104) - 84
    water.add(
      dot,
      i % 2 ? 0x69e9ff : 0x22c8e6,
      x,
      -0.13,
      z,
      1.64,
      0.31,
      1,
      0,
      -half,
    )
  }
  for (const side of sides)
    for (let i = 0; i < 48; i++) {
      const r = 0.67 + 0.39 * Math.cos(i * 4.28)
      water.add(
        puff,
        i % 3 ? ice : 0xffffff,
        side * (13.96 - r),
        0,
        -84 + i * 2.19,
        2.04 * r,
        r * 1.31,
        2.22 * r,
      )
    }
  const foam = water.mesh(room, false)
  const bubbles = new Batch()
  for (let i = 0; i < 20; i++) {
    const r = 0.48 + 0.29 * Math.sin(i * 40.23)
    bubbles
      .setFrame(
        (i % 2 ? 1 : -1) * 12.92,
        0.36 + 4.31 * Math.sin(i * 4.93),
        i * 5 - 81,
        i % 2 ? -0.71 : 0.71,
      )
      .add(
        shape.ball,
        i % 4 === 1 ? 0x66ede4 : 0x82dfff,
        0,
        0,
        0,
        r,
        r,
        r,
        0.032,
      )
      .add(
        puff,
        0xffffff,
        -0.31 * r,
        r * 0.51,
        0.74 * r,
        0.22 * r,
        0.16 * r,
        r * 0.1,
      )
      .add(
        puff,
        0xf9b9fc,
        0.26 * r,
        -r * 0.62,
        0.68 * r,
        0.36 * r,
        r * 0.087,
        r * 0.127,
        0,
        0,
        0,
        0.31,
      )
  }
  const suds = bubbles.mesh(room, false)
  const bath = duck(room)
  bath.scale.setScalar(1.35)
  const ducks = [bath, bath.clone(), bath.clone()]
  const pools = [-59, -26.6, -7.3]
  room.add(...ducks.slice(1))
  return (t, d) => {
    rotor.rotation.z = d.turn * 0.175
    foam.position.y = -3.76 + 0.23 * Math.sin(t * 1.2)
    suds.position.y = 0.88 * Math.sin(t * 1.43)
    ducks.forEach((m, i) => {
      const side = i % 2 ? 1 : -1
      m.position.set(
        side * (11.45 + 0.23 * Math.sin(t + i)),
        foam.position.y + 0.69,
        pools[i] + 0.78 * Math.cos(t * 0.81 + i),
      )
      m.rotation.set(
        Math.sin(t * 2.2 + i) * 0.09,
        -side * 0.59 + 0.28 * Math.cos(t * 0.74),
        Math.sin(t * 1.3 + i) * 0.104,
      )
    })
  }
}

// Deliberately oversized washing machines. The crew rides at the height
// of a door latch with the tile floor another full storey below them.
function washer(b: Batch, side: number, color: number) {
  b.setFrame(side * 31, -0.5, 0, -side * half)
    .box(color, 0, 0, 0, 19.87, 23, 14, 0.11)
    .box(marine, 0, 8.8, 7.18, 19.39, 4.41, 0.61, 0.078)
    .box(ice, -4.84, 8.94, 7.69, 7.83, 2.87, 0.49, 0.06)
    .box(marine, -4.81, 9.35, 8, 5.33, 0.59, 0.4, 0.058)
    .cyl(cream, 1.8, 8.84, 8, 1.41, 1.4, 0.094, half)
    .box(ink, 2.15, 9.17, 8.82, 1.35, 0.31, 0.32, 0, 0, 0, 0.87)
  for (let i = 0; i < 3; i++)
    b.add(
      bolt,
      [red, gold, mint][i],
      4.82 + 1.68 * i,
      8.85,
      7.84,
      0.586,
      0.88,
      0.586,
      0.06,
      half,
    )
  b.cyl(marine, 0, -2.43, 7.56, 8.41, 1.17, 0.11, half)
    .add(disc, ink, 0, -2.43, 8.21, 7.43, 7.43, 1)
    .add(disc, 0x2f5992, 0, -2.43, 8.34, 6.97, 6.97, 1)
    .add(disc, 0x408ebd, 0, -1.35, 8.4, 5.83, 5.83, 1)
  hoop(b, ice, 0, -2.43, 8.65, 7.6)
  b.box(cream, 7.39, -2.43, 8.87, 1.79, 3.67, 1.59, 0.13)
  for (const x of [-2.1, -0.74])
    b.add(
      sheet,
      ice,
      x,
      -0.31,
      8.6,
      x === -2.1 ? 1.31 : 0.49,
      6.21,
      1,
      0,
      0,
      0,
      -0.66,
    )
}

function clothesline(b: Batch, n: number) {
  b.setFrame().box(mulberry, 0, 18.25, 0, 60, 0.16, 0.17, 0.045)
  const colors = [berry, 0x697fe3, gold, mint]
  for (const s of sides) {
    b.box(mulberry, 30 * s, 14.55, 0, 0.57, 8.52, 0.58, 0.09)
    for (let i = 0; i < 3; i++) {
      const j = n + i + (s === 1 ? 1 : 0)
      b.setFrame(
        s * (17.94 + 4.85 * i),
        18.25,
        0,
        0,
        -0.12 * Math.cos(j),
        0.053 * Math.sin(j),
      )
      if (j % 3 === 0) {
        // A miniature striped beach towel.
        b.box(colors[j % 4], 0, -2.98, 0, 4.7, 6.14, 0.27, 0.083)
        for (const dy of [-4.78, -5.31])
          b.box(cream, 0, dy, 0, 4.7, 0.27, 0.351)
        for (const k of sides)
          b.box(0xbe7851, k * 1.65, 0, 0, 0.34, 1.36, 0.45, 0.062)
      } else {
        b.box(colors[j % 4], 0, -2.11, 0, 2.23, 4.39, 0.47, 0.093)
          .box(cream, 0, -0.32, 0, 2.35, 0.95, 0.52, 0.05)
          .box(cream, 0, -1.31, 0, 2.23, 0.27, 0.55)
          .box(colors[j % 4], 0.71 * s, -4.11, 0, 2.25, 2.21, 0.48)
          .add(
            shape.ball,
            cream,
            -0.043 * s,
            -4.21,
            0,
            1.11,
            1.059,
            0.29,
            0.053,
          )
          .add(
            shape.ball,
            cream,
            1.976 * s,
            -4.11,
            0,
            1.009,
            1.113,
            0.31,
            0.064,
          )
          .box(0xbe7851, 0, 0, 0, 0.37, 1.47, 0.67, 0.063)
      }
    }
    b.setFrame()
  }
}

function puppet(parent: T.Group) {
  const g = group(parent, 0, 0, -80.7)
  // The rolled ankle and the upturned heel are behind the start line.
  const ankle = new Batch()
    .box(0xcf4562, 0, -0.84, -74.69, 15.82, 1.44, 9.48, 0.061)
    .box(0xeb7660, 0, -1.34, 15.98, 15.85, 2.46, 14, 0.082)
    .oval(red, 0, -0.51, 26.57, 8.42, 3.86, 7.91, 0.09)
    .cyl(0xf68e70, 0, 4.31, 28.6, 7.84, 11.56, 0.114)
  for (const y of [6.41, 7.79, 10.21])
    ankle.cyl(
      cream,
      0,
      y,
      28.6,
      y === 10.21 ? 8.5 : 7.96,
      y === 10.21 ? 3.4 : 0.48,
      0.085,
    )
  ankle.cyl(mulberry, 0, 11.98, 28.6, 7.64, 0.21).mesh(parent, false)
  const toe = new Batch()
    .oval(0xd84462, 0, -0.56, 0, 8.22, 3.24, 9.94, 0.13)
    .oval(0xff7a6a, 0, 0.48, -1.68, 7.74, 3.66, 6.31, 0.1)
    .oval(ink, 0, 1.52, 7.24, 2.16, 1.07, 1.52)
    .oval(berry, 0, 1.22, 8.58, 1.27, 0.44, 0.367)
  const pupils = new Batch()
  for (const s of sides) {
    toe
      .oval(gold, 2.63 * s, 3.25, 3.42, 2.51, 2.56, 1.95, 0.125)
      .oval(cream, 2.63 * s, 3.31, 3.99, 2.167, 2.204, 1.81, 0.093)
      .oval(berry, 5.49 * s, 0.8, 6.14, 1.19, 0.46, 0.86, 0.055)
    pupils
      .oval(ink, 2.44 * s, -0.15, 5.68, 1.16, 1.34, 0.394)
      .add(
        shape.ball,
        0xffffff,
        2.44 * s - 0.39,
        0.32,
        6.035,
        0.34,
        0.42,
        0.108,
      )
    for (let j = 0; j < 7; j++) {
      const a = 0.54 + j * 0.149
      toe.box(
        cream,
        s * 7.89 * Math.sin(a),
        0.217,
        9.46 * Math.cos(a),
        0.28,
        0.76,
        0.31,
        0,
        0,
        a * s,
        -0.32 * s,
      )
    }
  }
  toe.mesh(g, false)
  const eyes = pupils.mesh(g, false)
  const rig = group(g, 0, 2.3, -3.89)
  new Batch()
    .cyl(0x92485a, 0, 6.86, 0, 0.32, 13.84, 0.1)
    .cyl(0xd07a5a, 0, 13, 0, 0.21, 16.2, 0.05, 0, half)
    .oval(gold, 0, 14.03, 0, 0.7, 0.7, 0.7, 0.089)
    .mesh(rig, false)
  // Stripes follow the curve of the sheet, attached to the yard at y=0.
  const sail = group(rig, 0, 12.97, 0)
  const cloth = new Batch()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 12
    const y = -i * 0.71 - 0.52
    const z = 0.58 + Math.sin(a) * 2.54
    const dz = 2.54 * (Math.sin(a + Math.PI / 12) - Math.sin(a))
    cloth.box(
      i % 6 < 2 ? 0x11c6b5 : cream,
      0,
      y,
      z + dz / 2,
      14.37,
      Math.hypot(0.71, dz) + 0.04,
      0.16,
      0,
      -Math.atan2(dz, 0.71),
    )
    for (const side of sides)
      cloth.box(
        marine,
        side * 7.12,
        y,
        z + dz / 2,
        0.25,
        Math.hypot(0.71, dz) + 0.084,
        0.32,
        0,
        -Math.atan2(dz, 0.71),
      )
  }
  cloth
    .cyl(marine, 0, -8.71, 0.56, 0.21, 14.92, 0.071, 0, half)
    .add(disc, marine, 0, -4.31, 3.27, 2.789, 2.789, 1)
    .add(disc, gold, 0, -4.31, 3.32, 2.58, 2.58, 1)
  for (const side of sides)
    for (const r of sides)
      cloth.add(
        dot,
        mulberry,
        side * 0.72,
        -4.31 + r * 0.72,
        3.35,
        0.451,
        0.451,
        1,
      )
  cloth.mesh(sail, false)
  return { g, rig, sail, eyes }
}

export function sock(room: T.Group): Motion {
  const { g, rig, sail, eyes } = puppet(room)
  const world = group(room)
  const tiles = new Batch().box(0x60cbc0, 0, -12.4, -30, 60, 0.79, 239)
  for (let i = -3; i < 3; i++)
    for (let j = -15; j < 8; j++)
      if ((i + j) % 2)
        tiles.add(
          sheet,
          cream,
          5 + i * 10,
          -11.98,
          5 + j * 10,
          10,
          10,
          1,
          0,
          -half,
        )
  const section = tiles.mesh(world, false)
  const laundry: T.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    const b = new Batch()
    for (const s of sides)
      washer(
        b,
        s,
        [ice, 0xf8bd7b, cream, 0x75dfd7][(i + (s === 1 ? 1 : 0)) % 4],
      )
    if (i % 2 === 0) clothesline(b, i)
    laundry.push(b.mesh(world, false))
  }
  const wall = new Batch()
  for (const s of sides) {
    wall
      .setFrame(0, 0, -33 + s * 79, s === 1 ? Math.PI : 0)
      .box(0x73d3d0, 0, 7.01, 0, 85, 48, 2)
      .box(cream, 0, 2.04, 1.1, 53, 24, 1.31, 0.17)
      .box(0x6bd6f3, 0, 2.04, 1.9, 51.7, 22.8, 0.42)
      .add(disc, 0xffe965, -14, 6.15, 2.32, 4.51, 4.51, 1)
    for (let i = -1; i <= 1; i++)
      wall.box(cream, i * 13, 2.05, 2.61, 0.58, 22.8, 0.46)
    wall.box(cream, 0, 0.93, 2.63, 52, 0.49, 0.46)
    wall.box(0xeb7773, 0, 14.84, 3.68, 57, 1.12, 7.46, 0.13)
    for (let i = -9; i <= 9; i++)
      wall.box(
        i % 2 ? cream : red,
        i * 2.99,
        13.52,
        6.54,
        2.98,
        2.71,
        1.3,
        0.046,
      )
  }
  wall.mesh(room, false)
  let travel = 0,
    last = 0,
    steer = 0,
    wind = 0
  return (t, d) => {
    const step = Math.min(0.12, t - last)
    steer += (d.steer - steer) * (1 - Math.exp(-step * 7))
    wind +=
      ((d.pads[2].on || d.wind > 0 ? 1 : 0) - wind) * (1 - Math.exp(-step * 9))
    travel += step * (6.6 + 5.4 * wind)
    last = t
    world.position.x = -steer * 1.81 + Math.sin(t * 0.6) * 0.64
    section.position.z = travel % 20
    for (let i = 0; i < laundry.length; i++)
      laundry[i].position.z = ((travel + i * 20) % 160) - 111
    g.rotation.set(
      Math.sin(3 * t) * 0.024,
      steer * 0.157,
      0.021 * Math.sin(4 * t) - 0.074 * steer,
    )
    eyes.position.set(steer * 0.62, 3.26 + Math.sin(3 * t) * 0.058, 0)
    eyes.scale.y = Math.min(1, 0.13 + Math.abs(2.16 - (t % 4.32)) * 13)
    rig.rotation.y = -steer * 0.41 + Math.sin(t * 1.97) * 0.076
    sail.scale.set(1, 0.46 + 0.54 * wind, 0.63 + 0.58 * wind)
    sail.rotation.x = -0.072 + Math.sin(t * 4) * 0.052
  }
}

function steamIron() {
  // Convex hot plate, steam slits, handle, thermostat, and its supply.
  const footprint = new T.Shape()
  footprint.moveTo(-3.31, -5.81)
  footprint.lineTo(3.31, -5.81)
  footprint.bezierCurveTo(4, -0.87, 2.68, 4.36, 0, 6.29)
  footprint.bezierCurveTo(-2.68, 4.36, -4, -0.87, -3.31, -5.81)
  const sole = new T.ExtrudeGeometry(footprint, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 6,
  })
  const b = new Batch()
  for (const [c, y, h, r] of [
    [ink, 0, 0.84, 1.04],
    [0xaec2db, 0.17, 0.51, 1.062],
    [mulberry, 0.72, 0.31, 0.98],
    [red, 1.021, 1.03, 1],
    [cream, 2.03, 0.27, 0.971],
    [0xff7336, 2.26, 0.78, 0.94],
  ])
    b.add(sole, c, 0, y, 0, r, r, h, 0, -half)
  for (const s of sides)
    for (let i = 0; i < 6; i++)
      b.box(
        mulberry,
        3.367 * s,
        1.56,
        4.09 - i * 0.78,
        0.12,
        0.59,
        0.39,
        0,
        -0.4,
      )
  b.box(red, 0, 4.19, 3.71, 2.56, 3.13, 2.9, 0.102)
    .box(red, 0, 4.23, -2.61, 2.01, 3.66, 1.98, 0.103, -0.43)
    .box(mulberry, 0, 6, 0.97, 2.41, 1.17, 7.81, 0.104)
    .box(0xff8742, 0, 6.51, 0.97, 2.31, 0.52, 7.63)
    .box(gold, 0, 6.98, -2, 1.37, 0.52, 1.42, 0.062)
    .cyl(ink, 0, 3.31, -0.34, 1.49, 0.56, 0.069)
    .cyl(cream, 0, 3.78, -0.34, 1.39, 0.66, 0.074)
    .box(red, 0, 4.17, 0.36, 0.21, 0.21, 0.93, 0.052)
    .cyl(mulberry, 0, 9.2, 5.09, 0.49, 15.61, 0.072)
    .cyl(gold, 0, 4.34, 5.09, 0.72, 1.56, 0.081)
  return b
}

function manometer(
  b: Batch,
  parent: T.Group,
  x: number,
  z: number,
  yaw: number,
) {
  b.setFrame(x, 0, z, yaw)
    .cyl(0xa54848, 0, -3.68, 0, 3.46, 21, 0.12)
    .cyl(mulberry, 0, 6.4, 0, 3.87, 1.42, 0.11)
    .cyl(gold, 0, 6.41, 0, 3.88, 0.56)
    .cyl(0xbc5141, 0, 10.5, 0, 1.28, 8, 0.107)
    .cyl(mulberry, 0, 14.38, 0, 1.71, 1.83, 0.089)
    .cyl(mulberry, 0, 2.14, 3.51, 2.89, 1.54, 0.112, half)
    .add(disc, cream, 0, 2.14, 4.36, 2.55, 2.55, 1)
    .cyl(gold, 0, 2.14, 4.77, 0.42, 0.36, 0.076, half)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.381
    b.box(
      i > 2 ? red : marine,
      1.93 * Math.sin(a),
      2.14 + 1.93 * Math.cos(a),
      4.415,
      0.177,
      0.51,
      0.091,
      0,
      0,
      0,
      -a,
    )
  }
  for (const y of [-2.89, -7.41]) b.cyl(0x643254, 0, y, 0, 3.6, 0.91, 0.104)
  const needle = new Batch()
    .box(red, 0.94, 0, 0, 2.13, 0.227, 0.16, 0.044)
    .mesh(parent, false)
  needle.position.set(x + 4.58 * Math.sin(yaw), 2.14, z + 4.58 * Math.cos(yaw))
  needle.rotation.y = yaw
  return needle
}

export function press(room: T.Group): Motion {
  const b = new Batch(),
    coils = new Batch()
  const machines: T.Mesh[] = [],
    gauges: T.Mesh[] = [],
    iron = steamIron().mesh(room, false)
  for (const side of sides) {
    b.setFrame()
      .box(0x853951, 26.6 * side, 1, -30, 2.5, 34, 155)
      .box(mulberry, 17.34 * side, -3.26, -30, 8.11, 2.74, 133, 0.124)
    for (let i = 1; i < 6; i++) {
      const z = -83 + 17 * i
      if (i % 2 === 0) {
        gauges.push(manometer(b, room, 19.32 * side, z, -side * 0.97))
        continue
      }
      b.setFrame(17.34 * side, -1.91, z)
        .box(gold, 0, 0, 0, 8.21, 0.69, 14.25, 0.065)
        .box(cream, 0, 0.36, 0, 7.93, 0.74, 13.9, 0.061)
        .box(0x307996, 0, 0.84, 0, 7.71, 0.57, 13.72, 0.068)
        .cyl(0x5e3048, 0, 18.87, 5.09, 1, 21, 0.082)
        .cyl(gold, 0, 9.27, 5.09, 1.18, 1.28, 0.093)
      const m = iron.clone()
      room.add(m)
      m.position.set(17.34 * side, 0, z)
      machines.push(m)
    }
    for (const y of [-6, 10.3, 12]) {
      b.setFrame(23.23 * side, y, -30).cyl(
        0xce6044,
        0,
        0,
        0,
        0.76,
        146,
        0.09,
        half,
      )
      for (let z = -66; z < 70; z += 18)
        b.add(bolt, gold, 0, 0, z, 1, 0.93, 1, 0.087, half)
    }
    b.setFrame(0, 0, -31 + side * 62, side === 1 ? Math.PI : 0)
      .box(0x70304a, 0, 3, 0, 53, 41, 2)
      .box(mulberry, 0, 2.06, 1.03, 29, 27, 2.4, 0.14)
      .box(ink, 0, 2.06, 2.37, 25, 24, 1.67, 0.093)
    coils
      .setFrame(0, 0, -31 + side * 62, side === 1 ? Math.PI : 0)
      .box(0xff4528, 0, 2.06, 3.24, 24, 23, 0.11)
    for (let i = -3; i <= 3; i++) {
      coils.add(sheet, 0xffd457, 0, 2.06 + i * 3, 3.41, 24, 1.13, 1)
      b.box(mulberry, i * 3.22, 2.06, 3.86, 0.78, 24.36, 0.68, 0.06)
    }
    for (const x of [-18, 18])
      gauges.push(
        manometer(b, room, x, -31 + side * 54, side === 1 ? Math.PI : 0),
      )
  }
  room.remove(iron)
  coils.setFrame().box(0xff5421, 0, -11.63, -30, 54, 1, 154)
  b.setFrame()
  for (let i = -18; i < 19; i++) {
    b.box(mulberry, 0, -8, i * 3.5 - 30, 34, 1.26, 1.76, 0.068)
    coils.box(0xffca3b, 0, -10.76, i * 3.5 - 30, 32, 0.67, 1.6)
  }
  b.mesh(room, false)
  coils.mesh(room, false, lit)
  const cloud = new Batch()
  for (const s of sides)
    for (let j = 0; j < 7; j++)
      cloud.add(
        puff,
        j % 2 ? ice : cream,
        s * (3.39 + 0.57 * Math.cos(j * 1.67)),
        0.72 * Math.sin(j * 1.4),
        -4 + j * 1.36,
        0.95,
        1.13,
        1.39,
      )
  const steam = machines.map((m) => cloud.mesh(room, false))
  return (t, d) => {
    const raised = d.pads[1].on
    const pressure = raised ? 2.98 : d.pads[0].on ? 0.51 : 1.36
    gauges.forEach((g, i) => {
      g.rotation.z =
        pressure +
        Math.cos(d.turn * 1.9 + i * 2.38) * (raised ? 0.061 : 0.48) +
        0.037 * Math.sin(t * 31)
    })
    machines.forEach((m, i) => {
      const phase = (d.turn * 1.9 + i * 2.38) % tau
      m.position.y =
        -0.78 + (raised ? 4.6 : 5 * Math.min(1, 1.3 * (1 - Math.cos(phase))))
      const p = steam[i]
      const f = phase / 2.64
      p.visible = !raised && f < 1
      if (p.visible) {
        p.position.set(m.position.x, -0.91 + 6.21 * f, m.position.z + 0.68 * f)
        const radius = Math.max(0.01, Math.sin(Math.PI * f))
        p.scale.set(1.13 + 0.16 * f, 1.72 * radius, radius)
      }
    })
  }
}
