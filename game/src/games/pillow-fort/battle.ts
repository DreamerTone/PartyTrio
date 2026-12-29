import * as T from 'three'
import { Batch, ink, shape, accents } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { aim, blast, point, intercept, type Match } from './rules'
import { soft } from './quilts'

const cream = 0xfff7de,
  gold = 0xffc427,
  pink = 0xff507b,
  green = 0x47e7ce
const ring = new T.TorusGeometry(1, 0.047, 4, 24)
const fat = new T.TorusGeometry(1, 0.12, 4, 24)
const round = new T.SphereGeometry(1, 6, 4)
function duck() {
  const b = new Batch()
    .box(0x854656, 0, 0.34, 0, 0.22, 0.68, 0.18, 0.03)
    .cyl(0xe07260, 0, 0.125, 0, 0.713, 0.25, 0.035)
    .cyl(0xff844e, 0, 1.39, 0, 0.96, 0.29, 0.042, Math.PI / 2)
  for (const s of [-1, 1]) {
    for (const [i, r] of [0.8, 0.6, 0.376, 0.173].entries())
      b.cyl(
        i % 2 ? pink : cream,
        0,
        1.39,
        (0.15 + i * 0.015) * s,
        r,
        0.035,
        0,
        Math.PI / 2,
      )
  }
  for (const s of [-1, 1])
    b.add(shape.ball, gold, 0.44 * s, 2.21, 0, 0.263, 0.273, 0.228, 0.032)
  return b
}
function barrel() {
  const b = new Batch().box(ink, 0, -0.11, 0.118, 0.2, 0.46, 0.17, 0.02, 0.2)
  for (const [z, r, h, c] of [
    [0.139, 0.19, 0.251, ink],
    [-0.193, 0.237, 0.555, gold],
    [-0.281, 0.25, 0.143, pink],
    [-0.51, 0.291, 0.155, green],
    [-0.597, 0.203, 0.042, ink],
  ]) {
    b.cyl(c, 0, 0, z, r, h, 0.023, Math.PI / 2)
  }
  return b
}
function pillow() {
  return new Batch()
    .add(soft(0.905, 0.57, 0.338, 0.135), cream, 0, 0, 0, 1, 1, 1, 0.027)
    .box(pink, -0.252, 0, 0.166, 0.086, 0.404, 0.023)
    .box(pink, 0.252, 0, 0.166, 0.086, 0.404, 0.023)
}
function sock() {
  return new Batch()
    .cyl(cream, 0, 0.016, 0, 0.211, 0.613, 0.032, 0, -0.11)
    .cyl(pink, -0.028, 0.275, 0, 0.248, 0.157, 0.019, 0, -0.11)
    .cyl(green, -0.01, 0.112, 0, 0.224, 0.09, 0.012, 0, -0.11)
    .add(shape.ball, cream, 0.141, -0.228, 0, 0.324, 0.195, 0.213, 0.029)
    .add(shape.ball, pink, 0.336, -0.227, 0, 0.188, 0.19, 0.214, 0.023)
    .box(ink, 0, 0.437, 0, 0.048, 0.205, 0.046)
    .add(round, gold, 0, 0.556, 0, 0.09, 0.125, 0.092, 0.014)
}
export function battle(scene: T.Scene) {
  const parts = new Copies(scene)
  const feet = accents.map((color) =>
    parts.part(
      new Batch().add(
        ring,
        color,
        0,
        0,
        0,
        0.81,
        0.81,
        0.8,
        0.023,
        Math.PI / 2,
      ),
      1,
    ),
  )
  const gun = parts.part(barrel(), 3, true)
  const arrow = parts.part(
    new Batch().add(
      shape.cone,
      0xffe75c,
      0,
      0,
      0,
      0.154,
      0.316,
      0.152,
      0.025,
      Math.PI,
    ),
    1,
  )
  const shot = parts.part(pillow(), 9, true)
  const bomb = parts.part(sock(), 9, true)
  const decoy = parts.part(duck(), 3, true)
  const dot = parts.part(
    new Batch().add(round, 0xffe965, 0, 0, 0, 0.091, 0.083, 0.091, 0.012),
    11,
  )
  const splash = parts.part(
    new Batch().add(ring, pink, 0, 0, 0, 1, 1, 1, 0.017, Math.PI / 2),
    13,
  )
  const spark = parts.part(
    new Batch()
      .add(round, cream, 0, 0, 0, 0.053, 0.204, 0.079, 0.015)
      .box(gold, 0, 0, 0.082, 0.019, 0.284, 0.024),
    90,
  )
  const ready = parts.part(
    new Batch().add(ring, 0xffdc3c, 0, 0, 0, 1, 1, 1, 0.012, Math.PI / 2),
    1,
  )
  const incoming = parts.part(
    new Batch().add(fat, 0xff5261, 0, 0, 0, 1, 1, 1, 0.02, Math.PI / 2),
    7,
  )
  const shield = parts.part(
    new Batch().add(ring, 0xa8f9ff, 0, 0, 0, 1, 1, 1, 0.012, Math.PI / 2),
    6,
  )
  const star = parts.part(
    new Batch().add(
      shape.prism,
      gold,
      0,
      0,
      0,
      0.135,
      0.069,
      0.135,
      0.013,
      Math.PI / 2,
    ),
    12,
  )
  const marker = parts.part(
    new Batch().add(ring, 0xffcd2f, 0, 0, 0, 0.998, 0.998, 1, 0.03),
    1,
  )
  return (
    t: number,
    s: State,
    me: Player,
    positions: T.Vector3[],
    yaw: number,
  ) => {
    const d = s.data as Match,
      c = d.crew[me.id]
    parts.begin()
    const guide = aim(s, me)
    const end = intercept(d, guide)
    const preview = !c.out && !d.finished
    for (const p of d.targets) decoy(p.x, p.y, p.z)
    for (const [i, p] of s.players.entries()) {
      const h = d.crew[p.id]
      if (h.out) continue
      const { x, y, z } = positions[i],
        a = p.angle
      feet[i](x, y + 0.056, z)
      const sn = Math.sin(a),
        co = Math.cos(a)
      const recoil = Math.max(0, p.cool - 1.05) * 0.29
      gun(
        x + 0.553 * co - (0.342 - recoil) * sn,
        y + 0.932 + Math.cos(t * 7 + i) * 0.034,
        z - 0.553 * sn - (0.342 - recoil) * co,
        a,
        1,
        1,
        -recoil,
      )
      if (h.shield > 0)
        for (const r of [0, 1])
          shield(x, y + 1 + Math.cos(t * 5 + r * Math.PI) * 0.77, z, 0, 0.966)
      if (h.hit > 0)
        for (let j = 0; j < 4; j++) {
          const a = t * 9 + j * Math.PI * 0.5
          star(
            x + Math.cos(a) * 0.77,
            y + 2.16,
            z + Math.sin(a) * 0.77,
            yaw,
            1,
            1,
            0,
            a,
          )
        }
      if (p === me) arrow(x, y + 2.53 + Math.sin(6 * t) * 0.085, z)
      if (preview && end === 1 && guide.target === p.id)
        marker(x, y + 1.08, z, yaw, 1, 1, -0.46)
    }
    if (preview) {
      const h = guide.end
      if (end === 1 && (guide.sock || guide.target))
        ready(
          h.x,
          guide.sock ? h.y + 0.06 : h.y - 0.935,
          h.z,
          0,
          guide.sock ? blast(s) : 0.923,
        )
      if (!me.cool)
        for (let i = 2; i <= 10 && i / 11 < end; i++) {
          const at = point(guide, i / 11)
          dot(at.x, at.y, at.z, 0, guide.sock ? 1 : 0.68)
        }
    }
    for (const a of d.shots) {
      if (a.sock) {
        bomb(a.x, a.y, a.z, t * 6, 1.21, 1.21, t * 7)
        if (a.owner !== me.id)
          incoming(
            a.end.x,
            a.end.y,
            a.end.z,
            0,
            blast(s) * (0.96 + 0.04 * Math.sin(t * 17)),
          )
      } else
        shot(
          a.x,
          a.y,
          a.z,
          Math.atan2(a.end.x - a.start.x, a.end.z - a.start.z),
          1,
          1,
          t * 9,
          0.28 * Math.sin(t * 7),
        )
    }
    for (const b of d.bursts) {
      const age = 1 - b.life / 0.42
      const radius = b.sock ? blast(s) : 1.33
      if (b.sock) splash(b.x, b.y + 0.049, b.z, 0, 0.25 + radius * age)
      for (let i = 0; i < 10; i++) {
        const a = i * 2.412,
          r = age * radius * (0.693 + Math.abs(Math.sin(i)) * 0.486)
        spark(
          b.x + Math.cos(a) * r,
          Math.max(
            0.171,
            b.y + 1.492 * Math.sin(age * Math.PI) * ((i % 4) + 1) * 0.346,
          ),
          b.z + Math.sin(a) * r,
          a,
          1.5 - age,
          1.5 - age,
          t * 6,
          a,
        )
      }
    }
    parts.end()
  }
}
