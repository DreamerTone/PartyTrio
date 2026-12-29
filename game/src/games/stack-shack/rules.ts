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

export type Food = 'bottom' | 'raw' | 'patty' | 'lettuce' | 'cheese' | 'top'
type Spot = { x: number; z: number }
const bins: Food[] = ['bottom', 'raw', 'lettuce', 'cheese', 'top']
export const pantry = bins.map((kind, k) => ({ x: k * 3 - 6, z: -5.5, kind }))
export const grill = { x: -7, z: 0 },
  plate = { x: 0, z: 0 },
  hatch = { x: 7, z: 0 },
  extra = { x: 0, z: 5.5 }

const cook = () => ({
  hand: '' as Food | '',
  steady: 0,
  grace: 0,
  brace: 0,
  grab: false,
  throw: false,
  stack: false,
  jump: false,
  grill: false,
})
export type Cook = ReturnType<typeof cook>
type Loose = Body & { kind: Food; age: number; from: string }
export type Match = {
  arena: number
  order: Food[]
  stack: Food[]
  carrier: string
  grill: number
  loose: Loose[]
  cooks: Record<string, Cook>
  customer: string
  spill: Spot
  sway: number
  pushX: number
  pushZ: number
  ticks: number
  limit: number
  served: boolean
  done: number
  total: number
}

// Short orders let two cooks learn the relay. Later tickets vary even on a rematch.
function ticket(round: number, seed: number, index = 0) {
  const count = [3, 3, 4, 5, 6, 7, 8, 9, 10, 12][round]
  const veggie = index ? index === 2 : round === 3 || round === 7
  const cheese = index ? index === 1 && round >= 4 : round === 4 || round === 8
  const rush = round === 5 || round === 9
  const order: Food[] = ['bottom']
  if (cheese) order.push('cheese', 'cheese')
  if (!veggie) order.push('patty')
  const menu: Food[] = veggie
    ? ['lettuce', 'cheese']
    : ['lettuce', 'cheese', 'patty']
  while (order.length < count - 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    let index = (seed >>> 16) % menu.length
    if (menu[index] === order.at(-1)) index = (index + 1) % menu.length
    order.push(menu[index])
  }
  order.push('top')
  const customer = veggie
    ? 'No meat, please!'
    : cheese
      ? 'Double cheese!'
      : rush
        ? 'Hurry, my ride is here!'
        : 'House special'
  const limit = [25, 47, 51, 56, 61, 57, 75, 80, 86, 80][round]
  return { order, customer, limit }
}

function start(s: State) {
  const t = ticket(s.round, s.frame)
  const d: Match = {
    ...t,
    arena: Math.max(0, s.round - 1) % 3,
    stack: [],
    carrier: '',
    grill: -1,
    loose: [],
    cooks: {},
    spill: { x: 3.5, z: -3 },
    sway: 0,
    pushX: 0,
    pushZ: 0,
    ticks: 0,
    served: false,
    done: 0,
    total: [1, 1, 2, 3, 3, 3, 4, 4, 4, 3][s.round],
  }
  s.data = d
  s.focusTime = 0
  if (s.phase !== 'warm') s.time = t.limit
  s.players.forEach((p, n) => {
    d.cooks[p.id] = cook()
    Object.assign(p, body([0, -3, 3][n], 3.8), {
      angle: 0,
      ground: true,
      cool: 0,
      score: 0,
    })
  })
}

const near = (p: Spot, t: Spot) => distance(p, t) < 1.95
function bin(p: Spot) {
  const b = pantry[Math.round((p.x + 6) / 3)]
  return b && near(p, b) ? b : undefined
}
function wrong(d: Match) {
  return d.stack.some((k, i) => k !== d.order[i])
}
function complete(d: Match) {
  return d.stack.length === d.order.length && !wrong(d)
}
function serving(s: State, p: Player) {
  return near(p, hatch) || (s.twist === 5 && near(p, extra))
}

export function prompts(s: State, p: Player): [string, string] {
  const d = s.data as Match,
    c = d.cooks?.[p.id]
  if (!c || d.served) return ['', '']
  if (d.carrier === p.id)
    return [serving(s, p) ? 'Serve' : '', c.brace > 0 ? 'Rest' : 'Steady']
  if (c.hand)
    return [
      near(p, plate) && !d.carrier
        ? 'Stack'
        : near(p, grill) && c.hand === 'raw'
          ? 'Grill'
          : '',
      'Throw',
    ]
  if (near(p, plate) && !d.carrier)
    return [complete(d) ? 'Lift' : '', d.stack.length ? 'Remove' : '']
  if (near(p, grill) && d.grill >= 0)
    return [d.grill >= 1 ? 'Grab' : 'Wait', '']
  return [bin(p) || d.loose.some((f) => near(p, f)) ? 'Grab' : '', '']
}

