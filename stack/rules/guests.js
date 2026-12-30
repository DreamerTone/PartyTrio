// A guest shows a picture of his burger and waits for exactly that one.
// Each kind has his own way: some are patient and hungry, some are neither.
const manners = [
  { name: 'lizard', size: 0, calm: 1 }, { name: 'armadillo', size: 0, calm: 1.3 }, { name: 'vulture', size: 2, calm: 1.25 },
  { name: 'rabbit', size: -1, calm: .72 }, { name: 'snake', size: 1, calm: 1 }, { name: 'owl', size: -1, calm: .85 }
]
// Every day brings somebody new, until all six have been here.
const visits = [0, 1, 5, 4, 3, 2]
const newGuest = x => ({ x, kind: 0, at: 'gone', order: Array(most).fill(0), size: 0, left: 0, patience: 1, since: 0, no: 0 })

const arrivals = [CHEESE, LETTUCE, TOMATO, BACON, PICKLE, ONION, EGG, MUSHROOM, RING, AVOCADO, PINEAPPLE, HASH, CHILI]
// The two newest foods and some old friends, never more than six.
function writeMenu(s) {
  // After the last new guest, save one new filling for each day through eight.
  const known = arrivals.slice(0, Math.min(2 * s.day, s.day + 5)), menu = known.splice(-2)
  while (menu.length < 6 && known.length) menu.push(known.splice(Math.floor(random(s) * known.length), 1)[0])
  s.menu.forEach((_, i) => s.menu[i] = menu[i] ?? 0)
}

function writeOrder(s, size) {
  const inside = size - 2, order = [HEEL, ...Array(inside).fill(0), CROWN]
  const hot = [PATTY, ...s.menu.filter(recipeOf)], cold = s.menu.filter(kind => kind && !recipeOf(kind))
  for (let i = Math.max(1, Math.round(inside / 3.2)), first = true; i > 0; i--, first = false) {
    let at
    do at = 1 + Math.floor(random(s) * inside); while (order[at])
    order[at] = first ? PATTY : hot[Math.floor(random(s) * hot.length)]
  }
  for (let i = 1; i <= inside; i++) while (!order[i] || order[i] === order[i - 1]) order[i] = cold[Math.floor(random(s) * cold.length)]
  return order
}

function seatGuest(s, g) {
  const n = s.seated++
  const known = Math.min(visits.length, s.day + 1)
  g.kind = s.day > 1 && !n && known > s.day ? visits[known - 1] : visits[Math.floor(random(s) * known)]
  const { size, calm } = manners[g.kind]
  g.size = s.day === 1 ? [3, 4, 4, 5, 5, 6][Math.min(5, n)] : clamp(3 + s.day + size + Math.floor(random(s) * 2), 4, 12)
  g.order.fill(0)
  writeOrder(s, g.size).forEach((kind, i) => g.order[i] = kind)
  g.patience = g.left = Math.round((30 + g.size * 6.5) * calm * Math.max(.7, 1.05 - .05 * s.day) * second)
  g.at = 'wait'
  g.since = s.tick
  emit(s, 'order', g.x, stage.floor, g.size, s.guests.indexOf(g))
}

// Is this burger right so far?
function fitsOrder(p, g) {
  if (p.count > g.size) return false
  for (let i = 0; i < p.count; i++) if (p.kinds[i] !== g.order[i]) return false
  return true
}

function stepGuests(s) {
  const waiting = s.guests.filter(g => g.at === 'wait').length
  const seats = s.seated < (s.day === 1 ? 2 : 1) ? 1 : s.day < 3 ? 2 : 3
  if (!s.choosing && s.clock < dayLength(s.day) && s.tick >= s.nextGuest && waiting < seats) {
    const free = s.guests.filter(g => g.at === 'gone')
    if (free.length) {
      seatGuest(s, free[Math.floor(random(s) * free.length)])
      s.nextGuest = s.tick + (waiting ? 7 : 3) * second
    }
  }
  s.guests.forEach((g, id) => {
    if (g.no) g.no--
    if (g.at === 'wait') waitFor(s, g, id)
    else if (g.at !== 'gone' && s.tick >= g.since) g.at = 'gone'
  })
}

function waitFor(s, g, id) {
  if (--g.left <= 0) {
    g.at = 'storm'
    g.since = s.tick + 2 * second
    s.angry++
    emit(s, 'storm', g.x, stage.floor, s.angry, id)
    if (s.angry >= 3) s.winner = 3
    return
  }
  for (const p of s.plates) {
    if (!usable(p) || !p.count || Math.abs(p.x - g.x) > 27 || p.y < stage.floor - 110) continue
    if (p.count === g.size && fitsOrder(p, g)) return serve(s, g, p, id)
    if (p.count < g.size || g.no || Math.abs(p.push) > 20) continue
    g.no = 2 * second
    emit(s, 'no', g.x, stage.floor, 0, id)
  }
}

function serve(s, g, p, id) {
  let crooked = 0
  for (let i = 0; i < p.count; i++) crooked += Math.abs(p.offs[i]) / p.count
  const coins = g.size + (crooked < 2 ? 3 : crooked < 6 ? 1 : 0) + (g.left > g.patience * .5 ? 2 : 0)
  const c = s.cooks.find(c => c.plate >= 0 && s.plates[c.plate] === p)
  if (c) c.plate = -1
  s.coins += coins
  s.served++
  emit(s, 'served', g.x, stage.floor, coins, id)
  emptyPlate(p)
  p.at = 'away'
  p.since = s.tick + 2 * second
  g.at = 'eat'
  g.since = s.tick + Math.round(2.4 * second)
}
