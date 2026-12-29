import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { State } from '../../kit/types'
import { food, appliance } from './food'
import type { Food } from './rules'

const cream = 0xfff3ce,
  red = 0xff4a43,
  gold = 0xffce37,
  mint = 0x18d6bc,
  berry = 0xff53a8
const tau = Math.PI * 2,
  half = Math.PI / 2,
  sides = [-1, 1]
const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
type Animation = (t: number, s: State) => void

function label(
  parent: T.Object3D,
  title: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
) {
  const cv = document.createElement('canvas')
  cv.width = 384
  cv.height = Math.round((384 * h) / w)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const draw = () => {
    const g = cv.getContext('2d')!
    g.clearRect(0, 0, cv.width, cv.height)
    g.fillStyle = '#1b1440'
    g.beginPath()
    g.roundRect(0, 0, cv.width, cv.height, cv.height * 0.32)
    g.fill()
    g.fillStyle = '#fff7db'
    g.font = Math.round(cv.height * 0.745) + 'px "Lilita One",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(title, cv.width * 0.5, cv.height * 0.525, cv.width * 0.878)
    map.needsUpdate = true
  }
  draw()
  if (!document.fonts.check('42px "Lilita One"'))
    void document.fonts.load('42px "Lilita One"').then(draw)
  const sign = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, alphaTest: 0.49, toneMapped: false }),
  )
  sign.position.set(x, y, z)
  sign.rotation.y = yaw
  parent.add(sign)
  return sign
}

// Every station keeps the same silhouette and sign in every arena.
function stations(scene: T.Scene) {
  const perimeter: T.Group[] = []
  function base(
    x: number,
    z: number,
    yaw: number,
    name: string,
    type: 'grill' | 'counter' = 'counter',
  ) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    scene.add(g)
    perimeter.push(g)
    const b = new Batch(),
      serving = name === 'Serve',
      pantry = z < 0
    const height = serving ? 3.67 : pantry ? 2.138 : 2.361,
      depth = pantry ? -0.543 : -0.933
    const body = appliance(type)
    if (type === 'grill') {
      // The food and steam remain visible when the camera crosses the sign.
      body.position.copy(g.position)
      body.rotation.copy(g.rotation)
      scene.add(body)
    } else g.add(body)
    for (const s of sides) {
      b.cyl(ink, s * 1.035, height * 0.5, depth, 0.072, height, 0.012)
      b.cyl(gold, s * 1.035, height * 0.57, depth, 0.079, 0.196)
    }
    b.box(ink, 0, height, depth, 2.309, 0.58, 0.157)
    b.box(gold, 0, height - 0.381, depth, 2.191, 0.113, 0.126, 0.021)
    // Face the player from the fixed kitchen view, including the two
    // signs that used to be edge-on at the window and the grill.
    const sign = label(g, name, 0, height + 0.1, depth + 0.11, 2.72, 0.84)
    sign.rotation.set(-0.98, -yaw, 0, 'YXZ')
    // Paint signs over the awning, behind the cooks.
    Object.assign(sign.material, { depthTest: false, depthWrite: false, transparent: true })
    sign.renderOrder = 0.5
    if (serving) {
      for (let j = -3; j <= 3; j++)
        b.box(
          j % 2 ? cream : red,
          j * 0.362,
          height + 0.498,
          depth + 0.167,
          0.364,
          0.222,
          0.947,
          0,
          0.121,
        )
      b.box(cream, 0, 0.944, 0, 2.593, 0.154, 1.534, 0.021)
      // The main hatch has a ledge for the octopus beyond the play area.
      if (x > 0) {
        b.box(cream, 0, 0.965, -1.245, 2.263, 0.15, 1.142, 0.021)
        b.box(0x13999c, 0, 0.44, -1.245, 2.138, 0.907, 0.924, 0.019)
      }
      b.box(red, 0, 0.938, 0.778, 2.522, 0.09, 0.041)
      for (const k of sides) b.box(mint, k * 0.189, 1.029, 0, 0.463, 0.016, 0.119, 0, 0, -k * 0.62)
    }
    if (!pantry) b.mesh(g)
    return { g, b }
  }
  const supplies: [Food, string][] = [
    ['bottom', 'Base bun'],
    ['raw', 'Raw patty'],
    ['lettuce', 'Lettuce'],
    ['cheese', 'Cheese'],
    ['top', 'Top bun'],
  ]
  for (const [index, [kind, title]] of supplies.entries()) {
    const { g, b } = base(index * 3 - 6, -5.5, 0, title)
    b.box(ink, 0, 0.993, -0.053, 1.696, 0.21, 0.818)
    b.box(0xffac4f, 0, 1.092, -0.021, 1.909, 0.121, 1.313, 0.026, 0.212)
    b.box(cream, 0, 1.152, -0.009, 1.782, 0.044, 1.222, 0, 0.212)
    b.mesh(g)
    const item = food(kind)
    item.position.set(0, 1.177, 0.001)
    item.rotation.x = 0.212
    g.add(item)
  }
  base(-7, 0, half, 'Grill', 'grill')
  base(7, 0, -half, 'Serve')
  const second = base(0, 5.5, Math.PI, 'Serve').g
  const island = new T.Group()
  scene.add(island)
  const worktop = new Batch()
  worktop.cyl(ink, 0, 0.113, 0, 0.94, 0.167, 0.019)
  worktop.cyl(red, 0, 0.437, 0, 0.866, 0.622, 0.018)
  worktop.cyl(cream, 0, 0.784, 0, 1.057, 0.132, 0.023)
  worktop.cyl(0x258fac, 0, 0.877, 0, 0.849, 0.07, 0.011)
  worktop.cyl(0xbff7ff, 0, 0.943, 0, 0.957, 0.064, 0.016)
  worktop.cyl(0xfffbed, 0, 0.989, 0, 0.874, 0.061)
  for (let i = 0; i < 4; i++) {
    const a = i * half
    label(island, 'Stack', Math.sin(a) * 0.889, 0.438, Math.cos(a) * 0.889, 1.063, 0.462, a)
  }
  worktop.mesh(island)
  const canopy = scene.getObjectByName('canopy')!
  let hasSecond = false
  scene.onBeforeRender = (_, __, camera) => {
    const { x, z } = camera.position
    canopy.visible = z > -4.42 || camera.position.y < 3.05
    for (const g of perimeter) {
      const p = g.position
      if (p.x === 7) {
        // Match the visibility of the customer in props.ts.
        g.visible = !(x > 7.7 && Math.abs(z) < 4)
        continue
      }
      const behind = p.z < 0 ? z < -5.61 : p.z > 0 ? z > 5.61 : x * Math.sign(p.x) > 7.15
      g.visible = (g !== second || hasSecond) && (!behind || Math.hypot(x - p.x, z - p.z) > 7.68)
    }
  }
  return (s: State) => {
    hasSecond = s.twist === 5
  }
}

