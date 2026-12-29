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
import { botSketch } from './sketch'

export type Stage = 'write' | 'draw' | 'peek' | 'guess' | 'gallery'
export type Match = {
  stage: Stage
  pass: number
  prompts: string[]
  chains: string[][]
  effects: number[]
  throws: { from: number; to: number; rose: boolean; age: number }[]
  authors: number[]
  // Do not paint over someone's unfinished drawing if a bot fills in.
  touched: boolean[]
  seed: number
  ticks: number
}

const subjects = [
  'Cat in a hat',
  'Bird with round glasses',
  'Fish with balloons',
  'Frog under the stars',
  'Crab in a bow',
  'Ice cream in the rain',
  'Snail in a sun hat',
  'Rocket chasing a star',
  'Pizza with sunglasses',
  'Ghost with a bow',
  'Cactus with a balloon',
  'Whale in the sun',
]
const night = [
  'Cat with star glasses in the rain',
  'Bird stealing a balloon and a hat',
  'Fish in a hat under the stars',
  'Frog with glasses chasing the sun',
  'Crab in a balloon hat',
  'Ice cream with a bow and glasses',
  'Snail in the rain with balloons',
  'Rocket in a hat orbiting the sun',
  'Pizza in a bow under the stars',
  'Ghost with glasses in the rain',
  'Cactus with a bow and a star',
  'Whale in a hat with balloons',
]

export const easel = (n: number) => ({ x: [0, -6, 6][n], z: -3 })
export const exhibit = easel

// A chain is stored under the original artist, never under the current seat.
// Track the permutation explicitly so a late third guest doesn't swap the
// other players' active drawings halfway through a pass.
export function chainFor(s: State, seat: number) {
  return (s.data as Match).authors?.[seat] ?? seat
}

function subject(s: State, d: Match, seat: number) {
  const deck = s.round === 2 ? night : subjects
  return deck[(d.seed + seat * 5) % deck.length]
}

function addArtist(s: State, d: Match, seat: number) {
  d.authors.push(seat)
  d.prompts.push(subject(s, d, seat))
  d.chains.push(Array(d.pass + 1).fill(''))
  d.touched.push(false)
}

function resetPositions(s: State) {
  s.players.forEach((p, n) =>
    Object.assign(p, body(easel(n).x, 1.5), {
      ground: true,
      cool: 0,
      angle: 0,
    }),
  )
}

function start(s: State) {
  const seed = s.frame
  const chosen = s.twist < 0 ? 0 : s.twist
  // effects[pass] damages the previous picture before this pass begins.
  // Every pair of series contains all eight, regardless of the vote.
  const effects =
    s.round === 2
      ? [
          ...new Set([-1, chosen, 5, 6, 7, (seed + 2) % 5, (seed + 3) % 5, 1]),
        ].slice(0, 6)
      : [-1, 0, 1, 2, 3, 4]
  const d: Match = {
    stage: s.round === 2 ? 'write' : 'draw',
    pass: 0,
    effects,
    seed,
    ticks: 0,
    chains: [],
    prompts: [],
    authors: [],
    touched: [],
    throws: [],
  }
  s.data = d
  s.players.forEach((_, n) => addArtist(s, d, n))
  resetPositions(s)
  s.focusTime = 0
  if (s.phase === 'play') s.time = d.stage === 'write' ? 15 : 33
}

function gallery(s: State, d: Match) {
  d.stage = 'gallery'
  if (s.phase === 'play') s.time = 44
  resetPositions(s)
  announce(s, 'join', 'Gallery open! Throw roses or tomatoes')
}

function advance(s: State, d: Match) {
  switch (d.stage) {
    case 'peek':
    case 'write':
      d.stage = 'draw'
      s.time = 33
      announce(
        s,
        'pop',
        d.pass ? 'Draw it from memory!' : 'Paint your secret prompt',
      )
      break
    case 'draw':
      if (d.pass === 5) {
        d.stage = 'guess'
        s.time = 14
        announce(s, 'vote', 'Say your guess out loud!')
      } else {
        d.stage = 'peek'
        d.pass++
        d.authors.unshift(d.authors.pop()!)
        d.touched.fill(false)
        for (const chain of d.chains) chain.push('')
        s.time = 5
        announce(
          s,
          'splash',
          rules.twists[d.effects[d.pass]] + ' • Look closely!',
        )
      }
      break
    case 'guess':
      gallery(s, d)
      break
    case 'gallery':
      finishRound(s, '', 'Six pictures in every chain!')
      break
  }
}

export function nearestExhibit(s: State, p: Player) {
  let nearest = -1,
    best = 6
  for (let n = 0; n < s.players.length; n++) {
    const r = distance(p, exhibit(n))
    if (r <= best) {
      best = r
      nearest = n
    }
  }
  return nearest
}

