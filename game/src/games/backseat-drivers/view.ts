import * as T from 'three'
import type { View } from '../../kit/world'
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
  return {
    ...ride(scene, van),
    hideTags: true,
    fact: (p) => p.stat + ' times the roof came to the rescue',
    update(t, s, me, device) {
      const d = s.data as Match
      if (!d.van) return ['', '', 'Key in the ignition', '']
      paint(t, s)
      route(d, s.twist === 3)
      drive(t, d, s.twist === 0)
      return dashboard(s, me, device)
    },
  }
}