function sky(group: T.Group, horizon: number, zenith: number) {
  const dome = new T.SphereGeometry(105, 28, 54)
  const shades = [],
    c = new T.Color(),
    top = new T.Color(zenith)
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const v = dome.attributes.position.getY(i) / 105
    c.setHex(horizon).lerp(top, Math.min(1, Math.abs(v) * 3.68))
    shades.push(c.r, c.g, c.b)
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  const mesh = new T.Mesh(
    dome,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.BackSide,
      toneMapped: false,
      fog: false,
      depthWrite: false,
    }),
  )
  mesh.renderOrder = -10
  group.add(mesh)
}

// Open food truck on an elevated highway. Scenery moves continuously around
// the kitchen while the near road markings bank with the truck.
function truck(group: T.Group): Animation {
  sky(group, 0xffd98e, 0x5dcdff)
  const floor = new Batch()
  floor.box(0x075776, 0, -0.483, 0, 16.4, 0.827, 12.4)
  for (let i = -8; i < 8; i++)
    for (let j = -6; j < 6; j++)
      floor.box((i + j) % 2 ? 0x8de8de : 0xfff1c7, i + 0.5, -0.058, j + 0.5, 0.988, 0.113, 0.988)
  for (const s of sides) {
    floor.box(red, s * 8.128, -0.633, 0, 0.322, 1.445, 12.48, 0.03)
    floor.box(cream, s * 8.103, 0.093, 0, 0.326, 0.122, 12.488)
    floor.box(red, 0, -0.628, s * 6.112, 16.253, 1.432, 0.312, 0.026)
    floor.box(cream, 0, 0.082, s * 6.118, 16.397, 0.133, 0.342)
    for (const x of [-6, 6]) {
      floor.cyl(ink, x, -1.509, s * 5.811, 0.948, 0.988, 0.042, half)
      floor.cyl(0xfbdbc0, x, -1.512, s * 6.307, 0.562, 0.058, 0, half)
      floor.cyl(0xf0723a, x, -1.51, s * 6.35, 0.228, 0.064, 0, half)
    }
  }
  floor.mesh(group, false)
  const road = new Batch()
  road.box(0x365171, 0, -2.834, 0, 138, 0.617, 22)
  for (const s of sides) {
    road.box(cream, 0, -2.361, s * 10.768, 138, 0.351, 0.492)
    road.box(0xfe8b4d, 0, -2.194, s * 10.764, 138, 0.129, 0.556)
    road.box(0x7897ae, 0, -2.918, s * 30.84, 138, 0.537, 39)
  }
  road.mesh(group, false)
  const neighbourhood = new Batch()
  const colors = [0x27a477, 0xff6954, 0x4abbe5, 0xffc536, 0xcf77ad]
  for (const s of sides)
    for (let i = -12; i <= 12; i++) {
      const h = 3.12 + ((i * 7 + 84 + (s + 1) * 0.5) % 5)
      const tint = colors[(i + 15) % 5],
        x = i * 6
      neighbourhood.box(cream, x, -2.511, s * 7.495, 3.465, 0.034, 0.251)
      neighbourhood.setFrame(x, -2.721, s * 24.511, s < 0 ? 0 : Math.PI)
      neighbourhood.box(tint, 0, h * 0.5, 0, 5.544, h, 5.342)
      neighbourhood.box(cream, 0, h, 0, 5.692, 0.441, 5.456)
      for (let k = -1; k <= 1; k++) {
        neighbourhood.box(0x355f90, k * 1.631, h - 1.31, 2.696, 1.011, 1.194, 0.079)
        neighbourhood.box(cream, k * 1.631, h - 1.962, 2.74, 1.277, 0.135, 0.153)
      }
      if (i % 2 === 0) {
        neighbourhood.cyl(0x874732, 1, 2, 7.289, 0.204, 4.577)
        neighbourhood.add(shape.ball, 0x078f75, 1, 4.183, 7.289, 1.554, 1.621, 1.427)
        neighbourhood.add(shape.ball, 0x81d531, 0.526, 4.838, 7.332, 1.224, 1.458, 1.206)
      }
      neighbourhood.setFrame()
    }
  const street = neighbourhood.mesh(group, false)
  const trim = new Batch()
  for (const s of sides) {
    trim.cyl(red, s * 7.815, 1.87, -6.146, 0.153, 4.061, 0.017)
    trim.cyl(cream, s * 7.815, 2.283, -6.146, 0.163, 1.048)
  }
  for (let i = -9; i <= 9; i++) {
    trim.box(i % 2 ? cream : red, i * 0.86, 3.877, -5.947, 0.862, 0.277, 1.941, 0, 0.194)
    trim.box(i % 2 ? cream : red, i * 0.86, 3.541, -4.982, 0.862, 0.317, 0.126)
  }
  const canopy = trim.mesh(group, false)
  canopy.name = 'canopy'
  const c = new Batch()
  c.oval(0xfff086, -25, 8, -59, 5.53, 5.53, 5.53)
  for (let i = 0; i < 36; i++)
    c.add(
      shape.ball,
      0xfffcde,
      55 * Math.sin(i),
      7 + (i % 9),
      55 * Math.cos(i),
      6.419,
      2.241,
      4.229,
    )
  c.mesh(group, false, flat)
  return (t, s) => {
    street.position.x = -((t * 7.379) % 30)
    const turn = Math.min(1, Math.max(-1, s.data.pushX || 0))
    canopy.rotation.z = turn * 0.024
    street.rotation.z = turn * 0.035
  }
}

