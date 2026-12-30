// The next sensible tap for one player. The arrow for beginners points at it,
// and the simulated people in the tests play by it.
function hint(s, id) {
  const c = s.cooks[id], tap = (what, which) => ({ what, which })
  if (s.choosing === 1) return s.gifts.some(g => g.kind && g.y > 100) ? tap(hand.choose, s.gifts.findIndex(g => g.kind)) : null
  if (s.choosing) return null
  if (s.tortoise.at === 'hungry') {
    const i = s.tray.indexOf(s.tortoise.wish)
    return tap(hand.toss, i < 0 ? 0 : i)
  }
  if (s.bird.at === 'peck') return tap(hand.shoo, 0)
  const mine = [c.seat, 0, 1, 2].filter((i, k, all) => all.indexOf(i) === k && s.guests[i].at === 'wait')
  for (const i of mine) if (s.plates[i].wrong >= 0) return tap(hand.pat, i)
  for (const i of mine) if (danger(s.plates[i]) > .6) return tap(hand.pat, i)
  // Meat first, it can't wait.
  for (let i = 0; i < 3; i++) {
    const g = s.grill[i], t = doneness(s, g)
    if (!g.kind) continue
    if (isBurnt(g.kind) && !s.guests.some((o, k) => o.at === 'wait' && o.order.slice(s.plates[k].count, o.size).includes(g.kind))) return tap(hand.turn, i)
    if (t < gauge.green + .04 || isBurnt(g.kind)) continue
    const kind = recipeOf(g.kind)[1]
    if (g.kind === RAW && waitsForBlack(s) && s.grill.filter(o => o.kind === RAW || o.kind === BURNT).length === 1) continue
    if (!lastSide(g) || wanted(s, c.seat) === kind || s.warm.some(w => !w.kind)) return tap(hand.turn, i)
  }
  const flying = seat => s.foods.some(f => f.kind && f.at === 'toss' && f.seat === seat)
  for (const i of mine) {
    if (flying(i)) continue
    const kind = wanted(s, i), way = () => {
      if (!recipeOf(kind)) return tap(hand.toss, s.tray.indexOf(kind))
      const w = s.warm.findIndex(w => w.kind === kind)
      if (w >= 0) return tap(hand.turn, 3 + w)
      const g = s.grill.findIndex(g => g.kind === kind)
      return g >= 0 ? tap(hand.turn, g) : null
    }
    const act = way()
    if (act) return i === c.seat ? act : tap(hand.pat, i)
  }
  // Nothing to stack right now. What will be needed soon goes on the grill.
  const soon = []
  for (const i of mine) for (let k = s.plates[i].count; k < s.guests[i].size; k++) if (recipeOf(s.guests[i].order[k])) soon.push(recipeOf(s.guests[i].order[k])[0])
  for (const g of [...s.grill, ...s.warm]) if (g.kind) {
    const i = soon.indexOf(recipeOf(g.kind)[0])
    if (i >= 0) soon.splice(i, 1)
  }
  if (soon.length && s.grill.some(g => g.open && !g.kind)) return tap(hand.toss, s.tray.indexOf(soon[0]))
  return null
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
