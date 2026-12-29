import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { distance } from '../../kit/rules'
import { type Spin, target, resumePad } from './rules'
import {
  medal,
  crate,
  zipline,
  cream,
  paint,
  rim,
  half,
  ring,
  lime,
  pi,
} from './tokens'

const arrow = (c: number) => {
  const b = new Batch()
  for (const k of [-1, 1])
    b.box(c, 0.237 * k, 0.01, 0, 0.76, 0.036, 0.246, 0.036, 0, -k * 0.638)
  return b
}
function platform(n: number) {
  const b = new Batch()
  b.cyl(ink, 0, 0.046, 0, 1.714, 0.11)
    .cyl(rim[n], 0, 0.113, 0, 1.607, 0.178)
    .cyl(paint[n], 0, 0.179, 0, 1.443, 0.115)
    .cyl(ink, 0, 0.256, 0, 0.951, 0.06)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    b.box(
      cream,
      1.263 * Math.sin(a),
      0.245,
      1.263 * Math.cos(a),
      0.159,
      0.039,
      0.239,
      0,
      a,
    )
  }
  return b
}
function guide(scene: T.Scene) {
  const g = new Copies(scene)
  const tyre = paint.map((c) =>
    g.part(new Batch().add(ring, c, 0, 0, 0, 0.83, 0.83, 0.83, 0.035, half)),
  )
  const packet = paint.map((_, i) => g.part(crate(i), 4, true))
  const disc = paint.map((_, i) => g.part(platform(i), 3))
  const chevron = paint.map((c) => g.part(arrow(c)))
  const safe = g.part(arrow(lime))
  const badge = Array.from({ length: 4 }, (_, k) =>
    paint.map((_, i) => g.part(medal(k, i), 8)),
  )
  const post = g.part(
    new Batch()
      .box(ink, 0, 0.5, 0, 0.231, 1, 0.239, 0.029)
      .box(0x93accc, 0, 0.5, 0.135, 0.112, 0.969, 0.058),
  )
  const high = g.part(
    new Batch()
      .box(0x284575, 0, 1.969, 0, 0.265, 4.612, 2.312, 0.049)
      .box(0x56ddf3, 0, 3.102, 0, 0.329, 1.789, 1.781, 0.028),
  )
  const tick = g.part(
    new Batch()
      .box(lime, 0.138, 0.146, 0, 0.333, 1.284, 0.242, 0.047, 0, 0, -0.673)
      .box(lime, -0.435, -0.097, 0, 0.336, 0.823, 0.241, 0.043, 0, 0, 0.72),
  )
  const done = g.part(
    new Batch()
      .cyl(lime, 0, 0.148, 0, 1.597, 0.192, 0.055)
      .cyl(ink, 0, 0.241, 0, 1.116, 0.081),
  )
  const lit = g.part(
    new Batch().add(
      shape.ring,
      0x70f4ff,
      0,
      0,
      0,
      0.837,
      0.837,
      0.837,
      0.03,
      half,
    ),
  )
  const zip = g.part(zipline(false), 1, true),
    fast = g.part(zipline(true), 1, true)
  const beacon = g.part(
    new Batch()
      .add(
        new T.OctahedronGeometry(1),
        0xffeb51,
        0,
        0,
        0,
        0.357,
        0.504,
        0.357,
        0.039,
      )
      .add(
        new T.OctahedronGeometry(1),
        cream,
        0,
        0,
        0,
        0.196,
        0.547,
        0.196,
        0.026,
      ),
  )
  const standby = g.part(
    new Batch()
      .cyl(ink, 0, 0.044, 0, 1.901, 0.113)
      .cyl(0xffc517, 0, 0.114, 0, 1.763, 0.083)
      .cyl(ink, 0, 0.188, 0, 1.252, 0.084)
      .add(shape.prism, cream, 0, 0.273, 0, 0.954, 0.079, 0.954, 0, 0, half),
  )
  return {
    g,
    tyre,
    packet,
    disc,
    chevron,
    safe,
    badge,
    post,
    high,
    tick,
    done,
    lit,
    zip,
    fast,
    beacon,
    standby,
  }
}

