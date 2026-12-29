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
  type Point,
  type Player,
  type State,
} from '../../kit/types'

export const mattress = { x: -5, z: 0, w: 4, depth: 5, h: 0.5 }
export const darkTime = (s: State) => (s.twist === 5 ? 24 : 17)
export const blast = (s: State) => (s.twist === 2 ? 4.4 : 2.5)
const origin = { x: 0, z: 0 }
type Spot = Pick<Point, 'x' | 'z'>
export type Block = Point & {
  owner: string
  angle: number
  ramp: boolean
  w: number
  depth: number
  h: number
  hp: number
  life: number
}
export type Shot = Point & {
  owner: string
  sock: boolean
  start: Point
  end: Point
  life: number
  duration: number
  target: string
}
export type Burst = Point & { life: number; sock: boolean; owner: string }
const crewMember = () => ({
  hp: 3,
  out: false,
  respawn: 0,
  shield: 0,
  hit: 0,
  build: 0,
  wall: false,
  ramp: false,
  jump: false,
  pillow: false,
  sock: false,
  active: false,
  kos: 0,
  hits: 0,
  blocks: 0,
  blocked: 0,
  exposure: 0,
  attacker: '',
  credit: 0,
  watch: 0,
  train: 0,
  reason: '',
})
export type Crew = ReturnType<typeof crewMember>
export type Match = {
  arena: number
  ticks: number
  dark: boolean
  radius: number
  crew: Record<string, Crew>
  blocks: Block[]
  shots: Shot[]
  bursts: Burst[]
  targets: Point[]
  finished: boolean
  victor: string
  reason: string
}
export function effects(d: Match) {
  const phase = d.ticks % 210
  return {
    train:
      d.arena === 1 && phase >= 120 ? -13 + ((phase - 120) * 26) / 89 : null,
    wind: d.arena === 2 && phase >= 120 ? 4.8 : 0,
    warning: d.arena !== 0 && phase >= 90 && phase < 120,
  }
}

function start(s: State) {
  const warm = s.phase === 'warm'
  const night = Math.max(0, s.round - 1)
  const d: Match = {
    // The twist pairings repeat every three nights, so shift the rooms.
    arena: (night + Math.floor(night / 3)) % 3,
    ticks: 0,
    dark: false,
    radius: 14.2,
    crew: {},
    blocks: [],
    shots: [],
    bursts: [],
    targets: [],
    finished: false,
    victor: '',
    reason: '',
  }
  s.data = d
  s.time = warm ? 25 : 56
  s.focusTime = 0
  s.players.forEach((p, n) => {
    const angle = (2 * Math.PI * n) / s.players.length
    const x = warm ? [0, -6, 6][n] : 7 * Math.sin(angle)
    Object.assign(p, body(x, warm ? 7 : 7 * Math.cos(angle)), {
      angle: warm ? 0 : angle,
      ground: true,
      cool: 0,
    })
    d.crew[p.id] = crewMember()
    if (warm) d.targets.push({ x, y: 0, z: -4 })
  })
}

// Coordinates of a point across and along the cushion. Ramps rise toward -Z
// in local space, the same direction the critter faces when building.
function local(b: Block, p: Spot) {
  const x = p.x - b.x,
    z = p.z - b.z
  const c = Math.cos(b.angle),
    sn = Math.sin(b.angle)
  return { across: x * c - z * sn, along: -x * sn - z * c }
}
function surface(b: Block, along: number) {
  return b.y + b.h * (b.ramp ? clamp(0.5 + along / b.depth, 0, 1) : 1)
}
function inside(b: Block, p: Spot, pad: number) {
  const { across, along } = local(b, p)
  return Math.abs(across) < b.w / 2 + pad && Math.abs(along) < b.depth / 2 + pad
}
// Check both oriented rectangles' axes so diagonal walls meet cleanly.
function separated(a: Block, b: Block) {
  const { across, along } = local(a, b)
  const c = Math.abs(Math.cos(a.angle - b.angle)),
    sn = Math.abs(Math.sin(a.angle - b.angle))
  return (
    2 * Math.abs(across) >= a.w + c * b.w + sn * b.depth ||
    2 * Math.abs(along) >= a.depth + c * b.depth + sn * b.w
  )
}
const intersects = (a: Block, b: Block) => !separated(a, b) && !separated(b, a)
const bed: Block = {
  ...mattress,
  y: 0,
  angle: 0,
  owner: '',
  ramp: false,
  hp: 0,
  life: 0,
}

