import * as T from 'three'
import { Batch, ink, toon } from '../../kit/art'
import { clamp } from '../../kit/rules'
import type { State } from '../../kit/types'
import { villagers, cattle, bullfrog } from './life-models'
import { floor, plant, radius, tints } from './sphere'
import { delta, index, pos, type Planet } from './rules'

const sides = [-1, 1]
const lanes = [-0.59, 0, 0.59, -0.91, 0.91, -0.302, 0.302]
const unit = (x: number) => clamp(x, 0, 1)
const points = Array.from({ length: 216 }, (_, i) => pos(i))

export function life(scene: T.Scene) {
  const meshes: T.InstancedMesh[] = []
  const joint = new T.Object3D(),
    color = new T.Color()
  // Like kit/Copies, but every joint inherits the parent tangent frame,
  // including the tilt around the globe and the animal's squash and stretch.
  function part(b: Batch, capacity: number, material: T.Material = toon) {
    const mesh = new T.InstancedMesh(
      b.mesh(new T.Group(), false).geometry,
      material,
      capacity,
    )
    mesh.frustumCulled = false
    mesh.receiveShadow = material === toon
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    meshes.push(mesh)
    scene.add(mesh)
    return (
      frame: T.Matrix4,
      x = 0,
      y = 0,
      z = 0,
      pitch = 0,
      yaw = 0,
      roll = 0,
      width = 1,
      height = width,
      depth = width,
      tint?: number,
    ) => {
      if (mesh.count >= capacity) return
      joint.rotation.set(pitch, yaw, roll, 'YXZ')
      joint.position.set(x, y, z)
      joint.scale.set(width, height, depth)
      joint.updateMatrix()
      if (tint != null) mesh.setColorAt(mesh.count, color.setHex(tint))
      mesh.setMatrixAt(mesh.count++, joint.matrix.premultiply(frame))
    }
  }

  const v = villagers(),
    c = cattle(),
    f = bullfrog()
  const hood = part(v.hood, 21),
    face = part(v.face, 21)
  const foot = part(v.boot, 42),
    hand = part(v.mitten, 42)
  const tools = {
    build: part(v.build, 21),
    farm: part(v.farm, 21),
    raid: part(v.raid, 21),
  }
  const cow = part(c.body, 24),
    head = part(c.head, 24),
    tail = part(c.tail, 24)
  const frog = part(f.body, 9),
    eye = part(f.eye, 18),
    tongue = part(f.tongue, 9)
  const arm = part(f.arm, 18),
    leg = part(f.leg, 18)
  const shadow = part(
    new Batch().add(
      new T.CircleGeometry(1, 12),
      ink,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      -Math.PI / 2,
    ),
    54,
    new T.MeshBasicMaterial({
      color: ink,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  )
  const size = new T.Vector3()

  function walk(d: Planet, time: number) {
    d.tribes.forEach((tribe, n) => {
      tribe.people.forEach((p, i) => {
        const goal = points[p.to]
        const dx = delta(goal.x - p.x),
          dz = goal.z - p.z
        const dist = Math.hypot(dx, dz),
          stride = unit(dist * 5)
        // Keep foot traffic on the south side, clear of the cottages.
        const x = p.x + lanes[i],
          z = p.z + (i < 3 ? 0.729 : 0.963)
        const h = floor(d.tiles[index({ x, z })])
        const phase = i * 4.61 + n,
          step = time * 13 + phase
        const sway = Math.sin(step) * stride
        const swing =
          p.job === 'roam' ? 0 : unit(1 - dist) * Math.sin(time * 17 + phase)
        const yaw =
          dist > 0.02
            ? Math.atan2(dx, dz)
            : Math.sin(time * 1.48 + phase) * 0.48
        const k = 1 - (i % 3) * 0.06
        const frame = plant(x, z, h, yaw).matrix.scale(size.setScalar(k))
        shadow(frame, 0, 0.009, 0, 0, 0, 0, 0.293, 1, 0.216)
        const bounce =
          0.043 * Math.abs(sway) + 0.013 * Math.sin(4 * time + phase)
        // Look up at the cloud. Pivot around the waist to keep boots planted.
        const lean = -0.374 + 0.11 * stride + 0.121 * swing
        const tilt = -0.329 * Math.sin(lean)
        hood(frame, 0, bounce, tilt, lean, 0, sway * 0.067, 1, 1, 1, tints[n])
        face(frame, 0, bounce, tilt, lean, 0, sway * 0.067)
        for (const side of sides) {
          foot(
            frame,
            side * 0.104,
            Math.max(0, side * Math.cos(step)) * stride * 0.108,
            side * sway * 0.135,
          )
          const tool = side > 0 && p.job !== 'roam' && tools[p.job]
          const hx = side * (tool ? 0.263 : 0.207)
          const hy = 0.251 + bounce + (tool ? 0.072 - 0.073 * swing : 0)
          const hz = tool
            ? 0.101 + 0.038 * sway + swing * 0.063
            : 0.042 - side * sway * 0.121
          hand(frame, hx, hy, hz)
          if (tool) tool(frame, hx, hy, hz, 0.248 + swing * 0.735, 0, -0.328)
        }
      })
    })
  }

  function graze(d: Planet, time: number) {
    d.tiles.forEach((tile, i) => {
      if (!tile.cow) return
      const point = points[i]
      const home = d.tribes.some((t) => t.home === i)
      const age = d.drops.find((a) => a.at === i && a.power === 2)?.age ?? 30
      const eaten = d.frogs.find((a) => a.to === i)?.age ?? 0
      const twins = tile.cow === 2
      for (let j = 0; j < tile.cow; j++) {
        const phase = i * 2.3 + j * 0.7
        const sizeAtPole = Math.min(1, 1.37 * Math.cos(point.z / radius))
        const k =
          (twins ? 0.734 : 0.947) *
          sizeAtPole *
          (1 - 0.86 * unit((eaten - 23) / 6))
        const x = point.x - (home && twins && j === 0 ? 0.372 : 0.538)
        const z =
          point.z + (twins ? (j ? 0.292 : -0.624) : home ? 0.058 : -0.193)
        const panic = tile.fire ? Math.abs(Math.sin(15 * time)) : 0
        const drop = 1.995 * unit(1 - (age - j * 2) / 11) ** 2 + 0.194 * panic
        const bounce = unit(1 - Math.abs(age - j * 2 - 11) / 3)
        const yaw = -0.28 + 0.38 * Math.sin(phase + 0.676 * time)
        const frame = plant(x, z, floor(tile), yaw).matrix.scale(
          size.setScalar(k),
        )
        shadow(frame, 0, 0.009, 0, 0, 0, 0, 0.352, 1, 0.533)
        const breath = Math.sin(time * 3 + phase) * 0.026
        const height = 1 + breath - 0.243 * bounce
        const dip = unit(1.32 * Math.sin(2.109 * time + phase))
        cow(frame, 0, drop, 0, 0, 0, 0, 1, height, 1)
        tail(
          frame,
          0,
          drop + 0.501 * height,
          -0.446,
          0,
          0,
          Math.sin(time * 5 + phase) * 0.908,
        )
        head(
          frame,
          0,
          drop + 0.492 * height,
          0.287,
          0.819 * dip - 0.339 - panic * 0.49,
          Math.sin(time * 1.83 + phase) * 0.239,
          0.092 * Math.cos(time * 4 + phase),
        )
      }
    })
  }

  let facing = 0,
    lastTime = 0
  function leap(d: Planet, time: number, view: number) {
    // Turn toward the viewer smoothly, including across the camera yaw seam.
    const turn = view - facing
    const rate = d.frogs.length
      ? 1 - Math.exp(-5 * Math.max(0, time - lastTime))
      : 1
    facing += rate * Math.atan2(Math.sin(turn), Math.cos(turn))
    lastTime = time
    for (const { from, to, age } of d.frogs) {
      const start = points[from],
        end = points[to],
        arrival = from === to
      const u = unit((age - 4) / 17)
      const lift = arrival ? unit(1 - age / 13) : 4 * u * (1 - u)
      const squash = arrival
        ? unit(1 - Math.abs(age - 14) / 4)
        : Math.max(unit(1 - age / 4), unit(1 - Math.abs(age - 22) / 4))
      const lunge = unit(1 - Math.abs(age - 24) / 6)
      const dx = delta(end.x - start.x)
      const offset = (i: number) => (d.tiles[i].house != null ? 1 : 0)
      const avoid = (1 - u) * offset(from) + u * offset(to)
      const x = start.x + dx * u + 0.571 * avoid
      const z = start.z + (end.z - start.z) * u + 0.516 + 0.188 * avoid
      const h = floor(d.tiles[index({ x, z })])
      const yaw = facing + dx * 0.261 * lift + 0.142 * Math.sin(3 * time)
      const jump = arrival ? 3.115 * lift * (2 - lift) : 1.979 * lift
      const stretch =
        lift * 0.217 - squash * 0.307 + 0.027 * Math.sin(time * 11)
      const k = Math.min(1, 1.31 * Math.cos(z / radius))
      const frame = plant(x, z, h, yaw).matrix.scale(size.setScalar(k))
      const shade = 1 - lift * 0.416
      shadow(frame, 0, 0.014, 0, 0, 0, 0, shade * 0.944, 1, shade * 0.736)
      frame.scale(
        size.set(1 - stretch * 0.569, 1 + stretch, 1 - stretch * 0.405),
      )
      const y = jump / (k * (1 + stretch))
      frog(frame, 0, y + 0.02, 0.164, -0.241)
      // Retract at the bite, just before the rules remove the meal.
      tongue(
        frame,
        0,
        y + 0.804,
        0.68,
        lunge * 0.782 - 0.241,
        0,
        0,
        1,
        1,
        0.173 + lunge * 0.772,
      )
      for (const side of sides) {
        const blink = 1 - squash ** 3 * 0.873
        eye(
          frame,
          side * 0.405,
          y + 1.265 + side * 0.061 * lift,
          0.099,
          -0.4,
          -side * 0.15 + Math.sin(time * 6) * 0.119,
          0,
          1,
          blink,
          1,
        )
        arm(
          frame,
          side * 0.428,
          y + 0.554,
          0.516,
          -1.19 * lift,
          side * 0.186,
          side * 0.26,
        )
        leg(frame, side * 0.72, y + 0.482, -0.213, 1.321 * lift, side * 0.743)
      }
    }
  }

  return (s: State, t: number, yaw = 0) => {
    const d = s.data as Planet
    for (const mesh of meshes) mesh.count = 0
    walk(d, t)
    graze(d, t)
    leap(d, t, yaw)
    for (const mesh of meshes) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    }
  }
}
