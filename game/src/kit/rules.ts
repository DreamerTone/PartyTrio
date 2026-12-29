import { cannon, trampoline, open, idle, doors } from './types'
import type { Input, Player, State, Profile, Point, Body } from './types'
export const dt = 1 / 30
export const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x))
export const distance = (
  a: { x: number; z: number },
  b: { x: number; z: number },
) => Math.hypot(a.x - b.x, a.z - b.z)
export function towards(p: Point, d: { x: number; z: number }): Input {
  const r = Math.max(0.6, distance(p, d))
  return { ...idle(), x: (d.x - p.x) / r, z: (d.z - p.z) / r }
}
export function body(x = 0, z = 0, y = 0): Body {
  return { x, y, z, vx: 0, vy: 0, vz: 0 }
}
export function create(): State {
  return {
    players: [],
    frame: 0,
    game: '',
    phase: 'board',
    ball: body(6, 4, 0.65),
    loaded: '',
    loadTime: 0,
    focus: null,
    focusTime: 0,
    event: '',
    eventId: 0,
    news: '',
    newsTime: 0,
    time: 0,
    round: 0,
    twist: -1,
    options: [],
    winner: '',
    leader: '',
    data: {},
  }
}
export function add(s: State, id: string, profile: Profile) {
  if (s.players.some((p) => p.id === id) || s.players.length >= 3) return
  const p: Player = {
    ...body([0, -3, 3][s.players.length], 9),
    id,
    profile,
    angle: 0,
    bot: true,
    emote: 0,
    mood: 0,
    wins: 0,
    score: 0,
    rounds: 0,
    cool: 0,
    stat: 0,
    vote: '',
    ground: true,
  }
  s.players.push(p)
}
export function announce(s: State, event: string, news = '', focus?: Point) {
  s.event = event
  s.eventId++
  if (news) {
    s.news = news
    s.newsTime = 2.6
  }
  if (focus) {
    s.focus = { x: focus.x, y: focus.y, z: focus.z }
    s.focusTime = 1.2
  }
}
export function walk(p: Player, i: Input, speed = 7, gravity = 24, jump = 9) {
  const m = Math.hypot(i.x, i.z)
  if (m > 0.05) p.angle = Math.atan2(-i.x, -i.z)
  const a = p.ground ? 0.6 : 0.18
  p.vx += ((speed * i.x) / Math.max(1, m) - p.vx) * a
  p.vz += ((speed * i.z) / Math.max(1, m) - p.vz) * a
  if (i.jump && p.ground) p.vy = jump
  p.vy -= gravity * dt
  p.x += p.vx * dt
  p.z += p.vz * dt
  p.y += p.vy * dt
}
export function floor(p: Player, y = 0) {
  p.ground = p.y <= y && p.vy <= 0
  if (p.ground) {
    p.y = y
    p.vy = 0
  }
}
function lobbyBot(s: State, p: Player, n: number) {
  let t = s.frame * dt + n * 7
  const i = towards(
    p,
    s.loaded && s.loaded !== p.id
      ? cannon
      : n === 1
        ? t % 23 < 11
          ? s.ball
          : { x: 9 * Math.sin(t), z: 6 * Math.cos(t) }
        : t % 24 < 9
          ? trampoline
          : t % 24 < 17
            ? cannon
            : { x: -10, z: -8 },
  )
  i.action =
    p.cool <= 0 &&
    (distance(p, cannon) < 2.3 || distance(p, s.ball) < 2) &&
    !s.players.some((q) => q.id === s.loaded && !q.bot)
  i.emote = s.frame % 300 === n * 15 ? 1 : 0
  return i
}
function lobby(s: State, p: Player, i: Input, n: number) {
  p.vote = ''
  const b = s.ball
  if (s.loaded === p.id) {
    if (s.loadTime > 0 && !i.special) return
    fire(s, p, p)
    return
  }
  if (p.cool > 1.1) {
    p.y += p.vy * dt
    p.vy -= 22 * dt
    p.z += p.vz * dt
    p.x += p.vx * dt
    p.ground = false
  } else {
    const launch = i.jump && p.ground
    walk(p, i)
    if (launch) announce(s, 'jump')
  }
  floor(p)
  p.x = clamp(p.x, -20, 20)
  p.z = clamp(p.z, -16, 16)
  if (distance(p, trampoline) < 2.1 && p.y < 0.5 && p.vy <= 0) {
    p.ground = false
    p.y = 0.5
    p.vy = 16
    announce(s, 'boing', p.profile.name + ' caught some air!')
  }
  const near = distance(p, cannon) < 2.7 && p.y < 2.5
  if (near && i.action && p.cool <= 0) {
    const q = s.players.find((a) => a.id === s.loaded)
    if (q) fire(s, q, p)
    else {
      s.loaded = p.id
      s.loadTime = 5
      Object.assign(p, body(0, 0, 1.8))
      announce(s, 'load', p.bot ? '' : p.profile.name + ' is in the cannon!')
      return
    }
  }
  if (near && distance(p, cannon) < 1.25 && p.y < 1.6) {
    let d = distance(p, cannon) || 1
    p.x = (1.25 * p.x) / d
    p.z = (1.25 * p.z) / d || (!p.x ? 1.25 : 0)
  }
  if (
    distance(p, b) < (i.action ? 2.4 : 1.2) &&
    Math.abs(b.y - p.y - 1) < 1.5 &&
    p.cool <= 0
  ) {
    const d = towards(p, b),
      v = i.action ? 17 : 7
    b.vx = d.x * v
    b.vz = d.z * v
    b.vy = i.action ? 9 : 4
    p.cool = 0.25
    announce(s, 'kick')
  }
  if (i.special && p.cool <= 0) {
    const q = s.players.find(
      (a) =>
        a !== p &&
        a.id !== s.loaded &&
        distance(a, p) < 2.6 &&
        Math.abs(p.y - a.y) < 1,
    )
    const target = q || p
    target.vy = 10
    target.ground = false
    p.cool = 0.8
    announce(
      s,
      'boing',
      q ? p.profile.name + ' popped ' + q.profile.name + ' up!' : '',
    )
  }
  const door = doors.find((d) => distance(p, d) < 2.6)
  if (!p.bot && door && open.includes(door.name)) p.vote = door.name
}
function fire(s: State, q: Player, p: Player) {
  s.loaded = ''
  q.cool = 1.98
  Object.assign(q, body(0, -1, 2), { vy: 10, vz: -13, ground: false, angle: 0 })
  // Solo bots play with the cannon often. Keep the camera on the player
  // finding a door unless someone at the cannon is human.
  if (p.bot && q.bot) {
    announce(s, 'fire')
    return
  }
  announce(
    s,
    'fire',
    p === q
      ? q.profile.name + ' blasted off!'
      : p.profile.name + ' launched ' + q.profile.name + '!',
    { x: 0, y: 3, z: -6 },
  )
}
function boardTick(s: State) {
  const b = s.ball
  b.vy -= 20 * dt
  b.y += b.vy * dt
  if (b.y < 0.65) {
    b.y = 0.65
    b.vy = Math.abs(b.vy) * 0.65
  }
  b.x += b.vx * dt
  b.z += b.vz * dt
  if (Math.abs(b.x) > 19.5) b.vx *= -0.85
  if (Math.abs(b.z) > 15.5) b.vz *= -0.85
  b.x = clamp(b.x, -19.5, 19.5)
  b.z = clamp(b.z, -15.5, 15.5)
  b.vx *= 0.985
  b.vz *= 0.985
  const humans = s.players.filter((p) => !p.bot)
  const pick = humans.find(
    (p) =>
      p.vote &&
      humans.filter((q) => q.vote === p.vote).length > humans.length / 2,
  )
  if (!pick) {
    s.time = 0
    return
  }
  if ((s.time += dt) < 2) return
  s.game = pick.vote
  s.phase = 'warm'
  s.round = 0
  s.time = 25
  s.loaded = ''
  s.focusTime = 0
  s.data = {}
  s.twist = -1
  s.winner = ''
  for (const p of s.players) {
    p.score = p.rounds = p.cool = p.stat = 0
    p.vote = ''
  }
  announce(s, 'vote', s.game)
}
export interface Rules {
  rounds: number
  coop: boolean
  unscored?: boolean
  mustWinFinal?: boolean
  total?: boolean
  length?(s: State): number
  twists: string[]
  pictures: string[]
  start(s: State): void
  step(s: State, inputs: Record<string, Input>): void
  bot(s: State, p: Player, n: number): Input
}
const games = new Map<string, Rules>()
export const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-')
export function register(name: string, rules: Rules) {
  games.set(name, rules)
}
export function picker(s: State, rules = games.get(s.game)) {
  if (rules?.total)
    return s.players.reduce((a, b) => (a.score <= b.score ? a : b))
  return s.players.reduce((a, b) =>
    a.rounds < b.rounds || (a.rounds === b.rounds && a.score < b.score) ? a : b,
  )
}
export function finishRound(s: State, winner: string, why: string) {
  const rules = games.get(s.game)!
  s.winner = winner
  for (const p of s.players) {
    if (p.id === winner || winner === 'team') p.rounds++
    p.vote = ''
  }
  announce(s, 'win', why)
  if (s.round >= (rules.length?.(s) ?? rules.rounds)) {
    s.phase = 'results'
    s.time = 0
    if (rules.unscored) return
    const points = (p: Player) => (rules.total ? p.score : p.rounds)
    const best = Math.max(...s.players.map(points))
    const tied = s.players.filter((p) => points(p) === best)
    s.winner = rules.coop
      ? best > rules.rounds / 2 && (!rules.mustWinFinal || winner === 'team')
        ? 'team'
        : ''
      : tied.length === 1
        ? tied[0].id
        : tied.some((p) => p.id === winner)
          ? winner
          : 'tie'
    for (const p of s.players)
      if (p.id === s.winner || s.winner === 'team') p.wins++
    const top = Math.max(...s.players.map((p) => p.wins))
    s.leader =
      s.players.filter((p) => p.wins === top).length === 1
        ? s.players.find((p) => p.wins === top)!.id
        : ''
  } else {
    s.phase = 'twist'
    s.time = 10
    const n = rules.twists.length
    s.options = [(s.round * 2 - 2) % n, (s.round * 2 - 1) % n]
  }
}
function next(s: State, r: Rules) {
  s.round++
  s.phase = 'play'
  for (const p of s.players) {
    p.vote = ''
    p.cool = 0
    if (!r.total || s.round === 1) p.score = 0
  }
  r.start(s)
  announce(
    s,
    'vote',
    s.game === 'Spin Cycle'
      ? 'Chapter ' +
          Math.ceil(s.round / 6) +
          ' • Stretch ' +
          (1 + ((s.round - 1) % 6))
      : 'Round ' + s.round,
  )
}
function match(s: State, r: Rules, ins: Record<string, Input>) {
  if (s.phase === 'warm' && !s.data.started) {
    r.start(s)
    s.data.started = true
  }
  s.time = Math.max(0, s.time - dt)
  const humans = s.players.filter((p) => !p.bot)
  for (const p of humans) if (ins[p.id]?.choice) p.vote = ins[p.id].choice!
  if (s.phase === 'warm') {
    if (!s.time || (humans.length && humans.every((p) => p.vote === 'skip')))
      next(s, r)
    else r.step(s, ins)
  } else if (s.phase === 'play') r.step(s, ins)
  else if (s.phase === 'twist') {
    const votes = r.coop ? humans : [picker(s)]
    const yes = votes.filter((p) => p.vote === '1').length,
      no = votes.filter((p) => p.vote === '0').length
    if (
      !s.time ||
      (s.time < 8 &&
        (Math.max(yes, no) > votes.length / 2 || (!r.coop && votes[0].bot)))
    ) {
      s.twist = s.options[yes > no ? 1 : no > yes ? 0 : s.frame % 2]
      next(s, r)
    }
  } else if (
    s.phase === 'results' &&
    humans.length &&
    humans.every((p) => ['board', 'again'].includes(p.vote))
  ) {
    if (humans.every((p) => p.vote === 'again')) {
      s.round = 0
      s.twist = -1
      for (const p of s.players) p.stat = p.rounds = 0
      next(s, r)
    } else {
      const { players, leader, frame, eventId } = s
      Object.assign(s, create(), { players, leader, frame, eventId })
      players.forEach((p, n) =>
        Object.assign(p, body([0, -3, 3][n], 9), {
          angle: 0,
          ground: true,
          cool: 0,
          vote: '',
        }),
      )
    }
  }
}
export function tick(s: State, inputs: Record<string, Input>) {
  s.frame++
  s.focusTime -= dt
  s.newsTime -= dt
  s.loadTime -= dt
  const r = games.get(s.game)
  const effective: Record<string, Input> = {}
  s.players.forEach((p, n) => {
    p.bot = !inputs[p.id]
    p.cool = Math.max(0, p.cool - dt)
    if ((p.mood -= dt) <= 0) p.emote = 0
    const i =
      inputs[p.id] ||
      (r
        ? s.phase === 'warm' && !s.data.started
          ? idle()
          : r.bot(s, p, n)
        : lobbyBot(s, p, n))
    if (i.emote) {
      p.emote = i.emote
      p.mood = 1.5
      announce(s, 'emote')
    }
    effective[p.id] = i
    if (!s.game) lobby(s, p, i, n)
  })
  if (!s.game) boardTick(s)
  else if (r) match(s, r, effective)
}
