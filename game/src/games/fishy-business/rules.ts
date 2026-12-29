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
  type Player,
  type Point,
  type State,
  type Input,
} from '../../kit/types'

type Spot = { x: number; z: number }
export const fish = { x: -2.5, z: 5.4 },
  banned = { x: 2.5, z: 5.4 }
export const ice = { x: -5, z: 0 },
  band = { x: 5, z: 0 },
  boat = { x: 0, z: -5 }
export const hidden = (p: Spot) => Math.abs(p.x) <= 5 && p.z >= 3
export const cargo = ['Jellyfish', 'Clocks', 'Toy ducks']
const crewMember = (base: number) => ({
  packed: 0,
  loaded: 0,
  sneak: false,
  carrying: -1,
  base,
})
export type Crate = Point & {
  owner: string
  banned: boolean
  baited: boolean
  loaded: boolean
  iced: boolean
  revealed: boolean
  tell: number
  clue: string
  clueTime: number
  shake: number
  tells: number
  byBand: boolean
  quiet: boolean
  shaken: boolean
  sniffed: boolean
  smell: number
  sound: number
}
export type Match = {
  inspector: string
  arena: number
  crew: Record<string, ReturnType<typeof crewMember>>
  crates: Crate[]
  opened: number
  hold: number
  target: number
  stage: 'run' | 'reveal'
  ticks: number
  flood: number
  limit: number
  reveal: number
  seed: number
  lastLoad: number
  grace: boolean
  cursor: number
}
const checkRange = 2.35
const byMusic = (s: State, p: Spot) => s.twist !== 1 && distance(p, band) < 3
const value = (s: State, c: Crate) => (c.banned ? 3 : s.twist === 5 ? 2 : 1)

function spawn(s: State, d: Match, p: Player, n: number) {
  d.crew[p.id] = crewMember(p.score)
  const position =
    p.id === d.inspector
      ? body(0, -2.4)
      : body(n === 0 ? 0 : n === 1 ? -1.2 : 1.2, 4)
  Object.assign(p, position, {
    ground: true,
    cool: 0,
    angle: p.id === d.inspector ? Math.PI : 0,
  })
}

function start(s: State) {
  const limit = s.players.length === 2 ? 53 : 49
  const inspector = s.players[(s.round || 1) % s.players.length].id
  const idx = Math.max(0, s.round - 1)
  const d: Match = {
    inspector,
    arena: (idx + (s.players.length === 3 ? Math.floor(idx / 3) : 0)) % 3,
    crew: {},
    crates: [],
    opened: -1,
    hold: 0,
    target: -1,
    stage: 'run',
    ticks: 0,
    flood: -99,
    limit,
    reveal: -1,
    seed: s.frame,
    lastLoad: -1,
    grace: false,
    cursor: 0,
  }
  s.data = d
  s.focusTime = 0
  if (s.phase === 'play') s.time = limit
  s.players.forEach((p, n) => spawn(s, d, p, n))
}

function crate(p: Player, illegal: boolean, iced: boolean): Crate {
  return {
    x: 0,
    y: 1.2,
    z: 3.2,
    owner: p.id,
    banned: illegal,
    baited: false,
    iced,
    loaded: false,
    revealed: false,
    tell: 0,
    clue: '',
    clueTime: 0,
    shake: 0,
    tells: 0,
    byBand: false,
    quiet: false,
    shaken: false,
    sniffed: false,
    smell: 0,
    sound: 0,
  }
}

// Give each new inspector a guaranteed target during practice,
// even if nobody found the loading ramp. The rehearsal never awards coins.
function practice(s: State, d: Match, first: Player) {
  const second = s.players[1]
  if (!second) return
  d.inspector = first.id
  d.opened = d.target = -1
  d.hold = 0
  s.players.forEach((p, n) => spawn(s, d, p, n))
  const sample = crate(second, true, false)
  Object.assign(sample, { loaded: true, x: -1.25, y: 0.64, z: -5.85 })
  d.crates = [sample]
  d.crew[second.id].packed = d.crew[second.id].loaded = 1
  first.z = -4.25
  first.angle = 0
  announce(s, 'join', 'Swap roles! Inspect the practice crate')
}

