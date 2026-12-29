import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Player, State } from '../../kit/types'
import { homeRadius, hubRadius, padRadius, nextWind, type Match } from './rules'

const tau = 2 * Math.PI,
  half = Math.PI / 2,
  sides = [-1, 1],
  cream = 0xfff8dd,
  gold = 0xffbd28,
  coral = 0xff4e56,
  wood = 0x963e35,
  teal = 0x08b7ae,
  leaf = 0x00a674
const pebble = new T.SphereGeometry(1, 7, 4)
const puff = new T.SphereGeometry(1, 10, 6)
const gem = new T.SphereGeometry(1, 5, 2)
const rock = new T.CylinderGeometry(1, 0.14, 1, 7)
const spot = new T.CircleGeometry(1, 7)
const band = new T.CylinderGeometry(1, 1, 1, 48, 1, true)
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

// Keep the whole play surface level, even the pinstripes. All the leaves,
// curls of sod and dangling crystals grow from the underside of the lip.
function island(r: number, trim: number, seed: number) {
  const b = new Batch()
  const ring = (inner: number, outer: number, color: number) =>
    b.add(
      new T.RingGeometry(inner, outer, 48),
      color,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      -half,
    )
  b.add(
    new T.CircleGeometry(r - 0.51, 48),
    0x90d957,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    -half,
  )
  ring(r - 0.51, r - 0.445, 0x488e49)
  ring(r - 0.445, r - 0.357, cream)
  ring(r - 0.357, r - 0.044, trim)
  ring(r - 0.044, r, ink)
  b.add(band, trim, 0, -0.23, 0, r, 0.46, r)
  b.add(band, ink, 0, -0.49, 0, r, 0.06, r)
  b.add(new T.CircleGeometry(r, 48), ink, 0, -0.52, 0, 1, 1, 1, 0, half)
  // Little clusters of clover, paired grass marks and daisies.
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + seed
    const d = (r - 0.9) * Math.sqrt((i + 1) / 32)
    b.setFrame(Math.sin(a) * d, 0, Math.cos(a) * d, a)
    const daisy = i > 10 && i % 4 === 1
    if (daisy) {
      for (let j = 0; j < 5; j++) {
        const angle = (j * tau) / 5
        b.add(
          spot,
          i % 8 === 1 ? cream : 0xff8896,
          Math.sin(angle) * 0.093,
          0.015,
          Math.cos(angle) * 0.093,
          0.065,
          0.065,
          1,
          0,
          -half,
        )
      }
      b.add(spot, gold, 0, 0.017, 0, 0.063, 0.063, 1, 0, -half)
    } else {
      for (const s of sides)
        b.add(
          spot,
          i % 3 ? 0x77cb54 : 0xb8e962,
          s * 0.078,
          0.011,
          s * 0.032,
          0.046,
          0.148 + s * 0.024,
          1,
          0,
          -half,
          s * 0.4,
        )
    }
  }
  b.setFrame()
  b.add(rock, 0x884a57, 0, -2.5, 0, r * 0.97, 4.26, r * 0.97, 0.054)
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    b.setFrame(Math.sin(a) * (r - 0.61), 0, Math.cos(a) * (r - 0.61), a)
    const h = Math.sin(i * 81 + seed)
    b.add(
      rock,
      [0xbd6751, 0x98505d, 0xad5853][i % 3],
      0,
      -1.93 + h * 0.3,
      -0.8,
      1.01,
      2.97 - h * 0.6,
      0.98,
      0.038,
      0.24,
      h * 0.14,
    )
    b.add(
      pebble,
      i % 3 === 1 ? 0x3acb74 : 0x57b742,
      0,
      -0.65,
      0,
      0.8,
      0.4 + h * 0.12,
      0.6,
    )
    if (i % 3 === 2) {
      b.add(gem, trim, 0, -2.59 + h * 0.3, -0.5, 0.29, 0.8, 0.3, 0.032, 0.09)
      continue
    }
    const length = 0.85 + h * 0.4
    b.box(leaf, 0, -0.67 - length / 2, 0.38, 0.06, length, 0.066)
    for (let j = 0; j <= 3; j++) {
      const s = j % 2 ? 1 : -1
      b.add(
        gem,
        j % 2 ? leaf : 0x85d237,
        s * 0.106,
        -0.78 - (j * length) / 3,
        0.4,
        0.14,
        0.247,
        0.138,
        0,
        0,
        0,
        s * 0.73,
      )
    }
  }
  return b
}

