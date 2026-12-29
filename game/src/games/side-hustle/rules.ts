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
import { idle, type Input, type Player, type State } from '../../kit/types'

export const COOK = 21,
  TRAYS = 15
export type Stand = {
  x: number
  stock: [number, number]
  price: number
  helper: boolean
  trays: boolean
  trouble: number
  used: boolean
  call: number
  note: string
  noteTime: number
  cooked: number
  called: number
  jumped: boolean
  changed: boolean
  start: number
  prep: number
}
export type Guest = {
  id: number
  x: number
  z: number
  vx: number
  food: 0 | 1
  rich: boolean
  target: number
  slot: number
  wait: number
  age: number
}
export type Market = {
  arena: number
  stands: Stand[]
  guests: Guest[]
  summary: string
  wave: number
  arrival: number
  nextId: number
  seed: number
  winner: string
}
export type Station = {
  x: number
  z: number
  n: number
  kind: 'pop' | 'waffle' | 'bell' | 'help' | 'box'
}
const tricks = ['Pigeons', 'Salt', 'Mime']
const market = (s: State): Market => s.data
export const capacity = (s: State, a: Stand) =>
  (a.trays ? 6 : 3) * (s.twist === 4 ? 2 : 1)
export const hasCook = (s: State, a: Stand) => a.helper || s.twist === 1
export const trickCost = (s: State) => (s.twist === 3 ? 3 : 6)
export const radius = (s: State) => (s.twist === 2 ? 18 : 9)

function layout(x: number, n: number): Station[] {
  return [
    { x: x - 2, z: 3, n, kind: 'pop' },
    { x: x + 2, z: 3, n, kind: 'waffle' },
    { x, z: 0, n, kind: 'bell' },
    { x: x - 3.5, z: 6, n, kind: 'help' },
    { x: x + 3.5, z: 6, n, kind: 'box' },
  ]
}
export const stations = (s: State) =>
  market(s).stands.flatMap((a, n) => layout(a.x, n))
function closest(points: Station[], p: Player) {
  let best: Station | undefined,
    d = 2.0001
  for (const point of points) {
    const r = distance(p, point)
    if (r < d) {
      best = point
      d = r
    }
  }
  return best
}
export const near = (s: State, p: Player) => closest(stations(s), p)
export function buttons(s: State, p: Player): [string, string] {
  const d = market(s),
    n = s.players.findIndex((q) => q.id === p.id),
    a = d.stands[n],
    at = near(s, p)
  if (!a || d.summary) return ['', '']
  if (at?.n === n && at.kind === 'help')
    return [a.helper ? '' : 'Hire', a.trays ? '' : 'Grow']
  const call = a.trouble && d.arena === 2 ? 'Muted' : 'Call'
  if (!at) return ['', call]
  if (at.kind === 'box')
    return [
      at.n === n
        ? a.trouble
          ? 'Clear'
          : ''
        : !a.used && !d.stands[at.n].trouble && p.score >= trickCost(s)
          ? 'Trick'
          : '',
      call,
    ]
  if (at.n !== n) return ['', call]
  if (at.kind === 'bell') return [a.price === 3 ? 'Fancy' : 'Cheap', call]
  return [
    a.trouble && d.arena === 1 ? '' : at.kind === 'pop' ? 'Pop' : 'Waffle',
    call,
  ]
}

