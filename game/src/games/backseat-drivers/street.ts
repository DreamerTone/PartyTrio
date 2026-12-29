import * as T from 'three'
import { Batch, ink, shape, toon } from '../../kit/art'
import { Copies } from '../../kit/copies'
import { road, width, fork, checks, finish, type Match } from './rules'

const white = 0xfff8da,
  red = 0xff4f49,
  yellow = 0xffbd19,
  sea = 0x21e6bc
function crossing() {
  const b = new Batch()
  b.box(0xe44466, 0, 0.64, 0, 3.2, 0.74, 1.69, 0.048)
  b.box(white, 0, 0.44, 0, 3.32, 0.17, 1.74, 0.033)
  b.box(0x53b8d4, -0.21, 1.28, 0, 1.98, 0.68, 1.56, 0.042)
  b.box(yellow, -0.21, 1.68, 0, 2.12, 0.2, 1.76, 0.033)
  b.box(ink, -0.36, 1.23, 0, 0.12, 0.79, 1.6)
  b.box(yellow, -0.21, 1.91, 0, 0.58, 0.29, 0.48, 0.035)
  for (const sign of [-1, 1]) {
    b.oval(white, 1.59, 0.83, sign * 0.46, 0.12, 0.15, 0.21, 0.025)
    for (const x of [-1, 1]) {
      b.cyl(ink, x, 0.37, sign * 0.88, 0.37, 0.16, 0, Math.PI / 2)
      b.cyl(white, x, 0.37, sign * 0.985, 0.2, 0.07, 0, Math.PI / 2)
    }
  }
  return b
}
function arch() {
  const b = new Batch()
  for (const s of [-1, 1]) {
    b.box(ink, s * 6.91, 2.2, 0, 0.62, 4.4, 0.65, 0.04)
    for (let j = 0; j < 5; j++)
      b.box(j % 2 ? white : sea, s * 6.91, j * 0.82 + 0.41, 0, 0.73, 0.82, 0.73)
    b.box(yellow, s * 6.91, 0.31, 0, 1, 0.62, 1, 0.035)
    b.oval(yellow, s * 6.91, 4.7, 0, 0.44, 0.44, 0.44, 0.036)
  }
  b.box(ink, 0, 4.23, 0, 14.2, 1, 0.44, 0.038)
  for (let j = -15; j <= 15; j++)
    b.box(
      white,
      j * 0.45,
      4.23 + (j % 2 ? 0.22 : -0.22),
      0.008,
      0.445,
      0.44,
      0.468,
    )
  return b
}
function hazardBar() {
  const b = new Batch()
  b.box(yellow, 0, 0.47, 0, 12.4, 0.6, 0.46, 0.052)
  for (let j = -7; j <= 7; j++)
    b.box(ink, j * 0.79, 0.47, 0, 0.32, 0.62, 0.49, 0, 0, 0, -0.47)
  for (const x of [-5.7, -2.1, 2.1, 5.7])
    b.box(red, x, 0.16, 0, 0.83, 0.32, 0.84, 0.037)
  return b
}
function obstacleArt(scene: T.Scene) {
  const group = new Copies(scene)
  const a = new Batch()
  for (const s of [-1, 1]) {
    a.add(
      shape.ball,
      0x9c7364,
      s * 0.48,
      0.54,
      0,
      0.98,
      0.85,
      0.97,
      0.04,
      0,
      0.7,
      0.34,
    )
    a.add(
      shape.ball,
      0xffb47c,
      s * 0.44,
      1.07,
      0.22,
      0.53,
      0.72,
      0.69,
      0.03,
      0,
      0.83,
      s * 0.44,
    )
  }
  const rock = group.part(a, 4, true),
    car = group.part(crossing(), 6, true)
  const wood = new Batch()
  for (let k = -1; k <= 1; k++)
    wood.cyl(
      k ? 0xa85029 : 0xff8011,
      0,
      0.26,
      k * 0.69,
      0.32,
      5,
      0.04,
      0,
      Math.PI / 2,
    )
  for (const s of [-1, 1])
    wood.box(0xffdc66, s * 1.79, 0.38, 0, 0.26, 0.57, 2.16, 0.025)
  const rough = group.part(wood, 4, true)
  const post = group.part(
    new Batch()
      .box(ink, 0, 0.19, 0, 1.15, 0.38, 1.15, 0.026)
      .cyl(red, 0, 0.77, 0, 0.37, 1.1, 0.04)
      .cyl(white, 0, 1.06, 0, 0.395, 0.27)
      .oval(yellow, 0, 1.35, 0, 0.35, 0.23, 0.35, 0.035),
    12,
    true,
  )
  const oil = group.part(
    new Batch()
      .oval(0x2b58c9, 0, 0.03, 0, 2, 0.056, 1.41, 0.025)
      .oval(0x00bcfc, -0.36, 0.069, 0.29, 1.6, 0.048, 0.81)
      .oval(white, 0.52, 0.11, 0.47, 0.54, 0.021, 0.14)
      .oval(0x00bcfc, 1.53, 0.06, -0.93, 0.71, 0.044, 0.37),
    6,
  )
  const crate = group.part(
    new Batch()
      .box(0x0cb582, 0, 0.78, 0, 1.68, 1.53, 1.38, 0.056)
      .box(sea, 0, 1.51, 0, 1.79, 0.3, 1.47, 0.036)
      .box(white, 0, 0.78, 0.71, 0.97, 0.3, 0.09)
      .box(white, 0, 0.78, 0.71, 0.32, 0.97, 0.09)
      .box(white, 0, 1.69, 0, 0.91, 0.045, 0.27)
      .box(white, 0, 1.69, 0, 0.27, 0.045, 0.91),
    4,
    true,
  )
  const bar = hazardBar().mesh(scene),
    gate = arch().mesh(scene)
  const sign = new Batch()
  for (const side of [-1, 1]) {
    sign.box(white, side * 0.62, 0.029, 0, 1.6, 0.04, 0.46, 0, 0, -side * 0.48)
    sign.box(
      white,
      side * 0.62,
      0.029,
      0.87,
      1.6,
      0.04,
      0.46,
      0,
      0,
      -side * 0.48,
    )
  }
  const arrow = group.part(sign, 30)
  return (d: Match) => {
    group.begin()
    bar.visible = gate.visible = false
    const at = d.progress
    for (const m of [...checks, finish]) {
      if (m - at > 100 || m - at < 0.1) continue
      gate.visible = true
      gate.position.set(road(m, d.arena), 0, -m)
      gate.scale.x = width(m, d.arena, d.ticks) / 6.4
    }
    for (const o of d.objects) {
      const m = -o.z
      const under =
        d.air &&
        d.hopped &&
        (o.kind === 'barrier' || o.kind === 'rough') &&
        m - at > -3
      if ((o.gone && !under) || m - at > 90 || m - at < -6) continue
      const x = o.x,
        z = o.z
      switch (o.kind) {
        case 'traffic':
          car(x, 0, z, o.vx > 0 ? 0 : Math.PI)
          break
        case 'barrier':
          bar.position.set(x, 0, z)
          bar.scale.x = width(m, d.arena, d.ticks) / 6.38
          bar.visible = true
          break
        case 'rock':
          rock(x, 0, z)
          break
        case 'gate':
          post(x, 0, z)
          arrow(
            x + width(m, d.arena, d.ticks) * fork(m) * 0.52,
            0,
            z,
            -Math.atan(road(m + 1, d.arena) - x),
          )
          break
        case 'repair':
          crate(x, 0, z)
          break
        case 'splash':
          oil(x, 0, z)
          break
        case 'rough':
          rough(x, 0, z)
          break
      }
    }
    group.end()
  }
}

