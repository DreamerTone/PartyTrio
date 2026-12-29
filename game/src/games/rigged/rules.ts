import {
  announce,
  body,
  clamp,
  dt,
  finishRound,
  floor,
  towards,
  walk,
  type Rules,
} from '../../kit/rules'
import { idle, type Input, type Player, type State } from '../../kit/types'

type Spot = { x: number; z: number }
export const kinds = ['Platform', 'Fan', 'Honey', 'Glove', 'Cannon']
export const checks = [6, -6]
export const warnings = [0, 0.42, 0, 0.48, 0.7]
export const durations = [0, 1.2, 0.8, 0.24, 0.25]
export type Piece = {
  tile: number
  kind: number
  owner: string
  round: number
  dir: number
  windup: number
  active: number
  cool: number
}
export type Ball = Spot & { y: number; vx: number; owner: string }
export type Racer = {
  choice: number
  checkpoint: number
  done: boolean
  falls: number
  dash: number
  brace: number
  braceCool: number
  sticky: number
  stun: number
  guard: number
  charges: number
  reload: number
  lane: number
}
export type Match = {
  stage: 'build' | 'race'
  arena: number
  ticks: number
  pieces: Piece[]
  balls: Ball[]
  racers: Record<string, Racer>
  wind: number
  lava: number
  round: number
}
const course = [
  '#####',
  '.##.#',
  '#..#.',
  '#####',
  '#####',
  '#..##',
  '.##.#',
  '##.#.',
  '#####',
  '..###',
  '##...',
  '#####',
  '.###.',
]
export function snap(p: Spot) {
  return (
    clamp(Math.round((18 - p.z) / 3), 0, 12) * 5 +
    clamp(Math.round(p.x / 3.2) + 2, 0, 4)
  )
}
export function center(tile: number) {
  return { x: ((tile % 5) - 2) * 3.2, z: 18 - 3 * Math.floor(tile / 5) }
}
export const base = (tile: number) =>
  course[Math.floor(tile / 5)]?.[tile % 5] === '#'
export const solid = (d: Match, tile: number) =>
  base(tile) || d.pieces.some((a) => a.tile === tile)
export function free(d: Match, p: Player) {
  const tile = snap(p)
  return (
    !checks.includes(center(tile).z) &&
    !d.pieces.some(
      (a) => a.tile === tile && (a.owner !== p.id || a.round !== d.round),
    )
  )
}
export function prompts(s: State, p: Player): [string, string] {
  const d = s.data as Match,
    r = d.racers?.[p.id]
  if (!r) return ['', '']
  if (d.stage === 'build') return [free(d, p) ? 'Place' : '', 'Next']
  if (r.done)
    return [
      d.pieces.some((a) => a.owner === p.id && a.kind > 0) ? 'Fire' : '',
      '',
    ]
  return ['Dash', 'Brace']
}

function reset(p: Player, n: number, checkpoint: number) {
  const x = [0, -3.2, 3.2][n]
  Object.assign(p, body(x, checkpoint ? checks[checkpoint - 1] : 24), {
    ground: true,
    angle: 0,
    cool: 0,
  })
}
function start(s: State) {
  const previous = s.data as Match
  const d: Match = {
    stage: 'build',
    arena: Math.floor(Math.max(0, s.round - 1) / 4),
    ticks: 0,
    pieces: s.round > 1 ? previous.pieces || [] : [],
    balls: [],
    racers: {},
    wind: 0,
    lava: -99,
    round: s.round,
  }
  for (const a of d.pieces) a.windup = a.active = a.cool = 0
  s.data = d
  if (s.phase === 'play') s.time = 20
  s.players.forEach((p, n) => {
    reset(p, n, 0)
    d.racers[p.id] = {
      choice: 0,
      checkpoint: 0,
      done: false,
      falls: 0,
      dash: 0,
      brace: 0,
      braceCool: 0,
      sticky: 0,
      stun: 0,
      guard: 0,
      charges: s.twist === 1 ? 2 : 1,
      reload: 0,
      lane: -1,
    }
  })
}
function race(s: State, d: Match) {
  d.ticks = 0
  d.stage = 'race'
  if (s.phase === 'play') s.time = 23
  s.players.forEach((p, n) => reset(p, n, 0))
  announce(s, 'vote', 'Go! Touch the flag')
}
function build(s: State, d: Match, p: Player, i: Input) {
  const r = d.racers[p.id]
  if (i.jump && p.ground) announce(s, 'jump')
  walk(p, i, 8)
  floor(p)
  p.x = clamp(p.x, -7.85, 7.85)
  p.z = clamp(p.z, -25.5, 25.5)
  if (i.special) {
    r.choice = (r.choice + 1) % kinds.length
    announce(s, 'tick')
  }
  if (!i.action) return
  if (!free(d, p)) {
    announce(
      s,
      'boing',
      checks.includes(center(snap(p)).z)
        ? 'Keep checkpoints clear'
        : 'Tile already taken',
    )
    return
  }
  const tile = snap(p)
  const dir = Math.sign(-center(tile).x) || (s.round % 2 ? 1 : -1)
  const piece: Piece = {
    tile,
    dir,
    kind: r.choice,
    owner: p.id,
    round: s.round,
    windup: 0,
    active: 0,
    cool: 0,
  }
  const prev = d.pieces.findIndex(
    (a) => a.owner === p.id && a.round === s.round,
  )
  if (prev < 0) d.pieces.push(piece)
  else d.pieces[prev] = piece
  announce(s, 'pop', p.profile.name + ' placed ' + kinds[piece.kind])
}

