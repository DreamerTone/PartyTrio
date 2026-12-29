import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Batch, ink, shape, toon } from '../../kit/art'
import type { State, Player } from '../../kit/types'
import { soft } from './quilts'
import { effects, mattress, type Match } from './rules'

const pack = await new GLTFLoader().loadAsync(
  import.meta.env.BASE_URL + 'party-assets/pillow/furniture.glb',
)
const cream = 0xfff5d5,
  gold = 0xffbb29,
  pink = 0xff5087,
  teal = 0x18c8c6,
  red = 0xff5147,
  wood = 0xa95852,
  plum = 0x4b356c,
  blue = 0x4972f3,
  tau = Math.PI * 2,
  half = Math.PI / 2,
  signs = [-1, 1]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const trim = new T.TorusGeometry(1, 0.083, 5, 24)
// Contact patches are baked by wall. This keeps oversized scenery out of the
// dynamic shadow map and lets each patch vanish with the prop above it.
class Wing extends T.Group {
  contacts = new Batch()
  shade(x: number, z: number, w: number, d: number, yaw = 0) {
    this.contacts.add(shape.tube, ink, x, 0.009, z, w, 0.01, d, 0, 0, yaw)
  }
}
const shadeMaterial = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.29,
  depthWrite: false,
})
type Room = Wing[]
type Animation = (t: number, s: State, me: Player) => void

// Each KayKit UV column is a different fabric, handle, or wooden fitting.
// Keep the normal-pushed ink shell in the same mesh as the painted faces.
function furniture(
  g: Wing,
  name: string,
  x: number,
  z: number,
  size: number,
  fabric: number,
  y = 0,
  yaw = 0,
) {
  const geo = (pack.scene.getObjectByName(name) as T.Mesh).geometry
  const { uv } = geo.attributes
  const m = new Batch()
    .add(geo, fabric, 0, 0, 0, size, size, size, 0.073)
    .mesh(g, false)
  m.position.set(x, y, z)
  m.rotation.y = yaw
  if (y < 1) {
    const bounds = geo.boundingBox!
    const r = name.startsWith('lamp')
      ? 0.295
      : name.startsWith('cactus')
        ? 0.425
        : 0
    g.shade(
      x,
      z,
      (r || bounds.max.x * 1.07) * size,
      (r || bounds.max.z * 1.07) * size,
      yaw,
    )
  }
  const paint = new T.Color()
  for (let j = 0; j < uv.count; j++) {
    const u = Math.floor(uv.getX(j) * 8)
    let c = fabric
    if (name.startsWith('bed'))
      c = u === 0 ? wood : u === 2 ? fabric : u === 4 ? gold : cream
    if (name.startsWith('cabinet'))
      c = [wood, 0xf3a258, 0x673958, ink, gold, fabric][u]
    if (name.startsWith('lamp')) c = u === 1 ? 0xffd970 : fabric
    if (name.startsWith('cactus'))
      c =
        uv.getY(j) < 0.5
          ? fabric
          : u === 5
            ? wood
            : u === 6
              ? 0xa4e845
              : 0x12bc83
    if (name.endsWith('pillows') && u === 2) c = gold
    paint.setHex(c)
    m.geometry.attributes.color.setXYZ(j, paint.r, paint.g, paint.b)
  }
  return m
}