function loose(
  d: Match,
  p: Player,
  kind: Food,
  vx: number,
  vz: number,
  vy: number,
) {
  if (d.loose.length >= 12) d.loose.shift()
  d.loose.push({
    ...body(p.x, p.z, p.y + 1.25),
    kind,
    age: 0,
    from: p.id,
    vx,
    vz,
    vy,
  })
}

function special(s: State, d: Match, p: Player, c: Cook) {
  if (d.carrier === p.id) {
    if (c.brace > 0) return
    c.steady = 1.3
    c.brace = 2.5
    d.sway = 0
    announce(s, 'boing', 'Tower steady!')
  } else if (c.hand) {
    const speed = s.twist === 4 ? 21 : 11
    loose(
      d,
      p,
      c.hand,
      -Math.sin(p.angle) * speed,
      -Math.cos(p.angle) * speed,
      3.7,
    )
    c.hand = ''
    c.throw = true
    announce(s, 'throw', p.profile.name + ' sent a pass!')
  } else if (!d.carrier && near(p, plate) && d.stack.length) {
    c.hand = d.stack.pop()!
    announce(s, 'pop', 'Layer removed')
  } else return
  p.cool = 0.2
}
function heat(s: State, d: Match) {
  d.grill = s.twist === 2 ? 1 : 0
  announce(
    s,
    d.grill ? 'bell' : 'sizzle',
    d.grill ? 'Patty ready!' : 'Grill sizzling',
  )
}
function action(s: State, d: Match, p: Player, c: Cook) {
  const name = p.profile.name
  p.cool = 0.2
  if (d.carrier === p.id) {
    if (!serving(s, p)) return
    // Keep cooks, loose food and the grill in place between tickets. A spare
    // patty can buy seconds on the next rush, but may be useless for a veggie order.
    d.done++
    d.served = d.done >= d.total
    if (d.served) announce(s, 'win', name + ' served the tower!', p)
    else {
      const next = ticket(s.round, s.frame, d.done)
      d.order = next.order
      d.customer = next.customer
      d.carrier = ''
      d.stack = []
      d.sway = 0
      announce(
        s,
        'bell',
        'Served ' + d.done + '/' + d.total + ' • New ticket!',
        p,
      )
    }
    return
  }
  if (!d.carrier && near(p, plate)) {
    if (!c.hand) {
      if (complete(d)) {
        d.carrier = p.id
        announce(s, 'load', name + ' lifted the order')
      } else
        announce(
          s,
          'tick',
          wrong(d) ? 'Remove the mismatched layer' : 'Order still growing',
        )
      return
    }
    if (c.hand === 'raw') return announce(s, 'hit', 'Cook raw patties first')
    if (wrong(d) || complete(d))
      return announce(
        s,
        'tick',
        wrong(d) ? 'Remove the mismatched layer' : 'Order complete',
      )
    d.stack.push(c.hand)
    c.hand = ''
    c.stack = true
    p.score++
    if (s.phase === 'play') p.stat++
    if (wrong(d)) announce(s, 'hit', 'Wrong layer • Take it off')
    else
      announce(
        s,
        'pop',
        complete(d)
          ? 'Order ready for pickup!'
          : name + ' stacked layer ' + d.stack.length,
      )
    return
  }
  if (near(p, grill)) {
    if (c.hand === 'raw') {
      if (d.grill >= 0) return announce(s, 'tick', 'Grill occupied')
      c.hand = ''
      c.grill = true
      heat(s, d)
      return
    }
    if (!c.hand && d.grill >= 0) {
      if (d.grill < 1) return announce(s, 'tick', 'Still cooking')
      d.grill = -1
      c.hand = 'patty'
      c.grab = true
      c.grill = true
      announce(s, 'catch', name + ' took the patty')
      return
    }
  }
  if (c.hand) return
  const station = bin(p)
  if (station) c.hand = station.kind
  else {
    const j = d.loose.findIndex((f) => near(p, f) && Math.abs(f.y - p.y) < 2.2)
    if (j < 0) return
    c.hand = d.loose.splice(j, 1)[0].kind
  }
  c.grab = true
  announce(s, 'catch', name + ' grabbed a layer')
}

