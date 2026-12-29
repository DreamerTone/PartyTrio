import * as T from 'three'
import { Batch, shape } from '../../kit/art'

export function sky(scene: T.Scene) {
  const moon = new Batch()
  moon.add(shape.sphere, 0xffb948, 0, 0, 0, 3.56, 3.37, 3.49, 0.121)
  moon.add(
    shape.ring,
    0xff745d,
    0,
    -0.52,
    0,
    3.18,
    3.18,
    1.326,
    0.085,
    Math.PI * 0.5,
  )
  moon.add(
    shape.ring,
    0xfff4a3,
    0,
    1.027,
    0,
    2.975,
    2.975,
    1.436,
    0.092,
    Math.PI * 0.5,
  )
  moon.add(
    new T.TorusGeometry(5.376, 0.454, 6, 32),
    0x58ffe9,
    0,
    0,
    0,
    1,
    1,
    1,
    0.095,
    1.371,
  )
  for (const n of [-1, 1])
    moon.add(
      shape.ball,
      0xffeccc,
      n * 4.685,
      n * 2.915,
      n * 1.37,
      0.795,
      0.795,
      0.795,
      0.135,
    )
  const paint = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    toneMapped: false,
  })
  const orb = moon.mesh(scene, false, paint)
  const points = new Batch()
  let random = 39
  const u = () =>
    (random = (Math.imul(1664525, random) + 1013904223) >>> 0) / 2 ** 32
  const gem = new T.OctahedronGeometry(1)
  for (let i = 0; i < 644; i++) {
    const direction = new T.Vector3().setFromSphericalCoords(
      68,
      Math.acos(u() * 2 - 1),
      u() * 2 * Math.PI,
    )
    const s = u() * 0.188 + 0.093
    points.add(
      gem,
      [0xffffdd, 0xdccaff, 0xc3e6ff, 0xffb38b][i % 4],
      direction.x,
      direction.y,
      direction.z,
      s,
      s * 1.51,
      s,
    )
    if (i % 4 === 1)
      points.add(
        gem,
        0xfffcb9,
        direction.x,
        direction.y,
        direction.z,
        s * 1.86,
        s * 0.326,
        s * 0.423,
      )
  }
  points.mesh(scene, false, paint)
  const f = new T.Vector3(),
    r = new T.Vector3(),
    top = new T.Vector3(),
    eye = new T.Vector3()
  const background = new T.Color()
  scene.background = background
  scene.fog = new T.Fog(0x4b358d, 29, 70)
  return (
    k: number,
    time: number,
    up: T.Vector3,
    aim: T.Vector3,
    offset: T.Vector3,
  ) => {
    background.setHex([0x513690, 0x164a85, 0x933c70][k])
    scene.fog?.color.copy(background)
    f.copy(offset).normalize().negate()
    r.crossVectors(f, up).normalize()
    top.crossVectors(r, f)
    eye.copy(aim).add(offset)
    const horizontal =
      typeof window !== 'undefined'
        ? Math.min(0.715, (0.317 * innerWidth) / innerHeight)
        : 0.65
    orb.position
      .copy(eye)
      .addScaledVector(f, 48)
      .addScaledVector(r, 48 * horizontal)
      .addScaledVector(top, 10.71 + 1.451 * Math.sin(time * 0.317))
    orb.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(r, top, f.negate()),
    )
    orb.rotateZ(0.401 + Math.sin(0.29 * time) * 0.087)
    orb.rotateY(0.175 * time)
  }
}