function hit(s: State, d: Match, p: Player, dir: number, what: string) {
  const r = d.racers[p.id]
  if (r.done || r.guard > 0 || p.y < 0) return
  if (r.brace > 0) {
    r.guard = 0.46
    announce(s, 'guard', p.profile.name + ' blocked ' + what)
    return
  }
  r.stun = 0.5
  r.guard = 1.1
  r.dash = r.sticky = 0
  p.vy = 6.1
  p.vx = dir * 9
  p.vz = dir ? 3 : 8
  p.ground = false
  announce(s, 'kick', what + ' hit ' + p.profile.name)
}
function fire(s: State, d: Match, a: Piece) {
  a.active = durations[a.kind]
  a.cool = (a.kind === 4 ? 2.4 : 1.9) * (s.twist === 2 ? 0.33 : 1)
  if (a.kind === 4) {
    d.balls.push({ ...center(a.tile), y: 0.85, vx: 10 * a.dir, owner: a.owner })
    announce(s, 'fire')
  } else announce(s, 'boing')
}
function traps(s: State, d: Match) {
  for (const a of d.pieces) {
    if (!a.kind) continue
    const spot = center(a.tile)
    if (a.windup > 0) {
      a.windup = Math.max(0, a.windup - dt)
      if (!a.windup) fire(s, d, a)
    } else if (a.active > 0) a.active = Math.max(0, a.active - dt)
    else if (a.cool > 0) a.cool = Math.max(0, a.cool - dt)
    else if (
      a.kind !== 2 &&
      s.players.some(
        (p) =>
          !d.racers[p.id].done &&
          p.y >= 0 &&
          Math.abs(p.z - spot.z) < (a.kind === 4 ? 4.7 : 3.6) &&
          (a.kind === 4
            ? (p.x - spot.x) * a.dir >= -1
            : Math.abs(p.x - spot.x) < (s.twist === 3 ? 3.5 : 2.35)),
      )
    ) {
      a.windup = warnings[a.kind]
      announce(s, 'tick')
    }
    if (a.kind === 4 || (!a.active && a.kind !== 2)) continue
    for (const p of s.players) {
      const r = d.racers[p.id]
      if (r.done || p.y < 0) continue
      const x = p.x - spot.x,
        z = p.z - spot.z
      if (a.kind === 3) {
        const giant = s.twist === 3
        if (
          p.y < (giant ? 2.1 : 1.25) &&
          x * x + z * z < (giant ? 9 : 1.85 ** 2)
        )
          hit(s, d, p, a.dir, 'Glove')
      } else if (Math.abs(x) < 1.6 && Math.abs(z) < 1.5) {
        if (a.kind === 1 && p.y < 2.8 && !r.brace && !r.guard)
          p.x += a.dir * (s.twist === 5 ? -1 : 1) * dt * 7
        if (a.kind === 2 && p.ground && !r.dash && !r.guard) {
          if (!r.sticky) announce(s, 'pop', p.profile.name + ' stuck in honey')
          r.sticky = a.active ? 2 : 1.1
        }
      }
    }
  }
  for (let n = d.balls.length - 1; n >= 0; n--) {
    const b = d.balls[n]
    b.x += b.vx * dt
    const target = s.players.find(
      (p) =>
        !d.racers[p.id].done &&
        !d.racers[p.id].guard &&
        p.y >= 0 &&
        p.y < 1.3 &&
        (p.x - b.x) ** 2 + (p.z - b.z) ** 2 < 1,
    )
    if (target) hit(s, d, target, Math.sign(b.vx), 'Cannon')
    if (target || Math.abs(b.x) > 8.5) d.balls.splice(n, 1)
  }
}
// Finishers can spring their nearest ready trap in a rival's path.
// A short tell still gives the runner a chance to brace or jump.
function spring(s: State, d: Match, p: Player) {
  if (p.cool > 0) return
  let chosen: Piece | undefined,
    best = Infinity
  for (const a of d.pieces) {
    if (
      a.owner !== p.id ||
      !a.kind ||
      a.cool ||
      a.active ||
      (a.windup && a.windup <= 0.2)
    )
      continue
    const spot = center(a.tile)
    for (const q of s.players) {
      if (d.racers[q.id].done) continue
      const cost =
        (spot.z - q.z + 1.3) ** 2 + (a.kind === 4 ? 0 : (spot.x - q.x) ** 2)
      if (cost < best) {
        best = cost
        chosen = a
      }
    }
  }
  if (chosen) {
    chosen.windup = 0.2
    p.cool = 1.65
    announce(s, 'tick', p.profile.name + ' sprang ' + kinds[chosen.kind])
  }
}
function sprint(s: State, d: Match, p: Player, i: Input, n: number) {
  const r = d.racers[p.id]
  if (r.done) {
    if (i.action) spring(s, d, p)
    return
  }
  r.dash = Math.max(0, r.dash - dt)
  r.guard = Math.max(0, r.guard - dt)
  r.sticky = Math.max(0, r.sticky - dt)
  r.stun = Math.max(0, r.stun - dt)
  r.brace = Math.max(0, r.brace - dt)
  r.braceCool = Math.max(0, r.braceCool - dt)
  if (r.reload && (r.reload = Math.max(0, r.reload - dt)) === 0) {
    r.charges++
    if (s.twist === 1 && r.charges < 2) r.reload = 3.25
  }
  // A short grace period on the lip keeps a last-frame jump or dash fair.
  const falling = p.y < -0.16 || (p.y < 0 && p.vy < -2.7)
  if (!falling && !r.stun) {
    const m = Math.hypot(i.x, i.z)
    if (m > 0.05) p.angle = Math.atan2(-i.x, -i.z)
    if (i.special && !r.braceCool) {
      r.brace = 0.82
      r.braceCool = 2.6
      announce(s, 'guard')
    }
    if (i.action && r.charges && !r.dash) {
      p.y = Math.max(0, p.y)
      r.charges--
      r.reload ||= 3.25
      r.sticky = 0
      r.dash = 0.36
      p.vx = -Math.sin(p.angle) * 12
      p.vz = -Math.cos(p.angle) * 12
      announce(s, 'dash')
    }
    if (i.jump && (p.ground || p.y < 0)) {
      p.y = Math.max(0, p.y)
      p.vy = s.twist === 0 ? 12 : 9.9
      p.ground = false
      announce(s, 'jump')
    }
    if (!r.dash) {
      const speed =
        (r.sticky ? 1.45 : r.brace ? 2.4 : 4.2) *
        (s.twist === 4 && p.ground ? 0.58 : 1)
      const a = p.ground ? (d.arena === 0 ? 0.095 : 0.48) : 0.19
      p.vx += ((speed * i.x) / Math.max(m, 1) - p.vx) * a
      p.vz += ((speed * i.z) / Math.max(m, 1) - p.vz) * a
    }
  }
  if (!falling && !r.brace && !r.guard) p.x += d.wind * dt
  p.x += p.vx * dt
  p.z = clamp(p.z + p.vz * dt, -25.5, 25.5)
  const land = Math.abs(p.x) < 8 && (Math.abs(p.z) >= 19.5 || solid(d, snap(p)))
  const above = p.y >= 0
  p.vy -= (s.twist === 0 ? 14 : 19) * dt
  p.y += p.vy * dt
  if (above && (land || (r.dash && Math.abs(p.x) < 8))) floor(p)
  else p.ground = false
  if (p.y < -3.7) {
    reset(p, n, r.checkpoint)
    r.falls++
    r.lane = -1
    r.stun = 0
    r.guard = 1.15
    r.sticky = r.dash = r.brace = 0
    if (s.phase === 'play') p.stat++
    announce(
      s,
      'splash',
      p.profile.name +
        ' fell • ' +
        (r.checkpoint ? 'Checkpoint ' + r.checkpoint : 'Back to start'),
    )
    return
  }
  if (!land || p.y < 0) return
  if (
    p.ground &&
    r.reload &&
    !r.dash &&
    Math.abs(p.z) < 19.5 &&
    d.pieces.some((a) => !a.kind && a.tile === snap(p))
  ) {
    r.charges = s.twist === 1 ? 2 : 1
    r.reload = 0
    announce(s, 'pop', p.profile.name + ' • Platform recharged dash')
  }
  if (Math.abs(d.lava - p.z) < 0.75 && p.y < 1.15) hit(s, d, p, 0, 'Lava')
  if (r.checkpoint < 2 && p.z <= checks[r.checkpoint]) {
    r.checkpoint++
    r.lane = -1
    announce(s, 'catch', p.profile.name + ' • Checkpoint ' + r.checkpoint)
  }
  if (p.z <= -22 && Math.abs(p.x) <= 2.2) {
    r.done = true
    r.sticky = r.brace = r.dash = r.stun = 0
    Object.assign(p, body(p.x, p.z), { ground: true, angle: Math.PI })
    const first = s.players.every((q) => q === p || !d.racers[q.id].done)
    announce(
      s,
      'catch',
      p.profile.name + ' reached the flag!',
      first ? p : undefined,
    )
  }
}
function end(s: State, d: Match) {
  const finishers = s.players.filter((p) => d.racers[p.id].done)
  if (finishers.length === s.players.length)
    return finishRound(s, '', 'All through • Nobody scores')
  if (!finishers.length)
    return finishRound(s, '', 'Time up • Nobody reached the flag')
  for (const p of finishers) p.score++
  finishRound(
    s,
    finishers.length === 1 ? finishers[0].id : '',
    finishers.map((p) => p.profile.name).join(' + ') + ' • +1 each',
  )
}
function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  d.ticks++
  if (d.stage === 'build') {
    for (const p of s.players) build(s, d, p, inputs[p.id])
    if (s.time <= (s.phase === 'warm' ? 13 : 0) + 1e-6) race(s, d)
    return
  }
  if (d.arena === 1) d.wind = Math.sin(d.ticks / 21) * 3.4
  if (d.arena === 2) d.lava = -22 + ((d.ticks * 0.22) % 44)
  traps(s, d)
  s.players.forEach((p, n) => sprint(s, d, p, inputs[p.id], n))
  if (
    s.phase === 'play' &&
    (s.time <= 1e-6 || s.players.every((p) => d.racers[p.id].done))
  )
    end(s, d)
}

