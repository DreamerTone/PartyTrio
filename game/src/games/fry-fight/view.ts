import * as T from 'three'
import { Batch, shape } from '../../kit/art'
import { position, type View } from '../../kit/world'
import { distance } from '../../kit/rules'
import { escape } from '../../kit/menu'
import { rules, type Match } from './rules'
import { arenas } from './arenas'
import './style.css'
export { rules }

const names = ['Salt Pier', 'Sunset Wheel', 'Thunder Trawler']
function potato(scene: T.Scene) {
  const bat = new Batch()
  bat.box(0xffb221, 0, 0, 0, 0.5, 2.35, 0.46, 0.042)
  bat.box(0xffe853, -0.08, 0.05, 0.234, 0.29, 2.19, 0.04)
  bat.box(0xfff5a7, -0.17, 0.17, 0.26, 0.07, 1.86, 0.026)
  bat.box(0xfc422d, 0, 1.01, 0, 0.528, 0.366, 0.489, 0.024)
  bat.oval(0xff5240, 0, 1.21, 0, 0.25, 0.105, 0.22)
  for (let k = 0; k < 5; k++)
    bat.oval(
      0xfffcc2,
      Math.sin(k * 8) * 0.14,
      k * 0.35 - 0.78,
      -0.23,
      0.039,
      0.074,
      0.022,
    )
  const blade = bat.mesh(scene)
  const pulse = new Batch()
    .add(shape.ring, 0xffd32b, 0, 0, 0, 1, 1, 0.23, 0.022, Math.PI / 2)
    .mesh(scene, false)
  const arrow = new Batch()
    .add(shape.cone, 0xffdf20, 0, 0, 0, 0.32, 0.55, 0.32, 0.05, Math.PI)
    .mesh(scene, false)
  return { blade, pulse, arrow }
}
const compass = [
  'Ahead',
  'Ahead right',
  'Right',
  'Behind right',
  'Behind',
  'Behind left',
  'Left',
  'Ahead left',
]
export function make(scene: T.Scene): View {
  const updateArena = arenas(scene)
  const fries = Array.from({ length: 3 }, () => potato(scene))
  const trails = Array.from({ length: 3 }, () => {
    const a = new Batch()
    for (const x of [-0.47, 0, 0.47])
      a.oval(0xfff4b7, x, 0, 1, 0.065, 0.07, 0.69)
    return a.mesh(scene, false)
  })
  const burst = new Batch()
  for (let n = 0; n < 15; n++)
    burst
      .setFrame(0, 0, 0, n * 2.4)
      .box(
        n % 2 ? 0xff5134 : 0xfff333,
        1.5,
        (n % 3) * 0.48,
        0,
        0.49,
        0.14,
        0.15,
        0.017,
        0,
        0,
        n,
      )
  const stars = burst.mesh(scene, false)
  return {
    fact: (p) =>
      p.stat
        ? p.stat + ' fry robber' + (p.stat === 1 ? 'y' : 'ies')
        : 'Kept a clean beak',
    update(t, s, me, device, yaw) {
      const d = s.data as Match
      if (!d.fries || !d.skills[me.id]) return ['', '', 'Get ready', '']
      updateArena(t, s)
      for (const [n, { blade, pulse, arrow }] of fries.entries()) {
        const f = d.fries[n]
        blade.visible = pulse.visible = arrow.visible = !!f
        if (!f) continue
        const p = s.players.find((p) => p.id === f.owner)
        const loc = p && (position(p.id) || p)
        const scale = s.twist === 1 ? 1.52 : 1
        blade.scale.setScalar(scale)
        if (p && loc) {
          blade.position.set(
            loc.x + 0.68 * Math.cos(p.angle),
            loc.y + 1.37 * scale,
            loc.z - 0.68 * Math.sin(p.angle),
          )
          blade.rotation.set(-0.35, p.angle, -0.22)
        } else {
          blade.position.set(f.x, f.y < 0.7 ? 0.29 : f.y, f.z)
          blade.rotation.set(0, t * 2, f.y < 0.7 ? Math.PI / 2 : t * 7)
        }
        arrow.position.set(
          loc?.x ?? f.x,
          loc ? loc.y + 3.3 : f.y + 1.84,
          loc?.z ?? f.z,
        )
        arrow.position.y += Math.sin(6 * t) * 0.15
        arrow.rotation.y = t * 3
        pulse.position.set(loc?.x ?? f.x, 0.06, loc?.z ?? f.z)
        pulse.visible = (loc?.y ?? f.y) < 0.85
        pulse.scale.setScalar(
          (1 + Math.sin(t * 7) * 0.1) * (loc?.y === undefined ? 1.24 : 1),
        )
      }
      for (const [n, m] of trails.entries()) {
        const p = s.players[n]
        m.visible = !!p && d.skills[p.id]?.dash > 0
        if (m.visible) {
          m.position.set(p.x, p.y + 0.94, p.z)
          m.rotation.y = p.angle
        }
      }
      stars.visible = s.focusTime > 0.45 && !!s.focus
      if (stars.visible) {
        stars.position.copy(s.focus!)
        stars.rotation.y = t
        stars.scale.setScalar(2 * (1.25 - s.focusTime))
      }
      const a = d.skills[me.id]
      const holding = d.fries.some((f) => f.owner === me.id)
      const nearest = [...d.fries].sort(
        (a, b) => distance(a, me) - distance(b, me),
      )[0]
      const direction =
        compass[
          ((Math.round(
            ((Math.atan2(nearest.x - me.x, me.z - nearest.z) + yaw) * 4) /
              Math.PI,
          ) %
            8) +
            8) %
            8
        ]
      const owner = s.players.find((p) => p.id === nearest.owner)
      const warm = s.phase === 'warm'
      const jump = device === 'keys' ? 'Space' : device === 'pad' ? 'A' : 'Jump'
      const hit = device === 'keys' ? 'E' : device === 'pad' ? 'X' : 'Dive'
      const pass = device === 'keys' ? 'Q' : device === 'pad' ? 'B' : 'Throw'
      const touch = device === 'touch'
      let goal = holding
        ? touch
          ? 'Keep running or throw'
          : 'Keep running • ' + pass + ' to throw'
        : direction +
          ' • ' +
          (!owner
            ? 'Run through the fry'
            : (touch ? 'Dive' : hit + ' to dive') + ' at ' + owner.profile.name)
      if (!holding && me.cool > 0)
        goal = direction + ' Dive ready in ' + me.cool.toFixed(1) + 's'
      if (a.stun > 0) goal = 'Stunned • Move in ' + a.stun.toFixed(1) + 's'
      if (warm) {
        if (s.time > 22) goal = jump + ' twice to glide'
        else if (!a.throw && holding)
          goal = touch ? 'Throw the fry ahead' : pass + ' • Throw the fry ahead'
        else if (!a.dive && !holding)
          goal = touch
            ? 'Dive forward to tackle'
            : hit + ' • Dive forward to tackle'
        else if (!a.flap) goal = jump + ' twice to glide'
      }
      const leading = Math.max(...s.players.map((p) => p.score))
      const scores = s.players
        .map(
          (p, i) =>
            `<div class="chip c${i} ${d.fries.some((f) => f.owner === p.id) ? 'gold' : ''}"><span>${!warm && leading > 0 && leading === p.score ? '★ ' : ''}${p === me ? 'You' : escape(p.profile.name.slice(0, 10))}</span> ${p.score.toFixed(1)}s <small>×${p.rounds}</small></div>`,
        )
        .join('')
      const time = Math.ceil(s.time)
      const radar = (x: number, z: number) => {
        const dx = x - me.x,
          dz = z - me.z,
          r = 39 / Math.max(14, Math.hypot(dx, dz))
        return (
          'left:' +
          (50 + (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * r) +
          '%;top:' +
          (50 + (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * r) +
          '%'
        )
      }
      const dots = s.players
        .map(
          (p, i) =>
            '<i class="dot d' + i + '" style="' + radar(p.x, p.z) + '"></i>',
        )
        .join('')
      const targets = d.fries
        .map((f) => '<i class="target" style="' + radar(f.x, f.z) + '"></i>')
        .join('')
      const map = '<div class="radar">' + dots + targets + '</div>'
      const bar = `<div class="chips">${scores}</div><div class="gameLine">${names[d.arena]} · ${warm ? 'Practice' : Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')} · First to 40s ${s.twist >= 0 ? ' · ' + rules.twists[s.twist] : ''}</div>`
      const event = warm
        ? 'Hold the giant fry longer than anyone else.'
        : s.news || (holding ? 'Protect the fry' : 'Grab the fry')
      return [
        holding ? '' : me.cool > 0 ? 'Recover' : 'Dive',
        holding ? 'Throw' : '',
        goal,
        bar + `<div class="last">${escape(event)}</div>` + (warm ? '' : map),
      ]
    },
  }
}
