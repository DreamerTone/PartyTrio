// The next sensible tap for one player at his station. The arrow for beginners
// points at it, and the simulated people in the tests play by it.
function hint(s, id) {
  const c = s.cooks[id], tap = (what, which) => ({ what, which }), mine = kind => mayUse(s, id, kind)
  if (s.choosing === 1) return s.gifts.some(g => g.kind && g.y > 100) ? tap(hand.choose, s.gifts.findIndex(g => g.kind)) : null
  if (s.choosing) return null
  if (s.tortoise.at === 'hungry') {
    const i = s.tray.indexOf(s.tortoise.wish)
    return tap(hand.toss, i < 0 ? 0 : i)
  }
  // His own burger first, then the one whose guest has waited longest.
  const seats = [0, 1, 2].filter(i => s.guests[i].at === 'wait').sort((a, b) => (a === c.seat ? 0 : s.guests[a].left) - (b === c.seat ? 0 : s.guests[b].left))
  if (s.bird.at === 'peck' && (s.bird.seat === c.seat || persons(s) < 2)) return s.bird.seat === c.seat ? tap(hand.shoo, 0) : tap(hand.pat, s.bird.seat)
  for (const i of seats) if (s.plates[i].wrong >= 0 && (i === c.seat || persons(s) < 2)) return tap(hand.pat, i)
  for (const i of seats) if (danger(s.plates[i]) > .6 && (i === c.seat || persons(s) < 2)) return tap(hand.pat, i)
  if (mine(RAW)) {
    // Meat first, it can't wait.
    for (let i = 0; i < 3; i++) {
      const g = s.grill[i], t = doneness(s, g)
      if (!g.kind || g.kept) continue
      const black = isBurnt(g.kind)
      if (black && !seats.some(k => s.guests[k].order.slice(s.plates[k].count, s.guests[k].size).includes(g.kind))) return tap(hand.turn, i)
      if (black || t < gauge.green + .04) continue
      if (g.kind === RAW && waitsForBlack(s) && s.grill.filter(o => o.kind === RAW || o.kind === BURNT).length === 1) continue
      return tap(hand.turn, i)
    }
  }
  const flying = seat => s.foods.some(f => f.kind && f.at === 'toss' && f.seat === seat)
  for (const i of seats) {
    const kind = wanted(s, i)
    if (!kind || flying(i) || !mine(kind)) continue
    const which = recipeOf(kind) ? s.grill.findIndex(g => g.kind === kind) : s.tray.indexOf(kind)
    if (which >= 0) return i !== c.seat ? tap(hand.pat, i) : tap(recipeOf(kind) ? hand.turn : hand.toss, which)
  }
  if (!mine(RAW)) return null
  // Nothing to stack right now. What will be needed soon goes on the grill.
  const soon = []
  for (const i of seats) for (let k = s.plates[i].count; k < s.guests[i].size; k++) if (recipeOf(s.guests[i].order[k])) soon.push(recipeOf(s.guests[i].order[k])[0])
  for (const g of s.grill) if (g.kind) {
    const i = soon.indexOf(recipeOf(g.kind)[0])
    if (i >= 0) soon.splice(i, 1)
  }
  if (!soon.length) return null
  if (s.grill.some(g => g.open && !g.kind)) return tap(hand.toss, s.tray.indexOf(soon[0]))
  // Every place is taken by something nobody wants any more.
  const spare = s.grill.findIndex(g => g.kept && !needed(s, g.kind))
  return spare >= 0 ? tap(hand.turn, spare) : null
}
const waitsForBlack = s => s.guests.some((g, i) => g.at === 'wait' && g.order.slice(s.plates[i].count, g.size).includes(BURNT))

// Somebody who plays by the hints, for the foxes behind the title.
function makeBot(id, pace = 1.1) {
  let wait = second * (1 + id)
  return s => {
    if (--wait > 0) return 0
    wait = Math.round(second * pace * (.6 + .8 * Math.random()) * (s.tortoise.at === 'hungry' ? .35 : 1))
    const h = hint(s, id)
    return h ? packHand(h.what, h.which) : 0
  }
}
