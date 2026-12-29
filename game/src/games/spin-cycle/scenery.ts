import * as T from 'three'
import { Batch, ink } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { State, Player } from '../../kit/types'
import { track, type Spin } from './rules'
import {
  cream,
  dot,
  gold,
  group,
  half,
  ice,
  marine,
  mint,
  mulberry,
  sheet,
  sides,
  type Motion,
} from './scenery-kit'
import { drum, sock, press } from './scenery-machines'
import { chute } from './scenery-lint'

const palettes = [
  // Floor at either end of the chapter, shadow, raised lip, band, inlay.
  [0x90d9e2, 0x7cbbef, 0x32668e, 0xe4f7ff, 0x088aa6, 0xb1eced],
  [0xf08e70, 0xe76e85, 0xab3558, cream, 0xd3485c, 0xfcb284],
  [0xe89e50, 0xe57839, 0x70374b, 0xffcf5b, mulberry, 0xf9b25e],
  [0x9270c0, 0xa85490, 0x442469, 0x7dffed, 0x583690, 0xaa87d4],
]
const haze = [
  [0x71e9f6, 0x6eb2fa],
  [0xffe3bb, 0xff978e],
  [0xffab60, 0xf94f42],
  [0x603a8e, 0x99395d],
]

function walkway(parent: T.Group, d: Spin, progress: number) {
  const { left, right, start, finish, gap, lane, span } = track(d)
  const [from, to, shadow, edge, stripe, stitch] = palettes[d.chapter]
  const tint = new T.Color(from).lerp(new T.Color(to), progress).getHex()
  const b = new Batch()
  // Keep the surface unbroken across the 4 m bypass. Only the marked
  // part of each transverse seam opens up into the pit.
  const platform = (a: number, z: number, x = 0, w = right - left) =>
    b
      .box(shadow, x, -0.51, (z + a) / 2, w, 0.96, z - a, 0.045)
      .box(tint, x, -0.15, (z + a) / 2, w, 0.3, z - a)
  platform(finish, gap - span / 2)
  platform(gap + span / 2, start)
  platform(gap - span / 2, gap + span / 2, 6 * lane, 4)

  const mark = (
    color: number,
    x: number,
    z: number,
    w: number,
    length: number,
    yaw = 0,
    h = 0.009,
  ) => b.add(sheet, color, x, h, z, w, length, 1, 0, -half, yaw)

  for (const sign of sides) {
    const edgeStrip = (a: number, z: number) => {
      const length = z - a,
        center = (z + a) / 2
      b.box(stripe, sign * 7.55, -0.09, center, 0.94, 0.21, length)
      b.box(edge, sign * 7.91, -0.09, center, 0.18, 0.36, length, 0.032)
      mark(edge, sign * 7, center, 0.066, length)
      for (let u = a + 0.36; u < z - 0.24; u += 0.73)
        mark(edge, sign * 7.46, u, 0.105, 0.38, 0, 0.023)
    }
    if (sign === lane) edgeStrip(finish, start)
    else {
      edgeStrip(finish, gap - span / 2)
      edgeStrip(gap + span / 2, start)
    }

    b.box(ink, -2 * lane, -0.11, gap + sign * (span / 2 + 0.25), 12, 0.266, 0.5)
    for (let i = -5.5; i <= 5.5; i++)
      mark(
        gold,
        i - 2 * lane,
        gap + sign * (span / 2 + 0.25),
        0.43,
        0.36,
        -0.43,
        0.03,
      )

    if (d.chapter === 1) {
      // A knitted edge, broken threads hanging down on both torn ends.
      for (let z = finish + 0.36; z < start; z += 0.48) {
        if (sign !== lane && Math.abs(z - gap) < span / 2 + 0.28) continue
        b.box(0xffdd99, sign * 7.96, -0.31, z, 0.27, 0.93, 0.284, 0, 0.31)
      }
      for (let i = 0; i < 18; i++) {
        const length = 0.59 + 0.33 * Math.sin(i * 3.54)
        b.box(
          stitch,
          i * 0.63 - 5.39 - 2 * lane,
          -0.53 - length / 2,
          gap + (sign * span) / 2,
          0.188,
          length,
          0.16,
          0.022,
          -0.18 * sign,
          0,
          Math.sin(i * 2) * 0.21,
        )
      }
    }
  }
  for (let z = finish + 2; z < start - 1; z += 4) {
    // The last dimple extends three units past its tile's leading seam.
    if (z + 3 >= gap - span / 2 && z - 2 <= gap + span / 2) continue
    if (d.chapter === 1) {
      // Argyle interlocked with diagonal contrast stitching.
      for (let x = -5; x <= 5; x += 2) {
        mark(stitch, x, z, 1.28, 1.28, Math.PI / 4)
        for (const s of sides)
          for (let i = -1.75; i < 2; i += 0.5)
            mark(
              0xd76960,
              x + i,
              z + s * i,
              0.06,
              0.42,
              (s * Math.PI) / 4,
              0.017,
            )
      }
      continue
    }
    mark(shadow, 0, z, 13.88, 0.034)
    mark(stitch, 0, z + 0.06, 13.88, 0.073)
    for (const s of sides) {
      b.add(dot, shadow, s * 6.58, 0.011, z + 0.34, 0.119, 0.119, 1, 0, -half)
      b.add(dot, stitch, s * 6.58, 0.017, z + 0.34, 0.074, 0.074, 1, 0, -half)
      if (d.chapter === 0) {
        for (let i = 0; i < 4; i++)
          for (const c of [-1, 1])
            b.add(
              dot,
              c === 1 ? stitch : 0x71bccb,
              s * (5.8 + (i % 2) * 0.39),
              c > 0 ? 0.006 : 0.014,
              z + 1.33 + i * 0.46 + 0.044 * c,
              0.162,
              0.162,
              1,
              0,
              -half,
            )
      } else if (d.chapter === 2) {
        for (let i = 0; i < 3; i++) {
          mark(shadow, s * 6.04, z + 0.96 + i * 0.53, 0.97, 0.22, s * 0.36)
          mark(stitch, s * 6.04, z + 1.14 + i * 0.53, 0.96, 0.09, s * 0.36)
        }
      } else {
        for (let i = -1; i <= 1; i++) {
          mark(stitch, s * 5.95, z + 1.36 + 0.49 * i, 0.92, 0.13, 0.35 * s)
          mark(
            stripe,
            s * 5.95,
            z + 1.36 + 0.49 * i,
            0.92,
            0.13,
            -0.35 * s,
            0.016,
          )
        }
      }
    }
  }
  b.mesh(parent, false)
  const patch = new Batch()
  patch
    .box(marine, 0, -0.168, 0, 12, 0.31, span, 0.04)
    .box(mint, 0, -0.096, 0, 11.9, 0.192, span - 0.09)
  for (let x = -5.75; x < 6; x += 0.5)
    for (const side of sides)
      patch.box(cream, x, 0.011, side * (span / 2 - 0.27), 0.3, 0.021, 0.084)
  const m = patch.mesh(parent, false)
  m.position.set(-2 * lane, 0, gap)
  return m
}

