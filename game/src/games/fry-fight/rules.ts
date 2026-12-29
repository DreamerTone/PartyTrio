import {
  announce,
  body,
  clamp,
  distance,
  dt,
  finishRound,
  floor,
  towards,
  walk,
  type Rules,
} from '../../kit/rules'
import {
  idle,
  type Body,
  type Input,
  type Player,
  type State,
} from '../../kit/types'

type Fry = Body & { owner: string; lock: number; last: string }
const fry = (owner = '', x = 0, z = 0): Fry => ({
  ...body(x, z, 1),
  owner,
  lock: 0,
  last: '',
})
const skill = () => ({
  jump: false,
  dive: false,
  throw: false,
  flap: false,
  glide: 0,
  used: false,
  dash: 0,
  stun: 0,
  safe: 0,
  active: false,
  bar: 0,
})
export type Match = {
  fries: Fry[]
  skills: Record<string, ReturnType<typeof skill>>
  arena: number
  angle: number
  slope: number
  ticks: number
}
export function hole(x: number, z: number) {
  return (x > -5 && x < -2 && z < 1) || (x > 2 && x < 5 && z > -1)
}
const box = (b: Body) =>
  Math.abs(Math.abs(b.x) - 7) < 1.27 && Math.abs(b.z) < 1.85 && b.y < 1.78