// The woven floor is one continuous shadow receiver. Paint the stitches,
// fringe and planks here so distant detail can mipmap away without shimmer.
function rug(room: T.Group, k: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1536
  const c = canvas.getContext('2d')!
  c.scale(32, 32)
  c.translate(24, 24)
  c.fillStyle = k === 2 ? '#317393' : '#823c52'
  c.fillRect(-24, -24, 48, 48)
  for (let i = -12; i < 12; i++) {
    const step = k === 2 ? 2 : 9
    for (let j = -14; j < 14; j++) {
      const x = (j + (k !== 2 && i % 2 ? 0.5 : 0)) * step
      if (x > 24 || x + step < -24) continue
      c.fillStyle =
        k === 2
          ? (i + j) % 2
            ? '#adf4f1'
            : '#7fd4dc'
          : ['#d68b64', '#e89468', '#e68a5c', '#f69a6b', '#fda372'][
              Math.abs(i * 13 + j * 7) % 5
            ]
      c.fillRect(x, i * 2, step - 0.04, 1.96)
    }
  }
  const [edge, binding, base, thread] = [
    ['#4d3279', '#fb839e', '#857eda', '#a99cee'],
    ['#993d56', '#ffe46b', '#ef8454', '#ffa575'],
    ['#166694', '#8dffff', '#29bcb8', '#61d3cc'],
  ][k]
  const patch = (r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(-r, -r, r * 2, r * 2, Math.max(0.14, r - 9.44))
    c.fill()
  }
  patch(10.46, '#61324b77')
  for (let i = -40; i <= 40; i++) {
    c.fillStyle = i % 2 ? binding : '#fff2cf'
    for (const f of signs)
      c.fillRect(i * 0.24, f * 10.4 - 0.31, 0.134, 0.59 + 0.08 * Math.sin(i))
  }
  patch(10.24, edge)
  patch(10.15, binding)
  patch(9.84, edge)
  patch(9.63, base)
  c.fillStyle = thread
  c.globalAlpha = 0.36
  for (let i = -5; i < 5; i++)
    for (let j = -5; j < 5; j++)
      if ((i + j) % 2) c.fillRect(i * 1.9, j * 1.9, 1.9, 1.9)
  c.globalAlpha = 0.76
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      if ((i + j) % 2) continue
      c.save()
      c.translate(i * 1.9, j * 1.9)
      c.rotate(i * j * 0.6)
      c.beginPath()
      if (k === 2) {
        c.arc(0, 0, 0.17, 0, tau)
        c.lineWidth = 0.045
        c.strokeStyle = thread
        c.stroke()
      } else {
        const count = k ? 8 : 10
        for (let a = 0; a < count; a++) {
          const r = a % 2 ? 0.115 : 0.245
          c.lineTo(
            Math.sin((a * tau) / count) * r,
            Math.cos((a * tau) / count) * r,
          )
        }
        c.fill()
      }
      c.restore()
    }
  c.lineWidth = 0.07
  c.lineCap = 'round'
  c.setLineDash([0.25, 0.2])
  c.beginPath()
  c.roundRect(-9.42, -9.42, 18.84, 18.84, 0.32)
  c.strokeStyle = '#fff8d9'
  c.stroke()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = new T.MeshToonMaterial({ map, gradientMap: toon.gradientMap })
  const plane = new T.Mesh(new T.PlaneGeometry(48, 48), mat)
  plane.rotation.x = -half
  plane.receiveShadow = true
  room.add(plane)
}

function nursery(room: T.Group, k: number) {
  rug(room, k)
  const wall = new Batch()
  const wallpaper = [0x514593, 0xb94a66, 0x398ab5][k]
  const stripe = [0x6054ad, 0xd55665, 0x45a3c0][k]
  const wainscot = [0x342764, 0x73355c, 0x236394][k]
  const wings: Room = []
  for (let j = 0; j < 4; j++) {
    // The local Z axis points from each wall towards the middle of the rug.
    const g = new Wing()
    const a = j * half
    g.rotation.y = a
    g.position.set(-Math.sin(a) * 24, 0, -Math.cos(a) * 24)
    room.add(g)
    wings.push(g)
    wall.setFrame(g.position.x, 0, g.position.z, a)
    wall.box(wallpaper, 0, 10, -0.21, 48.5, 21, 0.43)
    for (let i = -7; i <= 7; i++) {
      wall.box(stripe, i * 3, 10, 0.01, 1.5, 20, 0.05)
      wall.box(wainscot, i * 3, 1.52, 0.09, 2.94, 3.04, 0.2)
    }
    wall.box(cream, 0, 3.12, 0.16, 48, 0.23, 0.29, 0.043)
    wall.box(wainscot, 0, 0.33, 0.15, 48, 0.66, 0.45, 0.045)
    if (j % 2 === 0) {
      // Windows over the bed or sofa, with a low moon on the night side.
      const x = j === 0 ? -5 : 7
      const y = 9.6
      wall.box(cream, x, y, 0.19, 12, 9, 0.34, 0.1)
      wall.box([0x282078, 0x7241a9, 0x2a62a7][k], x, y, 0.38, 11.21, 8.14, 0.12)
      wall.cyl(0xffed9c, x - 2.55, y + 1.67, 0.49, 1.24, 0.047, 0, half)
      for (let n = 0; n < 18; n++) {
        const s = n % 4 ? 0.068 : 0.168
        wall.box(
          cream,
          x + Math.sin(n * 8) * 5.05,
          y + Math.cos(n * 5.1) * 3.52,
          0.5,
          s,
          s,
          0.03,
          0,
          0,
          0,
          0.79,
        )
      }
      wall.box(cream, x, y, 0.65, 0.27, 8.6, 0.23, 0.028)
      wall.box(cream, x, y, 0.64, 11.9, 0.27, 0.19, 0.028)
      wall.box(
        [pink, gold, teal][k],
        x,
        y - 4.48,
        0.58,
        12.86,
        0.47,
        1.25,
        0.07,
      )
    }
  }
  wall.mesh(room, false)
  return wings
}