export function nearest(s: State, p: Player) {
  const d = s.data as Match
  // A passing carrier can move closer without taking over a held lid.
  // Use the same choice for prompts, clues and the inspection itself.
  if (d.hold > 0 && p.id === d.inspector) {
    const c = d.crates[d.target]
    if (c && !c.revealed && !hidden(c) && distance(c, p) <= checkRange)
      return d.target
  }
  let best = checkRange,
    at = -1
  for (const [n, c] of d.crates.entries()) {
    if (c.revealed || hidden(c)) continue
    const r = distance(c, p)
    if (r <= best) {
      best = r
      at = n
    }
  }
  return at
}

// One challenge per delivered box. A false tell is indistinguishable from
// the real sound and leaves both sniff and shake available to the inspector.
export function bluff(s: State, p: Player) {
  const d = s.data as Match
  if (d.opened >= 0 || d.stage !== 'run' || d.crew[p.id]?.carrying !== -1)
    return -1
  return d.crates.findIndex(
    (c) =>
      c.owner === p.id &&
      c.loaded &&
      !c.revealed &&
      !c.baited &&
      distance(c, p) < checkRange,
  )
}
function bin(p: Player) {
  if (distance(fish, p) < 1.95) return fish
  if (distance(banned, p) < 1.95) return banned
}

export function prompts(s: State, p: Player): [string, string] {
  const d = s.data as Match,
    k = d.crew?.[p.id]
  if (!k || d.stage !== 'run') return ['', '']
  if (p.id === d.inspector) {
    if (d.opened >= 0 || nearest(s, p) < 0) return ['', '']
    return [d.hold > 0 ? 'Open' : 'Shake', 'Sniff']
  }
  if (d.grace) return ['', '']
  const c = d.crates[k.carrying]
  const action = c
    ? distance(boat, p) < 2.3
      ? 'Load'
      : !c.iced && distance(ice, p) < 2.1
        ? 'Ice'
        : ''
    : bluff(s, p) >= 0
      ? 'Bluff'
      : bin(p) && k.packed < 3
        ? 'Pack'
        : ''
  return [action, k.sneak ? 'Run' : 'Sneak']
}

function move(s: State, d: Match, p: Player, i: Input) {
  const k = d.crew[p.id],
    loaded = k.carrying >= 0
  const inspector = p.id === d.inspector
  const speed = inspector
    ? 6.5
    : k.sneak
      ? 1.55
      : loaded
        ? s.twist === 4
          ? 1.85
          : 3.35
        : 5.5
  const jump = p.ground && i.jump
  walk(p, i, speed, 24, loaded && s.twist === 4 ? 5 : 8.5)
  floor(p)
  if (jump) announce(s, 'jump')
  if (p.ground && Math.abs(d.flood - p.z) < 0.8) p.x += 0.125
  p.x = clamp(p.x, -9, 9)
  p.z = clamp(p.z, -4.5, inspector ? 2.65 : 6.5)
  return jump
}

function delivery(s: State, d: Match, p: Player, c: Crate) {
  const k = d.crew[p.id]
  const slot = d.crates.filter((b) => b.loaded).length
  // Fill symmetrically from the middle so even the first box is in reach.
  const x = [-1.25, 1.25, -3.75, 3.75, -6.25, 6.25][slot]
  Object.assign(c, { x, y: 0.64, z: -5.85, loaded: true })
  k.carrying = -1
  k.loaded++
  k.sneak = false
  d.lastLoad = d.ticks
  if (s.phase === 'play') {
    p.stat++
    if (c.revealed && !c.banned) p.score += value(s, c)
  }
  announce(
    s,
    'load',
    p.profile.name +
      ' loaded #' +
      (d.crates.indexOf(c) + 1) +
      ' • ' +
      k.loaded +
      '/3',
  )
}