function walls(b: Body, s: State, loose = false) {
  const x = (loose ? 10.8 : 10.34) - (s.twist === 5 ? 2.4 : 0),
    z = x - 3
  const bounce = (dir: number) =>
    loose ? -dir * 0.88 : s.twist === 2 ? -Math.sign(dir) * 21 : 0
  if (Math.abs(b.x) > x) {
    b.x = clamp(b.x, -x, x)
    b.vx = bounce(!loose && s.twist === 2 ? b.x : b.vx)
    if (!loose && s.twist === 2 && b.y < 0.5 && b.vy <= 0) b.vy = 11
  }
  if (Math.abs(b.z) > z) {
    b.z = clamp(b.z, -z, z)
    b.vz = bounce(!loose && s.twist === 2 ? b.z : b.vz)
    if (!loose && s.twist === 2 && b.y < 0.5 && b.vy <= 0) b.vy = 11
  }
  if (box(b)) {
    const dx = b.x - Math.sign(b.x) * 7
    if (1.27 - Math.abs(dx) < 1.85 - Math.abs(b.z)) {
      b.x += Math.sign(dx || 1) * 1.27 - dx
      b.vx = bounce(b.vx)
    } else {
      b.z = Math.sign(b.z || 1) * 1.85
      b.vz = bounce(b.vz)
    }
  }
}
function start(s: State) {
  const warm = s.phase === 'warm'
  if (!warm) s.time = 95
  const d: Match = {
    fries: warm
      ? s.players.map((p) => fry(p.id))
      : s.twist === 4
        ? [fry('', 0, 3), fry('', 0, -3)]
        : [fry()],
    skills: {},
    arena: Math.max(0, s.round - 1) % 3,
    angle: 0,
    slope: 0,
    ticks: 0,
  }
  s.data = d
  s.players.forEach((p, n) => {
    d.skills[p.id] = skill()
    const k = warm ? n : (n + s.round) % s.players.length
    let x = 0,
      z = 5
    if (warm) x = [0, -7, 7][n]
    else if (s.players.length === 2) z = k ? -5 : 5
    else {
      x = [0, -6.5, 6.5][k]
      z = k ? -4 : 6.7
    }
    Object.assign(p, body(x, z), {
      score: 0,
      cool: 0,
      ground: true,
      angle: Math.atan2(x, z),
    })
  })
  s.focusTime = 0
  s.focus = null
}
function send(f: Fry, p: Player, x: number, z: number, v: number) {
  Object.assign(f, body(p.x, p.z, p.y + 1.4), {
    last: p.id,
    owner: '',
    lock: 0.42,
    vx: x * v,
    vz: z * v,
    vy: 5.4,
  })
}
function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match,
    warm = s.phase === 'warm',
    giant = s.twist === 1
  d.ticks++
  d.angle = d.ticks * 0.022
  d.slope = d.arena === 2 ? Math.sin(d.ticks * 0.052) : 0
  const gravity = s.twist === 0 ? 12 : 26
  for (const [n, p] of s.players.entries()) {
    const a = (d.skills[p.id] ??= skill())
    const i = inputs[p.id] || idle(),
      f = d.fries.find((f) => f.owner === p.id)
    if (i.x || i.z || i.jump || i.action || i.special) a.active = true
    a.glide -= dt
    a.stun -= dt
    a.safe -= dt
    a.dash -= dt
    a.bar -= dt
    const x = i.x || i.z ? i.x : -Math.sin(p.angle),
      z = i.x || i.z ? i.z : -Math.cos(p.angle)
    if (a.stun <= 0 && p.y >= 0) {
      if (f && i.special) {
        send(f, p, x, z, 14)
        a.throw = true
        announce(s, 'throw', p.profile.name + ' threw the fry!')
      }
      if (!f && i.action && !p.cool) {
        a.dash = 0.26
        a.dive = true
        p.cool = 1.25
        p.vx = x * 18
        p.vz = z * 18
        p.vy = p.y > 1 ? -7 : 2
        announce(s, 'hit')
      }
      if (i.jump && p.ground) {
        a.jump = true
        announce(s, 'jump')
      } else if (i.jump && !p.ground && a.jump && !a.used) {
        a.used = true
        a.flap = true
        a.glide = 1.1
        p.vy = Math.min(4, p.vy + 5)
        announce(s, 'boing')
      }
    }
    if (a.dash > 0 || a.stun > 0 || p.y < 0) {
      p.x += p.vx * dt
      p.z += p.vz * dt
      p.vy -= dt * gravity
      p.y += p.vy * dt
    } else {
      const vx = p.vx,
        vz = p.vz
      const speed = f ? (giant ? 4 : 4.8) : 7.8
      walk(p, i, speed, a.glide > 0 && p.vy < 0 ? 4 : gravity, 9.5)
      if (s.twist === 3) {
        p.vx += (vx - p.vx) * 0.91
        p.vz += (vz - p.vz) * 0.91
      }
      if (a.glide > 0) p.vy = Math.max(-2.3, p.vy)
    }
    if (d.arena === 1 && Math.hypot(p.x, p.z) < 6.5 && p.y < 0.8) {
      const x = p.x
      p.x -= p.z * 0.022
      p.z += x * 0.022
      if (
        Math.abs(Math.sin(d.angle) * p.x - Math.cos(d.angle) * p.z) < 0.42 &&
        Math.hypot(p.x, p.z) > 1.6 &&
        a.bar <= 0
      ) {
        a.bar = 0.8
        p.vy = 8
        p.vx = -p.z * 2
        p.vz = p.x * 2
        a.stun = 0.25
        announce(s, 'boing', p.profile.name + ' got swept up!')
      }
    }
    if (p.y <= 0.1) p.x += d.slope * 0.14
    walls(p, s)
    const submerged = d.arena === 0 && hole(p.x, p.z)
    const deck = box({ ...p, y: 0 }) && p.y > 1.5 ? 1.81 : 0
    if (submerged || p.y < -1) {
      p.ground = false
      if (p.y < -2.4) {
        if (f) {
          Object.assign(f, fry())
          f.last = p.id
          f.lock = 0.8
        }
        Object.assign(p, body(0, n % 2 ? -6 : 5, 2))
        a.dash = 0
        a.stun = 0.4
        announce(s, 'splash', p.profile.name + ' took a swim!')
      }
    } else floor(p, deck)
    if (p.ground) {
      a.used = false
      a.glide = 0
    }
    if (warm && p.bot) continue
    if (a.dash > 0) {
      const other = d.fries.find(
        (f) =>
          f.owner && f.owner !== p.id && distance(f, p) < (giant ? 2.7 : 1.85),
      )
      for (const target of s.players) {
        if (
          !other ||
          target === p ||
          d.skills[target.id]?.safe > 0 ||
          other.owner !== target.id ||
          distance(p, target) > (giant ? 2.6 : 1.6) ||
          Math.abs(p.y - target.y) > 1.85
        )
          continue
        send(other, target, p.vx / 18, p.vz / 18, 9)
        a.dash = 0
        p.stat++
        target.vx = p.vx * 0.45
        target.vz = p.vz * 0.45
        target.vy = 6
        d.skills[target.id].stun = 0.57
        announce(
          s,
          'hit',
          p.profile.name + ' tackled ' + target.profile.name + '!',
          p,
        )
      }
    }
  }
  for (const f of d.fries) {
    f.lock -= dt
    const player = s.players.find((p) => p.id === f.owner)
    if (player) {
      f.x = player.x
      f.y = player.y + 1.65
      f.z = player.z
      if (!warm && d.skills[player.id].active) player.score += dt
      continue
    }
    f.x += dt * f.vx + d.slope * 0.24
    f.z += dt * f.vz
    f.vy -= gravity * dt
    f.y += f.vy * dt
    walls(f, s, true)
    if (f.y <= 0.55) {
      if (d.arena === 0 && hole(f.x, f.z)) {
        if (f.y < -2) Object.assign(f, fry())
        continue
      }
      f.y = 0.55
      f.vy = Math.abs(f.vy) * 0.42
      f.vx *= 0.88
      f.vz *= 0.88
    }
    for (const p of s.players) {
      const a = d.skills[p.id]
      if (
        !a.active ||
        a.stun > 0 ||
        (f.lock > 0 && f.last === p.id) ||
        d.fries.some((b) => b.owner === p.id)
      )
        continue
      if (
        distance(p, f) < (giant ? 2.1 : 1.25) &&
        Math.abs(p.y + 1 - f.y) < 1.65 &&
        p.y >= 0
      ) {
        f.owner = p.id
        a.safe = 1.35
        a.dash = 0
        announce(s, 'catch', p.profile.name + ' grabbed the fry!')
        break
      }
    }
  }
  if (warm) return
  const top = s.players.reduce((a, b) => (a.score > b.score ? a : b))
  if (top.score >= 40 || s.time <= 0) {
    const tied =
      s.players.filter((p) => Math.abs(p.score - top.score) < 0.0001).length > 1
    finishRound(
      s,
      tied ? 'tie' : top.id,
      tied
        ? 'Even at the horn'
        : top.profile.name +
            ' held on for ' +
            Math.floor(top.score) +
            ' seconds',
    )
  }
}
function bot(s: State, p: Player, n: number) {
  const d = s.data as Match
  if (!d.fries || !d.skills[p.id]) return idle()
  if (s.phase === 'warm')
    return {
      ...idle(),
      jump: s.frame % 85 === n * 9,
      emote: s.frame % 155 === n * 9 ? 1 : 0,
    }
  const self = d.fries.find((f) => f.owner === p.id)
  const f =
    d.fries
      .filter((f) => !f.owner)
      .sort((a, b) => distance(a, p) - distance(b, p))[0] || d.fries[0]
  const q = s.players.find((q) => q.id === f.owner)
  const nearest = s.players
    .filter((a) => a !== p)
    .sort((a, b) => distance(a, p) - distance(b, p))[0]
  if (!nearest) return idle()
  const gap = distance(p, nearest)
  const time = s.frame * 0.03 + n * 5
  const target = self
    ? { x: 6.5 * Math.sin(time * 0.85), z: 5.3 * Math.cos(time * 0.85) }
    : q || f
  const i = towards(p, target)
  if (
    !self &&
    q &&
    distance(q, p) < 3.3 &&
    d.skills[q.id]?.safe <= 0 &&
    Math.abs(q.y - p.y) < 1.2 &&
    s.frame % 7 === 0
  )
    i.action = true
  if (self && gap < 2.3 && s.frame % 67 === n) i.special = true
  if (
    ((d.arena === 0 && hole(p.x + i.x * 0.85, p.z + i.z * 0.85)) ||
      box({ ...p, x: p.x + i.x * 0.8, z: p.z + i.z * 0.8, y: 0 }) ||
      (self && gap < 3 && s.frame % 47 === n)) &&
    p.ground
  )
    i.jump = true
  if (!p.ground && p.vy < 0 && p.y > 1 && d.skills[p.id].glide < 0)
    i.jump = true
  return i
}
export const rules: Rules = {
  start,
  step,
  bot,
  rounds: 7,
  coop: false,
  twists: [
    'Moon jumps',
    'Jumbo fry',
    'Spring rails',
    'Butter deck',
    'Two fries',
    'High tide',
  ],
  pictures: ['🌙', '🍟', '🌀', '🧈', '🍟🍟', '🌊'],
}
