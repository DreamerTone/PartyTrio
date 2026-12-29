import {
  announce,
  body,
  clamp,
  distance,
  dt,
  finishRound,
  floor,
  towards,
  type Rules,
} from '../../kit/rules'
import {
  idle,
  type Input,
  type Player,
  type Point,
  type State,
} from '../../kit/types'

export const names = [
  ['Static', 'Bubble', 'Steam'],
  ['Helm', 'Patch', 'Sail'],
  ['Pump', 'Frost', 'Piston'],
  ['Hook', 'Trap', 'Blast'],
]

export const resumePad = { x: 6, y: 0, z: 6 }

export type Rider = {
  dash: number
  cool: number
  hit: number
  shield: number
  glide: number
  boost: number
  cling: number
  cast: number
  jumped: boolean
  used: boolean
  dashed: boolean
  arrived: boolean
  shortcut: boolean
  airborne: boolean
  launched: number
  carry: boolean
  note: string
  noteTime: number
  falls: number
  onPad: boolean
  coyote: number
}

export type Socket = Point & {
  on: boolean
  auto: boolean
  needs: number
  origin: number
  swing: number
  source: number
}

export type Hazard = Point & {
  kind: 'rib' | 'press' | 'wall' | 'lint'
  width: number
  off: boolean
  home: number
  phase: number
}

export type Surge = Point & {
  kind: 'roller' | 'jolt' | 'geyser' | 'wave'
  width: number
  phase: number
  active: boolean
}

export type Spin = {
  chapter: number
  beat: number
  title: string
  clock: number
  elapsed: number
  chapterTime: number
  save: number
  resume: number
  seed: number
  rotation: number
  turn: number
  steer: number
  gap: number
  lane: number
  span: number
  patched: boolean
  roles: number[]
  riders: Rider[]
  tales: { soaked: number; jolts: number; flights: number; bursts: number }[]
  pads: Socket[]
  parcels: (Point | null)[]
  hazards: Hazard[]
  surge: Surge
  exit: Point
  short: Point | null
  pattern: number
  wind: number
  pressure: number
}

export function track(d: Spin) {
  return {
    left: -8,
    right: 8,
    start: 9,
    finish: -70,
    gap: d.gap,
    lane: d.lane,
    span: d.span,
    patched: d.patched,
  }
}

export function power(s: State, _p: Player, n: number) {
  const d: Spin = s.data
  return names[d.chapter][d.roles[n]]
}

export function target(s: State, _p: Player, n: number): Point {
  const d: Spin = s.data,
    role = d.roles[n]
  return (
    d.parcels[role] ??
    (d.pads[role].on
      ? (d.riders[n].shortcut && d.short) || d.exit
      : d.pads[role])
  )
}

const jobs = [
  ['Stick to the high bolt', 'Lift Static', 'Launch the crew'],
  ['Turn the sock', 'Mend the tear', 'Fill the sail'],
  ['Feed the pipes', 'Freeze the press', 'Fire the piston'],
  ['Peel the lint', 'Snare the fluff', 'Hit the heart'],
]

const ready = (d: Spin, pad: Socket) => pad.needs < 0 || d.pads[pad.needs].on
const open = (d: Spin) => d.pads.every((p) => p.on)

export function hint(s: State, p: Player, n: number): string {
  const d: Spin = s.data,
    r = d.riders[n],
    role = d.roles[n],
    pad = d.pads[role]
  if (r.arrived)
    return open(d) ? 'Use power to pull friends' : 'Wait or head back to help'
  const h = d.surge
  const near = p.z - h.z
  if (!r.shield) {
    if (h.kind === 'wave' && h.active && near > 0 && near < 21)
      return 'Jump the heart wave!'
    if (h.kind === 'jolt' && h.phase > 0.69 && !d.patched)
      return 'Jump the jolt!'
    if (
      h.kind === 'roller' &&
      h.active &&
      near > 1 &&
      near < 8 &&
      Math.abs(p.x - h.x) < 4
    )
      return 'Bounce off the roller'
  }
  if (
    pad.source >= 0 &&
    !d.pads[pad.source].on &&
    d.parcels[role] &&
    distance(p, d.parcels[role]!) < 4
  )
    return 'Catch from ' + names[d.chapter][pad.source]
  if (d.parcels[role])
    return 'Grab your ' + ['fuse', 'thread', 'valve', 'bait'][d.chapter]
  if (pad.on) {
    if (r.shortcut && d.short) return 'Take the fast zip!'
    if (h.kind === 'geyser' && near > -0.5 && near < 9)
      return 'Ride the jet or go around'
    if (!d.patched && p.z > d.gap && p.z - d.gap < 13)
      return 'Jump or go ' + (d.lane > 0 ? 'right' : 'left')
    return 'Meet at the zip'
  }
  if (!ready(d, pad) && distance(p, pad) < 4)
    return 'Need ' + names[d.chapter][pad.needs] + ' first'
  return jobs[d.chapter][role]
}

