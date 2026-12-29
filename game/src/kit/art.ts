import * as T from 'three'
import type { Profile } from './types'

export const ink = 0x1b1440
export const accents = [0xff4141, 0x00ce95, 0x299bff]
const ramp = new T.DataTexture(
  new Uint8Array([125, 200, 255]),
  3,
  1,
  T.RedFormat,
)
ramp.magFilter = ramp.minFilter = T.NearestFilter
ramp.needsUpdate = true
export const toon = new T.MeshToonMaterial({
  gradientMap: ramp,
  vertexColors: true,
})

export function light(scene: T.Scene, renderer: T.WebGLRenderer) {
  scene.background = new T.Color(0xffd292)
  scene.fog = new T.Fog(0xffd292, 30, 105)
  scene.add(new T.HemisphereLight(0xdff2ff, 0xf2b27a, 1.15))
  const sun = new T.DirectionalLight(0xffedc8, 1.9)
  sun.position.set(-24, 29, 13)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -27,
    right: 27,
    top: 27,
    bottom: -27,
    near: 0.1,
    far: 84,
  })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.034
  sun.shadow.radius = 1.3
  scene.add(sun)
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.22
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
}

const sphere = new T.SphereGeometry(1, 12, 8)
const small = new T.SphereGeometry(1, 8, 6)
const cube = new T.BoxGeometry(1, 1, 1)
const tube = new T.CylinderGeometry(1, 1, 1, 14)
const cone = new T.ConeGeometry(1, 1, 10)
const ball = new T.SphereGeometry(1, 8, 5)
const ring = new T.TorusGeometry(1, 0.16, 6, 20)
const prism = new T.CylinderGeometry(1, 1, 1, 3)
export const shape = { sphere, cube, tube, cone, ball, ring, prism }
const v = new T.Vector3(),
  n = new T.Vector3(),
  rot = new T.Euler(),
  col = new T.Color()

// Each part is baked into one indexed mesh, including inside-out ink shells.
// Ellipsoid dimensions are radii, box dimensions and cylinder heights are full.
export class Batch {
  private pos: number[] = []
  private normal: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private transform = new T.Matrix4()
  private rotation = new T.Quaternion()
  private offset = new T.Vector3()
  setFrame(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) {
    this.transform
      .makeRotationFromEuler(rot.set(pitch, yaw, roll, 'YXZ'))
      .setPosition(x, y, z)
    return this
  }
  add(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    line = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const a = g.attributes.position,
      b = g.attributes.normal,
      i = g.index?.array ?? Uint32Array.from({ length: a.count }, (_, j) => j)
    this.rotation.setFromEuler(rot.set(rx, ry, rz, 'YXZ'))
    this.offset.set(x, y, z)
    for (let shell = 0; shell <= (line ? 1 : 0); shell++) {
      col.setHex(shell ? ink : color)
      const start = this.pos.length / 3
      for (let j = 0; j < a.count; j++) {
        v.set(a.getX(j) * w, a.getY(j) * h, a.getZ(j) * d)
        n.set(b.getX(j) / w, b.getY(j) / h, b.getZ(j) / d).normalize()
        if (shell) {
          if (g === cube)
            v.set(
              v.x + Math.sign(v.x) * line,
              v.y + Math.sign(v.y) * line,
              v.z + Math.sign(v.z) * line,
            )
          else if (g === tube)
            v.set(
              v.x * (1 + line / w),
              v.y + Math.sign(v.y) * line,
              v.z * (1 + line / d),
            )
          else v.addScaledVector(n, line)
        }
        v.applyQuaternion(this.rotation)
          .add(this.offset)
          .applyMatrix4(this.transform)
        n.applyQuaternion(this.rotation).transformDirection(this.transform)
        this.pos.push(v.x, v.y, v.z)
        this.normal.push(n.x, n.y, n.z)
        this.colors.push(col.r, col.g, col.b)
      }
      for (let j = 0; j < i.length; j += 3)
        this.indices.push(
          start + i[j],
          start + i[j + 1 + shell],
          start + i[j + 2 - shell],
        )
    }
    return this
  }
  box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    line = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    return this.add(cube, color, x, y, z, w, h, d, line, rx, ry, rz)
  }
  oval(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    line = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    return this.add(
      Math.max(w, h, d) < 0.217 ? small : sphere,
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      line,
      rx,
      ry,
      rz,
    )
  }
  cyl(
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    line = 0,
    rx = 0,
    rz = 0,
  ) {
    return this.add(tube, color, x, y, z, r, h, r, line, rx, 0, rz)
  }
  mesh(parent: T.Object3D, cast = true, material: T.Material = toon) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

