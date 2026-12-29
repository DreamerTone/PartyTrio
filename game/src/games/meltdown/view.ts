import type * as T from 'three'
import type { View } from '../../kit/world'
import { rules, type Match } from './rules'
import { hud } from './hud'
import { van } from './van'
import { swarm } from './swarm'
import { tools, circle } from './kit'
import { arenas } from './arenas'
import './style.css'
export { rules }
export function make(scene: T.Scene): View {
  const serve = van(scene),
    crowd = swarm(scene),
    helpers = tools(scene),
    ring = circle(scene),
    land = arenas(scene)
  let positions: T.Vector3[] = [],
    grips: T.Object3D[] = []
  let slope = 0.61,
    last = 0
  return {
    forward: true,
    hands(all) {
      grips = all
    },
    arrange(_, me, all) {
      positions = all
    },
    tagArea: (x, y) => Math.abs(x) < 0.519 && y > -0.433 && y < 0.343,
    fact: (p) =>
      p.stat === 0
        ? 'Kept a cool head'
        : p.stat + ' heat critter' + (p.stat === 1 ? '' : 's') + ' popped',
    camera(look, offset, yaw, pitch, focus) {
      const a = Math.max(0.465, Math.min(1.23, slope + (pitch - 0.31) * 0.65)),
        r = 12.22 + focus * 1.65
      const x = Math.sin(yaw),
        z = Math.cos(yaw)
      const ahead = (2.587 - slope * 0.74) * (1 - focus * 0.47)
      look.x -= x * ahead
      look.z -= z * ahead
      offset.set(x * Math.cos(a) * r, Math.sin(a) * r, z * Math.cos(a) * r)
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.truck) return ['', '', 'Get ready', '']
      // Keep the boss and beam warning clear. Roles stay on the crew strip.
      this.hideTags = d.enemies.some((e) => e.boss)
      this.jump = d.finished ? '' : 'Jump'
      const { x, z } = d.truck
      const a = x - me.x,
        b = z - me.z
      const cut =
        Math.abs(a * Math.cos(yaw) - b * Math.sin(yaw)) < 1.97 &&
        a * Math.sin(yaw) + b * Math.cos(yaw) > 0.88 &&
        Math.hypot(a, b) < 5.83
      const angle = cut ? 1.091 : d.prep ? 0.592 : 0.674
      slope += (angle - slope) * (1 - Math.exp(-8 * Math.max(0, t - last)))
      last = t
      land(t, s, me)
      serve(t, d, cut)
      ring(t, d, me)
      helpers(t, s, positions, grips)
      crowd(t, d, yaw)
      return hud(s, me, device, yaw)
    },
  }
}
