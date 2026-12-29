import * as T from 'three'
import { Batch } from '../../kit/art'
import type { Player } from '../../kit/types'
import type { Spin } from './rules'

export type Motion = (t: number, d: Spin, me: Player, round: number) => void

export const half = Math.PI / 2,
  tau = Math.PI * 2,
  sides = [-1, 1],
  cream = 0xfff3d2,
  ice = 0xcaefff,
  red = 0xf3484c,
  berry = 0xff4f83,
  gold = 0xffb32f,
  mint = 0x26dac7,
  mulberry = 0x533457,
  marine = 0x27467e

// Shallow pressed details only need a front face. Their normal is local +Z.
export const disc = new T.CircleGeometry(1, 24),
  dot = new T.CircleGeometry(1, 9),
  sheet = new T.PlaneGeometry(),
  puff = new T.SphereGeometry(1, 7, 4),
  rim = new T.TorusGeometry(1, 0.087, 6, 28),
  cord = new T.TorusGeometry(1, 0.042, 5, 24),
  bolt = new T.CylinderGeometry(1, 1, 1, 8),
  lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}

export function hoop(
  b: Batch,
  color: number,
  x: number,
  y: number,
  z: number,
  r: number,
  line = 0,
) {
  return b.add(rim, color, x, y, z, r, r, r, line)
}
