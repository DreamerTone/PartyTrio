import * as T from 'three'
import { Batch, ink } from '../../kit/art'
import type { Match } from './rules'
export function night(scene: T.Scene) {
  // Carpet lamp. A tiny sleeping sun inlaid at floor level so you can
  // stand right on top of it when the rest of the room goes dark.
  const face = new Batch()
  face.cyl(ink, 0, 0.05, 0, 1.53, 0.02)
  face.cyl(0xff9833, 0, 0.066, 0, 1.44, 0.016)
  face.cyl(0xffe060, 0, 0.079, 0, 1.184, 0.013)
  for (const side of [-1, 1]) {
    for (const k of [-1, 1])
      face.box(
        ink,
        side * 0.48 + 0.122 * k,
        0.095,
        -0.121,
        0.313,
        0.018,
        0.076,
        0,
        0,
        -k * 0.403,
      )
    face.cyl(0xff8869, side * 0.784, 0.094, 0.115, 0.134, 0.02)
  }
  face.cyl(ink, 0, 0.098, 0.321, 0.149, 0.022)
  face.mesh(scene, false)
  const bright = new T.MeshBasicMaterial({ color: 0xffd748, toneMapped: false })
  const edge = new T.Mesh(new T.RingGeometry(0.99, 1, 100), bright)
  const veil = new T.Mesh(
    new T.RingGeometry(1, 21, 100),
    new T.MeshBasicMaterial({
      color: 0x170d42,
      toneMapped: false,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  )
  for (const mesh of [edge, veil]) {
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.065
    scene.add(mesh)
  }
  const rim = new T.Mesh(
    new T.CylinderGeometry(1, 1, 1, 100, 1, true),
    new T.MeshBasicMaterial({
      color: 0x915be7,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    }),
  )
  rim.material.forceSinglePass = true
  scene.add(rim)
  const halo = new Batch()
  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * i) / 16
    halo.box(
      i % 2 ? 0xfff8cb : 0xffc35a,
      Math.sin(a) * 1.64,
      0.066,
      Math.cos(a) * 1.64,
      0.053,
      0.058,
      0.172,
      0.012,
      0,
      a,
    )
  }
  const beams = halo.mesh(scene, false)
  return (t: number, d: Match) => {
    veil.visible = edge.visible = rim.visible = d.dark
    beams.rotation.y = t * 0.22
    if (!d.dark) return
    const border = edge.geometry.attributes.position
    for (let i = 0; i <= 100; i++) {
      const a = (i * Math.PI) / 50
      for (let j = 0; j < 2; j++) {
        const r = d.radius - (j ? 0 : 0.128)
        border.setXYZ(i + j * 101, r * Math.cos(a), r * Math.sin(a), 0)
      }
    }
    border.needsUpdate = true
    edge.frustumCulled = false
    const geo = veil.geometry
    for (let i = 0; i <= 100; i++) {
      const a = (i * Math.PI) / 50
      geo.attributes.position.setXYZ(
        i,
        d.radius * Math.cos(a),
        d.radius * Math.sin(a),
        0,
      )
    }
    geo.attributes.position.needsUpdate = true
    rim.position.y = 0.323
    rim.scale.set(d.radius, 0.53, d.radius)
    bright.color.setHex(Math.sin(t * 9) > 0 ? 0xff9e23 : 0xffe055)
  }
}
