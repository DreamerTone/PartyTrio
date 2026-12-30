// The needle under every piece runs through pink, green and black. In the green
// a tap turns it over or takes it off.
const gauge = { green: .55, dark: .85 }
// `kept` is how well it turned out once it's done. From then on it just stays warm.
const newPlace = i => ({ x: stage.grill[i], y: stage.floor, open: i < 2, kind: 0, side: 0, ticks: 0, marks: 0, kept: 0, by: -1 })
const sideTicks = (s, kind) => recipeOf(kind)[4] * second * (s.day === 1 ? 1.3 : Math.max(.74, 1.1 - .04 * s.day))
const doneness = (s, g) => g.kind ? g.kept ? .7 : isBurnt(g.kind) ? 1 : g.ticks / sideTicks(s, g.kind) : 0
const lastSide = g => g.kept > 0 || g.side === recipeOf(g.kind)[3] - 1

function layOnGrill(s, kind, by, i = s.grill.findIndex(g => g.open && !g.kind)) {
  if (i < 0 || s.grill[i].kind || !s.grill[i].open) return emit(s, 'full', 0, 0, kind, -1, by), false
  Object.assign(s.grill[i], { kind, side: 0, ticks: 0, marks: 0, kept: 0, by })
  emit(s, 'sizzle', s.grill[i].x, s.grill[i].y - 26, kind, i, by)
  return true
}

function stepGrill(s) {
  s.grill.forEach((g, i) => {
    if (!g.kind || g.kept || isBurnt(g.kind)) return
    const before = doneness(s, g)
    g.ticks++
    const now = doneness(s, g)
    if (before < gauge.green && now >= gauge.green) emit(s, lastSide(g) ? 'ready' : 'turnme', g.x, g.y - 26, g.kind, i)
    if (now < 1) return
    g.kind = recipeOf(g.kind)[2]
    emit(s, 'burnt', g.x, g.y - 26, g.kind, i)
  })
}

// Takes a piece off if it's done or black, otherwise null. In the green it's
// turned over when there's a side left.
function lift(s, g, by) {
  const i = s.grill.indexOf(g), say = type => emit(s, type, g.x, g.y - 26, g.kind, i, by)
  const off = (kind, quality) => {
    say('takeoff')
    g.kind = g.kept = 0
    return { kind, quality }
  }
  if (!g.kind) return null
  if (g.kept) return off(g.kind, g.kept)
  if (isBurnt(g.kind)) return off(g.kind, .4)
  const t = doneness(s, g)
  if (t < gauge.green) return say('notyet'), null
  g.marks += t <= gauge.dark ? 1 : .5
  if (lastSide(g)) return off(recipeOf(g.kind)[1], g.marks / recipeOf(g.kind)[3])
  g.side++
  g.ticks = 0
  return say('flip'), null
}

const needed = (s, kind) => s.guests.some((g, i) => g.at === 'wait' && g.order.slice(s.plates[i].count, g.size).includes(kind))

// A tap on a place on the grill. Done meat flies onto the burger if that's what
// it needs next. If not, it stays where it is and keeps warm.
function turn(s, c, i) {
  const g = s.grill[i], next = wanted(s, c.seat), from = { from: 'grill', which: i, by: c.id }
  if (!g?.kind) return
  // Done, but no guest wants it any more: the tortoise gets it.
  const spare = g.kept && !needed(s, g.kind)
  if (g.kept && next !== g.kind && !spare) return emit(s, 'notyet', g.x, g.y - 26, g.kind, i, c.id)
  const piece = lift(s, g, c.id)
  if (!piece) return
  if (next === piece.kind) return toss(s, piece.kind, c.seat, { ...from, quality: piece.quality, off: slip(s) })
  if (spare || isBurnt(piece.kind)) return toss(s, piece.kind, -1, from)
  Object.assign(g, { kind: piece.kind, kept: piece.quality })
  emit(s, 'warm', g.x, g.y - 26, g.kind, i, c.id)
}
