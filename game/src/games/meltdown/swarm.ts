import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Match } from './rules'

const fire = 0xff5529,
  yolk = 0xffbf16,
  white = 0xfff9dd,
  blue = 0x6ee8ff
const half = Math.PI / 2
const gem = new T.OctahedronGeometry(1)
const rim = new T.TorusGeometry(1, 0.048, 4, 18)
const cog = new T.CylinderGeometry(1, 1, 1, 8)
function firebug() {
  const b = new Batch()
  b.add(shape.ball, fire, 0, 0.667, 0, 0.528, 0.572, 0.478, 0.043)
    .add(
      shape.cone,
      fire,
      -0.072,
      1.282,
      0.04,
      0.321,
      0.686,
      0.247,
      0.034,
      0,
      0,
      0.306,
    )
    .add(
      shape.cone,
      yolk,
      0.17,
      1.177,
      0.151,
      0.209,
      0.467,
      0.24,
      0.026,
      0,
      0,
      -0.248,
    )
    .add(shape.ball, 0xffab15, 0, 0.61, 0.241, 0.45, 0.396, 0.282, 0.026)
    .box(ink, 0, 0.493, 0.514, 0.166, 0.051, 0.031)
  for (const side of [-1, 1]) {
    b.add(
      shape.ball,
      0x9b2448,
      side * 0.231,
      0.13,
      0.105,
      0.167,
      0.13,
      0.184,
      0.023,
    )
      .add(
        shape.ball,
        white,
        side * 0.192,
        0.679,
        0.471,
        0.164,
        0.177,
        0.081,
        0.019,
      )
      .box(ink, side * 0.161, 0.647, 0.55, 0.082, 0.127, 0.046)
      .box(
        ink,
        side * 0.209,
        0.826,
        0.516,
        0.318,
        0.071,
        0.105,
        0,
        0,
        0,
        side * 0.411,
      )
  }
  return b
}
function shell() {
  const b = new Batch()
  b.box(0x703c63, 0, 0.95, 0.423, 0.887, 0.166, 0.313, 0.023)
  for (const side of [-1, 1]) {
    b.box(
      0x703c63,
      0.474 * side,
      0.784,
      0.122,
      0.256,
      0.471,
      0.555,
      0.039,
      0,
      0,
      0.113 * side,
    )
    b.add(
      shape.cone,
      white,
      0.629 * side,
      1.136,
      0.147,
      0.154,
      0.56,
      0.139,
      0.023,
      0,
      0,
      -0.472 * side,
    )
    b.box(yolk, side * 0.299, 0.949, 0.593, 0.091, 0.091, 0.056)
  }
  return b
}
function star() {
  const b = new Batch()
  b.oval(fire, 0, 0, 0, 1.626, 1.626, 1.237, 0.058)
    .oval(yolk, 0, -0.112, 0.265, 1.446, 1.386, 1.263, 0.045)
    .oval(ink, 0, -0.467, 1.483, 0.635, 0.348, 0.094)
    .oval(0xf74768, 0, -0.603, 1.555, 0.348, 0.14, 0.043)
  for (const side of [-1, 1]) {
    b.oval(
      white,
      0.566 * side,
      0.366,
      1.363,
      0.428,
      0.462,
      0.172,
      0.043,
      0,
      side * 0.334,
    )
      .oval(ink, 0.45 * side, 0.242, 1.54, 0.153, 0.215, 0.071)
      .oval(0xffffff, 0.439 * side, 0.312, 1.604, 0.055, 0.073, 0.029)
      .box(
        ink,
        0.569 * side,
        0.705,
        1.529,
        0.976,
        0.162,
        0.207,
        0,
        0,
        side * 0.391,
        side * 0.454,
      )
      .add(
        shape.cone,
        white,
        0.407 * side,
        -0.333,
        1.584,
        0.112,
        0.259,
        0.088,
        0.016,
        0,
        0,
        Math.PI,
      )
      .oval(
        0xe6472f,
        0.983 * side,
        -0.286,
        1.232,
        0.213,
        0.115,
        0.085,
        0,
        0,
        side * 0.621,
      )
  }
  return b
}
function beams() {
  const b = new Batch()
  for (let j = 0; j < 12; j++) {
    b.setFrame(0, 0, 0, 0, 0, (j * Math.PI) / 6)
    b.add(
      shape.cone,
      j % 2 ? fire : yolk,
      0,
      1.975,
      0,
      0.453,
      j % 2 ? 1.024 : 1.457,
      0.383,
      0.046,
      0,
      0,
      0.133,
    )
  }
  return b
}
function breaker() {
  const b = new Batch()
  b.box(0xffbc30, 0, 0.151, 0, 18, 0.236, 0.531, 0.032)
  for (let j = -9; j < 9; j++) {
    b.box(fire, j + 0.5, 0.375, 0, 1.019, 0.245, 0.292, 0.024)
    b.add(
      shape.cone,
      j % 2 ? fire : yolk,
      j + 0.5,
      0.522,
      0,
      0.373,
      0.388,
      0.132,
      0.024,
      0,
      0,
      -0.112,
    )
    b.box(0xfff4a2, j + 0.5, 0.162, 0.274, 0.514, 0.102, 0.011)
  }
  return b
}
export function swarm(scene: T.Scene) {
  const parts = new Copies(scene)
  const mob = parts.part(firebug(), 12)
  const armour = parts.part(shell(), 12)
  const ice = parts.part(
    new Batch().add(gem, blue, 0, 0, 0, 0.154, 0.438, 0.187, 0.017),
    60,
  )
  const frost = parts.part(
    new Batch().add(rim, blue, 0, 0, 0, 1, 1, 1, 0.016, half),
    16,
  )
  const sun = parts.part(star(), 1, true)
  const rays = parts.part(beams(), 1, true)
  const wave = parts.part(breaker(), 1)
  const beam = parts.part(
    new Batch()
      .add(cog, fire, 0, 0, 0, 0.328, 1, 0.327, 0.032)
      .add(cog, 0xfffd99, 0, 0, 0.203, 0.187, 1, 0.188),
    1,
  )
  const windup = parts.part(
    new Batch().add(rim, 0xffad13, 0, 0, 0, 1, 1, 1, 0.018),
    4,
  )
  const shadow = parts.part(
    new Batch().add(cog, 0x795064, 0, 0, 0, 1, 0.011, 0.81),
    12,
  )
  const pop = parts.part(
    new Batch().add(gem, white, 0, 0, 0, 0.126, 0.123, 0.123, 0.012),
    60,
  )
  return (t: number, d: Match, yaw: number) => {
    parts.begin()
    for (const e of d.enemies) {
      const { x, z } = e
      const beat = e.frozen ? 0 : Math.abs(Math.sin(t * 9 + e.id * 2))
      const k = e.boss ? 2.4 : e.brute ? 1.35 : 1
      const hit = Math.sin((Math.PI * e.hit) / 0.22)
      const angle = Math.atan2(d.truck.x - x, d.truck.z - z)
      if (e.boss) {
        const y = e.y + 0.841 + beat * 0.073
        const a = d.charge ? 1 + 0.079 * Math.cos(t * 25) : 1
        sun(x, y, z, yaw, a, a * (1 - 0.126 * hit))
        rays(x, y, z, yaw, a, a, 0, t * (d.charge ? 2.75 : 0.453))
        if (d.charge > 0)
          for (let j = 0; j < 3; j++)
            windup(x, y, z, yaw, 1.91 + ((j * 0.513 + t * 1.17) % 1.49))
        if (d.beam > 0) {
          const y0 = 1.88
          const dx = d.truck.x - x,
            dz = d.truck.z - z
          const r = Math.hypot(dx, dz)
          beam(
            (x + d.truck.x) / 2,
            (y + y0) / 2,
            (z + d.truck.z) / 2,
            angle,
            1,
            Math.hypot(r, y - y0),
            Math.atan2(r, y0 - y),
          )
        }
      } else {
        const scale = k * (1 + 0.118 * hit)
        const h = k * (1 - 0.16 * hit + 0.057 * beat)
        const roll = 0.054 * Math.sin(t * 15 + e.id) + (e.shoved ? 0.33 : 0)
        mob(x, 0.08 * beat, z, angle, scale, h, 0, roll)
        if (e.brute) armour(x, 0.08 * beat, z, angle, scale, h, 0, roll)
      }
      shadow(x, 0.035, z, angle, k * 0.465)
      if (e.slow || e.frozen) frost(x, 0.118, z, angle, k * 0.661)
      if (e.frozen > 0)
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4
          ice(
            x + Math.sin(a) * 0.546 * k,
            0.393 * k,
            z + Math.cos(a) * 0.546 * k,
            a,
            k,
            k,
            0.295,
          )
        }
      if (e.hit > 0)
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + e.id
          const size = k * (1 - e.hit / 0.22)
          pop(
            x + Math.sin(a) * size,
            e.y + 0.31 + hit * 0.478,
            z + Math.cos(a) * size,
            a,
            k * hit,
          )
        }
    }
    if (d.wave >= -24) wave(0, 0, d.wave, 0, 1, 1 + 0.142 * Math.sin(t * 14))
    parts.end()
  }
}
