// The needle under every piece runs through pink, green and black. In the green
// a tap turns it over or takes it off.
const gauge = { green: .55, dark: .85 }
const newPlace = i => ({ x: stage.grill[i], y: stage.floor, open: i < 2, kind: 0, side: 0, ticks: 0, marks: 0, by: -1 })
const newWarm = i => ({ x: stage.warm[i], y: stage.shelf, kind: 0, quality: 1 })
const sideTicks = (s, kind) => recipeOf(kind)[4] * second * (s.day === 1 ? 1.3 : Math.max(.74, 1.1 - .04 * s.day))
const doneness = (s, g) => g.kind ? isBurnt(g.kind) ? 1 : g.ticks / sideTicks(s, g.kind) : 0
const lastSide = g => g.side === recipeOf(g.kind)[3] - 1

function layOnGrill(s, kind, by, i = s.grill.findIndex(g => g.open && !g.kind)) {
  if (i < 0 || s.grill[i].kind || !s.grill[i].open) return emit(s, 'full', 0, 0, kind, -1, by), false
  Object.assign(s.grill[i], { kind, side: 0, ticks: 0, marks: 0, by })
  emit(s, 'sizzle', s.grill[i].x, s.grill[i].y - 26, kind, i, by)
  return true
}

function stepGrill(s) {
  s.grill.forEach((g, i) => {
    if (!g.kind || isBurnt(g.kind)) return
    const before = doneness(s, g)
    g.ticks++
    const now = doneness(s, g)
    if (before < gauge.green && now >= gauge.green) emit(s, lastSide(g) ? 'ready' : 'turnme', g.x, g.y - 26, g.kind, i)
    if (now < 1) return
    g.kind = recipeOf(g.kind)[2]
    emit(s, 'burnt', g.x, g.y - 26, g.kind, i)
  })
}

// Takes a piece off, or null when it isn't time yet. Turns it over when there's a side left.
function lift(s, g, by) {
  if (!g.kind) return null
  if (isBurnt(g.kind)) {
    const kind = g.kind
    g.kind = 0
    return { kind, quality: .4 }
  }
  const t = doneness(s, g)
  if (t < gauge.green) return emit(s, 'notyet', g.x, g.y - 26, g.kind, s.grill.indexOf(g), by), null
  g.marks += t <= gauge.dark ? 1 : .5
  if (!lastSide(g)) {
    g.side++
    g.ticks = 0
    return emit(s, 'flip', g.x, g.y - 26, g.kind, s.grill.indexOf(g), by), null
  }
  const [, kind, , sides] = recipeOf(g.kind), quality = g.marks / sides
  g.kind = 0
  return { kind, quality }
}

// A tap on a place on the grill, or from 3 on, on the warm shelf above it.
function turn(s, c, i) {
  const from = i < 3 ? { from: 'grill', which: i, by: c.id } : { from: 'warm', which: i - 3, by: c.id }
  if (i >= 3) {
    const w = s.warm[i - 3]
    if (!w.kind) return
    toss(s, w.kind, c.seat, { ...from, quality: w.quality, off: slip(s) })
    w.kind = 0
    return
  }
  const g = s.grill[i], black = isBurnt(g.kind)
  // Done, but nobody needs it now and the shelf is full: it has to stay where it is.
  const kind = g.kind && recipeOf(g.kind)[black ? 2 : 1], next = wanted(s, c.seat) === kind, room = s.warm.find(w => !w.kind)
  if (kind && !black && lastSide(g) && doneness(s, g) >= gauge.green && !next && !room) return emit(s, 'full', g.x, g.y, kind, i, c.id)
  const piece = lift(s, g, c.id)
  if (!piece) return
  emit(s, 'takeoff', g.x, g.y - 26, piece.kind, i, c.id)
  if (next) return toss(s, piece.kind, c.seat, { ...from, quality: piece.quality, off: slip(s) })
  if (black) return toss(s, piece.kind, -1, from)
  Object.assign(room, piece)
  emit(s, 'warm', room.x, room.y, piece.kind, i, c.id)
}
