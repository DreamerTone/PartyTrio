import * as T from 'three'
import { light, critter, accents } from './art'
import { board } from './board'
import { seaside } from './seaside'
import { slug, type Rules } from './rules'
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
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 190)
const illustration = document.createElement('canvas')
illustration.id = 'illustration'
canvas.after(illustration)
const paper = illustration.getContext('2d', { alpha: false })!
const scene = new T.Scene()
light(scene, renderer)
const positions = new Map<string, T.Vector3>()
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
    if (mesh instanceof T.Sprite) {
      mesh.material.map?.dispose()
      mesh.material.dispose()
    }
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
  const ratio = renderer.getPixelRatio()
  illustration.width = Math.round(innerWidth * ratio)
  illustration.height = Math.round(innerHeight * ratio)
  paper.setTransform(ratio, 0, 0, ratio, 0, 0)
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
  positions.clear()
}
let previewFrame = -1
export function preview(t: number) {
  // Limit the animated title illustration to 24 frames per second.
  const frame = Math.floor(t * 24)
  if (frame === previewFrame) return
  previewFrame = frame
  seaside(paper, profile, t)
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
  illustration.hidden = !!game
  canvas.hidden = !game
  el('labels').hidden = !game
  positions.clear()
  s.players.forEach((p, n) => {
    const a = actor(p.id, p.profile, n, s.leader === p.id)
    const pos = a.group.position,
      local = p === me,
      loaded = s.loaded === p.id
    positions.set(p.id, pos)
    // A low counter or a stack of props should never cover our own feet.
    a.art.material.depthTest = !local || Boolean(view?.up)
    a.art.renderOrder = local ? 2 : 1
    a.group.visible = !loaded && (view?.visible?.(s, p, me) ?? true)
    if (view?.ride) {
      a.animate(t, 0, 0, p.emote, c.yaw, local)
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
    if (game) a.animate(t, m, p.ground ? 0 : 1, p.emote, c.yaw, local)
  })
  if (!game) {
    paper.save()
    board(paper, t, s, me, positions)
    paper.restore()
    return
  }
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
        (!view?.closeup
          ? Math.min(0.35, 1.25 / Math.max(1, aim.distanceTo(v)))
          : 1),
    )
  const r = focused * 3 + (innerWidth > innerHeight ? 8.4 : 7.6)
  cam.set(
    Math.sin(c.yaw) * Math.cos(c.pitch + (!view?.studio ? 0.25 : 0)) * r,
    Math.sin(c.pitch + (!view?.studio ? 0.25 : 0)) * r,
    Math.cos(c.yaw) * Math.cos(c.pitch + (!view?.studio ? 0.25 : 0)) * r,
  )
  if (s.focus) cam.lerp(v.set(6, 3.2, 6), focused * 0.14)
  if (view?.closeup && focused > 0) {
    // A short shared cut to the opening lid, facing away from the dock edge.
    cam.lerp(v.set(1.35, 2.65, 4.7), focused)
    aim.y += focused * 0.64
  }
  view?.camera?.(aim, cam, c.yaw, c.pitch, focused)
  // The playfield has parallel edges. Preserve per-stage tracking, but
  // remove the perspective zoom and automatic orbit behind the character.
  const reach = cam.length()
  const side = game === 'Deep Trouble'
  const overhead = reach > 25
  if (!view?.up && !side && !view?.studio && !overhead) {
    const elevation = game === 'Nest Egg' ? 0.71 : 0.98
    const tilt = T.MathUtils.clamp(
      elevation + (c.pitch - 0.31) * 0.48,
      0.6,
      1.31,
    )
    const run = Math.cos(tilt) * reach
    cam.set(
      Math.sin(c.yaw) * run,
      Math.sin(tilt) * reach,
      Math.cos(c.yaw) * run,
    )
  }
  // The whole kitchen and pantry must stay in frame together, even at the
  // bottom of the truck. Each other small arena leads the walker a little.
  if (game === 'Stack Shack') aim.set(0, 1, -1.22)
  else if (game === 'Fry Fight') {
    aim.x *= 0.25
    aim.z = aim.z * 0.33 - 0.6
  } else if (game === 'Rigged') aim.z -= 1.65
  else if (game === 'Fishy Business') aim.z -= Math.min(1.65, aim.z * 0.4)
  let radius = Math.max(7.65, reach * 0.79)
  if (overhead) radius = reach * 0.51
  else if (side) radius = reach * 0.49
  else if (view?.studio) radius = 5.56
  else if (view?.up) radius = 7.7
  else if (game === 'Stack Shack')
    radius = Math.max(9.4, (10.6 * innerHeight) / innerWidth)
  else if (game === 'Fry Fight')
    radius = Math.max(10, (13.6 * innerHeight) / innerWidth)
  else if (game === 'Side Hustle') radius = 9.04
  else if (game === 'Backseat Drivers') radius = 9.8
  else if (game === 'Nest Egg') {
    // Show the next landing before the first jump from a home island.
    radius = 12.35
    aim.x -= 2.8 * Math.sin(c.yaw)
    aim.z -= 2.8 * Math.cos(c.yaw)
  }
  camera.top = radius
  camera.bottom = -radius
  camera.right = (radius * innerWidth) / innerHeight
  camera.left = -camera.right
  camera.updateProjectionMatrix()
  camera.position.copy(aim).add(cam)
  camera.userData.reach = cam.length()
  camera.up.set(0, 1, 0)
  if (view?.up) camera.up.copy(view.up)
  camera.lookAt(aim)
  camera.updateMatrixWorld()
  const tags: T.Vector3[] = []
  for (const p of s.players) {
    const { group, tag } = avatars.get(p.id)!
    v.copy(group.position).project(camera)
    if (p === me) {
      // Keep the Boardwalk's yellow YOU badge on the human, including in
      // disguise. Do not label a spectator's target or a shared vehicle.
      const disguise = game === 'Act Natural' && s.data.stage === 'party'
      const lowHint =
        c.device === 'touch' && (game === 'Stack Shack' || game === 'Fry Fight')
      tag.hidden = Boolean(
        watching ||
        view?.studio ||
        view?.ride ||
        (!group.visible && !disguise) ||
        side ||
        v.y < (lowHint ? -0.64 : -0.4) ||
        v.y > 0.5 ||
        s.phase === 'twist' ||
        s.phase === 'results',
      )
      if (!tag.hidden) {
        if (tag.textContent !== 'YOU') {
          tag.className = 'tag mine'
          tag.textContent = 'YOU'
        }
        tag.style.transform =
          'translate(-50%, 0) translate(' +
          Math.round(((v.x + 1) * innerWidth) / 2) +
          'px,' +
          Math.round(
            ((1 - v.y) * innerHeight) / 2 + Math.max(9, innerHeight * 0.024),
          ) +
          'px)'
      }
      continue
    }
    v.y += (group.scale.y * 2.35) / radius
    tag.hidden =
      Boolean(
        view?.hideTags || view?.studio || (view?.closeup && focused > 0.3),
      ) ||
      (view?.tagArea ? !view.tagArea(v.x, v.y) : false) ||
      !group.visible ||
      v.z > 1 ||
      v.z < -1 ||
      Math.abs(v.x) > 0.96 ||
      Math.abs(v.y) > 0.86 ||
      v.y > 0.56 ||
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
      renderer.render(arena, extra.camera)
    }
  } finally {
    renderer.info.autoReset = true
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
  }
  return hud
}
export function position(id: string) {
  const pos = avatars.get(id)?.group.position.clone()
  return pos && view?.onMap ? view.onMap(pos) : pos
}