function galley(group: T.Group): Animation {
  sky(group, 0x99efff, 0x298eee)
  const deck = new Batch()
  deck.box(0x67323b, 0, -0.981, 0, 16.289, 1.656, 12.393)
  const wood = [0xf4a764, 0xffbe71, 0xeda058, 0xfaaa62]
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 4; i++) {
      const x = i * 4 - 6,
        z = j * 0.75 - 5.625
      deck.box(wood[(j * 3 + i) % 4], x, -0.108, z, 3.98, 0.212, 0.731)
      for (const s of sides) deck.box(0x8f5341, x + s * 1.815, 0.003, z, 0.077, 0.009, 0.081)
    }
  for (const s of sides) {
    deck.box(0xaa452b, 0, 0.078, s * 6.117, 16.226, 0.641, 0.241, 0.021)
    deck.box(0xaa452b, s * 8.118, 0.076, 0, 0.248, 0.639, 12.436, 0.026)
    deck.box(gold, s * 8.118, 0.431, 0, 0.287, 0.087, 12.436)
    deck.box(gold, 0, 0.431, s * 6.117, 16.246, 0.087, 0.298)
    for (let j = -2; j <= 2; j++) {
      deck.cyl(0x71352b, j * 3.94, 0.15, s * 6.09, 0.212, 1.239, 0.029)
      deck.cyl(cream, j * 3.94, 0.593, s * 6.09, 0.246, 0.143)
    }
  }
  deck.mesh(group, false)
  // Mast and striped sail beyond the stern, clear of the chase camera.
  const mast = new Batch()
  mast.cyl(0x834034, 0, 6.181, -14.576, 0.368, 15.419, 0.03)
  mast.cyl(0x8b4737, 0, 10.797, -14.582, 0.204, 17.416, 0.023, 0, half)
  mast.box(0x713030, 0, -0.728, -10.895, 10.554, 1.172, 10.221)
  for (let i = -4; i <= 4; i++)
    mast.box(i % 2 ? cream : 0xec433e, i * 1.8, 7.639, -14.247, 1.801, 6.238, 0.214)
  // Black roundel with a grinning skull and crossbones.
  mast.cyl(ink, 0, 7.584, -14.054, 2.777, 0.171, 0, half)
  for (const s of sides) {
    mast.box(cream, 0, 7.584, -13.937, 4.722, 0.272, 0.063, 0, 0, 0, s * 0.726)
    for (const q of sides)
      mast.add(shape.ball, cream, s * 1.756, 7.59 + q * 1.589, -13.921, 0.271, 0.269, 0.12)
  }
  mast.oval(cream, 0, 7.914, -13.768, 1.354, 1.147, 0.175)
  mast.box(cream, 0, 7.043, -13.72, 1.417, 0.821, 0.149)
  for (const s of sides) mast.oval(ink, s * 0.532, 7.969, -13.594, 0.293, 0.319, 0.076)
  mast.box(ink, 0, 6.939, -13.611, 1.034, 0.123, 0.068)
  for (let i = 0; i < 3; i++) mast.box(ink, (i - 1) * 0.362, 6.887, -13.612, 0.109, 0.393, 0.071)
  mast.mesh(group, false)
  const sea = new Batch()
  sea.box(0x11c4cb, 0, -2.698, 0, 146, 0.244, 146)
  for (let i = 0; i < 212; i++) {
    const a = i * 2.395,
      d = 12 + (i % 28)
    sea.setFrame(Math.sin(a) * d, -2.485, Math.cos(a) * d, a)
    sea.box(i % 3 ? 0x5cf6ec : cream, 0, 0, 0, 1.257 + (i % 3) * 0.718, 0.026, 0.131)
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698,
      d = 25 + (i % 4) * 4
    sea.setFrame(Math.sin(a) * d, -2.411, Math.cos(a) * d, a)
    sea.add(shape.ball, 0xffcf7b, 0, 0, 0, 6.834, 1.821, 3.719)
    sea.add(shape.ball, 0x0ea785, 1, 1.424, 0, 2.694, 2.055, 1.971)
    sea.cyl(0x9e5038, -1.982, 3.411, 0, 0.286, 5.751, 0, 0, -0.227)
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7
      sea.add(
        shape.ball,
        j % 2 ? 0x3dcd5f : 0x17b564,
        -1.354 + Math.sin(a) * 1.448,
        5.838,
        Math.cos(a) * 1.448,
        0.584,
        0.441,
        2.018,
        0,
        0.333,
        a,
      )
    }
  }
  const bay = sea.mesh(group, false, flat)
  const glints = new Batch()
  for (let i = 0; i < 24; i++)
    glints.add(
      shape.ball,
      cream,
      49 * Math.sin(i),
      5 + (i % 8),
      49 * Math.cos(i),
      6.32,
      2.488,
      3.21,
    )
  const clouds = glints.mesh(group, false, flat)
  return (t, s) => {
    const slope = s.data.pushZ || 0
    bay.rotation.x = clouds.rotation.x = -slope * 0.131
    bay.position.y = Math.sin(t * 1.5) * 0.2
    clouds.rotation.y = t * 0.013
  }
}

