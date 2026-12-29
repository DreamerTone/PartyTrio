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
  type Input,
  type Player,
  type Point,
  type State,
} from '../../kit/types'

export const roles = ['Scooper', 'Cone', 'Sprinkler']
export const actions = ['Blast', 'Shove', 'Spray']
export const powers = ['Triple', 'Shield', 'Freeze']
export const waveSpeed = 10
const point = (x: number, z: number, y = 0): Point => ({ x, y, z })
export const stands = [-4, 0, 4].map((x) => point(x, 20))
export const gates = [-3.4, 3.4].map((x) => point(x, 17))
export const forks = [-3.4, 3.4].map((x) => point(x, 13))
export const path = (route: number, progress: number) =>
  point(
    route < 0 ? 0 : (route ? 3 : -3) * Math.sin(progress * Math.PI),
    17 - 34 * progress,
  )
export const driveTime = (s: State) =>
  (s.data.route === 1 ? 36 : 42) / (s.twist === 5 ? 1.2 : 1)
const helper = () => ({
  role: -1,
  upgrade: -1,
  vote: -1,
  power: 0,
  swing: 0,
  cast: 0,
  jump: false,
  used: false,
  special: false,
  stun: 0,
  kills: 0,
  combos: 0,
  escorted: 0,
  crossed: false,
  joined: false,
})
export type Crew = ReturnType<typeof helper>
export type Enemy = Point & {
  id: number
  hp: number
  max: number
  boss: boolean
  brute: boolean
  hit: number
  slow: number
  frozen: number
  shoved: number
  vx: number
  vz: number
}
export type Shot = {
  from: Point
  to: Point
  role: number
  power: boolean
  life: number
}
export type Match = {
  arena: number
  ticks: number
  prep: number
  truck: Point
  ring: number
  moving: boolean
  progress: number
  heat: number
  shield: number
  route: number
  crew: Record<string, Crew>
  enemies: Enemy[]
  shots: Shot[]
  wave: number
  combos: number
  finished: boolean
  won: boolean
  reason: string
  saved: number
  seed: number
  serial: number
  pack: number
  spawn: number
  surge: number
  sun: boolean
  sunAngle: number
  charge: number
  burst: number
  beam: number
  solar: number
}

function start(s: State) {
  const warm = s.phase === 'warm'
  const d: Match = {
    arena: Math.max(0, Math.floor((s.round - 1) / 3)),
    ticks: 0,
    prep: warm ? 6 : 8,
    truck: path(-1, 0),
    ring: s.twist === 2 ? 8 : 4.8,
    moving: false,
    progress: 0,
    heat: 0,
    shield: 0,
    route: -1,
    crew: {},
    enemies: [],
    shots: [],
    wave: -99,
    combos: 0,
    finished: false,
    won: false,
    reason: '',
    saved: s.players[0].rounds,
    seed: s.frame + s.round * 17,
    serial: 0,
    pack: 0,
    spawn: 0,
    surge: warm ? 3 : 4,
    sun: false,
    sunAngle: 0,
    charge: 0,
    burst: 0,
    beam: 0,
    solar: 2.6,
  }
  s.data = d
  s.time = warm ? 25 : 56
  s.focusTime = 0
  s.players.forEach((p, n) => {
    Object.assign(
      p,
      body(s.players.length === 2 ? n * 8 - 4 : n * 4 - 4, 21.25),
      { angle: 0, ground: true, cool: 0 },
    )
    d.crew[p.id] = helper()
  })
}

function available(d: Match, role: number) {
  return !Object.values(d.crew).some((c) => c.role === role)
}
export function nearStand(s: State, p: Player) {
  const d = s.data as Match
  return !d.prep
    ? -1
    : stands.findIndex((a, n) => distance(p, a) <= 2 && available(d, n))
}
export function action(s: State, p: Player) {
  return actions[s.data.crew[p.id].role] ?? 'Take'
}
function depart(s: State, d: Match) {
  const crew = Object.values(d.crew)
  for (const c of crew) {
    if (c.role === -1) c.role = roles.findIndex((_, i) => available(d, i))
    c.power = 0
  }
  if (s.round >= 2) {
    const vote = crew.reduce(
      (m, c) => m + (c.vote === 1 ? 1 : c.vote === 0 ? -1 : 0),
      0,
    )
    d.route = vote > 0 ? 1 : 0
  }
  announce(
    s,
    'go',
    [
      'Stay in the ring!',
      'Quiet road • Stay close!',
      'Shortcut • Bigger swarms!',
    ][d.route + 1],
  )
}