// Each line is a route, not a difficulty tier. The next stretch shuffles
// them, mirrors the course, and folds in moving parts and hand deliveries.
const routes = [
  ['Spin up', 'Cast off', 'Stoke up', 'Wake up'],
  ['Over the bars', 'Loose threads', 'Steam vents', 'Whiskers'],
  ['Pinball', 'Needle slalom', 'Hot aisle', 'Fangs'],
  ['Waterfall', 'Toe through', 'Boiler room', 'The sneeze'],
  ['Fuse run', 'Spool run', 'Valve run', 'Bait run'],
  ['Riptide', 'Tumble dry', 'Sluice', 'Furball'],
  ['Catapult', 'Crosswind', 'Pipe organ', 'Hairpin'],
  ['Whirlpool', 'Lost luggage', 'Ironing day', 'Claw marks'],
  ['Live wires', 'Darn it', 'All hands', 'Tail chase'],
  ['Spin out', 'Land ho', 'Blowout', 'Down the chute'],
]
const orders = [
  [
    [1, 0, 2],
    [2, 1, 0],
    [1, 2, 0],
  ],
  [
    [0, 1, 2],
    [1, 0, 2],
    [2, 0, 1],
  ],
  [
    [0, 1, 2],
    [1, 0, 2],
    [2, 0, 1],
  ],
  [
    [0, 1, 2],
    [1, 0, 2],
    [0, 1, 2],
  ],
]

