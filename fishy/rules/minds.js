// How the cats think who aren't played by anybody. They only know what a
// player in their place could know.
const reputation = c => c.past.reduce((n, v) => n + (v < 0 ? 0 : v ? .4 : -.55), 0)
const logistic = x => 1 / (1 + Math.exp(-x))

// What a story is worth, if everybody else judges halfway well.
function worth(s, c, thing, trick, claim) {
  const price = priceOf(s, claim), odd = misfits(thing, trick, claim)
  const seen = 1 - (1 - odd / 3) ** (s.place === 1 ? 2.5 : 1.3), buys = (1 - seen) * logistic(.35 + reputation(c) - price * .02)
  return thing === claim ? price * (1 - (1 - buys) ** 3 + 3 * (1 - buys)) : price * 3 * (2 * buys - 1)
}
function stories(s, c) {
  const list = []
  for (let slot = 0; slot < 4; slot++) for (const claim of s.menu) {
    if (claim < 0) continue
    for (let trick = -1; trick < (s.tricky ? 3 : 0); trick++) {
      if (trick >= 0 && !c.tools[trick]) continue
      const thing = c.ice[slot]
      if (trick >= 0 && misfits(thing, trick, claim) >= misfits(thing, -1, claim)) continue
      list.push({ slot, trick, claim, lie: thing !== claim, worth: worth(s, c, thing, trick, claim) - (trick < 0 ? 0 : 1.5) })
    }
  }
  return list
}
const best = list => list.reduce((a, b) => !a || b.worth > a.worth ? b : a, null)

function packFor(s, c) {
  const all = stories(s, c), lies = all.filter(o => o.lie), truths = all.filter(o => !o.lie)
  if (personAt(s, c.id)) {
    // Too slow: something from the box goes under the lid all by itself.
    const o = best(c.pick < 0 ? all : all.filter(o => o.slot === c.pick))
    return settle(s, c, o.slot, -1, o.claim)
  }
  const cat = localAt(s, c.id), lie = !truths.length || (lies.length && chance(s, cat.lie))
  const pool = lie ? lies : truths
  // A careless cat just says something expensive.
  const o = chance(s, cat.fit * sharpness(s)) ? best(pool) : lie ? anyOf(s, pool.filter(o => o.trick < 0)) : anyOf(s, pool)
  settle(s, c, o.slot, o.trick, o.claim)
}

// Which sign would most likely give a liar away who says it's this fish?
function bestLook(s, claim, seen) {
  let top = -1, most = -1
  for (let k = 0; k < 3; k++) {
    if (seen[k] >= 0 || !canLook(s, k)) continue
    let n = 0
    things.forEach((thing, t) => {
      const odd = misfits(t, -1, claim)
      if (t !== claim && odd < 3 && thing.signs[k] !== things[claim].signs[k]) n += 1 / odd
    })
    if (n > most) [top, most] = [k, n]
  }
  return top
}

function planJudging(s, c) {
  if (personAt(s, c.id)) return
  const slow = personAt(s, s.seller) ? 1.6 : 1
  c.next = s.tick + Math.round((.8 + 1.9 * random(s)) * slow * second)
}

function think(s, c) {
  if (s.phase === PACK) {
    if (!c.ready && s.tick >= c.next) packFor(s, c)
    return
  }
  if (s.phase !== JUDGE || c.id === s.seller || c.vote || !c.next) return
  // Nobody wants to wait for the cats once all players have decided.
  const waiting = s.people.some((on, id) => on && id !== s.seller && !s.cats[id].vote), alone = personAt(s, s.seller) && !waiting
  if (!waiting && !alone && c.next > s.tick + .5 * second) c.next = s.tick + Math.round((.2 + .3 * random(s)) * second)
  if (s.tick < c.next) return
  const cat = localAt(s, c.id), wanted = freeLooks(s) + (s.dish.price > 7 && chance(s, cat.wit * sharpness(s) * .7) ? 1 : 0)
  if (c.looks < wanted && !caughtOut(s, c)) {
    let k = chance(s, cat.wit * sharpness(s)) ? bestLook(s, s.dish.claim, c.seen) : cat.nose
    if (!canLook(s, k) || c.seen[k] >= 0) k = bestLook(s, s.dish.claim, c.seen)
    if (k >= 0 && look(s, c, k)) {
      c.next = s.tick + Math.round((1 + 1.6 * random(s)) * (alone ? 1.5 : 1) * second)
      return
    }
  }
  vote(s, c, believes(s, c, cat) ? BUY : LIAR)
}

function believes(s, c, cat) {
  const { dish } = s, wit = cat.wit * sharpness(s)
  if (caughtOut(s, c) && chance(s, .55 + .45 * wit)) return false
  let belief = cat.trust + reputation(s.cats[s.seller]) - Math.max(0, dish.price - 6) * .05
  // On the river everybody lies so that it fits, so fitting signs say less.
  belief += (s.place === 1 ? .2 : .5) * c.seen.filter(v => v >= 0).length
  if (newsNow(s) !== DARK) belief -= 1.5 * (1 - c.doubt[s.seller]) * Math.min(2, dish.tells) * (.4 + .6 * wit)
  if (s.place === 2) belief += dish.omen ? -1 : .3
  return belief + (random(s) + random(s) - 1) * 2.4 * (1.1 - .8 * wit) > 0
}
