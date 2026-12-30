// Three kinds of players against the cats: a child who taps around, a beginner
// who does what the golden arrow says, and somebody who has understood it.
// node tools/test/fishy/people.mjs [nights per kind and night]
import { load } from './load.mjs'
const R = load(), { hand, packHand, PACK, JUDGE, REVEAL, TALLY, BUY, LIAR, DARK, second } = R
const many = +process.argv[2] || 200, rnd = Math.random
const kinds = {
  child(s, c) {
    if (s.phase === PACK) return c.ready ? 0 : c.pick < 0 ? packHand(hand.pick, rnd() * 4 | 0) : packHand(hand.claim, rnd() * s.menu.filter(f => f >= 0).length | 0)
    if (c.id === s.seller) return c.twitch && rnd() < .5 ? packHand(hand.face) : 0
    if (!c.looks && rnd() < .7) return packHand(hand.look, rnd() * 3 | 0)
    return packHand(hand.vote, R.caughtOut(s, c) && rnd() < .7 ? LIAR : rnd() < .6 ? BUY : LIAR)
  },
  beginner(s, c) { const h = R.hint(s, c.id); return h ? packHand(h.what, h.which) : 0 },
  skilled(s, c) {
    if (s.phase === PACK) {
      if (c.ready) return 0
      const o = R.best(R.stories(s, c))
      if (c.pick !== o.slot) return packHand(hand.pick, o.slot)
      if (o.trick >= 0 && c.trick !== o.trick) return packHand(hand.trick, o.trick)
      return packHand(hand.claim, s.menu.indexOf(o.claim))
    }
    if (c.id === s.seller) return c.twitch || (!s.dish.lie && s.dish.tells < 1 && s.clock > second * 1.5) ? packHand(hand.face) : 0
    if (R.caughtOut(s, c)) return packHand(hand.vote, LIAR)
    const looks = R.freeLooks(s) + (s.dish.price > 7 ? 1 : 0), k = R.bestLook(s, s.dish.claim, c.seen)
    if (c.looks < looks && k >= 0) return packHand(hand.look, k)
    if (s.clock < 4 * second) return 0
    const cat = R.localAt(s, s.seller), past = s.cats[s.seller].past.reduce((n, v) => n + (v < 0 ? 0 : v ? .3 : -.3), 0)
    let b = .5 - cat.lie + past + .45 * c.seen.filter(v => v >= 0).length - (s.place === 2 ? (s.dish.omen ? 1.2 : -.5) : 0)
    if (R.newsNow(s) !== DARK && R.newsNow(s) !== R.HICCUPS) b -= s.dish.tells ? 1.2 : -.5
    return packHand(hand.vote, b > 0 ? BUY : LIAR)
  }
}
export function play(kind, night, seed, ease = 0, gifts = +process.argv[4] ? 1 : 0) {
  // With presents: one for every night before this one.
  let charms = 0
  if (gifts) for (let i = 0; i < Math.min(9, night - 1); i++) { let k; do k = rnd() * 9 | 0; while (charms >> k & 1); charms |= 1 << k }
  const s = R.newNight(seed, [true, false, false], night, ease, charms), c = s.cats[0], log = { lies: 0, caught: 0, dishes: 0 }
  let next = 0
  while (s.winner < 0) {
    let h = 0
    if (s.tick >= next && (s.phase === PACK || s.phase === JUDGE)) { h = kinds[kind](s, c); if (h) next = s.tick + 20 + rnd() * 50 }
    else if (s.tick >= next && (s.phase === REVEAL || s.phase === TALLY)) { h = packHand(hand.go); next = s.tick + 30 }
    for (const e of R.stepNight(s, [h, 0, 0])) if (e.type === 'lid') { log.dishes++; if (e.id) log.lies++ }
  }
  return { won: s.winner === 0, coins: c.coins, place: 1 + s.cats.filter(o => o.coins > c.coins).length, minutes: s.tick / second / 60, lies: log.lies / log.dishes, caught: c.caught, coinsAll: s.cats.map(o => o.coins) }
}
if (process.argv[1].endsWith('people.mjs')) for (const kind in kinds) {
  const line = []
  let minutes = 0, lies = 0
  for (let night = 1; night <= 16; night++) {
    let won = 0, coins = 0
    for (let i = 0; i < many; i++) { const r = play(kind, night, (night * 7919 + i * 104729) >>> 0, +process.argv[3] || 0); won += r.won; coins += r.coins; minutes += r.minutes; lies += r.lies }
    line.push(Math.round(100 * won / many) + '%/' + Math.round(coins / many))
  }
  console.log(kind.padEnd(9), line.join('  '), '| minutes', (minutes / many / 16).toFixed(1), 'lies', Math.round(100 * lies / many / 16) + '%')
}