function begin(s: State, d: Spin, beat: number) {
  const c = d.chapter,
    tier = Math.max(0, (s.round - 1) % 6)
  const warm = s.phase === 'warm'
  const pattern = beat === 9 || !tier ? beat : (beat + tier * 4) % 9
  const seed = d.seed + (beat + 1) * 17 + s.round * 11
  const side = seed % 2 ? 1 : -1
  d.beat = beat
  d.pattern = pattern
  d.clock = 0
  d.steer = d.wind = d.pressure = 0
  d.title = routes[pattern][c]
  d.gap = -45 - (seed % 7)
  d.span =
    [3.5, 4, 4.5, 5, 4.5, 3.5, 6.5, 4, 5, 5.5][pattern] + (tier > 3 ? 0.5 : 0)
  d.lane = seed % 5 < 2 ? -side : side
  d.patched = false
  d.exit = { x: seed % 3 ? 5 * d.lane : 0, y: 0, z: -66 }
  d.short = pattern >= 2 ? { x: -d.lane * 5.2, y: 0, z: d.gap - 9 } : null
  d.turn = seed % 9
  d.surge = {
    kind: (['roller', 'jolt', 'geyser', 'wave'] as const)[c],
    phase: 0,
    active: false,
    x: 0,
    y: 0,
    z: 0,
    width: c % 2 ? 16 : 4,
  }
  d.riders = s.players.map((p, n) => {
    Object.assign(p, body([0, -3, 3][n], 6), {
      angle: 0,
      ground: true,
      cool: 0,
    })
    const r = d.riders[n]
    return {
      cool: 0,
      dash: 0,
      hit: 0,
      shield: 0,
      glide: 0,
      boost: 0,
      cling: 0,
      cast: 0,
      jumped: r?.jumped ?? false,
      dashed: r?.dashed ?? false,
      used: r?.used ?? false,
      arrived: false,
      carry: false,
      shortcut: false,
      airborne: false,
      launched: 0,
      note: '',
      noteTime: 0,
      falls: r?.falls ?? 0,
      onPad: false,
      coyote: 0,
    }
  })
  const variant = [0, 0, 1, 0, 2, 1, 0, 2, 1, 0][pattern]
  const order = orders[c][variant].filter((r) => r < s.players.length)
  if (order.length < 3) order.push(2)
  d.pads = [0, 1, 2].map((role) => {
    const pos = order.indexOf(role),
      auto = role >= s.players.length
    const high = c === 0 && role === 0
    // A late shuttle turns the course sideways, running along the
    // machines. On the return leg the second worker doubles back.
    const shuttle = pattern === 4 || pattern === 8 || pattern === 9
    const x =
      (high ? 7 : pos === 1 ? -4.9 : pos ? 4.5 : c === 0 ? -5.1 : 4.7) * side
    const z = shuttle
      ? [-26, -16, d.gap + 10][pos]
      : [-13 - (seed % 6), -24 - (seed % 5), d.gap + 9][pos]
    const swing = high
      ? 0
      : c === 3 && role === 1
        ? 2.25
        : c === 2 || pattern === 5 || pattern === 7 || tier > 2
          ? 1.9
          : 0
    // Some legs split the party: both upstream machines can run at once.
    const parallel = (pattern === 2 || pattern === 8) && !high && c !== 3
    const needs = high
      ? 1
      : !pos || (pos === 1 && parallel)
        ? -1
        : order[pos - 1]
    return {
      x,
      y: high ? 3.65 : 0,
      z,
      on: false,
      auto,
      needs,
      origin: x,
      swing,
      source: -1,
    }
  })
  d.parcels = d.pads.map((p, r) => {
    if (p.auto) return null
    const pos = order.indexOf(r)
    // A fuse, thread, valve or bait can also be a hand-off. The item
    // comes loose at the upstream machine when a friend powers it.
    if (
      p.needs >= 0 &&
      (pattern === 4 || pattern === 9 || (tier >= 2 && pattern === 3))
    ) {
      p.source = p.needs
      const source = d.pads[p.source]
      return { x: source.x * 0.75, y: 0, z: source.z + 2.2 }
    }
    const convoy =
      pattern === 8 ||
      pattern === 9 ||
      pattern === 4 ||
      (tier >= 2 && pattern === 6)
    const single =
      pattern === 6 || (tier > 0 && pattern % 2) || (tier > 3 && pattern === 2)
    if (!convoy && !(single && pos === seed % s.players.length)) return null
    return {
      x: -Math.sign(p.x) * 5.7,
      y: 0,
      z: p.z + (convoy ? 3 : 7) + (seed % 3),
    }
  })
  d.hazards = []
  function add(kind: Hazard['kind'], z: number, width: number, phase = 0) {
    d.hazards.push({ kind, x: 0, y: 0, z, width, off: false, phase, home: z })
  }
  // A wall sweeps across lanes. Low ribs and lint can be vaulted.
  // Presses must be crossed on the upstroke or while chilled by Frost.
  const bar = c === 3 ? 'lint' : 'rib'
  const block = c === 2 ? 'press' : 'wall'
  add(pattern === 2 || pattern === 7 ? block : bar, -3, pattern === 1 ? 15 : 8)
  if (warm) {
    add('rib', -55, 10, 1)
  } else {
    switch (pattern) {
      case 0:
        add(bar, -32, 8, 2)
        break
      case 1:
        add(bar, -11, 14, 1)
        add(bar, -39, 12, 3)
        break
      case 2:
        add(block, -10, 6, 3)
        add(block, -32, 7)
        add(block, -40, 6, 3)
        break
      case 3:
        add('press', -11, 10)
        add('press', -32, 12, 2)
        break
      case 4:
        add(block, -21, 7, 2)
        add(bar, -33, 12)
        break
      case 5:
        add(bar, -12, 9, 3)
        add('lint', -30, 7, 1)
        add(bar, -40, 12, 1)
        break
      case 6:
        add(block, -9, 7, 2)
        add('press', -32, 14)
        break
      case 7:
        add('press', -19, 11)
        add(block, -32, 9, 3)
        add('press', -41, 13, 2)
        break
      case 8:
        add('lint', -11, 8, 2)
        add(block, -22, 8)
        add(bar, -38, 14)
        break
      case 9:
        add(block, -10, 8, 2)
        add('press', -22, 11)
        add(bar, -33, 14)
        add('lint', -39, 6)
        break
    }
    if (tier >= 3 || c === 3) add(c === 3 ? 'lint' : 'rib', -7, 6, 3)
    add(pattern === 2 || pattern === 7 ? 'wall' : bar, -60, 10, 2)
  }
  animate(d)
}

