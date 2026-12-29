import * as T from 'three'
import { toon, ink } from '../../kit/art'
import { plant, radius } from './sphere'
import { pos, near, index, type Planet } from './rules'

const biomes = [
  [0x31c8ee, 0x89d843, 0xb2dd46, 0x64c960, 0x4ca853, 0xffcc65, 0x126ba0],
  [0x5a8cdd, 0xc7f9ff, 0x9ee4ff, 0x77dbe4, 0x7bc4ed, 0x90deff, 0x3954a6],
  [0x219bbf, 0xffab46, 0xf9cf57, 0xe18c38, 0x89bf46, 0xff9354, 0x6a407c],
]

// Tessellated patches share exact edge samples across the longitude seam.
// The sand rolls down to a lower, continuous sphere at every coastline.
export function ground(scene: T.Scene) {
  const geo = new T.BufferGeometry()
  const ocean = new T.Mesh(
    new T.SphereGeometry(radius - 0.219, 96, 44),
    new T.MeshToonMaterial({ color: 0x31c8ee, gradientMap: toon.gradientMap }),
  )
  ocean.receiveShadow = true
  scene.add(ocean)
  const outline = new T.Mesh(
    new T.SphereGeometry(radius - 0.134, 72, 36),
    new T.MeshBasicMaterial({ color: ink, side: T.BackSide }),
  )
  scene.add(outline)
  const land = new T.Mesh(geo, toon)
  land.receiveShadow = true
  land.frustumCulled = false
  scene.add(land)
  const c = new T.Color()
  let signature = ''
  return (d: Planet) => {
    const paint = biomes[d.arena]
    const key =
      d.arena +
      ':' +
      d.tiles
        .map((v) =>
          v.fire ? 'x' : v.land ? (v.wet ? 'w' : 'g') : v.ice ? 'i' : '.',
        )
        .join('')
    if (key === signature) return
    signature = key
    ocean.material.color.setHex(paint[0])
    const pts: number[] = [],
      colors: number[] = [],
      normal: number[] = [],
      idx: number[] = []
    function point(x: number, z: number, h: number, color: number) {
      const v = plant(x, z, h).position
      pts.push(v.x, v.y, v.z)
      v.normalize()
      normal.push(v.x, v.y, v.z)
      c.setHex(color)
      colors.push(c.r, c.g, c.b)
    }
    for (let i = 0; i < 216; i++) {
      const a = d.tiles[i],
        ice = !a.land && a.ice
      if (!ice && !a.land) continue
      const { x, z } = pos(i)
      const h = ice ? -0.09 : 0
      const color = ice
        ? 0xd9fcff
        : a.fire
          ? 0x963c42
          : a.wet
            ? paint[4]
            : paint[1 + (((i % 2) + Math.floor(i / 24)) % 2)]
      const start = pts.length / 3
      for (let l = 0; l < 4; l++)
        for (let k = 0; k < 4; k++) {
          point(x + ((k - 1.5) * 2.5) / 3, z + ((l - 1.5) * 2.5) / 3, h, color)
          const k0 = start + l * 4 + k
          if (k * l) idx.push(k0 - 5, k0 - 1, k0, k0, k0 - 4, k0 - 5)
        }
      for (const [u, v] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const j = index({ x: x + u * 2.5, z: z + v * 2.5 })
        if (near(i).includes(j) && (d.tiles[j].land || (ice && d.tiles[j].ice)))
          continue
        const a0 = pts.length / 3
        for (let l = 0; l < 4; l++) {
          const t = ((l - 1.5) * 2.5) / 3
          for (const [r, level, col] of [
            [1.25, h, color],
            [1.32, h - 0.044, paint[5]],
            [1.45, -0.14, paint[5]],
            [1.468, -0.155, ink],
            [1.52, -0.248, paint[6]],
          ])
            point(x + r * u - t * v, z + r * v + t * u, level, col)
          for (let k = 1; k < 5 && l; k++) {
            const m = a0 + l * 5 + k
            idx.push(m - 6, m - 1, m, m, m - 5, m - 6)
          }
        }
      }
    }
    geo.dispose()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geo.setIndex(idx)
  }
}