function flight(s: State, d: Match) {
  for (let j = d.loose.length - 1; j >= 0; j--) {
    const f = d.loose[j]
    f.age += dt
    f.vy -= (d.arena === 2 ? 6 : 16) * dt
    f.x += f.vx * dt + d.pushX * 0.12
    f.z += f.vz * dt + d.pushZ * 0.12
    f.y += f.vy * dt
    if (Math.abs(f.x) > 8) f.vx *= -0.55
    if (Math.abs(f.z) > 6) f.vz *= -0.55
    f.x = clamp(f.x, -8, 8)
    f.z = clamp(f.z, -6, 6)
    if (f.y < 0.15) {
      f.y = 0.15
      f.vy *= -0.24
      f.vx *= 0.7
      f.vz *= 0.7
    }
    if (f.age > 20) {
      d.loose.splice(j, 1)
      continue
    }
    if (f.y < 0.45) continue
    if (
      f.kind === 'raw' &&
      d.grill < 0 &&
      distance(f, grill) < 1.2 &&
      f.y < 1.8
    ) {
      heat(s, d)
      d.loose.splice(j, 1)
      continue
    }
    for (const p of s.players) {
      const c = d.cooks[p.id]
      if (c.hand || d.carrier === p.id || (p.id === f.from && f.age < 0.6))
        continue
      if (
        Math.abs(f.y - p.y - 1.2) > 1.15 ||
        distance(f, p) > (s.twist === 0 ? 1.7 : 1.1)
      )
        continue
      c.hand = f.kind
      c.grab = true
      announce(s, 'catch', p.profile.name + ' caught a pass!')
      d.loose.splice(j, 1)
      break
    }
  }
}

function repel(p: Player, b: Spot, radius = 1.23) {
  const dx = p.x - b.x,
    dz = p.z - b.z,
    m = dx * dx + dz * dz
  if (m >= radius * radius || (b !== plate && p.y > 1.15)) return
  if (!m) {
    p.z += radius
    return
  }
  const r = radius / Math.sqrt(m)
  p.x = b.x + dx * r
  p.z = b.z + dz * r
}

function move(s: State, d: Match, p: Player, c: Cook, i: Input) {
  const carry = d.carrier === p.id
  const jump = p.ground && i.jump
  const vx = p.vx,
    vz = p.vz
  const grip = s.twist === 1
  c.grace = Math.max(0, c.grace - dt)
  c.steady = Math.max(0, c.steady - dt)
  c.brace = Math.max(0, c.brace - dt)
  const slip = c.grace > 1.2
  if (jump) {
    c.jump = true
    announce(s, 'jump')
  }
  walk(
    p,
    i,
    carry ? 3.7 : c.hand ? 4.6 : 5.6,
    d.arena === 2 ? 9 : 25,
    d.arena === 2 ? 7 : 9,
  )
  const ice = slip ? 0.96 : s.twist === 3 ? 0.9 : 0
  p.vx += (vx - p.vx) * ice
  p.vz += (vz - p.vz) * ice
  floor(p)
  if (!grip && !c.steady) {
    p.x += d.pushX * 0.115
    p.z += d.pushZ * 0.092
  }
  repel(p, plate, s.twist === 0 ? 1.58 : 1.53)
  repel(p, grill)
  repel(p, hatch)
  if (s.twist === 5) repel(p, extra)
  p.x = clamp(p.x, -8, 8)
  p.z = clamp(p.z, -4.4, 6)
  const skid = !c.grace && !grip && p.ground && distance(p, d.spill) < 1.12
  if (skid) {
    c.grace = 1.62
    p.vx = (p.vx < 0 ? -1 : 1) * 8
    p.vz *= 1.5
    announce(s, 'splash', p.profile.name + ' hit the spill!')
  }
  if (carry) {
    // Sudden stops, sharp turns and the moving floor load a tall stack.
    const load = (d.stack.length + (s.twist === 0 ? 3 : 0)) / 12
    const turn = p.vx - vx + (p.vz - vz) * 0.68
    const shove = grip ? 0 : d.pushX + d.pushZ
    d.sway = c.steady
      ? 0
      : d.sway * 0.967 +
        load *
          (turn * 0.105 +
            shove * 0.043 +
            (jump ? 0.76 : 0) +
            Math.sin(d.ticks * 0.24) * 0.03)
    if (Math.abs(d.sway) >= 1 && d.stack.length > 3) {
      for (let k = 1; k <= 3; k++)
        loose(d, p, d.stack.pop()!, Math.sign(d.sway) * k * 2, k * 3 - 6, 3 + k)
      d.carrier = ''
      d.sway = 0
      announce(s, 'hit', 'Tower fell! Rebuild at the plate', p)
    }
  }
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.served) return
  const t = ++d.ticks * dt
  const truck = t % 10
  d.pushX =
    d.arena === 0 && s.phase !== 'warm' && truck > 8
      ? Math.sin(((truck - 8) * Math.PI) / 2) *
        (Math.floor(t / 10) % 2 ? -1 : 1)
      : 0
  d.pushZ = d.arena === 1 ? Math.sin(t * 1.4) * 0.78 : 0
  d.spill.x = 3.45 + Math.sin(t * 0.57)
  d.spill.z = s.phase === 'warm' ? -3 : Math.sin(t * 1.12) * 3.5
  if (d.grill >= 0 && d.grill < 1) {
    d.grill = Math.min(1, d.grill + dt / 3.2)
    if (d.grill === 1) announce(s, 'catch', 'Patty ready!')
  }
  for (const p of s.players) {
    const c = (d.cooks[p.id] ??= cook())
    const i = inputs[p.id]
    move(s, d, p, c, i)
    if (p.cool <= 0) {
      if (i.special) special(s, d, p, c)
      else if (i.action) action(s, d, p, c)
    }
    if (d.served) break
  }
  flight(s, d)
  if (s.phase === 'warm') return
  if (d.served)
    finishRound(
      s,
      'team',
      d.done + '/' + d.total + ' served • ' + Math.ceil(s.time) + 's to spare',
    )
  else if (!s.time)
    finishRound(
      s,
      '',
      d.carrier
        ? 'Too late at the hatch'
        : wrong(d)
          ? 'Wrong layer on the plate'
          : d.done +
            '/' +
            d.total +
            ' served • ' +
            d.stack.length +
            ' of ' +
            d.order.length +
            ' layers',
    )
}