function start(s: State) {
  const old: Partial<Spin> = s.data
  const warm = s.phase === 'warm',
    first = s.phase === 'play' && s.round === 1
  const fromWarm = first && old.resume !== undefined && !!s.data.started
  if (fromWarm && old.resume) {
    s.round = old.resume
    for (const p of s.players) p.rounds = s.round - 1
  }
  const seed = warm || (first && !fromWarm) ? s.frame : (old.seed ?? s.frame)
  const chapter = Math.max(0, Math.floor((s.round - 1) / 6))
  const rotation = (seed + Math.max(0, s.round - 1)) % s.players.length
  for (const p of s.players) {
    if (warm || first) p.stat = 0
    p.score = 0
  }
  const d: Spin = {
    chapter,
    seed,
    rotation,
    beat: 0,
    title: '',
    clock: 0,
    elapsed: 0,
    turn: 0,
    chapterTime:
      !warm && !first && old.chapter === chapter ? (old.chapterTime ?? 0) : 0,
    save: 0,
    resume: 0,
    roles: s.players.map((_, i) => (rotation + i) % s.players.length),
    gap: 0,
    lane: 1,
    span: 0,
    patched: false,
    steer: 0,
    wind: 0,
    pressure: 0,
    pattern: 0,
    pads: [],
    parcels: [],
    hazards: [],
    surge: {
      kind: 'roller',
      phase: 0,
      active: false,
      x: 0,
      y: 0,
      z: 0,
      width: 4,
    },
    riders: [],
    tales:
      (!warm && !first && old.tales) ||
      s.players.map(() => ({ soaked: 0, jolts: 0, flights: 0, bursts: 0 })),
    exit: { x: 0, y: 0, z: 0 },
    short: null,
  }
  s.data = d
  begin(s, d, 0)
  s.time = warm ? 25 : 0
}

function animate(d: Spin) {
  for (let i = 0; i < d.pads.length; i++) {
    const p = d.pads[i]
    if (!p.on && p.swing) p.x = p.origin + p.swing * Math.sin(d.turn + i)
  }
  for (const h of d.hazards) {
    const a = d.turn * 1.4 + h.phase
    h.x = clamp(
      Math.sin(a) * (8 - h.width / 2) + (d.chapter === 1 ? d.steer * 4 : 0),
      -8,
      8,
    )
    if (h.kind === 'press') h.y = 2.55 * (1 + Math.cos(a * 1.36))
    if (h.kind === 'lint') h.z = h.home + 2.5 * Math.cos(a * 1.3)
    if (h.kind === 'wall' && d.pattern === 7)
      h.z = h.home + 1.7 * Math.sin(a * 0.85)
    h.off =
      (d.chapter === 0 && d.pads[0].on && h.kind === 'rib') ||
      (d.chapter === 2 && d.pads[1].on && h.kind === 'press') ||
      (d.chapter === 3 && (d.pads[2].on || (d.pads[1].on && h.kind === 'lint')))
  }
}

const decay = (seconds: number) => (seconds <= dt + 1e-8 ? 0 : seconds - dt)
const reach = (s: State) => (s.twist === 5 ? 4.7 : 2.35)
function note(r: Rider, message: string) {
  r.note = message
  r.noteTime = 1.5
}

const effects = [
  ['Ribs shorted!', 'Bubble lift!', 'Steam launch!'],
  ['Sock turning!', 'Gap stitched!', 'Full sail!'],
  ['Pipes flowing!', 'Press frozen!', 'Piston blast!'],
  ['Shell peeled!', 'Lint trapped!', 'Heart hit!'],
]

