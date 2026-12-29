import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Match } from './rules'

const pink = 0xff4c87,
  peach = 0xff90a4,
  milk = 0xfff5d2,
  mint = 0x4be5cb
const sea = 0x16889a,
  sun = 0xffc23c,
  silver = 0xdadcf7,
  windowBlue = 0x42547a
const half = Math.PI / 2

function pastryVan() {
  const b = new Batch()
  // Low chassis and two-tone panel van, with a shorter cab at the front.
  b.box(ink, 0, 0.47, 0, 1.87, 0.29, 3.42, 0.033)
    .box(mint, 0, 0.83, 0, 2.06, 0.77, 3.56, 0.042)
    .box(milk, 0, 1.649, 0.626, 2.04, 1.095, 2.31, 0.036)
    .box(milk, 0, 1.51, -1.054, 2.02, 0.883, 1.014, 0.03)
    .box(milk, 0, 1.1, -1.516, 2.06, 0.29, 0.51, 0.036)
    .box(windowBlue, 0, 1.587, -1.579, 1.78, 0.541, 0.083, 0.033, -0.123)
    .box(
      0x6b9ebd,
      -0.474,
      1.574,
      -1.625,
      0.278,
      0.377,
      0.022,
      0,
      -0.123,
      0,
      0.32,
    )
    .box(pink, 0, 2, -1.051, 2.101, 0.12, 1.211, 0.036)
    .box(pink, 0, 2.22, 0.634, 2.184, 0.16, 2.416, 0.036)
    .box(silver, 0, 0.483, 1.791, 2.101, 0.197, 0.176, 0.032)
    .box(silver, 0, 0.483, -1.791, 2.101, 0.197, 0.176, 0.032)
    .box(ink, 0, 0.808, -1.788, 0.802, 0.271, 0.125, 0.027)
    .box(milk, 0, 0.809, -1.856, 0.606, 0.069, 0.065)
  for (const side of [-1, 1]) {
    b.box(sun, side * 0.789, 0.832, -1.805, 0.334, 0.234, 0.131, 0.027)
      .box(milk, side * 0.791, 0.846, -1.879, 0.227, 0.147, 0.032)
      .box(windowBlue, side * 1.017, 1.575, -1.037, 0.062, 0.534, 0.749, 0.026)
      .box(ink, side * 1.113, 1.351, -1.344, 0.241, 0.077, 0.076)
      .box(mint, side * 1.235, 1.414, -1.363, 0.147, 0.236, 0.167, 0.021)
      .box(pink, side * 1.053, 1.121, 0.128, 0.059, 0.108, 3.245, 0.013)
      .box(windowBlue, side * 1.039, 1.659, 0.656, 0.06, 0.67, 1.906, 0.024)
      .box(silver, side * 1.117, 1.339, 0.644, 0.239, 0.081, 1.995, 0.021)
      .box(pink, side * 0.854, 0.825, 1.807, 0.226, 0.339, 0.106, 0.028)
      .box(sun, side * 0.856, 0.738, 1.872, 0.168, 0.084, 0.038)
    for (let j = -3; j <= 3; j++) {
      const z = 0.657 + j * 0.282
      b.box(
        j % 2 ? pink : milk,
        side * 1.109,
        1.947,
        z,
        0.396,
        0.135,
        0.281,
        0.012,
        0,
        0,
        -0.293 * side,
      )
    }
    for (let j = -1; j <= 1; j++)
      b.box(
        [peach, mint, sun][j + 1],
        side * 1.114,
        1.469,
        0.63 + j * 0.423,
        0.13,
        0.173,
        0.319,
        0.012,
      )
  }
  // Back hatch with a smiling face, air vents and a candy-striped visor.
  b.box(0x362450, 0, 1.622, 1.796, 1.687, 0.744, 0.085, 0.03)
  for (const s of [-1, 1]) {
    b.add(shape.ball, 0xffffff, s * 0.368, 1.631, 1.877, 0.081, 0.156, 0.049)
    b.add(shape.ball, peach, s * 0.582, 1.487, 1.871, 0.102, 0.042, 0.044)
  }
  b.add(
    new T.TorusGeometry(1, 0.23, 4, 8, Math.PI),
    milk,
    0,
    1.577,
    1.873,
    0.15,
    0.116,
    0.128,
    0,
    0,
    0,
    Math.PI,
  )
  for (let i = -3; i <= 3; i++)
    b.box(
      i % 2 ? pink : milk,
      i * 0.282,
      2.077,
      1.818,
      0.285,
      0.164,
      0.203,
      0.014,
    )
  b.box(sea, 0, 0.861, 1.826, 1.224, 0.231, 0.086, 0.024)
  for (let i = -2; i <= 2; i++)
    b.box(milk, i * 0.211, 0.861, 1.891, 0.112, 0.127, 0.035)
  return b
}

