import {
  announce,
  body,
  clamp,
  distance,
  dt,
  finishRound,
  towards,
  type Rules,
} from '../../kit/rules'
import { idle, type Player, type Input, type State } from '../../kit/types'

export const X = 19,
  Z = 12,
  EXIT = 2.65,
  REACH = 2.25,
  DARK = 6.5,
  RANGE = 7,
  ARC = 0.62
export type Spot = { x: number; z: number }
export type Rect = Spot & { w: number; h: number } // center, full width along X, full depth along Z
export type Door = Rect & { num: number; open: boolean; timer: number }
export type Guard = Spot & {
  angle: number
  a: Spot
  b: Spot
  back: boolean
  wait: number
  speed: number
}
export type Loot = Spot & {
  big: boolean
  value: number
  banked: boolean
  carriers: number[]
}
export type Runner = {
  carry: number // index into loot, -1 when empty. Applies to drone remote too.
  sneak: boolean
  alert: number // 0..1
  caught: number // seconds stunned
  note: string
  noteTime: number
  jumped: boolean
  used: boolean
  powered: boolean
  grabs: number
  busts: number
}
export type Job = {
  started?: boolean
  first: number
  best: number
  arena: number
  op: number // s.players index. Player x,z = drone. y=4.5.
  exit: Spot
  walls: Rect[]
  doors: Door[]
  guards: Guard[]
  ovens: Rect[]
  shadows: Rect[]
  pedestals: Spot[]
  loot: Loot[]
  crew: Runner[]
  bank: number
  quota: number
  summary: string
  ping: Spot
  pingTime: number
  dark: Spot
  darkTime: number
  cooldown: number
}

const radius = 0.62,
  droneHeight = 4.5
const rect = (x: number, z: number, w: number, h: number): Rect => ({
  x,
  z,
  w,
  h,
})
const spot = ({ x, z }: Spot): Spot => ({ x, z })
const inside = (p: Spot, b: Rect, pad = 0) =>
  Math.abs(p.x - b.x) < b.w / 2 + pad && Math.abs(p.z - b.z) < b.h / 2 + pad
const countdown = (t: number) => (t <= dt + 1e-7 ? 0 : t - dt)
const bearing = (p: Spot, q: Spot) => Math.atan2(p.x - q.x, p.z - q.z)
const faces = (p: Spot, q: Spot, angle: number, arc: number) =>
  Math.cos(angle - bearing(p, q)) >= Math.cos(arc)

// Separating axes of a line segment and a box. Padding by the runner radius
// makes the same test useful for navigation through narrow passages.
function crosses(a: Spot, b: Spot, r: Rect, pad: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const x = 2 * (a.x - r.x) + dx,
    z = 2 * (a.z - r.z) + dz
  const w = r.w + pad * 2,
    h = r.h + pad * 2
  return (
    Math.abs(x) < w + Math.abs(dx) &&
    Math.abs(z) < h + Math.abs(dz) &&
    Math.abs(x * dz - z * dx) < w * Math.abs(dz) + h * Math.abs(dx)
  )
}
export function los(d: Job, a: Spot, b: Spot, pad = 0) {
  for (const wall of d.walls) if (crosses(a, b, wall, pad)) return false
  for (const door of d.doors)
    if (!door.open && crosses(a, b, door, pad)) return false
  return true
}
export const visible = (d: Job, p: Player, target: Spot, angle = p.angle) =>
  (distance(p, target) < 1.4 || faces(p, target, angle, 1.25)) &&
  los(d, p, target)
export const shadow = (d: Job, p: Spot) =>
  (d.darkTime > 0 && distance(p, d.dark) < DARK) ||
  d.shadows.some((r) => inside(p, r))
export const atExit = (d: Job, p: Spot) => distance(p, d.exit) <= EXIT
export const nearestDoor = (d: Job, p: Spot) =>
  d.doors.find((q) => distance(p, q) <= REACH)