function toys(g: Wing, x: number, z: number) {
  const b = new Batch()
  g.shade(x, z + 0.6, 3.62, 2.77)
  const fur = 0xdf7d45
  b.setFrame(x, 0, z, -0.23)
  b.oval(fur, 0, 2.11, 0, 2.37, 2.13, 1.92, 0.075)
  b.oval(cream, 0, 1.99, 1.04, 1.61, 1.58, 1)
  b.oval(fur, 0, 4.81, 0, 2.55, 2.23, 2, 0.095)
  b.oval(cream, 0, 4.3, 1.63, 1.22, 0.84, 0.51, 0.05)
  b.oval(ink, 0, 4.61, 2.07, 0.44, 0.26, 0.21)
  b.cyl(pink, 0, 3.16, 0.03, 2, 0.38, 0.062)
  for (const s of signs) {
    b.add(shape.ball, fur, 1.98 * s, 6.39, -0.1, 1.05, 1.05, 0.64, 0.081)
    b.add(shape.ball, pink, 1.98 * s, 6.39, 0.15, 0.72, 0.72, 0.51)
    b.add(shape.ball, ink, 0.95 * s, 5.27, 1.81, 0.22, 0.33, 0.15)
    b.add(shape.ball, cream, 0.95 * s - 0.04, 5.36, 1.94, 0.074, 0.1, 0.05)
    b.add(shape.ball, fur, 1.72 * s, 1.05, 1.61, 1.19, 1.2, 1.35, 0.075)
    b.add(shape.ball, cream, 1.72 * s, 1.05, 2.63, 0.73, 0.74, 0.5)
    b.add(
      shape.ball,
      fur,
      s * 2.2,
      2.44,
      0.15,
      0.88,
      1.35,
      0.84,
      0.08,
      0,
      0,
      s * 0.58,
    )
  }
  b.mesh(g, false)
}

function rings(g: Wing, x: number, z: number) {
  const b = new Batch()
  g.shade(x, z, 2.38, 2.28)
  b.setFrame(x, 0, z)
  b.cyl(wood, 0, 2.05, 0, 0.29, 4.1, 0.053)
  for (let i = 0; i < 5; i++) {
    const r = 1.77 - 0.26 * i
    b.add(
      shape.ring,
      [blue, teal, gold, red, pink][i],
      0,
      0.389 + 0.749 * i,
      0,
      r,
      r,
      2.43,
      0.052,
      half,
    )
  }
  b.oval(gold, 0, 4.07, 0, 0.53, 0.53, 0.53, 0.065)
  b.mesh(g, false)
}