// A short ribbon of road follows the van. Reuse the same vertices as the
// tide moves, stitching every stripe to the exact lane bounds in the rules.
export function street(scene: T.Scene) {
  const hazards = obstacleArt(scene)
  const g = new T.BufferGeometry(),
    limit = 1600
  const pos = new T.BufferAttribute(new Float32Array(limit * 12), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const rgb = new T.BufferAttribute(new Float32Array(limit * 12), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const n = new T.BufferAttribute(new Float32Array(limit * 12), 3)
  const indices: number[] = []
  for (let i = 0; i < limit * 4; i += 4) {
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    for (let j = i; j < i + 4; j++) n.setY(j, 1)
  }
  g.setAttribute('position', pos)
  g.setAttribute('color', rgb)
  g.setAttribute('normal', n)
  g.setIndex(indices)
  const mesh = new T.Mesh(g, toon)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  const c = new T.Color()
  return (d: Match, ice: boolean) => {
    let k = 0
    const pavement = ice ? 0x87cde7 : [0x596782, 0xbe7952, 0xf1b673][d.arena]
    const start = Math.floor(d.progress) - 19
    let x = road(start, d.arena),
      r = width(start, d.arena, d.ticks)
    for (let m = start; m < start + 124; m++) {
      const y = road(m + 1, d.arena),
        h = width(m + 1, d.arena, d.ticks)
      function band(
        a: number,
        b: number,
        u: number,
        v: number,
        color: number,
        level = 0,
      ) {
        pos.setXYZ(k, x + a, level, -m)
        pos.setXYZ(k + 1, x + b, level, -m)
        pos.setXYZ(k + 2, y + u, level, -m - 1)
        pos.setXYZ(k + 3, y + v, level, -m - 1)
        c.setHex(color)
        for (let j = 0; j < 4; j++) rgb.setXYZ(k++, c.r, c.g, c.b)
      }
      const split = fork(m + 0.5)
      const edge =
        Math.floor(m / 2) % 2 ? white : d.arena === 2 ? 0x13b9b9 : red
      band(-r, -r + 0.4, -h, -h + 0.4, edge)
      band(r - 0.4, r, h - 0.4, h, edge)
      band(-r + 0.4, -r + 0.5, -h + 0.4, -h + 0.5, ink)
      band(r - 0.5, r - 0.4, h - 0.5, h - 0.4, ink)
      if (split) {
        band(
          -r + 0.5,
          -0.45,
          -h + 0.5,
          -0.45,
          split === 1 ? 0x53bab1 : 0xf07733,
        )
        band(0.45, r - 0.5, 0.45, h - 0.5, split === 1 ? 0xf07733 : 0x53bab1)
        band(-0.45, 0.45, -0.45, 0.45, m % 2 ? ink : yellow)
      } else {
        band(-r + 0.5, r - 0.5, -h + 0.5, h - 0.5, pavement)
        if (m % 6 < 3) band(-0.1, 0.1, -0.1, 0.1, white, 0.013)
        if (m % 240 === 0)
          band(-r + 0.5, r - 0.5, -h + 0.5, h - 0.5, sea, 0.016)
      }
      x = y
      r = h
    }
    g.setDrawRange(0, (6 * k) / 4)
    pos.needsUpdate = rgb.needsUpdate = true
    hazards(d)
  }
}
