import {
  announce,
  body,
  clamp,
  dt,
  finishRound,
  type Rules,
} from '../../kit/rules'
import { idle, type Input, type State } from '../../kit/types'

export const powers = ['Rain', 'Seed', 'Cow', 'Bridge', 'Bolt', 'Frog']
export const arenas = ['Green Atolls', 'Frost Fair', 'Cinder Orchard']
export const costs = [1, 1, 2, 2, 3, 5],
  speed = 9
export type Tile = {
  land?: true
  tree?: true
  farm?: number
  house?: number
  bridge?: true
  cow?: number
  milk?: number
  fire?: number
  wet?: number
  ice?: number
}
export type Person = {
  x: number
  z: number
  to: number
  job: 'farm' | 'build' | 'roam' | 'raid'
}
export type Tribe = {
  home: number
  pop: number
  cap: number
  food: number
  power: number
  charge: number
  grudge: number
  revenge: number
  people: Person[]
  vote: boolean
  lesson: number
  note: string
  until: number
}
export type Frog = {
  from: number
  to: number
  age: number
  owner: number
  hops: number
}
export type Drop = { at: number; power: number; age: number; owner: number }
export type Planet = {
  tiles: Tile[]
  tribes: Tribe[]
  frogs: Frog[]
  drops: Drop[]
  arena: number
  free: boolean
  tick: number
}

export const wrap = (x: number) => ((x % 60) + 60) % 60
export const delta = (x: number) => wrap(x + 30) - 30
export const index = ({ x, z }: { x: number; z: number }) =>
  (Math.round(wrap(x) / 2.5) % 24) +
  24 * (4 + clamp(Math.round(z / 2.5), -4, 4))
export const pos = (i: number) => ({
  x: (i % 24) * 2.5,
  y: 0,
  z: (Math.floor(i / 24) - 4) * 2.5,
})
export const shrine = (t: Tribe) => t.home + 48
const cells = Array.from({ length: 216 }, (_, i) => pos(i))
const neighbors = cells.map(({ x, z }, i) =>
  [index({ x: x + 2.5, z }), index({ x: x - 2.5, z }), i + 24, i - 24].filter(
    (j) => cells[j],
  ),
)
export const near = (i: number) => neighbors[i]
const plus = cells.map((_, i) => [i, ...near(i)])
const protectedTile = (d: Planet, i: number) =>
  d.tribes.findIndex((t) => t.home === i || shrine(t) === i)
const district = (d: Planet, i: number) =>
  Math.round((cells[i].x * d.tribes.length) / 60) % d.tribes.length
function majority(s: State) {
  const d: Planet = s.data
  let yes = 0,
    count = 0
  s.players.forEach((p, n) => {
    if (!p.bot) {
      count++
      if (d.tribes[n].vote) yes++
    }
  })
  return yes > count / 2
}
function createPlanet(s: State, free: boolean): Planet {
  const tiles: Tile[] = cells.map(() => ({}))
  const tribes = s.players.map((p, n): Tribe => {
    const x = (60 * n) / s.players.length,
      home = index({ x, z: 0 })
    Object.assign(p, body(x, 0, 2.5), {
      cool: 0,
      stat: 0,
      score: 4,
      angle: 0,
      ground: true,
    })
    // Mirrored peninsulas and a fertile outer island beyond the north channel.
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -4; dz <= 2; dz++) {
        const tile = tiles[index({ x: x + 2.5 * dx, z: 2.5 * dz })]
        if (
          dz === -3 ||
          (dz === 2 && dx !== 0) ||
          (dz === 1 && !dx) ||
          (dz === -4 && Math.abs(dx) > 1)
        )
          continue
        tile.land = true
        if (Math.abs(dx) === 2 && dz <= 0) tile.tree = true
        if (dz === -4 || (!dx && dz === -1)) tile.farm = 2
      }
    tiles[near(home)[1] - 24].house = n
    const people = near(home)
      .slice(0, 3)
      .map((_, k): Person => ({
        x: wrap(x + (k - 1) * 0.5),
        z: -0.5,
        to: home,
        job: 'roam',
      }))
    return {
      home,
      pop: 4,
      cap: 8,
      food: 5,
      power: 0,
      charge: 6,
      grudge: -1,
      revenge: 0,
      people,
      vote: false,
      lesson: 0,
      note: '',
      until: 0,
    }
  })
  return { tribes, tiles, free, frogs: [], drops: [], arena: 0, tick: 0 }
}
function note(d: Planet, n: number, text: string) {
  const t = d.tribes[n]
  t.note = text
  t.until = d.tick + 78
}
function anger(d: Planet, i: number, n: number) {
  const victim = district(d, i)
  if (victim === n) return
  const t = d.tribes[victim]
  t.grudge = n
  if (!t.revenge) t.revenge = d.tick + 180
}
const flammable = (a: Tile) =>
  a.tree || a.farm || a.cow || a.house != null || a.bridge