function smuggle(s: State, d: Match, p: Player, i: Input) {
  const k = d.crew[p.id]
  if (i.special) {
    k.sneak = !k.sneak
    announce(s, 'click')
  }
  const vx = p.vx,
    vz = p.vz
  const jump = move(s, d, p, i)
  const c = d.crates[k.carrying]
  if (!c) {
    const bait = i.action ? bluff(s, p) : -1
    if (bait >= 0) {
      const box = d.crates[bait]
      box.baited = true
      box.tell = 1.35
      box.tells += 2
      box.shake = 0.55
      announce(
        s,
        d.arena === 0 ? 'splash' : d.arena === 1 ? 'tick' : 'boing',
        p.profile.name + ' challenges the inspector!',
      )
      return
    }
    const source = bin(p)
    if (i.action && source && k.packed < 3) {
      k.packed++
      k.carrying = d.crates.length
      d.crates.push(crate(p, source === banned, s.twist === 0))
      // The shed has a single exit. Neither the outgoing position nor the
      // announcement tells the inspector which bin this player visited.
      Object.assign(p, body(0, 3.2), { ground: true, angle: 0 })
      announce(s, 'load', p.profile.name + ' packed crate ' + k.packed + '/3')
    }
    return
  }
  c.x = p.x
  c.y = p.y + 1.2
  c.z = p.z
  if (i.action && distance(p, boat) < 2.3) return delivery(s, d, p, c)
  if (i.action && !c.iced && distance(p, ice) < 2.1) {
    c.iced = true
    announce(s, 'pop', p.profile.name + ' added ice')
  }
  if (c.revealed || hidden(p)) return
  const music = byMusic(s, p)
  c.byBand ||= music
  c.quiet ||= k.sneak
  // Jellyfish leak with time, clocks chatter on fast strides, ducks squeak
  // on abrupt changes of footing. A jump can also make ordinary fish slosh.
  const fast = Math.hypot(p.vx, p.vz) > 2
  const turning = Math.hypot(p.vx - vx, p.vz - vz) > 1.45
  const tell =
    d.arena === 0
      ? d.ticks % (k.sneak ? 70 : 35) === 0
      : d.arena === 1
        ? fast && !music && d.ticks % 23 === 0
        : turning && !music
  if (c.tell <= 0 && ((jump && !music) || (c.banned && tell && !c.iced))) {
    c.tells++
    c.tell = 0.68
    announce(s, d.arena === 0 ? 'splash' : d.arena === 1 ? 'tick' : 'boing')
  }
}

// Each kind of investigation samples a different clue once. Repeating a
// shake cannot turn a weak clue into certainty. No announcements name cargo.
function clue(s: State, d: Match, c: Crate, n: number, shake: boolean) {
  const salt = (d.seed + 31 * n + (shake ? 7 : 17)) % 13
  const muffled = shake ? byMusic(s, c) || c.iced : c.iced
  const signal = muffled
    ? 0
    : salt < 3
      ? 0
      : (c.banned ? 1 : -1) * (salt === 4 ? -1 : 1)
  if (shake) {
    c.shake = 0.55
    if (!c.shaken) c.sound = signal
    c.shaken = true
    const sound = ['Wet thump', 'Ticking', 'Squeaking'][d.arena]
    c.clue =
      'Shake • ' +
      (c.sound > 0 ? sound : c.sound < 0 ? 'Soft slosh' : 'Muffled')
  } else {
    if (!c.sniffed) c.smell = signal
    c.sniffed = true
    c.clue =
      'Sniff • ' + (c.smell > 0 ? 'Odd scent' : c.smell < 0 ? 'Salty' : 'Faint')
  }
  c.clue +=
    ' • ' +
    s.players.find((q) => q.id === c.owner)!.profile.name +
    ' #' +
    (n + 1)
  c.clueTime = 2.5
  announce(s, shake ? 'kick' : 'pop', c.clue)
}

