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

type Spot = { x: number; z: number }
const pads = [
  [
    'Cut cake',
    'Toss bouquet',
    'Kiss ring',
    'Clink cups',
    'Wrap gift',
    'Pop balloon',
  ],
  ['Dust vase', 'Pet dino', 'Paint face', 'Polish gem', 'Scan UFO', 'Hug bust'],
  ['Spin disc', 'Sing solo', 'Play drums', 'Pour punch', 'Shake bell', 'Riff'],
].map((row) =>
  row.map((name, i) => ({
    x: [-8, 0, 8, 8, 0, -8][i],
    z: i < 3 ? -6 : 6,
    name,
  })),
)
export const stations = (arena: number) => pads[arena]
function pad(p: Spot) {
  return pads[0].findIndex(
    (a) => (p.x - a.x) ** 2 + (p.z - a.z) ** 2 <= 1.8 ** 2,
  )
}
const crewMember = (jobs: number[], base: number) => ({
  jobs,
  done: [] as number[],
  base,
  hits: 0,
  pies: 2,
  out: false,
  watch: 0,
  pose: 0,
  station: -1,
  exposed: 0,
  jumped: false,
  suspect: -1,
  seen: 0,
  lastThrow: -300,
})
export type NPC = Point & {
  angle: number
  vx: number
  vz: number
  pose: number
  exposed: number
  goal: Spot
  stop: number
  pace: number
}
type Pie = Point & {
  from: string
  target: number
  start: Point
  end: Spot
  life: number
  duration: number
}
export type Match = {
  stage: 'party' | 'replay'
  ticks: number
  arena: number
  flash: boolean
  seed: number
  crew: Record<string, ReturnType<typeof crewMember>>
  crowd: NPC[]
  pies: Pie[]
  splat: (Point & { life: number; kind: 'player' | 'robot' | 'miss' }) | null
  path: string[]
  caught: number[]
}

export function effects(d: Match) {
  const { ticks: t } = d
  return {
    toast: d.arena === 0 && t % 300 >= 225,
    beam: d.arena === 1 ? 12 - (Math.abs((t % 360) - 180) * 2) / 15 : null,
    dark: d.arena === 2 && t % 240 >= 162,
    mob: d.flash && t % 330 >= 180 && t % 330 < 300,
    beat: (t % 15) / 15,
  }
}
type Effects = ReturnType<typeof effects>

export function robots(s: State): (NPC | Player)[] {
  return [...s.players, ...(s.data as Match).crowd]
}
export function near(s: State, p: Player) {
  const c = (s.data as Match).crew[p.id]
  const i = pad(p)
  return c.jobs.includes(i) && !c.done.includes(i) ? i : -1
}
export function action(s: State, p: Player) {
  const d = s.data as Match
  const c = d.crew[p.id]
  if (c.out) return 'Watch'
  return stations(d.arena)[near(s, p)]?.name ?? 'Pose'
}
function status(d: Match, q: Player | NPC) {
  return 'id' in q ? d.crew[q.id] : q
}
function visible(d: Match, q: Player | NPC, r: number, dark: boolean) {
  const a = status(d, q)
  return !('out' in a && a.out) && (!dark || r < 2.8 || a.exposed > 0)
}
// Same choice for the aim ring, a bot's shot and a human's throw.
export function target(s: State, p: Player) {
  const d = s.data as Match
  if (d.stage !== 'party' || d.crew[p.id].out || !d.crew[p.id].pies) return -1
  const big = s.twist === 0
  const { dark } = effects(d)
  const x = -Math.sin(p.angle),
    z = -Math.cos(p.angle)
  let best = big ? 9.5 : 7.5,
    index = -1
  robots(s).forEach((q, i) => {
    const r = distance(p, q)
    if (q === p || r > best || !visible(d, q, r, dark)) return
    if ((q.x - p.x) * x + (q.z - p.z) * z < r * (big ? 0.65 : 0.85)) return
    index = i
    best = r
  })
  return index
}

