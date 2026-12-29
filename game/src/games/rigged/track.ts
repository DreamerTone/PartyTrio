import * as T from 'three'
import { Batch, ink, shape, toon } from '../../kit/art'
import type { State, Player } from '../../kit/types'
import { center, checks, snap, base, free, type Match } from './rules'

const mint = 0x54f0c8,
  yolk = 0xffce28,
  white = 0xfffee4
const palette = [
  [0xffefcf, 0xf46d63, 0xfcd9a7],
  [0xffc675, 0x9a5141, 0xefad64],
  [0xaf98db, 0x423368, 0x967bbd],
]

// All stationary tiles, supports and checkpoint markings for one arena are
// baked together. Only the occasional crossing on a missing tile is dynamic.
function deck(scene: T.Scene, index: number) {
  const b = new Batch()
  const [top, rim, dark] = palette[index]
  const plank = (x: number, z: number, w: number, l: number, tint: number) => {
    b.box(rim, x, -0.57, z, w - 0.11, 0.78, l - 0.1, 0.04)
    b.box(tint, x, -0.16, z, w - 0.08, 0.3, l - 0.08, 0.036)
  }
  for (let i = 0; i < 65; i++) {
    if (!base(i)) continue
    const { x, z } = center(i)
    const checkpoint = checks.includes(z)
    plank(x, z, 3.2, 3, checkpoint ? mint : i % 2 ? top : dark)
    if (checkpoint) {
      for (const side of [-1, 1]) {
        b.box(
          white,
          x + 0.41 * side,
          0.018,
          z,
          1.11,
          0.035,
          0.31,
          0,
          0,
          -side * 0.49,
        )
        b.box(ink, x, 0.014, z + 1.22, 3.12, 0.033, 0.085)
      }
    } else if (index === 1) {
      for (const edge of [-1, 1]) {
        b.box(rim, x, 0.01, z + edge * 0.54, 3.06, 0.027, 0.032)
        b.box(rim, x + edge * 1.29, 0.015, z + 0.87, 0.13, 0.03, 0.13)
      }
    } else if (index === 0) {
      b.box(white, x - 0.57, 0.013, z - 1.17, 1.32, 0.02, 0.086)
      b.box(white, x - 1.17, 0.013, z - 0.96, 0.11, 0.02, 0.48)
    } else {
      for (const dir of [-1, 1])
        b.box(
          0xffc756,
          x + dir * 1.24,
          0.013,
          z + dir * 1.17,
          0.38,
          0.023,
          0.085,
          0,
          0,
          0.78,
        )
    }
  }
  for (const side of [-1, 1]) {
    plank(0, side * 22.75, 16, 6.5, side === 1 ? top : yolk)
    for (let col = 0; col < 24; col++) {
      for (let row = 0; row < 2; row++)
        b.box(
          (row + col) % 2 ? white : ink,
          (col - 11.5) * 0.66,
          0.025,
          side * (19.91 + row * 0.65),
          0.66,
          0.039,
          0.65,
        )
    }
    // Lit diamond posts mark the two safe lines even before the landing.
    for (const z of checks) {
      const x = 8.23 * side
      b.box(rim, x, -0.39, z, 0.69, 0.69, 0.93, 0.045)
      b.cyl(ink, x, 0.56, z, 0.105, 1.92)
      b.box(mint, x, 1.65, z, 0.82, 0.82, 0.27, 0.052, 0, 0, Math.PI / 4)
      b.box(white, x, 1.65, z + 0.15, 0.32, 0.32, 0.045, 0, 0, 0, Math.PI / 4)
    }
    for (let k = -1; k <= 1; k++)
      b.box(
        white,
        side * 5 + 0.23 * k,
        0.02,
        side * 23.42,
        0.13,
        0.049,
        1.89,
        0,
        0,
        0.37,
      )
  }
  // Finish arch straddles the actual goal. The pennants sit above runners.
  for (const side of [-1, 1]) {
    const x = side * 2.48
    b.cyl(ink, x, 2.04, -23.58, 0.095, 4.1, 0.025)
    b.cyl(0xf94266, x, 0.41, -23.58, 0.26, 0.82, 0.04)
    b.add(shape.ball, yolk, x, 4.23, -23.58, 0.28, 0.28, 0.28, 0.038)
  }
  b.box(ink, 0, 3.6, -23.58, 5.02, 0.86, 0.17, 0.028)
  for (let j = 0; j < 12; j++)
    b.box(
      white,
      (j - 5.5) * 0.41,
      3.6 + (j % 2 ? -0.2 : 0.2),
      -23.485,
      0.405,
      0.39,
      0.04,
    )
  for (let i = -2; i <= 2; i++)
    b.box(0xff5064, 0.98 * i, 0.018, -22.62, 0.62, 0.038, 0.16)
  return b.mesh(scene, false)
}