function open(s: State, d: Match, p: Player, n: number) {
  const c = d.crates[n],
    owner = s.players.find((q) => q.id === c.owner)!
  c.revealed = true
  d.opened = n
  d.hold = 0
  c.clueTime = 0
  c.tell = 0
  if (s.phase === 'play') {
    // A last-second inspection gets its full camera beat before autoplay.
    if (s.time < 1.35) {
      s.time = 1.35
      d.grace = true
    }
    p.score += c.banned ? 3 : -2
    if (!c.banned) owner.score += 2 + (c.loaded ? value(s, c) : 0)
  }
  const detail = c.banned
    ? cargo[d.arena] + '! ' + p.profile.name + ' takes 3'
    : 'Honest fish! ' + owner.profile.name + ' gets 2 from ' + p.profile.name
  announce(
    s,
    c.banned ? 'fire' : 'boing',
    s.phase === 'warm'
      ? 'Practice lid • ' + (c.banned ? cargo[d.arena] : 'Fish')
      : detail,
    c,
  )
}
function inspect(s: State, d: Match, p: Player, i: Input) {
  move(s, d, p, i)
  if (!i.held || d.opened >= 0) d.hold = 0
  const old = d.target
  const n = (d.target = nearest(s, p))
  if (old !== n) d.hold = 0
  if (n < 0 || d.opened >= 0) return
  const c = d.crates[n]
  if (i.action || i.special) clue(s, d, c, n, i.action)
  if (i.held && d.opened < 0) {
    d.hold += dt
    if (d.hold >= 1.1 - 1e-6) open(s, d, p, n)
  }
}

function reveal(s: State, d: Match) {
  while (d.cursor < d.crates.length) {
    const n = d.cursor++,
      c = d.crates[n]
    if (!c.loaded || c.revealed) continue
    const owner = s.players.find((p) => p.id === c.owner)!
    c.revealed = true
    d.reveal = n
    c.clueTime = c.tell = 0
    const gain = value(s, c)
    owner.score += gain
    announce(
      s,
      'catch',
      owner.profile.name +
        ' • ' +
        (c.banned ? cargo[d.arena] : 'Fish') +
        ' +' +
        gain,
      c,
    )
    return
  }
  d.reveal = -1
}

function finish(s: State, d: Match) {
  const earned = (p: Player) => p.score - d.crew[p.id].base
  const best = Math.max(...s.players.map(earned))
  const winners = s.players.filter((p) => earned(p) === best)
  const lead = winners[0]
  const load = d.crates.filter((c) => c.loaded).length
  const why =
    load === 0 && !best
      ? 'No crates made the boat'
      : (winners.length === 1
          ? lead.profile.name + ' +' + best
          : 'Tied at ' + best) +
        ' • ' +
        load +
        ' loaded'
  finishRound(s, winners.length === 1 ? lead.id : 'tie', why)
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  d.ticks++
  for (const [n, p] of s.players.entries()) if (!d.crew[p.id]) spawn(s, d, p, n)
  for (const c of d.crates) {
    c.tell = Math.max(0, c.tell - dt)
    c.clueTime = Math.max(0, c.clueTime - dt)
    c.shake = Math.max(0, c.shake - dt)
  }
  if (d.stage === 'reveal') {
    if (s.time < dt / 2) finish(s, d)
    else if ((d.ticks - d.lastLoad) % 41 === 0) reveal(s, d)
    return
  }
  if (s.phase === 'warm' && s.time <= 12 + 1e-6) {
    const [first, second, third] = s.players
    if (d.inspector === second?.id) practice(s, d, first)
    if (s.time <= 5.5 + 1e-6 && third && !third.bot && d.inspector === first.id)
      practice(s, d, third)
  }
  d.flood = s.twist === 2 ? Math.sin(d.ticks * 0.047) * 2.6 : -99
  for (const p of s.players)
    if (p.id !== d.inspector && !d.grace) smuggle(s, d, p, inputs[p.id])
  const officer = s.players.find((p) => p.id === d.inspector)!
  inspect(s, d, officer, inputs[officer.id])
  if (s.phase === 'warm' || s.time > dt / 2) return
  // Never let a last-tick loader skip the inspection window.
  const left = 150 - (d.ticks - d.lastLoad)
  if (!d.grace && d.lastLoad >= 0 && left > 0 && d.opened < 0) {
    d.grace = true
    s.time = left * dt
    announce(s, 'vote', 'Last inspection • Boat sealed')
    return
  }
  d.stage = 'reveal'
  d.lastLoad = d.ticks
  const count = d.crates.filter((c) => c.loaded && !c.revealed).length
  s.time = Math.max(1, count) * 41 * dt
  reveal(s, d)
}