function recycle(root: T.Group) {
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) obj.geometry.dispose()
  })
  root.clear()
}

// The same press can appear in any chapter. Hold its pistons in an
// overhead runner and fasten the uprights to the underside of the deck.
function gantry() {
  const b = new Batch()
    .box(marine, 0, 16.57, 0, 25.41, 1.31, 1.46, 0.09)
    .box(ink, 0, 16.02, 0, 23.74, 0.51, 1.61)
  for (const side of sides) {
    b.box(marine, side * 12.3, 7.91, 0, 0.78, 17.12, 1.09, 0.065)
      .box(marine, side * 9.89, -0.63, 0, 5.68, 0.61, 1.22, 0.062)
      .box(ink, side * 12.3, 0.072, 0, 1.07, 1.86, 1.36, 0.068)
      .box(gold, side * 12.3, 0.19, 0, 1.1, 0.86, 1.4)
      .box(ice, side * 12.3, 8.57, 0.56, 0.25, 13.89, 0.08)
      .box(gold, side * 12.3, 15.12, 0, 0.97, 1.39, 1.38, 0.062)
  }
  return b
}

export function scenery(scene: T.Scene) {
  const ground = group(scene),
    room = group(scene)
  const copies = new Copies(scene),
    support = copies.part(gantry(), 4)
  let chapter = -1,
    section = '',
    animate: Motion,
    patch: T.Mesh
  return (t: number, s: State, me: Player) => {
    const d: Spin = s.data
    if (d.chapter !== chapter) {
      recycle(room)
      chapter = d.chapter
      animate = [drum, sock, press, chute][chapter](room)
    }
    const key = [chapter, s.round, d.lane, d.gap, d.span].join('/')
    if (section !== key) {
      recycle(ground)
      section = key
      const progress = T.MathUtils.clamp((s.round - 1 - chapter * 6) / 5, 0, 1)
      const [dawn, dusk] = haze[chapter]
      const sky = new T.Color(dawn).lerp(new T.Color(dusk), progress)
      scene.background = sky
      scene.fog = new T.Fog(
        sky,
        chapter === 3 ? 36 : 23,
        chapter === 3 ? 145 : 118,
      )
      patch = walkway(ground, d, progress)
    }
    patch.visible = d.patched
    copies.begin()
    for (const h of d.hazards) if (h.kind === 'press') support(0, 0, h.z)
    copies.end()
    animate(t, d, me, s.round)
  }
}
