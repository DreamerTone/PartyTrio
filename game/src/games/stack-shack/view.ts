import * as T from 'three'
import { Batch } from '../../kit/art'
import { position, type View } from '../../kit/world'
import { distance } from '../../kit/rules'
import { direction } from '../../kit/direction'
import type { Player, State } from '../../kit/types'
import {
  pantry,
  plate,
  grill,
  hatch,
  extra,
  prompts,
  type Food,
  type Match,
} from './rules'
import { food } from './food'
import { arenas } from './arenas'
import { customer, effects } from './props'
import { ticket } from './ticket'
import './style.css'
export { rules } from './rules'

function hint(
  s: State,
  p: Player,
  d: Match,
  yaw: number,
  device: string,
  action: string,
  special: string,
) {
  const a = d.cooks[p.id]
  const near = (obj: typeof plate) => distance(obj, p) < 1.95
  const actionKey = device === 'keys' ? 'E' : device === 'pad' ? 'X' : action
  const specialKey = device === 'keys' ? 'Q' : device === 'pad' ? 'B' : special
  const go = (destination: typeof plate, what: string) =>
    direction(p, destination, yaw) + ' • ' + what
  const wrong = d.stack.some((item, n) => item !== d.order[n])
  const ready = d.stack.length === d.order.length && !wrong
  if (d.served) return 'Order served!'
  if (a.grace > 1.2) return 'Slipping • Hold on!'
  if (wrong) {
    if (a.hand) return 'Free your hands to fix the tower'
    return near(plate)
      ? specialKey + ' • Remove a layer'
      : go(plate, 'Fix the stack at the plate')
  }
  if (d.carrier) {
    if (d.carrier !== p.id) return 'Clear a path to the hatch!'
    const dest =
      s.twist === 5 && distance(extra, p) < distance(hatch, p) ? extra : hatch
    if (near(dest)) return actionKey + ' • Hand it over'
    if (a.steady > 0 || a.brace > 0) return go(dest, 'Walk to hatch')
    return go(dest, 'Hatch • ' + specialKey + ' to balance')
  }
  if (s.phase === 'warm') {
    const jump = device === 'touch' ? 'Jump' : device === 'pad' ? 'A' : 'Space'
    const btn = device === 'touch' ? 'Grab' : device === 'pad' ? 'X' : 'E'
    if (s.time > 20 && !a.hand)
      return btn + ' at a station • ' + jump + ' over spills'
    if (s.time < 9 && !a.throw && !a.hand)
      return (
        'Grab then ' + (device === 'touch' ? 'throw' : specialKey) + ' to pass'
      )
    if (!a.grab && !a.hand && !ready)
      return go(pantry[2], 'Grab any ingredient from the pantry')
    if (a.hand && !a.throw && s.time > 14)
      return specialKey + ' • Toss it to a teammate'
    if (!a.jump && s.time < 14 && s.time > 9) return 'Jump over ketchup spills'
  }
  if (a.hand === 'raw')
    return near(grill)
      ? actionKey + ' • Start cooking'
      : go(grill, 'Cook raw patties first')
  if (near(plate)) {
    if (a.hand && ready) return 'Throw the spare ingredient'
    if (a.hand) return actionKey + ' • Add by hand'
    if (ready) return actionKey + ' • Lift the tower'
    if (d.stack.length) return 'Keep building • ' + specialKey + ' to undo'
  }
  if (near(grill) && d.grill >= 0)
    return d.grill === 1
      ? actionKey + ' • Take off the grill'
      : 'Grilling • ' + Math.round(100 * d.grill) + '%'
  if (a.hand) return go(plate, 'Stack at the center table')
  if (ready) return go(plate, 'Pick up the tower')
  if (near(grill)) return 'Bring a raw patty to grill'
  if (pantry.some(near) && action)
    return device === 'touch'
      ? 'Grab from the pantry'
      : actionKey + ' • Grab from the pantry'
  return go(pantry[2], 'Read the picture bottom to top')
}