export function placement(s: State, p: Player): Block | null {
  const d = s.data as Match
  const ramp = !p.ground
  const reach = ramp ? 2.12 : 1.65
  const b: Block = {
    x: p.x - Math.sin(p.angle) * reach,
    z: p.z - Math.cos(p.angle) * reach,
    y: 0,
    angle: p.angle,
    w: ramp ? 2.65 : 3.6,
    depth: ramp ? 4 : 0.9,
    h: ramp ? 2.55 : s.twist === 1 ? 4.6 : 2.3,
    ramp,
    life: 10,
    hp: 2,
    owner: p.id,
  }
  const sn = Math.abs(Math.sin(b.angle)),
    c = Math.abs(Math.cos(b.angle))
  if (
    Math.abs(b.x) + (b.w * c + b.depth * sn) / 2 > 10 ||
    Math.abs(b.z) + (b.depth * c + b.w * sn) / 2 > 10 ||
    (d.arena === 0 && intersects(b, bed)) ||
    d.blocks.some((a) => a.owner !== p.id && intersects(b, a)) ||
    s.players.some((q) => q !== p && !d.crew[q.id].out && inside(b, q, 0.45)) ||
    d.targets.some((q) => inside(b, q, 0.45))
  )
    return null
  return b
}

function build(s: State, d: Match, p: Player, c: Crew) {
  const b = placement(s, p)
  if (!b) {
    if (!p.bot) announce(s, 'click')
    return
  }
  d.blocks = d.blocks.filter((a) => !intersects(b, a))
  if (d.blocks.filter((a) => a.owner === p.id).length >= 3)
    d.blocks.splice(
      d.blocks.findIndex((a) => a.owner === p.id),
      1,
    )
  d.blocks.push(b)
  c.blocks++
  c[b.ramp ? 'ramp' : 'wall'] = true
  c.build = s.twist === 3 || s.phase === 'warm' ? 0 : 2.4
  announce(
    s,
    b.ramp ? 'boing' : 'guard',
    s.phase === 'warm'
      ? b.ramp
        ? 'Ramp ready! Run up it'
        : 'Wall up! Jump to lob'
      : '',
  )
}

// Assist a forward-facing shot, then keep the launch point and destination
// fixed. A sidestep after the throw is a real dodge.
export function aim(s: State, p: Player): Shot {
  const d = s.data as Match
  const sock = !p.ground
  const x = -Math.sin(p.angle),
    z = -Math.cos(p.angle)
  let best = Infinity,
    target = '',
    dest: Point | undefined
  const consider = (q: Point | Player, id: string) => {
    const gap = distance(p, q)
    const forward = ((q.x - p.x) * x + (q.z - p.z) * z) / (gap || 1)
    if (gap > 15 || forward < 0.65) return
    const score = gap + (1 - forward) * 11
    if (score >= best) return
    best = score
    // Lead steady movement a little. Even at full sprint a change of
    // direction after launch still beats a long shot.
    if ('vx' in q) {
      const lead = Math.min(
        sock ? 0.36 : 0.04 + gap / 32,
        2.1 / Math.max(1, Math.hypot(q.vx, q.vz)),
      )
      dest = { x: q.x + q.vx * lead, y: q.y, z: q.z + q.vz * lead }
    } else dest = q
    target = id
  }
  if (s.phase === 'warm') d.targets.forEach((t, i) => consider(t, 'target' + i))
  else
    for (const q of s.players)
      if (q !== p && !d.crew[q.id].out) consider(q, q.id)
  const reach = sock ? 8 : 15
  const start = { x: p.x, y: p.y + 1.1, z: p.z }
  const end = {
    x: clamp(dest?.x ?? p.x + reach * x, -10, 10),
    z: clamp(dest?.z ?? p.z + reach * z, -10, 10),
    y: sock ? 0.15 : (dest?.y ?? p.y) + 1.05,
  }
  if (sock) {
    for (const b of d.blocks)
      if (inside(b, end, 0)) end.y = surface(b, local(b, end).along) + 0.15
    if (d.arena === 0 && inside(bed, end, 0)) end.y = mattress.h + 0.15
  }
  const duration = sock
    ? 0.78 + distance(p, end) * 0.016
    : 0.08 + distance(p, end) / 23
  return {
    ...start,
    owner: p.id,
    sock,
    start,
    end,
    life: duration,
    duration,
    target,
  }
}
export function point(a: Shot, t: number): Point {
  // A sock rises steeply and drops behind a cushion. Both the dotted
  // preview and the live bomb use the same horizontal easing.
  const u = a.sock ? t * t * (3 - 2 * t) : t
  return {
    x: a.start.x * (1 - u) + a.end.x * u,
    z: a.start.z * (1 - u) + a.end.z * u,
    y: a.start.y * (1 - t) + a.end.y * t + (a.sock ? 18 * t * (1 - t) : 0),
  }
}