// Unplugged powers also work on the course. Plugging into a machine
// reaches the whole party. A free cast reaches teammates within 6m.
function cast(
  s: State,
  d: Spin,
  role: number,
  n: number,
  plug: boolean,
  i: Input,
) {
  const p = s.players[n]
  if (p) {
    const r = d.riders[n]
    p.cool = 1.4
    r.cast = 0.8
    r.used = true
    if (plug) {
      if (s.phase === 'play') p.stat++
      r.carry = false
    }
  }
  if (plug) d.pads[role].on = true
  const c = d.chapter
  if (c === 1 && role === 0) {
    d.steer = Math.abs(i.x) > 0.45 ? Math.sign(i.x) : -d.lane
  }
  if (c === 1 && role === 1 && plug) d.patched = true
  if (c === 1 && role === 2) d.wind = plug ? 3 : 1.5
  // Run a quarter turn of pressure down the pipe over the next second,
  // so another player's moving valve never snaps out from under them.
  if (c === 2 && role === 0) d.pressure = 1
  if (c === 3 && role === 0 && plug) {
    // Hook strips a moving shield, reeling the snare within reach.
    d.pads[1].swing = 0
  }
  for (let j = 0; j < s.players.length; j++) {
    const q = s.players[j],
      other = d.riders[j]
    if (other.arrived || q.y < -0.2 || (!plug && distance(p, q) > 6)) continue
    if (role === 2) {
      other.boost = plug ? 3 : 1.8
      if (c !== 1) {
        other.glide = plug ? 4 : 1.7
        other.shield = Math.max(other.shield, 1.3)
        if (c !== 3) {
          q.vy = c === 2 ? 14 : 11
          q.ground = false
        }
      }
    } else if ((c === 0 && role === 1) || (c === 2 && role === 0)) {
      other.glide = plug ? 5 : 2
      if (j !== n && distance(p, q) < 6) {
        q.ground = false
        q.vy = 12
      }
    } else if (c === 0 && role === 0) {
      if (j === n && Math.abs(q.x) > 5.4) other.cling = 0.85
      other.shield = Math.max(other.shield, 1.5)
    } else {
      other.shield = Math.max(other.shield, plug ? 4 : 1.8)
    }
  }
  const message = effects[c][role]
  if (plug) {
    const boss = c === 3 && role === 2
    if (p) note(d.riders[n], message)
    announce(s, 'power', message, boss ? d.pads[role] : undefined)
  } else announce(s, 'power')
}

function use(s: State, d: Spin, p: Player, n: number, i: Input) {
  const r = d.riders[n],
    role = d.roles[n],
    pad = d.pads[role]
  const near = distance(p, pad) < reach(s),
    parcel = d.parcels[role]
  if (
    parcel &&
    (pad.source < 0 || d.pads[pad.source].on) &&
    distance(p, parcel) < reach(s)
  ) {
    d.parcels[role] = null
    r.carry = true
    note(r, 'Got it!')
    announce(s, 'power')
  }
  if (!i.action && !i.held) return
  if (!pad.on && near) {
    if (d.parcels[role] || !ready(d, pad)) {
      if (i.action) {
        note(r, hint(s, p, n))
        announce(s, 'miss')
      }
      return
    }
    if (pad.y && p.y < pad.y - 1.4) {
      // Latch while the bubble is still rising. A single Action press
      // at the foot of the contact works even on a delayed connection.
      r.cling = 0.9
      return
    }
    cast(s, d, role, n, true, i)
  } else if (i.action && !p.cool) cast(s, d, role, n, false, i)
}

function cycle(s: State, d: Spin) {
  const h = d.surge
  const tier = (s.round - 1) % 6
  const tempo = 1 + 0.08 * tier + (d.chapter === 3 ? 0.05 * d.beat : 0)
  h.phase = (h.phase + (dt * tempo * (s.twist === 3 ? 0.38 : 1)) / 5.3) % 1
  switch (h.kind) {
    case 'roller':
      h.active = d.pattern >= 2
      h.x = 5.9 * Math.cos(h.phase * 2 * Math.PI)
      h.z = -20 - d.beat
      break
    case 'jolt':
      h.active = !d.patched && h.phase >= 0.94
      break
    case 'geyser':
      h.active = h.phase > 0.5 || d.pads[0].on
      h.x = -d.lane * 3.6
      h.z = d.gap + d.span / 2 + 2.2
      break
    case 'wave':
      h.active = !d.pads[2].on
      h.z = -68 + h.phase * 77
      break
  }
}

function knock(r: Rider, p: Player) {
  r.hit = 0.42
  r.shield = 2.2
  r.dash = r.cling = 0
  p.vz = 8
  p.vy = 5
  p.vx = 0
  p.ground = false
}

