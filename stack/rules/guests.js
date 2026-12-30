// A guest shows a picture of his burger and waits for exactly that one.
// Each kind has his own way.
const manners = [
  { name: 'lizard', size: 0, calm: 1 },
  { name: 'armadillo', size: 1, calm: 1.35 },
  { name: 'vulture', size: 0, calm: 1.1, black: true },   // wants one piece burnt black
  { name: 'rabbit', size: -1, calm: .72, tip: 2 },        // no patience, but pays double when it's quick
  { name: 'snake', size: 0, calm: 1.1, hides: true },     // hides the picture after a moment
  { name: 'owl', size: -1, calm: 1.2, neat: true }        // only takes what lies straight
]
// Every day brings somebody new, until all six have been here.
const visits = [0, 1, 3, 2, 4, 5]
const newGuest = i => ({ x: stage.seats[i].guest, kind: 0, at: 'gone', order: Array(most).fill(0), size: 0, left: 0, patience: 1, since: 0, seen: 0, no: 0, peek: 0 })

const arrivals = [CHEESE, LETTUCE, TOMATO, BACON, PICKLE, ONION, EGG, MUSHROOM, RING, AVOCADO, PINEAPPLE, CHILI]
// Two new foods a day. Ten trays are the most, so later on the oldest ones take
// turns, and whoever comes in gets the place of the one who leaves.
function fillTrays(s) {
  const known = arrivals.slice(0, 2 * s.day), menu = []
  for (let i = known.length - 1; i >= 0 && menu.length < 2; i--) menu.push(known[i])
  for (const kind of [CHEESE, LETTUCE, BACON, EGG, TOMATO, PICKLE, ONION]) if (known.includes(kind) && !menu.includes(kind) && menu.length < 6) menu.push(kind)
  const rest = known.filter(kind => !menu.includes(kind))
  while (menu.length < 8 && rest.length) menu.push(rest.splice(Math.floor(random(s) * rest.length), 1)[0])
  const old = [...s.tray], hot = menu.filter(recipeOf).sort((a, b) => a - b), cold = menu.filter(kind => !recipeOf(kind)).sort((a, b) => arrivals.indexOf(a) - arrivals.indexOf(b))
  const row = [RAW, ...hot.map(kind => recipeOf(kind)[0]), ...cold, CROWN]
  // Same number of trays as yesterday: everything that stays keeps its place.
  if (row.length === old.filter(Boolean).length) {
    const fresh = row.filter(kind => !old.includes(kind))
    row.forEach((_, i) => row[i] = 0)
    old.forEach((kind, i) => { if (kind) row[i] = kind === CROWN || [RAW, ...hot.map(k => recipeOf(k)[0]), ...cold].includes(kind) ? kind : fresh.shift() })
  }
  s.tray.forEach((_, i) => s.tray[i] = row[i] ?? 0)
  s.fresh.forEach((_, i) => s.fresh[i] = s.tray[i] && s.day > 1 && !old.includes(s.tray[i]) ? 1 : 0)
}

function writeOrder(s, size, black) {
  const inside = size - 2, order = [HEEL, ...Array(inside).fill(0), CROWN]
  const hot = [PATTY], cold = []
  for (const kind of s.tray) if (kind && kind !== CROWN && kind !== RAW) isRaw(kind) ? hot.push(recipeOf(kind)[1]) : cold.push(kind)
  for (let i = Math.max(1, Math.round(inside / 3)), first = true; i > 0; i--, first = false) {
    let at
    do at = 1 + Math.floor(random(s) * inside); while (order[at])
    order[at] = first ? black ? BURNT : PATTY : hot[Math.floor(random(s) * hot.length)]
  }
  for (let i = 1; i <= inside; i++) while (!order[i] || (order[i] === order[i - 1] && cold.length > 1)) order[i] = cold[Math.floor(random(s) * cold.length)]
  return order
}

const quota = s => Math.round((5 + Math.min(6, s.day - 1)) * (.5 + .5 * persons(s)))
const persons = s => Math.max(1, s.people.filter(Boolean).length)