function bedroom([north, west, south, east]: Room): Animation {
  furniture(north, 'bed_single_A', -2, 6.47, 4.2, 0xff5a8a)
  furniture(north, 'cabinet_small', 4.2, 3.45, 4, teal)
  furniture(north, 'lamp_table', 4.2, 3.45, 3.3, pink, 4)
  toys(north, 9.6, 8)
  furniture(west, 'armchair_pillows', -1, 4.3, 5.1, teal)
  furniture(west, 'lamp_standing', 6.4, 3, 4, pink)
  furniture(west, 'pillow_A', 4.65, 9, 6.6, pink, 0.64, 0.44)
  furniture(south, 'cabinet_medium', 0, 4.2, 6, blue)
  furniture(south, 'cactus_medium_A', 3.4, 4.2, 4.2, pink, 6)
  furniture(south, 'lamp_table', -3, 4.2, 4, teal, 6)
  furniture(east, 'bed_single_A', -2, 6.41, 4.1, teal)
  rings(north, -9, 9.7)
  rings(west, -9, 8.25)
  // Towers of toy bricks with embossed diamonds.
  for (const g of [east, south]) {
    const b = new Batch()
    for (let i = 0; i < 6; i++) {
      if (i < 3) g.shade((g === east ? 4.8 : -11.5) + i * 2.68, 8.2, 1.84, 1.6)
      const x = i < 3 ? i * 2.68 : i < 5 ? (i - 3) * 2.68 + 1.34 : 2.68
      b.setFrame(
        (g === east ? 4.8 : -11.5) + x,
        i < 3 ? 1.32 : i < 5 ? 3.96 : 6.6,
        8.2,
        i * 0.08,
      )
      b.box(
        [gold, blue, pink, red, teal, gold][i],
        0,
        0,
        0,
        2.62,
        2.64,
        2.62,
        0.063,
      )
      b.box(cream, 0, 0, 1.33, 2.08, 2.08, 0.11)
      b.box(
        [blue, gold, red, teal, pink, blue][i],
        0,
        0,
        1.42,
        1.18,
        1.18,
        0.16,
        0.04,
        0,
        0,
        0.785,
      )
    }
    b.mesh(g, false)
  }
  const base = north.parent!
  const { x, z, w, depth, h } = mattress
  const bed = new Batch()
  bed.add(soft(w, 0.34, depth, 0.15), 0xe34b7f, 0, 0.18, 0, 1, 1, 1, 0.04)
  bed.add(
    soft(w + 0.085, 0.27, depth + 0.085, 0.115),
    cream,
    0,
    0.295,
    0,
    1,
    1,
    1,
    0.035,
  )
  bed.add(
    soft(w - 0.05, 0.23, depth - 0.05, 0.094),
    0x45e0d4,
    0,
    h - 0.115,
    0,
    1,
    1,
    1,
    0.035,
  )
  for (const s of signs) {
    bed.box(gold, 0, h, s * 2.01, w - 0.29, 0.036, 0.23)
    for (const j of signs) {
      bed.box(
        cream,
        s * 0.392,
        h + 0.008,
        j * 0.49,
        1.162,
        0.039,
        0.273,
        0.013,
        0,
        -s * 0.623,
      )
      bed.cyl(blue, s * 1.52, h + 0.011, j * 1.48, 0.123, 0.04, 0.018)
      for (const a of signs)
        bed.box(
          cream,
          s * 1.52 + a * 0.036,
          h + 0.038,
          j * 1.48,
          0.033,
          0.015,
          0.076,
        )
    }
    for (let i = -4; i <= 4; i++)
      bed.box(cream, s * 1.732, h, i * 0.443, 0.046, 0.024, 0.221)
  }
  const pad = bed.mesh(base)
  pad.receiveShadow = false
  pad.position.set(x, 0, z)
  let pulse = -1
  return (t, s) => {
    if (
      s.players.some(
        (p) =>
          p.vy > 7 &&
          p.y < h + 1 &&
          Math.abs(p.x - x) < w * 0.5 &&
          Math.abs(p.z - z) < depth * 0.5,
      )
    )
      pulse = t
    const age = t - pulse
    pad.scale.y =
      1 +
      0.032 * Math.sin(t * 4.5) -
      0.32 * Math.cos(age * 18) * Math.exp(-age * 6)
  }
}