// Two printable bytes per suit every 12 frames. No JSON escaping, < 7.7 kB
// for a full 28-person heat. The renderer interpolates in replay time.
const stride = 12
function pack(x: number) {
  const code = 35 + Math.round((x + 11) * 4)
  return String.fromCharCode(code >= 92 ? code + 1 : code)
}
const unpack = (code: number) => (code - 35 - Number(code > 92)) / 4 - 11
function record(s: State, d: Match) {
  let frame = ''
  for (const p of robots(s)) frame += pack(p.x) + pack(p.z)
  d.path.push(frame)
}
export function replay(d: Match, fraction: number) {
  const t = clamp(fraction, 0, 1) * d.ticks
  const n = Math.floor(t / stride)
  const a = d.path[n],
    b = d.path[n + 1] ?? a
  const f =
    (t - n * stride) / Math.max(1, Math.min(stride, d.ticks - n * stride))
  const at = (i: number) =>
    unpack(a.charCodeAt(i)) * (1 - f) + unpack(b.charCodeAt(i)) * f
  return Array.from({ length: a.length / 2 }, (_, i) => ({
    x: at(i * 2),
    z: at(i * 2 + 1),
    out: d.caught[i] > 0 && t >= d.caught[i],
  }))
}

function random(d: Match) {
  d.seed = (Math.imul(d.seed, 1664525) + 1013904223) >>> 0
  return d.seed / 4294967296
}

function route(d: Match, q: NPC, n: number) {
  if (d.arena === 0 && n < 17) {
    // Half the guests orbit clockwise, half counterclockwise.
    const a = Math.atan2(q.z / 5, q.x / 8) + (n % 2 ? 0.8 : -0.8)
    q.goal = { x: 8 * Math.cos(a), z: 5 * Math.sin(a) }
  } else if (random(d) < 0.33) {
    const pad = stations(d.arena)[Math.floor(random(d) * 6)]
    q.goal = { x: pad.x, z: pad.z }
  } else {
    q.goal = { x: random(d) * 20 - 10, z: random(d) * 16 - 8 }
  }
  q.pace = 2.4 + random(d) * 1.6
  q.stop = d.ticks + 120 + Math.floor(random(d) * 90)
}

function start(s: State) {
  const warm = s.phase === 'warm'
  const round = Math.max(0, s.round - 1)
  const d: Match = {
    arena: (round + Math.floor(round / 3)) % 3,
    flash: s.twist === 5,
    ticks: 0,
    seed: (s.frame * 7919 + round * 127) >>> 0,
    stage: 'party',
    crew: {},
    crowd: [],
    pies: [],
    splat: null,
    path: [],
    caught: [],
  }
  s.data = d
  if (!warm) s.time = 50
  s.focusTime = 0
  const first = Math.floor(random(d) * 6)
  s.players.forEach((p, n) => {
    const job = warm
      ? [4, 3, 5][n]
      : (first + n * (s.players.length === 2 ? 3 : 2)) % 6
    const at = stations(d.arena)[job]
    Object.assign(p, body(at.x, warm ? 7 : at.z * 0.5), {
      angle: warm || at.z < 0 ? 0 : Math.PI,
      ground: true,
      cool: 0,
    })
    const jobs = [job]
    while (jobs.length < 3) {
      const next = Math.floor(random(d) * 6)
      if (!jobs.includes(next)) jobs.push(next)
    }
    const c = (d.crew[p.id] = crewMember(jobs, p.score))
    c.pies = warm ? 9 : s.twist === 2 ? 3 : 2
    d.caught.push(0)
  })
  for (let n = 0; n < 25; n++) {
    const practice = warm && n < s.players.length
    const t = (n * 2 * Math.PI) / 17
    const q: NPC = {
      x: practice ? s.players[n].x : 8 * Math.cos(t),
      z: practice ? 3 : 5 * Math.sin(t),
      vx: 0,
      vz: 0,
      y: 0,
      angle: 0,
      pose: practice ? 5 : 0,
      exposed: 0,
      goal: { x: 0, z: 0 },
      stop: 0,
      pace: 0,
    }
    let tries = 0
    while (
      !practice &&
      tries++ < 40 &&
      ((n >= 17 && tries === 1) || robots(s).some((a) => distance(q, a) < 1.5))
    ) {
      q.x = random(d) * 20 - 10
      q.z = random(d) * 16 - 8
    }
    route(d, q, n)
    q.angle = Math.atan2(q.x - q.goal.x, q.z - q.goal.z)
    d.crowd.push(q)
  }
  record(s, d)
}

