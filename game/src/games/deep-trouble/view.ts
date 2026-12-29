import * as T from 'three'
import { Copies } from '../../kit/copies'
import { clamp } from '../../kit/rules'
import type { View } from '../../kit/world'
import type { Mine } from './rules'
import { hud } from './hud'
import { backdrop } from './arenas'
import { seams } from './seams'
import { rig, flood } from './rig'
import './style.css'
export { rules } from './rules'

function build(scene: T.Scene, k: number) {
  const layer = new T.Scene()
  backdrop(layer, k)
  scene.add(layer)
  const pool = new Copies(layer),
    rock = seams(pool, k),
    line = rig(pool),
    lava = flood(pool)
  return {
    layer,
    render(d: Mine, t: number, anchors: T.Object3D[], i: number) {
      pool.begin()
      rock(d, t)
      line(d, t, anchors, i)
      lava(d.lava, t)
      pool.end()
    },
  }
}

export function make(scene: T.Scene): View {
  const layers = new Map<number, ReturnType<typeof build>>()
  let anchors: T.Object3D[] = []
  let alarm = false
  const heat = new T.PointLight(0xff6432, 0, 14, 1.36)
  scene.add(heat)
  return {
    fixedAxes: true,
    hideTags: true,
    fact: (p) =>
      p.score + ' gold · ' + p.stat + (p.stat === 1 ? ' block' : ' blocks'),
    hands(a) {
      anchors = a
    },
    visible(s, p) {
      return !!s.data.miners && !s.data.miners[s.players.indexOf(p)].lost
    },
    observe(s, me) {
      const d = s.data as Mine
      const m = d.miners?.[s.players.indexOf(me)]
      if (!m?.lost && !m?.safe) return
      return s.players.find((_, i) => !d.miners[i].lost && !d.miners[i].safe)
        ?.id
    },
    arrange(s, me, positions) {
      positions.forEach((pos, n) => {
        const p = s.players[n]
        pos.z = p === me ? 0.135 : -0.082
        if (p.ground) pos.y = p.y
        pos.x = clamp(pos.x, p.x - 0.193, p.x + 0.193)
      })
    },
    camera(aim, cam, yaw, pitch, focus) {
      aim.x = clamp(aim.x, -10.9, 10.9)
      aim.y = clamp(aim.y - 0.97, -18.1, -0.825)
      const surface = clamp((aim.y + 6) / 5, 0, 1)
      cam.set(
        yaw * 2.4,
        0.149 + surface * 2.42 + (pitch - 0.31) * 3.4,
        14.665 + surface * 1.3 + (alarm ? 1.32 : 0) - focus * 1.471,
      )
    },
    update(t, s, me, device) {
      const d = s.data as Mine
      if (!d.miners) return ['', '', 'Get ready', '']
      const k = d.arena,
        i = s.players.indexOf(me)
      if (!layers.has(k)) layers.set(k, build(scene, k))
      const active = layers.get(k)!
      for (const item of layers.values()) item.layer.visible = item === active
      scene.background = active.layer.background
      scene.fog = active.layer.fog
      alarm = d.alarm
      heat.intensity = alarm ? 21 + 2 * Math.sin(t * 8) : 4
      heat.position.set(me.x, d.lava + 0.34, 2.413)
      anchors.forEach((hand, n) => {
        const actor = hand.parent!.parent!
        actor.scale.setScalar(0.842)
        const m = d.miners[n]
        if (m.climb) actor.rotation.y = Math.PI
        if (m.target >= 0)
          actor.rotation.x = -0.173 * Math.abs(Math.sin(t * 11))
      })
      active.render(d, t, anchors, i)
      return hud(s, me, device)
    },
  }
}