const decay = (x: number) => Math.max(0, x - dt)
function move(s: State, d: Match, p: Player, i: Input) {
  const c = d.crew[p.id]
  for (const key of ['swing', 'cast', 'power', 'stun'] as const)
    c[key] = decay(c[key])
  if (c.stun) i = idle()
  if (p.ground && i.jump) {
    c.jump = true
    announce(s, 'jump')
  }
  walk(p, i, 7, s.twist === 0 ? 12 : 24)
  floor(p)
  p.x = clamp(p.x, -9, 9)
  p.z = clamp(p.z, -24, 24)
  const x = p.x - d.truck.x,
    z = p.z - d.truck.z
  const dx = 1.62 - Math.abs(x),
    dz = 2.36 - Math.abs(z)
  if (dx > 0 && dz > 0) {
    if (dx < dz) p.x += dx * (Math.sign(x) || 1)
    else p.z += dz * (Math.sign(z) || 1)
  }
  if (d.prep && c.role < 0) {
    const role = nearStand(s, p)
    if (i.action && role >= 0) {
      c.role = role
      announce(s, 'take', p.profile.name + ' took ' + roles[role])
    }
    return
  }
  if (d.prep && s.round >= 2) {
    const gate = gates.findIndex((a) => distance(p, a) < 1.8)
    if (gate >= 0 && c.upgrade !== gate) {
      c.upgrade = gate
      announce(
        s,
        'upgrade',
        p.profile.name + (gate ? ' • Quick power' : ' • Wide attack'),
      )
    }
    const vote = forks.findIndex((a) => distance(p, a) < 1.8)
    if (vote >= 0 && c.vote !== vote) {
      c.vote = vote
      announce(
        s,
        'route',
        p.profile.name + (vote ? ' • Shortcut' : ' • Quiet road'),
      )
    }
  }
  if (i.special && !c.power) attack(s, d, p, c, true)
  if ((i.action || i.held) && p.cool <= 0) attack(s, d, p, c, false)
}

function interrupt(s: State, d: Match) {
  d.charge = 0
  d.burst = 0
  d.heat = Math.max(0, d.heat - 10)
  announce(s, 'combo', 'Sunbeam broken! • +10 cold')
}
function hit(s: State, d: Match, p: Player, c: Crew, e: Enemy, power: boolean) {
  const cone = c.role === 1,
    spray = c.role === 2
  let damage = power ? 3 : spray ? 1 : cone ? 1.5 : 2
  if (e.brute && power) damage += 5
  const shatter = e.frozen > 0
  const combo = shatter || (!cone && e.shoved > 0) || (!spray && e.slow > 0)
  if (combo) {
    damage += shatter ? (e.boss ? 3 : 6) : e.shoved ? 3 : 1
    e.frozen = e.shoved = e.slow = 0
    c.combos++
    d.combos++
    if (!s.newsTime || s.newsTime < 1.3 || shatter)
      announce(
        s,
        'combo',
        (shatter ? 'Shatter!' : cone ? 'Ice ram!' : 'Sundae combo!') +
          ' ×' +
          d.combos,
      )
  }
  if (s.twist === 1) damage *= 2
  e.hp -= damage
  e.hit = 0.22
  if (e.boss && d.charge && --d.burst <= 0) interrupt(s, d)
  if (!e.boss && (cone || s.twist === 4)) {
    const speed =
      (cone ? 7 : 3.5) * (s.twist === 4 ? 2 : 1) * (e.brute ? 0.4 : 1)
    const span = distance(e, d.truck) || 1
    e.vx = ((e.x - d.truck.x) / span) * speed
    e.vz = ((e.z - d.truck.z) / span) * speed
    e.shoved = e.brute ? 0.23 : 0.65
  }
  if (spray || s.twist === 3) e.slow = 1.4
  if (s.twist === 3 && !e.boss && !shatter) e.frozen = 1.2
  if (e.hp <= 0) {
    c.kills++
    if (s.phase === 'play') {
      p.stat++
      p.score++
    }
    if (e.boss) {
      d.charge = d.burst = 0
      announce(s, 'pop', 'Sun down! • Finish the drive', e)
    }
  }
}

