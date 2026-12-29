import * as T from 'three'
import type { Profile } from './types'
import { drawPal } from './pals'

export const ink = 0x172c49
export const accents = [0xfa655a, 0x2acead, 0x6e9eff]
// Arenas keep their collision geometry. Print their palette directly, with
// one darker ink for vertical edges and no specular light or cast shadows.
export const toon = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
toon.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <color_vertex>',
    `
    #include <color_vertex>
    vec3 plane = normalMatrix * normal;
    #ifdef USE_INSTANCING
      plane = normalMatrix * mat3(instanceMatrix) * normal;
    #endif
    if (normalize(plane).z < .58) vColor.rgb *= vec3(.76,.79,.9);
    vColor.rgb = mix(vColor.rgb, vec3(1.,.81,.51), .027);
  `,
  )
}

export function light(scene: T.Scene, renderer: T.WebGLRenderer) {
  scene.background = new T.Color(0xffd292)
  // Several stage effects position scenery relative to their sun.
  const sun = new T.DirectionalLight(0xffedc8, 1.9)
  sun.position.set(-24, 29, 13)
  scene.add(sun, new T.HemisphereLight(0xdff2ff, 0xf2b27a, 1.15))
  renderer.shadowMap.enabled = false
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

// Headless scene measurements still instantiate the complete sprite and
// count its draw call. Pixel data is only needed in a browser.
export function spriteSheet(size: number) {
  const material = new T.SpriteMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
  })
  const canvas = globalThis.document?.createElement?.('canvas')
  if (!canvas) return { material }
  canvas.width = canvas.height = size
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  material.map = texture
  return { material, texture, c: canvas.getContext('2d')! }
}

// A flat animated cutout, plus a shoulder joint used by grapples, tools
// and carried items. Only the ink changes when the character turns.
export function critter(profile: Profile, index: number, crown: boolean) {
  const group = new T.Group(),
    body = new T.Group(),
    rightHand = new T.Group()
  group.add(body)
  body.add(rightHand)
  rightHand.position.set(0.55, 0.79, 0)
  const { material, texture, c } = spriteSheet(256)
  const art = new T.Sprite(material)
  art.center.set(0.5, 0.025)
  art.scale.setScalar(2.5)
  group.add(art)
  const foot = new Batch()
  foot.cyl(0x263855, 0, 0.035, 0, 0.52, 0.025)
  const shadow = foot.mesh(group, false)
  const cue = new Batch()
  cue.add(
    shape.ring,
    0xffde4e,
    0,
    0.06,
    0,
    0.706,
    0.706,
    0.24,
    0.035,
    Math.PI / 2,
  )
  cue.add(
    shape.prism,
    0xfff5ac,
    0,
    0.07,
    -1,
    0.28,
    0.056,
    0.34,
    0.034,
    0,
    Math.PI,
  )
  const marker = cue.mesh(group, false)
  let last = ''
  const animate = (
    t: number,
    speed: number,
    air: number,
    emote: number,
    yaw = 0,
    local = false,
  ) => {
    rightHand.rotation.x = 0
    rightHand.rotation.z = 0.21
    marker.visible = local
    shadow.visible = !air
    const facing = Math.round(-4 * Math.sin(group.rotation.y - yaw)) / 4
    const frame = [Math.floor(t * 18), speed > 0.2, air, emote, facing].join()
    if (last === frame || !c || !texture) return
    last = frame
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, 256, 256)
    c.setTransform(2.15, 0, 0, 2.15, 128, 249)
    drawPal(c, profile, index, crown, t, speed > 0.2, !!air, emote, facing)
    texture.needsUpdate = true
  }
  return { group, animate, rightHand, marker, shadow, art }
}