// Prefer the landing zones on each side of a gap. A platform instead
// gives a private route around a crowd of traps if that lane stays clear.
function builder(s: State, d: Match, p: Player, n: number) {
  if (d.pieces.some((a) => a.owner === p.id && a.round === s.round))
    return idle()
  const seed = (s.frame - d.ticks + 31 * n + 59 * s.round) >>> 0
  const kind =
    s.phase === 'warm'
      ? n === 1
        ? 3
        : 1
      : [3, 4, 1, 2, 3, 4, 1, 0, 3][seed % 9]
  let tile = -1,
    best = -Infinity
  for (let t = 0; t < 65; t++) {
    if ((t >= 20 && t < 25) || (t >= 40 && t < 45)) continue
    const score =
      (s.phase === 'warm' && t === (n === 1 ? 17 : 46) ? 100 : 0) +
      (kind === 0
        ? !base(t)
          ? 5
          : 0
        : kind === 4
          ? Math.abs((t % 5) - 2) * 1.4
          : 2 - Math.abs((t % 5) - 2)) +
      (base(t) && !base(t - 5) && t >= 5 ? 1.8 : 0) +
      (Math.imul(t + seed, 0x9e3779b9) >>> 0) / 1e9
    if (score > best && !d.pieces.some((a) => a.tile === t)) {
      tile = t
      best = score
    }
  }
  if (tile < 0) return idle()
  const i = towards(p, center(tile))
  i.special = d.racers[p.id].choice !== kind
  i.action = !i.special && snap(p) === tile
  return i
}

