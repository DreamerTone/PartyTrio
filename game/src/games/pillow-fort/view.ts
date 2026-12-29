import * as T from 'three'
import type { View } from '../../kit/world'
import type { State, Player } from '../../kit/types'
import { rules, type Match } from './rules'
import { quilts } from './quilts'
import { battle } from './battle'
import { arenas } from './arenas'
import { night } from './night'
import { hud } from './hud'
import './style.css'
export { rules }
function follow(s: State, p: Player) {
  const d = s.data as Match
  if (!d.crew?.[p.id]?.out) return p
  return s.players[d.crew[p.id].watch] ?? p
}
export function make(scene: T.Scene): View {
  const decor = arenas(scene),
    draw = quilts(scene),
    paint = battle(scene),
    dark = night(scene)
  let people: T.Vector3[] = []
  return {
    arrange(_s, _p, positions) {
      people = positions
    },
    tagArea: (x, y) => Math.abs(x) < 0.46 && y > -0.43 && y < 0.405,
    visible(s, p) {
      const c = (s.data as Match).crew?.[p.id]
      return !!c && !c.out && !c.respawn
    },
    observe(s, me) {
      const p = follow(s, me)
      return p === me ? undefined : p.id
    },
    fact: (p) =>
      p.stat === 0
        ? 'Never landed a knockout'
        : p.stat + ' knockout' + (p.stat === 1 ? '' : 's'),
    camera(look, offset, yaw, pitch, focus) {
      const a = Math.max(0.43, Math.min(1.2, 0.377 + pitch * 0.52)),
        r = 9.98 + focus * 1.65
      const x = Math.sin(yaw),
        z = Math.cos(yaw)
      look.x -= x * 1.74
      look.z -= z * 1.74
      look.y += 0.12
      offset.set(x * Math.cos(a) * r, Math.sin(a) * r, z * Math.cos(a) * r)
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Match,
        c = d.crew?.[me.id]
      if (!c) return ['', '', 'Get ready', '']
      this.jump = c.out || c.respawn > 0 || d.finished ? '' : 'Jump'
      decor(t, s, follow(s, me))
      draw(s, me)
      dark(t, d)
      paint(t, s, me, people, yaw)
      return hud(s, me, device, yaw, follow(s, me))
    },
  }
}
