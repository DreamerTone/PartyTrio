import * as T from 'three'
import { light, critter, accents } from './art'
import { board } from './board'
import { create, slug, type Rules } from './rules'
import { profile, el } from './menu'
import type { Controls } from './controls'
import type { Player, State, Input } from './types'
export interface View {
  update(
    t: number,
    s: State,
    me: Player,
    device: Controls['device'],
    yaw: number,
  ): [string, string, string, string]
  sample?(input: Input, held: boolean, dt: number, yaw: number): void
  dispose?(): void
  // Optional live picture-in-picture. Measure both passes against the same phone budget.
  feed?(): { camera: T.Camera; rect: DOMRect } | undefined
  // A curved world supplies its own horizon and inverse surface coordinates.
  up?: T.Vector3
  onMap?(v: T.Vector3): T.Vector3
  jump?: string
  studio?: boolean
  closeup?: boolean
  forward?: boolean
  fixedAxes?: boolean
  // A shared vehicle can seat avatars on a single animated chassis.
  vehicle?: T.Vector3
  ride?(s: State, me: Player, input: Input, dt: number, actors: T.Group[]): void
  camera?(
    aim: T.Vector3,
    offset: T.Vector3,
    yaw: number,
    pitch: number,
    focus: number,
  ): void
  observe?(s: State, me: Player): string | undefined
  eyeFloor?: number
  hideTags?: boolean
  tagArea?(x: number, y: number): boolean
  hands?(anchors: T.Object3D[]): void
  arrange?(s: State, me: Player, positions: T.Vector3[]): void
  visible?(s: State, p: Player, me: Player): boolean
  constrain?(pos: T.Vector3, s: State): void
  fact(p: Player, state?: State): string
}
type Mod = { make: (scene: T.Scene) => View; rules: Rules }
const views = import.meta.glob<Mod>('../games/*/view.ts')
const canvas = el('world') as HTMLCanvasElement
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
})
const camera = new T.PerspectiveCamera(54, 1, 0.08, 190)
const scene = new T.Scene()
light(scene, renderer)
const boardUpdate = board(scene)
const demo = create()
const actors = new T.Group()
scene.add(actors)
const aim = new T.Vector3(),
  cam = new T.Vector3(),
  v = new T.Vector3()
const avatars = new Map<
  string,
  ReturnType<typeof critter> & { key: string; tag: HTMLElement }
>()
let game = '',
  arena = scene,
  focused = 0