function attack(s: State, d: Match, p: Player, c: Crew, power: boolean) {
  const role = c.role
  if (power) {
    c.power = c.upgrade === 1 ? 4 : 8
    c.special = true
    c.cast = 0.55
  } else {
    p.cool = [0.47, 0.69, 0.42][role]
    c.used = true
    c.swing = 0.28
  }
  announce(s, (power ? powers : actions)[role].toLowerCase())
  if (power && role === 1) {
    d.shield = 2.8
    return
  }
  const range =
    (power ? 10 : [8.7, 4.6, 6.4][role]) * (c.upgrade === 0 ? 1.45 : 1)
  const targets = d.enemies.filter(
    (e) => e.hp > 0 && distance(p, e) <= range + (e.boss ? 1.6 : 0),
  )
  targets.sort((a, b) => distance(a, d.truck) - distance(b, d.truck))
  const count = role === 0 ? (power ? 3 : 1) : Math.max(1, targets.length)
  for (let n = 0; n < count; n++) {
    const e =
      (power && role === 0 && d.charge
        ? targets.find((a) => a.boss)
        : undefined) ?? targets[n % targets.length]
    const from = point(p.x, p.z, p.y + 1.15)
    const to = e
      ? point(e.x, e.z, e.y)
      : point(
          p.x - Math.sin(p.angle) * range,
          p.z - Math.cos(p.angle) * range,
          1,
        )
    d.shots.push({ from, to, role, power, life: 0.28 })
    if (!e || e.hp <= 0) continue
    if (power && role === 2) {
      e.frozen = s.twist === 3 ? 6 : 3
      if (e.boss && d.charge) interrupt(s, d)
    } else hit(s, d, p, c, e, power)
  }
  if (d.shots.length > 9) d.shots.splice(0, d.shots.length - 9)
}

function creature(
  d: Match,
  x: number,
  z: number,
  hp: number,
  boss = false,
  brute = false,
) {
  const e: Enemy = {
    ...point(clamp(x, -9, 9), clamp(z, -24, 24), boss ? 2 : 0.72),
    id: ++d.serial,
    hp,
    max: hp,
    boss,
    brute,
    hit: 0,
    slow: 0,
    frozen: 0,
    shoved: 0,
    vx: 0,
    vz: 0,
  }
  d.enemies.push(e)
  return e
}

function spawn(s: State, d: Match) {
  const { truck: t } = d
  if (s.round === 9 && !d.sun && d.progress >= 0.3) {
    d.sun = true
    const e = creature(
      d,
      t.x,
      t.z - 6,
      s.players.length === 2 ? 146 : 246,
      true,
    )
    announce(s, 'boss', 'Blast the sun!', e)
  }
  if ((d.spawn -= dt) > 0) return
  const count =
    (s.phase === 'warm' ? 2 : s.players.length) +
    (d.route === 1 ? 2 : 0) +
    (d.pack % 4 === 3 ? 1 : 0)
  for (let j = 0; j < count && d.enemies.length < 9; j++) {
    const k = j + d.pack + d.seed,
      side = k % 2 === 0 ? -1 : 1
    const brute =
      j === 0 && (d.route === 1 || (s.round >= 3 && d.pack % 3 === 1))
    const head = d.arena === 1 || (j === 2 && !d.sun)
    const dx = head
      ? side * (1.3 + Math.floor(j / 2) * 2.4)
      : side * (7 + (k % 3))
    const dz = head
      ? -8 - (j % 2)
      : (d.arena === 2 && j % 2 ? 1 : -1) * (j < 2 ? 4.5 : j < 4 ? 1 : 8)
    const x = clamp(t.x + dx, -9, 9),
      z = clamp(t.z + dz, -24, 24)
    if (d.enemies.some((e) => distance(e, { x, z }) < (e.boss ? 3 : 1.4)))
      continue
    creature(
      d,
      x,
      z,
      brute ? (s.players.length === 2 ? 13 : 18) : s.round >= 5 ? 5 : 3,
      false,
      brute,
    )
  }
  d.pack++
  d.spawn =
    (s.round === 9 ? 4.7 : s.round >= 2 ? 3.4 : 4) +
    (d.pack % 3 === 0 ? -1 : 0.3)
}

