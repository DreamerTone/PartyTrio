// Every morning three presents float down. The cooks keep one and put it where they like.
const GRILL = 1, SPRING = 2, PICKS = 3, NET = 4, BABY = 5, PLATES = 6, HEART = 7
const gearHalf = [0, 24, 21, 14, 39, 27, 26, 0], gearMost = [0, 4, 2, 1, 2, 1, 1, 9]
const springHeight = 14, netHeight = 46, openFloor = [158, 424]
const newGear = () => ({ kind: 0, x: 0, y: 0, load: -1, wait: 0, bend: 0 })
const newGift = () => ({ kind: 0, x: 0, y: 0 })

function bringGifts(s) {
  const have = kind => kind === GRILL ? s.grill.filter(g => g.x).length : kind === PLATES ? s.plates.filter(p => p.at !== 'locked').length - 2 : s.gear.filter(g => g.kind === kind).length
  const left = [GRILL, SPRING, PICKS, NET, BABY, PLATES].filter(kind => have(kind) < gearMost[kind] && spotFor(s, kind, 250))
  // Whoever lost a heart can also get one back instead.
  if (s.angry) left.splice(Math.floor(random(s) * Math.min(3, left.length + 1)), 0, HEART)
  s.gifts.forEach((g, i) => {
    const kind = left.splice(s.angry && i === 0 ? left.indexOf(HEART) : Math.floor(random(s) * left.length), 1)[0] ?? 0
    Object.assign(g, { kind, x: 250 + 80 * i, y: -40 - 24 * i })
  })
  s.choosing = s.gifts.some(g => g.kind) ? 1 : 2
  s.since = s.tick
}

function stepGifts(s) {
  if (!s.choosing) return
  for (const g of s.gifts) if (g.kind) {
    if (s.choosing === 1) g.y = Math.min(200, g.y + 95 * dt)
    else if ((g.y -= 70 * dt) < -60) g.kind = 0
  }
  // Nobody there to choose or to put it down? Then it settles by itself.
  if (s.tick - s.since > 22 * second) {
    if (s.choosing === 1) {
      const g = s.gifts.find(g => g.kind)
      settleDown(s, g.kind)
      g.kind = 0
      s.choosing = 2
      s.since = s.tick
    }
    for (const c of s.cooks) if (c.gear) {
      settleDown(s, c.gear)
      c.gear = 0
    }
  }
  if (s.choosing === 2 && !s.cooks.some(c => c.gear)) openShop(s)
}

function settleDown(s, kind) {
  if (kind === HEART) return heal(s, 320, stage.floor)
  const at = spotFor(s, kind, 250)
  if (at) setGear(s, kind, at.x, at.y)
}

function heal(s, x, y, id = -1) {
  s.angry = Math.max(0, s.angry - 1)
  emit(s, 'heal', x, y, s.angry, id)
}

function openShop(s) {
  for (const g of s.gifts) g.kind = 0
  s.choosing = s.clock = s.seated = 0
  s.nextGuest = s.tick + 2 * second
  writeMenu(s)
  emit(s, 'open', 320, 0, s.day)
}

// Things may stand on the floor or in the loft, but never inside each other.
// Nets hang above everything, and the baby tortoise walks around anyway.
function fits(s, kind, x, y) {
  const w = gearHalf[kind], floor = y === stage.floor, loft = stage.lofts.find(l => l.y === y)
  const [left, right] = floor ? openFloor : loft ? loft.x : [0, 0]
  if (kind === NET) return floor && x - w >= left - 6 && x + w <= right + 24 && !s.gear.some(g => g.kind === NET && Math.abs(g.x - x) < 2 * w)
  if (x - w < left || x + w > right) return false
  if (kind === BABY) return floor
  const clear = (at, half) => Math.abs(at - x) >= w + half - 2
  return s.grill.every(g => !g.x || g.y !== y || clear(g.x, gearHalf[GRILL])) &&
    s.plates.every(p => p.at === 'locked' || p.homeY !== y || clear(p.homeX, gearHalf[PLATES])) &&
    s.gear.every(g => !g.kind || g.kind === NET || g.kind === BABY || g.y !== y || clear(g.x, gearHalf[g.kind]))
}

// The closest free spot, first on this floor, then on the other one.
function nearSpot(s, kind, x, y, far) {
  x = Math.round(x / 4) * 4
  for (let d = 0; d <= far; d += 4) for (const side of [1, -1]) if (fits(s, kind, x + d * side, y)) return x + d * side
  return null
}

function spotFor(s, kind, x) {
  for (const y of [stage.floor, ...stage.lofts.map(l => l.y)]) {
    const at = nearSpot(s, kind, x, y, 320)
    if (at !== null) return { x: at, y }
  }
  return null
}

function setGear(s, kind, x, y) {
  emit(s, 'set', x, y, kind)
  if (kind === GRILL) return void Object.assign(s.grill.find(g => !g.x), { x, y, kind: 0, ticks: 0 })
  if (kind === PLATES) return void Object.assign(s.plates.find(p => p.at === 'locked'), { at: 'rest', x, y, homeX: x, homeY: y })
  Object.assign(s.gear.find(g => !g.kind), { kind, x, y, load: -1, wait: 0, bend: 0 })
}

// Bouncy for cooks and for food, so a dropped layer gets a second chance.
const springAt = (s, x, from, to) => s.gear.find(g => g.kind === SPRING && from <= g.y - springHeight && to >= g.y - springHeight && Math.abs(g.x - x) < 23)
const netAt = (s, x, from, to) => s.gear.find(g => g.kind === NET && from <= g.y - netHeight && to >= g.y - netHeight && Math.abs(g.x - x) < 36)

function stepGear(s) {
  for (const g of s.gear) {
    if (g.bend) g.bend--
    if (g.wait) g.wait--
    if (g.kind === BABY) stepBaby(s, g)
  }
}

// The tortoise's child. Slow, but nothing wobbles on its back, and it knows who
// ordered what.
function stepBaby(s, g) {
  const p = s.plates[g.load]
  if (p && p.at === 'rest') {
    const guest = s.guests.find(o => o.at === 'wait' && p.count === o.size && fitsOrder(p, o))
    const goal = guest ? guest.x : s.tortoise.at === 'hungry' ? stage.tray : p.x
    if (Math.abs(goal - g.x) > 1) g.x += Math.sign(goal - g.x) * 34 * dt
    p.x = g.x
    return
  }
  g.load = s.plates.findIndex(p => p.at === 'rest' && p.count && p.y === g.y && Math.abs(p.x - g.x) < 20)
  const home = 352
  if (g.load < 0 && Math.abs(home - g.x) > 2) g.x += Math.sign(home - g.x) * 26 * dt
}
