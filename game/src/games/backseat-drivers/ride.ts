import * as T from 'three'
import type { View } from '../../kit/world'
import type { Match } from './rules'
import { clamp } from '../../kit/rules'

export function ride(
  scene: T.Scene,
  van: T.Group,
): Pick<View, 'camera' | 'ride' | 'vehicle'> {
  const sun = scene.children.find(
    (x) => x instanceof T.DirectionalLight,
  ) as T.DirectionalLight
  scene.add(sun.target)
  const heading = new T.Vector3()
  let last = -1,
    turn = 0,
    hop = 0
  let ahead = 0
  let ending = false
  const position = van.position
  return {
    vehicle: position,
    ride(s, me, input, dt, actors) {
      const d = s.data as Match
      if (!d.van) return
      const v = d.van
      const reset =
        last < 0 ||
        s.frame < last ||
        Math.abs(v.z - position.z) > 12 ||
        d.progress < 1
      const lead = me.id === d.driver ? input.x : 0
      const gas = me.id === d.pedals ? -input.z : 0
      // Feed the action to the seat and the van before the next host
      // snapshot. Small corrections stay tied to the authoritative lane.
      if (!reset) {
        const travel = dt * Math.max(0, d.speed + gas * 1.2)
        position.x += dt * (v.vx * 0.78 + lead * 1.9)
        position.z -= travel
      }
      last = s.frame
      const smooth = reset ? 1 : 1 - Math.exp(-dt * 16)
      heading.set(v.x + lead * 0.12, v.y, v.z)
      position.lerp(heading, smooth)
      turn +=
        (clamp(Math.atan2(-v.vx, Math.max(4, d.speed)), -0.48, 0.48) - turn) *
        (reset ? 1 : 1 - Math.exp(-dt * 9))
      hop += (v.y - hop) * smooth
      ahead += (clamp(d.speed / 18, 0, 1) - ahead) * smooth
      van.rotation.set(
        clamp(-v.vy * 0.014, -0.11, 0.11),
        turn,
        clamp(-v.vx * 0.013, -0.113, 0.113),
        'YXZ',
      )
      ending = d.stage === 'delivery'
      actors.forEach((actor, n) => {
        const id = s.players[n].id
        const back = id === d.roof
        actor.scale.setScalar(0.65)
        actor.position.set(
          back ? 0 : id === d.driver ? -0.55 : 0.55,
          back ? 1.05 : 0.85,
          back ? 0.49 : -0.55,
        )
        actor.position.applyQuaternion(van.quaternion).add(position)
        actor.quaternion.copy(van.quaternion)
        actor.rotateY(Math.sin(d.ticks * 0.045 + n) * 0.083)
      })
      sun.target.position.set(position.x, 0, position.z - 9)
      sun.position.set(position.x - 24, 29, position.z + 4)
    },
    camera(aim, cam, yaw, pitch, focus) {
      const a = yaw + turn * 0.44
      const look = 2.35 + ahead * 0.87
      aim.set(
        position.x - Math.sin(turn) * look,
        0.96 + hop * 0.65,
        position.z - look,
      )
      const distance = 11.15 + ahead
      cam.set(
        Math.sin(a) * distance,
        4.99 + (pitch - 0.31) * 6,
        Math.cos(a) * distance,
      )
      if (ending) {
        const q = Math.max(0.35, focus)
        cam.lerp(heading.set(4.5, 2.7, 5.9), q)
        aim.lerp(heading.copy(position).setY(position.y + 1.3), q)
      }
    },
  }
}
