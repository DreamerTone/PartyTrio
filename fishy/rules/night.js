// A whole night is one plain object, so any moment can be saved and played
// again. Three rounds; in each one every cat packs a dish at the same time.
// Then the dishes come to the table one after the other and everybody else
// decides: BUY or LIAR. Whoever is richest at the end wins the night.
const PACK = 0, SERVE = 1, JUDGE = 2, REVEAL = 3, TALLY = 4
const RAIN = 1, DARK = 2, HICCUPS = 3, SHARP = 4
const BUY = 1, LIAR = 2
const rounds = 3, purse = 20
const serveTime = 2 * second, tallyTime = 3.6 * second
const lidTime = 2 * second, payTime = 2.7 * second, eatTime = 3.7 * second, revealTime = 5.8 * second

const newCat = id => ({
  id, coins: purse, ice: [0, 0, 0, 0], tools: [1, 1, 1], pick: -1, trick: -1, claim: -1, ready: 0,
  vote: 0, looks: 0, seen: [-1, -1, -1], next: 0, soon: 0, twitch: 0, shown: 0,
  past: [-1, -1, -1], doubt: [0, 0, 0, 0], caught: 0, fooled: 0, right: 0, change: 0
})

// What every night brings: the place, the menu, and what's special about its
// rounds. After the ninth night everything mixes freely.
const plans = [
  { place: 0, menu: [0, 1, 4, 6], news: [0, 0, 0] },
  { place: 0, menu: [0, 1, 3, 4, 6], news: [0, 0, 0], wish: 1 },
  { place: 0, menu: [0, 1, 2, 3, 4, 6], news: [0, RAIN, 0], wish: 1, tricks: 1 },
  { place: 1, menu: [0, 2, 3, 4, 5, 7], news: [0, 0, 0], wish: 1, tricks: 1 },
  { place: 1, menu: [1, 2, 3, 4, 5, 7], news: [0, HICCUPS, 0], wish: 1, tricks: 1 },
  { place: 1, menu: [0, 1, 2, 5, 6, 7], news: [SHARP, 0, DARK], wish: 1, tricks: 1 },
  { place: 2, menu: [1, 2, 3, 4, 6, 7], news: [0, 0, 0], wish: 1, tricks: 1 },
  { place: 2, menu: [0, 1, 4, 5, 6, 7], news: [DARK, 0, HICCUPS], wish: 1, tricks: 1 },
  { place: 2, menu: [2, 3, 4, 5, 6, 7], news: [0, DARK, SHARP], wish: 1, tricks: 1 }
]
function planOf(night) {
  if (night <= plans.length) return plans[night - 1]
  const base = plans[(night * 5 + 1) % plans.length], place = (night - 1) % 3
  const mix = [0, place ? DARK : RAIN, HICCUPS, 0, SHARP]
  return { place, menu: base.menu, news: [0, 1, 2].map(i => mix[(night * 3 + i * 2) % mix.length]), wish: 1, tricks: 1 }
}

function newNight(seed = 0x4649, people = [true, false, false], night = 1, ease = 0, charms = 0) {
  const plan = planOf(night)
  const s = {
    tick: 0, seed, people: [...people], events: [], winner: -1, ease, charms, night, place: plan.place,
    menu: Array.from({ length: 6 }, (_, i) => plan.menu[i] ?? -1), news: [...plan.news], wishes: plan.wish || 0, tricky: plan.tricks || 0,
    phase: PACK, clock: 0, round: 0, turn: 0, wish: -1, seller: -1,
    dish: { thing: 0, trick: -1, claim: 0, price: 0, signs: [0, 0, 0], lie: false, tells: 0, omen: 0 },
    cats: Array.from({ length: seats }, (_, id) => newCat(id))
  }
  // After the ninth night word gets around, and richer cats come to the table.
  if (people.filter(Boolean).length === 1) for (const c of s.cats) if (!personAt(s, c.id)) c.coins += 6 * Math.max(0, night - plans.length)
  const me = s.cats[0]
  if (hasCharm(s, me, PURSE)) me.coins += 8
  for (let i = 0; i < 3; i++) if (hasCharm(s, me, SPARE + i)) me.tools[i]++
  startRound(s)
  return s
}

const personAt = (s, id) => id < 3 && s.people[id]
const newsNow = s => s.news[s.round] || 0
const lastRound = s => s.round === rounds - 1
const priceOf = (s, claim) => things[claim].price * (lastRound(s) || claim === s.wish ? 2 : 1)
// Whose dish comes next. Everybody gets to be first and last at some point.
const sellerAt = (s, turn) => [2, 1, 0, 3][(turn + s.round) % seats]
const packTime = s => (s.people.filter(Boolean).length > 1 ? 30 : 60) * second
const judgeTime = s => (s.people.filter(Boolean).length > 1 ? 20 : 30) * second

function setPerson(s, id, active) {
  if (s.people[id] === active) return
  s.people[id] = active
  s.cats[id].next = s.tick + second
}

