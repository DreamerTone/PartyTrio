import * as T from 'three'
import type { View } from '../../kit/world'
import type { State, Player } from '../../kit/types'
import { rules, type Match } from './rules'
import { suits } from './suits'
import { arenas } from './arenas'
import { floorplan } from './floorplan'
import { hud } from './hud'
import './style.css'
export { rules }

function follow(s: State, p: Player) {
  const d = s.data as Match,
    c = d.crew?.[p.id]
  return c?.out && d.stage === 'party' ? s.players[c.watch] : p
}
export function make(scene: T.Scene): View {
  const setting = arenas(scene),
    actors = suits(scene),
    signs = floorplan(scene)
  let players: T.Vector3[] = []
  let film = false
  return {
    visible: () => false,
    observe: (s, p) =>
      (s.data as Match).crew?.[p.id]?.out ? follow(s, p)?.id : undefined,
    hideTags: true,
    arrange(_s, _p, positions) {
      players = positions
    },
    fact: (p) =>
      p.stat === 0
        ? 'No pies on target'
        : p.stat === 1
          ? '1 tin suit caught'
          : p.stat + ' tin suits caught',
    camera(aim, cam, yaw, pitch, focus) {
      if (film) {
        aim.set(0, 0, -0.22)
        cam.set(0, 30, 1.65)
        return
      }
      const angle = 0.365 + pitch * 0.66
      const r = 8.17 + focus * 1.65
      aim.y += 0.31
      aim.x -= Math.sin(yaw) * 1.26
      aim.z -= Math.cos(yaw) * 1.26
      cam.set(
        Math.sin(yaw) * Math.cos(angle) * r,
        Math.sin(angle) * r,
        Math.cos(yaw) * Math.cos(angle) * r,
      )
    },
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.crew?.[me.id]) return ['', '', 'Arriving at the party', '']
      const watch = follow(s, me) ?? me
      film = d.stage === 'replay'
      this.jump = film || d.crew[me.id].out ? '' : 'Jump'
      setting(t, s, watch)
      actors(t, s, me, watch, players, yaw)
      signs(s, me, players)
      return hud(s, me, watch, device, yaw)
    },
  }
}
