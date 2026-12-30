// A burger on its plate. `offs` is how far every piece sits from the middle.
// `lean` is how far the top hangs over right now, `sway` how fast that changes,
// `creep` how far it has settled for good. Crooked towers creep further and
// further, straight ones only rock with the steps of the tortoise.
const most = 24, plateHeight = 5
const newPlate = i => ({
  x: stage.seats[i].plate, y: stage.floor, count: 0, kinds: Array(most).fill(0), offs: Array(most).fill(0), marks: Array(most).fill(0),
  lean: 0, sway: 0, creep: 0, wrong: -1, picked: false, since: 0, creak: 0, patted: 0
})

function stackHeight(p, count = p.count) {
  let h = 0
  for (let i = 0; i < count; i++) h += foodHeight[p.kinds[i]]
  return h
}

// Where the underside of layer i is right now. The top hangs over the most.
function layerAt(p, i, total = stackHeight(p)) {
  const h = stackHeight(p, i), t = total ? h / total : 0
  return { x: p.x + (p.offs[i] ?? 0) + p.lean * t * Math.sqrt(t), y: p.y - plateHeight - h }
}
function towerTop(p) {
  const h = stackHeight(p)
  return { x: p.count ? layerAt(p, p.count - 1, h).x : p.x, y: p.y - plateHeight - h }
}
const towerLimit = p => clamp(stackHeight(p) * .5, 15, 30)
const danger = p => p.count > 2 ? Math.abs(p.lean) / towerLimit(p) : 0

function emptyPlate(p) {
  p.kinds.fill(0)
  p.offs.fill(0)
  p.marks.fill(0)
  p.count = p.lean = p.sway = p.creep = p.creak = 0
  p.wrong = -1
  p.picked = false
}

// What this guest needs next, 0 if there's nothing to add.
function wanted(s, seat) {
  const g = s.guests[seat], p = s.plates[seat]
  return g.at === 'wait' && p.wrong < 0 && p.count < g.size ? g.order[p.count] : 0
}

// `aside` is how far the piece lands beside the one below it.
function landOn(s, seat, kind, quality, aside, by, dropped) {
  const p = s.plates[seat], g = s.guests[seat], top = towerTop(p)
  const away = type => {
    emit(s, type, top.x, top.y, kind, seat, by)
    addFood(s, kind, 'fall', { x: top.x + aside, y: top.y - 4, vx: (aside < 0 ? -1 : 1) * (60 + 40 * random(s)), vy: -190, by })
  }
  if (g.at !== 'wait' || p.count >= most - 1) return away('off')
  if (kind === CROWN && wanted(s, seat) !== CROWN) {
    shakeHead(s, g, seat)
    return away('early')
  }
  // The owl only takes what lies straight.
  if (manners[g.kind].neat && Math.abs(aside) > 6.5) {
    shakeHead(s, g, seat)
    return away('off')
  }
  if (dropped) aside = Math.abs(aside) < 6 ? aside * .3 : aside * .85
  const right = wanted(s, seat) === kind, last = p.count ? p.offs[p.count - 1] : 0
  p.kinds[p.count] = kind
  p.offs[p.count] = clamp(last + aside, -22, 22)
  p.marks[p.count++] = quality
  p.sway += aside * 1.2
  p.since = s.tick
  if (!right && p.wrong < 0) {
    p.wrong = p.count - 1
    shakeHead(s, g, seat)
    return emit(s, 'wrong', top.x, top.y, kind, seat, by)
  }
  emit(s, Math.abs(aside) < 1.9 ? 'perfect' : 'stack', top.x + aside, top.y, kind, seat, by)
  if (s.gear[PICKS] && !p.picked && p.count >= 5) p.picked = true
}

function removeTop(p) {
  const i = --p.count, piece = { kind: p.kinds[i], quality: p.marks[i] }
  p.kinds[i] = p.offs[i] = p.marks[i] = 0
  if (p.wrong >= p.count) p.wrong = -1
  if (p.count < 5) p.picked = false
  return piece
}

// Breaks where it's weakest. The upper part flies the way it was leaning.
function topple(s, p, seat) {
  const total = stackHeight(p), dir = Math.sign(p.lean) || 1
  let weak = Math.max(1, Math.ceil(p.count * .55)), worst = 5
  for (let i = weak; i < p.count; i++) {
    const gap = Math.abs(p.offs[i] - p.offs[i - 1])
    if (gap > worst) [worst, weak] = [gap, i]
  }
  if (s.gear[NET]) weak = p.count - 1
  emit(s, 'topple', p.x + p.lean, p.y - plateHeight - total, p.count - weak, seat)
  while (p.count > weak) {
    const at = layerAt(p, p.count - 1, total), t = (p.count - weak) / 4, { kind } = removeTop(p)
    addFood(s, kind, 'fall', { x: at.x, y: at.y, vx: dir * (50 + 90 * t), vy: -70 - 60 * t })
  }
  p.lean *= .2
  p.creep = p.sway = 0
}

function stepTower(s, p, seat) {
  if (p.count < 2) return void (p.lean = p.sway = p.creep = 0)
  const h = stackHeight(p)
  let crooked = 0
  for (let i = 0; i < p.count; i++) crooked += p.offs[i] * foodHeight[p.kinds[i]] / h
  // The first two days it goes slower, so everybody can get used to it.
  p.creep = clamp(p.creep + crooked * h * (p.picked ? .003 : .0085) * Math.min(1, .35 + .25 * s.day) * dt, -60, 60)
  p.sway += ((16 + Math.max(0, 44 - .5 * h)) * (p.creep - p.lean) - 2.4 * p.sway + s.wind * 1.1 * h / 60) * dt
  p.lean += p.sway * dt
  const far = danger(p)
  if (far > 1) return topple(s, p, seat)
  if (far > .5 && --p.creak <= 0) {
    p.creak = Math.round(.7 * second)
    emit(s, 'creak', p.x + p.lean, p.y - plateHeight - h, far, seat)
  }
}

// A fox leans against it and pushes it straight.
function steady(s, p, seat, by) {
  if (s.tick - p.patted < .3 * second) return
  p.patted = s.tick
  for (let i = 1; i < p.count; i++) p.offs[i] *= .62
  p.creep *= .25
  p.lean *= .45
  p.sway = 0
  emit(s, 'steady', p.x, p.y - plateHeight - stackHeight(p) / 2, seat, by)
}