function ignite(d: Planet, i: number, n: number) {
  const a = d.tiles[i]
  if (a.ice) {
    delete a.ice
    return false
  }
  if (!flammable(a) || a.fire || a.wet) return false
  a.fire = 180
  anger(d, i, n)
  return true
}
function cast(s: State, n: number, at: number) {
  const d: Planet = s.data,
    p = s.players[n],
    t = d.tribes[n],
    power = t.power,
    tile = d.tiles[at]
  function fail(msg: string) {
    note(d, n, msg)
    if (!p.bot) announce(s, 'miss')
  }
  if (t.charge < costs[power]) return fail('Need ' + costs[power] + ' charge')
  if ((power === 1 || power === 2) && at === shrine(d.tribes[district(d, at)]))
    return fail('Leave the shrine clear')
  const twist = s.twist
  let msg = '',
    event = powers[power].toLowerCase(),
    focus
  switch (power) {
    case 0: {
      let saved = false,
        frozen = false
      const area =
        twist === 0 ? new Set(plus[at].flatMap((i) => plus[i])) : plus[at]
      for (const i of area) {
        const a = d.tiles[i]
        if (a.fire) {
          delete a.fire
          saved = true
        }
        if (a.land || a.bridge) {
          a.wet = 360
          if (a.farm) a.farm = 3
        } else if (d.arena === 1) {
          a.ice = 600
          frozen = true
        }
      }
      msg = saved ? 'Fire out!' : frozen ? 'Ice road!' : 'Watered the fields'
      if (frozen) event = 'freeze'
      t.lesson |= 1
      break
    }
    case 1: {
      if (!tile.land || tile.house != null || tile.fire)
        return fail('Plant on grass')
      for (const i of twist === 2 ? plus[at] : [at]) {
        const a = d.tiles[i]
        if (
          !a.land ||
          a.house != null ||
          a.fire ||
          i === shrine(d.tribes[district(d, i)])
        )
          continue
        delete a.tree
        a.farm = a.wet || twist === 2 ? 3 : Math.min(3, (a.farm || 0) + 1)
      }
      t.lesson |= 8
      msg = tile.farm === 3 ? 'Ready to harvest!' : 'Rain grows crops'
      break
    }
    case 2: {
      if (!tile.land || tile.tree || tile.house != null || tile.fire)
        return fail('Drop cows on grass')
      const owner = district(d, at)
      let count = 0
      d.tiles.forEach((a, i) => {
        if (a.cow && district(d, i) === owner) count += a.cow
      })
      const amount = twist === 1 ? 2 : 1
      if (tile.cow || count + amount > 8) return fail('Herd full')
      tile.cow = amount
      tile.milk = 3
      msg = tile.farm ? 'Milk and grain!' : 'Seed under cows for milk'
      break
    }
    case 3: {
      if (tile.land || tile.bridge) return fail('Bridge open water')
      for (const i of twist === 4 ? plus[at] : [at]) {
        const a = d.tiles[i]
        if (a.land) continue
        a.bridge = true
        delete a.ice
      }
      msg = 'New crossing!'
      break
    }
    case 4: {
      let lit = false
      for (const i of twist === 3 ? plus[at] : [at])
        if (ignite(d, i, n)) lit = true
      msg = lit
        ? 'Wildfire! Rain puts it out'
        : tile.wet
          ? 'Too wet to burn'
          : 'Bolt struck'
      if (lit) focus = cells[at]
      break
    }
    case 5:
      // One active summon per god. Casting in the same tick must not
      // consume another player's miracle, even in the three-frog season.
      d.frogs = d.frogs.filter((f) => f.owner !== n)
      for (const i of twist === 5 ? plus[at].slice(0, 3) : [at])
        d.frogs.push({ from: i, to: i, age: 0, owner: n, hops: 5 })
      msg = twist === 5 ? 'Frog parade!' : 'Giant frog!'
      focus = cells[at]
  }
  if (s.phase === 'play' && !d.free) t.charge -= costs[power]
  p.cool = 0.4
  p.stat++
  d.drops.push({ at, owner: n, power, age: 0 })
  note(d, n, msg)
  announce(s, event, focus ? p.profile.name + ' · ' + msg : '', focus)
}