function startRound(s) {
  s.phase = PACK
  s.clock = s.turn = 0
  s.seller = -1
  const menu = s.menu.filter(f => f >= 0)
  s.wish = s.wishes && !lastRound(s) ? anyOf(s, menu.filter(f => f !== s.wish)) : -1
  for (const c of s.cats) {
    for (let i = 0; i < 4; i++) if (c.pick === i || !s.round) c.ice[i] = deal(s, c, menu)
    c.pick = c.trick = c.claim = -1
    c.ready = c.vote = 0
    c.next = s.tick + Math.round((1.4 + 2.8 * random(s)) * second)
  }
  emit(s, 'round', -1, s.round, newsNow(s))
}

// A bit less than half of the ice box is real fish.
function deal(s, c, menu) {
  let thing
  do thing = chance(s, .42) ? anyOf(s, menu) : fishes + Math.floor(random(s) * (things.length - fishes))
  while (c.ice.includes(thing))
  return thing
}

function stepNight(s, hands) {
  s.events.length = 0
  if (s.winner >= 0) return s.events
  s.tick++
  s.clock++
  for (let id = 0; id < 3; id++) if (hands[id] && s.people[id]) useHand(s, s.cats[id], hands[id])
  for (const c of s.cats) {
    if (c.shown) c.shown--
    if (!personAt(s, c.id)) think(s, c)
  }
  if (s.phase === PACK) stepPack(s)
  else if (s.phase === SERVE) { if (s.clock >= serveTime) startJudging(s) }
  else if (s.phase === JUDGE) stepJudge(s)
  else if (s.phase === REVEAL) stepReveal(s)
  else if (s.clock >= tallyTime) endRound(s)
  return s.events
}

function stepPack(s) {
  if (s.clock >= packTime(s)) for (const c of s.cats) if (!c.ready) packFor(s, c)
  const last = Math.max(...s.cats.map(c => c.ready || Infinity))
  if (s.tick >= last + .7 * second) serve(s)
}

function serve(s) {
  const c = s.cats[s.seller = sellerAt(s, s.turn)], thing = c.ice[c.pick]
  s.phase = SERVE
  s.clock = 0
  Object.assign(s.dish, { thing, trick: c.trick, claim: c.claim, price: priceOf(s, c.claim), lie: thing !== c.claim, tells: 0, omen: 0 })
  signsOf(thing, c.trick).forEach((v, k) => { s.dish.signs[k] = v })
  for (const cat of s.cats) {
    cat.vote = cat.looks = cat.twitch = cat.shown = cat.change = 0
    cat.seen.fill(-1)
  }
  emit(s, 'serve', s.seller, s.dish.claim, s.dish.price)
}

function startJudging(s) {
  s.phase = JUDGE
  s.clock = 0
  const { dish } = s, c = s.cats[s.seller]
  // The giant catfish feels it when somebody lies. Mostly.
  if (s.place === 2) dish.omen = chance(s, dish.lie ? .75 : .15) ? 1 : 0
  planTells(s, c)
  for (const cat of s.cats) if (cat !== c) planJudging(s, cat)
  emit(s, 'judge', s.seller, dish.omen)
}

// In the rain nothing smells, and in the dark you can't see a face.
const canLook = (s, k) => !(k === SMELL && newsNow(s) === RAIN)
const freeLooks = s => newsNow(s) === SHARP ? 2 : 1
const lookPrice = (s, c, k) => hasCharm(s, c, k) ? 0 : Math.max(0, c.looks + 1 - freeLooks(s))
function look(s, c, k) {
  const cost = lookPrice(s, c, k)
  if (s.phase !== JUDGE || c.id === s.seller || c.vote || !canLook(s, k) || c.seen[k] >= 0 || c.coins < cost) return false
  c.coins -= cost
  if (!hasCharm(s, c, k)) c.looks++
  const sign = s.dish.signs[k]
  // Sound carries over the quiet river: there, everybody hears everything.
  if (s.place === 1) for (const cat of s.cats) { if (cat.id !== s.seller) cat.seen[k] = sign }
  else c.seen[k] = sign
  emit(s, 'look', c.id, k, sign)
  if (cost) emit(s, 'cost', c.id, cost)
  return true
}
const caughtOut = (s, c) => c.seen.some((v, k) => v >= 0 && v !== things[s.dish.claim].signs[k])

function vote(s, c, what) {
  if (s.phase !== JUDGE || c.id === s.seller || c.vote) return
  c.vote = what
  emit(s, 'vote', c.id)
}

function stepJudge(s) {
  const c = s.cats[s.seller]
  stepFace(s, c)
  const judges = s.cats.filter(cat => cat !== c)
  if (s.clock >= judgeTime(s) || (s.clock > second && judges.every(cat => cat.vote))) {
    s.phase = REVEAL
    s.clock = 0
    c.twitch = 0
    emit(s, 'votes', s.seller)
  }
}

