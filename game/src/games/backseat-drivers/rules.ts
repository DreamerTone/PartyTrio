import {
  announce,
  body,
  clamp,
  dt,
  finishRound,
  type Rules,
} from '../../kit/rules'
import {
  idle,
  type Player,
  type State,
  type Input,
  type Body,
} from '../../kit/types'
export const finish = 720,
  checks = [240, 480]
export const tools = ['Horn', 'Wipe', 'Boost', 'Grab'],
  loads = ['Cake', 'Goat', 'Soda']
export type Obstacle = {
  kind: 'traffic' | 'rock' | 'barrier' | 'splash' | 'repair' | 'rough' | 'gate'
  x: number
  z: number
  vx: number
  gone: boolean
}
export type Match = {
  arena: number
  cargo: number
  stage: 'run' | 'delivery'
  van: Body
  progress: number
  speed: number
  steering: number
  hp: number
  checkpoint: number
  driver: string
  pedals: string
  roof: string
  tool: number
  objects: Obstacle[]
  ticks: number
  splat: number
  horn: number
  wipe: number
  grab: number
  boost: number
  hit: number
  hop: number
  hopCool: number
  air: boolean
  cooldowns: number[]
  sway: number
  armTarget: number
  side: number
  hopped: boolean
  cleared: boolean
  reason: string
}
export function road(m: number, arena: number) {
  if (arena === 1) return 8 * Math.sin(m / 27) + 2.4 * Math.sin(m / 13)
  if (arena === 2) return 8 * Math.sin(m / 39) + 3 * Math.sin(m / 18)
  return 6 * Math.sin(m / 31) + 1.8 * Math.sin(m / 17)
}
export function fork(m: number) {
  if (m < 0 || m >= finish || m % 240 < 115 || m % 240 > 175) return 0
  return Math.floor(m / 240) % 2 ? 1 : -1
}
export function width(m: number, arena: number, ticks = 0) {
  const half =
    arena === 1
      ? 6
      : arena === 2
        ? 5.5 + 1.1 * Math.cos(ticks / 57 + m / 70)
        : 6.4
  const t = m % 240
  return half + 2 * clamp(Math.min(t - 103, 187 - t) / 12, 0, 1)
}
export function role(d: Match, p: Player) {
  return p.id === d.driver ? 'Driver' : p.id === d.pedals ? 'Pedals' : 'Roof'
}
export function prompts(s: State, p: Player): [string, string] {
  const d = s.data as Match
  if (d.stage !== 'run') return ['', '']
  if (d.roof) return p.id === d.roof ? [tools[d.tool], 'Next'] : ['', '']
  return p.id === d.driver ? ['Horn', 'Wipe'] : ['Boost', 'Grab']
}