function television(south: Wing) {
  furniture(south, 'cabinet_medium', 0, 4, 6, teal)
  const b = new Batch()
  b.setFrame(0, 6, 4)
  b.box(ink, 0, 3.54, 0, 11.1, 6.44, 2.8, 0.08)
  b.box(0xff995e, 0, 3.54, 0.72, 10.98, 6.21, 1.74, 0.08)
  b.box(plum, -0.8, 3.54, 1.62, 8.64, 5.8, 0.23, 0.06)
  for (const s of signs) {
    b.box(ink, s * 3.86, 0.36, 0, 0.76, 0.74, 1.7, 0, 0, 0, s * 0.23)
    b.box(ink, s * 1.2, 8.15, 0, 0.16, 4.2, 0.16, 0, 0, 0, -s * 0.67)
    b.add(shape.ball, red, s * 2.48, 9.75, 0, 0.26, 0.26, 0.26, 0.05)
    b.cyl(cream, 4.49, 4.6 + s * 0.75, 1.81, 0.54, 0.47, 0.059, half)
    b.box(ink, 4.49, 4.6 + s * 0.75, 2.06, 0.69, 0.1, 0.11, 0, 0, 0, s * 0.64)
  }
  for (let j = 0; j < 5; j++)
    b.box(ink, 4.51, 1.32 + j * 0.36, 1.61, 1.08, 0.17, 0.07)
  b.mesh(south, false)
  const test = new Batch()
  for (let j = 0; j < 6; j++)
    test.box(
      [teal, blue, 0xbb6cf9, pink, gold, cream][j],
      (j - 2.5) * 1.34,
      0,
      0,
      1.342,
      5.14,
      0.1,
    )
  test.cyl(ink, 0, 0, 0.15, 2.28, 0.1, 0, half)
  test.oval(gold, 0, 0, 0.21, 2, 2, 0.13)
  for (const s of signs)
    test.add(shape.ball, ink, s * 0.69, 0.24, 0.38, 0.17, 0.42, 0.08)
  for (let i = -4; i <= 4; i++)
    test.box(
      ink,
      i * 0.177,
      -0.88 + i * i * 0.024,
      0.36,
      0.27,
      0.18,
      0.08,
      0,
      0,
      0,
      i * 0.22,
    )
  const screen = test.mesh(south, false, flat)
  screen.position.set(-0.8, 9.54, 5.81)
}
function locomotive(room: T.Group) {
  const b = new Batch()
  b.box(red, 0, 0.42, 0, 2.94, 0.28, 1.26, 0.042)
  b.box(gold, 0, 0.565, 0, 2.77, 0.095, 1.28, 0.019)
  b.cyl(blue, 0.54, 0.9, 0, 0.45, 1.53, 0.032, 0, half)
  b.cyl(ink, 1.32, 0.91, 0, 0.42, 0.087, 0.027, 0, half)
  b.cyl(gold, 1.385, 0.91, 0, 0.271, 0.1, 0.016, 0, half)
  b.cyl(cream, 1.46, 0.91, 0, 0.201, 0.061, 0, 0, half)
  b.cyl(ink, 0.91, 1.39, 0, 0.127, 0.34, 0.015)
  b.cyl(red, 0.91, 1.56, 0, 0.239, 0.14, 0.021)
  b.box(teal, -0.81, 0.973, 0, 1.036, 0.8, 1.152, 0.038)
  b.box(red, -0.81, 1.413, 0, 1.21, 0.16, 1.34, 0.043)
  for (const s of signs) {
    b.box(ink, -0.813, 1.031, s * 0.578, 0.726, 0.528, 0.054, 0.018)
    b.box(0x8df6fc, -0.813, 1.031, s * 0.61, 0.596, 0.403, 0.046)
    b.box(cream, -0.6, 1.082, s * 0.638, 0.073, 0.194, 0.018, 0, 0, 0, -0.334)
    for (const x of [-1, -0.32, 0.36, 1.04]) {
      b.cyl(ink, x, 0.324, s * 0.564, 0.288, 0.19, 0.018, half)
      b.cyl(red, x, 0.324, s * 0.658, 0.224, 0.074, 0, half)
      b.cyl(gold, x, 0.324, s * 0.708, 0.089, 0.062, 0, half)
    }
  }
  const engine = b.mesh(room)
  engine.receiveShadow = false
  const puffs = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: cream }),
    4,
  )
  puffs.frustumCulled = false
  engine.add(puffs)
  const m = new T.Matrix4()
  return (t: number, x: number | null) => {
    engine.visible = x !== null
    if (x === null) return
    engine.position.x = x
    engine.rotation.x = 0.023 * Math.sin(31 * t)
    for (let j = 0; j < puffs.count; j++) {
      const f = (t * 1.4 + j * 0.25) % 1
      const r = 0.21 * Math.sin(f * Math.PI)
      puffs.setMatrixAt(
        j,
        m
          .makeScale(r * 1.38, r, r)
          .setPosition(
            0.91 - f * 2.65,
            1.61 + f * 0.88,
            Math.sin(f * 9) * 0.07,
          ),
      )
    }
    puffs.instanceMatrix.needsUpdate = true
  }
}