function fire(s: State, d: Match, p: Player, c: Crew) {
  const a = aim(s, p)
  d.shots.push(a)
  c[a.sock ? 'sock' : 'pillow'] = true
  p.cool = (a.sock ? 1.8 : 1.25) * (s.twist === 4 ? 0.4 : 1)
  announce(s, a.sock ? 'throw' : 'fire')
}

function nextView(s: State, d: Match, c: Crew) {
  for (let i = 0; i < s.players.length; i++) {
    c.watch = (c.watch + 1) % s.players.length
    if (!d.crew[s.players[c.watch].id].out) break
  }
}
function restore(s: State, d: Match, p: Player, c: Crew) {
  // Put a returning player in an open corner, far from incoming fire.
  let best = -1
  for (const x of [-7, 0, 7])
    for (const z of [-7, 0, 7]) {
      if (!x && !z) continue
      const pos = { x, z }
      if (d.arena === 0 && inside(bed, pos, 0.5)) continue
      let space = 30
      for (const q of s.players)
        if (q !== p && !d.crew[q.id].out)
          space = Math.min(space, distance(pos, q))
      if (d.blocks.some((b) => inside(b, pos, 0.5))) space *= 0.01
      if (space > best) {
        best = space
        Object.assign(p, body(x, z), { angle: Math.atan2(x, z), ground: true })
      }
    }
  d.blocks = d.blocks.filter((b) => !inside(b, p, 0.5))
  Object.assign(c, {
    hp: 3,
    out: false,
    respawn: 0,
    shield: 1.5,
    hit: 0,
    build: 0,
    reason: '',
    credit: 0,
    attacker: '',
  })
  p.cool = 0
  announce(s, 'boing')
}

function hurt(s: State, d: Match, q: Player, a?: Shot) {
  const c = d.crew[q.id]
  if (c.out || c.hit || c.shield) return
  c.hp--
  c.hit = 0.45
  if (a) {
    d.crew[a.owner].hits++
    c.attacker = a.owner
    c.credit = 3
    const push = towards(a.start, q)
    q.vx = push.x * 12
    q.vz = push.z * 12
    q.vy = 5
    q.ground = false
  }
  const killer = s.players.find((p) => p.id === c.attacker && c.credit > 0)
  if (c.hp > 0) {
    const reason =
      a && killer
        ? killer.profile.name + ' hit ' + q.profile.name
        : q.profile.name + ' in the dark'
    announce(s, 'hit', reason + ' • ' + c.hp + ' left')
    return
  }
  if (killer) {
    killer.score += 2
    killer.stat++
    d.crew[killer.id].kos++
  }
  c.reason =
    a && killer
      ? (a.sock ? 'Sock bomb' : 'Pillow') + ' from ' + killer.profile.name
      : 'Lost in the dark'
  c.out = true
  c.respawn = d.dark ? 0 : 2
  q.vx = q.vy = q.vz = 0
  nextView(s, d, c)
  const msg = killer
    ? killer.profile.name +
      ' got ' +
      q.profile.name +
      (a ? '' : ' in the dark') +
      '! +2'
    : q.profile.name + ' vanished in the dark!'
  announce(s, 'caught', msg, q)
}