export function machines(scene: T.Scene) {
  const {
    g,
    tyre,
    packet,
    disc,
    chevron,
    safe,
    badge,
    post,
    high,
    tick,
    done,
    lit,
    zip,
    fast,
    beacon,
    standby,
  } = guide(scene)
  const anchors: T.Vector3[] = Array.from({ length: 3 }, () => new T.Vector3())
  let hands: T.Object3D[] = []
  const puffs = g.part(
    new Batch().add(shape.ball, cream, 0, 0, 0, 0.172, 0.179, 0.186, 0.022),
  )
  const charge = g.part(
    new Batch().add(shape.prism, 0xffec3e, 0, 0, 0, 0.17, 0.717, 0.17, 0.026),
  )
  const sheen = g.part(new Batch().add(ring, 0x98f8ff, 0, 0, 0, 1, 1, 1, 0.022))
  const dash = g.part(
    new Batch().box(cream, 0, 0, 0, 0.067, 0.089, 1.32, 0.014),
  )
  const pin = g.part(
    new Batch().add(
      shape.ring,
      0xffdf3d,
      0,
      0,
      0,
      0.588,
      0.588,
      0.588,
      0.017,
      half,
    ),
  )
  return {
    hands(a: T.Object3D[]) {
      hands = a
    },
    draw(t: number, s: State, me: Player, yaw: number) {
      const d = s.data as Spin,
        n = s.players.indexOf(me),
        own = d.roles[n],
        small = s.twist === 2 ? 0.55 : 1
      const icons = badge[d.chapter]
      const view = Math.cos(yaw)
      const goal = target(s, me, n)
      g.begin()
      if (s.phase === 'warm' && d.save > 1) {
        standby(resumePad.x, 0, resumePad.z)
        if (d.resume) tick(resumePad.x, 1.05, resumePad.z, yaw)
        else beacon(resumePad.x, 1 + 0.23 * Math.sin(5 * t), resumePad.z, t)
      }
      d.pads.forEach((a, j) => {
        if (a.auto) return
        const { x, y, z } = a,
          near = distance(me, a) < 2.56
        if (a.on) {
          done(x, 0, z)
          tick(x, 0.342, z, 0, 1, 1, -half)
        } else {
          disc[j](x, 0, z, -d.turn * 0.545)
          if (y) {
            high(x > 0 ? 7.955 : -7.955, 0.25, z)
            if (d.pads[1].on) {
              for (let k = 0; k < 4; k++) {
                const f = (k * 0.25 + t * 0.79) % 1
                lit(x, y * f + 0.283, z, 0, 1.26 - f * 0.622)
              }
            }
          }
          const head = y ? y + 0.436 : 1.704
          const facing = y ? Math.sign(x) * -0.807 : yaw
          const bx = y ? x : x - Math.sin(yaw) * 1.253,
            bz = y ? z : z - Math.cos(yaw) * 1.253
          if (!y) post(bx, 0.14, bz, 0, 1, head)
          const waiting = a.needs >= 0 && !d.pads[a.needs].on
          icons[j](
            bx,
            head,
            bz,
            facing,
            near ? 0.911 : 1.12,
            undefined,
            -0.214,
            waiting ? -0.09 : Math.sin(t * 3 + j) * 0.088,
          )
          if (j === own && !d.parcels[j])
            beacon(bx, head + 1.385 + 0.15 * Math.sin(4 * t), bz, t, 0.729)
        }
        const item = d.parcels[j]
        if (item) {
          tyre[j](item.x, 0.141, item.z, t, 1.344)
          packet[j](item.x, 0.759 + 0.158 * Math.sin(5 * t), item.z, t)
          if (j === own)
            beacon(item.x, 2.296 + 0.16 * Math.sin(t * 3), item.z, t, 0.743)
        }
      })
      const offscreen = (z: number) =>
        (z - me.z) * view > 1.1 && Math.abs(z - me.z) < 13
      if (!offscreen(d.exit.z)) zip(d.exit.x, 0, d.exit.z)
      if (d.short && !offscreen(d.short.z)) fast(d.short.x, 0, d.short.z)
      if (!d.patched) {
        for (let j = 0; j < 3; j++)
          safe(d.lane * 5.912, 0.173, d.gap - 1.302 + j * 1.312)
      }
      const dx = me.x - goal.x,
        dz = me.z - goal.z,
        r = Math.hypot(dx, dz)
      if (!d.riders[n].arrived && r > 2.76) {
        const spin = Math.atan2(dx, dz)
        for (let j = 0; j < 3; j++) {
          const a = (1.824 + 0.8 * j + ((t * 1.616) % 1) * 0.58) / r
          if (a > 0.87) break
          const x = me.x - a * dx,
            z = me.z - a * dz
          if (x * d.lane < 4 && Math.abs(z - d.gap) < d.span / 2 && !d.patched)
            continue
          chevron[own](
            x,
            0.339,
            z,
            spin,
            (1 - j * 0.15) * (0.914 + 0.086 * Math.sin(t * 8)),
          )
        }
      }
      s.players.forEach((p, i) => {
        const role = d.roles[i],
          r = d.riders[i],
          avatar = hands[i]?.parent?.parent
        const { x, y, z } = avatar?.position || p
        if (r.arrived) pin(x, 0.38, z, 0, 1.511)
        if (Math.abs(z - d.gap) >= d.span / 2 || d.patched || x * d.lane >= 4)
          tyre[role](x, y > 0.22 ? 0.344 : 0.192, z, t, small * 0.934)
        if (hands[i]) {
          const pos = hands[i].localToWorld(
            anchors[i].set(0.076, -0.306, -0.117),
          )
          if (r.carry)
            packet[role](pos.x, pos.y + 0.212, pos.z, p.angle, small * 0.731)
          else
            icons[role](
              pos.x,
              pos.y,
              pos.z,
              p.angle,
              small * (0.372 + r.cast * 0.276),
              undefined,
              0.236,
              0.15 * Math.cos(t * 5),
            )
        }
        if (r.glide > 0 || r.shield > 0) {
          const f = r.glide > 0 ? 1.166 : 1
          sheen(x, y + small * 1.017, z, yaw, small * f, undefined, 0.34)
          sheen(x, y + small * 1.017, z, t, small * f, undefined, 0.23, 0.536)
          for (let k = 0; k < 3; k++)
            puffs(
              x + Math.cos(t + k * 1.96) * f * small,
              y + (k * 0.32 + 0.413) * small,
              z + Math.sin(t + k * 1.96) * f * small,
              0,
              0.69 * small,
            )
        }
        if (r.cast > 0) {
          const a = 1 - r.cast / 0.8
          for (let k = 0; k < 7; k++) {
            const v = (k * pi * 2) / 7 + a
            const draw = role === 0 ? charge : puffs
            draw(
              x + Math.sin(v) * (1.79 * a + 0.49),
              y + 0.382 + 1.59 * a,
              z + Math.cos(v) * (1.79 * a + 0.49),
              v,
              (1 - a) * 1.3,
              undefined,
              0.45,
              v,
            )
          }
        }
        if (r.hit > 0) {
          for (let k = 0; k < 3; k++)
            beacon(
              x + Math.sin(t * 7 + k * 2) * 0.7,
              y + 2.166 * small,
              z + Math.cos(t * 7 + k * 2) * 0.7,
              t,
              0.489,
            )
        }
        if (r.dash || r.boost) {
          for (const k of [-1, 1])
            for (let l = 0; l < 2; l++)
              dash(
                x +
                  Math.sin(p.angle) * (1.4 + l * 0.23) +
                  k * 0.379 * Math.cos(p.angle),
                y + 0.34 + 0.384 * l,
                z +
                  Math.cos(p.angle) * (1.4 + l * 0.23) -
                  k * 0.379 * Math.sin(p.angle),
                p.angle,
                1,
                1,
                0,
                0,
                r.dash ? 1.7 : 0.92,
              )
        }
      })
      g.end()
    },
  }
}
