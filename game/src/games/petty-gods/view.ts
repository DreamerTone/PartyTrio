import * as T from 'three'
import type { View } from '../../kit/world'
import type { Planet } from './rules'
import { orbit } from './orbit'
import { ground } from './ground'
import { village } from './village'
import { miracles } from './miracles'
import { life } from './life'
import { hud } from './hud'
import './style.css'
export { rules } from './rules'

export function make(scene: T.Scene): View {
  const world = orbit(scene),
    terrain = ground(scene),
    buildings = village(scene),
    cast = miracles(scene),
    people = life(scene)
  let positions: T.Vector3[] = []
  return {
    ...world,
    fact: (p) => p.stat + (p.stat === 1 ? ' miracle' : ' miracles'),
    arrange(_s, _p, pts) {
      positions = pts
    },
    update(t, s, p, device, yaw) {
      const d = s.data as Planet
      if (!d.tiles) return ['', '', 'Watching the clouds', '']
      terrain(d)
      buildings(
        d,
        s.focus && s.focusTime > 0.1 ? { ...p, ...s.focus } : p,
        t,
        s.phase === 'warm' || d.free,
      )
      people(s, t, yaw)
      cast(d, p, t, positions, s.players.indexOf(p))
      return hud(s, p, device)
    },
  }
}