// A liar's ear twitches. Whoever taps his face in the mirror in time keeps it
// still. Tap it for no reason and it twitches: honest cats can fool people too.
const twitchTime = s => Math.round((1.05 - .03 * Math.min(8, s.night) + .3 * s.ease) * second)
function planTells(s, c) {
  const { dish } = s
  c.soon = c.twitch = 0
  if (personAt(s, c.id)) {
    if (dish.lie) c.soon = s.tick + Math.round((1 + 1.4 * random(s)) * second)
    return
  }
  const cat = localAt(s, c.id), shaky = newsNow(s) === HICCUPS
  if (chance(s, shaky ? .85 : dish.lie ? cat.nerve : cat.jumpy)) c.soon = s.tick + Math.round((.7 + 2.6 * random(s)) * second)
}
function showTell(s, c) {
  c.twitch = 0
  c.shown = Math.round(1.1 * second)
  s.dish.tells++
  emit(s, 'tell', c.id)
}
function stepFace(s, c) {
  if (newsNow(s) === HICCUPS && personAt(s, c.id) && !c.soon && !c.twitch) c.soon = s.tick + 2 * second
  if (c.twitch && s.tick >= c.twitch) {
    showTell(s, c)
    c.soon = s.tick + Math.round((1.8 + 1.5 * random(s)) * second)
  }
  if (!c.soon || s.tick < c.soon) return
  c.soon = 0
  if (!personAt(s, c.id)) {
    showTell(s, c)
    if (s.dish.lie && s.dish.tells < 2 && chance(s, localAt(s, c.id).nerve - .3)) c.soon = s.tick + Math.round((2.5 + 2 * random(s)) * second)
    return
  }
  c.twitch = s.tick + twitchTime(s) + (hasCharm(s, c, COOL) ? Math.round(.5 * second) : 0)
  emit(s, 'twitch', c.id)
}
function touchFace(s, c) {
  if (s.phase !== JUDGE || c.id !== s.seller || c.shown) return
  if (!c.twitch) return showTell(s, c)
  c.twitch = 0
  c.soon = s.tick + Math.round((1.4 + 1.6 * random(s)) * second)
  emit(s, 'calm', c.id)
}

function stepReveal(s) {
  const { dish } = s
  if (s.clock === Math.round(.9 * second)) emit(s, 'drum')
  if (s.clock === lidTime) emit(s, 'lid', s.seller, dish.thing, dish.lie ? 1 : 0)
  if (s.clock === payTime) pay(s)
  if (s.clock === eatTime && eater(s) >= 0) emit(s, 'eat', eater(s), dish.thing, isFish(dish.thing) && !dish.lie ? 1 : 0)
  if (s.clock >= revealTime) nextDish(s)
}

// Right: you win the price. Wrong: you lose it to the seller. An honest cat
// also gets paid once for his fish, as soon as somebody buys it.
function pay(s) {
  const { dish } = s, seller = s.cats[s.seller]
  let sold = false
  for (const c of s.cats) {
    if (c === seller || !c.vote) continue
    const right = (c.vote === BUY) !== dish.lie
    if (right) {
      const won = dish.lie ? Math.min(dish.price, seller.coins) : dish.price
      if (dish.lie) give(s, seller, -won)
      else sold = true
      give(s, c, won)
      c.right++
    } else {
      const lost = Math.min(dish.price, c.coins)
      give(s, c, -lost)
      give(s, seller, lost)
      if (dish.lie) seller.fooled++
    }
    if (dish.tells && c.id !== s.seller) c.doubt[s.seller] = clamp(c.doubt[s.seller] + (dish.lie ? -.25 : .3), 0, .9)
  }
  if (sold) give(s, seller, dish.price * (hasCharm(s, seller, HONEST) ? 2 : 1))
  if (dish.lie && s.cats.some(c => c.vote === LIAR)) seller.caught++
  seller.past.shift()
  seller.past.push(dish.lie ? 0 : 1)
  for (const c of s.cats) emit(s, 'pay', c.id, c.change)
}
// Somebody has to eat it: a liar who got caught, or else the first buyer.
function eater(s) {
  const { dish } = s, judges = s.cats.filter(c => c.id !== s.seller)
  if (dish.lie && judges.some(c => c.vote === LIAR)) return s.seller
  return judges.find(c => c.vote === BUY)?.id ?? -1
}
function give(s, c, n) {
  c.coins += n
  c.change += n
}

function nextDish(s) {
  s.turn++
  if (s.turn < seats) return serve(s)
  s.phase = TALLY
  s.clock = 0
  s.seller = -1
  // At the last table the worst liar gets swallowed, and loses a third.
  if (s.place === 2 && lastRound(s)) {
    const worst = s.cats.reduce((a, b) => b.caught > a.caught ? b : a)
    if (worst.caught) {
      const lost = Math.ceil(worst.coins / 3)
      worst.coins -= lost
      emit(s, 'swallow', worst.id, lost)
    }
  }
  emit(s, 'tally', -1, s.round)
}
function endRound(s) {
  if (!lastRound(s)) {
    s.round++
    return startRound(s)
  }
  s.winner = s.cats.reduce((a, b) => b.coins > a.coins ? b : a).id
  emit(s, 'over', s.winner)
}