export function nearestLoot(d: Job, p: Spot) {
  let best: Loot | undefined,
    reach = REACH
  for (const l of d.loot) {
    if (l.banked || l.carriers.length >= (l.big ? 2 : 1)) continue
    const r = distance(l, p)
    if (r <= reach && los(d, p, l)) {
      best = l
      reach = r
    }
  }
  return best
}
export function buttons(s: State, p: Player): [string, string] {
  const d: Job = s.data,
    n = s.players.findIndex((q) => q.id === p.id),
    r = d.crew?.[n]
  if (!r || d.summary || r.caught) return ['', '']
  if (n === d.op) {
    const door = nearestDoor(d, p)
    return [
      door ? (door.open ? 'Lock ' : 'Open ') + door.num : 'Door',
      d.cooldown ? Math.ceil(d.cooldown) + 's' : 'Dark',
    ]
  }
  return [
    r.carry >= 0 ? 'Drop' : nearestLoot(d, p)?.big ? 'Lift' : 'Grab',
    r.sneak ? 'Run' : 'Sneak',
  ]
}

function layoutPrizes(d: Job, twist: number): Loot[] {
  return d.pedestals.map((p, k) => {
    const big = k === d.pedestals.length - 1
    return {
      ...p,
      big,
      value: big || twist === 5 ? 2 : 1,
      banked: false,
      carriers: [],
    }
  })
}
function layout(s: State, first: number, op: number) {
  const warm = s.phase === 'warm',
    arena = Math.max(0, Math.floor((s.round - 1) / 3))
  let seed = warm ? 123 : s.frame * 1031 + 7919 * s.round
  function roll() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const side = () => (roll() < 0.5 ? -1 : 1)
  const d: Job = {
    first,
    op,
    arena,
    exit: { x: 0, z: 9.5 },
    walls: [],
    doors: [],
    ovens: [],
    guards: [],
    shadows: [],
    pedestals: [],
    loot: [],
    crew: [],
    best: s.round <= 1 ? 0 : (s.data.best ?? 0),
    bank: 0,
    quota: s.players.length + arena,
    summary: '',
    dark: { x: 0, z: 0 },
    ping: { x: 0, z: 0 },
    darkTime: 0,
    pingTime: 0,
    cooldown: 0,
  }
  function row(z: number, xs: number[]) {
    let last = -X
    for (const x of xs) {
      d.walls.push(rect((x - 2.2 + last) / 2, z, x - 2.2 - last, 0.8))
      d.doors.push({
        ...rect(x, z, 4.4, 0.8),
        num: d.doors.length + 1,
        open: false,
        timer: 0,
      })
      last = x + 2.2
    }
    d.walls.push(rect((last + X) / 2, z, X - last, 0.8))
  }
  const west = -12 + side() * 1.4,
    east = 12 + side() * 1.4
  const gate = s.round < 2 ? 0 : side() * 2.1
  row(5.5, [west, gate, east])
  row(-4, [-6 + roll() * 3, 3 + roll() * 5])
  function guard(x: number, z: number, u: number, v: number, speed: number) {
    const phase = roll()
    const a = { x, z },
      b = { x: u, z: v },
      back = roll() < 0.5
    d.guards.push({
      x: x + (u - x) * phase,
      z: z + (v - z) * phase,
      a,
      b,
      back,
      angle: back ? bearing(b, a) : bearing(a, b),
      wait: 0,
      speed,
    })
  }
  if (arena === 1) {
    // Offset the partitions so that the safe route changes with the door positions.
    for (const x of [-8, 8]) d.walls.push(rect(x, side() * 0.65, 1.65, 4.1))
    d.walls.push(rect(0, -10, 1.5, 4))
    for (const x of [-14, 0, 14]) guard(x - 3, -1.85, x + 3, -1.85, 2.9)
    guard(-16, -6.2, 16, -6.2, 4)
  } else {
    if (arena === 2)
      for (const x of [west, east]) d.ovens.push(rect(x, 2.55, 5, 0.85))
    else for (const x of [-7, 7]) d.walls.push(rect(x, side() * 2.08, 2, 1.28))
    guard(-17, -0.56, 17, -0.56, arena === 2 ? 6.6 : 3.2)
    guard(-17, -6.5, 17, -6.5, arena === 2 ? 6 : 3.6)
    if (warm) Object.assign(d.guards[0], { x: -16, back: true })
    if (!warm) guard(16, 3.7, -16, 3.7, arena === 2 ? 6.5 : 3.4)
    if (arena === 2) guard(16, -10.9, -16, -10.9, 6.1)
  }
  for (const x of [west, gate, east])
    d.shadows.push(rect(x + side() * 1.3, 1.4, 4.8, 4.4))
  for (const door of d.doors.slice(3)) d.shadows.push(rect(door.x, -7.2, 4, 4))
  const prize = (x: number, z: number) => d.pedestals.push({ x, z })
  prize(s.round <= 1 ? 0 : side() * (3 + roll() * 2), arena ? -9 : 1)
  const aisle = arena === 1 ? 0 : 1.15
  prize(west - 1.7, aisle)
  prize(east + 1.7, aisle)
  const flank = side()
  prize(flank * (13 + roll() * 3), -9)
  prize(-flank * (9 + roll() * 3), -9)
  d.loot = layoutPrizes(d, s.twist)
  let runner = 0
  s.players.forEach((p, n) => {
    const drone = n === op
    Object.assign(
      p,
      drone
        ? body(gate, 5.5, droneHeight)
        : body(s.players.length === 2 ? 0 : runner++ ? 1.1 : -1.1, 9.5),
      {
        ground: !drone,
        angle: 0,
        score: 0,
        cool: 0,
      },
    )
    if (s.round <= 1) p.stat = 0
    d.crew.push({
      carry: -1,
      sneak: false,
      alert: 0,
      caught: 0,
      note: '',
      noteTime: 0,
      jumped: false,
      used: false,
      powered: false,
      grabs: 0,
      busts: 0,
    })
  })
  return d
}
function start(s: State) {
  const first =
    s.round <= 1
      ? Math.max(
          0,
          s.players.findIndex((p) => !p.bot),
        )
      : (s.data.first ?? 0)
  s.data = layout(
    s,
    first,
    (first + Math.max(0, s.round - 1)) % s.players.length,
  )
  s.time = s.phase === 'warm' ? 25 : 52
  s.focusTime = 0
}
function note(r: Runner, msg: string) {
  r.note = msg
  r.noteTime = 1.8
}
function patrol(d: Job, twist: number) {
  for (const g of d.guards) {
    if (g.wait) {
      g.wait = countdown(g.wait)
      g.angle += (dt * Math.PI) / 1.6
      continue
    }
    const target = g.back ? g.a : g.b
    const speed = dt * g.speed * (twist === 2 ? 0.45 : 1)
    g.angle = bearing(g, target)
    if (distance(g, target) < speed) {
      Object.assign(g, target)
      g.back = !g.back
      if (d.arena === 1) g.wait = 1.6
    } else {
      g.x -= Math.sin(g.angle) * speed
      g.z -= Math.cos(g.angle) * speed
    }
  }
}
function blocked(s: State, d: Job, door: Door) {
  return (
    s.players.some((q, n) => n !== d.op && inside(q, door, radius)) ||
    d.loot.some((l) => !l.banked && inside(l, door, 0.3))
  )
}
function relock(s: State, d: Job) {
  for (const door of d.doors) {
    if (!door.open || !door.timer) continue
    door.timer = countdown(door.timer)
    if (!door.timer) {
      if (blocked(s, d, door)) door.timer = 0.3
      else {
        door.open = false
        announce(s, 'door', 'Door ' + door.num + ' locked!')
      }
    }
  }
}
function drone(s: State, d: Job, p: Player, r: Runner, i: Input) {
  if (i.jump) {
    r.jumped = true
    d.ping = spot(p)
    d.pingTime = 4
    announce(s, 'ping', 'Follow the ping!')
  }
  if (i.special && !d.cooldown) {
    r.powered = true
    d.dark = spot(p)
    d.darkTime = s.twist === 0 ? 9 : 4.5
    d.cooldown = s.twist === 4 ? 5 : 12
    announce(s, 'dark', 'Lights out · Sneak!')
  }
  if (i.action) {
    const door = nearestDoor(d, p)
    if (!door) {
      note(r, 'Fly to a numbered door')
      announce(s, 'miss')
    } else if (door.open && blocked(s, d, door)) {
      note(r, 'Doorway blocked')
      announce(s, 'miss')
    } else {
      r.used = true
      door.open = !door.open
      door.timer = door.open && s.phase === 'play' ? 10 : 0
      announce(
        s,
        'door',
        'Door ' + door.num + (door.open ? ' open!' : ' locked!'),
      )
    }
  }
}
function drop(d: Job, l: Loot) {
  for (const n of l.carriers) d.crew[n].carry = -1
  l.carriers = []
}
function action(s: State, d: Job, p: Player, n: number, r: Runner) {
  if (r.carry >= 0) {
    drop(d, d.loot[r.carry])
    announce(s, 'drop', p.profile.name + ' dropped the loot')
    return
  }
  const loot = nearestLoot(d, p)
  if (!loot) {
    note(r, 'Move closer to loot')
    announce(s, 'miss')
    return
  }
  if (
    loot.big &&
    loot.carriers.length &&
    !los(d, p, s.players[loot.carriers[0]])
  ) {
    note(r, 'Meet on the same side')
    announce(s, 'miss')
    return
  }
  r.used = true
  r.carry = d.loot.indexOf(loot)
  loot.carriers.push(n)
  r.grabs++
  if (loot.big && loot.carriers.length === 1) {
    announce(
      s,
      'grab',
      s.players.length === 2
        ? 'Fly the drone over to lift!'
        : 'Grab the second handle!',
    )
  } else
    announce(
      s,
      'grab',
      p.profile.name + ' took +' + loot.value + ' · Back to the stripes!',
    )
}
function move(s: State, d: Job, p: Player, n: number, i: Input) {
  const r = d.crew[n]
  r.noteTime = countdown(r.noteTime)
  r.caught = countdown(r.caught)
  if (r.caught) return
  const flying = n === d.op
  if (!flying && i.special) {
    r.sneak = !r.sneak
    r.powered = true
    note(r, r.sneak ? 'Sneaking' : 'Running')
    announce(s, 'sneak')
  }
  if (!flying && p.ground && i.jump) {
    r.jumped = true
    p.vy = s.twist === 3 ? 14 : 9
    announce(s, 'jump')
  }
  const loot = d.loot[r.carry]
  const moving = flying || !loot?.big || loot.carriers.length === 2
  const m = Math.hypot(i.x, i.z)
  const speed =
    ((flying
      ? 10
      : (loot?.big ? 4.2 : loot ? 5.4 : 6.8) * (r.sneak ? 0.53 : 1)) *
      (s.twist === 1 ? 1.45 : 1)) /
    Math.max(1, m)
  if (m > 0.05) p.angle = Math.atan2(-i.x, -i.z)
  for (const k of ['x', 'z'] as const) {
    const before = p[k],
      edge = (k === 'x' ? X : Z) - radius
    p[k] = clamp(before + (moving ? i[k] * speed * dt : 0), -edge, edge)
    if (!flying) {
      if (
        d.walls.some((v) => inside(p, v, radius)) ||
        d.doors.some((v) => !v.open && inside(p, v, radius))
      )
        p[k] = before
      if (loot?.big && moving && s.players.length === 3) {
        const other = s.players[loot.carriers.find((j) => j !== n)!]
        const span = distance(p, other)
        const previous =
          k === 'x'
            ? Math.hypot(before - other.x, p.z - other.z)
            : Math.hypot(p.x - other.x, before - other.z)
        if ((span > 3.3 && span >= previous) || !los(d, p, other)) p[k] = before
      }
    }
    p[k === 'x' ? 'vx' : 'vz'] = (p[k] - before) / dt
  }
  if (flying) return drone(s, d, p, r, i)
  p.vy -= 24 * dt
  p.y = Math.max(0, p.y + p.vy * dt)
  p.ground = !p.y
  if (p.ground) p.vy = 0
  if (i.action) action(s, d, p, n, r)
}

