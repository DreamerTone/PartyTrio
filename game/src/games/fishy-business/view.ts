import * as T from 'three'
import { type View } from '../../kit/world'
import { hidden, prompts, type Match } from './rules'
import { arenas } from './arenas'
import { cargoView } from './cargo'
import { dock } from './dock'
import './style.css'
export { rules } from './rules'

export function make(scene: T.Scene): View {
  const port = arenas(scene)
  const boxes = cargoView(scene)
  const view: View = {
    closeup: true,
    hideTags: true,
    // At a shared exit or boarding ramp, spread overlapping silhouettes to
    // the sides of the player. Keep the host's interaction points unchanged.
    arrange(s, me, points) {
      const order = s.players
        .map((_, i) => i)
        .sort(
          (a, b) => Number(s.players[b] === me) - Number(s.players[a] === me),
        )
      for (const p of points) p.z = Math.max(-4.32, p.z)
      for (let k = 1; k < order.length; k++) {
        const a = points[order[k]]
        const actor = s.players[order[k]]
        if (hidden(actor)) continue
        for (let j = 0; j < k; j++) {
          const b = points[order[j]]
          const dx = a.x - b.x,
            dz = a.z - b.z
          if (Math.abs(a.y - b.y) > 0.95 || Math.hypot(dx, dz) > 1.55) continue
          const side =
            Math.abs(dx) < 0.1 ? (order[k] === 1 ? -1 : 1) : Math.sign(dx)
          a.x = b.x + side * Math.sqrt(Math.max(0, 1.55 ** 2 - dz * dz))
        }
      }
    },
    visible: (s, p, me) =>
      (p.id === me.id || !hidden(p)) &&
      !(
        s.focus &&
        s.focusTime > 0.1 &&
        Math.hypot(p.x - s.focus.x, p.z - s.focus.z) < 3.15
      ),
    fact: (p) =>
      p.stat === 1
        ? 'One very long delivery'
        : p.stat
          ? p.stat + ' crates hauled'
          : 'Travelled light',
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.crew?.[me.id]) return ['', '', 'Docking…', '']
      port(t, s)
      boxes(t, s, me, yaw)
      const [action, special] = prompts(s, me)
      const [aim, report] = dock(s, me, yaw, device, action, special)
      return [action, special, aim, report]
    },
  }
  return view
}
