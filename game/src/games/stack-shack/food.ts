import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Batch, ink, shape, toon } from '../../kit/art'
import type { Food } from './rules'

// Eight unmodified KayKit meshes packed into one GLB, with the atlas omitted.
// Loading is scoped to Stack Shack's dynamic view import.
const pack = await new GLTFLoader().loadAsync(
  import.meta.env.BASE_URL + 'party-assets/kitchen/restaurant.glb',
)
type Model = Food | 'counter' | 'grill'
const palette: Record<Model, number> = {
  bottom: 0xffae3a,
  top: 0xff9829,
  raw: 0xff5063,
  patty: 0x964126,
  lettuce: 0x60eb35,
  cheese: 0xffdd20,
  grill: 0xfd5b39,
  counter: 0x13bcb5,
}
const library = new Map<Model, T.BufferGeometry>()
function bake(kind: Model) {
  const src = (pack.scene.getObjectByName(kind) as T.Mesh).geometry
  const { position, uv } = src.attributes
  const b = new Batch()
  const prep = kind === 'counter',
    hot = kind === 'grill'
  const width = prep ? 1.181 : hot ? 1.044 : 1.84
  const depth = prep ? 0.684 : hot ? 0.877 : 1.84
  const h = prep ? 0.913 : hot ? 0.84 : kind === 'lettuce' ? 2.42 : kind === 'cheese' ? 1.96 : 1.1
  const y = kind === 'lettuce' ? 0.082 : kind === 'cheese' ? 0.177 : 0
  b.add(src, palette[kind], 0, y, 0, width, h, depth, prep || hot ? 0.024 : 0.017)
  if (kind === 'patty')
    for (let k = -1; k <= 1; k++)
      b.box(0x51212b, k * 0.242, 0.219, 0, 0.073, 0.019, k ? 0.685 : 0.922, 0, 0.012, 0.329)
  if (kind === 'raw')
    for (let k = 0; k < 9; k++) {
      const a = k * 2.39,
        r = (k % 3) * 0.116 + 0.157
      b.add(
        shape.ball,
        0xffc3a9,
        Math.cos(a) * r,
        0.217,
        Math.sin(a) * r,
        0.061,
        0.016,
        0.034,
        0,
        0,
        a,
      )
    }
  if (kind === 'cheese') b.box(0xffc510, 0, 0.077, 0, 0.824, 0.151, 0.824, 0, 0, 0.785)
  if (kind === 'lettuce') b.cyl(0x45c725, 0, 0.093, 0, 0.531, 0.183)
  const g = b.mesh(new T.Group(), false).geometry
  const color = new T.Color()
  // Repaint the UV islands of the oven controls, worktops and sesame seeds.
  for (let j = 0; j < position.count; j++) {
    const u = uv.getX(j),
      y = position.getY(j),
      z = position.getZ(j)
    let tint = palette[kind]
    if (kind === 'top' && u > 0.5) tint = 0xfff3ac
    if (kind === 'bottom' && y > 0.197) tint = 0xffdc82
    if (prep)
      tint =
        u > 0.81 && u < 0.9
          ? 0xfff1c4
          : u > 0.77 && u < 0.811
            ? ink
            : u < 0.73
              ? 0x64efe0
              : 0x10a6b0
    if (hot) {
      if (u > 0.37) tint = 0x393050
      if (y > 1.06 && z < 0.91) tint = y > 1.17 ? ink : 0xfe863e
      if (z > 1.056) tint = y > 0.676 ? 0xffc42e : 0xbbdef7
    }
    color.setHex(tint)
    g.attributes.color.setXYZ(j, color.r, color.g, color.b)
  }
  return g
}
function instance(kind: Model) {
  if (!library.has(kind)) library.set(kind, bake(kind))
  return new T.Mesh(library.get(kind)!, toon)
}
export function food(type: Food) {
  return instance(type)
}
export function appliance(type: 'grill' | 'counter') {
  return instance(type)
}