export const darkened = (d: Job, p: Spot) =>
  d.darkTime > 0 && distance(d.dark, p) < DARK
export function sees(d: Job, g: Guard, p: Spot) {
  return (
    !darkened(d, g) &&
    distance(g, p) < RANGE &&
    faces(g, p, g.angle, ARC) &&
    los(d, g, p)
  )
}
function danger(s: State, d: Job, p: Player, n: number) {
  const r = d.crew[n]
  if (n === d.op || r.caught) return
  const burned = p.y <= 0.55 && d.ovens.some((o) => inside(p, o, 0.15))
  const hidden = r.sneak && p.ground && shadow(d, p)
  const spotted = !hidden && d.guards.some((g) => sees(d, g, p))
  const risk = (r.sneak && p.ground ? 0.65 : 1.48) * (d.arena ? 1.48 : 1)
  r.alert = clamp(r.alert + dt * (spotted ? risk : -0.95), 0, 1)
  if (!burned && r.alert < 1) return
  if (r.carry >= 0) {
    const loot = d.loot[r.carry]
    if (!loot.big) Object.assign(loot, spot(p))
    drop(d, loot)
  }
  r.busts++
  r.sneak = false
  r.alert = 0
  r.caught = 1.65
  note(r, burned ? 'Hot oven! Jump over it' : 'Spotted! Sneak in shade')
  announce(
    s,
    burned ? 'burn' : 'catch',
    p.profile.name + (burned ? ' got toasted!' : ' was spotted!'),
    p,
  )
  Object.assign(p, body(d.exit.x, d.exit.z), { ground: true, angle: 0 })
}
function deliver(s: State, d: Job, l: Loot) {
  if (!l.carriers.length) return
  if (l.big && l.carriers.length === 1) {
    if (s.players.length === 3 || distance(s.players[d.op], l) > REACH) return
    l.carriers.push(d.op)
    d.crew[d.op].carry = d.loot.indexOf(l)
    announce(s, 'grab', 'Drone lift · Back to the stripes!')
  }
  const a = s.players[l.carriers[0]]
  const b = l.big && s.players.length === 3 ? s.players[l.carriers[1]] : a
  l.x = (a.x + b.x) * 0.5
  l.z = (a.z + b.z) * 0.5
  if (!atExit(d, a) || !atExit(d, b)) return
  l.banked = true
  d.bank += l.value
  if (s.phase === 'play') {
    d.best = Math.max(d.best, d.bank)
    for (const [n, p] of s.players.entries()) {
      p.score = d.bank
      if (n === d.op || l.carriers.includes(n)) p.stat += l.value
    }
  }
  drop(d, l)
  announce(
    s,
    'bank',
    '+' + l.value + ' banked! · ' + d.bank + '/' + d.quota + ' loot',
    a,
  )
}
function step(s: State, inputs: Record<string, Input>) {
  let d: Job = s.data
  if (d.summary) {
    if (s.time < dt / 2)
      finishRound(s, d.bank >= d.quota ? 'team' : '', d.summary)
    return
  }
  if (s.phase === 'warm') {
    const seats = s.players.length
    const op = (d.first + Math.floor(((25 - s.time) * seats) / 25)) % seats
    if (op !== d.op) {
      d = s.data = { ...layout(s, d.first, op), started: true }
      announce(s, 'vote', s.players[op].profile.name + ' has the drone!')
    }
  }
  d.pingTime = countdown(d.pingTime)
  d.darkTime = countdown(d.darkTime)
  d.cooldown = countdown(d.cooldown)
  relock(s, d)
  patrol(d, s.twist)
  move(s, d, s.players[d.op], d.op, inputs[s.players[d.op].id])
  s.players.forEach((p, n) => {
    if (n === d.op) return
    move(s, d, p, n, inputs[p.id])
    danger(s, d, p, n)
  })
  for (const l of d.loot) deliver(s, d, l)
  if (d.loot.every((l) => l.banked)) {
    d.loot = layoutPrizes(d, s.twist)
    announce(s, 'clear', 'Clean sweep · More loot inside!')
  }
  if (s.phase === 'play' && s.time < dt / 2) {
    d.summary =
      d.bank >= d.quota
        ? 'Job done! · ' + d.bank + ' loot'
        : d.bank
          ? 'Time up · ' + d.bank + '/' + d.quota + ' loot'
          : 'Time up · No loot escaped!'
    announce(s, d.bank >= d.quota ? 'clear' : 'miss', d.summary)
    s.time = 2.5
  }
}

