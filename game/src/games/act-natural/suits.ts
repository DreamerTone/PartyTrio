import * as T from 'three'
import { Batch, shape, spriteSheet } from '../../kit/art'
import { Copies } from '../../kit/copies'
import type { Player, State } from '../../kit/types'
import { distance } from '../../kit/rules'
import { effects, robots, target, type Match } from './rules'
import { rewind } from './rewind'

const shell = 0xfff3bd,
  gold = 0xffc328,
  peach = 0xff5662,
  white = 0xffffff
const gum = new T.SphereGeometry(1, 6, 4)
const rim = new T.TorusGeometry(1, 0.064, 4, 20)
const sides = [-1, 1]

// Players and the crowd wear exactly the same printed costume. Four
// frames cover resting, walking and waving, shared by all 28 cutouts.
function costume(step: number) {
  const { c, material } = spriteSheet(192)
  if (!c) return material
  c.scale(2, 2)
  c.lineWidth = 2.7
  c.strokeStyle = '#172c49'
  c.lineJoin = c.lineCap = 'round'
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    r = 4,
  ) => {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
    c.stroke()
  }
  const teal = '#42d8c4',
    red = '#ff5860',
    cream = '#fff2bf',
    yellow = '#ffc829',
    dark = '#172c49'
  for (const j of [-1, 1]) {
    rect(41 + j * 10, 73, 14, 16 - (step === j ? 6 : 0), yellow)
    const waving = step === 2 || step === j
    rect(43 + j * 22, waving ? 45 : 58, 10, 17, cream)
    rect(42 + j * 23, waving ? 38 : 69, 12, 12, yellow, 6)
    rect(42 + j * 28, 27, 12, 17, teal)
  }
  rect(32, 48, 32, 29, teal, 7)
  rect(30, 51, 36, 8, red)
  rect(41, 62, 14, 9, cream)
  rect(46, 8, 4, 15, dark)
  rect(42, 3, 12, 12, red, 6)
  rect(20, 18, 56, 37, cream, 11)
  rect(26, 26, 44, 22, dark, 8)
  for (const j of [-1, 1]) {
    c.fillStyle = '#fff'
    c.beginPath()
    c.ellipse(48 + j * 10, 36, 3.8, 5.8, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = red
    c.fillRect(45 + j * 16, 41, 6, 2)
  }
  c.fillStyle = teal
  c.fillRect(45, 40, 6, 2)
  return material
}

function props(scene: T.Scene) {
  const group = new Copies(scene)
  const me = group.part(
    new Batch().add(
      rim,
      0x24ffe1,
      0,
      0,
      0,
      0.798,
      0.798,
      0.59,
      0.017,
      Math.PI / 2,
    ),
    1,
  )
  const mark = group.part(
    new Batch().add(
      shape.cone,
      0x2aeccd,
      0,
      0.068,
      0,
      0.16,
      0.245,
      0.152,
      0.023,
      Math.PI,
    ),
    1,
  )
  const danger = group.part(
    new Batch()
      .add(rim, peach, 0, 0, 0, 0.794, 0.794, 0.572, 0.02, Math.PI / 2)
      .box(peach, 0, 2.346, 0, 0.119, 0.36, 0.12, 0.024)
      .box(peach, 0, 2.039, 0, 0.127, 0.112, 0.126, 0.022),
    30,
  )
  const reticle = new Batch().add(
    rim,
    gold,
    0,
    0,
    0,
    0.707,
    0.707,
    0.736,
    0.016,
  )
  for (const s of sides) {
    reticle.box(white, s * 0.718, 0, 0, 0.259, 0.064, 0.06, 0.018)
    reticle.box(white, 0, s * 0.718, 0, 0.064, 0.257, 0.06, 0.018)
  }
  const sight = group.part(reticle, 1)
  const pan = new Batch()
    .cyl(0xb6bae1, 0, -0.039, 0, 0.383, 0.15, 0.028)
    .cyl(gold, 0, 0.036, 0, 0.406, 0.073, 0.018)
    .add(shape.ball, shell, 0, 0.138, 0, 0.372, 0.153, 0.372, 0.02)
    .add(gum, peach, 0, 0.303, 0, 0.093, 0.087, 0.093, 0.016)
  const pie = group.part(pan, 4, true)
  const blob = group.part(
    new Batch().add(gum, white, 0, 0, 0, 0.128, 0.166, 0.124, 0.022),
    16,
  )
  return { group, me, mark, danger, sight, pie, blob }
}

