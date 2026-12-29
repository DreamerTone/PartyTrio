import * as T from 'three'
import type { View } from '../../kit/world'
import { sound } from '../../kit/sound'
import { ride } from './ride'
import { rules, type Match } from './rules'
import { decorate } from './van'
import { street } from './street'
import { arenas } from './arenas'
import { dashboard } from './dash'
import './style.css'
export { rules }

export function make(scene: T.Scene): View {
  const van = new T.Group()
  scene.add(van)
  const paint = arenas(scene),
    drive = decorate(van),
    route = street(scene)
  let previousSpeed = 0,
    previousTime = 0,
    lastSkid = -1
  return {
    ...ride(scene, van),
    hideTags: true,
    fact: (p) => p.stat + ' times the roof came to the rescue',
    update(t, s, me, device) {
      const d = s.data as Match
      if (!d.van) return ['', '', 'Key in the ignition', '']
      if (d.stage === 'run' && (s.phase === 'warm' || s.phase === 'play')) {
        const hardBrake =
          d.speed < previousSpeed - 12 * Math.max(0.024, t - previousTime)
        if (d.speed > 4 && previousSpeed <= 4) sound('throttle')
        if (
          (hardBrake || (d.speed > 8 && Math.abs(d.steering) > 0.81)) &&
          !d.hit &&
          !d.air &&
          t - lastSkid > 0.9
        ) {
          sound('tire')
          lastSkid = t
        }
      }
      previousSpeed = d.speed
      previousTime = t
      paint(t, s)
      route(d, s.twist === 3)
      drive(t, d, s.twist === 0)
      return dashboard(s, me, device)
    },
  }
}
