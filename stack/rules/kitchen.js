// The whole kitchen is one plain object, so any moment can be saved and played
// again. One step is 1/240 second. Every player sends one whole number per step.
function newKitchen(seed = 0x42554e, people = [true, false, false], ease = 0) {
  const s = {
    tick: 0, seed, people: [...people], events: [], winner: -1, ease,
    day: 1, clock: 0, coins: 0, served: 0, angry: 0, streak: 0, seated: 0, nextGuest: 1.5 * second,
    cooks: [0, 1, 2].map(newCook), foods: Array.from({ length: 24 }, newFood), plates: [0, 1, 2].map(newPlate),
    grill: [0, 1, 2].map(newPlace), warm: [0, 1, 2].map(newWarm), guests: [0, 1, 2].map(newGuest),
    tray: Array(10).fill(0), fresh: Array(10).fill(0),
    bird: { at: 'away', seat: 0, since: 0, wait: 12 * second }, tortoise: newTortoise(),
    gear: Array(8).fill(0), gifts: Array.from({ length: 3 }, newGift), choosing: 0, since: 0,
    wind: 0, gust: { wait: 9 * second, left: 0, power: 0 }
  }
  fillTrays(s)
  return s
}

const dayLength = () => 120 * second
function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}

function emit(s, type, x, y, value = 0, id = -1, by = -1) {
  s.events.push({ type, x, y, value, id, by })
}

function setPerson(s, id, active) {
  if (s.people[id] === active) return
  s.people[id] = active
  s.cooks[id] = newCook(id)
  s.cooks[id].marker = active ? 960 : 0
  if (active) {
    const free = s.guests.findIndex((g, i) => g.at === 'wait' &&
      !s.cooks.some(c => c.id !== id && s.people[c.id] && c.seat === i))
    if (free >= 0) s.cooks[id].seat = free
  }
}

function stepKitchen(s, hands) {
  s.events.length = 0
  if (s.winner >= 0) return s.events
  s.tick++
  // The sun follows the guests: it goes down while the last ones eat.
  if (!s.choosing) {
    const waiting = s.guests.filter(g => g.at === 'wait').length
    s.clock = Math.min(s.clock + 1.7, dayLength() * (s.tortoise.at === 'walk' ? (s.seated - waiting * .6) / quota(s) : 1))
  }
  blow(s)
  for (const c of s.cooks) {
    if (c.marker) c.marker--
    if (hands[c.id]) useHand(s, c, hands[c.id])
  }
  stepFoods(s)
  stepGrill(s)
  s.plates.forEach((p, i) => { if (s.guests[i].at === 'wait') stepTower(s, p, i) })
  stepGuests(s)
  for (const c of s.cooks) nextSeat(s, c)
  // The baby tortoise snaps up what doesn't belong there.
  if (s.gear[BABY]) s.plates.forEach((p, i) => {
    if (p.wrong < 0 || s.tick - p.since < second) return
    const { kind } = removeTop(p)
    p.since = s.tick
    emit(s, 'gulp', p.x, towerTop(p).y, kind, i)
  })
  stepBird(s)
  stepTortoise(s)
  stepGifts(s)
  return s.events
}

// Every third day it storms, the day before that it's windy.
function blow(s) {
  const g = s.gust, power = s.day % 3 === 0 ? 150 : s.day % 3 === 2 ? 80 : 0
  if (g.left) {
    s.wind = g.power * Math.sin(Math.PI * --g.left / (2.5 * second))
    return
  }
  s.wind = 0
  if (!power || s.choosing || --g.wait > 0) return
  g.wait = Math.round((7 + 7 * random(s)) * second)
  g.left = Math.round(2.5 * second)
  g.power = power * (random(s) < .75 ? -1 : 1)
  emit(s, 'gust', 320, 100, g.power)
}

// From the second day on a bird comes for the top piece of a burger nobody is
// looking after. One tap and it's gone.
function stepBird(s) {
  const b = s.bird, go = at => {
    b.at = at
    b.since = s.tick
  }
  const age = s.tick - b.since, p = s.plates[b.seat]
  if (b.at === 'away') {
    if (s.day < 2 || s.choosing || s.tortoise.at !== 'walk' || --b.wait > 0) return
    b.wait = second
    const rich = [0, 1, 2].filter(i => s.guests[i].at === 'wait' && s.plates[i].count > 2)
    if (!rich.length) return
    b.seat = rich[Math.floor(random(s) * rich.length)]
    go('come')
    return emit(s, 'bird', s.plates[b.seat].x, stage.floor, b.seat)
  }
  const gone = s.guests[b.seat].at !== 'wait' || p.count < 2
  if (gone || (b.at === 'peck' && age > 2.6 * second)) {
    if (!gone) emit(s, 'steal', p.x, towerTop(p).y, removeTop(p).kind, b.seat)
    b.wait = Math.round((16 + 12 * random(s)) * second)
    return go('away')
  }
  if (b.at === 'come' && age > second) go('peck')
}
function shoo(s, by) {
  const b = s.bird
  if (b.at === 'away') return
  b.at = 'away'
  b.since = s.tick
  b.wait = Math.round((16 + 12 * random(s)) * second)
  s.coins++
  emit(s, 'shoo', s.plates[b.seat].x, stage.floor, 1, b.seat, by)
}
