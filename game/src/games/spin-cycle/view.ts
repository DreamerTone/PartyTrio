import * as T from 'three'
import { clamp } from '../../kit/rules'
import type { View } from '../../kit/world'
import { scenery } from './scenery'
import { hud } from './hud'
import { machines } from './machines'
import { obstacles } from './hazards'
import { type Spin } from './rules'
import './style.css'
export { rules } from './rules'

export function make(scene: T.Scene): View {
  const sun = scene.children.find((c) => c instanceof T.DirectionalLight)
  if (sun) {
    scene.add(sun.target)
    Object.assign(sun.shadow.camera, {
      left: -21,
      right: 21,
      bottom: -21,
      top: 21,
    })
    sun.shadow.camera.updateProjectionMatrix()
  }
  const backdrop = scenery(scene)
  const equipment = machines(scene),
    hazards = obstacles(scene)
  let hands: T.Object3D[] = []
  let boss = 0,
    roll = 0,
    boost = 0
  return {
    forward: true,
    eyeFloor: -0.14,
    hands(a) {
      hands = a
      equipment.hands(a)
    },
    arrange(s, me, positions) {
      const d = s.data as Spin
      // Give the group three perches at the same finish. Keep a free
      // path behind them for anyone bringing the last parcel.
      positions.forEach((pos, i) => {
        const r = d.riders[i],
          p = s.players[i]
        if (r.arrived) {
          const goal =
            d.short && r.shortcut && Math.abs(p.z - d.short.z) < 3
              ? d.short
              : d.exit
          pos.set(
            goal.x + (i - (positions.length - 1) / 2) * 1.43,
            0.25,
            goal.z + (i === 1 ? 0.918 : 0.143),
          )
        } else if (p.ground && p.y === 0) {
          const pad = d.pads.find(
            (q) => Math.hypot(q.x - pos.x, q.z - pos.z) < 1.56,
          )
          if (pad) pos.y = 0.247
        }
      })
      for (let repeat = 0; repeat < 2; repeat++) {
        for (let i = 1; i < positions.length; i++)
          for (let j = 0; j < i; j++) {
            const a = positions[i],
              b = positions[j]
            const dz = a.z - b.z,
              dy = a.y - b.y,
              limit = s.twist === 2 ? 0.814 : 1.415
            if (Math.abs(dy) > 1.91 || Math.abs(dz) >= limit) continue
            const sep =
              Math.sqrt(Math.max(0, limit * limit - dz * dz - dy * dy * 0.42)) -
              Math.abs(a.x - b.x)
            if (sep <= 0) continue
            const sign = a.x < b.x ? -1 : 1
            const shift =
              s.players[j] === me ? 1 : s.players[i] === me ? 0 : 0.5
            a.x = clamp(a.x + sign * sep * shift, -7.59, 7.59)
            b.x = clamp(b.x - sign * sep * (1 - shift), -7.59, 7.59)
          }
      }
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Spin
      if (sun) {
        const z = Math.floor((me.z - 4) * 4) / 4
        sun.target.position.z = z
        sun.position.z = z + 13
      }
      backdrop(t, s, me)
      hands.forEach((h, i) => {
        const root = h.parent!.parent!,
          r = d.riders[i]
        const scale = s.twist === 2 ? 0.55 : 1
        root.scale.setScalar(scale)
        root.rotation.x = r.hit
          ? Math.sin(r.hit * 7.48) * 0.47
          : r.dash
            ? -0.45
            : r.launched
              ? -0.236
              : 0
        root.rotation.z = r.hit
          ? 0.46 * Math.sin(16 * r.hit)
          : r.cling
            ? 0.195 * Math.sign(s.players[i].x)
            : 0
        if (r.carry || r.cast) h.rotation.x = 1.22
      })
      hazards(t, d, me, yaw)
      equipment.draw(t, s, me, yaw)
      const rider = d.riders[s.players.indexOf(me)]
      boss =
        d.chapter === 3
          ? 0.83 + 0.17 * clamp((-me.z - 32) / 20, 0, 1)
          : d.chapter === 1
            ? clamp((-me.z - 43) / 14, 0, 1)
            : 0
      roll = d.chapter === 1 ? Math.sin(d.turn) * 0.253 : 0
      boost = rider.dash ? 1 : rider.boost ? 0.4 : 0
      return hud(s, me, device, yaw)
    },
    camera(aim, cam, yaw, pitch, focus) {
      const show = Math.max(boss, 0.7 * focus)
      const a = clamp(0.128 + pitch, 0.265, 0.818) - 0.213 * show
      const reach = 10.93 + focus * 1.44 + boost * 0.733
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      aim.z -= dz * (1.332 + 0.91 * show)
      aim.x -= dx * 1.43
      aim.y += show * 0.124
      const radius = Math.cos(a) * reach
      cam.set(
        clamp(dx * radius + roll, -11 - aim.x, 11 - aim.x),
        Math.sin(a) * reach,
        clamp(dz * radius, -72 - aim.z, 17 - aim.z),
      )
    },
    tagArea: (x, y) => Math.abs(x) < 0.553 && y < 0.372 && y > -0.27,
    fact(p, s) {
      const i = s?.players.indexOf(p) ?? -1
      const tales = (s?.data as Spin | undefined)?.tales?.[i]
      if (!tales) return p.stat + ' power plays'
      if (i === 0 && tales.soaked)
        return (
          tales.soaked +
          (tales.soaked === 1 ? ' trip' : ' trips') +
          ' down the drain'
        )
      if (i === 1 && tales.jolts)
        return 'Bounced off ' + tales.jolts + ' obstacles'
      if (tales.flights)
        return Math.ceil(tales.flights / 30) + 's pretending to fly'
      return tales.bursts + ' laundry dashes'
    },
  }
}