function ride(s: State, d: Spin, r: Rider, p: Player) {
  const h = d.surge
  if (!h.active || r.hit) return
  if (
    h.kind !== 'jolt' &&
    (Math.abs(h.x - p.x) > h.width / 2 || Math.abs(h.z - p.z) > 1.15)
  )
    return
  if (h.kind === 'geyser' || (h.kind === 'roller' && p.y > 0.45)) {
    if (r.launched || p.y > 2.2) return
    r.launched = 1.4
    r.boost = Math.max(r.boost, 1.6)
    r.glide = Math.max(r.glide, 1.3)
    p.vy = 13
    p.ground = false
    note(r, h.kind === 'geyser' ? 'Steam ride!' : 'Roller bounce!')
    announce(s, 'jump')
    return
  }
  if (r.shield || p.y > (s.twist === 2 ? 0.45 : 0.9)) return
  knock(r, p)
  if (h.kind === 'jolt') {
    p.vx = 11 * (d.steer || d.lane)
    p.vz = 2
    note(r, 'Jump the jolt!')
  } else if (h.kind === 'wave') note(r, 'Jump the wave!')
  else note(r, 'Jump on the roller!')
  announce(s, 'hit')
}

function bump(s: State, r: Rider, p: Player, h: Hazard) {
  if (
    h.off ||
    Math.abs(p.z - h.z) > 1 ||
    Math.abs(p.x - h.x) > h.width / 2 + (s.twist === 2 ? 0 : 0.38)
  )
    return
  const size = s.twist === 2 ? 0.55 : 1
  if (
    h.kind === 'press'
      ? p.y + 1.9 * size < h.y
      : p.y > (h.kind === 'wall' ? 3.6 : 1.05) * size
  )
    return
  knock(r, p)
  const why = {
    rib: 'Rib! Jump it',
    wall: 'Dodge the block',
    press: 'Wait for the press',
    lint: 'Lint! Jump it',
  }
  note(r, why[h.kind])
  announce(s, 'hit')
}

