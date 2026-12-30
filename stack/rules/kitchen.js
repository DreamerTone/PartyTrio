// The whole kitchen is one plain object, so any moment can be saved and played
// again. One step is 1/240 second. A null input lets a helper cook instead.
function newKitchen(seed = 0x42554e, people = [true, false, false], ease = 0) {
  const s = {
    tick: 0, seed, people: [...people], events: [], winner: -1, ease,
    day: 1, clock: 0, coins: 0, served: 0, angry: 0, seated: 0, nextGuest: 2 * second,
    cooks: [340, 230, 410].map((x, id) => newCook(id, x, people[id])),
    foods: Array.from({ length: 48 }, newFood),
    plates: [...stage.racks.map(x => newPlate(x)), newPlate(0, 'locked')],
    grill: [0, 1, 2, 3].map(i => ({ x: stage.grill[i] ?? 0, y: stage.floor, kind: 0, ticks: 0 })),
    guests: stage.seats.map(newGuest), menu: Array(6).fill(0),
    line: { kinds: Array(16).fill(0), next: 0, last: 0, travel: 0 },
    bird: { x: stage.bird, facing: -1, chew: 0 }, tortoise: newTortoise(),
    gear: Array.from({ length: 10 }, newGear), gifts: Array.from({ length: 3 }, newGift), choosing: 0, since: 0,
    wind: 0, gust: { wait: 9 * second, left: 0, power: 0 },
    brains: [0, 1, 2].map(newHelper)
  }
  writeMenu(s)
  // The line is already full of food when the shop opens.
  moveLine(s, 380)
  return s
}

const dayLength = day => (90 + 10 * Math.min(5, day)) * second

function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}

function emit(s, type, x, y, value = 0, id = -1) {
  s.events.push({ type, x, y, value, id })
}

function setPerson(s, id, active) {
  if (s.people[id] === active) return
  s.people[id] = active
  s.cooks[id].marker = active ? 960 : 0
  if (!active) s.brains[id] = newHelper(id)
}

function stepKitchen(s, inputs) {
  s.events.length = 0
  if (s.winner >= 0) return s.events
  s.tick++
  if (!s.choosing) s.clock++
  blow(s)
  moveLine(s, stage.line.speed * (s.tortoise.at === 'hungry' ? 1.7 : 1) * dt)
  for (const c of s.cooks) if (!inputs[c.id]) helperButtons(s, c, s.brains[c.id])
  for (const c of s.cooks) stepCook(s, c, inputs[c.id] || s.brains[c.id].input)
  for (const p of s.plates) {
    if (p.at === 'rest') {
      p.push = 0
      stepPlate(s, p, 0)
    } else if (p.at === 'away' && s.tick >= p.since) {
      const home = homeFor(s, p)
      if (home) {
        Object.assign(p, { at: 'rest', x: home.homeX, y: home.homeY })
        emit(s, 'clean', p.x, p.y)
      }
    }
  }
  stepFoods(s)
  stepGrill(s)
  stepBird(s)
  stepGuests(s)
  stepTortoise(s)
  stepGear(s)
  stepGifts(s)
  return s.events
}

// Its own home when that's free, otherwise somebody else's.
function homeFor(s, plate) {
  const free = h => h.at !== 'locked' && !s.plates.some(p => p !== plate && p.at === 'rest' && p.y === h.homeY && Math.abs(p.x - h.homeX) < 54)
  const home = free(plate) ? plate : s.plates.find(free)
  if (home || s.tick - plate.since < 2 * second) return home
  // A plate put down between the racks can block both indefinitely.
  // Return the clean one beside it, clear of the stove and the queue.
  const [left, right] = stage.racks
  for (const p of s.plates) {
    if (p.at !== 'rest' || p.y !== stage.floor || p.x < left || p.x > right) continue
    const x = Math.round(p.x) + (p.x < (left + right) / 2 ? 55 : -55)
    const beside = { homeX: x, homeY: stage.floor }
    if (!free(beside)) continue
    if (s.grill.some(g => g.y === stage.floor && Math.abs(x - g.x) < 50)) continue
    if (s.gear.some(g => g.y === stage.floor && [SPRING, PICKS].includes(g.kind) && Math.abs(x - g.x) < gearHalf[g.kind] + 26)) continue
    return beside
  }
}