export function suits(scene: T.Scene) {
  const frames = [0, -1, 1, 2].map(costume),
    crowd = Array.from({ length: 28 }, () => {
      const actor = new T.Sprite(frames[0])
      actor.center.set(0.5, 0.065)
      scene.add(actor)
      return actor
    }),
    spots = props(scene),
    film = rewind(scene)
  const centers = Array.from({ length: 28 }, () => new T.Vector3())

  const goal = new T.Vector3()
  let last = 0,
    frame = -1
  return (
    t: number,
    s: State,
    me: Player,
    watch: Player,
    positions: T.Vector3[],
    yaw: number,
  ) => {
    const d = s.data as Match,
      e = effects(d)
    const path = film(s)
    const dt = Math.min(0.12, t - last)
    last = t
    const blend =
      frame < 0 || frame > s.frame || path ? 1 : 1 - Math.exp(-dt * 14)
    frame = s.frame
    for (const actor of crowd) actor.visible = false
    spots.group.begin()
    const locked = target(s, me)
    const observing = d.crew[me.id].out
    for (const [i, p] of robots(s).entries()) {
      const human = 'id' in p
      const q = human ? d.crew[p.id] : p
      const now = path?.[i]
      if (now?.out || (!path && 'out' in q && q.out)) continue
      if (!path && e.dark && distance(p, watch) > 2.8 && q.exposed <= 0)
        continue
      const actor = p === watch
      const center = centers[i]
      if (now) center.set(now.x, 0, now.z)
      else if (human) center.copy(positions[i])
      else {
        goal.set(p.x, p.y, p.z)
        center.lerp(goal, center.distanceToSquared(goal) > 2.25 ? 1 : blend)
      }
      const { x, y, z } = center
      const feet = Math.min(1, Math.hypot(p.vx, p.vz) * 0.25)
      const pose = !path && q.pose > 0
      const step = Math.sin(i * 8.16 + t * 12) * feet
      const figure = crowd[i]
      figure.visible = true
      figure.position.set(x, y + Math.abs(step) * 0.107, z)
      const dance = pose || y > 0.115 || (human && p.emote === 1)
      figure.material =
        frames[dance ? 3 : Math.abs(step) < 0.25 ? 0 : step < 0 ? 1 : 2]
      figure.scale.set(
        2.04,
        2.04 + (dance ? 0.15 * Math.sin(12 * t + i) : 0),
        1,
      )
      if (path) continue
      if (actor) {
        spots.me(x, y + 0.054, z)
        spots.mark(x, y + 2.229 + 0.035 * Math.sin(t * 6), z)
      }
      if (q.exposed > 0) spots.danger(x, y + 0.085, z, yaw, 0.963)
      if (i === locked && !observing)
        spots.sight(
          x + Math.sin(yaw) * 0.432,
          y + 1.23,
          z + Math.cos(yaw) * 0.432,
          yaw,
          0.91,
          0.91,
          -0.44,
        )
    }
    if (!path) {
      for (const o of d.pies)
        spots.pie(
          o.x,
          o.y,
          o.z,
          t * 6,
          s.twist === 0 ? 1.54 : 1,
          s.twist === 0 ? 1.54 : 1,
          t * 8,
        )
      if (d.splat) {
        const a = d.splat,
          life = a.life / 0.9
        for (let k = 0; k < 14; k++) {
          const r = (1 - life) * (1.63 + 0.87 * Math.sin(k * 7))
          const h = Math.max(
            0.06,
            0.86 +
              1.28 * Math.sin(k * 3.55) ** 2 * Math.sin((1 - life) * Math.PI) -
              (1 - life) * 0.85,
          )
          spots.blob(
            a.x + Math.sin(k * 2.4) * r,
            h,
            a.z + Math.cos(k * 2.4) * r,
            0,
            life + 0.216,
          )
        }
      }
    }

    spots.group.end()
  }
}