function roof() {
  // Three flavours in a waffle bowl. Toppings sit on the scoops.
  const b = new Batch()
  b.cyl(pink, 0, 0.037, 0, 0.55, 0.095, 0.023)
  b.add(
    new T.CylinderGeometry(1, 0.61, 1, 12),
    sun,
    0,
    0.201,
    0,
    0.687,
    0.339,
    0.687,
    0.027,
  )
  for (let j = 0; j < 12; j++) {
    b.setFrame(0, 0, 0, (Math.PI * j) / 6)
    b.box(
      0xca6b2a,
      0,
      0.215,
      0.58,
      0.168,
      0.248,
      0.043,
      0.009,
      -0.658,
      0,
      0.321,
    )
  }
  b.setFrame()
  b.oval(mint, -0.303, 0.472, 0, 0.407, 0.378, 0.391, 0.031)
    .oval(milk, 0.293, 0.467, 0, 0.402, 0.345, 0.418, 0.031)
    .oval(peach, 0, 0.781, 0.02, 0.428, 0.399, 0.406, 0.03)
    .add(shape.ball, 0xea2448, 0.003, 1.192, 0.044, 0.146, 0.143, 0.136, 0.022)
    .box(ink, 0.029, 1.345, 0.042, 0.031, 0.227, 0.034, 0, 0.22, 0, -0.422)
  for (let j = 0; j < 8; j++) {
    b.setFrame(0, 0.897, 0, (j * Math.PI) / 4)
    b.box(
      [sun, milk, 0xee2857, mint][j % 4],
      0,
      0,
      0.399,
      0.128,
      0.049,
      0.046,
      0.005,
      0,
      0,
      Math.sin(j * 7),
    )
  }
  return b
}

function tire() {
  return new Batch()
    .cyl(ink, 0, 0, 0, 0.399, 0.204, 0.019, 0, half)
    .cyl(milk, 0, 0, 0, 0.283, 0.233, 0.018, 0, half)
    .cyl(pink, 0, 0, 0, 0.154, 0.263, 0.014, 0, half)
    .box(milk, 0, 0.076, 0.03, 0.285, 0.053, 0.049)
}

export function van(scene: T.Scene) {
  const parts = new Copies(scene)
  const body = parts.part(pastryVan(), 1, true)
  const sundae = parts.part(roof(), 1, true)
  const wheel = parts.part(tire(), 4, true)
  const exhaust = parts.part(
    new Batch().add(shape.ball, 0xffffec, 0, 0, 0, 1, 1, 1, 0.056),
    6,
  )
  return (t: number, d: Match, cut: boolean) => {
    const { x, z } = d.truck
    const wiggle = d.moving ? Math.sin(t * 19) * 0.021 : 0
    const yaw =
      (d.route < 0 ? 0 : d.route === 1 ? -1 : 1) *
      Math.cos(d.progress * Math.PI) *
      0.132
    const at = (a: number, b: number) => ({
      x: x + a * Math.cos(yaw) + b * Math.sin(yaw),
      z: z - a * Math.sin(yaw) + b * Math.cos(yaw),
    })
    parts.begin()
    body(x, wiggle, z, yaw)
    const r = at(0, 0.614)
    if (!cut) sundae(r.x, 2.297 + wiggle, r.z, yaw, 1, 1, 0, wiggle * 1.48)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = at(sx * 1.008, 1.082 * sz)
        wheel(p.x, 0.405, p.z, yaw, 1, 1, -d.progress * 84)
      }
      if (d.moving)
        for (let n = 0; n < 3; n++) {
          const f = (n / 3 + t * 1.71) % 1
          const p = at(sx * (0.831 + 0.165 * f), 1.76 + f * 0.936)
          exhaust(p.x, 0.246 + f * 0.285, p.z, 0, 0.148 * (1 - f) + 0.031)
        }
    }
    parts.end()
  }
}