function sunbeam(s: State, d: Match) {
  if (d.charge > 0) {
    d.charge = decay(d.charge)
    if (!d.charge) {
      d.beam = 0.6
      d.burst = 0
      if (d.shield) announce(s, 'shield', 'Sunbeam blocked!')
      else warmTruck(s, d, 35, 'Sunbeam')
    }
  } else if ((d.solar -= dt) <= 0) {
    d.charge = 2.4
    d.burst = s.players.length === 2 ? 9 : 13
    d.solar = 4.7
    announce(s, 'boss', 'Break the sunbeam!')
  }
}

function warmTruck(s: State, d: Match, heat: number, cause: string) {
  if (d.shield) return
  d.heat = Math.min(100, d.heat + heat)
  if (s.phase === 'warm') d.heat = Math.min(90, d.heat)
  if (heat >= 1) announce(s, 'ouch', cause + ' • +' + heat + ' heat')
}

function swarm(s: State, d: Match) {
  const t = d.truck
  for (const e of d.enemies) {
    if (e.hp <= 0) continue
    e.hit = decay(e.hit)
    e.frozen = decay(e.frozen)
    e.slow = decay(e.slow)
    e.shoved = decay(e.shoved)
    if (e.frozen) {
      // Freeze the sun's strafe and charge, keeping it ahead of the truck.
      // A frozen firebug in the lane can still be pushed by the bumper.
      if (e.boss) {
        e.x = t.x + 3 * Math.sin(d.sunAngle)
        e.z = t.z - 4.5
      } else if (e.z < t.z && Math.abs(e.x - t.x) < (e.brute ? 1.9 : 1.6))
        e.z = Math.min(e.z, t.z - (e.brute ? 2.6 : 2.35))
      continue
    }
    if (e.boss) {
      const left = e.hp / e.max
      d.sunAngle += (left < 0.5 ? 2 : 1) * dt
      e.x = t.x + 3 * Math.sin(d.sunAngle)
      e.z = t.z - 4.5
      warmTruck(s, d, (left < 0.5 ? 1.7 : 1) * dt, 'Sun')
      sunbeam(s, d)
      continue
    }
    if (e.shoved) {
      e.x = clamp(e.x + e.vx * dt, -9, 9)
      e.z = clamp(e.z + e.vz * dt, -24, 24)
      e.vx *= 0.95
      e.vz *= 0.95
      continue
    }
    const dist = distance(e, t)
    if (dist < (e.brute ? 2.15 : 1.85)) {
      warmTruck(s, d, e.brute ? 18 : 10, e.brute ? 'Brute' : 'Swarm')
      e.hp = 0
      continue
    }
    const speed =
      (2.25 + d.arena * 0.22 + (e.id % 4) * 0.23) *
      (e.slow ? (e.brute ? 0.75 : 0.3) : 1)
    e.x += ((t.x - e.x) * speed * dt) / dist
    e.z += ((t.z - e.z) * speed * dt) / dist
  }
  d.enemies = d.enemies.filter((e) => e.hp > 0)
}

function wave(s: State, d: Match) {
  if ((d.surge -= dt) <= 0) {
    d.wave = -24
    d.surge = s.round === 9 && d.sun ? 5 : [11, 8, 6][d.arena]
    for (const c of Object.values(d.crew)) c.crossed = false
    announce(s, 'wave', 'Heat wave incoming!')
  }
  if (d.wave === -99) return
  d.wave += waveSpeed * dt
  for (const p of s.players) {
    const c = d.crew[p.id]
    if (!c.crossed && d.wave >= p.z) {
      c.crossed = true
      if (p.y < 0.6 && !d.shield) {
        c.stun = 1.1
        warmTruck(s, d, d.arena === 2 ? 9 : 6, 'Jump the wave!')
      }
    }
  }
  if (d.wave > 24) d.wave = -99
}

