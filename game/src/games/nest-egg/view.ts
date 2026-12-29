import * as T from 'three'
import type { View } from '../../kit/world'
import type { Player, State } from '../../kit/types'
import { hud } from './hud'
import { playfield } from './playfield'
import { arenas } from './arenas'
import './style.css'
import { rules, type Match } from './rules'
export { rules }
function follow(s: State, p: Player) {
  const q = (s.data as Match).crew?.[p.id]
  return q?.out && !q.respawn ? s.players[q.watch] || p : p
}
export function make(scene: T.Scene): View {
  const sky = arenas(scene),
    draw = playfield(scene)
  let people: T.Vector3[] = [],
    grips: T.Object3D[] = []
  let tilt = 0.43,
    last = 0
  return {
    hands(anchors) {
      grips = anchors
    },
    arrange(s, me, positions) {
      people = positions
    },
    visible(s, p) {
      return s.data.crew?.[p.id]?.out === false
    },
    observe(s, me) {
      const q = follow(s, me)
      return q === me ? undefined : q.id
    },
    tagArea: (x, y) => Math.abs(x) < 0.48 && y > -0.43 && y < 0.41,
    eyeFloor: 0,
    fact: (p) =>
      p.stat
        ? p.stat + ' egg' + (p.stat === 1 ? '' : 's') + ' smashed'
        : 'Never cracked an egg',
    camera(look, offset, yaw, pitch, focus) {
      const a = Math.max(
          0.34,
          Math.min(1.25, tilt + (pitch - 0.31) * 0.67 + focus * 0.053),
        ),
        r = 10.55 - focus * 1.87
      const x = Math.sin(yaw),
        z = Math.cos(yaw)
      const ahead =
        (tilt > 0.59 ? Math.max(1.04, 2.12 - 2.25 * (tilt - 0.59)) : 2.12) *
        (1 - focus)
      look.x -= x * ahead
      look.z -= z * ahead
      look.y = Math.max(0.938, look.y)
      offset.set(x * Math.cos(a) * r, Math.sin(a) * r, z * Math.cos(a) * r)
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Match,
        q = d.crew?.[me.id]
      if (!q) return ['', '', 'Get ready', '']
      this.jump = d.finished || q.out ? '' : 'Jump'
      this.closeup =
        d.finished ||
        d.homes.some(
          (h) =>
            !d.crew[h.owner].egg &&
            s.focus &&
            Math.hypot(s.focus.x - h.egg.x, s.focus.z - h.egg.z) < 0.8,
        )
      const who = follow(s, me)
      // See all the lanes from home, then look down past the hat near a target.
      const nearest = Math.min(
        ...d.targets
          .concat(
            d.homes
              .filter((h) => h.owner !== who.id && d.crew[h.owner].egg)
              .map((h) => h.egg),
          )
          .map((point) => Math.hypot(point.x - who.x, point.z - who.z)),
      )
      const home = d.homes.find((h) => h.owner === who.id)!
      const away = Math.min(
        1,
        Math.hypot(who.x - home.x, who.z - home.z) * 0.129,
      )
      const angle =
        0.394 +
        away * 0.197 +
        0.545 * Math.max(0, Math.min(1, (5 - nearest) * 0.35))
      tilt += (angle - tilt) * (1 - Math.exp(-8 * Math.max(0, t - last)))
      last = t
      sky(t, s, who)
      draw(t, s, me, people, grips)
      return hud(s, me, device, yaw, who)
    },
  }
}
