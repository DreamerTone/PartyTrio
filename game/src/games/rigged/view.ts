import * as T from 'three'
import type { View } from '../../kit/world'
import type { State, Player } from '../../kit/types'
import { rules, type Match, solid, snap } from './rules'
import { guide } from './guide'
import { track } from './track'
import { gadgets } from './gadgets'
import { arenas } from './arenas'
import './style.css'
export { rules }

function follow(s: State, me: Player) {
  const d = s.data as Match
  if (!d.racers?.[me.id]?.done || s.focusTime > 0) return
  return s.players
    .filter((p) => !d.racers[p.id]?.done)
    .sort((a, b) => a.z - b.z)[0]
}

export function make(scene: T.Scene): View {
  const setting = arenas(scene)
  const toys = gadgets(scene)
  const floor = track(scene)
  return {
    eyeFloor: 0,
    forward: true,
    hideTags: true,
    observe: (s, p) => follow(s, p)?.id,
    // Crowded checkpoints preserve the local prediction. Step other figures
    // sideways on the same deck instead of merging their silhouettes.
    arrange(s, me, points) {
      const d = s.data as Match
      if (!d.racers) return
      const watched = follow(s, me) || me
      const order = s.players
        .map((_, n) => n)
        .sort(
          (a, b) =>
            Number(s.players[b] === watched) - Number(s.players[a] === watched),
        )
      const valid = (p: T.Vector3) =>
        Math.abs(p.x) < 7.9 &&
        (Math.abs(p.z) >= 19.5 || d.stage === 'build' || solid(d, snap(p)))
      for (const [i, n] of order.entries()) {
        const point = points[n]
        const clear = (p: T.Vector3) =>
          order
            .slice(0, i)
            .every((m) => p.distanceToSquared(points[m]) > 1.45 * 1.45)
        if (i && !clear(point) && point.y > -0.25) {
          const alt = point.clone()
          outer: for (const off of [1.38, 1.84, 2.45]) {
            for (const angle of [
              0,
              Math.PI,
              Math.PI / 4,
              -Math.PI / 4,
              (3 * Math.PI) / 4,
              (-3 * Math.PI) / 4,
              Math.PI / 2,
              -Math.PI / 2,
            ]) {
              alt.copy(point)
              alt.x += Math.cos(angle) * off
              alt.z += Math.sin(angle) * off
              if (valid(alt) && clear(alt) && Math.abs(alt.z) < 25.3) {
                point.copy(alt)
                break outer
              }
            }
          }
        }
        if (
          point.y >= 0 &&
          point.y < 0.16 &&
          Math.abs(point.z) < 19.5 &&
          d.pieces.some((p) => p.tile === snap(point))
        )
          point.y = 0.16
      }
    },
    fact: (p) =>
      p.stat === 0
        ? 'Never took a tumble'
        : p.stat === 1
          ? 'One surprise landing'
          : p.stat + ' trips into the void',
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.racers?.[me.id]) return ['', '', 'Heading to the start…', '']
      setting(t, s)
      floor(t, s, me)
      toys(t, s)
      return guide(s, me, device, yaw, follow(s, me))
    },
  }
}
