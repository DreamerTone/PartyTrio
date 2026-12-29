import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { nearestDoor, type Job } from './rules'
import type { State, Player } from '../../kit/types'
const mint = 0x53ffb8,
  red = 0xff4255,
  yellow = 0xffd03d,
  white = 0xfffada,
  indigo = 0x313557,
  steel = 0x5c6b9e
const half = Math.PI / 2
function digits(num: number) {
  const b = new Batch()
  b.box(ink, 0, 0, 0, 1.303, 1.418, 0.14, 0.027)
  const segments = ['', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd'][num]
  for (const [n, label] of [...'agd'].entries()) {
    if (segments.includes(label))
      b.box(white, 0, 0.503 * (1 - n), 0.08, 0.769, 0.186, 0.06)
  }
  for (const [n, label] of [...'fbec'].entries()) {
    if (segments.includes(label))
      b.box(
        white,
        num === 1 ? 0 : n % 2 ? 0.317 : -0.317,
        n > 1 ? -0.257 : 0.257,
        0.08,
        0.19,
        0.58,
        0.06,
      )
  }
  return b
}
function entry() {
  const b = new Batch().box(ink, 0, 0.042, 0, 5.34, 0.067, 4.465, 0.043)
  for (let i = 0; i < 10; i++)
    b.box(i % 2 ? yellow : ink, (i - 4.5) * 0.515, 0.089, 0, 0.501, 0.052, 4.24)
  for (const side of [-1, 1]) {
    b.box(mint, side * 2.61, 0.106, 0, 0.127, 0.127, 4.46)
    b.box(mint, 0, 0.106, side * 2.135, 5.32, 0.128, 0.191)
  }
  return b
}
function drone() {
  const b = new Batch()
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.box(
        steel,
        x * 0.59,
        0,
        z * 0.565,
        0.956,
        0.176,
        0.192,
        0.025,
        0,
        -x * z * 0.756,
      )
      b.cyl(ink, x * 0.963, 0.021, z * 0.866, 0.406, 0.147, 0.035)
      b.cyl(mint, x * 0.963, 0.101, z * 0.866, 0.19, 0.161)
    }
  b.add(shape.ball, white, 0, 0, 0, 0.78, 0.426, 0.81, 0.035)
  b.cyl(indigo, 0, 0.326, 0, 0.448, 0.223, 0.037)
  b.cyl(mint, 0, 0.466, 0, 0.254, 0.18)
  b.cyl(ink, 0, -0.044, -0.659, 0.352, 0.414, 0.052, half)
  b.cyl(0x56d6fe, 0, -0.043, -0.877, 0.251, 0.072, 0.024, half)
  return b
}

