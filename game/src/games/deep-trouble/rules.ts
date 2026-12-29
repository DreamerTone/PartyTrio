import {
  announce,
  body,
  clamp,
  dt,
  finishRound,
  type Rules,
} from '../../kit/rules'
import { idle, type Player, type Input, type State } from '../../kit/types'

export const COLS = 15,
  ROWS = 10,
  CELL = 2,
  LIMIT = 6,
  ALARM = 15
const edge = COLS - 1,
  width = 0.38,
  height = 1.6
const spawns = [-6, 6, 0]
export type Miner = {
  bag: number
  value: number
  banked: number
  gold: number
  delivered: number
  lost: boolean
  safe: boolean
  climb: boolean
  target: number
  progress: number
  note: string
  noteTime: number
  dug: number
  lastCut: number
  jumped: boolean
  climbed: boolean
  used: boolean
}
export type Mine = {
  arena: number
  cells: number[]
  miners: Miner[]
  rope: number
  cart: number
  cooldown: number
  bank: number
  quota: number
  lava: number
  alarm: boolean
  summary: string
}
const col = (x: number) => Math.floor((x + COLS) / CELL)
const center = (c: number) => CELL * c - edge
const level = (y: number) => Math.floor(-y / CELL)
const index = (c: number, r: number) => r * COLS + c
const solid = (d: Mine, c: number, r: number) =>
  c < 0 || c >= COLS || r >= ROWS || (r >= 0 && !!d.cells[index(c, r)])
function shaft(d: Mine, c: number) {
  let r = 0
  while (!solid(d, c, r)) r++
  return r ? -CELL * r : 0
}
export const openShaft = (d: Mine, p: Player) =>
  shaft(d, col(p.x)) <= p.y + 0.01
export const atCart = (d: Mine, p: Player) =>
  Math.abs(p.x - d.rope) <= 1.25 && Math.abs(p.y - d.cart) <= 1.25
export const onRope = (d: Mine, p: Player) =>
  Math.abs(p.x - d.rope) <= 1.1 && p.y >= d.cart - 0.01 && p.y <= 0.05
export function buttons(s: State, p: Player): [string, string] {
  const d: Mine = s.data,
    m = d.miners?.[s.players.findIndex((q) => q.id === p.id)]
  if (!m || m.lost || m.safe || d.summary) return ['', '']
  return [
    'Dig',
    atCart(d, p) ? 'Bank' : d.cooldown ? Math.ceil(d.cooldown) + 's' : 'Rope',
  ]
}