// Pick a new line from the current checkpoint. The shortest route is
// rarely the safest, especially once there are two or three dozen traps.
function line(s: State, d: Match, p: Player, r: Racer, n: number) {
  const first = r.checkpoint * 20 + (r.checkpoint ? 5 : 0)
  const last = r.checkpoint === 2 ? 65 : first + (r.checkpoint ? 15 : 20)
  const seed = s.frame - d.ticks + 111 * n + 17 * r.falls
  let lane = 2,
    best = Infinity
  for (let l = 0; l < 5; l++) {
    let risk =
      Math.abs(p.x - (l - 2) * 3.2) * 0.36 +
      (Math.imul(l + seed, 0x9e3779b9) >>> 0) / 1.3e9
    for (let t = first + l; t < last; t += 5) {
      const a = d.pieces.find((a) => a.tile === t)
      if (a) risk += [0, 1.2, 0.8, 2.2, 0.6][a.kind]
      else if (!base(t)) risk += 1.5
    }
    if (risk < best) {
      lane = l
      best = risk
    }
  }
  return lane
}
function runner(s: State, d: Match, p: Player, r: Racer, n: number) {
  const i = idle()
  if (r.done) {
    i.action = d.ticks % 21 === n
    return i
  }
  if (p.y < 0 || r.stun > 0) return i
  if (r.lane < 0) r.lane = line(s, d, p, r, n)
  const goal = p.z < -17.7 ? 0 : (r.lane - 2) * 3.2
  i.x = clamp((goal - p.x) * 0.94 - p.vx * 0.11 - d.wind * 0.13, -1, 1)
  i.z =
    Math.abs(p.x - goal) > 2.1 &&
    (p.z > 20 || p.z < -19.6 || checks.some((z) => Math.abs(p.z - z) < 1.3))
      ? 0
      : -1
  if (!i.z && p.z <= -22 && Math.abs(p.x) <= 2.2) i.z = -1
  const upcoming = snap({ x: p.x + p.vx * 0.2, z: p.z - 1.18 })
  const gap = Math.abs(p.z - 1.18) < 19.5 && !solid(d, upcoming)
  const lava = p.z - d.lava
  const danger = d.pieces.some(
    (a) =>
      a.tile === upcoming && (a.kind === 2 || a.kind === 3 || a.kind === 1),
  )
  if (p.ground && i.z && (gap || danger || (lava > 0 && lava < 5.8))) {
    i.jump = true
    i.action =
      r.charges > 0 &&
      gap &&
      (s.twist === 4 || r.sticky > 0 || Math.abs(p.vz) < 3.3)
  }
  if (
    !r.braceCool &&
    (d.balls.some(
      (b) => Math.abs(p.z - b.z) < 1.8 && Math.abs(p.x - b.x) < 2.4,
    ) ||
      d.pieces.some(
        (a) =>
          a.tile === snap(p) &&
          (a.kind === 1 || a.kind === 3) &&
          (a.active || a.windup),
      ))
  )
    i.special = true
  return i
}
function bot(s: State, p: Player, n: number) {
  const d = s.data as Match
  if (!d.racers?.[p.id] || (s.phase !== 'warm' && s.phase !== 'play'))
    return idle()
  return d.stage === 'build'
    ? builder(s, d, p, n)
    : runner(s, d, p, d.racers[p.id], n)
}
export const rules: Rules = {
  rounds: 12,
  total: true,
  coop: false,
  twists: [
    'Moon jumps',
    'Double dash',
    'Rapid fire',
    'Giant gloves',
    'Sticky floors',
    'Reverse fans',
  ],
  pictures: ['🌙', '💨', '🔥', '🥊', '🍯', '🌀'],
  start,
  step,
  bot,
}