function hop(s: State, f: Frog) {
  const d: Planet = s.data,
    a = d.tiles[f.to]
  if (a.cow || a.farm || a.tree || a.bridge) {
    anger(d, f.to, f.owner)
    delete a.cow
    delete a.milk
    delete a.farm
    delete a.tree
    delete a.bridge
    delete a.fire
    announce(s, 'grab')
  }
  f.hops--
  f.age = 0
  f.from = f.to
  const options = near(f.from)
  f.to =
    options.find((i) => d.tiles[i].cow) ??
    options.find((i) => d.tiles[i].farm) ??
    options[(d.tick + f.hops) % options.length]
}

// Each plan takes one step down the shortest open path. A bridge or a thaw
// changes the next plan for everyone, including villagers already on the ice.
const queue = new Uint8Array(216),
  first = new Int16Array(216)
function walkable(a: Tile) {
  return (a.land || a.bridge || a.ice) && !a.fire
}
// Settle simultaneous raids against the same store levels, before any
// tribe eats or builds. A raid cannot take another raid's proceeds.
function settle(s: State, d: Planet) {
  const due = d.tribes.filter((t) => t.grudge >= 0 && d.tick >= t.revenge)
  if (!due.length) return
  const shares = d.tribes.map((v, i) => {
    const count = due.filter((t) => t.grudge === i).length
    return count ? Math.min(6, Math.floor(v.food / count)) : 0
  })
  for (const t of due) {
    const n = d.tribes.indexOf(t),
      other = t.grudge
    const stolen = shares[other]
    d.tribes[other].food -= stolen
    t.food += stolen
    note(d, other, 'Raid! Lost ' + stolen + ' food')
    announce(
      s,
      'grab',
      s.players[n].profile.name +
        ' raided ' +
        s.players[other].profile.name +
        '!',
    )
  }
}

function work(s: State, n: number) {
  const d: Planet = s.data,
    t = d.tribes[n]
  t.cap = 0
  for (const a of d.tiles) if (a.house === n) t.cap += 8
  let build = t.cap <= t.pop + 4 && t.food >= 3
  const reserved = new Set<number>()
  for (const [k, p] of t.people.entries()) {
    const a = d.tiles[p.to]
    if (!walkable(a)) {
      p.to = t.home
      p.x = cells[t.home].x
      p.z = 0
    }
    if (p.job === 'farm' && a.farm === 3 && !a.fire) {
      t.food = Math.min(50, t.food + (d.arena === 0 ? 4 : 3) + (a.cow || 0) * 3)
      a.farm = 1
      if (a.milk && --a.milk === 0) {
        delete a.cow
        delete a.milk
      }
    }
    if (
      p.job === 'build' &&
      protectedTile(d, p.to) === -1 &&
      build &&
      a.land &&
      a.house == null &&
      !a.fire &&
      !a.farm &&
      !a.cow
    ) {
      delete a.tree
      a.house = n
      t.food -= 3
      t.cap += 8
      build = false
      announce(s, 'build')
    }
    const start = p.to
    first.fill(-1)
    first[start] = start
    queue[0] = start
    let length = 1
    for (let j = 0; j < length; j++) {
      for (const b of near(queue[j])) {
        if (first[b] !== -1 || !walkable(d.tiles[b]) || district(d, b) !== n)
          continue
        queue[length++] = b
        first[b] = j ? first[queue[j]] : b
      }
    }
    let target = queue[(d.tick / 30 + k * 7) % length]
    let priority = 0
    p.job = 'roam'
    if (k === 0 && t.grudge !== -1) {
      p.job = 'raid'
      const rival = d.tribes[t.grudge]
      for (let j = 0; j < length; j++) {
        const x = cells[rival.home].x
        if (
          Math.abs(delta(cells[queue[j]].x - x)) <
          Math.abs(delta(cells[target].x - x))
        )
          target = queue[j]
      }
      if (d.tick >= t.revenge) {
        t.grudge = -1
        t.revenge = 0
      }
    } else
      for (let j = 0; j < length; j++) {
        const i = queue[j],
          b = d.tiles[i]
        if (reserved.has(i)) continue
        const score =
          b.farm === 3
            ? 3 + (b.cow || 0)
            : build &&
                b.land &&
                !b.cow &&
                !b.farm &&
                b.house == null &&
                protectedTile(d, i) === -1
              ? b.tree
                ? 1
                : 2
              : 0
        if (score > priority) {
          priority = score
          target = i
          p.job = score >= 3 ? 'farm' : 'build'
        }
      }
    if (p.job === 'build') {
      build = false
      if (first[target] !== target) p.job = 'roam'
    }
    if (priority) reserved.add(target)
    p.to = first[target]
  }
  if (d.tick % 120 === 0) {
    t.food -= 1 + Math.floor(t.pop / 10)
    if (t.food < 0 || t.pop > t.cap) {
      t.pop = Math.max(3, t.pop - 1)
      t.food = Math.max(t.food, 0)
    } else if (t.food >= 5 && t.pop < t.cap) {
      t.food -= 5
      t.pop++
      if (t.people.length < 7 && t.people.length < t.pop) {
        t.people.push({ x: cells[t.home].x, z: 0, to: t.home, job: 'roam' })
      }
      announce(s, 'join')
    }
    t.people.length = Math.min(t.people.length, t.pop)
  }
  s.players[n].score = t.pop
}

