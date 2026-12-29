import * as T from 'three'
import type { Tile } from './rules'

export const radius = 60 / (2 * Math.PI)
export const tints = [0xff414c, 0x00da9a, 0x329cff]
const pose = new T.Object3D(),
  q = new T.Quaternion(),
  e = new T.Euler()
export const floor = (tile: Tile) =>
  tile.bridge ? 0.088 : tile.land ? 0 : tile.ice ? -0.09 : -0.21

// The equator is the XY circle. Tilt the tangent plane toward the south
// pole and rotate it about the polar axis to reach a given longitude.
// Returned pose is scratch space, copy the fields before the next call.
export function plant(
  x: number,
  z: number,
  h: number,
  yaw = 0,
  pitch = 0,
  roll = 0,
) {
  pose.rotation.set(z / radius, 0, -x / radius, 'ZXY')
  pose.position.set(0, radius + h, 0).applyQuaternion(pose.quaternion)
  if (yaw || pitch || roll)
    pose.quaternion.multiply(q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ')))
  pose.updateMatrix()
  return pose
}

export function onMap(v: T.Vector3) {
  const length = v.length()
  return new T.Vector3(
    (Math.atan2(v.x, v.y) * radius + 60) % 60,
    length - radius,
    Math.asin(v.z / length) * radius,
  )
}