function move(s: State, d: Spin, p: Player, n: number, i: Input) {
  const r = d.riders[n],
    role = d.roles[n],
    pad = d.pads[role]
  r.noteTime = decay(r.noteTime)
  r.cast = decay(r.cast)
  r.shield = decay(r.shield)
  r.cling = decay(r.cling)
  r.hit = decay(r.hit)
  r.glide = decay(r.glide)
  r.boost = decay(r.boost)
  r.cool = decay(r.cool)
  r.dash = decay(r.dash)
  r.launched = decay(r.launched)
  r.coyote = p.ground ? 0.17 : decay(r.coyote)
  // A runner can leave a closed zip to help carry the next parcel.
  const back = i.z > 0.4 && !open(d) && !p.bot
  if (back) r.arrived = false
  if (r.arrived) return

  const m = Math.hypot(i.x, i.z)
  const strafe = i.x / Math.max(m, 1),
    forward = i.z / Math.max(m, 1)
  const lift =
    !!pad.y &&
    !pad.on &&
    ready(d, pad) &&
    !d.parcels[role] &&
    distance(p, pad) < reach(s)
  if (!r.hit) {
    if (!r.dash && m > 0.05) p.angle = Math.atan2(-i.x, -i.z)
    if (i.special && !r.cool && p.y >= -0.3) {
      r.cool = s.twist === 1 ? 1.5 : 2.5
      r.dash = s.twist === 1 ? 0.36 : 0.24
      r.dashed = true
      d.tales[n].bursts++
      r.cling = 0
      const speed = s.twist === 1 ? 24 : 17
      p.vx = -Math.sin(p.angle) * speed
      p.vz = -Math.cos(p.angle) * speed
      announce(s, 'dash')
    }
    if (
      i.jump &&
      (r.coyote || r.cling || (lift && p.y <= pad.y + 0.1 && p.vy < 1))
    ) {
      p.vy = s.twist === 0 ? 15.5 : s.twist === 4 ? 13 : 10
      p.ground = false
      p.y = Math.max(0, p.y)
      r.coyote = r.cling = 0
      r.jumped = true
      announce(s, 'jump')
    }
    if (!r.dash) {
      // Two pairs of hands carry a heavy part at full speed. Lone
      // carriers can dash through a tough corner or wait for an escort.
      const heavy =
        r.carry && !s.players.some((q) => q !== p && distance(q, p) < 4)
      const speed = 5.6 * (r.boost || d.wind ? 1.42 : heavy ? 0.68 : 1)
      const accel = !p.ground ? 0.22 : d.chapter === 1 ? 0.16 : 0.55
      p.vx += (strafe * speed - p.vx) * accel
      p.vz += (forward * speed - p.vz) * accel
      if (d.chapter === 1 && p.ground && !r.shield) {
        // Heel rolls from side to side until the tiller is turned.
        p.vx += d.steer ? -0.09 * d.steer : 0.35 * Math.sin(d.turn)
      }
    }
  }
  if (lift && !r.hit && (p.vy <= 8 || r.cling)) {
    p.vy = clamp((pad.y - p.y) * 7, -5, 8)
    p.ground = false
    if (r.cling) {
      p.vx = (pad.x - p.x) * 6
      p.vz = (pad.z - p.z) * 6
    }
  } else if (r.cling && Math.abs(p.x) > 5.3 && m < 0.25) {
    p.vy = 0
    p.ground = false
  } else {
    p.vy -= dt * (r.glide && p.vy < 0 ? 9 : 24)
    if (r.dash && p.vy < 0) p.vy = 0
  }
  const before = p.z
  p.x = clamp(p.x + p.vx * dt, -7.6, 7.6)
  p.z = clamp(p.z + p.vz * dt, -68, 8)
  p.y += p.vy * dt
  const hole =
    !d.patched && Math.abs(p.z - d.gap) < d.span / 2 && p.x * d.lane < 4
  if (!hole && p.y > -0.65) {
    const spring = s.twist === 4 && p.y <= 0 && p.vy < -5 && m > 0.2 && !r.hit
    floor(p)
    if (spring) {
      p.ground = false
      p.vy = 11
      announce(s, 'jump')
    }
  } else p.ground = false

  if (p.y < -3.8) {
    Object.assign(p, body(d.lane * 4.6, d.gap + d.span / 2 + 4), {
      ground: true,
    })
    r.hit = r.dash = r.cling = 0
    r.shortcut = r.airborne = false
    r.shield = 1.5
    r.falls++
    d.tales[n].soaked++
    note(r, 'Missed the gap!')
    announce(s, 'fall', p.profile.name + ' fell through!')
    return
  }
  if (p.y < -0.4) return
  if (before > d.gap && p.z <= d.gap) r.airborne = p.x * d.lane < 4 && p.y > 0
  const lip = d.gap - d.span / 2
  if (r.airborne && before > lip && p.z <= lip && p.y >= 0) {
    r.shortcut = true
    if (d.short) note(r, 'Fast zip!')
  }
  const wasHit = r.hit
  if (!p.ground && p.y > 1) d.tales[n].flights++
  ride(s, d, r, p)
  if (!r.shield)
    for (const h of d.hazards) {
      bump(s, r, p, h)
      if (r.hit) break
    }
  if (r.hit && !wasHit) d.tales[n].jolts++
  if (r.hit) return
  if (
    s.phase === 'warm' &&
    !p.bot &&
    d.save > 1 &&
    distance(p, resumePad) < 1.85
  ) {
    if (!r.onPad || i.action) {
      d.resume = r.onPad && d.resume ? 0 : d.save
      announce(
        s,
        'save',
        d.resume ? 'Continue at ' + d.resume : 'Starting fresh',
      )
    }
    r.onPad = true
    return
  }
  r.onPad = false
  use(s, d, p, n, i)
  if (lift && !pad.on && r.cling && p.y >= pad.y - 1.4)
    cast(s, d, role, n, true, i)
  if (
    pad.on &&
    !back &&
    (distance(p, d.exit) < 2.65 ||
      (r.shortcut && d.short && distance(p, d.short) < 2.65))
  ) {
    r.arrived = true
    Object.assign(p, body(p.x, p.z), { ground: true })
    announce(s, 'zip', p.profile.name + ' made the zip!')
  }
}