// A sparse visibility graph. Cache only derived values so JSON snapshots
// and the browser's independently ticked bots always choose identical paths.
type Routes = {
  mask: number
  nodes: Spot[]
  cost: number[][]
  next: number[][]
  paths: WeakMap<Spot, Spot & { cost: number[]; via: Spot[] }>
}
const maps = new WeakMap<Job, Routes>()
function routes(d: Job) {
  let mask = 0
  for (const door of d.doors) if (door.open) mask |= 1 << door.num
  const cached = maps.get(d)
  if (cached?.mask === mask) return cached
  const nodes: Spot[] = []
  for (const door of d.doors)
    if (door.open) {
      for (const sign of [-1, 1])
        nodes.push({ x: door.x, z: door.z + 1.25 * sign })
    }
  for (const wall of d.walls) {
    if (wall.h === 0.8) continue // Long partitions use door nodes.
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = wall.x + i * (0.86 + wall.w / 2),
          z = wall.z + j * (0.86 + wall.h / 2)
        if (Math.abs(z) < Z - radius) nodes.push({ x, z })
      }
  }
  const cost = nodes.map((a) =>
    nodes.map((b) => (los(d, a, b, radius) ? distance(a, b) : Infinity)),
  )
  const next = nodes.map(() => nodes.map((_, k) => k))
  for (let k = 0; k < nodes.length; k++)
    for (let a = 0; a < nodes.length; a++)
      for (let b = 0; b < nodes.length; b++) {
        const through = cost[a][k] + cost[k][b]
        if (through < cost[a][b]) {
          cost[a][b] = through
          next[a][b] = next[a][k]
        }
      }
  const result: Routes = { mask, nodes, cost, next, paths: new WeakMap() }
  maps.set(d, result)
  return result
}
function pathTo(d: Job, map: Routes, target: Spot) {
  const { nodes, cost, next, paths } = map
  const cached = paths.get(target)
  if (cached && cached.x === target.x && cached.z === target.z) return cached
  const ends = nodes.map((q) =>
    los(d, q, target, radius) ? distance(q, target) : Infinity,
  )
  const path = {
    ...spot(target),
    cost: [...ends],
    via: nodes.map(() => target),
  }
  for (let a = 0; a < nodes.length; a++)
    for (let b = 0; b < nodes.length; b++) {
      const route = cost[a][b] + ends[b]
      if (route < path.cost[a]) {
        path.cost[a] = route
        path.via[a] = nodes[next[a][b]]
      }
    }
  paths.set(target, path)
  return path
}
export function waypoint(d: Job, p: Spot, target: Spot): Spot {
  if (los(d, p, target, radius)) return target
  const map = routes(d)
  const path = pathTo(d, map, target)
  let best = Infinity,
    aim = target
  for (let k = 0; k < map.nodes.length; k++) {
    const node = map.nodes[k]
    if (path.cost[k] >= best) continue
    const step = distance(p, node),
      score = step + path.cost[k]
    if (score < best && los(d, p, node, radius)) {
      best = score
      aim = step > 0.18 ? node : path.via[k]
    }
  }
  // No open route yet. Meet the operator at the nearest locked door.
  if (!Number.isFinite(best)) {
    for (const door of d.doors) {
      if (door.open || (door.z - p.z) * (door.z - target.z) >= 0) continue
      const cost = distance(p, door) + distance(door, target)
      if (cost < best) {
        best = cost
        aim = door
      }
    }
  }
  return aim
}
function operatorBot(s: State, d: Job, p: Player) {
  const runners = s.players.filter((_, j) => j !== d.op)
  const heavy = d.loot.find((l) => l.big && l.carriers.length === 1)
  const lead = runners.find((q) => !q.bot) ?? runners[0]
  const door =
    d.doors.find((q) => !q.open && q.num === 2) ??
    d.doors
      .filter((q) => !q.open)
      .sort((a, b) => distance(a, lead) - distance(b, lead))[0]
  const target = (runners.length === 1 && heavy) || door || lead
  const i = towards(p, target)
  i.action = target === door && distance(p, target) < REACH - 0.5
  i.special =
    !d.cooldown &&
    runners.some(
      (q) =>
        distance(p, q) < DARK - 1 &&
        d.guards.some((g) => distance(g, q) < RANGE),
    )
  i.jump = target === door && i.action && !d.pingTime
  return i
}
function runnerTarget(s: State, d: Job, n: number) {
  const p = s.players[n]
  const partner = s.players.findIndex((_, j) => j !== n && j !== d.op)
  const human = partner >= 0 && !s.players[partner].bot && p.bot
  const big = d.loot.find((l) => l.big && !l.banked)
  if (big && big.carriers.length) return big
  if (human && !d.crew[partner].grabs) return big
  if (!s.players[d.op].bot && d.pingTime) {
    const call = d.loot.find(
      (l) => !l.banked && !l.carriers.length && distance(l, d.ping) <= 3,
    )
    if (call) return call
  }
  if (
    big &&
    partner >= 0 &&
    d.bank >= 2 &&
    !human &&
    d.crew[partner].carry === -1
  )
    return big
  const free = d.loot.filter((l) => !l.big && !l.banked && !l.carriers.length)
  free.sort((a, b) => distance(p, a) - distance(p, b))
  if (
    partner >= 0 &&
    free.length > 1 &&
    d.crew[partner].carry < 0 &&
    (human || partner < n)
  ) {
    const q = s.players[partner]
    if (distance(q, free[0]) < distance(q, free[1])) return free[1]
  }
  return free[0] ?? big
}
function bot(s: State, p: Player, n: number) {
  const d: Job = s.data,
    r = d.crew?.[n]
  if (!r || r.caught || d.summary || (s.phase !== 'play' && s.phase !== 'warm'))
    return idle()
  if (n === d.op) return operatorBot(s, d, p)
  const l = d.loot[r.carry]
  if (l?.big && l.carriers.length === 1) {
    if (
      s.players.length === 3 &&
      p.bot &&
      s.players.some((q, j) => !q.bot && j !== d.op && d.crew[j].carry >= 0)
    )
      return { ...idle(), action: true }
    return idle()
  }
  const target = l ? d.exit : runnerTarget(s, d, n)
  if (!target) return idle()
  const i = towards(p, waypoint(d, p, target))
  if (
    !l &&
    nearestLoot(d, p) === target &&
    (!('big' in target && target.big) || distance(p, target) < 1.25)
  )
    i.action = true
  if (
    i.action &&
    'big' in target &&
    target.big &&
    p.bot &&
    s.players.some(
      (q, j) => !q.bot && j !== d.op && d.crew[j].carry < 0 && !d.crew[j].grabs,
    )
  )
    i.action = false
  const danger = d.guards.some(
    (g) =>
      distance(p, g) < RANGE &&
      !darkened(d, g) &&
      los(d, p, g) &&
      faces(g, p, g.angle, ARC + 0.25),
  )
  const oven = d.ovens.some((o) =>
    inside({ x: p.x + 1.35 * i.x, z: p.z + 1.35 * i.z }, o, 0.38),
  )
  i.special = (danger && (shadow(d, p) || r.alert > 0.3) && !oven) !== r.sneak
  i.jump = oven && p.ground
  return i
}
export const rules: Rules = {
  rounds: 9,
  coop: true,
  twists: [
    'Long blackout',
    'Speedy feet',
    'Sleepy guards',
    'Jumbo jumps',
    'Quick lights',
    'Double small loot',
  ],
  pictures: ['🌘', '👟', '😴', '🦘', '💡', '💎'],
  start,
  step,
  bot,
}