export function critter(profile: Profile, index: number, crown: boolean) {
  const group = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  group.add(body)
  body.add(head)
  const { animal, hat } = profile
  const accent = accents[index % 3]!
  const cream = 0xfff8df,
    pink = 0xff8487,
    gold = 0xffc129,
    white = 0xffffff
  const fur = [cream, 0xffab45, 0xc47e56, 0xffdae6][animal] ?? cream
  const tip = [0x91c3dc, 0xde6227, 0x995032, 0xff97ae][animal] ?? cream
  const torso = new Batch()
  torso.oval(fur, 0, 0.704, 0, 0.526, 0.555, 0.486, 0.037)
  if (animal) torso.oval(cream, 0, 0.65, -0.242, 0.408, 0.405, 0.29)
  torso.oval(accent, 0, 1.035, 0, 0.535, 0.157, 0.505, 0.034)
  torso.oval(
    accent,
    0.254,
    0.89,
    0.45,
    0.125,
    0.286,
    0.062,
    0.025,
    0.15,
    0,
    0.48,
  )
  torso.oval(
    accent,
    -0.01,
    0.91,
    0.496,
    0.118,
    0.213,
    0.061,
    0.025,
    0.15,
    0,
    -0.45,
  )
  if (animal === 0)
    torso.oval(tip, 0, 0.55, 0.436, 0.19, 0.116, 0.249, 0.02, -0.38)
  if (animal === 1) {
    torso.oval(fur, 0, 0.58, 0.593, 0.108, 0.137, 0.245, 0.024, -0.35)
    torso.oval(fur, 0, 0.766, 0.737, 0.103, 0.238, 0.125, 0.021)
    torso.oval(tip, 0, 0.97, 0.735, 0.102, 0.13, 0.117, 0.02)
  }
  if (animal >= 2)
    torso.oval(
      animal === 3 ? cream : tip,
      0,
      0.483,
      0.45,
      0.166,
      0.16,
      0.176,
      0.019,
    )
  torso.mesh(body)
  const face = new Batch(),
    eyes = new Batch()
  face.oval(fur, 0, 0, 0, 0.588, 0.497, 0.549, 0.036)
  const limbs = [-1, 1].map((s) => {
    if (animal === 1) {
      face.add(
        cone,
        fur,
        s * 0.483,
        0.319,
        0.008,
        0.221,
        0.724,
        0.218,
        0.028,
        0,
        0,
        -s * 0.37,
      )
      face.add(
        cone,
        pink,
        s * 0.536,
        0.361,
        -0.078,
        0.132,
        0.573,
        0.174,
        0,
        0,
        0,
        -s * 0.37,
      )
      for (let i = 0; i < 2; i++)
        face.oval(tip, s * 0.565, 0.04 - i * 0.1, 0, 0.041, 0.028, 0.205)
    }
    if (animal === 2) {
      face.oval(fur, s * 0.45, 0.318, 0, 0.22, 0.213, 0.14, 0.03)
      face.oval(tip, s * 0.471, 0.324, -0.07, 0.151, 0.15, 0.096)
    }
    if (animal === 3) {
      face.oval(
        fur,
        s * 0.415,
        0.431,
        0.057,
        0.166,
        0.48,
        0.128,
        0.03,
        0,
        0,
        -s * 0.65,
      )
      face.oval(
        pink,
        s * 0.441,
        0.471,
        -0.016,
        0.104,
        0.361,
        0.07,
        0,
        0,
        0,
        -s * 0.65,
      )
    }
    // Separate whites, pupils and highlights keep the gaze legible in profile.
    eyes.oval(
      white,
      s * 0.215,
      0.009,
      -0.456,
      0.169,
      0.197,
      0.112,
      0.024,
      0,
      -s * 0.32,
    )
    eyes.oval(
      ink,
      s * 0.201,
      0.008,
      -0.543,
      0.097,
      0.128,
      0.061,
      0,
      0,
      -s * 0.32,
    )
    eyes.oval(white, s * 0.204 + 0.024, 0.064, -0.596, 0.034, 0.041, 0.019)
    face.oval(
      pink,
      s * 0.37,
      -0.127,
      -0.402,
      0.086,
      0.042,
      0.025,
      0,
      0,
      -s * 0.69,
    )
    if (animal === 1)
      for (let i = 0; i < 2; i++) {
        face.box(
          ink,
          s * 0.527,
          -0.132 - i * 0.085,
          -0.365,
          0.256,
          0.02,
          0.021,
          0,
          0,
          -s * 0.26,
          s * (0.115 - 0.28 * i),
        )
      }
    const arm = new Batch()
    arm.oval(animal === 0 ? tip : fur, 0, -0.165, 0, 0.132, 0.305, 0.199, 0.028)
    if (!animal) arm.oval(cream, s * 0.013, -0.32, 0, 0.111, 0.151, 0.163)
    const wing = arm.mesh(body, false)
    wing.position.set(s * 0.492, 0.868, 0)
    const foot = new Batch()
      .oval(
        animal === 0 ? 0xff9825 : tip,
        0,
        0,
        -0.068,
        0.16,
        0.102,
        0.223,
        0.024,
      )
      .mesh(body, false)
    return { s, wing, foot }
  })
  if (!animal) {
    face.oval(0xf97d26, 0, -0.195, -0.557, 0.165, 0.073, 0.18, 0.024, 0.12)
    face.oval(gold, 0, -0.127, -0.608, 0.21, 0.089, 0.218, 0.022, 0.12)
    face.oval(0xfff799, 0.058, -0.069, -0.72, 0.04, 0.013, 0.034)
  } else {
    for (const s of [-1, 1])
      face.oval(cream, s * 0.076, -0.162, -0.525, 0.115, 0.096, 0.084, 0.012)
    face.oval(
      animal === 2 ? ink : pink,
      0,
      -0.114,
      -0.613,
      0.074,
      0.051,
      0.035,
      0.017,
    )
  }
  if (crown) {
    face.cyl(gold, 0, 0.49, 0, 0.356, 0.189, 0.027)
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3
      face.add(
        cone,
        gold,
        0.278 * Math.cos(angle),
        0.658,
        0.278 * Math.sin(angle),
        0.111,
        0.285,
        0.111,
        0.014,
      )
      face.oval(
        gold,
        0.278 * Math.cos(angle),
        0.784,
        0.278 * Math.sin(angle),
        0.047,
        0.047,
        0.047,
        0.012,
      )
    }
    face.oval(accent, 0, 0.496, -0.336, 0.092, 0.082, 0.073, 0.015)
  } else if (hat === 0) {
    face.oval(accent, 0, 0.268, 0.016, 0.565, 0.342, 0.551, 0.03)
    face.oval(accent, 0, 0.251, 0.473, 0.498, 0.055, 0.39, 0.027, -0.09)
    face.oval(ink, 0, 0.299, -0.514, 0.15, 0.065, 0.047)
    face.box(accent, 0, 0.247, -0.55, 0.298, 0.049, 0.033, 0.012)
    for (let i = -1; i <= 1; i++)
      face.oval(ink, i * 0.055, 0.248, -0.568, 0.011, 0.012, 0.01)
    face.oval(accent, 0, 0.6, 0.012, 0.065, 0.035, 0.064, 0.018)
  } else if (hat === 1) {
    face.cyl(accent, 0, 0.446, 0, 0.46, 0.264, 0.026)
    face.cyl(gold, 0, 0.385, 0, 0.468, 0.057)
    face.cyl(accent, 0, 0.292, 0, 0.665, 0.071, 0.025)
  } else if (hat === 2) {
    face.oval(accent, 0, 0.32, 0.007, 0.523, 0.406, 0.481, 0.028)
    face.cyl(accent, 0, 0.338, 0, 0.536, 0.137, 0.028)
    face.oval(white, 0, 0.794, 0, 0.132, 0.124, 0.129, 0.021)
    face.box(cream, 0, 0.338, -0.539, 0.145, 0.123, 0.018, 0.013)
  } else if (hat === 3) {
    face.oval(0x30295b, 0, 0.412, 0, 0.698, 0.23, 0.453, 0.028)
    face.oval(0x30295b, 0, 0.53, 0, 0.397, 0.275, 0.414, 0.026)
    face.oval(cream, 0, 0.529, -0.412, 0.122, 0.108, 0.044)
    face.box(cream, 0, 0.432, -0.451, 0.135, 0.063, 0.019)
    for (const s of [-1, 1])
      face.oval(ink, s * 0.05, 0.522, -0.453, 0.026, 0.04, 0.015)
  } else {
    face.add(
      ring,
      gold,
      0,
      0.639,
      0.015,
      0.356,
      0.356,
      0.278,
      0.019,
      Math.PI * 0.48,
    )
  }
  face.mesh(head)
  const blink = eyes.mesh(head, false)
  head.position.y = 1.38
  body.traverse((child) => (child.receiveShadow = false))
  const animate = (t: number, speed: number, air: number, emote: number) => {
    const step = Math.min(1, speed * 0.2)
    const lid = Math.abs(((t + index * 1.714) % 4.32) - 3)
    blink.scale.y = Math.min(1, 0.086 + lid * 10)
    const sin = Math.sin(t * 14),
      idle = Math.sin(t * 3 + index)
    const float = air > 0.07
    body.rotation.x = -step * 0.173 + Math.sin(t * 5) * 0.017
    body.rotation.z =
      emote === 2 ? Math.sin(t * 16) * 0.324 : sin * 0.055 * step
    body.rotation.y = emote === 4 ? t * 9 : 0
    body.position.y = emote === 3 ? Math.abs(Math.sin(t * 7)) * 0.415 : 0
    const stretch =
      (float ? 0.068 : 0) + Math.abs(sin) * step * 0.061 + idle * 0.015
    body.scale.set(1 - stretch * 0.62, 1 + stretch, 1 - stretch * 0.62)
    head.rotation.z = idle * 0.055 + sin * 0.075 * step
    head.rotation.y = Math.sin(t * 2) * 0.124
    for (const { s, wing, foot } of limbs) {
      wing.rotation.z =
        s *
        ((float ? 1.3 + Math.sin(t * 24) * 0.338 : 0.2 + idle * 0.061) +
          step * 0.23)
      wing.rotation.x = -s * Math.cos(t * 14) * step * 0.88
      if (emote === 1 && s === -1)
        wing.rotation.z = -2.374 + Math.sin(t * 19) * 0.36
      foot.position.set(
        s * 0.203,
        0.121 + Math.max(s * sin, 0) * step * 0.133,
        -s * Math.cos(t * 14) * step * 0.22,
      )
      foot.rotation.x = float ? -0.54 : s * sin * 0.256 * step
    }
  }
  animate(0, 0, 0, 0)
  return { group, animate, rightHand: limbs[1].wing }
}