function damageBlock(s: State, d: Match, b: Block) {
  const name = s.players.find((p) => p.id === b.owner)!.profile.name
  const piece = name + (b.ramp ? '’s ramp' : '’s wall')
  if (--b.hp <= 0) {
    d.blocks.splice(d.blocks.indexOf(b), 1)
    announce(s, 'kick', piece + ' popped!')
  } else announce(s, 'guard', piece + ' blocked a shot!')
}

function blocked(d: Match, a: Point) {
  return d.blocks.find((b) => {
    const { across, along } = local(b, a)
    return (
      Math.abs(across) < b.w / 2 + 0.14 &&
      Math.abs(along) < b.depth / 2 + 0.14 &&
      a.y < surface(b, along) + 0.14
    )
  })
}

// Fraction of the preview arc visible before hitting current cover.
// The projectile checks afresh in flight as walls appear and disappear.
export function intercept(d: Match, a: Shot) {
  if (d.blocks.length) {
    for (let t = dt / a.duration; t < 1; t += dt / a.duration) {
      if (blocked(d, point(a, t))) return t
    }
  }
  return 1
}
function projectiles(s: State, d: Match) {
  d.bursts = d.bursts.filter((b) => (b.life -= dt) > 0)
  d.shots = d.shots.filter((a) => {
    a.life = Math.max(0, a.life - dt)
    Object.assign(a, point(a, 1 - a.life / a.duration))
    const cover = blocked(d, a)
    const direct = (q: Point) =>
      Math.abs(a.y - q.y - 1) < 1.1 && distance(q, a) < 0.96
    const warm = s.phase === 'warm'
    const victim =
      !warm && !cover && !a.sock
        ? s.players.find(
            (q) => q.id !== a.owner && !d.crew[q.id].out && direct(q),
          )
        : undefined
    const practice = warm && !cover && !a.sock && d.targets.some(direct)
    if (!cover && !victim && !practice && a.life > 0) return true
    const radius = blast(s)
    const splashed = (q: Point) =>
      distance(a, q) < radius && Math.abs(q.y + 0.8 - a.y) < radius
    d.bursts.push({
      x: a.x,
      y: a.y,
      z: a.z,
      owner: a.owner,
      sock: a.sock,
      life: 0.42,
    })
    if (a.sock) {
      announce(s, 'splat')
      for (const b of d.blocks.slice())
        if (inside(b, a, radius * 0.7)) damageBlock(s, d, b)
    } else if (cover) {
      if (a.owner !== cover.owner) d.crew[cover.owner].blocked++
      damageBlock(s, d, cover)
    }
    if (warm) {
      if (practice || (a.sock && d.targets.some(splashed))) {
        d.crew[a.owner].hits++
        announce(s, 'hit', 'Bullseye!')
      }
    } else if (a.sock) {
      for (const q of s.players)
        if (q.id !== a.owner && splashed(q)) hurt(s, d, q, a)
    } else if (victim) hurt(s, d, victim, a)
    return false
  })
}

// A small step tolerance lets a walker follow the slope, but not walk
// through the high end or the sides of a fort.
function resolve(p: Player, d: Match, feet: number) {
  let y = 0
  for (const b of d.blocks) {
    const { across, along } = local(b, p)
    const dx = b.w / 2 + 0.4 - Math.abs(across),
      dz = b.depth / 2 + 0.4 - Math.abs(along)
    if (dx <= 0 || dz <= 0) continue
    const top = surface(b, along)
    if (feet + 0.22 >= top) {
      y = Math.max(top, y)
      continue
    }
    const c = Math.cos(b.angle),
      sn = Math.sin(b.angle)
    const pushX = dx < dz ? dx * Math.sign(across || 1) : 0,
      pushZ = dz <= dx ? dz * Math.sign(along || 1) : 0
    p.x += pushX * c - pushZ * sn
    p.z -= pushX * sn + pushZ * c
  }
  p.x = clamp(p.x, -9.65, 9.65)
  p.z = clamp(p.z, -9.65, 9.65)
  if (p.ground && p.vy < 0 && p.y - y < 0.2) p.y = y
  floor(p, y)
}

