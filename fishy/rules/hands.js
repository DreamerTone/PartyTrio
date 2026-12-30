// Everything a player can do, packed into one whole number: what and which
// one. 0 is nothing. Whatever isn't possible right now simply does nothing.
const hand = { pick: 1, trick: 2, claim: 3, back: 4, look: 5, vote: 6, face: 7, go: 8 }
const packHand = (what, which = 0) => what | which << 4
const unpackHand = n => ({ what: n & 15, which: n >> 4 & 15 })

function useHand(s, c, n) {
  const { what, which } = unpackHand(n)
  if (s.phase === PACK) {
    if (what === hand.back && c.pick >= 0) {
      c.pick = c.trick = c.claim = -1
      c.ready = 0
      emit(s, 'back', c.id)
    }
    if (c.ready) return
    if (what === hand.pick && which < 4) {
      c.pick = which
      c.trick = -1
      emit(s, 'pick', c.id, c.ice[which])
    }
    if (what === hand.trick && which < 3 && s.tricky && c.pick >= 0 && c.tools[which]) {
      c.trick = c.trick === which ? -1 : which
      emit(s, 'trick', c.id, which, c.trick)
    }
    if (what === hand.claim && which < 6 && c.pick >= 0 && s.menu[which] >= 0) settle(s, c, c.pick, c.trick, s.menu[which])
    return
  }
  if (what === hand.look && which < 3) look(s, c, which)
  if (what === hand.vote && (which === BUY || which === LIAR)) vote(s, c, which)
  if (what === hand.face) touchFace(s, c)
  // Alone you may move on as soon as the coins have landed.
  if (what === hand.go && s.people.filter(Boolean).length === 1) {
    if (s.phase === REVEAL && s.clock > payTime + .8 * second) s.clock = revealTime
    if (s.phase === TALLY && s.clock > second) s.clock = tallyTime
  }
}

function settle(s, c, pick, trick, claim) {
  Object.assign(c, { pick, trick, claim, ready: s.tick })
  if (trick >= 0) c.tools[trick]--
  emit(s, 'ready', c.id)
}