// Keep the street sequence in the snapshot so a new host continues the same rush.
function random(d: Market) {
  d.seed = (Math.imul(1664525, d.seed) + 1013904223) >>> 0
  return d.seed / 4294967296
}
function arrivals(d: Market) {
  const festival = d.arena === 1,
    winter = d.arena === 2
  for (let row = 0; row < (festival ? 3 : 1); row++) {
    for (const a of d.stands) {
      if (d.guests.length >= 12) break
      const demo = !winter && !festival && d.wave < 2
      const x =
        a.x + (demo ? 0 : random(d) * 5 - 2.5) + (row - 1) * (festival ? 2 : 0)
      d.guests.push({
        id: d.nextId++,
        x,
        z: -4 - row * 1.5 - (d.wave % 2),
        // The street flows both ways. Sending everyone towards x=0
        // gave the middle seller first refusal on both neighbours' guests.
        vx: (random(d) < 0.5 ? -1 : 1) * 1.5,
        food: demo
          ? d.wave === 0
            ? 0
            : 1
          : random(d) < (winter ? 0.8 : 0.5)
            ? 1
            : 0,
        rich: demo ? d.wave === 1 : random(d) < (winter ? 0.78 : 0.42),
        target: -1,
        slot: -1,
        wait: 0,
        age: 0,
      })
    }
  }
  d.wave++
  d.arrival = festival ? 8 : 3.2
}
function start(s: State) {
  const old = market(s)
  // Rotate three stands between venues. Each owner gets the corner,
  // the busier centre and the other corner for three shifts apiece.
  const district = Math.max(0, Math.floor((s.round - 1) / 3))
  const stands = s.players.map((p, n): Stand => {
    const prior = s.round > 1 ? old.stands?.[n] : undefined
    const spot = s.players.length === 3 ? (n + district) % 3 : n
    const x = (spot - (s.players.length - 1) / 2) * 10
    Object.assign(p, body(x, 6), { angle: 0, ground: true, cool: 0 })
    if (!prior) p.score = p.stat = 0
    return {
      x,
      stock: [0, 0],
      price: 3,
      helper: !!prior?.helper,
      trays: !!prior?.trays,
      trouble: 0,
      call: 0,
      note: '',
      noteTime: 0,
      cooked: 0,
      called: 0,
      jumped: false,
      changed: false,
      start: p.score,
      used: false,
      prep: 4,
    }
  })
  const d: Market = {
    arena: district,
    stands,
    guests: [],
    summary: '',
    wave: 0,
    arrival: 0,
    nextId: 0,
    seed: s.frame + s.round * 151,
    winner: '',
  }
  s.data = d
  s.time = s.phase === 'warm' ? 25 : 52
  arrivals(d)
}
function note(a: Stand, msg: string) {
  a.note = msg
  a.noteTime = 2.2
}
function spend(s: State, n: number, cost: number) {
  const a = market(s).stands[n],
    p = s.players[n]
  if (p.score < cost) {
    note(a, 'Need $' + cost)
    announce(s, 'miss')
    return false
  }
  p.score -= cost
  return true
}
function use(s: State, n: number, point: Station, grow = false) {
  const d = market(s),
    a = d.stands[n],
    b = d.stands[point.n],
    p = s.players[n]
  if (p.cool > 0) return
  p.cool = 0.45
  if (a !== b) {
    if (point.kind !== 'box' || a.used || b.trouble) return
    const cost = trickCost(s)
    if (!spend(s, n, cost)) return
    b.trouble = 10
    a.used = true
    note(a, tricks[d.arena] + ' −$' + cost)
    note(b, 'Clear ' + tricks[d.arena] + ' at your box!')
    announce(
      s,
      'ouch',
      p.profile.name +
        ' sent ' +
        tricks[d.arena] +
        ' to ' +
        s.players[point.n].profile.name +
        '!',
      { x: b.x, y: 1, z: 2 },
    )
    return
  }
  switch (point.kind) {
    case 'box':
      if (!a.trouble) return
      a.trouble = 0
      note(a, 'Back in business!')
      announce(s, 'shield')
      break
    case 'help': {
      const cost = grow ? TRAYS : COOK
      if ((grow ? a.trays : a.helper) || !spend(s, n, cost)) return
      if (grow) a.trays = true
      else a.helper = true
      note(a, (grow ? 'Trays' : 'Cook') + ' −$' + cost)
      announce(
        s,
        'upgrade',
        p.profile.name + (grow ? ' doubled their trays!' : ' hired a cook!'),
      )
      break
    }
    case 'bell':
      a.price = 9 - a.price
      a.changed = true
      note(a, a.price === 3 ? 'Cheap · $3' : 'Fancy · $6')
      announce(s, 'bell')
      break
    default: {
      if (a.trouble && d.arena === 1) {
        note(a, 'Clear salt at your box!')
        return
      }
      const f = point.kind === 'pop' ? 0 : 1
      const qty = Math.min(
        capacity(s, a) - a.stock[f],
        (capacity(s, a) * 2) / 3,
      )
      a.stock[f] += qty
      if (qty) a.cooked++
      note(a, qty ? '+' + qty + (f ? ' waffles' : ' pops') : 'Tray full')
      announce(s, qty ? 'sizzle' : 'click')
    }
  }
}
function move(s: State, n: number, input: Input, points: Station[]) {
  const d = market(s),
    p = s.players[n],
    a = d.stands[n]
  a.call = Math.max(0, a.call - dt)
  a.noteTime = Math.max(0, a.noteTime - dt)
  a.trouble = Math.max(0, a.trouble - dt)
  if (hasCook(s, a) && !(a.trouble && d.arena === 1) && (a.prep -= dt) <= 0) {
    a.prep = 4
    for (let i = 0; i < (s.twist === 1 && a.helper ? 2 : 1); i++) {
      const f = a.stock[0] < a.stock[1] ? 0 : 1
      if (a.stock[f] < capacity(s, a)) a.stock[f]++
    }
  }
  if (input.jump && p.ground) {
    a.jumped = true
    announce(s, 'jump')
  }
  walk(p, input, s.twist === 5 ? 11.5 : 7)
  floor(p)
  p.x = clamp(p.x, -17, 17)
  p.z = clamp(p.z, -10, 10)
  for (const q of points) {
    const r = distance(p, q)
    if (r < 1 && p.ground) {
      p.x = q.x + (r ? (p.x - q.x) / r : 0)
      p.z = q.z + (r ? (p.z - q.z) / r : 1)
    }
  }
  const at = closest(points, p)
  if (input.action && at) use(s, n, at)
  if (!input.special) return false
  if (at?.n === n && at.kind === 'help') {
    use(s, n, at, true)
    return false
  }
  if (a.call || (a.trouble && d.arena === 2)) return false
  a.call = 3
  a.called++
  announce(s, 'horn')
  return true
}
// Reserve three places per row, starting on the shopper's side. A persistent
// slot means nobody has to change lanes when the customer ahead cashes out.
function joinLine(d: Market, g: Guest, n: number) {
  g.target = n
  if (n < 0) return
  const side = g.x < d.stands[n].x ? 1 : 2
  for (let row = 0; row < 4; row++) {
    const order =
      Math.abs(g.x - d.stands[n].x) < 1
        ? [0, side, 3 - side]
        : [side, 0, 3 - side]
    for (const column of order) {
      const slot = 3 * row + column
      if (!d.guests.some((q) => q.target === n && q.slot === slot)) {
        g.slot = slot
        return
      }
    }
  }
}
function street(s: State, calls: boolean[]) {
  const d = market(s)
  const caught = calls.map(() => 0)
  // Simultaneous pitches compete by distance. Rotate equal-distance ties.
  for (const g of d.guests) {
    if (g.target >= 0) continue
    let best = radius(s)
    for (let j = 0; j < calls.length; j++) {
      const n = (j + g.id) % calls.length
      if (!calls[n] || caught[n] >= 3 || (!g.rich && d.stands[n].price > 3))
        continue
      const r = distance(g, s.players[n])
      if (r <= best) {
        g.target = n
        best = r
      }
    }
    if (g.target >= 0) {
      joinLine(d, g, g.target)
      caught[g.target]++
    }
  }
  calls.forEach((call, n) => {
    if (call)
      note(
        d.stands[n],
        caught[n] ? 'Called ' + caught[n] + ' over!' : 'No takers nearby',
      )
  })
  d.guests = d.guests.filter((g) => {
    g.age += dt
    if (g.target < 0) {
      g.x += g.vx * dt
      if (Math.abs(g.x) > 16) g.vx = -Math.sign(g.x) * 1.5
      if (g.age > 12) return false
      if (g.age > 2.5) {
        joinLine(
          d,
          g,
          d.stands.findIndex(
            (a) =>
              (a.cooked > 0 || a.called > 0) &&
              a.stock[g.food] > 0 &&
              Math.abs(a.x - g.x) < 4.5 &&
              (a.price === 3 || g.rich),
          ),
        )
      }
      return true
    }
    const a = d.stands[g.target]
    const dx = a.x + [0, -1.8, 1.8][g.slot % 3] - g.x,
      dz = -1.2 - Math.floor(g.slot / 3) * 1.6 - g.z,
      r = Math.hypot(dx, dz)
    if (r > 0.15) {
      g.x += (dx / r) * dt * 5
      g.z += (dz / r) * dt * 5
      return true
    }
    if (
      (a.trouble && d.arena === 0) ||
      !a.stock[g.food] ||
      (!g.rich && a.price > 3)
    ) {
      g.wait += dt
      if (g.wait < 4) return true
      note(a, 'Lost a ' + (g.food ? 'waffle' : 'pop') + ' sale')
      return false
    }
    const p = s.players[g.target],
      money = a.price * (s.twist === 0 ? 2 : 1)
    p.stat++
    p.score += money
    a.stock[g.food]--
    note(a, (g.food ? 'Waffle' : 'Pop') + ' +$' + money)
    announce(s, 'take')
    return false
  })
  // Let walkers pass on opposite sides of the road. A shopper already at
  // the front of a queue keeps their place while another walks past.
  for (let j = 1; j < d.guests.length; j++) {
    const a = d.guests[j]
    for (let k = 0; k < j; k++) {
      const b = d.guests[k]
      const dx = b.x - a.x,
        dz = b.z - a.z
      if (dx * dx + dz * dz >= 1.21) continue
      const side = dz < 0 ? -1 : 1
      const push = (1.1 - Math.abs(dz)) * side
      if (!a.wait) a.z -= push * (b.wait ? 1 : 0.5)
      if (!b.wait) b.z += push * (a.wait ? 1 : 0.5)
    }
  }
}
function step(s: State, inputs: Record<string, Input>) {
  const d = market(s)
  if (s.phase === 'play' && s.time <= 2) {
    if (!d.summary) {
      const gains = s.players.map((p, n) => p.score - d.stands[n].start)
      const best = Math.max(...gains)
      const winner = gains.indexOf(best)
      d.winner =
        gains.lastIndexOf(best) === winner ? s.players[winner].id : 'tie'
      d.summary = s.players
        .map(
          (p, n) =>
            p.profile.name +
            ' ' +
            (gains[n] >= 0 ? '+' : '−') +
            '$' +
            Math.abs(gains[n]),
        )
        .join(' · ')
      announce(s, 'bell', d.summary)
    }
    if (!s.time) finishRound(s, s.round === 9 ? 'tie' : d.winner, d.summary)
    return
  }
  if ((d.arrival -= dt) <= 0) arrivals(d)
  const points = stations(s)
  street(
    s,
    s.players.map((p, n) => move(s, n, inputs[p.id], points)),
  )
}