function move(
  s: State,
  d: Match,
  p: Player,
  i: Input,
  e: ReturnType<typeof effects>,
) {
  const c = d.crew[p.id]
  if (c.out) {
    if (c.respawn > 0 && (c.respawn -= dt) <= 0) restore(s, d, p, c)
    else if (i.action || d.crew[s.players[c.watch].id].out) nextView(s, d, c)
    return
  }
  for (const k of ['shield', 'hit', 'build', 'credit', 'train'] as const)
    c[k] = Math.max(0, c[k] - dt)
  if (i.action || i.special || i.jump || Math.hypot(i.x, i.z) > 0.1)
    c.active = true
  if (p.cool > 0 && p.cool <= dt) announce(s, 'load')
  if (i.jump && p.ground) {
    c.jump = true
    announce(s, 'jump')
  }
  const feet = p.y
  walk(p, i, 6.2, s.twist === 0 ? 11 : 24, 9.6)
  p.x += e.wind * dt
  for (const q of s.players) {
    if (q === p || d.crew[q.id].out || Math.abs(p.y - q.y) > 1.5) continue
    const gap = distance(p, q)
    if (gap < 1.1) {
      p.x += ((p.x - q.x || (!gap ? 1 : 0)) * (1.1 - gap)) / (gap || 1)
      p.z += ((p.z - q.z) * (1.1 - gap)) / (gap || 1)
    }
  }
  resolve(p, d, feet)
  if (d.arena === 0 && inside(bed, p, 0) && p.y <= mattress.h && p.vy <= 0) {
    p.y = mattress.h
    p.vy = 14
    p.ground = false
    announce(s, 'boing')
  }
  if (
    e.train !== null &&
    !c.train &&
    Math.abs(p.x - e.train) < 1.85 &&
    Math.abs(p.z) < 1.05 &&
    p.y < 1.45
  ) {
    c.train = 1
    p.vx = 16
    p.vy = 10
    p.ground = false
    announce(s, 'horn', p.profile.name + ' caught the train!')
  }
  if (!s.time) return
  if (i.action && !c.build) build(s, d, p, c)
  if (i.special && !p.cool) fire(s, d, p, c)
}

function finish(s: State, d: Match) {
  const left = s.players.filter(
    (p) =>
      !d.crew[p.id].out &&
      d.crew[p.id].active &&
      distance(origin, p) <= d.radius,
  )
  const hp = (p: Player) => d.crew[p.id].hp
  left.sort(
    (a, b) => hp(b) - hp(a) || distance(a, origin) - distance(b, origin),
  )
  const [first, second] = left
  const tied =
    second &&
    hp(first) === hp(second) &&
    Math.abs(distance(first, origin) - distance(second, origin)) < 0.01
  const victor = tied ? undefined : first
  const reason = !second
    ? 'last in the light'
    : hp(first) > hp(second)
      ? 'most hearts'
      : 'closest to the light'
  if (victor) victor.score += 3
  d.finished = true
  d.victor = victor?.id ?? 'tie'
  d.reason = victor
    ? victor.profile.name + ' +3 • ' + reason
    : tied
      ? 'Dead heat by the lamp'
      : 'Nobody left in the light'
  s.time = 2.4
  announce(s, 'bell', d.reason, victor)
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.finished) {
    if (!s.time) finishRound(s, d.victor, d.reason)
    return
  }
  d.ticks++
  const warm = s.phase === 'warm'
  const dark = darkTime(s)
  if (!warm && s.time <= dark) {
    if (!d.dark) {
      d.dark = true
      for (const p of s.players) {
        const c = d.crew[p.id]
        if (c.out) restore(s, d, p, c)
        c.hp = 3
      }
      announce(s, 'bell', 'Last life! Stay in the light')
    }
    d.radius = 1.75 + (12.45 * s.time) / dark
  }
  const e = effects(d)
  if (e.warning && d.ticks % 210 === 90)
    announce(
      s,
      d.arena === 1 ? 'horn' : 'dash',
      d.arena === 1 ? 'Train coming!' : 'Fan starting!',
    )
  d.blocks = d.blocks.filter((b) => (b.life -= dt) > 0)
  const train = e.train
  if (train !== null)
    d.blocks = d.blocks.filter((b) => !inside(b, { x: train, z: 0 }, 0.72))
  for (const p of s.players) move(s, d, p, inputs[p.id], e)
  projectiles(s, d)
  if (warm || !d.dark) return
  for (const p of s.players) {
    const c = d.crew[p.id]
    if (distance(p, origin) <= d.radius) c.exposure = 0
    else if ((c.exposure += dt) >= 1) {
      c.exposure = 0
      hurt(s, d, p)
    }
  }
  const left = s.players.filter((p) => !d.crew[p.id].out)
  // The last throw might trade KOs. A lone player knocked outside the
  // circle still has time to scramble back to the lamp before the horn.
  const safe = left.length === 1 && distance(left[0], origin) <= d.radius
  if (!s.time || (!d.shots.length && (!left.length || safe))) finish(s, d)
}