function cursor(scene: T.Scene, tint: number) {
  const b = new Batch()
  for (const a of [-1, 1])
    for (const c of [-1, 1]) {
      b.box(tint, a * 1.12, 0.086, c * 1.31, 0.72, 0.108, 0.18, 0.032)
      b.box(tint, a * 1.4, 0.086, c * 1, 0.16, 0.109, 0.65, 0.03)
    }
  return b.mesh(scene, false)
}

export function track(scene: T.Scene) {
  const boards = palette.map((_, n) => deck(scene, n))
  const glass = new Batch()
  for (let n = 0; n < 65; n++)
    if (!base(n)) {
      const { x, z } = center(n)
      for (const s of [-1, 1]) {
        glass.box(ink, x + s * 1.48, -0.067, z, 0.16, 0.116, 2.98)
        glass.box(0x55e9ff, x + s * 1.48, 0.006, z, 0.11, 0.045, 2.87)
        glass.box(
          0x92fdff,
          x,
          -0.025,
          z,
          4.04,
          0.052,
          0.084,
          0.015,
          0,
          s * 0.75,
        )
      }
      for (let j = -2; j <= 2; j++)
        glass.box(0x65bef7, x, -0.12, z + j * 0.59, 2.94, 0.16, 0.31)
    }
  const scaffold = glass.mesh(scene, false)
  const marker = [cursor(scene, yolk), cursor(scene, 0xff334b)]
  const signal = new Batch()
  signal.cyl(ink, 0, 4.99, -23.57, 0.07, 3.02)
  for (let k = 0; k < 5; k++)
    signal.box(
      0xff4151,
      0.18 + k * 0.34,
      5.87,
      -23.57,
      0.35,
      1.16 - k * 0.19,
      0.125,
      0.028,
    )
  const pennant = signal.mesh(scene, false)
  const tide = new Batch()
  for (let i = 0; i < 16; i++) {
    tide.add(shape.ball, 0xff4d17, i - 7.5, 0.1, 0, 0.7, 0.46, 0.62, 0.032)
    tide.add(shape.ball, 0xffdd18, i - 7.5, 0.23, 0.12, 0.48, 0.44, 0.47, 0.025)
    tide.box(white, i - 7.5, 0.04, 1.57, 0.64, 0.046, 0.13)
  }
  const wave = tide.mesh(scene, false)
  // Instanced support pads keep the same collision top over a built gap.
  const dummy = new T.Object3D()
  const template = new Batch()
  template.box(0x304168, 0, -0.45, 0, 3.08, 0.77, 2.88, 0.048)
  template.box(0x4dcae9, 0, -0.11, 0, 3.1, 0.205, 2.91, 0.038)
  const pads = new T.InstancedMesh(template.mesh(dummy).geometry, toon, 36)
  pads.receiveShadow = true
  pads.frustumCulled = false
  scene.add(pads)
  const move = new T.Matrix4()
  return (t: number, s: State, me: Player) => {
    const d = s.data as Match
    boards.forEach((obj, i) => (obj.visible = i === d.arena))
    pennant.rotation.y = Math.sin(t * 3.8) * 0.012
    wave.visible = d.lava > -90
    if (wave.visible) {
      wave.position.z = d.lava
      wave.scale.y = 1.16 + 0.23 * Math.sin(t * 18)
    }
    scaffold.visible = d.stage === 'build'
    pads.count = 0
    for (const p of d.pieces)
      if (!base(p.tile)) {
        const { x, z } = center(p.tile)
        pads.setMatrixAt(pads.count++, move.makeTranslation(x, 0, z))
      }
    pads.instanceMatrix.needsUpdate = true
    const spot = center(snap(me))
    marker.forEach((m, n) => {
      m.visible = scaffold.visible && n === Number(!free(d, me))
      if (m.visible)
        m.position.set(spot.x, 0.03 * Math.sin(t * 7) + 0.054, spot.z)
    })
  }
}
