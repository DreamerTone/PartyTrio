import * as T from 'three'
import type { View } from '../../kit/world'
import { rules, type Market } from './rules'
export { rules }
import { hud } from './hud'
import { arenas } from './arenas'
import { guests } from './guests'
import { stalls } from './stalls'
import './style.css'
export function make(scene: T.Scene): View {
  const land = arenas(scene),
    serve = stalls(scene),
    walk = guests(scene)
  return {
    forward: true,
    tagArea: (x, y) => Math.abs(x) < 0.49 && y < 0.34 && y > -0.405,
    fact: (p) =>
      p.stat
        ? p.stat + ' snack' + (p.stat === 1 ? '' : 's') + ' sold'
        : 'Ate the samples',
    camera(aim, offset, yaw, pitch, focus) {
      const a = Math.max(0.48, Math.min(1.18, 0.759 + (pitch - 0.31) * 0.68)),
        r = 13.5 + focus * 1.4
      const x = Math.sin(yaw),
        z = Math.cos(yaw)
      aim.x -= x * 2.23
      aim.z -= z * 2.23
      offset.set(x * Math.cos(a) * r, Math.sin(a) * r, z * Math.cos(a) * r)
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Market
      if (!d.stands) return ['', '', 'Get ready', '']
      this.jump = d.summary ? '' : 'Jump'
      land(t, s, me)
      serve(t, s, me, yaw)
      walk(t, d, yaw)
      return hud(s, me, device, yaw)
    },
  }
}
