import * as T from 'three'
import type { View } from '../../kit/world'
import { Copies } from '../../kit/copies'
import { clamp } from '../../kit/rules'
import { type Job, visible, X, Z, los } from './rules'
import { patrol } from './patrol'
import { signals, consoleFrame } from './signals'
import { arena } from './arenas'
import { hud } from './hud'
import './style.css'
export { rules } from './rules'

// Teammates can move through one another. Fit the two feet of a carrying
// pose about their combined centre, preferring a horizontal pole in doorways.
export function flank(d: Job, points: T.Vector3[]) {
  if (points.length !== 3 || !d.crew) return
  const i = (d.op + 1) % 3,
    j = (d.op + 2) % 3,
    a = points[i],
    b = points[j]
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len = Math.hypot(dx, dz)
  const paired = d.crew[i].carry >= 0 && d.crew[i].carry === d.crew[j].carry
  const gap = paired ? 2.82 : 1.83
  if (len >= gap) return
  const midX = (a.x + b.x) / 2,
    midZ = (a.z + b.z) / 2
  const start = len < 1.48 ? 0 : Math.atan2(dz, dx)
  const m = { x: midX, z: midZ }
  const fits = (x: number, z: number) =>
    Math.abs(x) < X - 0.7 && Math.abs(z) < Z - 0.7 && los(d, m, { x, z }, 0.55)
  // Allow a small lateral shift when a door jamb limits one side.
  for (const angle of [start, 0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    for (const shift of [0, 0.44, -0.44, 0.88, -0.88, 1.32, -1.32]) {
      const l = shift - gap / 2,
        r = shift + gap / 2
      const x = midX + u * l,
        z = midZ + v * l,
        xx = midX + u * r,
        zz = midZ + v * r
      if (!fits(x, z) || !fits(xx, zz)) continue
      a.x = x
      a.z = z
      b.x = xx
      b.z = zz
      return
    }
  }
}
export function make(scene: T.Scene): View {
  const scenery = [0, 1, 2].map((k) => arena(scene, k))
  const pool = new Copies(scene),
    items = signals(pool),
    watch = patrol(scene, pool)
  const frame = consoleFrame(scene),
    camera = new T.OrthographicCamera(-7.2, 7.2, 4.8, -4.8, 0.18, 75)
  let van = false,
    facing = 0,
    positions: T.Vector3[] = [],
    hands: T.Object3D[] = []
  let monitor: (() => void) | undefined
  return {
    get fixedAxes() {
      return van
    },
    hideTags: true,
    fact: (p) => p.stat + ' loot point' + (p.stat === 1 ? '' : 's'),
    visible(s, p, me) {
      const d = s.data as Job
      if (!d.crew || s.players[d.op] === p) return false
      const mine = d.crew[s.players.indexOf(me)].carry
      return (
        p === me ||
        me === s.players[d.op] ||
        (mine >= 0 && mine === d.crew[s.players.indexOf(p)].carry) ||
        visible(d, me, p, facing)
      )
    },
    hands(a) {
      hands = a
    },
    arrange(s, me, pts) {
      positions = pts
      const d = s.data as Job
      pts.forEach((v, j) => {
        const p = s.players[j]
        if (d.op === j) v.y = 4.5
        else if (p.ground) v.y = 0.075
        if (j !== d.op) {
          v.x = clamp(v.x, p.x - 0.214, p.x + 0.214)
          v.z = clamp(v.z, p.z - 0.214, p.z + 0.214)
        }
      })
      flank(d, pts)
    },
    camera(aim, cam, yaw, pitch, focus) {
      if (van) {
        aim.set(0, 0, 0)
        const distance = Math.max(36.25, 60 / (innerWidth / innerHeight))
        cam.set(0, distance, 3.591 + pitch * 4)
      } else {
        const tilt = 0.28 + pitch * 0.731
        const zoom = 7.284 + focus * 0.96
        aim.y += 0.265
        aim.x -= Math.sin(yaw) * 1.074
        aim.z -= Math.cos(yaw) * 1.074
        cam.set(
          Math.sin(yaw) * Math.cos(tilt) * zoom,
          Math.sin(tilt) * zoom,
          Math.cos(yaw) * Math.cos(tilt) * zoom,
        )
      }
    },
    update(t, s, p, device, yaw) {
      const d = s.data as Job
      monitor = undefined
      if (!d.crew) return ['', '', 'Loading the van', '']
      van = p === s.players[d.op]
      facing = yaw
      this.jump =
        d.crew[s.players.indexOf(p)].caught > 0 || d.summary
          ? ''
          : van
            ? 'Ping'
            : 'Jump'
      hands.forEach((h, i) => {
        const a = h.parent!.parent!,
          r = d.crew[i]
        if (r.sneak) {
          a.scale.y = 0.731
          a.rotation.x = -0.2
        }
        if (r.caught > 0) a.rotation.z = 0.31 * Math.sin(t * 22)
      })
      const site = scenery[d.arena]
      const draw = (feed: boolean) => {
        frame.visible = van && !feed
        site(s, p, yaw, t, feed)
        pool.begin()
        watch(s, p, yaw, t, van, positions)
        items(s, p, t, yaw, van, positions, feed)
        pool.end()
      }
      draw(false)
      if (van)
        monitor = () => {
          const v = positions[d.op]
          camera.position.set(v.x, 8.5, v.z + 4.25)
          camera.lookAt(v.x, 0.4, v.z)
          draw(true)
        }
      return hud(s, p, device, yaw)
    },
    feed() {
      if (!monitor) return
      const rect = document.querySelector('.ij-feed')?.getBoundingClientRect()
      if (!rect || !rect.height) return
      monitor()
      return { camera, rect }
    },
  }
}