const horizons = [0xffb184, 0x7de0fc, 0xffbdeb]
const skyPaint = new T.MeshBasicMaterial({
  vertexColors: true,
  toneMapped: false,
  fog: false,
  side: T.BackSide,
  depthWrite: false,
})
// At the default chase angle even the highest ray points down. Continue
// the sky gradient below the horizon and layer the clouds at three depths.
function sky(group: T.Group, k: number) {
  const dome = new T.SphereGeometry(126, 32, 24)
  const bands = []
  const horizon = new T.Color(horizons[k])
  const blue = new T.Color([0x9679df, 0x147ae1, 0x9692ff][k])
  const deep = new T.Color([0xd46797, 0x3880ce, 0x945fd5][k])
  const c = new T.Color()
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const y = dome.attributes.position.getY(i) / 126 + 0.09
    c.copy(horizon).lerp(y < 0 ? deep : blue, Math.min(1, Math.abs(y) * 1.71))
    bands.push(c.r, c.g, c.b)
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(bands, 3))
  const bowl = new T.Mesh(dome, skyPaint)
  bowl.renderOrder = -2
  group.add(bowl)
  const clouds = new Batch()
  for (let i = 0; i < 48; i++) {
    const a = i * 2.4
    const far = i >= 28
    const d = far ? 77 : Math.sqrt(i / 28) * 56
    const y = far ? 8 * Math.sin(i * 7) - 4 : -25 + 3.1 * Math.cos(i * 9)
    clouds.setFrame(d * Math.sin(a), y, d * Math.cos(a), a)
    for (let j = -1; j <= 1; j++) {
      const h = (far ? 4.8 : 4.2) + 1.46 * Math.sin(j * 9.1 + i * 3.56)
      clouds.add(
        far ? pebble : k === 2 ? shape.ball : puff,
        cream,
        j * 6,
        -Math.abs(j) * 1.64,
        0,
        8.3,
        h,
        far ? 4.6 : 10.8,
      )
    }
  }
  const bank = clouds.mesh(group, false, flat)
  const top = new T.Color([0xfff1c8, 0xe3fffd, 0xffecf7][k])
  const shadow = new T.Color([0xf3869c, 0x6bace9, 0xba88ea][k])
  const { normal, color } = bank.geometry.attributes
  for (let i = 0; i < normal.count; i++) {
    c.copy(shadow).lerp(top, Math.max(0, normal.getY(i)) ** 2)
    color.setXYZ(i, c.r, c.g, c.b)
  }
  return (t: number) => {
    bank.rotation.y = t * (k === 1 ? 0.016 : 0.005)
  }
}

// Striped silk panels meet at the collar above a little wicker gondola.
function balloon(b: Batch, tint: number) {
  const section = [
    [0.23, -1],
    [0.31, -0.78],
    [0.81, -0.29],
    [1, 0.17],
    [0.94, 0.54],
    [0.69, 0.86],
    [0.36, 1.01],
    [0, 1.05],
  ].map(([r, y]) => new T.Vector2(r, y))
  for (let i = 0; i < 8; i++) {
    const panel = new T.LatheGeometry(section, 2, (i * tau) / 8, tau / 8)
    b.add(panel, i % 2 ? cream : tint, 0, 0, 0, 1, 1, 1)
  }
  b.cyl(wood, 0, -1, 0, 0.245, 0.12)
  for (const s of sides)
    for (const e of sides)
      b.box(wood, s * 0.15, -1.27, e * 0.15, 0.026, 0.55, 0.026)
  b.box(0xc36426, 0, -1.68, 0, 0.44, 0.37, 0.44, 0.025)
  b.box(gold, 0, -1.49, 0, 0.49, 0.083, 0.49)
}

// The postal fleet flies beak-first around the hub.
function airship(b: Batch, tint: number) {
  b.oval(cream, 0, 0, 0, 1.64, 0.97, 0.95, 0.028)
  b.add(shape.ball, gold, 1.48, -0.11, 0, 0.46, 0.18, 0.45, 0.024)
  b.add(shape.ball, tint, -1.32, 0.37, 0, 0.63, 0.28, 0.13, 0.027, 0, 0, -0.8)
  for (const s of sides) {
    b.add(pebble, ink, 1.1, 0.12, s * 0.698, 0.102, 0.157, 0.095)
    b.add(gem, 0xffffff, 1.14, 0.17, s * 0.78, 0.035, 0.04, 0.035)
    b.add(
      pebble,
      coral,
      0.92,
      -0.12,
      s * 0.76,
      0.133,
      0.07,
      0.054,
      0,
      0,
      s * 0.39,
    )
    b.add(
      shape.ball,
      tint,
      -0.49,
      0,
      s * 0.85,
      0.79,
      0.315,
      0.212,
      0.02,
      0,
      0,
      -0.35,
    )
    b.box(gold, s * 0.47, -1.05, 0, 0.057, 0.55, 0.066)
  }
  b.box(tint, 0, -1.44, 0, 1.31, 0.43, 0.55, 0.04)
  b.box(gold, 0, -1.22, 0, 1.43, 0.1, 0.63)
  for (let i = -1; i <= 1; i++)
    b.cyl(ink, i * 0.395, -1.426, 0, 0.114, 0.596, 0, half)
}