// Use the same steering and interaction ranges as a human. Choose a side
// waypoint before crossing the plate so runners do not push against it.
function approach(p: Player, t: Spot, interact = true) {
  const r = distance(p, t)
  if (r < 1.75 && interact) return { ...idle(), action: !p.cool }
  if (r < 0.42) return idle()
  const dx = t.x - p.x,
    dz = t.z - p.z
  const a = clamp(-(p.x * dx + p.z * dz) / (r * r), 0, 1)
  if (t !== plate && Math.hypot(p.x + a * dx, p.z + a * dz) < 1.61) {
    const sign = p.x * dz - p.z * dx < 0 ? -1 : 1
    return towards(p, { x: (sign * dz * 2.15) / r, z: (-sign * dx * 2.15) / r })
  }
  return towards(p, t)
}

function bot(s: State, p: Player, n: number): Input {
  const d = s.data as Match
  if (!d.cooks?.[p.id] || s.phase !== 'play' || d.served) return idle()
  const c = d.cooks[p.id]
  if (d.carrier === p.id) {
    const i = approach(p, s.twist === 5 ? extra : hatch)
    if (
      !i.action &&
      !c.brace &&
      (Math.abs(d.sway) > 0.28 || distance(p, d.spill) < 2)
    )
      i.special = true
    return i
  }
  const park = { x: [-3, -5, 4][n], z: 2.75 }
  if (d.carrier) return approach(p, park, false)
  // With people in the kitchen, bots do prep. A human still has to start
  // and finish the order. When everyone disconnects, one cook covers buns as well.
  let full = true,
    bots = 0,
    earlier = 0
  for (let k = 0; k < s.players.length; k++) {
    if (s.players[k].bot) {
      bots++
      if (k < n) earlier++
    } else full = false
  }
  const finish = full && n === 0
  const helpers = bots - Number(full)
  const meat = helpers === 0 || earlier === Number(full)
  const salad =
    helpers === 0 || (helpers === 1 && meat) || earlier === Number(full) + 1
  if (complete(d)) return finish ? approach(p, plate) : approach(p, park, false)
  if (wrong(d)) return approach(p, park, false)
  const now = d.order[d.stack.length]
  // Another cook can beat a runner to the grill. Free the runner's hands
  // so they can collect the finished patty even if the first cook leaves.
  if (c.hand === 'raw')
    return d.grill < 0 ? approach(p, grill) : { ...idle(), special: true }
  if (c.hand === now) return approach(p, plate)
  let need: Food | undefined
  for (let j = d.stack.length; j < d.order.length; j++) {
    const kind = d.order[j]
    if (
      kind === 'patty'
        ? meat
        : kind === 'bottom' || kind === 'top'
          ? finish
          : salad
    ) {
      need = kind
      break
    }
  }
  if (c.hand) {
    if (c.hand !== need) return { ...idle(), special: true }
    return approach(p, { x: [2, -3, 3][n], z: -2.6 }, false)
  }
  if (!need) return approach(p, park, false)
  if (need === 'patty' && d.grill >= 0) return approach(p, grill, d.grill >= 1)
  const station = pantry.find(
    (b) => b.kind === (need === 'patty' ? 'raw' : need),
  )!
  const i = approach(p, station)
  if (i.action && bin(p) !== station) return towards(p, station)
  return i
}
export const rules: Rules = {
  rounds: 9,
  coop: true,
  start,
  step,
  bot,
  twists: [
    'Jumbo layers',
    'Sticky shoes',
    'Instant grill',
    'Butter floor',
    'Express throws',
    'Second hatch',
  ],
  pictures: ['🍔', '🥾', '🔥', '🧈', '🚀', '🛎️'],
}
