import * as T from 'three'
import { Batch, ink, shape, accents } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { placement, type Match } from './rules'

// Draw rounded padded sides with slightly bulged faces. A seam at the
// waist runs all the way round each pillow.
const cream = 0xfff3d5,
  gold = 0xffcf57
const fabric = [0xff7376, 0x37ddad, 0x6eb6ff]
export function soft(w: number, h: number, d: number, bend: number) {
  const g = new T.BoxGeometry(1, 1, 1, 4, 4, 4)
  const pos = g.attributes.position
  const size = [w, h, d]
  const v = new T.Vector3(),
    foot = new T.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const c = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(
      (x, j) =>
        Math.sign(x) *
        (Math.abs(x) === 0.5
          ? size[j] * 0.5
          : Math.abs(x) === 0.25
            ? size[j] * 0.5 - bend
            : 0),
    )
    v.fromArray(c)
    foot.set(
      ...(c.map(
        (x, j) =>
          Math.sign(x) * Math.min(Math.abs(x), size[j] * 0.5 - bend * 1.09),
      ) as [number, number, number]),
    )
    v.sub(foot).normalize()
    g.attributes.normal.setXYZ(i, v.x, v.y, v.z)
    v.multiplyScalar(bend).add(foot)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}
function wedge() {
  const g = new T.BoxGeometry(1, 1, 1)
  const v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    if (v.getZ(i) > 0 && v.getY(i) > 0) v.setY(i, -0.49)
  }
  g.computeVertexNormals()
  return g
}
function panel(n: number, isRamp: boolean) {
  const color = fabric[n],
    batch = new Batch()
  if (isRamp) {
    const a = Math.atan2(2.32, 3.81)
    batch.add(wedge(), accents[n], 0, 1.145, -0.072, 2.58, 2.29, 3.8, 0.031)
    batch.setFrame(0, 1.15, 0, 0, a)
    batch.add(soft(2.66, 0.281, 4.64, 0.1), color, 0, 0, 0, 1, 1, 1, 0.033)
    for (const sign of [-1, 1])
      batch.box(cream, sign * 1.07, 0.145, 0, 0.12, 0.036, 4.36)
    for (const z of [-1.38, 0, 1.38])
      for (const sign of [-1, 1])
        batch.box(
          cream,
          0.29 * sign,
          0.15,
          z,
          0.81,
          0.032,
          0.175,
          0.016,
          0,
          -sign * 0.61,
        )
  } else {
    batch.add(soft(3.57, 2.27, 0.856, 0.27), color, 0, 1.15, 0, 1, 1, 1, 0.043)
    batch.add(
      soft(3.63, 2.32, 0.164, 0.065),
      accents[n],
      0,
      1.15,
      0,
      1,
      1,
      1,
      0.031,
    )
    for (const sign of [-1, 1]) {
      for (const x of [-0.97, 0, 0.97]) {
        batch.cyl(
          cream,
          x,
          1.15,
          0.442 * sign,
          0.145,
          0.041,
          0.016,
          Math.PI / 2,
        )
        for (const k of [-1, 1])
          batch.box(ink, x + k * 0.044, 1.15, 0.467 * sign, 0.033, 0.05, 0.018)
      }
      for (let i = -3; i <= 3; i++) {
        for (const y of [0.35, 1.94])
          batch.box(cream, i * 0.414, y, 0.435 * sign, 0.202, 0.053, 0.021)
      }
    }
  }
  return batch
}
function footprint(ramp: boolean) {
  const b = new Batch(),
    w = ramp ? 1.325 : 1.8,
    l = ramp ? 2 : 0.45
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      b.box(0xffdb38, s * (w - 0.22), 0, a * l, 0.54, 0.075, 0.1, 0.017)
      b.box(0xffdb38, s * w, 0, a * (l - 0.15), 0.11, 0.075, 0.39, 0.017)
    }
    if (ramp)
      b.box(gold, s * 0.314, 0, 0, 0.86, 0.07, 0.15, 0.018, 0, -s * 0.54)
    else
      for (let k = -1; k <= 1; k++)
        b.box(gold, k * 0.49, 0, 0.06 * s, 0.33, 0.085, 0.065, 0.013)
  }
  return b
}
export function quilts(scene: T.Scene) {
  const copy = new Copies(scene)
  const mats = accents.map((_, n) =>
    [panel(n, false), panel(n, true)].map((b) => copy.part(b, 3, true)),
  )
  const preview = [false, true].map((r) => copy.part(footprint(r), 1))
  const worn = copy.part(
    new Batch()
      .box(cream, 0, 0, 0, 0.8, 0.04, 0.31, 0.02)
      .box(0xf198aa, 0, 0.029, 0, 0.11, 0.03, 0.13),
    9,
  )
  const start = scene.onBeforeRender
  let active: State | undefined, viewer: Player | undefined
  const sight = new T.Vector3(),
    target = new T.Vector3(),
    delta = new T.Vector3()
  scene.onBeforeRender = function (...args) {
    start?.apply(this, args)
    if (!active || !viewer) return
    const cam = args[2],
      d = active.data as Match
    const player = viewer
    const v = d.crew[player.id].out
      ? (active.players[d.crew[player.id].watch] ?? player)
      : player
    target.set(v.x, v.y + 1, v.z)
    sight.copy(cam.position).sub(target)
    copy.begin()
    for (const b of d.blocks) {
      // Remove walls between you and the camera without revealing enemies
      // behind any cover in front of you.
      delta.set(b.x, b.y + b.h * 0.5, b.z).sub(target)
      const depth = delta.dot(sight) / sight.lengthSq()
      if (
        depth > 0.05 &&
        depth < 1.23 &&
        delta.addScaledVector(sight, -depth).lengthSq() <
          (b.ramp ? 2.26 : 1.95) ** 2 &&
        b.y + b.h > target.y - 0.16
      )
        continue
      const i = Math.max(
        0,
        active.players.findIndex((p) => p.id === b.owner),
      )
      const scale = Math.min(1, (10 - b.life) * 8 + 0.25, b.life * 6 + 0.16)
      const y = b.ramp ? scale : (b.h / 2.3) * scale
      mats[i][Number(b.ramp)](b.x, b.y, b.z, b.angle, 1, y)
      if (b.hp === 1 && scale > 0.95)
        worn(
          b.x,
          b.y + (b.ramp ? 1.317 : b.h + 0.03),
          b.z,
          b.angle,
          1,
          1,
          b.ramp ? 0.548 : 0,
        )
    }
    if (!d.finished && !d.crew[player.id].out && !d.crew[v.id].build) {
      const plan = placement(active, v)
      if (plan) preview[Number(plan.ramp)](plan.x, 0.111, plan.z, plan.angle)
    }
    copy.end()
  }
  return (s: State, me: Player) => {
    active = s
    viewer = me
  }
}