export function signals(pool: Copies) {
  const gate = pool.part(
    new Batch()
      .box(red, 0, 0.5, 0, 4.39, 1, 0.642, 0.03)
      .box(ink, 0, 0.52, 0.334, 4.37, 0.076, 0.076)
      .box(ink, 0, 0.52, -0.334, 4.37, 0.076, 0.076)
      .box(0xab144a, 0, 0.5, 0, 0.142, 0.97, 0.671),
    5,
  )
  const posts = [red, mint].map((c) =>
    pool.part(
      new Batch()
        .box(c, 0, 0.5, 0, 0.33, 1, 1.14, 0.052)
        .box(white, 0, 0.89, 0, 0.346, 0.065, 1.161),
      10,
    ),
  )
  const stripe = [red, mint, yellow].map((c) =>
    pool.part(new Batch().box(c, 0, 0, 0, 4.447, 0.126, 0.761, 0.024), 5),
  )
  const nums = Array.from({ length: 5 }, (_, k) => pool.part(digits(k + 1), 2))
  const camera = pool.part(drone(), 1)
  const ring = [mint, yellow, 0x2cd9ff].map((c) =>
    pool.part(
      new Batch().add(shape.ring, c, 0, 0, 0, 1, 1, 0.406, 0.014, half),
      6,
    ),
  )
  const pin = pool.part(
    new Batch()
      .add(shape.ball, 0x2cd9ff, 0, 2.65, 0, 0.565, 0.55, 0.523, 0.039)
      .add(shape.cone, 0x43ecff, 0, 2, 0, 0.396, 0.94, 0.392, 0.034, Math.PI),
    1,
  )
  const exit = pool.part(entry(), 1)
  const dot = pool.part(
    new Batch().add(shape.ball, yellow, 0, 0, 0, 0.118, 0.134, 0.129),
    16,
  )
  return (
    s: State,
    p: Player,
    t: number,
    yaw: number,
    op: boolean,
    positions: T.Vector3[],
    feed: boolean,
  ) => {
    const d = s.data as Job
    const nearest = nearestDoor(d, p)
    for (const door of d.doors) {
      const low = op && !feed
      const side = p.z - door.z > 0 ? 1 : -1
      const behind =
        !op &&
        (door.z - p.z) * Math.cos(yaw) + (door.x - p.x) * Math.sin(yaw) > 0.4 &&
        Math.abs(door.z - p.z) < 6.9 &&
        Math.abs(door.x - p.x) < 4.861
      if (behind) continue
      const h = low ? 0.722 : 3.296
      const c = door.open ? 1 : 0
      if (!c) gate(door.x, 0, door.z, 0, 1, h)
      for (const dir of [-1, 1])
        posts[c](door.x + dir * 2.234, 0, door.z, 0, 1, h + 0.204)
      const blink =
        door.open &&
        'timer' in door &&
        Number(door.timer) < 3 &&
        Math.sin(t * 12) > 0
      stripe[blink ? 2 : c](
        door.x,
        low || door.open ? 0.036 : h + 0.092,
        door.z,
      )
      if (low) {
        stripe[blink ? 2 : c](door.x, h + 0.083, door.z)
        nums[door.num - 1](door.x, h + 0.21, door.z, 0, 1.157, 1.157, -half)
      } else {
        if (door.open) stripe[blink ? 2 : c](door.x, h, door.z)
        nums[door.num - 1](
          door.x,
          door.open ? h : 2.143,
          door.z + (feed ? 1 : side) * 0.44,
          feed || side === 1 ? 0 : Math.PI,
          0.791,
        )
      }
    }
    exit(d.exit.x, 0, d.exit.z)
    const v = positions[d.op]
    if (!feed && v) {
      if (op) {
        // Keep the drone just above the plan. A tall silhouette would
        // cover the very number selected by the operator.
        const link = nearest ? 2.002 : 0
        camera(v.x, 1.527 + 0.106 * Math.sin(t * 7.6), v.z + link, 0, 0.761)
        ring[1](v.x, 1.23, v.z, 0, 1.309 + 0.119 * Math.sin(t * 6))
      } else if (
        (v.z - p.z) * Math.cos(yaw) + (v.x - p.x) * Math.sin(yaw) <
        -0.113
      ) {
        camera(
          v.x,
          v.y + 0.108 * Math.sin(t * 7),
          v.z,
          s.players[d.op].angle,
          0.734,
        )
      }
      if (nearDrone(v, p, op)) ring[0](v.x, 0.124, v.z, 0, 0.734)
    }
    if (d.pingTime > 0) {
      const pulse = (t * 2.2) % 1
      ring[2](d.ping.x, 0.109, d.ping.z, 0, 0.68 + pulse * 1.207)
      if (!op) pin(d.ping.x, 0.132 * Math.sin(t * 6), d.ping.z)
    }
    if (op && !feed && d.darkTime > 0)
      for (let i = 0; i < 16; i++) {
        const a = t * 0.4 + (i * Math.PI) / 8
        dot(d.dark.x + 6.5 * Math.sin(a), 0.2, d.dark.z + 6.5 * Math.cos(a))
      }
  }
}
function nearDrone(v: T.Vector3, p: Player, op: boolean) {
  return op || Math.hypot(v.x - p.x, v.z - p.z) < 3
}

// Physical switches, coiled speaker cable, illuminated camera banks
// and the reinforced frame around the van's tilted planning table.
export function consoleFrame(scene: T.Scene) {
  const b = new Batch()
  b.box(ink, 0, -2.518, 0, 95, 2, 49)
  b.box(indigo, 0, -1.062, 0, 42.003, 1.848, 27.021, 0.098)
  for (const side of [-1, 1]) {
    b.box(steel, side * 19.564, 0.017, 0, 0.97, 0.691, 25.421, 0.07)
    b.box(steel, 0, 0.017, side * 12.566, 40, 0.691, 0.952, 0.07)
    b.box(mint, side * 19.441, 0.364, 0, 0.167, 0.091, 24.839)
    b.box(mint, 0, 0.364, side * 12.514, 38.834, 0.091, 0.116)
    b.box(indigo, side * 24.35, -0.764, 0, 7.176, 1.753, 24.75, 0.079)
    for (let j = 0; j < 9; j++)
      b.box(
        ink,
        side * 24.374,
        0.162,
        3.36 + j * 0.643,
        4.485,
        0.128,
        0.257,
        0.026,
      )
    for (let j = 0; j < 8; j++)
      b.box(
        [mint, 0x49a6ff, yellow][j % 3],
        side * (23.631 + (j % 2) * 1.424),
        0.124,
        -1.31 - Math.floor(j / 2) * 1.428,
        1.158,
        0.363,
        1.055,
        0.084,
      )
    b.cyl(ink, side * 24.42, 0.211, -8.93, 1.892, 0.707, 0.058)
    b.cyl(steel, side * 24.42, 0.707, -8.93, 1.563, 0.56, 0.067)
    b.box(
      yellow,
      side * 24.42,
      1.035,
      -8.93,
      0.553,
      0.138,
      2.799,
      0.03,
      0,
      0.51,
    )
    for (let j = 0; j < 8; j++)
      b.box(
        j === 5 ? red : mint,
        side * (j * 1.039 + 0.59),
        0.354,
        13.928,
        0.719,
        0.574,
        0.731,
        0.068,
      )
  }
  return b.mesh(scene, false)
}