function bot(s: State, p: Player, n: number) {
  const d = market(s),
    a = d.stands?.[n]
  if (!a || d.summary || (s.phase !== 'play' && s.phase !== 'warm'))
    return idle()
  const [pop, waffle, bell, help, box] = layout(a.x, n)
  function tap(at: Station, special = false) {
    const i = towards(p, at)
    if (distance(p, at) < 1.6) {
      if (special) i.special = true
      else i.action = true
    } else if (p.ground && distance(p, at) > 3) i.jump = true
    return i
  }
  if (a.trouble > 1) return tap(box)
  if (!a.cooked) return tap(d.arena === 2 ? waffle : pop)
  if (!a.helper && p.score >= COOK && s.round < 8) return tap(help)
  if (!a.trays && p.score >= TRAYS && s.round < 8) return tap(help, true)
  if (
    !a.used &&
    s.time < 26 &&
    s.time > 16 &&
    p.score >= trickCost(s) &&
    s.phase === 'play'
  ) {
    let rival = -1
    for (let j = 0; j < s.players.length; j++) {
      if (j === n || d.stands[j].trouble || s.players[j].score < p.score)
        continue
      if (rival === -1 || s.players[j].score > s.players[rival].score) rival = j
    }
    if (rival >= 0) return tap(layout(d.stands[rival].x, rival)[4])
  }
  // Give a player time to react to a fresh wave before a bot can call it.
  const around = d.guests.filter(
    (g) =>
      g.target === n ||
      (g.target < 0 && g.age > 1.2 && Math.abs(g.x - a.x) < 9),
  )
  const poor = around.some((g) => !g.rich && g.target === n)
  const fancy =
    !poor &&
    around.length &&
    around.filter((g) => g.rich).length >= around.length / 2
  if (around.length && !!fancy !== (a.price === 6)) return tap(bell)
  for (const f of [0, 1]) if (!a.stock[f]) return tap(f ? waffle : pop)
  const guest = around
    .filter((g) => g.target < 0 && (g.rich || a.price === 3))
    .sort((u, v) => distance(p, u) - distance(p, v))[0]
  if (guest && !a.call) {
    const i = towards(p, guest)
    i.special = distance(p, guest) < radius(s) - 0.3 && p.z < 2
    return i
  }
  return towards(p, { x: a.x, z: -2 })
}
export const rules: Rules = {
  rounds: 9,
  coop: false,
  total: true,
  twists: [
    'Double pay',
    'Free cooks',
    'Huge voices',
    'Half-price tricks',
    'Big trays',
    'Speedy feet',
  ],
  pictures: ['💰', '🧑‍🍳', '📣', '🕊️', '🍽️', '⚡'],
  start,
  step,
  bot,
}