let view: View | undefined
let mod: Mod | undefined
function dispose(obj: T.Object3D) {
  obj.traverse((mesh) => {
    if (mesh instanceof T.Mesh) {
      if (mesh instanceof T.InstancedMesh) mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
    }
  })
  obj.removeFromParent()
}
export async function swap(name: string) {
  game = name
  view?.dispose?.()
  view = undefined
  mod = undefined
  actors.removeFromParent()
  if (arena !== scene) dispose(arena)
  arena = scene
  if (name) {
    const next = await views['../games/' + slug(name) + '/view.ts']()
    if (game !== name) return
    mod = next
    arena = new T.Scene()
    light(arena, renderer)
    view = mod.make(arena)
  }
  arena.add(actors)
}
export function activity() {
  return { view, rules: mod?.rules }
}
const resize = () => {
  renderer.setPixelRatio(
    Math.min(
      1.5,
      devicePixelRatio,
      Math.sqrt(1850000 / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
function actor(id: string, p: typeof profile, n: number, crown: boolean) {
  const key = p.animal + ':' + p.hat + ':' + crown
  let a = avatars.get(id)
  if (a && a.key === key) return a
  if (a) {
    dispose(a.group)
    a.tag.remove()
  }
  const tag = document.createElement('div')
  tag.className = 'tag'
  tag.hidden = true
  tag.style.background =
    '#' +
    new T.Color(accents[n]).lerp(new T.Color(0x100023), 0.79).getHexString()
  el('labels').append(tag)
  a = { ...critter(p, n, crown), key, tag }
  actors.add(a.group)
  avatars.set(id, a)
  return a
}
export function clear() {
  avatars.forEach((a) => {
    dispose(a.group)
    a.tag.remove()
  })
  avatars.clear()
  camera.clearViewOffset()
  camera.fov = 54
  camera.updateProjectionMatrix()
}
export function preview(t: number) {
  camera.up.set(0, 1, 0)
  const a = actor('preview', profile, 0, false)
  a.group.position.set(-4, 0, 12)
  a.group.rotation.y = Math.PI - 0.31 + Math.sin(t * 0.85) * 0.21
  a.animate(t, 0, 0, t % 9 > 7.9 ? 1 : 0)
  const portrait = innerHeight > innerWidth
  camera.position.set(-4, 1.28, portrait ? 18.8 : 15.95)
  camera.fov = portrait ? 48 : 43
  camera.lookAt(-4, 1.09, 12)
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    portrait ? 0 : -Math.min(innerWidth * 0.23, innerHeight * 0.39),
    portrait ? innerHeight * 0.253 : 0,
    innerWidth,
    innerHeight,
  )
  boardUpdate(t, demo)
  renderer.render(scene, camera)
}
export const stats = () => ({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
})
export function play(
  s: State,
  me: Player,
  i: Input,
  c: Controls,
  t: number,
  dt: number,
) {
  // The door vote reaches peers one snapshot before the worker loads the
  // game. Keep the current frame until the arena has its own roster.
  if (s.game && (!view || (s.phase === 'warm' && !s.data.started))) return
  const watching = view?.observe?.(s, me)
  const blend = 1 - Math.exp(-19 * dt)
  if (!game) boardUpdate(t, s)
  s.players.forEach((p, n) => {
    const a = actor(p.id, p.profile, n, s.leader === p.id)
    const pos = a.group.position,
      local = p === me,
      loaded = s.loaded === p.id
    a.group.visible = !loaded && (view?.visible?.(s, p, me) ?? true)
    if (view?.ride) {
      a.animate(t, 0, 0, p.emote)
      return
    }
    a.group.scale.setScalar(1)
    a.group.rotation.x = a.group.rotation.z = 0
    const m = Math.hypot(p.vx, p.vz)
    // Local movement starts between packets and converges to the host.
    if (!watching && local && !loaded && p.cool < 1.1) {
      pos.x += i.x * 6 * dt
      pos.z += i.z * 6 * dt
    }
    v.set(p.x, p.y, p.z)
    if (pos.distanceTo(v) > 3) pos.copy(v)
    else pos.lerp(v, local ? blend : 1 - Math.exp(-13 * dt))
    view?.constrain?.(pos, s)
    const turn = p.angle - a.group.rotation.y
    a.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
    a.animate(t, m, p.ground ? 0 : 1, p.emote)
  })
  view?.ride?.(
    s,
    me,
    i,
    dt,
    s.players.map((p) => avatars.get(p.id)!.group),
  )
  view?.arrange?.(
    s,
    me,
    s.players.map((p) => avatars.get(p.id)!.group.position),
  )
  view?.hands?.(s.players.map((p) => avatars.get(p.id)!.rightHand))
  const hud = view?.update(t, s, me, c.device, c.yaw)
  const pos = avatars.get(me.id)!.group.position
  focused +=
    ((s.focusTime > 0 && s.focus ? 1 : 0) - focused) * (1 - Math.exp(-9 * dt))
  aim.copy((watching && avatars.get(watching)?.group.position) || pos)
  if (view?.eyeFloor !== undefined) aim.y = Math.max(aim.y, view.eyeFloor)
  aim.y += view?.studio ? 2.01 : 1.14
  if (s.focus)
    aim.lerp(
      v.set(s.focus.x, s.focus.y, s.focus.z),
      focused *
        (s.game && !view?.closeup
          ? Math.min(0.35, 1.25 / Math.max(1, aim.distanceTo(v)))
          : 1),
    )
  const r =
    (s.game ? focused * 3 : 0) +
    (innerWidth > innerHeight ? (s.game ? 8.4 : 5.65) : 7.6)
  cam.set(
    Math.sin(c.yaw) *
      Math.cos(c.pitch + (s.game && !view?.studio ? 0.25 : 0)) *
      r,
    Math.sin(c.pitch + (s.game && !view?.studio ? 0.25 : 0)) * r,
    Math.cos(c.yaw) *
      Math.cos(c.pitch + (s.game && !view?.studio ? 0.25 : 0)) *
      r,
  )
  if (s.focus) cam.lerp(v.set(6, 3.2, 6), focused * (s.game ? 0.14 : 1))
  if (view?.closeup && focused > 0) {
    // A short shared cut to the opening lid, facing away from the dock edge.
    cam.lerp(v.set(1.35, 2.65, 4.7), focused)
    aim.y += focused * 0.64
  }
  view?.camera?.(aim, cam, c.yaw, c.pitch, focused)
  camera.position.copy(aim).add(cam)
  camera.userData.reach = cam.length()
  camera.up.set(0, 1, 0)
  if (view?.up) camera.up.copy(view.up)
  camera.lookAt(aim)
  camera.updateMatrixWorld()
  const tags: T.Vector3[] = []
  for (const p of s.players) {
    const { group, tag } = avatars.get(p.id)!
    v.copy(group.position)
    v.y += 2.6
    v.project(camera)
    tag.hidden =
      Boolean(
        view?.hideTags || view?.studio || (view?.closeup && focused > 0.3),
      ) ||
      (view?.tagArea ? !view.tagArea(v.x, v.y) : false) ||
      p.id === me.id ||
      !group.visible ||
      v.z > 1 ||
      v.z < 0 ||
      Math.abs(v.x) > 0.96 ||
      Math.abs(v.y) > 0.86 ||
      v.y > (s.game ? 0.56 : 0.67) ||
      tags.some(
        (t) =>
          Math.abs(t.y - v.y) * innerHeight < 54 &&
          Math.abs(t.x - v.x) * innerWidth < 185,
      )
    if (!tag.hidden) {
      tags.push(v.clone())
      const str = p.profile.name + (p.bot ? ' • Bot' : '')
      if (tag.textContent !== str) tag.textContent = str
      tag.style.transform =
        'translate(-50%,-100%) translate(' +
        Math.round(((v.x + 1) * innerWidth) / 2) +
        'px,' +
        Math.round(((1 - v.y) * innerHeight) / 2) +
        'px)'
    }
  }
  if (!view?.feed) {
    renderer.render(arena, camera)
    return hud
  }
  renderer.info.autoReset = false
  renderer.info.reset()
  try {
    renderer.render(arena, camera)
    const extra = view.feed()
    if (extra) {
      const { left, bottom, width, height } = extra.rect
      const y = innerHeight - bottom
      renderer.setViewport(left, y, width, height)
      renderer.setScissor(left, y, width, height)
      renderer.setScissorTest(true)
      // Lighting and shadows already include all the objects in the live view.
      renderer.shadowMap.autoUpdate = false
      renderer.render(arena, extra.camera)
    }
  } finally {
    renderer.info.autoReset = true
    renderer.shadowMap.autoUpdate = true
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
  }
  return hud
}
export function position(id: string) {
  const pos = avatars.get(id)?.group.position.clone()
  return pos && view?.onMap ? view.onMap(pos) : pos
}
