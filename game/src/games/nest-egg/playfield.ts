import * as T from 'three'
import { Batch, shape, ink } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { placement, target, type Match, eggHP } from './rules'
import {
  team,
  birdEgg,
  nest,
  helmet,
  stripes,
  lumber,
  bars,
  walkway,
  hammer,
} from './props'

const hoop = new T.TorusGeometry(1, 0.044, 4, 20)
const yellow = 0xffdf41
const tau = Math.PI * 2
function rim(color: number) {
  return new Batch().add(hoop, color, 0, 0, 0, 1, 1, 1, 0.018, Math.PI / 2)
}
function corners(color: number) {
  const b = new Batch()
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      b.box(color, side * 1.042, 0, end * 0.421, 0.464, 0.066, 0.095, 0.024)
      b.box(color, side * 1.216, 0, end * 0.318, 0.112, 0.066, 0.214, 0.024)
    }
  return b
}
function seam() {
  return new Batch()
    .box(ink, 0, 1.47, 0.393, 0.049, 0.221, 0.058, 0, -0.65, 0, -0.33)
    .box(ink, -0.045, 1.341, 0.46, 0.052, 0.135, 0.044, 0, -0.47, 0, 1.063)
    .box(ink, -0.075, 1.247, 0.49, 0.043, 0.159, 0.058, 0, -0.54, 0, -0.52)
}
export function playfield(scene: T.Scene) {
  const parts = new Copies(scene)
  const baskets = team.map((c) => parts.part(nest(c), 1, true))
  const eggs = parts.part(birdEgg(), 6, true)
  const caps = parts.part(helmet(), 3, true)
  const cracked = parts.part(seam(), 3)
  const practice = parts.part(stripes(), 3)
  const planks = parts.part(walkway(), 15)
  const gold = parts.part(bars(), 4, true)
  const sticks = parts.part(lumber(), 6, true)
  const focus = parts.part(rim(yellow), 1)
  const aura = parts.part(rim(0x84fcef), 6)
  const shards = parts.part(
    new Batch().add(shape.prism, 0xffefd4, 0, 0, 0, 0.127, 0.081, 0.178, 0.015),
    36,
  )
  const shine = parts.part(
    new Batch()
      .box(0xfff2a2, 0, 0, 0, 0.295, 0.062, 0.062, 0.006)
      .box(0xfff2a2, 0, 0, 0, 0.062, 0.368, 0.062, 0.006),
    24,
  )
  const outline = parts.part(corners(0xffdc53), 1)
  const noStock = parts.part(corners(0xff5165), 1)
  const mallets = [false, true].map((big) => parts.part(hammer(big), 3, true))
  const sweep = parts.part(
    new Batch().add(
      new T.TorusGeometry(1, 0.039, 4, 9, 2.18),
      0xffe577,
      0,
      0,
      0,
      1,
      1,
      1,
      0.012,
      Math.PI / 2,
      0,
      -2.58,
    ),
    3,
  )
  const hand = new T.Vector3()
  return (
    t: number,
    s: State,
    me: Player,
    positions: T.Vector3[],
    grips: T.Object3D[],
  ) => {
    const d = s.data as Match
    parts.begin()
    function burst(
      x: number,
      y: number,
      z: number,
      age: number,
      n: number,
      r: number,
    ) {
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n
        shine(
          x + Math.sin(a) * r * age,
          y + Math.sin(Math.PI * age) * 0.75 + 0.15 * Math.cos(i * 5),
          z + Math.cos(a) * r * age,
          t * 4,
          1.13 - age,
          1.13 - age,
          0,
          0.9 * i + t,
        )
      }
    }
    for (const [i, h] of d.homes.entries()) {
      const c = d.crew[h.owner],
        { x, z } = h.egg
      const hurt = c.crack / 0.32,
        hit = Math.sin(Math.PI * hurt)
      const face = Math.atan2(me.x - x, me.z - z)
      baskets[i](x, 0, z, h.angle)
      if (c.egg) {
        const wide = 1 + 0.092 * hit,
          tall = 1 - 0.164 * hit
        eggs(x, 0, z, face, wide, tall)
        if (c.armour) caps(x, 0, z, face, wide, tall)
        else if (c.egg <= eggHP * 0.5) cracked(x, 0, z, face, wide, tall)
        if (hurt > 0) burst(x, 1.19, z, 1 - hurt, 7, 1.34)
      } else {
        const age = 1 - hurt
        for (let j = 0; j < 9; j++) {
          const a = (tau * j) / 9,
            radius = (0.34 + (j % 3) * 0.312) * age
          shards(
            x + Math.sin(a) * radius,
            0.091 +
              (1 - age) * 0.66 +
              Math.sin(Math.PI * age) * (1.58 + 0.35 * (j % 3)),
            z + Math.cos(a) * radius,
            a,
            1.17,
            1.17,
            age * Math.PI * 2,
            age * Math.PI * 2,
          )
        }
        if (hurt > 0) burst(x, 1.1, z, age, 8, 1.64)
      }
    }
    for (const [n, p] of d.targets.entries()) {
      const a = d.homes[n].angle
      eggs(p.x, 0, p.z, a)
      practice(p.x, 0, p.z, a)
    }
    for (const b of d.blocks) {
      // Each plank sits in a socket that shortens as the islands converge.
      const lift = 0.077 * Math.sin(Math.min(1, b.life * 4) * Math.PI)
      planks(b.x, lift, b.z, b.angle, 1, 1, 0, 0, b.depth)
    }
    for (const [n, q] of d.pickups.entries()) {
      if (q.cool > 0) continue
      const a = n * 0.74
      if (q.gold) {
        gold(q.x, 0, q.z, a)
        const k = Math.max(0, Math.sin(t * 4 + n)) * 0.73
        if (k > 0.08) shine(q.x + 0.15, 0.64, q.z, a + t, k, k, 0, t)
      } else sticks(q.x, 0, q.z, a)
    }
    const c = d.crew[me.id]
    if (!d.finished && !c.out) {
      const b = placement(s, me)
      if (b)
        (c.twigs || s.twist === 1 ? outline : noStock)(
          b.x,
          0.07,
          b.z,
          b.angle,
          1,
          1,
          0,
          0,
          b.depth,
        )
      const hit = target(s, me)
      if (hit) {
        const i = s.players.findIndex((p) => p.id === hit.owner)
        const v = hit.kind === 'player' ? positions[i] : hit.point
        focus(
          v.x,
          v.y + 0.065,
          v.z,
          t,
          (hit.kind === 'player' ? 0.87 : 1.065) + 0.04 * Math.sin(t * 12),
        )
      }
    }
    for (const [i, p] of s.players.entries()) {
      const q = d.crew[p.id]
      if (q.out) continue
      const v = positions[i]
      const swing = Math.sin((Math.PI * q.swing) / 0.34)
      const strength = q.gear ? 1.24 : 1
      grips[i].localToWorld(hand.set(0.045, -0.32, -0.061))
      mallets[+q.gear](
        hand.x,
        hand.y,
        hand.z,
        p.angle,
        strength,
        strength,
        -0.54 - 1.26 * swing,
        -0.29,
      )
      if (swing > 0.16)
        sweep(v.x, v.y + 0.725, v.z, p.angle, 1.22 + 0.52 * swing)
      if (q.shield > 0)
        for (const side of [0, 1])
          aura(
            v.x,
            v.y + 0.47 + side * 0.712,
            v.z,
            t,
            0.84 + Math.sin(t * 6 + side) * 0.054,
          )
      if (q.hit > 0) burst(v.x, v.y + 1.54, v.z, 1 - q.hit / 0.52, 6, 1.05)
    }
    parts.end()
  }
}
