import type { Point } from './types'

const compass = [
  'Ahead',
  'Ahead right',
  'Right',
  'Behind right',
  'Behind',
  'Behind left',
  'Left',
  'Ahead left',
]
type Place = Pick<Point, 'x' | 'z'>
export function direction(from: Place, to: Place, yaw: number) {
  const sector = Math.round(
    ((Math.atan2(to.x - from.x, from.z - to.z) + yaw) * 4) / Math.PI,
  )
  return compass[((sector % 8) + 8) % 8]
}