function stop(s: State, d: Match) {
  d.finished = true
  d.moving = false
  const boss = s.round === 9 && d.enemies.some((e) => e.boss)
  d.won = d.heat < 100 && d.progress >= 1 && !boss
  if (d.won) d.saved++
  d.reason = d.won
    ? 'Tub saved! • ' + d.saved + ' cold'
    : d.heat >= 100
      ? 'Melted! • Keep the swarm back'
      : boss
        ? 'Sun still blazing!'
        : 'Too late • Stay in the ring'
  s.time = 3
  announce(s, d.won ? 'save' : 'melt', d.reason, d.truck)
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.finished) {
    if (s.time < dt / 2) finishRound(s, d.won ? 'team' : '', d.reason)
    return
  }
  d.ticks++
  d.shield = decay(d.shield)
  d.beam = decay(d.beam)
  d.shots = d.shots.filter((a) => (a.life -= dt) > 0)
  for (const p of s.players) move(s, d, p, inputs[p.id])
  if (d.prep) {
    d.prep = decay(d.prep)
    if (d.prep < dt / 2) {
      d.prep = 0
      depart(s, d)
    }
    return
  }
  d.moving = false
  for (const p of s.players) {
    const c = d.crew[p.id]
    if (distance(p, d.truck) <= d.ring && !c.stun) {
      c.escorted += dt
      if (
        c.used ||
        c.special ||
        Math.hypot(inputs[p.id].x, inputs[p.id].z) > 0.05
      )
        c.joined = true
      if (d.progress < 1) d.moving = true
    }
  }
  if (d.moving) {
    d.progress = Math.min(1, d.progress + dt / driveTime(s))
    d.truck = path(d.route, d.progress)
  }
  warmTruck(s, d, (d.route === 1 ? 1.45 : 0.7) * dt, 'Sun')
  spawn(s, d)
  swarm(s, d)
  wave(s, d)
  if (
    s.phase === 'play' &&
    (s.time < dt / 2 ||
      d.heat >= 100 ||
      (d.progress >= 1 && !d.enemies.some((e) => e.boss)))
  )
    stop(s, d)
}

function bot(s: State, p: Player, n: number): Input {
  const d = s.data as Match
  if (d.finished || !d.crew || !['warm', 'play'].includes(s.phase))
    return idle()
  const c = d.crew[p.id],
    t = d.truck
  if (c.role < 0) {
    if (d.ticks < 45) return idle()
    const preferred = (n + s.round + Math.floor(d.seed / 37)) % 3
    const role = available(d, preferred)
      ? preferred
      : stands.findIndex((_, i) => available(d, i))
    if (role < 0) return idle()
    const i = towards(p, stands[role])
    i.action = nearStand(s, p) === role
    return i
  }
  const side = n === 0 ? -1 : 1
  const flank = n === 2 ? 0 : side * 2.35
  const humans = s.players.filter((q) => !q.bot)
  // Cover the sides while the player gets ready. Once they join, one bot
  // can keep the truck rolling while the player goes after a distant pack.
  const waiting =
    p.bot && humans.length > 0 && !humans.some((q) => d.crew[q.id].joined)
  let aim = point(t.x + flank, t.z - (flank ? 2.4 : 3.8))
  if (waiting)
    aim = point(t.x + (Math.sign(p.x - t.x) || side) * (d.ring + 1), t.z - 1)
  if (d.prep && s.round >= 2) {
    if (c.upgrade < 0) aim = gates[(n + s.round) % 2]
    else if (c.vote < 0 && !humans.length)
      aim = forks[s.round % 3 === 0 ? 1 : 0]
  }
  if (Math.abs(p.z - t.z) < 2.6 && (p.x - t.x) * (aim.x - t.x) <= 0)
    aim = point(p.x, t.z + (Math.sign(p.z - t.z) || 1) * 3)
  else if ((p.z - t.z) * (aim.z - t.z) < 0 && Math.abs(p.x - t.x) < 1.9)
    aim = point(t.x + (Math.sign(aim.x - t.x) || side) * 2.6, p.z)
  const i = towards(p, aim)
  if (d.prep) return i
  i.jump = p.ground && d.wave !== -99 && p.z - d.wave > 0 && p.z - d.wave < 4.3
  const near = d.enemies.filter((e) => distance(p, e) < 9)
  i.held = near.length > 0
  i.special =
    !c.power &&
    ((d.charge > 0 && (c.role === 0 || d.charge < 1.3)) ||
      (!near.some((e) => e.boss) &&
        (c.role === 1
          ? d.enemies.some((e) => distance(t, e) < 3) || i.jump
          : near.some((e) => e.brute) || near.length >= 2)))
  return i
}

export const rules: Rules = {
  rounds: 9,
  coop: true,
  mustWinFinal: true,
  twists: [
    'Moon jumps',
    'Double scoops',
    'Huge escort ring',
    'Deep freeze',
    'Double shoves',
    'Turbo truck',
  ],
  pictures: ['🌙', '🍨', '⭕', '❄️', '🥊', '🚀'],
  start,
  step,
  bot,
}