function seatGuest(s, i) {
  const g = s.guests[i], n = s.seated++, known = Math.min(visits.length, s.day)
  // The new kind comes first on his day.
  g.kind = !n ? visits[known - 1] : visits[Math.floor(random(s) * known)]
  const { size, calm, black, hides } = manners[g.kind]
  g.size = s.day === 1 ? [3, 4, 4, 5, 5][Math.min(4, n)] : clamp(3 + Math.ceil(s.day * .8) + size + Math.floor(random(s) * 2), 4, 12)
  g.order.fill(0)
  writeOrder(s, g.size, black).forEach((kind, k) => g.order[k] = kind)
  const day = s.day === 1 ? 1.35 : Math.max(.4, 1.14 - .08 * s.day)
  g.patience = g.left = Math.round((20 + g.size * 6) * calm * day * (1 + .3 * s.ease) * (s.gear[DRUM] ? 1.2 : 1) * second)
  Object.assign(g, { at: 'wait', since: s.tick, seen: s.tick, no: 0, peek: hides ? 7 * second : 0 })
  const p = s.plates[i]
  emptyPlate(p)
  p.kinds[0] = HEEL
  p.marks[0] = p.count = 1
  // With a bigger pile of plates the first cold piece is already on it.
  if (s.gear[PLATES] && g.order[1] && !recipeOf(g.order[1])) p.kinds[p.count++] = g.order[1]
  emit(s, 'order', g.x, stage.floor, g.size, i)
}

function shakeHead(s, g, i) {
  g.no = 1.1 * second
  emit(s, 'no', g.x, stage.floor, 0, i)
}

function stepGuests(s) {
  // On the first morning give every occupied seat its own first order.
  if (s.day === 1 && !s.seated && s.tick >= s.nextGuest && persons(s) > 1) {
    for (const c of s.cooks) if (s.people[c.id]) {
      c.seat = c.id
      seatGuest(s, c.seat)
    }
    s.nextGuest = s.tick + 2 * second
  }
  const waiting = s.guests.filter(g => g.at === 'wait').length
  const seats = Math.max(persons(s), s.day === 1 && s.seated < 3 ? 1 : s.day < 3 ? 2 : 3)
  if (!s.choosing && s.tortoise.at === 'walk' && s.seated < quota(s) && s.tick >= s.nextGuest && waiting < seats) {
    const free = s.guests.map((g, i) => i).filter(i => s.guests[i].at === 'gone')
    if (free.length) {
      const i = !s.seated && s.day === 1 ? 0 : free[Math.floor(random(s) * free.length)]
      seatGuest(s, i)
      // A late arrival can share a guest until another order opens up.
      const spare = s.cooks.find(c => s.people[c.id] && !c.busy &&
        s.cooks.some(o => o.id < c.id && s.people[o.id] && c.seat === o.seat))
      if (spare) spare.seat = i
      s.nextGuest = s.tick + Math.round((waiting ? Math.max(3.5, 7.5 - .4 * s.day) : 1.6) * second)
    }
  }
  s.guests.forEach((g, i) => {
    if (g.no) g.no--
    if (g.peek) g.peek--
    if (g.at === 'wait') return waitFor(s, g, s.plates[i], i)
    if (g.at === 'eat' && s.tick === s.plates[i].since + Math.round(1.1 * second)) emptyPlate(s.plates[i])
    if (g.at !== 'gone' && s.tick >= g.since) {
      g.at = 'gone'
      s.nextGuest = Math.max(s.nextGuest, s.tick + Math.round(.8 * second))
    }
  })
}

function waitFor(s, g, p, i) {
  if (p.count === g.size && p.wrong < 0) return serve(s, g, p, i)
  if (--g.left > 0) return
  g.at = 'storm'
  g.since = s.tick + 2 * second
  s.angry++
  s.streak = 0
  emptyPlate(p)
  emit(s, 'storm', g.x, stage.floor, s.angry, i)
  if (s.angry >= 3) s.winner = 3
}

// Three medals: how fast, how well grilled, how neat. 2 is gold, 1 silver, 0 bronze.
function medals(g, p) {
  let neat = 0, good = 0, hot = 0
  for (let i = 1; i < p.count; i++) {
    neat += Math.abs(p.offs[i]) / (p.count - 1)
    if (recipeOf(p.kinds[i])) {
      hot++
      good += isBurnt(p.kinds[i]) && isBurnt(g.order[i]) ? 1 : p.marks[i]
    }
  }
  good = hot ? good / hot : 1
  const left = g.left / g.patience
  return [left > .45 ? 2 : left > .2 ? 1 : 0, good > .95 ? 2 : good > .6 ? 1 : 0, neat < 3 ? 2 : neat < 6.5 ? 1 : 0]
}

function serve(s, g, p, i) {
  const [fast, hot, neat] = medals(g, p), all = fast + hot + neat
  s.streak = all === 6 ? Math.min(5, s.streak + 1) : fast && hot && neat ? s.streak : 0
  const coins = (g.size - 1 + all + (all === 6 ? 2 + s.streak : 0)) * (manners[g.kind].tip && fast === 2 ? 2 : 1)
  s.coins += coins
  s.served++
  p.since = s.tick
  emit(s, 'medals', g.x, stage.floor, fast + 3 * hot + 9 * neat, i)
  emit(s, 'served', g.x, stage.floor, coins, i)
  g.at = 'eat'
  g.since = s.tick + Math.round(2.4 * second)
}
