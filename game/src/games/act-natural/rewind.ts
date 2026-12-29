import * as T from 'three'
import type { State } from '../../kit/types'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { replay, type Match } from './rules'

export const paint = [0xff4557, 0x18de86, 0x379bff]
export const inkColors = paint.map((c) => '#' + c.toString(16).padStart(6, '0'))

// The thin neutral trails only retain the past couple of seconds of crowd
// traffic. The players leave solid ribbons right up to their last steps.
export function rewind(scene: T.Scene) {
  const g = new Copies(scene)
  const dots = g.part(
    new Batch().box(0xebe5fc, 0, 0, 0, 0.109, 0.02, 0.109),
    240,
  )
  const locators = paint.map((color) =>
    g.part(
      new Batch()
        .add(
          shape.ring,
          color,
          0,
          0.157,
          0,
          0.778,
          0.778,
          0.663,
          0.028,
          Math.PI / 2,
        )
        .add(shape.cone, color, 0, 2.333, 0, 0.402, 0.633, 0.4, 0.035, Math.PI),
      1,
    ),
  )
  const crossed = g.part(
    new Batch()
      .box(ink, 0, 0.195, 0, 0.289, 0.119, 1.5, 0.02, 0, 0.785)
      .box(ink, 0, 0.195, 0, 0.289, 0.119, 1.5, 0.02, 0, -0.785),
    3,
  )
  const length = 1800
  const geo = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(length * 3), 3).setUsage(
      T.DynamicDrawUsage,
    )
  const colors = new T.BufferAttribute(
    new Float32Array(length * 3),
    3,
  ).setUsage(T.DynamicDrawUsage)
  const triangles = []
  for (let k = 0; k < length; k += 4)
    triangles.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  geo.setAttribute('position', coords)
  geo.setAttribute('color', colors)
  geo.setIndex(triangles)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    side: T.DoubleSide,
  })
  const history = new T.Mesh(geo, material)
  history.frustumCulled = false
  scene.add(history)
  const tint = new T.Color()
  let frames: ReturnType<typeof replay>[] = []
  return (s: State) => {
    const d = s.data as Match
    history.visible = d.stage === 'replay'
    g.begin()
    if (!history.visible) {
      frames = []
      g.end()
      return null
    }
    if (!frames.length)
      frames = d.path.map((_, i) => replay(d, Math.min(1, (12 * i) / d.ticks)))
    const f = 1 - Math.max(0, s.time) / 5,
      now = replay(d, f)
    const n = Math.floor((f * d.ticks) / 12)
    for (let j = Math.max(n - 6, 0); j < n; j++) {
      for (const q of frames[j].slice(s.players.length)) dots(q.x, 0.114, q.z)
    }
    let k = 0
    for (let i = 0; i < s.players.length; i++) {
      const p = now[i]
      locators[i](p.x, 0, p.z, 0, 1, p.out ? 0.047 : 1)
      if (p.out) crossed(p.x, 0, p.z)
      tint.setHex(paint[i])
      for (let j = 0; j <= n; j++) {
        const a = frames[j][i],
          b = j === n ? p : frames[j + 1][i]
        if (a.out) break
        const x = b.x - a.x,
          z = b.z - a.z,
          r = Math.hypot(x, z)
        if (r < 0.05) continue
        const w = 0.129 / r
        const y = 0.141 + i * 0.008
        for (const q of [a, b])
          for (const side of [-1, 1]) {
            const extra = q === a ? -0.05 : 0.05
            coords.setXYZ(
              k,
              q.x + side * w * z + (x / r) * extra,
              y,
              q.z - side * w * x + (z / r) * extra,
            )
            colors.setXYZ(k++, tint.r, tint.g, tint.b)
          }
      }
    }
    geo.setDrawRange(0, (6 * k) / 4)
    coords.needsUpdate = colors.needsUpdate = true
    g.end()
    return now
  }
}