function weather(s: State) {
  const sparks: number[] = []
  const d: Planet = s.data
  d.tiles.forEach((a, i) => {
    if (a.farm && a.farm < 3 && (a.wet || a.cow) && d.tick % 60 === 0) a.farm++
    if (a.wet && (a.wet -= 30) <= 0) delete a.wet
    if (a.ice && (a.ice -= 30) <= 0) delete a.ice
    if (a.fire) {
      a.fire -= 30
      if (a.fire === (d.arena === 2 ? 150 : 90)) sparks.push(...near(i))
      if (a.fire <= 0) {
        delete a.fire
        delete a.milk
        delete a.house
        delete a.cow
        delete a.tree
        delete a.farm
        delete a.bridge
        announce(s, 'burn')
      }
    }
  })
  // Ignite after the sweep so fire advances equally fast in every direction.
  for (const b of sparks) ignite(d, b, district(d, b))
}

function step(s: State, inputs: Record<string, Input>) {
  const d: Planet = s.data
  d.tick++
  for (let j = d.drops.length - 1; j >= 0; j--)
    if (++d.drops[j].age === 30) d.drops.splice(j, 1)
  for (let j = d.frogs.length - 1; j >= 0; j--) {
    const f = d.frogs[j]
    if (++f.age === 30) hop(s, f)
    if (!f.hops) d.frogs.splice(j, 1)
  }
  s.players.forEach((p, n) => {
    const i = inputs[p.id] || idle(),
      t = d.tribes[n]
    if (d.tick % 90 === 0) t.charge = Math.min(6, t.charge + 1)
    const m = Math.max(1, Math.hypot(i.x, i.z))
    p.vx = (i.x * speed) / m
    p.vz = (i.z * speed) / m
    if (i.x || i.z) {
      p.angle = Math.atan2(-i.x, -i.z)
      t.lesson |= 4
    }
    p.x = wrap(p.x + dt * p.vx)
    p.z = clamp(p.z + dt * p.vz, -10, 10)
    if (i.jump) {
      Object.assign(p, body(cells[t.home].x, 0, 2.5))
      t.lesson |= 16
      announce(s, 'dash')
    }
    if (i.special) {
      t.power = (t.power + 1) % powers.length
      t.lesson |= 2
      announce(s, 'click')
    }
    if (!i.action) return
    const at = index(p)
    if ((s.phase === 'warm' || d.free) && at === shrine(t) && !p.bot) {
      t.vote = !t.vote
      announce(
        s,
        'vote',
        p.profile.name +
          (t.vote
            ? d.free
              ? ' voted to finish'
              : ' voted for free play'
            : ' withdrew a vote'),
      )
    } else if (p.cool < 0.0001) cast(s, n, at)
  })
  if (d.free && majority(s)) {
    s.winner = ''
    s.phase = 'results'
    s.time = 0
    for (const p of s.players) p.vote = ''
    announce(s, 'win', 'A world well tended')
    return
  }
  if (d.tick % 30 === 0) {
    weather(s)
    settle(s, d)
    d.tribes.forEach((_, n) => work(s, n))
  }
  const steps = 30 - (d.tick % 30)
  for (const t of d.tribes)
    for (const p of t.people) {
      const goal = cells[p.to]
      p.x =
        (Math.round(wrap(p.x + delta(goal.x - p.x) / steps) * 1000) % 60000) /
        1000
      p.z = Math.round((p.z + (goal.z - p.z) / steps) * 1000) / 1000
    }
  if (s.phase === 'play' && d.tick % 2000 === 0) {
    if (d.free) {
      d.arena = (d.arena + 1) % 3
      announce(s, 'wave', arenas[d.arena])
    } else {
      const best = Math.max(...s.players.map((p) => p.score))
      const leaders = s.players.filter((p) => p.score === best)
      finishRound(
        s,
        leaders.length === 1 ? leaders[0].id : 'tie',
        leaders.length === 1
          ? leaders[0].profile.name + ' leads with ' + best
          : 'Tribes tied at ' + best,
      )
    }
  }
}