function orbit(group: T.Group): Animation {
  sky(group, 0x663896, 0x130e4f)
  const deck = new Batch(),
    glow = 0x37f2fd
  deck.box(ink, 0, -0.43, 0, 16.325, 0.661, 12.286)
  for (let i = -4; i < 4; i++)
    for (let j = -3; j < 3; j++) {
      deck.box((i + j) % 2 ? 0x858add : 0x7c84d4, i * 2 + 1, -0.082, j * 2 + 1, 1.959, 0.159, 1.959)
      for (const s of sides)
        deck.box(0x505b9e, i * 2 + 1 + s * 0.785, 0.006, j * 2 + 1 + 0.84, 0.09, 0.012, 0.104)
    }
  for (const s of sides) {
    deck.box(0x4949a1, 0, 0.094, s * 6.086, 16.163, 0.559, 0.278, 0.018)
    deck.box(glow, 0, 0.371, s * 6.086, 16.223, 0.057, 0.289)
    deck.box(0x4949a1, s * 8.042, 0.094, 0, 0.263, 0.559, 12.366, 0.018)
    deck.box(glow, s * 8.042, 0.371, 0, 0.292, 0.058, 12.378)
    for (const r of sides) {
      deck.cyl(ink, r * 7.779, 0.321, s * 5.852, 0.415, 1.466, 0.031)
      deck.cyl(0xa8bffa, r * 7.779, 1.09, s * 5.852, 0.372, 0.179)
      deck.add(shape.ball, berry, r * 7.779, 1.207, s * 5.852, 0.303, 0.324, 0.303)
    }
    for (let j = -2; j <= 2; j++) deck.box(glow, j * 2, 0.009, s * 5.683, 1.766, 0.018, 0.074)
  }
  deck.mesh(group, false)
  const cosmos = new Batch()
  for (let i = 0; i < 470; i++) {
    const a = i * 2.3999,
      d = 38 + (i % 18)
    const scale = i % 9 ? 0.057 : 0.132
    cosmos.box(
      i % 3 ? cream : 0xbef2ff,
      Math.sin(a) * d,
      ((i * 11.344) % 34) - 14,
      Math.cos(a) * d,
      scale,
      scale,
      scale,
      0,
      0,
      0,
      0.785,
    )
  }
  cosmos.oval(0xea8492, -21, 6, -36, 7.034, 7.034, 7.034)
  cosmos.add(
    new T.TorusGeometry(10.668, 0.867, 5, 49),
    0xffd79e,
    -21,
    6,
    -36,
    1,
    1,
    1,
    0,
    1.22,
    0.531,
    0.12,
  )
  cosmos.oval(0x87dced, 20, 0.798, 22, 5.2, 5.2, 5.2)
  const galaxy = cosmos.mesh(group, false, flat)
  const satellites = new Batch()
  for (let i = 0; i < 4; i++) {
    satellites.setFrame(
      29 * Math.sin(i * half),
      2.1 + i,
      29 * Math.cos(i * half),
      i * half,
      0,
      0.237 * i,
    )
    satellites.cyl(cream, 0, 0, 0, 1.04, 3.442, 0.043, half)
    satellites.cyl(0x3b3a7d, 0, 0, -1.611, 0.851, 0.43, 0, half)
    satellites.oval(0x58f7ee, 0, 0, -1.831, 0.65, 0.65, 0.25)
    satellites.box(cream, 0, 0, 0, 10.343, 0.249, 0.282)
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        satellites.box(0x5171de, s * (2.22 + 1.411 * j), 0, 0, 1.329, 2.694, 0.172, 0.04)
        satellites.box(glow, s * (2.22 + 1.411 * j), 0, 0, 1.325, 0.078, 0.195)
      }
  }
  const fleet = satellites.mesh(group, false)
  return (t) => {
    galaxy.rotation.y = t * 0.035
    fleet.rotation.y = -t * 0.094
    fleet.position.y = Math.sin(t * 0.729) * 2.309
  }
}

