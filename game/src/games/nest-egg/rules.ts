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

export const homeRadius = 4,
  hubRadius = 4,
  padRadius = 0.85,
  maxHP = 4,
  eggHP = 10
const origin = { x: 0, y: 0, z: 0 }
const span = 5,
  width = 2.6,
  startRadius = 17,
  lastRadius = 10.5
const speed = 5.8
export const swingTime = 1.35
export const driftTime = (s: State) => (s.twist === 5 ? 32 : 18)

export type Home = Point & {
  owner: string
  angle: number
  egg: Point
  pad: Point
  spring: number
}
export type Pickup = Point & { owner: string; gold: boolean; cool: number }
export type Block = Point & {
  owner: string
  angle: number
  w: number
  depth: number
  lane: number
  index: number
  life: number
}
const fledgling = (warm: boolean) => ({
  hp: maxHP,
  out: false,
  respawn: 0,
  shield: 0,
  hit: 0,
  swing: 0,
  egg: eggHP,
  armour: 0,
  crack: 0,
  twigs: warm ? 8 : 5,
  gold: 0,
  gear: false,
  blocks: 0,
  hits: 0,
  kos: 0,
  eggs: 0,
  jump: false,
  active: false,
  watch: 0,
  reason: '',
  attacker: '',
  credit: 0,
  build: 0,
  falls: 0,
  launch: 0,
  gears: 0,
})
export type Crew = ReturnType<typeof fledgling>
export type Match = {
  arena: number
  ticks: number
  radius: number
  wind: number
  warning: boolean
  drift: boolean
  spawnYaw: Record<string, number>
  homes: Home[]
  targets: Point[]
  blocks: Block[]
  pickups: Pickup[]
  crew: Record<string, Crew>
  finished: boolean
  victor: string
  reason: string
}

function spot(angle: number, r: number, x = 0): Point {
  const u = Math.sin(angle),
    v = Math.cos(angle)
  return { x: u * r + v * x, z: v * r - u * x, y: 0 }
}
function radial(p: Point, h: Home) {
  return p.x * Math.sin(h.angle) + p.z * Math.cos(h.angle)
}
function across(p: Point, h: Home) {
  return p.x * Math.cos(h.angle) - p.z * Math.sin(h.angle)
}
function spawn(p: Player, h: Home, r: number) {
  const q = spot(h.angle, r + 1)
  Object.assign(p, body(q.x, q.z), { angle: h.angle, ground: true, cool: 0 })
}
function start(s: State) {
  const warm = s.phase === 'warm'
  const flight = Math.max(0, s.round - 1)
  const d: Match = {
    arena: (flight + Math.floor(flight / 3)) % 3,
    ticks: 0,
    radius: startRadius,
    wind: 0,
    warning: false,
    drift: false,
    spawnYaw: {},
    homes: [],
    targets: [],
    blocks: [],
    pickups: [],
    crew: {},
    finished: false,
    victor: '',
    reason: '',
  }
  s.data = d
  s.time = warm ? 25 : 46
  s.focusTime = 0
  const { radius: r } = d
  s.players.forEach((p, n) => {
    const angle = (2 * Math.PI * n) / s.players.length
    const h = {
      ...spot(angle, r),
      owner: p.id,
      angle,
      egg: spot(angle, r - 0.3, 1.3),
      pad: spot(angle, r - 3.25),
      spring: 0,
    }
    d.homes.push(h)
    d.spawnYaw[p.id] = angle
    d.crew[p.id] = fledgling(warm)
    if (s.twist === 4) d.crew[p.id].armour = 2
    spawn(p, h, r)
    if (warm) d.targets.push(spot(angle, 1.35))
    for (const q of [spot(angle, r, -2.5), spot(angle, r + 2.25, 1.8)])
      d.pickups.push({ ...q, owner: p.id, gold: false, cool: 0 })
    d.pickups.push({ ...spot(angle, 3.2), owner: '', gold: true, cool: 0 })
  })
  if (!warm) d.pickups.push({ ...origin, gold: true, owner: '', cool: 0 })
}