const bot: Rules['bot'] = (s, p, n) => {
  const i = idle()
  if (s.phase !== 'warm' && s.phase !== 'play') return i
  const d: Planet = s.data,
    t = d.tribes[n]
  if (!t.charge || p.cool > 0.0001) return i
  const home = t.home,
    center = home - 24
  let at = center,
    power = 0
  // Occasionally tour the coast. A human can use the lull to pull ahead
  // or light an unguarded forest. Everyone follows the same policy.
  let rival = d.tribes[(n + 1) % d.tribes.length]
  for (const other of d.tribes)
    if (other !== t && other.pop > rival.pop) rival = other
  const leading = t.pop > rival.pop + 3
  const initiative = (n + Math.floor((s.frame - d.tick) / 7)) % d.tribes.length
  const tour = (d.tick + initiative * 229 + (s.frame - d.tick) * 17) % 660
  if (tour >= 420 || (leading && tour >= 330)) {
    i.x = 0.45 * Math.cos(((tour - 420) * Math.PI) / 120)
    i.z = 0.45 * Math.sin(((tour - 420) * Math.PI) / 120)
    return i
  }
  const jobs = [home, near(home)[0], center]
  const fire = jobs.find((j) => d.tiles[j].fire)
  const blank = jobs.find((j) => !d.tiles[j].farm && d.tiles[j].house == null)
  if (fire != null) at = fire
  else if (blank != null) {
    power = 1
    at = blank
  } else if (!d.tiles[home - 72].bridge && t.charge >= 2) {
    power = 3
    at = home - 72
  } else if ((d.tiles[home].wet ?? 0) < 60) at = home
  else if (
    !leading &&
    t.food < 5 &&
    d.tiles[home - 72].bridge &&
    !d.tiles[home - 96].wet
  )
    at = home - 96
  else if (
    s.phase === 'play' &&
    !d.free &&
    d.tick > 900 &&
    Math.floor((d.tick + initiative * 301) / 480) % 4 === 1 &&
    t.charge >= 3
  ) {
    power = t.charge >= 5 ? 5 : 4
    if (leading) return i
    at = rival.home - 24
  } else if (t.charge >= 4 && !d.tiles[home].cow) {
    power = 2
    at = home
  } else return i
  const x = delta(cells[at].x - p.x),
    z = cells[at].z - p.z
  const m = Math.max(0.4, Math.hypot(x, z))
  if (t.power !== power) i.special = d.tick % 6 === 0
  else if (index(p) === at) {
    i.action = true
    return i
  }
  i.x = x / m
  i.z = z / m
  return i
}

export const rules: Rules = {
  rounds: 9,
  coop: false,
  total: true,
  twists: [
    'Double rain',
    'Buffalo twins',
    'Wild growth',
    'Chain lightning',
    'Long bridges',
    'Frog parade',
  ],
  pictures: ['🌧️', '🐃', '🌱', '⚡', '🌉', '🐸'],
  start(s) {
    const warm = s.phase === 'warm'
    if (warm || s.round <= 1 || !s.data.tribes) {
      const free = !warm && s.data.tribes && (s.data.free || majority(s))
      s.data = createPlanet(s, !!free)
    }
    s.data.arena = warm ? 0 : Math.floor((s.round - 1) / 3)
    s.time = warm ? 25 : 2000 * dt
  },
  step,
  bot,
}
