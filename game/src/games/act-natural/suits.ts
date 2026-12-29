import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Player, State } from '../../kit/types'
import { distance } from '../../kit/rules'
import { effects, robots, target, type Match } from './rules'
import { rewind } from './rewind'

const shell = 0xfff3bd,
  gold = 0xffc328,
  blue = 0x20d3c2,
  peach = 0xff5662,
  white = 0xffffff
const gum = new T.SphereGeometry(1, 6, 4)
const rim = new T.TorusGeometry(1, 0.064, 4, 20)
const sides = [-1, 1]

// Bevel only the corners of the helmet. This is the same model for all
// players and guests, including the scarf, face, wind-up key and walk cycle.
function head() {
  const frame = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
  const v = frame.attributes.position,
    n = frame.attributes.normal
  const f = (x: number) => (Math.abs(x) < 0.3 ? x * 2 : x)
  for (let i = 0; i < v.count; i++) {
    const p = new T.Vector3(f(v.getX(i)), f(v.getY(i)), f(v.getZ(i)))
    const base = p.clone().clampScalar(-0.331, 0.331)
    p.sub(base).normalize()
    n.setXYZ(i, p.x, p.y, p.z)
    base.addScaledVector(p, 0.169)
    v.setXYZ(i, base.x, base.y, base.z)
  }
  const b = new Batch().add(frame, shell, 0, 0, 0, 1.02, 0.77, 0.88, 0.037)
  b.box(ink, 0, 0, -0.431, 0.875, 0.468, 0.088, 0.023)
  for (const s of sides) {
    b.box(blue, s * 0.522, 0, 0, 0.136, 0.33, 0.332, 0.025)
    b.box(peach, s * 0.347, -0.127, -0.482, 0.105, 0.056, 0.035)
    b.add(gum, white, s * 0.181, 0.018, -0.492, 0.109, 0.158, 0.052)
    b.box(ink, s * 0.18, 0.015, -0.54, 0.068, 0.129, 0.014)
    b.box(white, s * 0.18 + 0.014, 0.058, -0.551, 0.035, 0.047, 0.012)
  }
  b.box(blue, 0, -0.121, -0.49, 0.093, 0.029, 0.019)
  b.box(ink, 0, 0.441, 0, 0.063, 0.193, 0.061)
  b.add(gum, peach, 0, 0.558, 0, 0.119, 0.119, 0.119, 0.018)
  b.box(ink, 0, 0.017, 0.44, 0.45, 0.205, 0.046, 0.012)
  for (const x of [-0.134, 0, 0.134])
    b.box(blue, x, 0.016, 0.466, 0.076, 0.126, 0.02)
  return b
}
function chest() {
  const b = new Batch()
  b.box(blue, 0, 0, 0, 0.701, 0.619, 0.489, 0.037)
  b.box(shell, 0, 0.025, -0.26, 0.455, 0.29, 0.058, 0.021)
  b.box(peach, 0, 0.269, 0, 0.787, 0.137, 0.548, 0.028)
  b.box(peach, 0.134, 0.125, 0.278, 0.121, 0.282, 0.059, 0.021, 0, 0, 0.44)
  b.box(gold, -0.094, 0.039, -0.3, 0.116, 0.133, 0.04)
  b.box(ink, 0, -0.028, 0.25, 0.273, 0.083, 0.033)
  for (const x of [-0.111, 0, 0.111])
    b.box(ink, x, 0.067, 0.252, 0.042, 0.097, 0.04)
  return b
}
function parts(scene: T.Scene) {
  const copies = new Copies(scene)
  const face = copies.part(head(), 28, true)
  const body = copies.part(chest(), 28, true)
  const boot = copies.part(
    new Batch()
      .box(ink, 0, -0.132, 0, 0.157, 0.28, 0.174)
      .box(gold, 0, -0.289, -0.055, 0.279, 0.194, 0.373, 0.031),
    56,
  )
  const hand = copies.part(
    new Batch()
      .box(ink, 0, -0.134, 0, 0.131, 0.34, 0.135)
      .box(shell, 0, -0.108, 0, 0.167, 0.18, 0.17, 0.018)
      .add(gum, gold, 0, -0.366, 0, 0.152, 0.162, 0.156, 0.024),
    56,
  )
  return { copies, face, body, boot, hand }
}
function props(scene: T.Scene) {
  const group = new Copies(scene)
  const me = group.part(
    new Batch().add(
      rim,
      0x24ffe1,
      0,
      0,
      0,
      0.798,
      0.798,
      0.59,
      0.017,
      Math.PI / 2,
    ),
    1,
  )
  const mark = group.part(
    new Batch().add(
      shape.cone,
      0x2aeccd,
      0,
      0.068,
      0,
      0.16,
      0.245,
      0.152,
      0.023,
      Math.PI,
    ),
    1,
  )
  const danger = group.part(
    new Batch()
      .add(rim, peach, 0, 0, 0, 0.794, 0.794, 0.572, 0.02, Math.PI / 2)
      .box(peach, 0, 2.346, 0, 0.119, 0.36, 0.12, 0.024)
      .box(peach, 0, 2.039, 0, 0.127, 0.112, 0.126, 0.022),
    30,
  )
  const reticle = new Batch().add(
    rim,
    gold,
    0,
    0,
    0,
    0.707,
    0.707,
    0.736,
    0.016,
  )
  for (const s of sides) {
    reticle.box(white, s * 0.718, 0, 0, 0.259, 0.064, 0.06, 0.018)
    reticle.box(white, 0, s * 0.718, 0, 0.064, 0.257, 0.06, 0.018)
  }
  const sight = group.part(reticle, 1)
  const pan = new Batch()
    .cyl(0xb6bae1, 0, -0.039, 0, 0.383, 0.15, 0.028)
    .cyl(gold, 0, 0.036, 0, 0.406, 0.073, 0.018)
    .add(shape.ball, shell, 0, 0.138, 0, 0.372, 0.153, 0.372, 0.02)
    .add(gum, peach, 0, 0.303, 0, 0.093, 0.087, 0.093, 0.016)
  const pie = group.part(pan, 4, true)
  const blob = group.part(
    new Batch().add(gum, white, 0, 0, 0, 0.128, 0.166, 0.124, 0.022),
    16,
  )
  return { group, me, mark, danger, sight, pie, blob }
}

