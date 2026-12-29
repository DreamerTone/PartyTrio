import * as T from 'three'
import { Batch, ink, shape, accents } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { position } from '../../kit/world'
import type { State } from '../../kit/types'
import { center, type Match, warnings, solid, snap } from './rules'

const orange = 0xffab18,
  red = 0xff2c49,
  pale = 0xffffe4,
  blue = 0x5aeaff,
  steel = 0x565681
const half = Math.PI / 2
function plinth(c: number) {
  const b = new Batch()
  b.box(ink, 0, 0.034, 0, 2.76, 0.068, 2.54)
  for (const sign of [-1, 1]) {
    b.box(c, 0, 0.078, sign * 1.16, 2.68, 0.044, 0.14)
    b.box(c, sign * 1.23, 0.078, 0, 0.22, 0.044, 2.31)
  }
  return b
}
function bridge() {
  const b = new Batch()
  b.box(0x20bc95, 0, 0.082, 0, 2.26, 0.06, 2.14)
  for (const z of [-0.54, 0.37])
    for (const a of [-1, 1]) {
      b.box(pale, 0.41 * a, 0.13, z, 1.12, 0.042, 0.31, 0, 0, -a * 0.56)
    }
  return b
}
function propeller() {
  const b = new Batch()
  b.cyl(steel, 0, 0.116, 0, 0.96, 0.096, 0.029)
  for (let i = 0; i < 4; i++) {
    b.setFrame(0, 0, 0, i * half)
    b.add(
      shape.ball,
      blue,
      0.55,
      0.161,
      0.14,
      0.41,
      0.088,
      0.216,
      0.028,
      0,
      0.34,
    )
  }
  b.setFrame().cyl(orange, 0, 0.213, 0, 0.244, 0.182, 0.028)
  return b
}
function honey() {
  const b = new Batch()
  b.add(shape.ball, 0xe98911, 0, 0.105, 0, 1.16, 0.086, 1.08, 0.039)
  b.add(shape.ball, 0xffbe05, 0, 0.154, 0, 1.08, 0.078, 1.03)
  for (let n = 0; n < 6; n++) {
    b.setFrame(0, 0, 0, (n * Math.PI) / 3)
    b.add(shape.ball, 0xffcc16, 0.82, 0.14, 0.3, 0.33, 0.069, 0.33)
    if (n % 2) b.add(shape.ball, pale, 0.62, 0.216, 0.47, 0.18, 0.035, 0.072)
  }
  return b
}
function mitt() {
  const b = new Batch()
  b.box(0xaa1a42, -0.51, 0.49, 0, 0.57, 0.76, 1, 0.039)
  b.box(pale, -0.52, 0.68, 0, 0.31, 0.56, 1.06, 0.023)
  b.add(shape.ball, red, 0.28, 0.66, 0, 0.75, 0.69, 0.73, 0.054)
  b.add(shape.ball, 0xe31738, -0.1, 0.55, 0.61, 0.391, 0.383, 0.31, 0.042)
  b.add(shape.ball, 0xff92a5, 0.37, 1.22, 0.24, 0.28, 0.051, 0.122)
  return b
}
function barrel() {
  const b = new Batch()
  for (const [c, x, r, l] of [
    [steel, -0.05, 0.53, 1.39],
    [orange, 0.62, 0.61, 0.24],
    [ink, 0.751, 0.42, 0.055],
    [ink, -0.69, 0.575, 0.18],
    [orange, -0.75, 0.292, 0.114],
  ])
    b.cyl(c, x, 0.65, 0, r, l, 0.033, 0, half)
  b.add(shape.ball, steel, -0.68, 0.65, 0, 0.36, 0.51, 0.49, 0.027)
  for (const z of [-0.526, 0.526]) {
    b.cyl(0xc66f3a, -0.29, 0.33, z, 0.326, 0.17, 0.034, half)
    b.cyl(orange, -0.29, 0.33, z, 0.125, 0.201, 0.025, half)
  }
  return b
}
function braces() {
  const b = new Batch()
  for (let j = 0; j < 8; j++) {
    b.setFrame(0, 0, 0, (j * Math.PI) / 4)
    b.box(blue, 1.045, 0.64, 0, 0.065, 0.98, 0.19, 0.02)
    b.box(pale, 1.05, 1.17, 0, 0.1, 0.084, 0.62, 0.025)
  }
  return b
}

