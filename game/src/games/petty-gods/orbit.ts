import * as T from 'three'
import type { View } from '../../kit/world'
import { delta, wrap, speed, pos, type Planet } from './rules'
import { plant, onMap } from './sphere'
import { sky } from './sky'
import { clamp } from '../../kit/rules'

export function orbit(scene: T.Scene): Omit<View, 'update' | 'fact'> {
  const up = new T.Vector3(0, 1, 0),
    offset = new T.Vector3(),
    target = new T.Vector3()
  const orientation = new T.Quaternion()
  const planes: Array<{ x: number; z: number; angle: number }> = []
  const sun = scene.children.find((c) => c instanceof T.DirectionalLight)
  let k = 0,
    t = 0
  const horizon = sky(scene)
  return {
    up,
    onMap,
    hideTags: true,
    jump: 'Home',
    ride(s, me, input, dt, actors) {
      k = s.data.arena ?? 0
      t += dt
      actors.forEach((a, i) => {
        const p = s.players[i],
          local = p === me
        const f = (planes[i] ??= { x: p.x, z: p.z, angle: p.angle })
        const rate = 1 - Math.exp(-dt * (local ? 18 : 12))
        const predict = local && s.phase !== 'results' ? dt * speed : 0
        f.x += input.x * predict
        f.z += input.z * predict
        const dx = delta(p.x - f.x),
          dz = p.z - f.z
        const factor = Math.hypot(dx, dz) > 3 ? 1 : rate
        f.x = wrap(f.x + factor * dx)
        f.z = clamp(f.z + factor * dz, -10, 10)
        f.angle +=
          rate *
          Math.atan2(Math.sin(p.angle - f.angle), Math.cos(p.angle - f.angle))
        // Pull the cloud to the side during a landing so the animal
        // stays visible between the miracle and the camera.
        const planet = s.data as Planet
        let slide = 0
        for (const frog of planet.frogs) {
          const goal = pos(frog.to)
          const separation = Math.hypot(delta(f.x - goal.x), f.z - goal.z)
          slide = Math.max(slide, clamp(2.7 - separation, 0, 1))
        }
        const pose = plant(
          f.x - 1.32 * slide,
          f.z,
          2.75 + 0.085 * Math.sin(s.frame * 0.1 + i),
          f.angle,
          0,
          Math.sin(s.frame * 0.072 + i) * 0.065,
        )
        a.position.copy(pose.position)
        a.quaternion.copy(pose.quaternion)
        a.scale.setScalar(0.56)
        if (local) {
          const cut = s.focus && s.focusTime > 0 && s.event !== 'vote'
          const dx = cut ? delta(s.focus!.x - f.x) : 0,
            dz = cut ? s.focus!.z - f.z : 0
          const ease = clamp(Math.min(1.2 - s.focusTime, s.focusTime) * 5, 0, 1)
          const amount = dx * dx + dz * dz > 110 ? Number(ease > 0.5) : ease
          const x = f.x + amount * dx,
            z = f.z + amount * dz
          orientation.copy(plant(x, z, 0).quaternion)
          up.set(0, 1, 0).applyQuaternion(orientation)
          if (sun) sun.position.set(-22, 30, 14).applyQuaternion(orientation)
          target.copy(plant(x, z, 0.56).position)
        }
      })
    },
    camera(aim, cam, yaw, pitch, focus) {
      aim.copy(target)
      const tilt = 0.623 + pitch * 1.02
      const r = 13.29 - focus * 1.94
      offset
        .set(
          Math.sin(yaw) * Math.cos(tilt),
          Math.sin(tilt),
          Math.cos(yaw) * Math.cos(tilt),
        )
        .applyQuaternion(orientation)
      cam.copy(offset).multiplyScalar(r)
      horizon(k, t, up, aim, cam)
    },
  }
}