export function suits(scene: T.Scene) {
  const { copies, face, body, boot, hand } = parts(scene),
    spots = props(scene),
    film = rewind(scene)
  const centers = Array.from({ length: 28 }, () => new T.Vector3())
  const rot = centers.map(() => 0)
  const goal = new T.Vector3()
  let last = 0,
    frame = -1
  return (
    t: number,
    s: State,
    me: Player,
    watch: Player,
    positions: T.Vector3[],
    yaw: number,
  ) => {
    const d = s.data as Match,
      e = effects(d)
    const path = film(s)
    const dt = Math.min(0.12, t - last)
    last = t
    const blend =
      frame < 0 || frame > s.frame || path ? 1 : 1 - Math.exp(-dt * 14)
    frame = s.frame
    copies.begin()
    spots.group.begin()
    const locked = target(s, me)
    const observing = d.crew[me.id].out
    for (const [i, p] of robots(s).entries()) {
      const human = 'id' in p
      const q = human ? d.crew[p.id] : p
      const now = path?.[i]
      if (now?.out || (!path && 'out' in q && q.out)) continue
      if (!path && e.dark && distance(p, watch) > 2.8 && q.exposed <= 0)
        continue
      const actor = p === watch
      const center = centers[i]
      if (now) center.set(now.x, 0, now.z)
      else if (human) center.copy(positions[i])
      else {
        goal.set(p.x, p.y, p.z)
        center.lerp(goal, center.distanceToSquared(goal) > 2.25 ? 1 : blend)
      }
      const { x, y, z } = center
      const delta = p.angle - rot[i]
      rot[i] += Math.atan2(Math.sin(delta), Math.cos(delta)) * blend
      const a = rot[i],
        rx = Math.cos(a),
        rz = -Math.sin(a)
      const feet = Math.min(1, Math.hypot(p.vx, p.vz) * 0.25)
      const pose = !path && q.pose > 0
      const step = Math.sin(i * 8.16 + t * 12) * feet
      const dance = pose ? Math.sin(t * 8 + i) * 0.19 : step * 0.038
      const air = y > 0.115
      const bob = pose
        ? 0.056 + 0.064 * Math.sin(8 * t + i)
        : Math.abs(step) * 0.049
      const offset = air ? 0.085 : bob
      const lift = y + 0.685 + offset
      body(x, lift, z, a, 1, 1 + 0.018 * Math.sin(t * 6 + i), 0, dance)
      face(
        x - 0.102 * dance * rx,
        y + 1.359 + offset,
        z - 0.102 * dance * rz,
        a + Math.sin(t * 2.4 + i) * 0.173,
        1,
        1 + 0.025 * Math.cos(5 * t + i),
        -0.032 * feet,
        dance,
      )
      for (const k of sides) {
        const b = k * 0.193,
          u = k * 0.431
        boot(
          x + rx * b,
          y + 0.421 + Math.max(0, k * step) * 0.086 + Number(air) * 0.16,
          z + rz * b,
          a,
          1,
          1,
          air ? -0.498 * k : k * step * 0.584,
        )
        const waving = pose || air || (human && p.emote === 1 && k === -1)
        const angle = waving ? 1.974 + 0.431 * Math.sin(12 * t + i) : 0.168
        hand(
          x + rx * u,
          lift + 0.151,
          z + rz * u,
          a,
          1,
          1,
          pose ? 0.224 : -k * step * 0.72,
          k * angle,
        )
      }
      if (path) continue
      if (actor) {
        spots.me(x, y + 0.054, z)
        spots.mark(x, y + 2.229 + 0.035 * Math.sin(t * 6), z)
      }
      if (q.exposed > 0) spots.danger(x, y + 0.085, z, yaw, 0.963)
      if (i === locked && !observing)
        spots.sight(
          x + Math.sin(yaw) * 0.432,
          y + 1.23,
          z + Math.cos(yaw) * 0.432,
          yaw,
          0.91,
          0.91,
          -0.44,
        )
    }
    if (!path) {
      for (const o of d.pies)
        spots.pie(
          o.x,
          o.y,
          o.z,
          t * 6,
          s.twist === 0 ? 1.54 : 1,
          s.twist === 0 ? 1.54 : 1,
          t * 8,
        )
      if (d.splat) {
        const a = d.splat,
          life = a.life / 0.9
        for (let k = 0; k < 14; k++) {
          const r = (1 - life) * (1.63 + 0.87 * Math.sin(k * 7))
          const h = Math.max(
            0.06,
            0.86 +
              1.28 * Math.sin(k * 3.55) ** 2 * Math.sin((1 - life) * Math.PI) -
              (1 - life) * 0.85,
          )
          spots.blob(
            a.x + Math.sin(k * 2.4) * r,
            h,
            a.z + Math.cos(k * 2.4) * r,
            0,
            life + 0.216,
          )
        }
      }
    }
    copies.end()
    spots.group.end()
  }
}