// Bots play by the same input contract. Run across a loaded cannon's line,
// turn in to shoot and use a jump shot when an opponent is behind cover.
function bot(s: State, p: Player, n: number): Input {
  const d = s.data as Match
  const c = d.crew?.[p.id]
  if (s.phase !== 'play' || !c || c.out || d.finished) return idle()
  let q: Player | undefined,
    range = Infinity
  for (const rival of s.players) {
    if (rival === p || d.crew[rival.id].out) continue
    const gap = distance(p, rival)
    if (gap < range) {
      range = gap
      q = rival
    }
  }
  const home = towards(p, origin)
  if (!q) return home
  const i = towards(p, q)
  const phase = s.frame + n * 47
  const edge = distance(p, origin) > Math.min(8.3, d.radius - 1)
  if (d.dark && edge) return home
  const incoming = d.shots.find(
    (a) =>
      a.owner !== p.id &&
      a.life < a.duration - 0.25 &&
      distance(p, a.end) < (a.sock ? blast(s) : 1.5),
  )
  if (
    incoming &&
    !incoming.sock &&
    p.ground &&
    range > 3 &&
    !c.build &&
    phase % 5 !== 0
  ) {
    const wall = towards(p, incoming.start)
    wall.action = true
    return wall
  }
  const ready =
    p.cool <= dt &&
    d.ticks >= 114 + 9 * n &&
    range < 13.5 &&
    !d.crew[q.id].shield
  if (ready && phase % 5 === 0 && q.y < 1.4 && !incoming) {
    let cover = false
    for (let j = 1; j < range; j += 0.5) {
      if (blocked(d, { x: p.x + i.x * j, y: p.y + 1, z: p.z + i.z * j })) {
        cover = true
        break
      }
    }
    i.jump = p.ground && (cover || phase % 4 === 1)
    i.special = !i.jump
    return i
  }
  if (edge && !incoming) return home
  if (incoming?.sock) return towards(incoming.end, p)
  if (range > 8 && !incoming) {
    i.jump = p.ground && phase % 67 === 0
    i.action = i.jump && !c.build
    return i
  }
  const spin = Math.floor(phase / 42) % 2 ? 1 : -1
  const approach = range < 4 ? -0.7 : range > 6 ? 0.55 : 0
  const input = idle()
  input.x = i.x * approach + i.z * spin
  input.z = i.z * approach - i.x * spin
  input.jump = (!!incoming || phase % 126 === 0) && p.ground
  if (phase % 126 === 0 && !c.build) input.action = true
  return input
}

export const rules: Rules = {
  rounds: 9,
  total: true,
  coop: false,
  start,
  step,
  bot,
  twists: [
    'Moon jumps',
    'Double-height walls',
    'Giant sock blasts',
    'Instant cushions',
    'Rapid fire',
    'Early darkness',
  ],
  pictures: ['🌙', '🧱', '🧦', '⚡', '💥', '🌑'],
}