// Five stable sockets per lane, numbered from the hub. Both ends can be
// extended, so a rival can finish someone else's shortcut.
function segment(d: Match, lane: number, index: number, owner: string): Block {
  const angle = d.homes[lane].angle
  const depth = (d.radius - homeRadius - hubRadius) / span
  return {
    ...spot(angle, hubRadius + depth * (index + 0.5)),
    angle,
    depth,
    w: width,
    lane,
    index,
    owner,
    life: 0,
  }
}
export function missingBlocks(d: Match, h: Home) {
  const lane = d.homes.indexOf(h)
  return span - d.blocks.filter((b) => b.lane === lane).length
}
export function placement(s: State, p: Player): Block | null {
  const d = s.data as Match
  if (p.y < -0.1 || p.y > 1.4) return null
  for (const [lane, h] of d.homes.entries()) {
    const z = radial(p, h),
      facing = -Math.cos(p.angle - h.angle)
    if (
      z < hubRadius - 2 ||
      z > d.radius - homeRadius + 2 ||
      Math.abs(across(p, h)) > 1.65 ||
      Math.abs(facing) < 0.56
    )
      continue
    const dir = facing > 0 ? 1 : -1
    let index = dir > 0 ? 0 : span - 1
    while (d.blocks.some((b) => b.lane === lane && b.index === index))
      index += dir
    if (index < 0 || index >= span) continue
    const b = segment(d, lane, index, p.id)
    const ahead = (radial(b, h) - z) * dir - b.depth / 2
    if (ahead <= 1.85 && ahead >= -0.4) return b
  }
  return null
}
function supported(d: Match, p: Point) {
  if (
    distance(p, origin) <= hubRadius + 0.12 ||
    d.homes.some((h) => distance(h, p) <= homeRadius + 0.12)
  )
    return true
  return d.blocks.some(
    (b) =>
      Math.abs(across(p, d.homes[b.lane])) <= width / 2 + 0.12 &&
      Math.abs(
        radial(p, d.homes[b.lane]) - hubRadius - (b.index + 0.5) * b.depth,
      ) <=
        b.depth / 2 + 0.12,
  )
}

export function nextWind(d: Match) {
  return Math.floor(d.ticks / 186) % 2 ? -2.6 : 2.6
}

function weather(s: State, d: Match) {
  const beat = d.ticks % 186
  d.warning = d.arena === 1 && beat >= 69 && beat < 105
  d.wind = d.arena === 1 && beat >= 105 ? nextWind(d) : 0
  if (d.warning && beat === 69) announce(s, 'dash', 'Crosswind coming!')
  const t = driftTime(s)
  if (s.phase === 'warm' || s.time > t) return
  if (!d.drift) announce(s, 'bell', 'Islands moving in!')
  d.drift = true
  const progress = clamp((t - s.time) / 10, 0, 1)
  const next =
    startRadius -
    (startRadius - lastRadius) * progress * progress * (3 - 2 * progress)
  const delta = next - d.radius
  if (!delta) return
  for (const h of d.homes) {
    const offset = spot(h.angle, delta)
    const shift = (q: Point, fraction = 1) => {
      q.x += offset.x * fraction
      q.z += offset.z * fraction
    }
    for (const p of s.players) {
      if (!p.ground) continue
      if (distance(p, h) <= homeRadius + 0.12) shift(p)
      else if (Math.abs(across(p, h)) < width / 2 + 0.15)
        shift(
          p,
          clamp(
            (radial(p, h) - hubRadius) / (d.radius - homeRadius - hubRadius),
            0,
            1,
          ),
        )
    }
    shift(h)
    shift(h.egg)
    shift(h.pad)
    for (const q of d.pickups) if (q.owner === h.owner) shift(q)
  }
  d.radius = next
  for (const b of d.blocks)
    Object.assign(b, segment(d, b.lane, b.index, b.owner), { life: b.life })
}