function react(s: State, d: Match, p: Player, seat: number, rose: boolean) {
  const to = nearestExhibit(s, p)
  if (to < 0) return
  p.cool = 0.6
  if (s.phase === 'play') p.stat++
  d.throws.push({ from: seat, to, rose, age: 0 })
  const target = exhibit(to)
  p.angle = Math.atan2(p.x - target.x, p.z - target.z)
  announce(
    s,
    rose ? 'throw' : 'splash',
    p.profile.name + (rose ? ' sent a rose!' : ' splatted a tomato!'),
  )
}

function move(p: Player, i: Input) {
  walk(p, i, 5.8)
  floor(p)
  p.x = clamp(p.x, -8.6, 8.6)
  p.z = clamp(p.z, -1.6, 6)
}

function step(s: State, inputs: Record<string, Input>) {
  const d = s.data as Match
  d.ticks++
  if (s.phase === 'warm' && s.time <= 6 + 1e-6 && d.stage !== 'gallery')
    gallery(s, d)
  for (const t of d.throws) t.age += dt
  while (d.throws.length && d.throws[0].age >= 1.2) d.throws.shift()

  for (const [seat, p] of s.players.entries()) {
    if (seat >= d.authors.length) {
      addArtist(s, d, seat)
      Object.assign(p, body(easel(seat).x, 1.5), { angle: 0, ground: true })
    }
    const i = inputs[p.id]
    if (d.stage === 'write' && typeof i.prompt === 'string') {
      const text = i.prompt
        .slice(0, 42)
        .replace(/[\x00-\x1f\x7f]/g, ' ')
        .trim()
      d.prompts[seat] = text || subject(s, d, seat)
    }
    if (d.stage === 'gallery') {
      move(p, i)
      if (!p.cool && (i.action || i.special)) react(s, d, p, seat, i.action)
    }
    if (d.stage !== 'draw') continue

    const place = easel(seat)
    if (distance(p, place) > 2.6) move(p, i)
    if (distance(p, place) > 2.6) continue
    p.angle = Math.atan2(p.x - place.x, p.z - place.z)
    p.vx = p.vz = 0
    p.y = p.vy = 0
    p.ground = true
    if (
      typeof i.ink !== 'string' ||
      i.ink.length > 2400 ||
      !/^[A-Za-z0-9_#-]*$/.test(i.ink)
    )
      continue
    if (!p.bot) d.touched[seat] = true
    d.chains[chainFor(s, seat)][d.pass] = i.ink
  }
  if (d.stage === 'gallery') {
    for (const [n, p] of s.players.entries())
      for (const q of s.players) {
        if (
          p === q ||
          (!p.bot && q.bot) ||
          (p.bot === q.bot && n < s.players.indexOf(q))
        )
          continue
        const r = distance(p, q)
        if (r < 1.52) {
          const x = r ? (p.x - q.x) / r : 1
          const z = r ? (p.z - q.z) / r : 0
          p.x = clamp(q.x + x * 1.52, -8.6, 8.6)
          p.z = clamp(q.z + z * 1.52, -1.6, 6)
        }
      }
  }
  if (s.phase === 'play' && s.time < dt / 2) advance(s, d)
}

function bot(s: State, p: Player, seat: number): Input {
  const d = s.data as Match
  if (s.phase !== 'warm' && s.phase !== 'play') return idle()
  if (d.stage === 'gallery') {
    const turn = Math.floor(d.ticks / 110)
    // Leave the middle of each aisle for the humans. Look in on the
    // neighboring frame from a different side, without crossing paths.
    const own = exhibit(seat)
    const sign = seat === 1 ? -1 : 1
    const i = towards(p, {
      x: turn % 2 ? own.x + sign * 0.8 : sign * (seat === 0 ? 1.6 : 2.76),
      z: turn % 2 ? 0.8 : -0.55,
    })
    if (d.ticks % 110 === 68 + seat * 8) {
      i.action = (turn + seat) % 3 !== 0
      i.special = !i.action
    }
    return i
  }
  if (d.stage !== 'draw' || seat >= d.authors.length) return idle()
  if (distance(p, easel(seat)) > 2.6) return towards(p, easel(seat))
  const i = idle()
  if (!d.touched[seat] && d.ticks % 6 === seat) {
    const author = chainFor(s, seat)
    const seconds = s.phase === 'warm' ? 25 - s.time : 33 - s.time
    const progress = clamp(seconds / (s.phase === 'warm' ? 14 : 27), 0, 1)
    i.ink = botSketch(
      d.prompts[author],
      d.chains[author][d.pass - 1] || '',
      d.pass,
      seat,
      progress,
    )
  }
  return i
}

export const rules: Rules = {
  start,
  step,
  bot,
  unscored: true,
  coop: true,
  rounds: 2,
  twists: [
    'Melting paint',
    'Torn paper',
    'Ink sneeze',
    'Wind tunnel',
    'Mirror flip',
    'Shutters',
    'Soap bubbles',
    'Mosaic',
  ],
  pictures: ['💧', '🧩', '🤧', '🌪️', '🪞', '🪟', '🫧', '🟪'],
}
