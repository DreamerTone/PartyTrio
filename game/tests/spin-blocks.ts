import * as T from 'three'
import { Batch, accents, ink } from '../src/kit/art'
import { Copies } from '../src/kit/copies'
import { direction } from '../src/kit/direction'
import type { View } from '../src/kit/world'
import {
  rules,
  type Spin,
  hint,
  power,
  target,
  resumePad,
} from '../src/games/spin-cycle/rules'
export { rules }

export function make(scene: T.Scene): View {
  const blocks = new Copies(scene)
  const box = (color: number) =>
    blocks.part(new Batch().box(color, 0, 0, 0, 1, 1, 1, 0.02), 20, true)
  const ground = box(0x6cd4cf),
    dark = box(ink),
    zip = box(0xffd944),
    hazard = box(0xff423c)
  const pads = accents.map(box)
  scene.background = new T.Color(0x92bfe2)
  scene.fog = new T.Fog(0x92bfe2, 30, 95)
  return {
    forward: true,
    update(t, s, me, device, yaw) {
      const d: Spin = s.data,
        n = s.players.indexOf(me)
      blocks.begin()
      const segment = (z: number, end: number) =>
        ground(0, -0.4, (z + end) / 2, 0, 16, 0.8, 0, 0, z - end)
      const a = d.gap + d.span / 2,
        b = d.gap - d.span / 2
      segment(9, a)
      segment(b, -70)
      if (d.patched) segment(a, b)
      else ground(6 * d.lane, -0.4, d.gap, 0, 4, 0.8, 0, 0, d.span)
      d.pads.forEach((p, i) => {
        const paint = p.on ? dark : pads[i]
        paint(p.x, p.y / 2 + 0.13, p.z, 0, 2.8, p.y + 0.24, 0, 0, 2.8)
        const parcel = d.parcels[i]
        if (parcel) paint(parcel.x, 0.8, parcel.z, t, 1)
      })
      for (const h of d.hazards)
        if (!h.off) {
          const height = h.kind === 'wall' ? 4 : 1
          hazard(h.x, h.y + height / 2, h.z, 0, h.width, height, 0, 0, 1)
        }
      zip(d.exit.x, 0.22, d.exit.z, 0, 3, 0.44, 0, 0, 3)
      if (d.short) hazard(d.short.x, 0.2, d.short.z, 0, 3, 0.4, 0, 0, 3)
      if (s.phase === 'warm' && d.save > 1)
        zip(resumePad.x, 0.13, resumePad.z, 0, 3.5, 0.26, 0, 0, 3.5)
      blocks.end()
      return [
        power(s, me, n),
        'Dash',
        direction(me, target(s, me, n), yaw) + ' • ' + hint(s, me, n),
        '<div class="pill">' + d.title + ' • ' + (d.beat + 1) + '/10</div>',
      ]
    },
    fact: (p) => p.stat + ' power plays',
  }
}