// 0 empty, 1 sandstone, 2 granite, 3–5 gems worth 1–3, 6 personal gold.
// Generate once at the host. Future play depends only on the saved cells.
function layout(s: State, arena: number) {
  let seed = s.frame + s.round * 937
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const cells: number[] = []
  for (let r = 0; r < ROWS; r++) {
    const gap = (r + Math.floor(random() * COLS)) % 5
    for (let c = 0; c < COLS; c++) {
      const seam = arena === 1 && (r === 3 || r === 6) && c % 5 !== gap
      const deep = arena === 2 && r >= 7
      const rarity = deep ? 0.72 : arena === 2 && r < 5 ? 0.17 : 0.36
      cells.push(
        seam
          ? 2
          : random() < rarity
            ? r < 3
              ? 3
              : r < 7
                ? 4
                : 5
            : random() < [0.05, 0.2, 0.13][arena]
              ? 2
              : 1,
      )
    }
  }
  // A visible streak on each side, plus a guaranteed first strike for every seat.
  for (const offset of [0, 5, 10]) {
    const r = 4 + Math.floor(random() * 4),
      c = offset + Math.floor(random() * 4)
    cells[index(c, r)] = cells[index(c + 1, r)] = 6
  }
  for (const x of spawns) cells[col(x)] = 3
  return cells
}
function start(s: State) {
  const arena = Math.max(0, Math.floor((s.round - 1) / 3))
  const miners = s.players.map((p, n): Miner => {
    const delivered = s.round > 1 ? (s.data.miners?.[n]?.delivered ?? 0) : 0
    Object.assign(p, body(spawns[n]), {
      ground: true,
      angle: Math.PI,
      score: delivered,
      cool: 0,
    })
    if (s.round <= 1) p.stat = 0
    return {
      bag: 0,
      value: 0,
      banked: 0,
      gold: 0,
      delivered,
      lost: false,
      safe: false,
      climb: false,
      target: -1,
      progress: 0,
      note: '',
      noteTime: 0,
      dug: 0,
      lastCut: 0,
      jumped: false,
      climbed: false,
      used: false,
    }
  })
  const d: Mine = {
    arena,
    cells: layout(s, arena),
    miners,
    rope: 0,
    cart: 0,
    cooldown: 0,
    bank: 0,
    quota: s.players.length * (10 + arena * 2),
    lava: -22,
    alarm: false,
    summary: '',
  }
  s.data = d
  s.time = s.phase === 'warm' ? 25 : 65
}
function note(m: Miner, msg: string) {
  m.note = msg
  m.noteTime = 1.7
}
const gems = (n: number) => n + (n === 1 ? ' gem' : ' gems')
function bank(s: State, d: Mine, p: Player, m: Miner, surface: boolean) {
  const gold = surface ? m.gold : 0
  if (!m.value && !gold) {
    if (!surface) {
      note(m, m.gold ? 'Carry gold out!' : 'Empty bag')
      announce(s, 'miss')
    }
    return
  }
  d.bank += m.value
  m.banked += m.value
  m.delivered += gold
  p.score = m.delivered
  const haul = [
    m.value ? '+' + gems(m.value) : '',
    gold ? '+' + gold + ' gold' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  note(m, haul)
  announce(s, 'bank', p.profile.name + ' ' + haul, p)
  m.value = m.bag = 0
  if (surface) m.gold = 0
}
function special(s: State, d: Mine, p: Player, m: Miner) {
  if (atCart(d, p)) {
    m.used = true
    bank(s, d, p, m, false)
    return
  }
  if (!openShaft(d, p) || d.cooldown || center(col(p.x)) === d.rope) {
    note(
      m,
      !openShaft(d, p)
        ? 'Find an open shaft'
        : center(col(p.x)) === d.rope
          ? 'Cart below'
          : 'Rope in ' + Math.ceil(d.cooldown) + 's',
    )
    announce(s, 'miss')
    return
  }
  m.used = true
  d.rope = center(col(p.x))
  d.cart = shaft(d, col(p.x))
  d.cooldown = 5
  announce(s, 'rope', p.profile.name + ' moved the rope!', {
    x: d.rope,
    y: d.cart,
    z: 0,
  })
}
function cancel(m: Miner) {
  m.target = -1
  m.progress = 0
}
function dig(s: State, d: Mine, p: Player, m: Miner, side: number) {
  let c = col(p.x)
  const r = Math.round(-p.y / CELL) - (side ? 1 : 0)
  // At a ledge the centre can hang over air while one foot still has support.
  if (!side && !solid(d, c, r))
    c = col(p.x + Math.sign(p.x - center(c)) * width)
  if (c + side < 0 || c + side >= COLS || r < 0 || r >= ROWS) return false
  const k = index(c + side, r),
    tile = d.cells[k]
  if (!tile) return false
  // Centre the miner over the cut, so a boot never stays on the lip.
  p.x += clamp(center(c) - p.x, -0.21, 0.21)
  p.vx = 0
  if (side) p.angle = (-side * Math.PI) / 2
  if (m.target !== k) {
    m.target = k
    m.progress = 0
    announce(s, 'dig')
  }
  const swings = tile === 2 ? 42 : tile === 1 ? 14 : 18
  m.progress += (s.twist === 5 ? 3 : 1) / swings
  if (m.progress < 0.99999) return true
  cancel(m)
  d.cells[k] = 0
  if (center(c + side) === d.rope) d.cart = shaft(d, c + side)
  m.dug++
  m.lastCut = s.frame
  if (s.phase === 'play') p.stat++
  if (tile === 6) {
    m.gold++
    note(m, '+1 gold · Carry out!')
    announce(s, 'gold', '', { x: center(c + side), y: -2 * r - 1, z: 0 })
  } else if (tile >= 3 && m.bag < LIMIT) {
    const gain = (tile - 2) * (s.twist === 0 ? 2 : 1)
    m.value += gain
    m.bag++
    note(m, '+' + gems(gain) + (m.bag === LIMIT ? ' · Full!' : ''))
    announce(s, 'gem')
  } else {
    if (tile >= 3) note(m, 'Bag full · Gem lost')
    announce(s, 'break')
  }
  return true
}

// Resolve each axis separately. One tile of clearance fits a running miner.
function run(d: Mine, p: Player, x: number, speed: number) {
  p.vx += (speed * x - p.vx) * (p.ground ? 0.58 : 0.29)
  if (x) p.angle = (-Math.sign(x) * Math.PI) / 2
  p.x += p.vx * dt
  const side = Math.sign(p.vx),
    c = col(p.x + side * width)
  if (
    solid(d, c, level(p.y + height - 0.001)) ||
    solid(d, c, level(p.y + 0.001))
  ) {
    p.x = center(c) - side * (1 + width)
    p.vx = 0
  }
}
function fall(d: Mine, p: Player) {
  p.vy = Math.max(-18, p.vy - 27 * dt)
  p.y += p.vy * dt
  p.ground = false
  const r = level(p.y + (p.vy > 0 ? height : 0))
  if (
    solid(d, col(p.x - width + 0.001), r) ||
    solid(d, col(p.x + width - 0.001), r)
  ) {
    if (p.vy <= 0) {
      p.y = r ? -CELL * r : 0
      p.ground = true
    } else p.y = -CELL * (r + 1) - height
    p.vy = 0
  }
}
function move(s: State, d: Mine, p: Player, m: Miner, i: Input) {
  if (m.lost || m.safe) return
  m.noteTime = Math.max(0, m.noteTime - dt)
  if (i.special) special(s, d, p, m)
  const below = p.y < 0,
    full = m.bag === LIMIT && s.twist !== 2,
    holdTop =
      m.climb &&
      p.y === 0 &&
      Math.abs(i.x) < 0.1 &&
      i.z <= 0.4 &&
      !i.action &&
      !i.held
  if (m.climb && !onRope(d, p)) {
    m.climb = false
    p.vy = 0
  }
  if ((i.z < -0.4 || holdTop) && onRope(d, p) && !i.jump) {
    if (!m.climb && below) announce(s, 'climb')
    m.climb = true
    if (below) m.climbed = true
    p.vx = 0
    p.vy = (full ? 3.6 : 5.8) * (s.twist === 3 ? 2.1 : 1)
    p.x = d.rope
    p.y = Math.min(0, p.y + p.vy * dt)
    if (!p.y) p.vy = 0
    p.ground = false
    cancel(m)
  } else {
    if (i.jump && (p.ground || m.climb)) {
      p.vy = s.twist === 1 ? 17.5 : 12
      p.ground = false
      m.jumped = true
      announce(s, 'jump')
    } else if (m.climb && p.y === 0 && i.x) p.vy = 6
    m.climb = false
    const side = Math.abs(i.x) >= 0.4 ? Math.sign(i.x) : 0
    if (!(p.ground && (i.action || i.held) && dig(s, d, p, m, side))) {
      cancel(m)
      run(d, p, i.x, full ? 4.3 : 7.5)
    }
    fall(d, p)
  }
  if (below && p.y >= 0) bank(s, d, p, m, true)
  if (d.alarm && p.y >= 0) {
    m.safe = true
    p.vx = p.vy = 0
    p.y = 0
    m.climb = false
    cancel(m)
    announce(s, 'escape', p.profile.name + ' escaped!', p)
  } else if (d.alarm && (p.y <= d.lava || s.time < dt / 2)) {
    m.lost = true
    m.climb = false
    cancel(m)
    const lost = gems(m.value) + ' · ' + m.gold + ' gold'
    note(m, 'Lost ' + lost)
    m.bag = m.value = m.gold = 0
    announce(s, 'burn', p.profile.name + ' lost ' + lost, p)
  }
}

function step(s: State, inputs: Record<string, Input>) {
  const d: Mine = s.data
  const escaped = () => d.miners.some((m) => m.safe)
  if (d.summary) {
    if (s.time < dt / 2)
      finishRound(s, d.bank >= d.quota && escaped() ? 'team' : '', d.summary)
    return
  }
  d.cooldown = d.cooldown <= dt + 1e-8 ? 0 : d.cooldown - dt
  const sounding = !d.alarm && s.phase === 'play' && s.time <= ALARM
  if (s.phase === 'play' && s.time <= ALARM) {
    d.alarm = true
    const flood = clamp((ALARM - s.time - 2) / 13, 0, 1)
    // Short, fast pulses alternate with pauses in the furnace.
    const rise =
      d.arena === 2
        ? flood - Math.sin(flood * 8 * Math.PI) / (8 * Math.PI)
        : flood
    d.lava = -22 + 22 * rise * (s.twist === 4 ? 0.52 : 1)
  }
  s.players.forEach((p, n) => move(s, d, p, d.miners[n], inputs[p.id]))
  // A partner already topside may escape on this same tick.
  if (sounding) announce(s, 'alarm', 'Lava! Get above ground!')
  if (
    s.phase === 'play' &&
    (s.time < dt / 2 || d.miners.every((m) => m.safe || m.lost))
  ) {
    d.summary =
      (!escaped()
        ? 'Nobody escaped!'
        : d.bank < d.quota
          ? 'Short by ' + gems(d.quota - d.bank) + '!'
          : 'Haul saved!') +
      ' · ' +
      d.bank +
      '/' +
      d.quota +
      ' banked'
    announce(s, escaped() && d.bank >= d.quota ? 'bank' : 'miss', d.summary)
    s.time = 2.6
  }
}

// Pick through the side of a rich seam without leaving the escape shaft.
// If a player dropped out in a tunnel, first dig back toward a skylight.
function bot(s: State, p: Player, n: number): Input {
  const d: Mine = s.data,
    m = d.miners?.[n],
    i = idle()
  if (
    !m ||
    m.safe ||
    m.lost ||
    d.summary ||
    (s.phase !== 'warm' && s.phase !== 'play')
  )
    return i
  const c = col(p.x),
    r = Math.round(-p.y / CELL)
  if (s.phase === 'warm') {
    i.held = r < 3
    return i
  }
  // In solo the human leads off. Never complete a round for an idle host.
  if (
    p.bot &&
    s.players.some((q) => !q.bot) &&
    !s.players.some((q, j) => !q.bot && d.miners[j].dug)
  )
    return i

  // Stagger our returns to leave time for the other climbers. Take a
  // moment after each cut to read the seam, then hurry up near the alarm.
  const leaving = s.time < ALARM - 1 + n * 2
  const share = m.banked + m.value >= d.quota / s.players.length
  if (
    !leaving &&
    !share &&
    m.dug &&
    s.time > 28 &&
    s.frame - m.lastCut < 44 + n * 5
  )
    return i
  if (p.y >= 0) {
    if (d.alarm) return i
    if (d.cells[c]) {
      i.held = !leaving && !share
      return i
    }
    // Leap out of the old shaft toward a fresh one. Prefer the side away
    // from the middle to leave that route for the next miner.
    const out = p.x < 0 ? -1 : 1
    for (let k = 1; k < COLS; k++) {
      for (const step of [out, -out]) {
        const other = c + step * k
        if (other >= 0 && other < COLS && d.cells[other]) {
          i.x = step
          i.jump = p.ground || m.climb
          return i
        }
      }
    }
    i.z = -1
    return i
  }
  if (m.climb && onRope(d, p)) {
    i.z = -1
    return i
  }
  if (!p.ground) return i
  if (!openShaft(d, p)) {
    let best = Infinity
    for (let other = 0; other < COLS; other++) {
      if (shaft(d, other) > p.y) continue
      const dist = Math.abs(center(other) - p.x)
      if (dist < best) {
        best = dist
        i.x = Math.sign(other - c)
      }
    }
    if (!i.x) i.x = Math.sign(d.rope - p.x) || 1
    i.held = true
    return i
  }
  if (!leaving && !share && m.bag < LIMIT) {
    for (const side of [-1, 1]) {
      if (c + side < 0 || c + side >= COLS) continue
      const tile = d.cells[index(c + side, r - 1)]
      if (tile >= 4 || (r === ROWS && tile === 3)) {
        i.x = side
        i.held = true
        return i
      }
    }
    if (r < ROWS) {
      i.held = true
      return i
    }
  }
  if (atCart(d, p) && m.value) i.special = true
  else if (onRope(d, p)) i.z = -1
  else if (
    !d.cooldown &&
    !d.miners.some(
      (a, j) =>
        j !== n &&
        !a.lost &&
        !a.safe &&
        (a.climb ||
          (!s.players[j].bot && s.players[j].y < 0 && onRope(d, s.players[j]))),
    )
  ) {
    i.special = true
  }
  return i
}

export const rules: Rules = {
  rounds: 9,
  coop: true,
  twists: [
    'Double gems',
    'Giant leaps',
    'Feather bags',
    'Fast rope',
    'Slow lava',
    'Power picks',
  ],
  pictures: ['💎', '🦘', '🪶', '🪢', '🐌', '⛏️'],
  start,
  step,
  bot,
}