function arrows(scene: T.Scene) {
  const marks = new Batch()
  for (const s of sides)
    for (const x of [-1.8, 0, 1.8])
      for (const k of sides)
        marks.box(ink, x, 0.021, s * 2.243 + k * 0.219, 0.722, 0.026, 0.184, 0, 0, k * 0.78)
  const mesh = marks.mesh(scene, false, flat)
  return (s: State) => {
    const { pushX: x, pushZ: z } = s.data
    mesh.visible = Math.hypot(x, z) > 0.24
    mesh.rotation.y = Math.atan2(-z, x)
    mesh.position.set(x * 0.47, 0.002, z * 0.47)
  }
}

export function arenas(scene: T.Scene): Animation {
  const shove = arrows(scene)
  const stages = [truck, galley, orbit].map((make) => {
    const room = new T.Group()
    scene.add(room)
    return { room, update: make(room) }
  })
  const stationUpdate = stations(scene)
  const fog = new T.Fog(0xffdd95, 29, 98)
  scene.fog = fog
  const sun = scene.children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight)
  return (t, s) => {
    const k = s.data.arena || 0
    stationUpdate(s)
    shove(s)
    fog.color.setHex([0xffdd95, 0x99efff, 0x7140a4][k])
    if (sun) sun.color.setHex([0xffefcc, 0xfff8da, 0xffe0fb][k])
    for (let j = 0; j < stages.length; j++) {
      stages[j].room.visible = j === k
      if (j === k) stages[j].update(t, s)
    }
  }
}