export function make(scene: T.Scene): View {
  const updateArena = arenas(scene)
  const guest = customer(scene)
  const fx = effects(scene)
  // Reuse meshes as ingredients change hands, fly or become part of the order.
  const paddles = Array.from({ length: 3 }, () =>
    new Batch()
      .box(0x55283d, 0.81, 0.935, -0.19, 0.8, 0.12, 0.141, 0.012, 0, 0.35)
      .cyl(0xe2fbff, 1.13, 0.957, -0.31, 0.394, 0.084, 0.018)
      .mesh(scene),
  )
  const pool = new Map<Food, T.Mesh[]>()
  const take = (kind: Food, x: number, y: number, z: number, size = 1) => {
    const list = pool.get(kind) || []
    let mesh = list.find((m) => !m.visible)
    if (!mesh) {
      mesh = food(kind)
      list.push(mesh)
      scene.add(mesh)
      pool.set(kind, list)
    }
    mesh.visible = true
    mesh.position.set(x, y, z)
    mesh.scale.setScalar(size)
    mesh.rotation.set(0, 0, 0)
    return mesh
  }
  return {
    // Local prediction and interpolation can cut corners across the plate.
    constrain(pos, s) {
      const r = Math.hypot(pos.x, pos.z)
      const min = s.twist === 0 ? 1.76 : 1.59
      if (r < min) {
        if (!r) pos.z = min
        else {
          pos.x *= min / r
          pos.z *= min / r
        }
      }
    },
    fact: (p) =>
      p.stat ? p.stat + ' layers stacked' : 'Official taste tester',
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.cooks?.[me.id]) return ['', '', 'Warming the grill…', '']
      updateArena(t, s)
      guest(t, s.round, s.time / d.limit)
      fx.spill.position.set(d.spill.x, 0, d.spill.z)
      fx.grill(t, d.grill)
      fx.burst.visible = !!s.focus && s.focusTime > 0.27
      if (s.focus && fx.burst.visible) {
        const k = 1.21 - s.focusTime
        fx.burst.position.set(s.focus.x, 1.12 + k * 3, s.focus.z)
        fx.burst.rotation.y = t * 3
        fx.burst.scale.setScalar(0.25 + 1.23 * k)
      }
      for (const list of pool.values())
        for (const piece of list) piece.visible = false
      const scale = s.twist === 0 ? 1.26 : 1
      if (d.grill >= 0)
        take(d.grill >= 1 ? 'patty' : 'raw', grill.x, 1.02, grill.z, 0.82)
      for (const item of d.loose) {
        const piece = take(
          item.kind,
          item.x,
          Math.max(0.02, item.y - 0.13),
          item.z,
          scale * 0.81,
        )
        if (item.y > 0.4) piece.rotation.z = t * 6
      }
      const tray = fx.tray
      tray.visible = !!d.carrier
      tray.position.set(plate.x, 1.02, plate.z)
      for (const paddle of paddles) paddle.visible = false
      for (const [seat, p] of s.players.entries()) {
        const a = d.cooks[p.id]
        if (!a) continue
        const loc = position(p.id) || p
        const dx = Math.sin(p.angle),
          dz = Math.cos(p.angle)
        if (d.carrier === p.id || a.hand) {
          const paddle = paddles[seat]
          paddle.visible = true
          paddle.position.set(loc.x, loc.y, loc.z)
          paddle.rotation.y = p.angle
        }
        if (d.carrier === p.id)
          tray.position.set(
            loc.x + dz * 1.22 - dx * 0.43,
            loc.y + 1.13,
            loc.z - dx * 1.22 - dz * 0.43,
          )
        else if (a.hand)
          take(
            a.hand,
            loc.x + dz * 1.13 - dx * 0.31,
            loc.y + 1.005,
            loc.z - dx * 1.13 - dz * 0.31,
            0.74 * scale,
          )
      }
      const { x, y, z } = tray.position
      let height = 0
      d.stack.forEach((kind, n) => {
        const w = (d.sway * (n + 1)) / d.stack.length
        const item = take(kind, x + w * 0.65, y + height, z, scale)
        item.rotation.y = n * 0.243
        item.rotation.z = -w * 0.22
        height += (kind === 'top' ? 0.34 : 0.22) * scale
      })
      const [action, special] = prompts(s, me)
      return [
        action,
        special,
        hint(s, me, d, yaw, device, action, special),
        ticket(s, d, device, me.id),
      ]
    },
  }
}