function livingRoom([north, west, south, east]: Room): Animation {
  const root = north.parent! as T.Group
  furniture(north, 'couch_pillows', -0.68, 5.3, 5.7, teal)
  furniture(north, 'lamp_standing', 10.36, 4, 4.24, red)
  furniture(north, 'pillow_A', -6.9, 11.52, 5.05, pink, 0.49, 0.23)
  television(south)
  furniture(south, 'cactus_medium_A', 9.15, 4, 6.5, pink)
  furniture(west, 'armchair_pillows', 7.58, 4.38, 4.4, blue)
  furniture(east, 'armchair_pillows', -7.84, 4.38, 4.4, blue)
  furniture(west, 'cabinet_small', -8.22, 5.8, 6, 0xef5664)
  furniture(east, 'pillow_A', 6.54, 10.14, 6.9, blue, 0.646, 0.45)
  rings(east, 9.5, 5.4)
  const signals: T.Mesh[] = []
  for (const g of [west, east]) {
    const light = new Batch()
    g.shade(0, 10, 3.21, 2.15)
    const b = new Batch()
    b.box(ink, 0, 1.14, 8.53, 2.54, 2.28, 0.1)
    for (const s of signs) {
      b.box(0x7254ca, s * 1.76, 1.14, 9.99, 1.18, 2.28, 2.96, 0.076)
      b.box(0xf0637b, s * 1.76, 0.32, 10.01, 1.37, 0.64, 3.11, 0.044)
      b.box(cream, s * 1.76, 2.07, 10.01, 1.24, 0.19, 3.11, 0.04)
      b.box(gold, s * 1.76, 2.99, 10.02, 1.05, 0.63, 2.73, 0.055)
      b.cyl(ink, s * 1.76, 1.38, 11.55, 0.474, 0.265, 0.041, half)
      light.cyl(red, s * 1.76, 1.38, 11.717, 0.32, 0.136, 0, half)
    }
    b.box(0x7254ca, 0, 2.564, 10, 4.72, 0.637, 2.98, 0.052)
    for (let j = -4; j <= 4; j++)
      b.box(
        j % 2 ? cream : red,
        j * 0.496,
        2.56,
        11.53,
        0.485,
        0.43,
        0.068,
        0,
        0,
        0,
        0.235,
      )
    b.mesh(g, false)
    signals.push(light.mesh(g, false, flat))
  }
  const track = new Batch()
  for (let j = -25; j <= 25; j++) {
    track.box(
      j % 2 ? 0x70425a : 0x663553,
      j * 0.613,
      0.007,
      0,
      0.278,
      0.014,
      1.53,
    )
    for (const s of signs)
      track.box(gold, j * 0.613, 0.018, s * 0.633, 0.079, 0.012, 0.092)
  }
  for (const s of signs) {
    track.box(ink, 0, 0.021, 0.461 * s, 30.96, 0.018, 0.169)
    track.box(0xa6e4ff, 0, 0.032, 0.461 * s, 30.96, 0.008, 0.086)
  }
  track.mesh(root, false)
  const light = new Batch()
  for (const s of signs) {
    for (let i = -9; i < 10; i++)
      light.box(
        0xffe751,
        i * 1.04,
        0.025,
        s * 0.883,
        0.71,
        0.022,
        0.153,
        0,
        0,
        0.28,
      )
  }
  const pulse = light.mesh(root, false, flat)
  const drive = locomotive(root)
  return (t, s) => {
    const { train, warning } = effects(s.data)
    pulse.visible = (warning || train !== null) && Math.sin(22 * t) > -0.24
    for (const lamp of signals) lamp.visible = pulse.visible
    drive(t, train)
  }
}

function washers(g: Wing, n: number) {
  const b = new Batch()
  const drums = new Batch()
  g.contacts.box(ink, 0, 0.009, 5.5, 20.313, 0.01, 10.65)
  for (const s of signs) {
    const x = 5.01 * s
    b.box(s * n === 1 ? cream : 0x93e4ff, x, 5.4, 5.09, 9.86, 10.8, 9.72, 0.085)
    b.box(plum, x, 9.47, 9.96, 9.63, 1.92, 0.18, 0.066)
    b.box(0x42619d, x - 2.49, 9.44, 10.16, 3.98, 1.18, 0.38, 0.046)
    b.box(cream, x - 2.49, 9.63, 10.38, 2.65, 0.226, 0.18, 0.028)
    b.cyl(cream, x + 0.88, 9.48, 10.217, 0.657, 0.55, 0.043, half)
    b.box(ink, x + 1.052, 9.63, 10.511, 0.52, 0.143, 0.09, 0, 0, 0, 0.76)
    for (let j = 0; j < 3; j++)
      b.cyl(
        [red, gold, teal][j],
        x + 2.42 + 0.773 * j,
        9.5,
        10.15,
        0.237,
        0.33,
        0.038,
        half,
      )
    b.cyl(0x3367ae, x, 4.48, 10.113, 3.764, 0.41, 0.059, half)
    b.cyl(ink, x, 4.48, 10.344, 3.393, 0.184, 0.034, half)
    b.cyl(0x243277, x, 4.48, 10.46, 2.83, 0.081, 0, half)
    b.add(trim, 0x91ecff, x, 4.48, 10.532, 3.15, 3.15, 3.2)
    b.box(cream, x + 3.298, 4.5, 10.688, 0.68, 1.85, 0.69, 0.055)
    drums.setFrame(x, 4.48, 10.69)
    // Reflections stay put as a pair of socks tumble behind the glass.
    for (let i = 0; i < 4; i++) {
      const a = 0.47 + i * 0.23
      drums.box(
        0x63bde6,
        -2.36 * Math.sin(a),
        2.36 * Math.cos(a),
        0.35,
        0.64,
        0.226,
        0.133,
        0,
        0,
        0,
        a,
      )
    }
    drums.add(shape.ball, 0xc7fdff, -0.26, 2.29, 0.34, 0.235, 0.184, 0.093)
  }
  b.mesh(g, false)
  drums.mesh(g, false, flat)
  const load = new Batch()
  for (const q of signs) {
    load.setFrame(q * 1.34, 0, 0, 0, 0, q * 1.41)
    load.box(q > 0 ? gold : pink, 0, 0.2, 0, 0.89, 2.44, 0.324, 0.049)
    load.box(cream, 0, 1.21, 0, 0.954, 0.39, 0.379, 0.037)
    load.box(q > 0 ? gold : pink, 0.27, -0.84, 0, 1.176, 0.87, 0.333)
    load.add(shape.ball, cream, 0.823, -0.84, 0, 0.482, 0.446, 0.223, 0.038)
  }
  const first = load.mesh(g, false)
  const second = first.clone()
  g.add(second)
  first.position.set(-5.01, 4.48, 10.741)
  second.position.set(5.01, 4.48, 10.741)
  return (t: number) => {
    first.rotation.z = t * 1.844 * n
    second.rotation.z = -t * 2.54 * n
  }
}

