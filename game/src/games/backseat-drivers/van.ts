import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import type { Match } from './rules'

const coral = 0xff4745,
  butter = 0xffbd12,
  cream = 0xfffada,
  blue = 0x13dad1,
  pink = 0xff6993
const sides = [-1, 1]
function loads() {
  const cake = new Batch()
  for (let j = 0; j < 3; j++) {
    const r = 0.61 - j * 0.148,
      y = j * 0.36
    cake.cyl(j === 1 ? pink : cream, 0, y + 0.18, 0, r, 0.37, 0.024)
    cake.cyl(j === 1 ? cream : pink, 0, y + 0.34, 0, r + 0.018, 0.086, 0.019)
    for (let a = 0; a < 10; a++) {
      const theta = 0.2 * Math.PI * a
      cake.add(
        shape.ball,
        j === 1 ? cream : pink,
        r * Math.cos(theta),
        y + 0.305,
        r * Math.sin(theta),
        0.07,
        0.115,
        0.073,
      )
    }
  }
  for (const s of sides) {
    cake.oval(
      coral,
      s * 0.087,
      1.21,
      0,
      0.14,
      0.21,
      0.111,
      0.02,
      0,
      0,
      -s * 0.46,
    )
    cake.oval(0xffffff, s * 0.12, 1.28, 0.099, 0.039, 0.054, 0.019)
  }
  const goat = new Batch()
  goat.oval(cream, 0, 0.45, 0, 0.55, 0.4, 0.42, 0.028)
  goat.cyl(coral, 0, 0.69, 0, 0.35, 0.14, 0.022)
  goat.oval(butter, 0, 0.6, 0.42, 0.107, 0.122, 0.13, 0.021)
  goat.oval(cream, 0, 0.98, 0, 0.5, 0.45, 0.452, 0.037)
  goat.oval(0xffb095, 0, 0.86, 0.36, 0.37, 0.203, 0.185, 0.022)
  goat.add(
    shape.cone,
    cream,
    0,
    0.59,
    0.435,
    0.14,
    0.41,
    0.127,
    0.018,
    0,
    0,
    Math.PI,
  )
  for (const s of sides) {
    goat.oval(0x91432b, s * 0.22, 0.12, 0.22, 0.122, 0.12, 0.137, 0.023)
    goat.oval(0xffffff, s * 0.218, 1.125, 0.38, 0.132, 0.151, 0.083, 0.018)
    goat.oval(ink, s * 0.218, 1.107, 0.452, 0.076, 0.086, 0.035)
    goat.oval(ink, s * 0.113, 0.868, 0.528, 0.049, 0.037, 0.025)
    goat.oval(
      cream,
      s * 0.54,
      1.09,
      0,
      0.237,
      0.12,
      0.15,
      0.022,
      0,
      0,
      s * 0.31,
    )
    goat.oval(
      pink,
      s * 0.581,
      1.08,
      0.094,
      0.144,
      0.071,
      0.057,
      0,
      0,
      0,
      s * 0.31,
    )
    goat.add(
      shape.cone,
      0xaa6040,
      s * 0.25,
      1.44,
      -0.01,
      0.133,
      0.58,
      0.146,
      0.022,
      -0.25,
      0,
      -s * 0.24,
    )
  }
  const fizz = new Batch()
  fizz.box(0xc23471, 0, 0.31, 0, 1.55, 0.62, 0.91, 0.038)
  fizz.box(pink, 0, 0.567, 0, 1.6, 0.15, 0.97, 0.032)
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.462
    fizz.cyl([blue, coral, butter][j + 1], x, 0.833, 0, 0.203, 0.69, 0.026)
    fizz.oval(cream, x, 0.926, 0.192, 0.104, 0.134, 0.039, 0.012, 0, 0, -0.43)
    fizz.cyl(cream, x, 1.18, 0, 0.111, 0.23, 0.019)
    fizz.cyl(ink, x, 1.293, 0, 0.132, 0.067)
    fizz.oval(butter, x, 0.319, 0.47, 0.129, 0.138, 0.039, 0.016)
  }
  return [cake, goat, fizz]
}
function pickup() {
  const b = new Batch()
  b.box(ink, 0, 0.44, 0, 2.1, 0.28, 4.21, 0.043)
  b.box(blue, 0, 0.712, 0, 2.39, 0.57, 4.46, 0.046)
  b.box(cream, 0, 0.62, 0, 2.44, 0.137, 4.49, 0.019)
  b.box(ink, 0, 0.992, -0.124, 2.09, 0.09, 2.18, 0.017)
  b.box(blue, 0, 1.069, -1.72, 2.32, 0.286, 1.07, 0.04)
  b.box(0x96f2ff, 0, 1.404, -1.332, 2.23, 0.614, 0.104, 0.029, -0.221)
  b.box(butter, 0, 1.704, -1.266, 2.32, 0.111, 0.142, 0.024)
  b.box(coral, 0, 1.104, 1.56, 1.93, 0.203, 1.274, 0.037)
  b.box(butter, 0, 1.13, 2.133, 2.36, 0.347, 0.211, 0.032)
  b.box(ink, 0, 0.748, 2.248, 1.08, 0.407, 0.123, 0.025)
  b.box(cream, 0, 0.755, 2.32, 0.916, 0.279, 0.049)
  for (const x of [-0.25, 0, 0.25])
    b.box(coral, x, 0.75, 2.349, 0.12, 0.19, 0.025, 0, 0, 0, -0.45)
  for (const s of sides) {
    b.box(blue, s * 1.13, 1.024, 0.349, 0.188, 0.29, 3.43, 0.024)
    b.box(butter, s * 1.133, 1.172, 0.276, 0.246, 0.12, 3.122, 0.029)
    b.box(ink, s * 1.22, 1.368, -1.231, 0.36, 0.117, 0.11, 0.017)
    b.oval(blue, s * 1.445, 1.402, -1.231, 0.21, 0.178, 0.156, 0.026)
    b.oval(cream, s * 1.462, 1.41, -1.112, 0.129, 0.111, 0.052)
    b.box(cream, s * 0.707, 0.971, -2.26, 0.52, 0.3, 0.08, 0.034)
    b.box(coral, s * 0.92, 0.854, 2.26, 0.353, 0.38, 0.139, 0.042)
    b.box(0xffafa5, s * 0.92, 0.94, 2.339, 0.244, 0.083, 0.018)
    b.box(0x005fa9, s * 0.57, 1.147, -0.12, 0.815, 0.47, 0.124, 0.032)
    b.cyl(ink, s * 0.81, 0.491, 2.28, 0.213, 0.349, 0.021, Math.PI / 2)
    b.cyl(0xa5bace, s * 0.81, 0.491, 2.397, 0.238, 0.113, 0.019, Math.PI / 2)
    b.cyl(ink, s * 0.81, 0.491, 2.46, 0.164, 0.028, 0, Math.PI / 2)
    b.box(0x55c4e9, s * 1.04, 1.39, 1.538, 0.112, 0.613, 0.14, 0.02)
    b.box(cream, s * 1.04, 1.674, 1.54, 0.127, 0.156, 1.264, 0.026)
  }
  b.add(shape.ring, ink, -0.54, 1.352, -1.02, 0.247, 0.247, 0.23, 0, -0.51)
  b.box(0x0584ae, 0, 1.088, 0.45, 1.16, 0.134, 0.85, 0.023)
  b.cyl(butter, 0.944, 1.363, 0.541, 0.181, 0.538, 0.027)
  return b
}
export function decorate(van: T.Group) {
  pickup().mesh(van)
  const cargo = loads().map((b) => b.mesh(van))
  const tire = new Batch().cyl(ink, 0, 0, 0, 0.502, 0.38, 0.03, 0, Math.PI / 2)
  for (const s of sides) {
    tire.cyl(cream, s * 0.198, 0, 0, 0.326, 0.033, 0, 0, Math.PI / 2)
    tire.cyl(butter, s * 0.225, 0, 0, 0.172, 0.049, 0.016, 0, Math.PI / 2)
  }
  for (let j = 0; j < 10; j++)
    tire
      .setFrame(0, 0, 0, 0, j * Math.PI * 0.2)
      .box(0x393454, 0, 0.485, 0, 0.35, 0.069, 0.144)
  const wheels = sides.flatMap((s) =>
    sides.map((q) => ({ s, q, mesh: tire.mesh(van) })),
  )
  const flame = new Batch(),
    horn = new Batch()
  for (const s of sides) {
    flame.oval(coral, s * 0.81, 0.48, 2.96, 0.225, 0.225, 0.737, 0.023)
    flame.oval(butter, s * 0.81, 0.48, 3.4, 0.154, 0.154, 0.712)
    flame.oval(cream, s * 0.81, 0.48, 3.86, 0.077, 0.077, 0.52)
    for (let j = 0; j < 3; j++)
      horn.box(
        butter,
        s * (1.61 + j * 0.2),
        1.7,
        -1.297 - 0.61 * j,
        0.138,
        0.6,
        0.15,
        0.03,
        0,
        0,
        s * (-0.61 + 0.6 * j),
      )
  }
  const exhaust = flame.mesh(van, false),
    blast = horn.mesh(van, false)
  const beam = new Batch()
    .box(ink, 0, 0, 0.5, 0.122, 0.122, 1, 0.021)
    .box(0xffd441, 0, 0.034, 0.5, 0.14, 0.086, 0.987)
    .mesh(van)
  const claw = new Batch().cyl(butter, 0, 0, 0, 0.24, 0.23, 0.028)
  for (const s of sides)
    claw.box(
      coral,
      s * 0.185,
      -0.166,
      0,
      0.134,
      0.432,
      0.165,
      0.028,
      0,
      0,
      s * 0.44,
    )
  const fingers = claw.mesh(van)
  const origin = new T.Vector3(0.944, 1.63, 0.541),
    end = new T.Vector3(),
    forward = new T.Vector3(0, 0, 1)
  return (t: number, d: Match, big: boolean) => {
    for (const { s, q, mesh } of wheels) {
      const scale = big ? 1.37 : 1
      mesh.position.set(s * (big ? 1.34 : 1.148), 0.52 * scale, q * 1.418)
      mesh.rotation.set(
        -d.progress / (0.52 * scale),
        q < 0 ? -0.26 * d.steering : 0,
        0,
        'YXZ',
      )
      mesh.scale.setScalar(scale)
    }
    for (const [i, m] of cargo.entries()) m.visible = i === d.cargo
    const load = cargo[d.cargo]
    load.position.set(0, 1.21, 1.577)
    load.rotation.y = d.cargo === 1 ? Math.sin(t * 3) * 0.34 : 0
    load.rotation.z =
      (d.sway * 0.24 + d.hit * 0.16) * Math.sin(t * 15) + d.steering * 0.09
    load.scale.y = 1 + Math.sin(t * 12) * (0.014 + 0.087 * d.hit)
    exhaust.visible = d.boost > 0 && d.speed > 5
    exhaust.scale.z = 1 + 0.065 * Math.sin(62 * t)
    blast.visible = d.horn > 0
    blast.scale.setScalar(1 + 0.156 * Math.sin(t * 28))
    const target = d.objects[d.armTarget],
      reach = Math.sin((Math.PI * d.grab) / 0.65)
    if (target) {
      end.set(target.x, 1.9, target.z)
      van.worldToLocal(end)
    } else end.set(1.8, 2.1, -4)
    end.y += 1.84 * (1 - reach)
    end.lerp(origin, 1 - reach)
    end.y += 0.523
    fingers.position.copy(end)
    beam.position.copy(origin)
    end.sub(origin)
    beam.scale.z = end.length()
    beam.quaternion.setFromUnitVectors(forward, end.normalize())
  }
}