function sunrise(group: T.Group) {
  const fleet: { m: T.Mesh; bird: boolean }[] = []
  for (let i = 0; i < 9; i++) {
    const bird = i % 3 === 0
    const b = new Batch()
    const tint = [coral, teal, 0xff8d29, 0x68aafc][i % 4]
    if (bird) airship(b, tint)
    else balloon(b, tint)
    const m = b.mesh(group, false)
    m.scale.setScalar(bird ? 4.15 : 2.23 + (i % 2))
    fleet.push({ m, bird })
  }
  const sun = new Batch()
  sun.cyl(0xfffadc, 0, 0, 0, 10, 0.3, 0, half)
  sun.cyl(0xffdf85, 0, 0, -0.42, 11, 0.3, 0, half)
  sun.cyl(0xffcb73, 0, 0, -0.87, 13, 0.3, 0, half)
  const glow = sun.mesh(
    group,
    false,
    new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      fog: false,
    }),
  )
  glow.position.set(-53, -10, -91)
  glow.rotation.y = 0.53
  return (t: number) => {
    fleet.forEach(({ m, bird }, i) => {
      const a = (i * tau) / 9 + t * (bird ? 0.038 : 0.014)
      const d = bird ? 41 : 59
      const y = bird ? -9 : -10 + 8 * Math.sin(i * 3.36)
      m.position.set(
        d * Math.sin(a),
        y + 1.45 * Math.sin(t * 0.74 + i),
        d * Math.cos(a),
      )
      m.rotation.set(0, a, 0.05 * Math.sin(t * 1.55 + i), 'YXZ')
    })
  }
}

