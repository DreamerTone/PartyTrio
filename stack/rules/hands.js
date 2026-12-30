// Everything a player can do, packed into one whole number: what, which one and
// where. 0 is nothing. A tap is one number. Dragging is a take, some moves and a
// drop. Whatever isn't possible right now simply does nothing.
const hand = { toss: 1, turn: 2, pat: 3, take: 4, fork: 5, peel: 6, move: 7, drop: 8, choose: 9, shoo: 10 }
const packHand = (what, which = 0, x = 0, y = 0) => what | which << 4 | clamp(Math.round(x), 0, 1023) << 8 | clamp(Math.round(y), 0, 511) << 18
const unpackHand = n => ({ what: n & 15, which: n >> 4 & 15, x: n >> 8 & 1023, y: n >> 18 & 511 })
const newCook = id => ({ id, seat: 0, hold: 0, quality: 1, x: 0, y: 0, wait: 0, busy: 0, marker: 960 })
// How far a quick tap lands beside the piece below.
const slip = s => (random(s) * 2 - 1) * 5 + s.wind * .03

function useHand(s, c, n) {
  const { what, which, x, y } = unpackHand(n), by = c.id
  c.busy = s.tick
  if (what === hand.choose) return choose(s, which, by)
  if (what === hand.shoo) return shoo(s, by)
  if (what === hand.move || what === hand.drop) {
    c.x = x
    c.y = y
    if (what === hand.drop && c.hold) letGo(s, c)
    return
  }
  if (s.choosing || (c.hold && what > hand.pat)) return
  if (what === hand.toss) {
    const kind = s.tray[which]
    if (!kind) return
    if (s.tortoise.at === 'hungry') {
      if (s.tick < c.wait) return
      c.wait = s.tick + Math.round(.13 * second)
      return toss(s, kind, -1, { from: 'tray', which, by })
    }
    if (!mayUse(s, by, kind)) return
    if (isRaw(kind)) return layOnGrill(s, kind, by)
    if (s.guests[c.seat].at === 'wait') toss(s, kind, c.seat, { from: 'tray', which, by, off: slip(s) })
  }
  if (what === hand.turn && which < 3 && mayUse(s, by, RAW)) turn(s, c, which)
  if (what === hand.pat && which < 3) pat(s, c, which)
  if (what === hand.take && s.tray[which] && (s.tortoise.at === 'hungry' || mayUse(s, by, s.tray[which]))) pickUp(s, c, { kind: s.tray[which], quality: 1 }, x, y)
  if (what === hand.fork && which < 3 && mayUse(s, by, RAW)) {
    const piece = lift(s, s.grill[which], by)
    if (piece) pickUp(s, c, piece, x, y)
  }
  if (what === hand.peel && which < 3 && s.guests[which].at === 'wait' && s.plates[which].count > 1) pickUp(s, c, removeTop(s.plates[which]), x, y)
}

function pickUp(s, c, { kind, quality }, x, y) {
  Object.assign(c, { hold: kind, quality, x, y })
  emit(s, 'grab', x, y, kind, -1, c.id)
}

function letGo(s, c) {
  const { hold: kind, quality, x, y, id: by } = c
  c.hold = 0
  if (s.tortoise.at === 'hungry' || (x < 150 && y > 200)) return toss(s, kind, -1, { from: 'hand', by, x, y })
  if (isRaw(kind)) {
    const i = s.grill.findIndex(g => g.open && !g.kind && Math.abs(g.x - x) < 30)
    return layOnGrill(s, kind, by, i < 0 ? undefined : i)
  }
  emit(s, 'let', x, y, kind, -1, by)
  addFood(s, kind, 'fall', { from: 'hand', quality, x, y: Math.min(y, stage.floor - 6), by })
}

// A tap on a guest or his burger: he's yours now. If something is wrong with
// the burger, the tap puts that right as well.
function pat(s, c, seat) {
  const p = s.plates[seat], g = s.guests[seat]
  if (g.at !== 'wait') return
  if (c.seat !== seat) {
    c.seat = seat
    emit(s, 'mine', g.x, stage.floor, 0, seat, c.id)
  }
  if (manners[g.kind].hides) g.peek = Math.max(g.peek, 3 * second)
  if (p.wrong >= 0) {
    const { kind } = removeTop(p)
    return toss(s, kind, -1, { from: 'tower', which: seat, by: c.id })
  }
  if (danger(p) > .22) steady(s, p, seat, c.id)
}

// Whose guest is gone turns to the one who has waited longest.
function nextSeat(s, c) {
  if (s.guests[c.seat].at === 'wait') return
  let best = -1
  s.guests.forEach((g, i) => {
    if (g.at !== 'wait') return
    const taken = s.cooks.some(o => o !== c && s.people[o.id] && o.seat === i)
    if (best < 0 || g.left + (taken ? 1e6 : 0) < s.guests[best].left + (s.cooks.some(o => o !== c && s.people[o.id] && o.seat === best) ? 1e6 : 0)) best = i
  })
  if (best >= 0) c.seat = best
}