// Deliberately restrict what the inspector's decision can see. Evidence
// consists of witnessed tells and tests the inspector actually performed.
type Evidence = Pick<
  Crate,
  'tells' | 'quiet' | 'byBand' | 'iced' | 'smell' | 'sound'
>
function likely(c: Evidence) {
  // Physical tests beat a suspicious route alone: a loud jump can be bait.
  return (
    Math.min(3, c.tells) * 0.48 +
    1.8 * c.smell +
    1.8 * c.sound +
    (c.quiet ? 0.24 : 0) +
    (c.byBand ? 0.25 : 0) +
    (c.iced ? 0.2 : 0)
  )
}
function patrol(s: State, d: Match, p: Player) {
  let best = -Infinity,
    target = -1
  if (d.opened >= 0)
    return towards(p, { x: 3 * Math.sin(d.ticks * 0.015), z: -1 })
  const decide = s.time < 8
  for (const [n, c] of d.crates.entries()) {
    if (c.revealed || hidden(c)) continue
    const r = distance(c, p)
    if (s.twist === 3 && r > 4.5 && !c.shaken && !c.sniffed) continue
    const inspect = (!c.shaken ? 2 : 0) + (!c.sniffed ? 2 : 0)
    const score = decide ? likely(c) : inspect * 4 - r
    if (!decide && !inspect) continue
    if (score > best) {
      target = n
      best = score
    }
  }
  if (target < 0 || (decide && best < 0.45))
    return towards(p, { x: 4 * Math.sin(d.ticks * 0.025), z: -1.4 })
  const c = d.crates[target]
  if (distance(p, c) > 1.72 || nearest(s, p) !== target) return towards(p, c)
  const i = idle()
  if (decide) {
    i.held = true
    i.action = !d.hold
  } else if (!c.shaken) i.action = true
  else if (!c.sniffed) i.special = true
  return i
}

function runner(s: State, d: Match, p: Player, seat: number) {
  const k = d.crew[p.id]
  if (k.carrying < 0) {
    if (k.packed >= 3) {
      const bait = d.crates.find(
        (c) => c.owner === p.id && c.loaded && !c.banned && !c.baited,
      )
      if (bait && d.opened < 0) {
        const i = towards(p, bait)
        i.action = distance(p, bait) < 1.78
        return i
      }
      return towards(p, { x: 3 * Math.sin(d.ticks * 0.025 + seat), z: -2 })
    }
    const roll = (d.seed + seat * 37 + k.packed * 17 + s.round * 53) % 11
    // Bluff on a few trips. After a lid is spent, the shortest run wins.
    const baited = d.crates.some((c) => c.owner === p.id && !c.banned)
    const source =
      d.opened >= 0 || baited || roll >= (s.twist === 5 ? 4 : 2) ? banned : fish
    const i = towards(p, source)
    i.action = distance(p, source) < 1.55
    return i
  }
  const own = d.crates[k.carrying]
  const route = k.packed === 1 ? d.arena : (d.seed + seat + k.packed) % 3
  const hide = own.banned && d.opened < 0 && s.time > 8
  const chill = hide && route === 0 && !own.iced
  const music = hide && route === 1 && s.twist !== 1 && !own.byBand
  const goal = chill ? ice : music ? band : boat
  const i = towards(p, goal)
  i.special = k.sneak !== (hide && !own.iced && !music && !chill)
  i.action = distance(p, goal) < 1.65 && !music
  i.jump = !own.banned && d.ticks % 54 === 0
  return i
}

function bot(s: State, p: Player, seat: number) {
  const d = s.data as Match
  if (
    !d.crew?.[p.id] ||
    d.stage !== 'run' ||
    (s.phase !== 'play' && s.phase !== 'warm')
  )
    return idle()
  return p.id === d.inspector ? patrol(s, d, p) : runner(s, d, p, seat)
}

export const rules: Rules = {
  rounds: 9,
  length: (s) => (s.players.length === 2 ? 8 : 9),
  total: true,
  coop: false,
  twists: [
    'Free ice',
    'No band',
    'Flood tide',
    'Fog bank',
    'Heavy crates',
    'Double fish',
  ],
  pictures: ['🧊', '🔇', '🌊', '🌫️', '🏋️', '🐟'],
  start,
  step,
  bot,
}