export function action(s: State, p: Player) {
  const d = s.data as Match,
    c = d.crew[p.id],
    h = d.homes.find((a) => a.owner === p.id)!
  if (
    c.egg &&
    c.armour < (s.phase === 'warm' ? 2 : 4) &&
    distance(h.egg, p) <= 2.15
  )
    return 'Armour'
  if (
    !c.gear &&
    distance(p, origin) <= hubRadius + 0.12 &&
    (c.gold >= 2 || !placement(s, p))
  )
    return 'Gear'
  return 'Bridge'
}
function use(s: State, d: Match, p: Player, i: Input) {
  const c = d.crew[p.id]
  if (c.build || (!i.action && !i.held) || p.y < -0.1 || p.y > 1.4) return
  const what = action(s, p)
  if (what === 'Armour' && Math.hypot(i.x, i.z) < 0.15) {
    if (!i.action) return
    if (c.twigs < 3) return announce(s, 'click', 'Armour needs 3 twigs')
    const layers = Math.min(2, 4 - c.armour)
    c.armour += layers
    c.twigs -= 3
    announce(
      s,
      'guard',
      p.profile.name +
        ' added ' +
        layers +
        (layers === 1 ? ' shell' : ' shells'),
    )
  } else if (what === 'Gear' && i.action) {
    if (c.gold < 2) return announce(s, 'click', 'Gear needs 2 gold')
    c.gear = true
    c.gears++
    c.gold -= 2
    announce(s, 'gear', p.profile.name + ' got a heavy hammer!')
  } else {
    const b = placement(s, p)
    if (!b) return
    if (!c.twigs && s.twist !== 1) {
      if (i.action) announce(s, 'click', 'Out of twigs!')
      return
    }
    if (s.twist !== 1) c.twigs--
    c.blocks++
    d.blocks.push(b)
    announce(s, 'build')
  }
  c.build = 0.12
}
type Target = { kind: 'egg' | 'player' | 'target'; owner: string; point: Point }
export function target(s: State, p: Player): Target | null {
  const d = s.data as Match
  let best = Infinity,
    hit: Target | null = null
  function check(kind: Target['kind'], owner: string, point: Point) {
    const gap = distance(p, point)
    if (
      gap > (kind === 'player' ? 2.55 : 2.65) ||
      Math.abs(p.y - point.y) > 1.2
    )
      return
    const dot =
      ((p.x - point.x) * Math.sin(p.angle) +
        (p.z - point.z) * Math.cos(p.angle)) /
      (gap || 1)
    if (dot < -0.15 && gap > 1.25) return
    const score = gap - 0.9 * dot
    if (score >= best) return
    best = score
    hit = { kind, owner, point }
  }
  if (s.phase === 'warm')
    d.targets.forEach((t, n) => check('target', s.players[n].id, t))
  else
    s.players.forEach((q, n) => {
      const c = d.crew[q.id]
      if (q === p) return
      if (!c.out && !c.shield && !c.hit) check('player', q.id, q)
      if (c.egg > 0 && !c.crack) check('egg', q.id, d.homes[n].egg)
    })
  return hit
}
function watch(s: State, d: Match, c: Crew) {
  for (let n = 0; n < s.players.length; n++) {
    c.watch = (c.watch + 1) % s.players.length
    if (!d.crew[s.players[c.watch].id].out) break
  }
}
function fall(s: State, d: Match, p: Player) {
  const c = d.crew[p.id]
  const who = s.players.find((q) => c.credit && q.id === c.attacker)
  if (who) d.crew[who.id].kos++
  c.reason = who
    ? (c.hp ? 'Shoved by ' : 'Bashed by ') + who.profile.name
    : 'Fell off the island'
  c.falls++
  c.out = true
  c.respawn = s.phase === 'warm' ? 0.6 : c.egg ? 2 : 0
  c.gear = false
  c.gold = 0
  c.swing = 0
  c.launch = 0
  p.vx = p.vy = p.vz = 0
  watch(s, d, c)
  const msg = who
    ? who.profile.name + ' knocked out ' + p.profile.name
    : p.profile.name + ' fell!'
  announce(
    s,
    'caught',
    msg + (c.respawn ? ' • Returning' : ' • Out!'),
    c.respawn ? undefined : p,
  )
}
function bash(
  s: State,
  d: Match,
  p: Player,
  hit: Target | null,
  heavy: boolean,
) {
  const c = d.crew[p.id]
  c.swing = 0.34
  p.cool = swingTime
  if (!hit) return announce(s, 'bash')
  c.hits++
  if (hit.kind === 'target') return announce(s, 'hit', 'Bullseye!')
  const v = d.crew[hit.owner],
    q = s.players.find((a) => a.id === hit.owner)!
  const damage = heavy ? 2 : 1
  if (hit.kind === 'egg') {
    if (!v.egg || v.crack) return
    const shell = Math.min(v.armour, damage)
    v.armour -= shell
    v.egg = Math.max(0, v.egg - damage + shell)
    v.crack = 0.32
    if (v.egg)
      announce(
        s,
        'kick',
        q.profile.name +
          '’s ' +
          (shell ? 'shell' : 'egg') +
          ' hit! ' +
          (v.egg + v.armour) +
          ' left',
      )
    else {
      p.score += 2
      p.stat++
      c.eggs++
      announce(
        s,
        'smash',
        p.profile.name +
          ' broke ' +
          q.profile.name +
          '’s egg! +2' +
          (v.respawn ? ' • Final return' : ''),
        hit.point,
      )
    }
  } else {
    if (v.hit || v.out) return
    v.hp = Math.max(0, v.hp - damage)
    v.hit = 0.52
    v.attacker = p.id
    v.credit = 3
    if (!v.hp) return fall(s, d, q)
    const away = towards(p, q)
    const force = (s.twist === 3 ? 28 : 14) * (heavy ? 1.25 : 1)
    q.vx = away.x * force
    q.vz = away.z * force
    q.vy = 5
    q.ground = false
    announce(
      s,
      'hit',
      p.profile.name + ' hit ' + q.profile.name + ' • ' + v.hp + ' left',
    )
  }
}
function separate(p: Player, q: Point, reach: number) {
  const gap = distance(p, q)
  if (gap >= reach) return
  if (!gap) {
    p.x += reach
    return
  }
  p.x += ((p.x - q.x) * (reach - gap)) / gap
  p.z += ((p.z - q.z) * (reach - gap)) / gap
}
function move(s: State, d: Match, p: Player, i: Input, n: number) {
  const c = d.crew[p.id],
    h = d.homes[n]
  for (const k of [
    'hit',
    'shield',
    'credit',
    'build',
    'launch',
    'crack',
    'swing',
  ] as const)
    c[k] = Math.max(0, c[k] - dt)
  if (c.out) {
    if (c.respawn > 0 && (c.respawn -= dt) <= 0) {
      spawn(p, h, d.radius)
      Object.assign(c, {
        out: false,
        respawn: 0,
        shield: 1.6,
        hp: maxHP,
        twigs: Math.max(s.phase === 'warm' ? 8 : 5, c.twigs),
        reason: '',
        credit: 0,
        hit: 0,
      })
      announce(s, 'boing')
    } else if (i.action || d.crew[s.players[c.watch].id].out) watch(s, d, c)
    return
  }
  if (i.action || i.special || i.jump || Math.hypot(i.x, i.z) > 0.1)
    c.active = true
  if (i.jump && p.ground) {
    c.jump = true
    announce(s, 'jump')
  }
  const feet = p.y
  walk(p, i, speed, s.twist === 0 && !c.launch ? 13 : 24, 9)
  if (
    d.wind &&
    distance(p, origin) > hubRadius &&
    !d.homes.some((a) => distance(a, p) <= homeRadius)
  )
    p.x += d.wind * dt
  if (feet >= -0.12 && supported(d, p)) floor(p)
  else p.ground = false
  if (p.y < -4) return fall(s, d, p)
  for (const q of s.players) {
    if (q === p || d.crew[q.id].out || Math.abs(q.y - p.y) > 1.45) continue
    separate(p, q, 1.06)
  }
  for (const t of d.targets) if (p.y < 1.3) separate(p, t, 1.13)
  for (const a of d.homes) {
    if (d.crew[a.owner].egg && p.y < 1.3 && p.y > -0.4) separate(p, a.egg, 1.13)
    if (
      d.arena === 2 &&
      p.ground &&
      !c.launch &&
      distance(p, a.pad) < padRadius
    ) {
      p.vy = 23
      p.ground = false
      c.launch = 2
      a.spring = 0.5
      announce(s, 'boing')
    }
  }
  for (const q of d.pickups) {
    if (
      q.cool ||
      (!q.gold && q.owner !== p.id) ||
      p.y < -0.2 ||
      p.y > 1.25 ||
      distance(p, q) > 1.12
    )
      continue
    if (q.gold) {
      if (c.gold >= 4) continue
      c.gold += s.twist === 2 || s.phase === 'warm' ? 2 : 1
    } else {
      if (c.twigs >= 12) continue
      c.twigs += 3
    }
    q.cool = s.phase === 'warm' ? 1 : q.gold ? 4 : 7
    announce(s, 'load')
  }
  use(s, d, p, i)
}
function finish(s: State, d: Match) {
  const left = s.players.filter((p) => {
    const c = d.crew[p.id]
    return c.active && (!c.out || c.respawn > 0)
  })
  const egg = (p: Player) => Number(!!d.crew[p.id].egg)
  const hp = (p: Player) => d.crew[p.id].hp
  left.sort(
    (a, b) =>
      egg(b) - egg(a) ||
      hp(b) - hp(a) ||
      distance(a, origin) - distance(b, origin),
  )
  const [a, b] = left
  const reason = !b
    ? 'last standing'
    : egg(a) > egg(b)
      ? 'intact egg'
      : hp(a) > hp(b)
        ? 'most hearts'
        : distance(b, origin) - distance(a, origin) > 0.01
          ? 'closest to gold'
          : ''
  const winner = reason ? a : undefined
  if (winner) winner.score += 3
  d.finished = true
  d.victor = winner?.id ?? 'tie'
  d.reason = winner ? winner.profile.name + ' +3 • ' + reason : 'Dead heat!'
  s.time = 2.4
  announce(s, 'bell', d.reason, winner)
}
function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.finished) {
    if (!s.time) finishRound(s, d.victor, d.reason)
    return
  }
  d.ticks++
  weather(s, d)
  for (const b of d.blocks) b.life += dt
  for (const h of d.homes) h.spring = Math.max(0, h.spring - dt)
  for (const q of d.pickups) q.cool = Math.max(0, q.cool - dt)
  s.players.forEach((p, n) => move(s, d, p, inputs[p.id], n))
  // Lock targets before dealing damage so simultaneous swings can trade.
  const swings = s.players.filter(
    (p) => !d.crew[p.id].out && inputs[p.id].special && !p.cool && p.y > -0.1,
  )
  const attacks = swings.map((p) => ({
    p,
    hit: target(s, p),
    heavy: d.crew[p.id].gear,
  }))
  for (const a of attacks) bash(s, d, a.p, a.hit, a.heavy)
  if (s.phase === 'warm') return
  const alive = s.players.filter(
    (p) => !d.crew[p.id].out || d.crew[p.id].respawn > 0,
  )
  if (!s.time || !alive.length || (alive.length === 1 && alive[0].ground))
    finish(s, d)
}