function guests(s: State, d: Match, e: Effects) {
  const speed =
    (s.twist === 3 ? 1.6 : 1) *
    (d.arena === 2 ? (e.beat < 0.4 ? 1.7 : 0.55) : 1)
  d.crowd.forEach((q, n) => {
    q.pose = Math.max(0, q.pose - dt)
    if (e.toast && !e.mob)
      q.pose = Math.max(q.pose, (300 - (d.ticks % 300)) * dt)
    if (e.mob) {
      const a = n * 2.4
      q.goal = {
        x: Math.cos(a) * (2 + (n % 4)),
        z: Math.sin(a) * (2 + (n % 4)),
      }
      q.stop = d.ticks
      q.pose = distance(q, q.goal) < 0.6 ? 0.2 : 0
    } else if (!q.pose && (d.ticks >= q.stop || distance(q, q.goal) < 0.55)) {
      q.pose = pad(q) >= 0 ? 2 : random(d) * 1.5
      route(d, q, n)
    }
    if (q.pose > 0) {
      q.vx = q.vz = 0
    } else {
      const v = (q.pace * speed) / Math.max(0.5, distance(q, q.goal))
      q.vx = (q.goal.x - q.x) * v
      q.vz = (q.goal.z - q.z) * v
      q.angle = Math.atan2(-q.vx, -q.vz)
      q.x += q.vx * dt
      q.z += q.vz * dt
    }
  })
}

// Keep the tin suits apart. Walking guests yield to a stationary routine.
function space(s: State, d: Match, e: Effects) {
  const all = robots(s)
  for (let n = 0; n < all.length; n++) {
    const p = all[n]
    const a = status(d, p)
    if ('out' in a && a.out) continue
    a.exposed = Math.max(0, a.exposed - dt)
    if (
      e.beam !== null &&
      Math.abs(p.x - e.beam) < 0.7 &&
      (p.y > 0.15 || p.vx * p.vx + p.vz * p.vz > 1)
    )
      a.exposed = Math.max(a.exposed, 1.8)
    for (let j = 0; j < n; j++) {
      const q = all[j]
      if (
        Math.abs(q.x - p.x) > 1.15 ||
        Math.abs(q.z - p.z) > 1.15 ||
        Math.abs(q.y - p.y) > 1.6
      )
        continue
      const b = status(d, q)
      if ('out' in b && b.out) continue
      const r = distance(p, q)
      if (r >= 1.15) continue
      const push = (1.15 - r) / (r || 1)
      const x = push * (p.x - q.x || (r ? 0 : 1)),
        z = push * (p.z - q.z)
      const share = Number(!!a.pose) === Number(!!b.pose) ? 0.5 : a.pose ? 0 : 1
      p.x += x * share
      p.z += z * share
      q.x -= x * (1 - share)
      q.z -= z * (1 - share)
    }
  }
  for (const p of all) {
    p.x = clamp(p.x, -11, 11)
    p.z = clamp(p.z, -9, 9)
  }
}

function cycle(s: State, d: Match, p: Player) {
  const c = d.crew[p.id]
  for (let i = 0; i < s.players.length; i++) {
    c.watch = (c.watch + 1) % s.players.length
    if (!d.crew[s.players[c.watch].id].out) break
  }
}
function launch(s: State, d: Match, p: Player) {
  const c = d.crew[p.id]
  const lock = target(s, p)
  const dest = robots(s)[lock] ?? {
    x: p.x - 7.5 * Math.sin(p.angle),
    z: p.z - 7.5 * Math.cos(p.angle),
  }
  const duration = 0.5 + 0.04 * distance(p, dest)
  const start = { x: p.x, y: p.y + 1, z: p.z }
  d.pies.push({
    ...start,
    start,
    end: { x: dest.x, z: dest.z },
    life: duration,
    duration,
    target: lock,
    from: p.id,
  })
  c.pies--
  c.lastThrow = d.ticks
  c.suspect = -1
  p.cool = 1.25
  announce(s, 'pie')
}
function splashes(s: State, d: Match) {
  if (d.splat && (d.splat.life -= dt) <= 0) d.splat = null
  if (!d.pies.length) return
  const suits = robots(s)
  d.pies = d.pies.filter((pie) => {
    const q = suits[pie.target]
    const t = 1 - Math.max(0, (pie.life -= dt)) / pie.duration
    const end = q ?? pie.end
    pie.x = pie.start.x * (1 - t) + end.x * t
    pie.z = pie.start.z * (1 - t) + end.z * t
    pie.y = pie.start.y * (1 - t) + t + 2.6 * t * (1 - t)
    if (t < 1) return true
    const p = s.players.find((p) => p.id === pie.from)!
    const c = d.crew[p.id]
    const a = (d.splat = {
      x: pie.x,
      y: 1,
      z: pie.z,
      life: 0.9,
      kind: 'miss',
    } as NonNullable<Match['splat']>)
    if (
      !q ||
      q.y > (s.twist === 0 ? 1.4 : 0.68) ||
      ('id' in q && d.crew[q.id].out)
    ) {
      announce(s, 'miss', q ? 'Pie dodged!' : 'Pie went wide!')
    } else if ('id' in q) {
      c.hits++
      if (s.phase === 'play') {
        p.stat++
        p.score += 2
        const victim = d.crew[q.id]
        victim.out = true
        victim.pose = 0
        victim.watch = pie.target
        d.caught[pie.target] = d.ticks
        q.vx = q.vy = q.vz = 0
        cycle(s, d, q)
      }
      a.kind = 'player'
      announce(
        s,
        'caught',
        p.profile.name +
          ' pied ' +
          q.profile.name +
          (s.phase === 'play' ? '! +2' : '!'),
        a,
      )
    } else {
      c.exposed = s.twist === 4 ? 8 : 3
      q.pose = 0.9
      a.kind = 'robot'
      announce(
        s,
        'splat',
        p.profile.name + ' pied a robot! Exposed ' + c.exposed + 's',
      )
    }
    return false
  })
}