// One fork per leg. The fast line crosses broken pavement, the slower
// inside track passes a repair. Posts mark the non-traversable divider.
function layout(arena: number, round: number) {
  const objects: Obstacle[] = []
  const add = (m: number, kind: Obstacle['kind'], offset = 0, vx = 0) => {
    objects.push({ kind, x: road(m, arena) + offset, z: -m, vx, gone: false })
  }
  for (let leg = 0; leg < 3; leg++) {
    const from = leg * 240
    const side = (leg + round) % 2 ? 1 : -1
    const fast = fork(from + 140)
    const first = from + 42 + (((round * 5 + leg * 3) % 9) - 4)
    if (arena === 0) add(first, 'traffic', -3 * side, 4 * side)
    else add(first, 'rock', side * 1.9)
    // Busy crossings come in pairs, both clearable with a well-timed honk.
    if (leg) add(first + 10, 'traffic', 3 * side, -3.2 * side)
    add(from + 64, 'splash', leg ? -side * 0.5 : -side * 1.5)
    add(from + 88, 'barrier')
    for (let z = 116; z <= 172; z += 14) add(from + z, 'gate')
    add(from + 143 + ((leg + round) % 4) * 2, 'rough', fast * 3.8)
    add(from + 148, 'repair', -fast * 4.9)
    if (leg) add(from + 171, 'splash', fast * 3.5)
    if (arena === 0 || leg === 1)
      add(from + 201, 'traffic', 3 * side, -4 * side)
    else add(from + 199, 'rock', -side * 1.5)
    if (leg === 2) add(from + 211, 'traffic', side * 3, -3.7 * side)
    add(from + 220, 'repair', side * 4.4)
  }
  return objects.sort((a, b) => b.z - a.z)
}
function swap(s: State, d: Match, leg: number) {
  const turn = Math.max(0, s.round - 1) + leg
  const player = (k: number) => s.players[(turn + k) % s.players.length]
  d.checkpoint = leg
  d.driver = player(0).id
  d.pedals = player(1).id
  d.roof = s.players.length === 3 ? player(2).id : ''
  if (leg)
    announce(s, 'vote', 'Swap seats • ' + player(0).profile.name + ' steers')
}
function seat(s: State, d: Match) {
  const angle = Math.atan2(-d.van.vx, Math.max(0.5, d.speed))
  for (const p of s.players) Object.assign(p, d.van, { angle, ground: !d.air })
}
function start(s: State) {
  const index = Math.max(0, s.round - 1),
    arena = Math.floor(index / 3)
  const d: Match = {
    arena,
    cargo: index % 3,
    stage: 'run',
    van: body(),
    progress: 0,
    speed: 0,
    steering: 0,
    hp: 100,
    checkpoint: 0,
    driver: '',
    pedals: '',
    roof: '',
    tool: 0,
    objects: layout(arena, s.round),
    ticks: 0,
    splat: 0,
    horn: 0,
    wipe: 0,
    grab: 0,
    boost: 0,
    hit: 0,
    hop: 0,
    hopCool: 0,
    air: false,
    cooldowns: [0, 0, 0, 0],
    sway: 0,
    armTarget: -1,
    side: 0,
    hopped: false,
    cleared: false,
    reason: '',
  }
  s.data = d
  if (s.phase === 'play') s.time = 63
  swap(s, d, 0)
  seat(s, d)
}
const ahead = (d: Match, a: Obstacle) => -a.z - d.progress
function canGrab(s: State, d: Match, a: Obstacle) {
  const gap = ahead(d, a)
  return (
    a.kind === 'repair' &&
    !a.gone &&
    gap >= -2 &&
    gap <= (s.twist === 5 ? 25 : 13) &&
    Math.abs(a.x - d.van.x) <= (s.twist === 5 ? 11 : 4)
  )
}
function use(s: State, d: Match, p: Player, tool: number) {
  if (d.cooldowns[tool] > 0) return
  d.cooldowns[tool] = [2.2, 1.4, s.twist === 1 ? 1.4 : 10, 3.2][tool]
  if (tool === 0) {
    d.horn = 0.7
    let count = 0
    for (const a of d.objects) {
      if (
        a.kind === 'traffic' &&
        !a.gone &&
        ahead(d, a) >= -1 &&
        ahead(d, a) <= 28
      ) {
        a.gone = true
        count++
      }
    }
    announce(s, 'horn', count ? 'Crossing clear!' : '')
    if (!count) return
  } else if (tool === 1) {
    d.wipe = 0.82
    const dirty = d.splat > 0
    d.splat = 0
    announce(s, 'wipe', dirty ? 'Windshield clear!' : '')
    if (!dirty) return
  } else if (tool === 2) {
    d.boost = 1.8
    announce(s, 'dash', 'Booster fired!')
  } else {
    d.grab = 0.65
    d.armTarget = d.objects.findIndex((a) => canGrab(s, d, a))
    if (d.armTarget < 0) {
      announce(s, 'boing', 'Crate out of reach')
      return
    }
    d.objects[d.armTarget].gone = true
    const heal = Math.min(24, 100 - d.hp)
    d.hp += heal
    announce(s, 'catch', heal ? 'Repair +' + heal : 'Cargo in perfect shape')
    if (!heal) return
  }
  if (s.phase === 'play') p.stat++
}
function controls(s: State, d: Match, inputs: Record<string, Input>) {
  for (const p of s.players) {
    const i = inputs[p.id]
    if (d.roof) {
      if (p.id === d.roof) {
        if (i.special) {
          d.tool = (d.tool + 1) % 4
          announce(s, 'tick')
        }
        if (i.action) use(s, d, p, d.tool)
      }
    } else {
      const k = p.id === d.driver ? 0 : 2
      if (i.action) use(s, d, p, k)
      if (i.special) use(s, d, p, k + 1)
    }
    if (i.jump && !d.hopCool && !d.air) {
      d.hop = 0.18
      d.hopCool = 1.65
      announce(s, 'boing')
    }
  }
}
function impact(
  s: State,
  d: Match,
  reason: string,
  force: number,
  bump = false,
) {
  if (d.hit) return
  d.hit = 1.1
  d.hopped = false
  const fragile = (d.cargo === 1 && bump) || (d.cargo === 2 && d.speed > 12.6)
  const damage = Math.round(
    force * (fragile ? 1.6 : 1) * (d.speed < 8 ? 0.6 : 1),
  )
  d.hp = Math.max(0, d.hp - damage)
  d.speed *= 0.55
  d.van.vz = -d.speed
  d.boost = 0
  announce(
    s,
    'kick',
    reason + ' • ' + loads[d.cargo] + ' −' + damage,
    force >= 14 ? d.van : undefined,
  )
}
function hop(s: State, d: Match) {
  if (d.hop) {
    d.hop = Math.max(0, d.hop - dt)
    if (!d.hop) {
      d.air = true
      d.hopped = false
      d.van.vy = s.twist === 2 ? 6.4 : 8
      announce(s, 'jump')
    }
  }
  if (!d.air) return
  d.van.vy -= (s.twist === 4 ? 10 : 19) * dt
  d.van.y += d.van.vy * dt
  if (d.van.y <= 0) {
    d.air = false
    d.van.y = d.van.vy = 0
    if (d.hopped && !d.hit) {
      d.sway = 0
      const saved = Math.min(4, 100 - d.hp)
      d.hp += saved
      announce(s, 'pop', saved ? 'Clean landing +' + saved : 'Clean landing!')
    } else announce(s, 'pop')
    d.hopped = false
  }
}
function move(s: State, d: Match, driver: Input, pedals: Input) {
  const van = d.van
  const f = fork(d.progress)
  const cap = d.boost ? 17.5 : f && f === d.side ? 16.5 : 13
  const gas = clamp(-pedals.z, -1, 1)
  const limit =
    (s.twist === 2 ? 0.92 : 1) *
    (d.splat ? 0.66 : 1) *
    (f && f !== d.side ? 11 : cap)
  const target = Math.max(gas, 0) * limit
  const accel = (s.twist === 2 ? 6 : 9) * (d.boost ? 2 : 1)
  const change = gas < 0 ? 18 : gas > 0 ? 7.5 : 5
  d.speed += clamp(target - d.speed, -change * dt, accel * dt)
  if (s.phase === 'warm' && gas >= 0) d.speed = Math.max(d.speed, 7)
  const rate =
    (s.twist === 3 ? 0.075 : 0.18) * (d.air ? 0.55 : 1) * (d.splat ? 0.65 : 1)
  const prev = d.steering
  d.steering += (clamp(driver.x, -1, 1) - prev) * rate
  van.vx = d.steering * 10.5 * clamp(d.speed / 7, 0, 1)
  van.x += van.vx * dt
  d.progress = Math.min(finish, d.progress + d.speed * dt)
  van.z = -d.progress
  van.vz = -d.speed
  // Cake leans during sudden steering reversals. Coasting lets it settle.
  if (d.cargo === 0) {
    const lean =
      (Math.abs(d.steering - prev) * 0.34 + Math.abs(d.steering) * dt * 0.55) *
      clamp((d.speed - 7) / 7, 0, 1.4)
    d.sway = clamp(d.sway + lean - dt * 0.54, 0, 1)
    if (d.sway >= 1) {
      d.sway = 0.18
      impact(s, d, 'Cake tipped', 10)
    }
  }
  const x = road(d.progress, d.arena),
    half = width(d.progress, d.arena, d.ticks) - 1.2
  if (Math.abs(van.x - x) > half) {
    van.x = x + Math.sign(van.x - x) * half
    van.vx = 0
    if (d.speed > 5) impact(s, d, d.arena === 2 ? 'High tide' : 'Road edge', 9)
  }
  if (!fork(d.progress)) d.side = 0
  else {
    d.side ||= van.x < x ? -1 : 1
    if ((van.x - x) * d.side < 1.8) {
      van.x = x + d.side * 1.8
      van.vx = 0
      if (d.speed > 5) impact(s, d, 'Divider', 12)
    }
  }
}
function obstacles(s: State, d: Match) {
  for (const a of d.objects) {
    if (a.gone || a.kind === 'gate') continue
    const dz = ahead(d, a)
    if (dz < -3.1) {
      a.gone = true
      continue
    }
    if (a.kind === 'traffic') {
      const center = road(-a.z, d.arena)
      a.x += a.vx * dt
      if (Math.abs(a.x - center) > 4.6)
        a.vx = -Math.sign(a.x - center) * Math.abs(a.vx)
    }
    if (a.kind === 'traffic' && dz > 26 && dz <= 26 + d.speed * dt)
      announce(s, 'tick', 'Crossing ahead • Horn')
    if (a.kind === 'barrier' && dz > 21 && dz <= 21 + d.speed * dt)
      announce(s, 'tick', 'Low barrier ahead')
    if (dz > 3.1 || a.kind === 'repair') continue
    const lateral = Math.abs(a.x - d.van.x)
    if (
      a.kind !== 'barrier' &&
      lateral > 1.2 + { traffic: 1.6, rock: 1.4, rough: 2.5, splash: 2 }[a.kind]
    )
      continue
    a.gone = true
    const low = a.kind === 'barrier' || a.kind === 'rough'
    if (
      (low && s.twist === 0) ||
      d.van.y > (low ? 0.8 : a.kind === 'splash' ? 0.2 : 1.7)
    ) {
      if (d.air) d.hopped = true
      else if (low && s.twist === 0)
        announce(s, 'pop', 'Giant tires flattened the bump!')
      continue
    }
    if (a.kind === 'splash') {
      if (!d.wipe) {
        d.splat = 5.5
        announce(s, 'splash', 'Splat! Wipe the glass')
      }
    } else if (a.kind === 'traffic') impact(s, d, 'Traffic', 15)
    else if (a.kind === 'rock') impact(s, d, 'Boulder', 18)
    else impact(s, d, a.kind === 'barrier' ? 'Barrier' : 'Rough road', 14, true)
  }
}
function stop(s: State, d: Match) {
  d.stage = 'delivery'
  s.time = 1.8
  d.speed = d.van.vx = d.van.vy = d.van.vz = 0
  d.van.y = 0
  d.air = false
  d.cleared = d.hp > 0 && d.progress >= finish
  d.reason = d.cleared
    ? loads[d.cargo] + ' delivered • ' + d.hp + '% safe'
    : !d.hp
      ? loads[d.cargo] + ' fell apart!'
      : 'Time up • ' + Math.ceil(finish - d.progress) + ' m short'
  announce(s, d.cleared ? 'catch' : 'fire', d.reason, d.van)
}
function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.stage === 'delivery') {
    if (s.time < dt / 2) finishRound(s, d.cleared ? 'team' : '', d.reason)
    return
  }
  d.ticks++
  // Save a primed booster for the next squeeze of the pedal, including
  // when the pedal operator changes at the checkpoint.
  if (inputs[d.pedals].z < 0) d.boost = Math.max(0, d.boost - dt)
  for (const k of ['horn', 'wipe', 'splat', 'grab', 'hit', 'hopCool'] as const)
    d[k] = Math.max(0, d[k] - dt)
  for (let n = 0; n < 4; n++) d.cooldowns[n] = Math.max(0, d.cooldowns[n] - dt)
  controls(s, d, inputs)
  hop(s, d)
  move(s, d, inputs[d.driver], inputs[d.pedals])
  obstacles(s, d)
  if (
    d.checkpoint < 2 &&
    (s.phase === 'warm'
      ? d.ticks >= 240 * (d.checkpoint + 1)
      : d.progress >= checks[d.checkpoint])
  )
    swap(s, d, d.checkpoint + 1)
  if (s.phase === 'play' && (d.progress >= finish || s.time < dt / 2))
    stop(s, d)
  seat(s, d)
}