// The nearest scenery stays outside the entire orbit of the chase camera.
function islet(b: Batch) {
  b.add(rock, 0x78415b, 0, -2.56, 0, 5.31, 4.8, 5.3, 0.08)
  b.add(shape.ball, 0x48b955, 0, -0.68, 0, 5.53, 0.98, 5.37)
  for (const s of sides) {
    b.add(rock, 0xb45d4e, 2.9 * s, -2, 0, 1.76, 3.2, 2.04, 0, 0, 0, -s * 0.47)
    b.add(pebble, leaf, 3.53 * s, 0.13, 1.28, 1.12, 1.3, 1.16)
    b.add(pebble, 0x8adf43, 2.86 * s, 0.25, 2.23, 1.25, 0.97, 1.21)
  }
}
function mill(b: Batch, tint: number) {
  const tower = new T.CylinderGeometry(1.63, 2.26, 6.9, 14)
  b.add(tower, cream, 0, 3.56, 0, 1, 1, 1, 0.065)
  b.cyl(tint, 0, 0.65, 0, 2.36, 1.13)
  b.cyl(wood, 0, 6.93, 0, 2.18, 0.31)
  b.add(shape.cone, tint, 0, 8.47, 0, 2.36, 3, 2.36, 0.065)
  b.add(pebble, gold, 0, 10.07, 0, 0.32, 0.32, 0.32)
  b.box(wood, 0, 1.18, 2.08, 1.34, 1.81, 0.62, 0.053)
  b.cyl(wood, 0, 2.085, 2.08, 0.67, 0.62, 0, half)
  b.add(pebble, gold, 0.39, 1.16, 2.4, 0.115, 0.115, 0.115)
  for (const s of sides) {
    b.box(ink, s * 1.24, 3.94, 1.41, 0.74, 1.23, 0.27, 0, 0, 0.73 * s)
    b.box(gold, s * 1.24, 3.94, 1.41, 0.47, 0.95, 0.31, 0, 0, 0.73 * s)
  }
  b.cyl(wood, 0, 6.9, 2.06, 0.31, 2.38, 0, half)
}
function sails() {
  const b = new Batch()
  for (let i = 0; i < 4; i++) {
    b.setFrame(0, 0, 0, 0, 0, i * half)
    b.box(wood, 0, 2.5, 0, 0.21, 5.24, 0.21)
    b.box(cream, 0.61, 3.38, 0, 1.1, 3.25, 0.13, 0.052)
    b.box(coral, 0.61, 4.55, 0, 1.11, 0.55, 0.16)
    for (const y of [1.76, 2.6, 3.4]) b.box(gold, 0.6, y, 0, 1.12, 0.112, 0.16)
  }
  b.cyl(gold, 0, 0, 0, 0.54, 0.67, 0.04, half)
  b.cyl(coral, 0, 0, 0.34, 0.33, 0.15, 0, half)
  return b
}
function blossomTree(b: Batch, tint: number) {
  b.cyl(wood, 0, 3.35, 0, 0.69, 6.8, 0.067)
  for (const s of sides)
    b.cyl(wood, s * 1.47, 4.55, 0, 0.41, 4.11, 0, 0, -s * 0.98)
  b.oval(tint, 0, 8.72, 0, 3.59, 3.24, 3.53, 0.08)
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7
    const x = Math.cos(a),
      z = Math.sin(a)
    b.add(
      shape.ball,
      j % 3 ? tint : 0xffb7cd,
      x * 3.17,
      6.6 + 0.58 * Math.cos(2 * a),
      z * 2.44,
      2.52,
      2.38,
      2.61,
      0.067,
    )
    // Only grow fruit on branches facing the arena.
    if (z < -0.5) continue
    const y = 5.88 + 1.22 * Math.cos(5 * a)
    b.box(wood, x * 5.12, y + 0.69, z * 4.56, 0.13, 1.44, 0.14)
    b.add(pebble, 0xf62645, x * 5.12, y, z * 4.56, 0.86, 0.85, 0.84, 0.046)
    b.add(
      gem,
      cream,
      x * 5.81 + 0.14 * z,
      y + 0.34,
      z * 5.24 - 0.14 * x,
      0.18,
      0.21,
      0.18,
    )
    b.add(
      pebble,
      leaf,
      x * 5.12 + 0.38,
      y + 0.9,
      z * 4.56,
      0.62,
      0.21,
      0.38,
      0,
      0,
      0,
      0.47,
    )
  }
}
function heights(group: T.Group, orchard: boolean) {
  const farms: { farm: T.Group; rotor?: T.Mesh }[] = []
  for (let i = 0; i < 6; i++) {
    const farm = new T.Group()
    group.add(farm)
    const b = new Batch()
    islet(b)
    if (orchard) blossomTree(b, i % 2 ? 0xff5c91 : 0xff9dbd)
    else mill(b, i % 2 ? coral : teal)
    b.mesh(farm, false)
    const a = (i * tau) / 6 + 0.42,
      r = i % 2 ? 46 : 51
    farm.rotation.y = a + Math.PI
    farm.position.set(r * Math.sin(a), 0, r * Math.cos(a))
    farm.scale.setScalar(0.97 + 0.09 * Math.sin(i * 13))
    const rotor = orchard ? undefined : sails().mesh(farm, false)
    rotor?.position.set(0, 6.9, 3.1)
    farms.push({ farm, rotor })
  }
  let last = 0
  return (t: number, d: Match) => {
    const speed = d.wind ? 3.55 : d.warning ? 1.85 : 0.63
    const delta = Math.min(0.12, t - last)
    last = t
    farms.forEach(({ farm, rotor }, i) => {
      farm.position.y =
        -16.56 + 2.95 * Math.sin(i * 1.7) + 0.71 * Math.sin(t * 0.94 + i)
      if (rotor) rotor.rotation.z -= speed * delta
    })
  }
}