function play(s: State, d: Match, p: Player, i: Input) {
  const c = d.crew[p.id]
  if (c.out) {
    if (i.action || d.crew[s.players[c.watch].id].out) cycle(s, d, p)
    return
  }
  const jump = i.jump && (p.ground || (s.twist === 1 && !c.jumped))
  if (jump) {
    if (!p.ground) c.jumped = true
    p.vy = 9.6
    announce(s, 'jump')
  }
  walk(p, { ...i, jump: false }, s.twist === 3 ? 6.4 : 4)
  floor(p)
  if (p.ground) c.jumped = false
  if (s.phase === 'warm' && !p.cool) c.pies = 9
  if (!s.time) return
  if (i.special && c.pies && p.cool <= 0) {
    c.pose = 0
    launch(s, d, p)
    return
  }
  if (
    c.pose > 0 &&
    (!p.ground ||
      (c.station < 0 ? Math.hypot(i.x, i.z) > 0.12 : near(s, p) !== c.station))
  )
    c.pose = 0
  if (!c.pose && p.ground && i.action) {
    c.station = near(s, p)
    c.pose = 2
    announce(s, 'pose')
  }
  if (c.pose && (c.pose = Math.max(0, c.pose - dt)) === 0 && c.station >= 0) {
    c.done.push(c.station)
    if (s.phase === 'play') p.score++
    announce(
      s,
      'job',
      p.profile.name +
        ' finished an errand' +
        (s.phase === 'play' ? '! +1' : '!'),
    )
    c.station = -1
  }
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  if (d.stage === 'replay') {
    if (s.time > 0) return
    const gain = (p: Player) => p.score - d.crew[p.id].base
    const top = Math.max(...s.players.map(gain))
    const winners = s.players.filter((p) => gain(p) === top)
    const tie = winners.length !== 1 || top === 0
    finishRound(
      s,
      tie ? 'tie' : winners[0].id,
      tie
        ? 'Even at the party'
        : winners[0].profile.name + ' took the party with ' + top,
    )
    return
  }
  d.ticks++
  const e = effects(d)
  guests(s, d, e)
  for (const p of s.players) play(s, d, p, inputs[p.id])
  space(s, d, e)
  splashes(s, d)
  if (d.ticks > 180 && d.ticks % 6 === 0)
    for (const p of s.players) if (!d.crew[p.id].out) observe(s, d, p, e)
  if (s.phase === 'warm') return
  if (d.ticks % stride === 0) record(s, d)
  // Let the last airborne pie finish, even in a simultaneous knockout.
  // With nobody to catch and no errands left, go straight to the replay.
  if (d.pies.length) return
  const remaining = Object.values(d.crew).filter((c) => !c.out)

  if (
    s.time > 0 &&
    remaining.some((c) => c.done.length < 3 || (remaining.length > 1 && c.pies))
  )
    return
  if (d.ticks % stride) record(s, d)
  d.stage = 'replay'
  s.time = 5
  s.focusTime = 0
  announce(s, 'rerun', 'Who was who?')
}