function dryingLine(g: T.Group) {
  const b = new Batch()
  for (const s of signs) {
    b.cyl(wood, s * 11.32, 5.46, 4, 0.19, 10.92, 0.044)
    b.add(shape.ball, cream, s * 11.32, 10.92, 4, 0.282, 0.282, 0.282, 0.033)
  }
  b.box(ink, 0, 10.54, 4, 22.6, 0.14, 0.124)
  for (let i = -2; i <= 2; i++) {
    const x = i * 4.33,
      c = [gold, pink, teal, red, blue][i + 2]
    b.box(c, x, 7.978, 4, 3.627, 5.139, 0.237, 0.06)
    for (const s of signs) {
      b.box(
        gold,
        x + s * 1.23,
        10.54,
        4,
        0.428,
        1.16,
        0.548,
        0.054,
        0,
        0,
        -s * 0.145,
      )
      b.box(cream, x, 6.19 + 0.286 * s, 4.142, 3.634, 0.301, 0.084)
    }
  }
  b.mesh(g, false)
}
function bottles(g: Wing, x: number, z: number) {
  const b = new Batch()
  for (const i of [-1, 0, 1]) {
    const y = i === 0 ? 1 : 0.75,
      c = [teal, pink, gold][i + 1]
    g.shade(x + i * 3.04, z + 0.37 * i * i, 1.63, 1.634)
    b.setFrame(x + i * 3.04, 0, z + 0.37 * i * i, 0.217 * i)
    b.cyl(c, 0, 2.49 * y, 0, 1.39, 4.92 * y, 0.069)
    b.add(shape.ball, c, 0, 4.76 * y, 0, 1.38, 1.36 * y, 1.38, 0.054)
    b.cyl(plum, 0, 6.01 * y, 0, 0.849, 1.3 * y, 0.054)
    b.cyl(cream, 0, 2.376 * y, 0, 1.42, 2.8 * y)
    b.add(shape.ball, c, 0, 2.44 * y, 1.37, 1, 1.04 * y, 0.178)
    b.add(shape.ball, cream, -0.264, 2.74 * y, 1.53, 0.254, 0.254, 0.092)
    b.add(shape.ball, cream, 0.447, 2.21 * y, 1.53, 0.17, 0.17, 0.08)
  }
  b.mesh(g, false)
}
function laundry([north, west, south, east]: Room): Animation {
  const wash = washers(north, 1)
  const dry = washers(east, -1)
  dryingLine(south)
  bottles(south, -5.09, 9.44)
  bottles(west, 7.57, 4.41)
  furniture(south, 'cabinet_medium', 4.23, 8, 4.5, 0x4f9ff8)
  for (let i = 0; i < 3; i++) {
    furniture(
      south,
      'pillow_A',
      3.4 + i * 0.17,
      8.29,
      6.32,
      [pink, gold, teal][i],
      5.07 + i * 1.03,
      i * 0.31,
    )
  }

  // The front of the fan looks down +X, matching the actual push.
  west.shade(0, 8.85, 3.88, 2.74)
  const f = new Batch()
  f.box(plum, 0, 0.226, 8.85, 6.06, 0.45, 3.76, 0.073)
  f.box(pink, 0, 0.48, 8.85, 5.95, 0.42, 3.68, 0.064)
  f.box(0x423570, 0, 3.34, 7.94, 1.22, 6.12, 1.34, 0.056)
  f.cyl(plum, 0, 5.35, 8.992, 4.4, 2.08, 0.091, half)
  f.cyl(ink, 0, 5.35, 10.057, 3.98, 0.14, 0, half)
  f.add(trim, 0xff7d45, 0, 5.35, 10.48, 4.19, 4.19, 6.74, 0.065)
  f.cyl(gold, 0, 5.35, 10.86, 0.863, 0.5, 0.075, half)
  f.cyl(ink, 0, 5.35, 11.142, 0.424, 0.12, 0, half)
  for (let i = 0; i < 5; i++)
    f.box(0x442d64, 0, 5.35, 10.882, 8.39, 0.106, 0.14, 0, 0, 0, (i * tau) / 10)
  f.mesh(west, false)
  const blade = new Batch()
  for (let j = 0; j < 5; j++) {
    blade.setFrame(0, 0, 0, 0, 0, (j * tau) / 5)
    blade.oval(teal, 0.418, 1.95, 0, 1.02, 1.973, 0.29, 0.042, 0, 0.17, -0.34)
  }
  const spin = blade.mesh(west, false)
  spin.position.set(0, 5.35, 10.449)

  const room = west.parent!
  const gust = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xdbffff,
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
    }),
    37,
  )
  gust.frustumCulled = false
  room.add(gust)
  const matrix = new T.Matrix4()
  const marks = new Batch()
  for (let i = -2; i <= 2; i++) {
    for (const s of signs)
      marks.box(
        cream,
        -9.12,
        0.023,
        i * 3.77 + s * 0.334,
        1.08,
        0.034,
        0.216,
        0.005,
        0,
        s * 0.744,
      )
  }
  const chevrons = marks.mesh(room, false, flat)
  let previous = 0
  return (t, s) => {
    wash(t)
    dry(t)
    const { warning, wind } = effects(s.data)
    spin.rotation.z -=
      Math.min(0.08, t - previous) * (wind ? 24 : warning ? 11 : 1.5)
    previous = t
    chevrons.visible = Boolean(wind) || (warning && Math.sin(t * 24) > 0)
    gust.visible = !!wind
    if (wind) {
      for (let i = 0; i < gust.count; i++) {
        const p = (t * (0.62 + (i % 5) * 0.068) + i * 0.377) % 1
        const x = p * 24 - 12
        const z = 9 * Math.sin(i * 2.4) + Math.sin(t * 4 + i) * 0.216
        const y = 0.28 + (i % 9) * 0.233 + 0.17 * Math.sin(t * 7 + i)
        const length = (0.61 + (i % 4) * 0.443) * Math.sin(p * Math.PI)
        gust.setMatrixAt(
          i,
          matrix.makeScale(length, 0.031, 0.034).setPosition(x, y, z),
        )
      }
      gust.instanceMatrix.needsUpdate = true
    }
  }
}
export function arenas(scene: T.Scene): Animation {
  const rooms = [bedroom, livingRoom, laundry].map((make, k) => {
    const room = new T.Group()
    room.visible = false
    scene.add(room)
    const wings = nursery(room, k)
    const update = make(wings)
    for (const g of wings) g.contacts.mesh(g, false, shadeMaterial)
    return { room, wings, update }
  })
  const sun = scene.children.find(
    (o): o is T.DirectionalLight => o instanceof T.DirectionalLight,
  )
  const sky = scene.children.find(
    (o): o is T.HemisphereLight => o instanceof T.HemisphereLight,
  )
  const fog = new T.Fog(0x7259be, 15, 54)
  scene.fog = fog
  scene.background = fog.color
  let active = rooms[0]
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    before.apply(this, args)
    // Cut away the wall of furniture behind the player if the chase camera
    // crosses the rug edge. The play space itself is always unobstructed.
    const p = args[2].position
    const sides = [-p.z, -p.x, p.z, p.x]
    active.wings.forEach((g, j) => (g.visible = sides[j] < 10.83))
  }
  return (t, s, me) => {
    const d = s.data as Match,
      k = d.arena
    active.room.visible = false
    active = rooms[k]
    active.room.visible = true
    active.update(t, s, me)
    const dim = d.dark ? Math.max(0, Math.min(1, (14.2 - d.radius) / 6)) : 0
    fog.color.setHex([0x8160ca, 0xdc6681, 0x488bd7][k])
    fog.near = 16 - 5 * dim
    fog.far = 54 - 14 * dim
    fog.color.multiplyScalar(1 - 0.76 * dim)
    if (sun) {
      sun.color.setHex([0xffe2f6, 0xffebc9, 0xeaffe4][k])
      sun.intensity = 1.95 - 0.3 * dim
    }
    if (sky) {
      sky.color.setHex([0xdddfff, 0xffe2d3, 0xccf8ff][k])
      sky.groundColor.setHex([0xdc9de5, 0xffb674, 0xc998de][k])
      sky.intensity = 1.18 - 0.15 * dim
    }
  }
}
