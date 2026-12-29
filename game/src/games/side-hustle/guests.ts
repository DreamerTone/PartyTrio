import * as T from 'three'
import { Batch, shape, ink } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Market, Guest } from './rules'
import { coin, cream, butter, rose, honey } from './snacks'

const tones = [0xffad42, 0x65d3ff, 0xa98bf9, 0xff8390],
  coats = [0x4e47c5, 0x087e7e, 0xfa5662, 0xffd74d]
const half = Math.PI / 2,
  chunk = new T.CylinderGeometry(0.77, 1, 1, 8)
function tourist(k: number) {
  const b = new Batch(),
    tone = tones[k],
    coat = coats[k]
  b.add(chunk, coat, 0, 0.456, 0, 0.414, 0.535, 0.343, 0.033)
  b.add(shape.ball, tone, 0, 0.947, 0.008, 0.497, 0.42, 0.436, 0.041)
  b.add(shape.ball, cream, 0, 0.838, 0.312, 0.283, 0.142, 0.159)
  b.box(ink, 0, 0.898, 0.46, 0.118, 0.085, 0.049, 0.009)
  for (const side of [-1, 1]) {
    b.add(
      shape.ball,
      tone,
      side * 0.308,
      1.235,
      -0.069,
      0.148,
      0.18,
      0.128,
      0.026,
    )
    b.box(cream, side * 0.189, 1.034, 0.382, 0.155, 0.174, 0.056, 0.019)
    b.box(ink, side * 0.168, 1.022, 0.415, 0.079, 0.127, 0.042)
    b.add(
      shape.ball,
      tone,
      side * 0.38,
      0.507,
      0.067,
      0.125,
      0.186,
      0.139,
      0.023,
      0,
      0,
      side * 0.309,
    )
  }
  b.add(chunk, coat, 0, 1.306, 0, 0.337, 0.192, 0.293, 0.034)
  b.box(cream, 0, 1.227, 0.15, 0.764, 0.078, 0.534, 0.022)
  if (k % 2) b.add(shape.ball, rose, 0, 1.435, 0, 0.102, 0.105, 0.11, 0.016)
  return b
}
function order(kind: number, rich: boolean) {
  const b = new Batch()
  b.box(cream, 0, 0, 0, 1.327, 0.894, 0.104, 0.046)
  b.add(shape.prism, ink, 0, -0.485, 0, 0.137, 0.082, 0.143, 0, half, Math.PI)
  b.setFrame(-0.226, 0, 0.109, 0, 0, kind ? -0.083 : 0.169)
  if (kind) {
    b.box(honey, 0, 0, 0, 0.634, 0.634, 0.067, 0.027)
    for (const k of [-1, 0, 1]) {
      b.box(butter, k * 0.196, 0, 0.059, 0.06, 0.612, 0.043)
      b.box(butter, 0, k * 0.196, 0.053, 0.612, 0.06, 0.046)
    }
  } else {
    b.box(honey, 0, -0.243, 0, 0.096, 0.212, 0.058, 0.014)
    b.box(rose, 0, 0.072, 0, 0.45, 0.518, 0.076, 0.031)
    for (const k of [-1, 1])
      b.box(0xaa174e, k * 0.09, 0.068, 0.054, 0.058, 0.28, 0.039)
  }
  b.setFrame()
  for (let j = 0; j < (rich ? 2 : 1); j++)
    coin(b, 0.38, rich ? j * 0.397 - 0.198 : 0, 0.12, 0.16)
  return b
}
function gull() {
  const b = new Batch()
  b.add(shape.ball, 0x8b90dc, 0, 0.297, 0, 0.232, 0.23, 0.367, 0.026)
  b.add(shape.ball, 0x5979a3, 0, 0.53, 0.169, 0.199, 0.233, 0.24, 0.023)
  b.add(shape.cone, butter, 0, 0.5, 0.443, 0.104, 0.213, 0.112, 0.022, half)
  for (const side of [-1, 1]) {
    b.box(ink, side * 0.134, 0.564, 0.326, 0.073, 0.075, 0.073)
    b.box(
      0xf4f4fa,
      side * 0.287,
      0.345,
      0.01,
      0.284,
      0.08,
      0.316,
      0.019,
      0,
      0,
      side * 0.6,
    )
    b.box(butter, side * 0.075, 0.052, 0.039, 0.082, 0.091, 0.232)
  }
  return b
}
function mime() {
  const b = new Batch()
  b.add(shape.ball, cream, 0, 1.245, 0, 0.446, 0.459, 0.409, 0.034)
  b.cyl(ink, 0, 1.626, 0, 0.456, 0.196, 0.019, 0, 0.172)
  b.add(shape.ball, rose, 0, 1.163, 0.412, 0.082, 0.075, 0.091)
  for (let j = 0; j < 5; j++)
    b.box(j % 2 ? cream : ink, 0, 0.415 + j * 0.111, 0, 0.63, 0.114, 0.552)
  for (const k of [-1, 1]) {
    b.box(ink, k * 0.168, 1.331, 0.392, 0.094, 0.146, 0.077)
    b.box(ink, k * 0.141, 0.185, 0, 0.162, 0.317, 0.216, 0.02)
    b.box(ink, k * 0.171, 0.073, 0.056, 0.246, 0.121, 0.343, 0.014)
    b.box(ink, k * 0.412, 0.816, 0.171, 0.152, 0.173, 0.615)
    b.add(shape.ball, cream, k * 0.429, 0.915, 0.424, 0.161, 0.187, 0.149, 0.02)
  }
  return b
}
function shaker() {
  const b = new Batch()
  b.add(chunk, cream, 0, 0.46, 0, 0.373, 0.8, 0.355, 0.035)
  b.cyl(0x7272ad, 0, 0.895, 0, 0.341, 0.236, 0.031)
  for (const x of [-1, 0, 1])
    b.box(ink, x * 0.137, 1.016, 0, 0.062, 0.021, 0.064)
  b.box(rose, 0, 0.451, 0.319, 0.327, 0.303, 0.037)
  b.box(cream, 0, 0.457, 0.349, 0.177, 0.052, 0.031)
  return b
}
export function guests(scene: T.Scene) {
  const group = new Copies(scene),
    people = tones.map((_, k) => group.part(tourist(k), 12, true)),
    foot = group.part(
      new Batch().box(ink, 0, 0.124, 0.058, 0.218, 0.222, 0.276, 0.033),
      24,
      true,
    ),
    wants = [0, 1, 2, 3].map((k) => group.part(order(k % 2, k >= 2), 12)),
    bird = group.part(gull(), 9, true),
    joker = group.part(mime(), 3, true),
    salt = group.part(shaker(), 6, true)
  const cash = group.part(
    new Batch()
      .cyl(butter, 0, 0, 0, 0.205, 0.095, 0.026, half)
      .box(0xce671d, 0, 0, 0.061, 0.081, 0.204, 0.025),
    12,
  )
  const last = new Map<number, { x: number; z: number; angle: number }>()
  function pose(g: Guest) {
    const old = last.get(g.id)
    let angle = g.target >= 0 ? 0 : Math.sign(g.vx) * 1.03
    if (old) {
      const x = g.x - old.x,
        z = g.z - old.z
      angle =
        Math.hypot(x, z) > 0.001 ? Math.atan2(x, z) : g.wait ? 0 : old.angle
    }
    last.set(g.id, { x: g.x, z: g.z, angle })
    return angle
  }
  return (t: number, d: Market, yaw: number) => {
    group.begin()
    for (const id of last.keys())
      if (!d.guests.some((g) => g.id === id)) last.delete(id)
    for (const g of d.guests) {
      const a = pose(g),
        phase = g.id + t * (g.target < 0 ? 9 : 16)
      const tilt = g.wait ? 0.078 * Math.sin(t * 8) : 0.051 * Math.sin(phase)
      const bob = 0.033 * Math.abs(Math.sin(phase))
      people[g.id % 4](g.x, bob, g.z, a, 1, 1, 0, tilt)
      for (const k of [-1, 1]) {
        const x = k * 0.16,
          z = k * 0.121 * Math.sin(phase)
        foot(
          g.x + x * Math.cos(a) + z * Math.sin(a),
          g.wait ? 0 : Math.max(0, z),
          g.z - x * Math.sin(a) + z * Math.cos(a),
          a,
        )
      }
      wants[g.food + (g.rich ? 2 : 0)](
        g.x,
        1.961 + bob,
        g.z,
        yaw,
        1,
        1,
        -0.726,
        g.wait ? tilt : 0,
      )
    }
    for (const h of d.stands) {
      if (h.trouble > 0) {
        if (d.arena === 0)
          for (let j = 0; j < 3; j++) {
            const theta = t * 2.95 + (j * Math.PI * 2) / 3
            bird(
              h.x + 1.09 * Math.sin(theta),
              0.072 + Math.max(0, Math.sin(t * 11 + j) * 0.153),
              1.16 * Math.cos(theta),
              theta + half,
            )
          }
        else if (d.arena === 1)
          for (const k of [-1, 1])
            salt(
              h.x + k * 2,
              1.507,
              3.23,
              0,
              0.718,
              0.718,
              0,
              0.4 * Math.sin(t * 5),
            )
        else joker(h.x - 1.342, 0.06, 1.1, 0.22 * Math.sin(t * 8))
      }
      if (h.noteTime > 1.16 && h.note.includes('+$'))
        for (let j = 0; j < 3; j++) {
          const q = (2.2 - h.noteTime) * 2.4 - j * 0.155
          if (q >= 0)
            cash(h.x + (j - 1) * q * 0.36, 1.47 + q, -0.02, yaw + q * 4)
        }
    }
    group.end()
  }
}