function step(s: State, inputs: Record<string, Input>) {
  const d: Spin = s.data
  d.clock += dt
  d.elapsed += dt
  d.chapterTime += dt
  d.turn += dt * (s.twist === 3 ? 0.38 : 1)
  if (d.pressure > 0) {
    d.turn += (dt * Math.PI) / 2
    d.pressure = decay(d.pressure)
  }
  d.wind = decay(d.wind)
  animate(d)
  cycle(s, d)
  if (s.phase === 'warm') {
    for (const p of s.players) {
      const save = inputs[p.id].checkpoint
      if (!p.bot && save && Number.isInteger(save) && save >= 2 && save <= 24)
        d.save = Math.max(d.save, save)
    }
  }
  for (let n = 0; n < s.players.length; n++) {
    const p = s.players[n]
    move(s, d, p, n, inputs[p.id])
  }
  if (s.players.length === 2 && d.pads[0].on && d.pads[1].on && !d.pads[2].on)
    cast(s, d, 2, -1, true, idle())
  if (!open(d)) return
  if (
    s.players.some(
      (p, n) => !p.bot && d.riders[n].arrived && inputs[p.id].action,
    )
  ) {
    for (const r of d.riders) r.arrived = true
  }
  if (!d.riders.every((r) => r.arrived)) return
  if (s.phase === 'warm') {
    begin(s, d, 0)
    announce(s, 'zip', 'Team zip! Try again')
    return
  }
  for (const p of s.players) p.score++
  if (d.beat < 9) {
    const next = d.beat + 1
    begin(s, d, next)
    announce(s, 'zip', 'Team zip! ' + d.title)
  } else {
    finishRound(
      s,
      'team',
      s.round === 24 ? 'Everyone escaped!' : 'Stretch ' + s.round + ' clear!',
    )
  }
}

export function pilot(s: State, p: Player, n: number): Input {
  const d: Spin = s.data,
    r = d.riders?.[n]
  if (!r || r.hit || r.arrived || (s.phase !== 'warm' && s.phase !== 'play'))
    return idle()
  const role = d.roles[n],
    pad = d.pads[role]
  let goal = target(s, p, n)
  let vault = false
  if (pad.on) {
    const dz = p.z - d.gap
    if (
      d.short &&
      (r.shortcut ||
        (r.airborne && dz > -d.span / 2) ||
        ((n + d.beat) % 3 !== 1 && !r.falls && dz > 0))
    ) {
      goal = d.short
      vault = dz > d.span / 2 - 0.3 && dz < d.span / 2 + 1.3
    } else if (!d.patched && dz > -d.span / 2 - 0.8) {
      goal = { x: 6 * d.lane, y: 0, z: d.gap - d.span / 2 - 2 }
      if (p.x * d.lane < 4.8 && dz < d.span / 2 + 2)
        goal.z = d.gap + d.span / 2 + 1.3
    }
  }
  const i = towards(p, goal),
    dist = distance(p, goal)
  if (!pad.on && !d.parcels[role] && distance(p, pad) < reach(s) - 0.3) {
    i.action = ready(d, pad)
    if (role === 0 && d.chapter === 1 && i.action) i.x = -d.lane
    return i
  }
  if (p.ground) {
    const h = d.surge
    const ahead = p.z - h.z
    if (
      (h.kind === 'jolt' && !d.patched && h.phase > 0.89) ||
      (h.kind === 'wave' && h.active && ahead > 0 && ahead < 6) ||
      (h.kind === 'roller' &&
        h.active &&
        ahead > 1 &&
        ahead < 3.5 &&
        Math.abs(h.x - p.x) < 4)
    )
      i.jump = true
    for (const h of d.hazards) {
      if (h.off || Math.abs(h.x - p.x) > h.width / 2 + 1.3) continue
      const ahead = p.z - h.z
      if (ahead < 0.6 || ahead > 3.5 || i.z >= 0) continue
      if (h.kind === 'wall' || h.kind === 'press') {
        if (h.kind === 'press' && h.y > 3.1) continue
        if (
          ((d.chapter === 0 && role === 0) || (d.chapter > 0 && role !== 2)) &&
          !p.cool
        )
          i.action = true
        else if (h.kind === 'wall' && !r.shield && ahead > 2.2) {
          i.x = h.x > 0 ? -1 : 1
          i.z = -0.55
        }
      } else i.jump = true
    }
  }
  if (vault) {
    i.jump = p.ground
    i.special = !r.cool
  } else if (!r.cool && dist > 12 && p.z > d.gap + 13 && !i.jump)
    i.special = true
  return i
}

export const rules: Rules = {
  rounds: 24,
  coop: true,
  mustWinFinal: true,
  twists: [
    'High bounce',
    'Rocket dash',
    'Tiny feet',
    'Slow hazards',
    'Spring floors',
    'Magnet hands',
  ],
  pictures: ['🌙', '🚀', '🐭', '🐌', '🌀', '🧲'],
  start,
  step,
  bot: pilot,
}