function springs(copies: Copies) {
  const base = new Batch()
  base.cyl(ink, 0, -0.057, 0, padRadius, 0.145)
  base.cyl(gold, 0, -0.034, 0, padRadius * 0.93, 0.114)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8
    base.add(
      gem,
      ink,
      0.739 * Math.sin(a),
      0.023,
      0.739 * Math.cos(a),
      0.032,
      0.015,
      0.032,
    )
  }
  const coil = new Batch()
  for (let j = 0; j < 4; j++)
    coil.cyl(
      j % 2 ? teal : cream,
      0,
      0.125 + j * 0.25,
      0,
      j % 2 ? 0.4 : 0.48,
      0.25,
    )
  const cap = new Batch()
  cap.cyl(ink, 0, -0.022, 0, padRadius * 0.81, 0.1)
  cap.cyl(0x963dcd, 0, -0.01, 0, padRadius * 0.74, 0.086)
  for (const z of [-0.17, 0.195])
    for (const s of sides)
      cap.box(cream, 0.176 * s, 0.034, z, 0.47, 0.01, 0.15, 0, 0, -0.51 * s)
  const fixed = copies.part(base, 3)
  const bounce = copies.part(coil, 3)
  const lid = copies.part(cap, 3)
  const petal = copies.part(
    new Batch().add(gem, 0xff6792, 0, 0, 0, 0.125, 0.03, 0.078),
    96,
  )
  return (t: number, d: Match, me: Player) => {
    for (const h of d.homes) {
      const { x, z } = h.pad
      const lift = 0.44 * Math.sin(Math.PI * (h.spring / 0.5) ** 3)
      fixed(x, 0, z, h.angle)
      if (lift > 0.01) bounce(x, 0, z, h.angle, 1, lift)
      lid(x, lift, z, h.angle)
    }
    for (let i = 0; i < 96; i++) {
      const a = i * 2.4 + t * 0.096
      const r = 4 + ((i * 13.66) % 25)
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      if (Math.hypot(x - me.x, z - me.z) < 4) continue
      // Keep petals below the lowest chase-camera orbit.
      const y = 3.72 - ((t * 1.34 + i * 2.357) % 3.56)
      petal(x, y, z, t + i, 1, 1, Math.sin(t * 4 + i), a + t * 3)
    }
  }
}
function gusts(copies: Copies) {
  const arrow = (tint: number) => {
    const a = new Batch()
    a.box(tint, -0.61, 0, 0, 1.24, 0.052, 0.072, 0.015)
    for (const s of sides)
      a.box(tint, -0.124, 0, 0.131 * s, 0.403, 0.057, 0.086, 0.015, 0, s * 0.68)
    return copies.part(a, 12)
  }
  const warning = arrow(gold),
    gust = arrow(0xeeffff)
  const streak = copies.part(
    new Batch().add(gem, 0xe7ffff, 0, 0, 0, 1, 0.026, 0.034),
    62,
  )
  return (t: number, d: Match) => {
    if (!d.warning && !d.wind) return
    const sign = Math.sign(d.wind || nextWind(d))
    const yaw = sign > 0 ? 0 : Math.PI
    // A short amber preview travels in the same world direction as the
    // wind. The arrows stay over the gaps, where the rules apply the push.
    const draw = d.warning ? warning : gust
    for (const h of d.homes) {
      for (let i = 0; i < 4; i++) {
        const p = (t * (d.wind ? 1.17 : 0.62) + i / 4) % 1
        if (p === 0) continue
        const x = h.x / 2 + sign * (p - 0.5) * 8
        const z = h.z / 2 + Math.sin(i * 2.4)
        if (
          Math.hypot(x, z) < hubRadius ||
          Math.hypot(x - h.x, z - h.z) < homeRadius
        )
          continue
        draw(x, 0.343 + i * 0.085, z, yaw, Math.sin(p * Math.PI))
      }
    }
    if (!d.wind) return
    for (let i = 0; i < 62; i++) {
      const x = sign * (((t * 19 + i * 3.119) % 44) - 22)
      const z = ((i * 13.37) % 40) - 20
      const y = 0.26 + ((i * 0.851) % 3.42)
      if (
        Math.hypot(x, z) < hubRadius ||
        d.homes.some((h) => Math.hypot(x - h.x, z - h.z) < homeRadius)
      )
        continue
      streak(x, y, z, 0, 0.44 + (i % 3) * 0.35)
    }
  }
}
export function arenas(scene: T.Scene) {
  const copies = new Copies(scene)
  const decks = [0xff626b, 0x38dfa6, 0x569efe].map((trim, i) =>
    copies.part(island(homeRadius, trim, i), 1),
  )
  island(hubRadius, gold, 3).mesh(scene, false)
  const wind = gusts(copies),
    spring = springs(copies)
  const stages = horizons.map((color, k) => {
    const group = new T.Group()
    group.visible = false
    scene.add(group)
    const clouds = sky(group, k)
    const update = k === 0 ? sunrise(group) : heights(group, k === 2)
    return { group, clouds, update, color }
  })
  const sun = scene.children.find(
    (o): o is T.DirectionalLight => o instanceof T.DirectionalLight,
  )
  const fog = new T.Fog(horizons[0], 21, 99)
  scene.fog = fog
  scene.background = fog.color
  return (t: number, s: State, me: Player) => {
    const d = s.data as Match,
      k = d.arena
    const stage = stages[k]
    for (const v of stages) v.group.visible = v === stage
    fog.color.setHex(stage.color)
    sun?.color.setHex([0xffdfb2, 0xfff8e1, 0xffdfef][k])
    stage.clouds(t)
    stage.update(t, d)
    copies.begin()
    d.homes.forEach((h, i) => decks[i](h.x, 0, h.z, h.angle))
    if (k === 1) wind(t, d)
    if (k === 2) spring(t, d, me)
    copies.end()
  }
}