// A look-ahead point lets a driver turn before the bend. They choose
// between the fastest route and a visit to the repair crate each leg.
function steer(d: Match) {
  const m = d.progress,
    leg = m % 240
  const look = Math.max(4, d.speed * 0.45)
  let offset = 0
  if (leg > 96 && leg <= 175) {
    const fast = fork(m - leg + 145)
    offset = (d.side || (d.hp < 60 ? -fast : fast)) * 3.8
  } else {
    const obstacle = d.objects.find((a) => {
      const gap = ahead(d, a)
      return (
        !a.gone &&
        gap > -2 &&
        gap < 19 &&
        (a.kind === 'rock' || a.kind === 'splash' || a.kind === 'traffic')
      )
    })
    if (obstacle && obstacle.kind !== 'traffic') {
      offset = obstacle.x > road(-obstacle.z, d.arena) ? -2.7 : 2.7
    }
  }
  return clamp(
    (road(m + look, d.arena) + offset - d.van.x - d.van.vx * 0.15) / 4.7,
    -1,
    1,
  )
}
function toolFor(s: State, d: Match) {
  if (d.splat && !d.cooldowns[1]) return 1
  if (
    !d.cooldowns[0] &&
    d.objects.some(
      (a) =>
        a.kind === 'traffic' && !a.gone && ahead(d, a) > 0 && ahead(d, a) < 24,
    )
  )
    return 0
  if (!d.cooldowns[3] && d.hp <= 88 && d.objects.some((a) => canGrab(s, d, a)))
    return 3
  const fast = fork(d.progress)
  if (
    !d.cooldowns[2] &&
    d.speed >= 11 &&
    Math.abs(d.steering) < 0.4 &&
    (!fast || fast === d.side)
  )
    return 2
  return -1
}
function bot(s: State, p: Player): Input {
  const d = s.data as Match,
    i = idle()
  if (d.stage !== 'run' || (s.phase !== 'warm' && s.phase !== 'play')) return i
  const driver = p.id === d.driver,
    pedals = p.id === d.pedals
  if (driver) i.x = steer(d)
  if (pedals) i.z = d.sway > 0.77 || Math.abs(d.steering) > 0.75 ? -0.63 : -1
  if ((driver || pedals) && !d.hopCool && s.twist !== 0) {
    const kind = driver ? 'barrier' : 'rough'
    i.jump = d.objects.some(
      (a) =>
        !a.gone &&
        a.kind === kind &&
        ahead(d, a) > 0 &&
        ahead(d, a) < 3.1 + d.speed * 0.58 &&
        (kind === 'barrier' || Math.abs(a.x - d.van.x) < 4),
    )
  }
  if (!d.roof || p.id === d.roof) {
    const target = toolFor(s, d)
    if (target >= 0) {
      if (d.roof) {
        i.special = d.tool !== target
        i.action = !i.special
      } else if (target < 2 === driver) {
        i.action = target % 2 === 0
        i.special = !i.action
      }
    }
  }
  return i
}
export const rules: Rules = {
  rounds: 9,
  coop: true,
  twists: [
    'Giant tires',
    'Endless boost',
    'Heavy cargo',
    'Ice road',
    'Moon jumps',
    'Long arm',
  ],
  pictures: ['🛞', '🚀', '🏋️', '🧊', '🌙', '🦾'],
  start,
  step,
  bot,
}