export function gadgets(scene: T.Scene) {
  const group = new Copies(scene)
  const bases = accents.map((col) => group.part(plinth(col)))
  const devices = [bridge, propeller, honey, mitt, barrel].map((draw) =>
    group.part(draw()),
  )
  const aim = new Batch()
  for (const side of [-1, 1])
    aim.box(
      pale,
      0.03,
      0.14,
      side * 0.14,
      0.446,
      0.055,
      0.127,
      0.024,
      0,
      side * 0.72,
    )
  const arrow = group.part(aim, 72)
  const warning = new Batch()
  for (let i = 0; i < 8; i++) {
    warning.setFrame(0, 0, 0, (i * Math.PI) / 4)
    warning.box(0xff4b24, 1.37, 0.09, 0, 0.174, 0.064, 0.76, 0.022)
    warning.box(0xfff180, 1.37, 0.132, 0, 0.174, 0.03, 0.325)
  }
  const flash = group.part(warning)
  const shot = group.part(
    new Batch()
      .add(shape.ball, ink, 0, 0, 0, 0.352, 0.352, 0.352, 0.025)
      .add(shape.ball, pale, 0, 0.204, 0.252, 0.109, 0.075, 0.07)
      .add(shape.ball, orange, -0.41, 0, 0, 0.225, 0.132, 0.132),
    64,
  )
  const stripes = new Batch()
  for (const side of [-1, 1]) {
    stripes.box(0xc8ffff, 0, 0.34, 0.42 * side, 1.2, 0.085, 0.094, 0.015)
    stripes.box(pale, 0.31, 0.71, 0.32 * side, 1.3, 0.065, 0.088, 0.013)
  }
  const wind = group.part(stripes)
  const shield = group.part(braces(), 3)
  const trail = group.part(
    new Batch()
      .box(0x25dffc, 0.47, 0.85, 1.18, 0.091, 0.079, 1.55, 0.015)
      .box(0x25dffc, -0.47, 0.85, 1.18, 0.091, 0.079, 1.55, 0.015)
      .box(pale, 0, 0.67, 1.7, 0.072, 0.144, 1.48, 0.015),
    3,
  )
  const pad = new Batch()
  for (let j = 0; j < 8; j++)
    pad
      .setFrame(0, 0, 0, (j * Math.PI) / 4)
      .box(ink, 0.53, 0.015, 0, 0.1, 0.02, 0.29)
  const landing = group.part(pad, 3)
  return (t: number, s: State) => {
    const d = s.data as Match
    group.begin()
    const actors = s.players.map((p) => position(p.id) || p)
    for (const a of d.pieces) {
      const { x, z } = center(a.tile)
      const owner = s.players.findIndex((p) => p.id === a.owner)
      const dir = a.kind === 1 && s.twist === 5 ? -a.dir : a.dir
      const yaw = dir < 0 ? Math.PI : 0
      const occupied = actors.some(
        (p) =>
          Math.abs(p.x - x) < 1.71 && Math.abs(p.z - z) < 1.68 && p.y < 1.6,
      )
      const pulse = a.windup ? 1 - a.windup / (warnings[a.kind] || 0.22) : 0
      const active = a.active > 0
      const danger = active || a.windup > 0
      bases[Math.max(0, owner)](x, 0, z)
      const toy = devices[a.kind]
      if (a.kind === 3) {
        const big = s.twist === 3
        const jab = active
          ? Math.sin(Math.PI * Math.min(1, a.active / 0.24))
          : 0
        const offset = occupied ? 0 : dir * 0.64 * jab
        const h = occupied
          ? 0.065
          : active
            ? 1 + jab * 0.28
            : a.windup
              ? 0.46 + pulse * 0.39
              : 0.54
        toy(x + offset, 0.062, z, yaw, big ? 1.39 : 0.89, h * (big ? 1.42 : 1))
      } else if (a.kind === 4) {
        toy(
          x - (active ? dir * 0.2 : 0),
          0.062,
          z,
          yaw,
          0.92,
          occupied ? 0.081 : a.windup ? 0.88 + pulse * 0.35 : 0.84,
        )
      } else if (a.kind === 1) {
        toy(x, 0, z, t * dir * (active ? 18 : 2), 1, occupied ? 0.6 : 1)
        if (active) wind(x + dir * (0.45 + Math.sin(t * 13) * 0.51), 0, z, yaw)
      } else
        toy(
          x,
          0,
          z,
          0,
          1,
          a.kind === 2 ? (occupied ? 0.74 : 1 + 0.14 * Math.sin(t * 5)) : 1,
        )
      if ([1, 3, 4].includes(a.kind))
        for (const sign of [-1, 1])
          arrow(x + dir * 0.86, 0.038, z + 0.81 * sign, yaw)
      if (danger) flash(x, 0.056, z, 0, 0.88 + 0.116 * Math.sin(t * 22))
    }
    for (const b of d.balls) shot(b.x, b.y, b.z, b.vx > 0 ? 0 : Math.PI)
    for (const p of s.players) {
      const r = d.racers[p.id]
      const { x, y, z } = position(p.id) || p
      if (!r || y < -0.1) continue
      if (r.brace > 0 || r.guard > 0) shield(x, y, z, t * 1.65)
      if (r.dash > 0) trail(x, y, z, p.angle)
      if (
        y > 0.23 &&
        Math.abs(x) < 8 &&
        (Math.abs(z) >= 19.5 || solid(d, snap(p)))
      )
        landing(x, 0.12, z)
    }
    group.end()
  }
}
