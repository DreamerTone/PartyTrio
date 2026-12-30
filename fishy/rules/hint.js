// What a friend would whisper into your ear right now. The golden arrow shows
// it on the first nights, and simulated beginners play like this.
function hint(s, id) {
  const c = s.cats[id]
  if (s.phase === PACK) {
    if (c.ready) return null
    const all = stories(s, c).filter(o => o.trick < 0)
    if (c.pick < 0) return { what: hand.pick, which: (best(all.filter(o => !o.lie)) || best(all)).slot }
    return { what: hand.claim, which: s.menu.indexOf(best(all.filter(o => o.slot === c.pick)).claim) }
  }
  if (s.phase !== JUDGE) return null
  if (id === s.seller) return c.twitch ? { what: hand.face, which: 0 } : null
  if (c.vote) return null
  if (caughtOut(s, c)) return { what: hand.vote, which: LIAR }
  if (!c.looks && c.seen.every(v => v < 0)) return { what: hand.look, which: bestLook(s, s.dish.claim, c.seen) }
  return { what: hand.vote, which: s.dish.tells && newsNow(s) !== DARK ? LIAR : BUY }
}