// Every second day it's windy, every third day it storms.
function blow(s) {
  const g = s.gust, power = s.day % 3 === 0 ? 150 : s.day % 3 === 2 ? 80 : 0
  if (g.left) {
    const t = --g.left / (2.5 * second)
    s.wind = g.power * Math.sin(Math.PI * t)
  } else {
    s.wind = 0
    if (!power || s.choosing || --g.wait > 0) return
    g.wait = Math.round((7 + 7 * random(s)) * second)
    g.left = Math.round(2.5 * second)
    g.power = power * (random(s) < .75 ? -1 : 1)
    emit(s, 'gust', 320, 100, g.power)
  }
}

const lineX = (s, n) => stage.line.from + s.line.travel - n * stage.line.gap
function moveLine(s, distance) {
  const l = s.line
  l.travel += distance
  while (l.next * stage.line.gap < l.travel) l.kinds[l.next++ % 16] = nextOnLine(s)
  while (l.last < l.next && lineX(s, l.last) > stage.line.to) l.last++
}

// Mostly what the guests are waiting for and nobody has brought in yet.
function nextOnLine(s) {
  if (s.tortoise.at === 'stop' || s.tortoise.at === 'hungry') return [HEEL, CROWN, RING, HASH, TOMATO, HEEL][Math.floor(random(s) * 6)]
  const wanted = []
  for (const g of s.guests) if (g.at === 'wait') {
    let done = 0
    for (const p of s.plates) if (usable(p) && p.count > done && fitsOrder(p, g)) done = p.count
    for (let i = done; i < Math.min(g.size, done + 4); i++) wanted.push(rawOf(g.order[i]))
  }
  const have = kind => {
    const i = wanted.indexOf(kind)
    if (i >= 0) wanted.splice(i, 1)
  }
  for (const f of s.foods) if (f.kind && !isBurnt(f.kind)) have(rawOf(f.kind))
  for (const g of s.grill) if (g.kind && !isBurnt(g.kind)) have(rawOf(g.kind))
  for (let n = Math.max(s.line.last, s.line.next - 7); n < s.line.next; n++) have(s.line.kinds[n % 16])
  // Orders with no free plate can keep the last bun out of the first
  // two choices indefinitely. Break a standstill with a usable layer.
  if (wanted.length && s.cooks.every(c => c.idle > 2)) {
    for (const { p, g } of plan(s)) {
      const next = rawOf(g.order[p.count])
      if (p.count < g.size && wanted.includes(next)) return next
    }
  }
  if (wanted.length && random(s) < .74) return wanted[Math.floor(random(s) * Math.min(2, wanted.length))]
  const any = [HEEL, RAW, CROWN, ...s.menu.filter(Boolean).map(rawOf)]
  return any[Math.floor(random(s) * any.length)]
}

// A little bird picks up whatever stays on the floor.
function stepBird(s) {
  const bird = s.bird
  if (bird.chew) return void bird.chew--
  let old = null
  for (const f of s.foods) if (f.at === 'floor' && f.y === stage.floor && s.tick - f.since > 2.4 * second && (!old || f.since < old.since)) old = f
  const goal = old ? old.x : stage.bird
  if (Math.abs(goal - bird.x) > 2) {
    bird.facing = Math.sign(goal - bird.x)
    bird.x += bird.facing * 92 * dt
  } else if (old) {
    bird.chew = second / 2
    emit(s, 'gulp', old.x, old.y, old.kind)
    clearFood(old)
  }
}