export function pilot(
  s: State,
  p: Player,
  n: number,
  mode: 'rush' | 'guard',
): Input {
  const d = s.data as Match,
    c = d.crew?.[p.id]
  if (s.phase !== 'play' || !c || c.out || d.finished) return idle()
  const home = d.homes[n]
  const phase = s.frame + n * 17
  const near = distance(p, home) < homeRadius + 0.3
  const rivals = s.players
    .filter((q) => q !== p && !d.crew[q.id].out)
    .sort((a, b) => distance(p, a) - distance(p, b))
  const enemy = rivals[0]
  const danger = enemy && distance(p, enemy) < 3.8
  const ready = p.cool <= dt && phase % 4 === 0
  const attack = target(s, p)
  const waiting = idle()
  if (ready && attack) return { ...towards(p, attack.point), special: true }
  if (
    danger &&
    enemy &&
    Math.abs(p.y - enemy.y) < 1.3 &&
    !d.crew[enemy.id].shield
  ) {
    const chase = towards(p, enemy)
    if (
      enemy.cool < 0.28 &&
      p.cool > 0.28 &&
      phase % 5 === 1 &&
      distance(p, enemy) < 3.5
    )
      chase.jump = true
    if (distance(p, enemy) < 1.9 && !chase.jump) {
      chase.x *= 0.18
      chase.z *= 0.18
    }
    return chase
  }
  if (near && c.egg && mode === 'guard' && !c.armour) {
    if (c.twigs < 8 && !c.blocks && d.ticks < 220) {
      const wood = d.pickups.find((q) => q.owner === p.id && !q.cool)
      if (wood) return towards(p, wood)
    }
    if (c.twigs >= 3) {
      if (action(s, p) === 'Armour') return { ...waiting, action: true }
      return towards(p, spot(home.angle, d.radius))
    }
  }
  const middle = distance(p, origin)
  if (middle <= hubRadius && !c.gear) {
    if (c.gold >= 2) return { ...waiting, action: true }
    const gold = d.pickups
      .filter((q) => q.gold && !q.cool)
      .sort((a, b) => distance(p, a) - distance(p, b))[0]
    if (gold) return towards(p, gold)
  }
  const rival = d.homes
    .filter(
      (h) => h !== home && (!d.crew[h.owner].out || d.crew[h.owner].respawn),
    )
    .sort(
      (a, b) =>
        Number(!!d.crew[b.owner].egg) - Number(!!d.crew[a.owner].egg) ||
        distance(p, a) - distance(p, b),
    )[0]
  if (!rival) return towards(p, origin)
  const hunt = s.players.find((a) => a.id === rival.owner)!
  const goal = d.crew[rival.owner].egg ? rival.egg : hunt
  if (distance(p, rival) < homeRadius + 0.2) {
    if (d.crew[rival.owner].egg)
      return distance(p, goal) < 2 && attack?.kind === 'egg'
        ? waiting
        : towards(p, goal)
    if (distance(hunt, rival) < 6) return towards(p, hunt)
  }
  if (!d.crew[rival.owner].egg && enemy && distance(p, enemy) < 6)
    return towards(p, enemy)
  const length = d.radius - homeRadius - hubRadius
  const rivalLane = d.homes.indexOf(rival)
  const jumpRange = s.twist === 0 ? 7 : 3.7
  // If nobody has built out from the other side, go back for wood
  // instead of waiting at the edge for a bridge.
  const needed = span - d.blocks.filter((b) => b.lane === rivalLane).length
  const short = (length * (needed - c.twigs)) / span > jumpRange
  const restock =
    s.twist !== 1 &&
    short &&
    d.blocks.filter((b) => b.lane === n).length === span &&
    distance(p, rival) > d.radius - hubRadius - 0.3
  if (restock && near) {
    const wood = d.pickups.find((a) => a.owner === p.id && !a.cool)
    if (wood) return towards(p, wood)
    return waiting
  }
  const destination = restock ? home : rival
  const lane = d.homes.reduce((a, b) => (radial(p, a) > radial(p, b) ? a : b))
  const outward =
    (lane === destination && middle > hubRadius - 1) || middle <= hubRadius - 1
  const h = outward ? destination : lane
  const along = radial(p, h)
  if (outward && middle < hubRadius && Math.abs(across(p, h)) > 1.05)
    return towards(p, spot(h.angle, 1.9))
  const dir = outward ? 1 : -1
  const aim = spot(h.angle, along + dir * 1.55)
  const i = towards(p, aim)
  i.held = true
  if (
    Math.abs(across(p, h)) < 0.6 &&
    d.wind &&
    middle > hubRadius &&
    middle < d.radius - homeRadius
  )
    i.x -= d.wind / speed
  const index = d.homes.indexOf(h)
  const built = d.blocks.filter((b) => b.lane === index)
  const gap = (length * (span - built.length)) / span
  const edge = outward ? hubRadius : d.radius - homeRadius
  let run = 0
  while (built.some((b) => b.index === (outward ? run : span - 1 - run))) run++
  const from = (edge - along) * dir + (length / span) * run
  if (
    gap > 0 &&
    from < 0.35 &&
    from > -0.3 &&
    p.ground &&
    !c.twigs &&
    s.twist !== 1
  ) {
    if (gap <= jumpRange) i.jump = true
    else return waiting
  }
  return i
}
function bot(s: State, p: Player, n: number) {
  const startFrame = s.frame - (s.data.ticks || 0)
  const defending =
    (s.round + n + Math.floor(startFrame / 17)) % s.players.length === 0
  return pilot(s, p, n, defending ? 'guard' : 'rush')
}
export const rules: Rules = {
  rounds: 12,
  coop: false,
  total: true,
  start,
  step,
  bot,
  twists: [
    'Moon jumps',
    'Free bridges',
    'Double gold',
    'Mighty shoves',
    'Extra shells',
    'Early drift',
  ],
  pictures: ['🌙', '🌉', '🪙', '💨', '🥚', '⚡'],
}