// Look for visible tells. A convincing NPC can (and does) draw fire too.
// The bot can follow a mark for two seconds after a tell. It still needs
// a clear lane for the pie and loses its mark in the dark.
function observe(s: State, d: Match, p: Player, e: Effects) {
  const c = d.crew[p.id]
  const all = robots(s)
  const x = -Math.sin(p.angle),
    z = -Math.cos(p.angle)
  let best = 0,
    mark = -1
  all.forEach((q, index) => {
    const gap = distance(p, q)
    if (q === p || !visible(d, q, gap, e.dark) || gap > 11) return
    const a = status(d, q)
    if (a.exposed <= 0 && (q.x - p.x) * x + (q.z - p.z) * z < 0.2 * gap) return
    // Disregard synchronized guest movement: dancing fast on the beat
    // and holding a toast beside a station aren't especially suspicious.
    const speed2 = q.vx * q.vx + q.vz * q.vz
    const sprint = speed2 > (s.twist === 3 ? 39 : 15.5)
    const onBeat = d.arena === 2 && e.beat < 0.4
    let clue = sprint && !onBeat ? 3 : 0
    if (!e.toast && a.pose && pad(q) >= 0) clue = 4
    if (e.toast && !e.mob && speed2 > 2) clue = 5
    if (a.exposed > 0) clue += 4
    if (q.y > 0.2 || d.pies.some((pie) => distance(pie.start, q) < 1.5))
      clue += 7
    // Save the final pie for a double tell until the party's last call.
    if (c.pies === 1 && s.time > 8 && clue < 7 && index !== c.suspect) return
    const score =
      clue + (index === c.suspect && d.ticks - c.seen < 60 ? 2 : 0) - gap * 0.12
    if (score > best && (clue >= 4 || d.ticks > 525 || index === c.suspect)) {
      best = score
      mark = index
    }
  })
  if (mark !== c.suspect) {
    c.suspect = mark
    c.seen = d.ticks
  }
}

function bot(s: State, p: Player, n: number): Input {
  const d = s.data as Match
  const c = d.crew?.[p.id]
  if (
    !c ||
    d.stage !== 'party' ||
    c.out ||
    (s.phase !== 'warm' && s.phase !== 'play')
  )
    return idle()
  const e = effects(d)
  const t = d.ticks
  const incoming = d.pies.find((a) => a.target === n)
  if (
    incoming &&
    incoming.life < 0.35 &&
    p.ground &&
    (d.seed + n + s.round) % 3 === 0 &&
    incoming.life > 0.31
  )
    return { ...idle(), jump: true }
  if (c.pose > 0) return idle()
  const todo = c.jobs.filter((i) => !c.done.includes(i))
  const job = near(s, p)
  if (job >= 0) return { ...idle(), action: true }
  if (
    c.suspect >= 0 &&
    c.pies &&
    t > (s.players.length === 2 ? 270 : 225) + n * 16 &&
    t - c.lastThrow > 180 &&
    t - c.seen < (todo.length ? 36 : 78) &&
    s.phase === 'play'
  ) {
    const q = robots(s)[c.suspect]
    const aim = towards(p, q)
    if (
      (!todo.length || distance(p, q) < 6.5) &&
      visible(d, q, distance(p, q), e.dark)
    ) {
      aim.special = t - c.seen >= 10 && target(s, p) === c.suspect && q.y < 0.2
      return aim
    }
  }
  if (s.time > 6 && e.toast && !e.mob) return { ...idle(), action: true }
  // Stop once between stations to break up those suspicious straight lines.
  if (
    todo.length < 3 &&
    todo.length > 0 &&
    t < 630 &&
    (t + n * 19) % 172 === 96
  )
    return { ...idle(), action: true }
  if (e.beam !== null && Math.abs(p.x - e.beam) < 1.15 && s.time > 6)
    return idle()
  const spots = stations(d.arena)
  const dest = todo.length
    ? spots[todo[0]]
    : spots[(n * 2 + Math.floor(t / 115) + s.round) % 6]
  if (!todo.length && distance(p, dest) < 1.5)
    return { ...idle(), action: true }
  const i = towards(p, dest)
  const pace = todo.length && t < 690 ? 0.68 + 0.1 * Math.sin(t / 52 + n) : 1
  i.x *= pace
  i.z *= pace
  return i
}

export const rules: Rules = {
  start,
  step,
  bot,
  rounds: 10,
  total: true,
  coop: false,
  twists: [
    'Big pies',
    'Double jump',
    'Extra pie',
    'Speed skates',
    'Longer exposure',
    'Flash mob',
  ],
  pictures: ['🥧', '🐇', '🥧🥧', '🛼', '🔦', '🪩'],
}
