// Everything that lies on top of the picture: what to do right now, the ice
// box, the stories, the tools, the two big signs and the mirror.
const called = {
  sardine: 'a sardine', crab: 'a crab', octopus: 'an octopus', oyster: 'an oyster', salmon: 'a salmon', eel: 'an eel', lobster: 'a lobster', koi: 'a golden koi',
  boot: 'an old boot', sock: 'a stinky sock', duck: 'a rubber duck', clock: 'an alarm clock', rat: 'a rat', puffer: 'a puffer fish', can: 'a tin can', bone: 'a fish bone',
  toycrab: 'a toy crab', frog: 'a fat frog', slime: 'slime', mouse: 'a toy mouse'
}
const nameOf = thing => called[things[thing].name]
const newsText = ['', 'Rain! No sniffing', 'Lights out! Faces hidden', 'Hiccups! Everybody twitches', 'Two free clues!']
const placeText = ['The alley in the rain', 'The quiet river', 'The giant catfish']
const placeRule = ['', 'Everyone shares clues', 'A frown can mean trouble']
const toolNames = ['shake', 'sniff', 'knock']

// What's new, and on which night: a headline, two lines, a few pictures.
const freshNews = {
  2: ['Double price', ['This fish pays double now.', 'Watch for gold prices.'], [['wish'], ['ui/coin'], ['ui/coin']]],
  3: ['Three tricks', ['Tap a trick before a card.', 'It changes one clue.'], [['ui/cotton', 'mark/soft', 'soft'], ['ui/lemon', 'mark/nothing', 'no smell'], ['ui/musicbox', 'mark/still', 'still']]],
  4: ['The quiet river', ['Everyone shares clues.', 'Watch the other cats!'], [['ui/shake'], ['mark/wet'], ['mark/scratch']]],
  5: ['Hiccups!', ['Even honest cats twitch.', 'Check the clues!'], [['face/red/tell'], ['face/green/tell'], ['face/blue/tell']]],
  6: ['Lights out', ['Two free clues this round.', 'Faces hide in the dark.'], [['face/red/blink'], ['ui/sniff'], ['ui/candle']]],
  7: ['The giant catfish', ['A frown can mean a lie.', 'He eats the worst liar!'], [['ui/sniff'], ['ui/cross'], ['ui/coin']]]
}
function makePanels(pen, controls, game, table, paint) {
  let glass = [0, 0, 1536, 1024], world = glass, L = 0, R = 1536, T = 0, B = 1024, clock = 0, seconds = 0
  const shown = {}
  let had = { coins: 0, at: -9 }
  const panels = { draw, set, banner: '' }
  function set(rect, view, safe) {
    glass = rect
    world = view
    L = rect[0] + safe.left
    R = rect[0] + rect[2] - safe.right
    T = rect[1] + safe.top
    B = rect[1] + rect[3] - safe.bottom
  }
  const over = (x, y) => [glass[0] + (x - world[0]) / world[2] * glass[2], glass[1] + (y - world[1]) / world[3] * glass[3]]
  const fit = (name, w, h = w) => { const p = pen.find(name); return p ? Math.min(w / p.w, h / p.h) : 1 }
  // How long something has been on the screen, so it can hop in.
  function age(name) {
    const at = shown[name]
    if (!at || at.last < clock - .1) shown[name] = { from: clock, last: clock }
    else at.last = clock
    return clock - shown[name].from
  }
  function box(x, y, w, h, tint = [.09, .05, .08], alpha = .78) {
    pen.put('soft/dot', x, y, { sx: w / 8, sy: (h - 12) / 8, tint, alpha })
    pen.put('soft/dot', x, y, { sx: (w - 12) / 8, sy: h / 8, tint, alpha })
  }
  function purse(x, y, coins, o = {}) {
    const size = o.size || 'm', k = (size === 'l' ? 1.15 : .8) * (o.hop || 1), w = pen.wide(coins, size) + 86 * k
    box(x, y, w + 16, 70 * k)
    pen.put('ui/coin', x - w / 2 + 34 * k, y, { scale: fit('ui/coin', 62 * k) })
    pen.say(coins, x + 36 * k, y + 3, size)
    if (o.crown) pen.put('ui/crown', x, y - 34 * k, { scale: fit('ui/crown', 96 * k), ay: 1, turn: .05 * Math.sin(clock * 2) })
  }

  const shortReveal = () => game.s.phase === REVEAL && glass[3] < 990
  function banner(text, o = {}) {
    if (!text) return
    const t = bounce(age('banner' + (o.key || text)) / .35), x = (L + R) / 2, y = T + (shortReveal() ? 48 : 62) - 150 * (1 - t)
    // Keep the cloth between the night number and the player's coins.
    const limit = Math.max(320, (R - L - 476) * .86 - 150)
    const size = pen.wide(text, 'm') > limit ? 's' : 'm'
    const width = pen.wide(text, size), w = Math.min(limit, width) + 150
    const cloth = pen.find('ui/banner')
    if (cloth) pen.put('ui/banner', x, y, { sx: Math.max(.5, w / (cloth.w * .86)), sy: shortReveal() ? .47 : .62 })
    else box(x, y, w - 60, 78, [.5, .1, .12], .92)
    pen.say(text, x, y + 6, size, { tint: o.tint, scale: Math.min(1, limit / width) })
    if (o.time != null) {
      const long = (w - 120) * clamp(o.time, 0, 1)
      pen.put('soft/dot', x, y + 58, { sx: (w - 112) / 8, sy: 2.2, tint: [.1, .05, .07], alpha: .8 })
      pen.put('soft/dot', x - (w - 120) / 2, y + 58, { ax: 0, sx: long / 8, sy: 1.2, tint: o.time < .3 ? [1, .3, .2] : [1, .8, .35] })
    }
  }

  function sign(name, piece, text, x, y, w, what, which, o = {}) {
    const k = controls.button(name, x, y, w, w * .4, what, which) * (o.scale ?? 1), hop = bounce(age('sign' + name + (o.key ?? '')) / .3)
    const p = pen.find(piece), s = p ? w / p.w : 1
    if (p) pen.put(piece, x, y - 200 * (1 - hop), { scale: s * k, alpha: o.alpha ?? 1, tint: o.tint })
    else box(x, y, w * k, w * .36 * k, piece.endsWith('green') ? [.2, .45, .2] : piece.endsWith('red') ? [.65, .13, .12] : [.4, .25, .14], .95)
    pen.say(text, x, y - 200 * (1 - hop) + (p ? p.h * s * .11 : 4), o.size || 'm', { scale: k * Math.min(o.letters ?? 1, (w - 64) / pen.wide(text, o.size || 'm')), alpha: o.alpha ?? 1 })
  }

  // What he says it is: a picture, so nobody has to read.
  function bubble(s) {
    const id = s.seller, mine = id === game.seat, { dish } = s, t = s.phase === SERVE ? (s.clock - 14) / 18 : 1
    if (mine || t <= 0) return
    const [hx, hy] = over(...table.headOf(id)), slot = table.slotOf(id)
    const lake = s.place === 2
    let flip = slot === 2, x, y, k = bounce(t)
    if (lake && (slot === 0 && hx - L > 390 || slot === 2 && R - hx > 390)) {
      // On wide phones there's room for the full bounce outside the end seats.
      flip = slot === 0
      x = hx + (flip ? -240 : 230)
      y = 430
      k *= .87
    } else if (lake) {
      // Stay in the gap between faces. Follow the bank's slide in world.js
      // so the bubble always opens below the fish, whatever his expression.
      x = slot === 0 ? 510 : 920
      y = 422 + .75 * Math.max(0, glass[1])
      k *= .75
    } else {
      x = clamp(hx + (flip ? -262 : 262), L + 170, R - 170)
      y = Math.max(T + 215, hy + 40)
    }
    const p = pen.find('ui/bubble'), double = dish.price > things[dish.claim].price
    if (p) pen.put('ui/bubble', x, y, { scale: k * 300 / p.w, flip })
    else box(x, y, 290 * k, 200 * k, [1, .95, .84], .96)
    const fish = 'thing/' + things[dish.claim].name
    pen.put(fish, x - 48 * k, y - 22 * k, { scale: k * fit(fish, 160, 120) })
    const coinX = x + (lake && dish.price >= 10 ? 62 : 72) * k
    pen.put('ui/coin', coinX, y - 44 * k, { scale: k * fit('ui/coin', 62) })
    pen.say(dish.price, coinX + 2 * k, y + 14 * k, 'm', { scale: k * (double ? 1.15 + .08 * Math.sin(clock * 7) : 1), tint: double ? [1, .75, .3] : null })
  }

  // Three columns: how it should be, and what we found out.
  function column(k, x, wanted, found, o) {
    pen.put(markName(k, wanted), x, B - (o.tools ? 270 : 208), { scale: fit(markName(k, wanted), 86) })
    if (found < 0) return false
    const hop = bounce((age('found' + o.key + k) - (o.wait || 0)) / .3), right = found === wanted
    pen.put(markName(k, found), x, B - 84, { scale: hop * fit(markName(k, found), 112) })
    pen.put(right ? 'ui/tick' : 'ui/cross', x + 34, B - 46, { scale: hop * fit('ui/tick', 74), turn: .1 * Math.sin(clock * 3) })
    return true
  }
  function tools(s, c) {
    const { signs, name } = things[s.dish.claim], seen = c.seen, x = L + 84, hop = ease(age('tools') / .3)
    box(x + 138 + 420 * (hop - 1), B - 288, 424, 150, [.13, .07, .09], .84)
    pen.say(name + ' clues', x + 138 + 420 * (hop - 1), B - 336, 's', { scale: .9 })
    for (let k = 0; k < 3; k++) {
      const cx = x + k * 138, cost = lookPrice(s, c, k), can = canLook(s, k) && !c.vote && c.coins >= cost
      if (column(k, cx, signs[k], seen[k], { key: s.round * 4 + s.turn, wait: .75, tools: true })) continue
      const press = can ? controls.button('look' + k, cx, B - 84, 130, 130, hand.look, k) : 1
      pen.put('ui/' + toolNames[k], cx, B - 84, { scale: press * fit('ui/shake', 128) * ease((age('tools') - .06 * k) / .25), tint: can ? null : [.35, .33, .4], turn: can && !c.looks ? .05 * Math.sin(clock * 5 + k) : 0 })
      if (cost && can) {
        pen.put('ui/coin', cx + 44, B - 128, { scale: fit('ui/coin', 46) })
        pen.say(cost, cx + 44, B - 126, 's', { scale: .8 })
      } else if (can) {
        box(cx, B - 26, 96, 36, [.07, .16, .06], .88)
        pen.say('free', cx, B - 24, 's', { scale: .7, tint: [.65, 1, .55] })
      }
    }
  }
  function choice(s, c) {
    const x = R - 178, both = [[BUY, 'buy', 'ui/green', 'BUY', B - 236], [LIAR, 'liar', 'ui/red', 'LIAR!', B - 82]]
    for (const [which, name, piece, text, y] of both) {
      const chosen = c.vote === which
      if (c.vote && !chosen) continue
      if (chosen) sign(name, piece, text, x, y, 316, 'none', 0, { key: s.turn, size: 'l', letters: .82, scale: 1.04 })
      else sign(name, piece, text, x, y, 316, hand.vote, which, { key: s.turn, size: 'l', letters: .82 })
    }
  }

  // What I said stays there until we know whether I was right.
  function mine(s, c) {
    if (!c.vote || s.clock > 5 * second) return
    const buy = c.vote === BUY, p = pen.find(buy ? 'ui/green' : 'ui/red'), x = R - 178, y = B - (buy ? 236 : 82), right = buy !== s.dish.lie
    if (p) pen.put(buy ? 'ui/green' : 'ui/red', x, y, { scale: 316 * 1.04 / p.w })
    pen.say(buy ? 'BUY' : 'LIAR!', x, y + (p ? p.h * 316 / p.w * .11 : 4), 'l', { scale: .85 })
    if (s.clock <= lidTime) return
    const k = bounce((s.clock - lidTime) / second / .3)
    pen.put(right ? 'ui/tick' : 'ui/cross', x - 152, y - 44, { scale: k * fit('ui/tick', 124), turn: .08 * Math.sin(clock * 4) })
  }

  // My own face, so I see my ear before the others do.
  function mirror(s, c) {
    const x = R - 176, y = B - 214, hop = bounce(age('mirror') / .4), press = controls.button('face', x, y + 10, 330, 400, hand.face), alarm = c.twitch > 0
    const jump = alarm ? 5 * Math.sin(clock * 55) : 0, face = c.shown ? 'tell' : alarm ? 'twitch' : clock % 4 < .13 ? 'blink' : 'calm'
    if (alarm) pen.put('soft/spot', x, y, { scale: 4.4 + .3 * Math.sin(clock * 20), tint: [1, .3, .15], alpha: .8, add: true })
    // The glass sits in the upper part of the frame, our face goes right into it.
    const p = pen.find('ui/mirror'), k = (p ? 440 / p.h : 1) * hop * press
    if (p) pen.put('ui/mirror', x + jump, y, { scale: k, ay: .385 })
    pen.put('face/' + cuffs[game.seat] + '/' + face, x + jump, y, { scale: p ? k * p.w * .6 / (pen.find('face/' + cuffs[game.seat] + '/' + face)?.w || 1) : 1 })
    const word = alarm ? 'Tap!' : c.shown ? (s.dish.lie ? 'Oops!' : 'Got them?') : ''
    if (word) {
      box(x, y + 154, 280, 76)
      pen.say(word, x, y + 154, 'm', { scale: alarm ? 1.2 + .1 * Math.sin(clock * 20) : .84 })
    }
  }
  function secret(s) {
    const { claim, signs } = s.dish, x = L + 84
    box(x + 138, B - 226, 424, 150, [.13, .07, .09], .84)
    pen.say('you say: ' + things[claim].name, x + 138, B - 280, 's', { scale: .9 })
    for (let k = 0; k < 3; k++) {
      const found = s.cats.some(c => c.id !== s.seller && c.seen[k] >= 0)
      column(k, x + k * 138, things[claim].signs[k], signs[k], { key: 'mine' + s.round })
      if (found) pen.put('soft/spot', x + k * 138, B - 84, { scale: 1.7, tint: signs[k] === things[claim].signs[k] ? [.5, 1, .5] : [1, .25, .15], alpha: .55 + .3 * Math.sin(clock * 8), add: true })
    }
  }

  function pack(s, c) {
    const middle = (L + R) / 2
    if (c.ready) return
    if (c.pick < 0) {
      const p = pen.find('ui/crate'), w = Math.min(1290, R - L - 10), up = ease(age('crate') / .4), high = p ? p.h * w / p.w : 330, y = B + 20 - high * .69 + 480 * (1 - up)
      if (p) pen.put('ui/crate', middle, B + 20 + 480 * (1 - up), { ay: 1, scale: w / p.w })
      else box(middle, y, w, 330, [.45, .28, .16], .95)
      for (let i = 0; i < 4; i++) {
        const x = middle + (i - 1.5) * w * .206, thing = c.ice[i], name = 'thing/' + things[thing].name, k = controls.button('pick' + i, x, Math.min(B - 165, y + 20), w * .2, 330, hand.pick, i)
        const hop = bounce((age('crate') - .2 - .07 * i) / .3)
        pen.put('soft/spot', x, y + 26, { sx: 1.9, sy: .5, tint: [.05, .1, .2], alpha: .6 })
        pen.put(name, x, y + 36, { ay: 1, scale: k * hop * fit(name, w * .19, 220) })
        if (isFish(thing)) price(x, y + 84, priceOf(s, thing), thing === s.wish)
      }
      return
    }
    const thing = c.ice[c.pick], menu = s.menu.filter(f => f >= 0), wide = Math.min(228, (R - L - 24) / menu.length), y = B - 405, now = signsOf(thing, c.trick)
    menu.forEach((claim, i) => {
      const x = middle + (i - (menu.length - 1) / 2) * wide, hop = bounce((age('cards') - .05 * i) / .3), k = controls.button('claim' + i, x, y, wide - 6, 306, hand.claim, i) * hop
      const name = 'thing/' + things[claim].name, card = pen.find('ui/card'), true_ = claim === thing
      if (true_) pen.put('soft/spot', x, y, { scale: 3.6 * k, tint: [1, .8, .3], alpha: .8, add: true })
      if (card) pen.put('ui/card', x, y, { sx: k * (wide - 12) / card.w, sy: k * 306 / card.h })
      else box(x, y, (wide - 12) * k, 300 * k, [.96, .9, .76], .97)
      pen.put(name, x, y - 48 * k, { scale: k * fit(name, wide * .74, 130) })
      if (true_) pen.say('true', x, y - 142 * k, 's', { scale: k, tint: [.62, 1, .5] })
      price(x, y + 44 * k, priceOf(s, claim), claim === s.wish, k)
      for (let n = 0; n < 3; n++) {
        const good = things[claim].signs[n] === now[n], at = x + (n - 1) * wide * .29
        pen.put(markName(n, things[claim].signs[n]), at, y + 104 * k, { scale: k * fit(markName(0, 0), wide * .25), tint: good ? null : [.62, .5, .5] })
        pen.put(good ? 'ui/tick' : 'ui/cross', at + 12, y + 124 * k, { scale: k * fit('ui/tick', wide * .17) })
      }
    })
    controls.button('back', table.front()[0], B - 110, 380, 190, hand.back)
    if (s.tricky) for (let i = 0; i < 3; i++) {
      const x = L + 90 + i * 140, left = c.tools[i], on = c.trick === i, helps = things[thing].signs[i] !== 0
      const k = left && helps ? controls.button('trick' + i, x, B - 92, 134, 134, hand.trick, i) : 1
      if (on) pen.put('soft/spot', x, B - 92, { scale: 2.1, tint: [1, .85, .3], alpha: .9, add: true })
      pen.put('ui/' + ['cotton', 'lemon', 'musicbox'][i], x, B - 92 - (on ? 12 : 0), { scale: k * fit('ui/' + ['cotton', 'lemon', 'musicbox'][i], 122), tint: left && helps ? null : [.35, .33, .4] })
      pen.put(markName(i, 0), x + 42, B - 48, { scale: fit(markName(0, 0), 56), tint: left && helps ? null : [.45, .43, .5] })
    }
  }
  function price(x, y, n, double, k = 1) {
    const w = pen.wide(n, 's') + 48
    box(x, y, (w + 10) * k, 46 * k, double ? [.55, .2, .05] : [.1, .06, .09], .85)
    pen.put('ui/coin', x - (w / 2 - 20) * k, y, { scale: k * fit('ui/coin', 42) })
    pen.say(n, x + 20 * k, y + 3, 's', { scale: k, tint: double ? [1, .85, .4] : null })
  }

  // In a cropped view, stack each vote under its total beside the face.
  // Use the safe width so no sign changes sides halfway through the zoom.
  function revealLabel(slot, x, vote = false) {
    const narrow = R - L < 1680
    // With less space, tuck the first pair under the night number and
    // the last pair in the gap between the middle and right cats.
    if (narrow && slot === 0) return vote ? [L + 132, T + 144] : [L + 342, T + 154]
    const y = T + (narrow && slot === 1 ? 250 : 208) + (vote ? 88 : 0)
    if (slot === 1) return [x - (game.s.place === 2 ? 204 : 246), y]
    if (narrow) return [x - 254, y]
    return [clamp(x + (slot ? 242 : -228), L + 132, R - 132), y]
  }

  function verdicts(s) {
    const t = s.clock / second
    if (t > 4.9) return
    let left = null
    // From left to right, so the middle sign can clear its neighbour on tablets.
    for (const id of s.cats.map((_, id) => id).sort((a, b) => table.slotOf(a) - table.slotOf(b))) {
      const c = s.cats[id], slot = table.slotOf(id)
      if (id === game.seat || id === s.seller || !c.vote) continue
      const k = bounce((t - .1 * id) / .28), buy = c.vote === BUY, sign = buy ? 'ui/green' : 'ui/red', p = pen.find(sign)
      const [x, y] = over(...table.headOf(id))
      let side, at
      if (shortReveal()) {
        [side, at] = revealLabel(slot, x, true)
      } else {
        // The lake kitten's right eyelid reaches farther into the gap.
        side = x + (table.who(id) === 'tiny' ? 218 : [194, -222, -194][slot])
        at = Math.max(T + 215, y + 30)
        if (slot === 0) left = at
        if (slot === 1 && left != null) at = Math.min(at, left - 92)
      }
      if (p) pen.put(sign, side, at, { scale: k * 236 / p.w, turn: .05 * Math.sin(clock * 3 + id) })
      pen.say(buy ? 'buy' : 'liar!', side, at + 8, 'm', { scale: k * .9 })
    }
  }

  function purseAt(id) {
    const head = table.headOf(id), [x, y] = over(...head), slot = table.slotOf(id)
    if (shortReveal()) return revealLabel(slot, x)
    // Above the head, or beside it where the banner hangs too low.
    if (head[1] - 34 > T + 150) return [x, Math.max(T + 160, y - 34)]
    return slot === 1 ? [x - 262, Math.max(T + 178, y + 20)] : [x + (slot ? 118 : -60), T + 164]
  }
  function purses(s) {
    const top = Math.max(...s.cats.map(c => c.coins)), alone = s.cats.filter(c => c.coins === top).length === 1
    s.cats.forEach((c, id) => {
      if (id === game.seat) return
      const [x, y] = purseAt(id)
      purse(x, y, c.coins, { crown: alone && c.coins === top })
      // What he's just trying, and on the river also what he found out.
      const l = table.looks[id], t = table.clock - l.at
      if (s.phase === JUDGE && t < 2) {
        const k = bounce(t / .25) * (1 - smooth((t - 1.75) / .25))
        pen.put('ui/' + toolNames[l.k], x - 104, y - 4, { scale: k * fit('ui/shake', 84), turn: .16 * Math.sin(t * 16) * Math.max(0, 1 - t) })
        if (s.place === 1 && t > .8) pen.put(markName(l.k, l.sign), x - 104, y + 84, { scale: k * bounce((t - .8) / .25) * fit(markName(0, 0), 84) })
      }
      // Who has decided already rings a little bell.
      if (s.phase === JUDGE && c.vote) pen.put('ui/bell', x + 92, y - 4, { scale: fit('ui/bell', 58) * bounce(age('voted' + id + s.turn) / .3), turn: .12 * Math.sin(clock * 9) * Math.max(0, 1 - age('voted' + id + s.turn)) })
    })
    const mine = s.cats[game.seat]
    // It hops when coins land in it.
    if (mine.coins !== had.coins) had = { coins: mine.coins, at: clock + (mine.coins > had.coins ? .45 : 0) }
    const hop = clock - had.at
    purse(R - 120, T + 58, mine.coins, { size: 'l', crown: false, hop: hop > 0 && hop < .4 ? 1 + .16 * Math.sin(hop / .4 * Math.PI) : 1 })
    if (alone && mine.coins === top) pen.put('ui/crown', R - 120, T + 112, { scale: fit('ui/crown', 100), ay: 0 })
    const press = game.phase === 'over' ? 1 : controls.button('menu', L + 118, T + 60, 230, 120, 'menu')
    box(L + 118, T + 46, 210 * press, 78 * press)
    pen.say('Night ' + s.night, L + 118, T + 34, 's')
    pen.say(lastRound(s) ? 'last round' : 'round ' + (s.round + 1), L + 118, T + 64, 's', { scale: .78, tint: [1, .8, .5] })
  }
  function flying() {
    for (const c of table.coins) {
      const t = (table.clock - c.at) / .6
      if (t < 0 || t > 1) continue
      const [x0, y0] = over(...c.from), [x1, y1] = over(...c.to), k = smooth(t)
      pen.put('ui/coin', lerp(x0, x1, k), lerp(y0, y1, k) - 150 * Math.sin(t * Math.PI), { scale: fit('ui/coin', 58), sx: Math.cos(c.spin + t * 12) })
    }
    for (const n of table.notes) {
      const t = table.clock - n.at, [x, y] = over(n.x, n.y)
      pen.say(n.text, x, y - 60 * ease(t), 'l', { scale: bounce(t / .25) * .9, alpha: 1 - smooth((t - 1.4) / .5), tint: n.good ? [.62, 1, .5] : [1, .42, .34] })
    }
  }

  function headline(s) {
    const c = s.cats[game.seat], { dish } = s, t = s.clock / second, many = s.people.filter(Boolean).length > 1
    if (s.phase === PACK) {
      const news = newsNow(s)
      if (t < 1.65 && c.pick < 0) {
        if (news) return banner(newsText[news])
        if (lastRound(s)) return banner('All prices double!')
        if (!s.round) return banner('Night ' + s.night + ': ' + placeText[s.place])
        return banner('Round ' + (s.round + 1))
      }
      if (t < 2.9 && !s.round && placeRule[s.place] && c.pick < 0) return banner(placeRule[s.place])
      if (c.ready) return banner(s.cats.filter(cat => cat.ready).length + ' of 4 ready', { key: 'ready' })
      return banner(c.pick < 0 ? 'Pick one to hide' : 'Now say what it is', many ? { time: 1 - s.clock / packTime(s) } : {})
    }
    if (s.phase === SERVE || s.phase === JUDGE) {
      const time = s.phase === JUDGE && many ? { time: 1 - s.clock / judgeTime(s) } : {}
      if (s.seller === game.seat) {
        if (s.phase === SERVE) return banner('You say ' + nameOf(dish.claim))
        return banner(dish.lie || newsNow(s) === HICCUPS ? 'Tap when your ear twitches!' : 'Tap to fake a twitch', time)
      }
      if (s.phase === SERVE) return banner("It's " + nameOf(dish.claim) + '!')
      if (c.vote) return banner(s.cats.filter(cat => cat.vote).length + ' of 3 votes', { ...time, key: 'votes' })
      const busy = table.act && table.clock - table.act.at < .95
      if (caughtOut(s, c) && !busy) return banner("Clues don't match!", { ...time, tint: [1, .7, .5] })
      if (s.night === 1 && c.seen.every(v => v < 0)) return banner('Shake, sniff or knock!', time)
      return banner(s.night === 1 ? 'Buy or call liar?' : 'Is it really ' + nameOf(dish.claim) + '?', time)
    }
    if (s.phase === REVEAL && s.clock > lidTime && s.seller === game.seat && dish.lie) {
      const judges = s.cats.filter(o => o !== c && o.vote), sharp = judges.filter(o => o.vote === LIAR).length
      return banner(!sharp ? 'Nobody noticed!' : sharp === judges.length ? 'They caught you!' : sharp === 1 ? 'Only one noticed!' : 'One still believed you!', { tint: sharp < 2 ? [.8, 1, .7] : [1, .75, .5] })
    }
    if (s.phase === REVEAL && s.clock > lidTime) return banner(dish.lie ? "Liar! It's " + nameOf(dish.thing) + '!' : "It's true: " + nameOf(dish.thing) + '!', { tint: dish.lie ? [1, .75, .5] : [.8, 1, .7] })
    if (s.phase === TALLY) banner(lastRound(s) ? table.gulp && table.clock - table.gulp < 3 ? 'The worst liar gets swallowed!' : 'The night is over' : 'Next round!')
  }

  // Four pictures that say it all.
  function lesson() {
    const middle = (L + R) / 2, w = Math.min(356, (R - L - 20) / 4), y = (T + B) / 2 - 70, card = pen.find('ui/card')
    box(middle, (T + B) / 2, R - L + 80, B - T + 80, [.05, .03, .06], .6)
    const texts = [['Hide a dish', 'under a lid'], ['Name a fish', 'You can lie!'], ['They vote', 'Buy or liar?'], ['Win with the', 'most coins!']]
    texts.forEach((text, i) => {
      const k = bounce((age('lesson') - .16 * i) / .35), x = middle + (i - 1.5) * w
      if (card) pen.put('ui/card', x, y, { sx: k * (w - 14) / card.w, sy: k * 480 / card.h })
      text.forEach((line, n) => pen.say(line, x, y + (128 + n * 44) * k, 's', { scale: k * Math.min(.86, (w - 74) / pen.wide(line, 's')) }))
      pen.say(i + 1, x - w * .36, y - 172 * k, 'm', { scale: k })
      if (i === 0) {
        pen.put('plate/mine', x, y + 66 * k, { ay: 1, scale: k * .74 })
        pen.put('thing/boot', x + 8, y + 40 * k, { ay: 1, scale: k * .46 })
        pen.put('lid/mine', x - 104 * k, y + 44 * k, { ax: .04, ay: 1, scale: k * .72, turn: -.55 - .08 * Math.sin(clock * 2.4) })
      } else if (i === 1) {
        const p = pen.find('ui/bubble'), other = Math.floor(clock / 1.6) % 3
        pen.put('ui/bubble', x, y - 30 * k, { scale: k * (w * .84) / (p?.w || 1) })
        pen.put('thing/' + ['salmon', 'lobster', 'koi'][other], x, y - 52 * k, { scale: k * fit('thing/' + ['salmon', 'lobster', 'koi'][other], w * .5, 118) })
      } else if (i === 2) {
        for (const [piece, word, dy, way] of [['ui/green', 'buy', -88, 1], ['ui/red', 'liar!', 26, -1]]) {
          pen.put(piece, x, y + dy * k, { scale: k * fit(piece, w * .74, 200), turn: way * .04 * Math.sin(clock * 3) })
          pen.say(word, x, y + (dy + 6) * k, 'm', { scale: k })
        }
      } else {
        for (const [mark, word, dy, tint] of [['ui/tick', '+5', -84, [.62, 1, .5]], ['ui/cross', '-5', 32, [1, .42, .34]]]) {
          pen.put(mark, x - 78 * k, y + dy * k, { scale: k * fit(mark, 96) })
          pen.say(word, x + 12 * k, y + (dy + 4) * k, 'l', { scale: k * .8, tint })
          pen.put('ui/coin', x + 104 * k, y + dy * k, { scale: k * fit('ui/coin', 68) })
        }
      }
    })
    if (age('lesson') > .8) sign('got', 'ui/green', 'Got it!', middle, B - 104, 380, 'got', 0, { size: 'l', letters: .8 })
  }

  // The first time something new comes up, one sheet of paper explains it.
  function fresh(s) {
    const [head, lines, icons] = freshNews[s.night], middle = (L + R) / 2, y = (T + B) / 2 - 50, k = bounce(age('fresh') / .4), p = pen.find('ui/menu')
    box(middle, (T + B) / 2, R - L + 80, B - T + 80, [.05, .03, .06], .6)
    if (p) pen.put('ui/menu', middle, y, { sx: k * 940 / p.w, sy: k * 640 / p.h })
    pen.say(head, middle, y - 142 * k, 'm', { scale: k * Math.min(1.08, 730 / pen.wide(head)) })
    icons.forEach(([icon, mark, word], i) => {
      const name = icon === 'wish' ? 'thing/' + things[s.wish].name : icon
      const x = middle + (i - (icons.length - 1) / 2) * 262 * k
      pen.put(name, x, y - 16 * k, { scale: k * fit(name, 190, 160), turn: .03 * Math.sin(clock * 2 + i) })
      if (mark) pen.put(mark, x + 66 * k, y + 28 * k, { scale: k * fit(mark, 84) })
      if (word) pen.say(word, x, y + 98 * k, 's', { scale: .9 * k, tint: [1, .75, .4] })
    })
    lines.forEach((line, i) => pen.say(line, middle, y + (150 + 48 * i) * k, 's', { scale: k * Math.min(1, 730 / pen.wide(line, 's')) }))
    if (age('fresh') > .7) sign('got', 'ui/green', 'Got it!', middle, B - 92, 360, 'got', 0, { size: 'l', letters: .78 })
  }

  function presents() {
    const middle = (L + R) / 2, n = game.gifts.length, w = Math.min(440, (R - L - 30) / 3), y = (T + B) / 2 + 60
    box(middle, (T + B) / 2, R - L + 80, B - T + 80, [.05, .03, .06], .6)
    banner('Pick a present!', { tint: [1, .9, .5] })
    game.gifts.forEach((i, at) => {
      const { name, text, icon } = charms[i], x = middle + (at - (n - 1) / 2) * w, hop = bounce((age('presents') - .15 * at) / .35), k = hop * controls.button('gift' + at, x, y, w - 20, 560, 'gift', at), card = pen.find('ui/card')
      pen.put('soft/spot', x, y - 60, { scale: 5.2 * k, tint: [1, .75, .3], alpha: .4 + .15 * Math.sin(clock * 3 + at), add: true })
      if (card) pen.put('ui/card', x, y, { sx: k * (w - 24) / card.w, sy: k * 570 / card.h })
      pen.put(icon, x, y - 74 * k, { scale: k * fit(icon, w * .5, 200), turn: .04 * Math.sin(clock * 2 + at * 2) })
      pen.say(name, x, y + 82 * k, 'm', { scale: k * Math.min(1, (w - 90) / pen.wide(name, 'm')), tint: [1, .8, .45] })
      text.forEach((line, j) => pen.say(line, x, y + (140 + 46 * j) * k, 's', { scale: k * Math.min(.95, (w - 90) / pen.wide(line, 's')) }))
    })
  }

  // The board with the code: scan it, read it out, or type a friend's code.
  let printed = null
  function lobby() {
    const room = game.room
    if (!room.status) return room.entry()
    const x = R - 196, y = T + 330, k = bounce(age('lobby') / .4)
    if (!room.connected) {
      room.entry()
      return pen.say(room.line, (L + R) / 2, B - 220, 'm')
    }
    const p = pen.find('ui/menu')
    if (p) pen.put('ui/menu', x, y - 600 * (1 - k), { scale: 372 / p.w })
    else box(x, y, 360, 420, [.96, .9, .76], .97)
    if (room.qr && printed !== room.qr) {
      printed = room.qr
      paint.addSheet('qr-0', printed)
      pen.add('common', 'qr', { pieces: { 'qr/code': [0, 0, 0, printed.width, printed.height, 0, 0] } })
    }
    if (room.qr) pen.put('qr/code', x, y - 14 - 600 * (1 - k), { scale: 232 / printed.width })
    pen.say(room.code, x, y + 134 - 600 * (1 - k), 'm', { scale: 1.1 })
    pen.say(room.line, x, y + 228, 's', { scale: .62 })
    if (room.canType) room.entry(x, y + 282)
    else room.entry()
    room.people.forEach((on, i) => {
      const fx = L + 110, fy = T + 130 + i * 190, face = 'face/' + cuffs[i] + '/calm'
      pen.put(face, fx, fy, { scale: fit(face, 160), tint: on ? null : [.2, .18, .24] })
      if (i === room.seat) pen.say('You', fx, fy + 86, 's')
    })
  }

  function title(s) {
    const middle = (L + R) / 2, t = game.age, p = pen.find('ui/title')
    if (p) {
      // The river cat sits taller. Keep the sign just above its ears, even on a phone.
      const big = Math.min(1.02, (B - T) * .47 / p.h, (R - L) * .62 / p.w), beside = Math.min(big, ((s.place === 1 ? 348 : 408) - T) / p.h, (655 - L) / p.w), left = !game.room.status
      pen.put('ui/title', left ? L + p.w * beside / 2 : middle, T + (left ? 2 : 10) - 500 * (1 - bounce(t / .6)), { ay: 0, scale: left ? beside : big, turn: .012 * Math.sin(clock * 1.1) })
    }
    lobby()
    if (!game.room.status) {
      const k = controls.button('home rules', R - 78, T + 78, 130, 130, 'rules')
      pen.put('ui/badge', R - 78, T + 78, { scale: k * fit('ui/badge', 118) })
      pen.say('?', R - 78, T + 82, 'l', { scale: k * .95 })
    }
    const y = B - 104, choose = game.unlocked > 1 && !game.room.status, list = game.buttons(), n = list.length + (choose ? 1 : 0)
    list.forEach((b, i) => {
      const x = middle + (i + (choose ? 1 : 0) - (n - 1) / 2) * 372
      sign(b.name, b.piece, b.text, x, y, 350, b.name, 0, { size: b.name === 'play' ? 'l' : 'm', letters: b.name === 'play' ? .85 : 1 })
    })
    if (choose) {
      // Every night you've reached can be played again.
      const x = middle - (n - 1) / 2 * 372 - 33
      box(x, y, 282, 100)
      pen.say('Night ' + game.night, x, y - 10, 'm')
      const got = game.won(game.night)
      for (let i = 0; i < 3; i++) pen.put(['ui/crown', 'ui/mirror', 'ui/coin'][i], x + (i - 1) * 46, y + 28, { scale: fit(['ui/crown', 'ui/mirror', 'ui/coin'][i], 34), tint: got >> i & 1 ? null : [.24, .22, .26] })
      for (const [name, way, on] of [['earlier', -1, game.night > 1], ['later', 1, game.night < game.unlocked]]) {
        const k = on ? controls.button(name, x + way * 166, y, 120, 120, name) : 1
        pen.put('ui/badge', x + way * 166, y, { scale: k * fit('ui/badge', 84), tint: on ? null : [.4, .37, .42] })
        pen.say(way < 0 ? '-' : '+', x + way * 166, y + 4, 'm', { scale: k * 1.15, tint: on ? null : [.5, .47, .52] })
      }
    }
  }
  function finish(s) {
    const won = s.winner === game.seat, middle = (L + R) / 2, y = B - 104
    const coins = s.cats[game.seat].coins
    banner(won && s.night === 9 && !game.room?.connected ? 'The whole market is yours!' : 'You have ' + coins + (coins === 1 ? ' coin' : ' coins'), { tint: won ? [1, .9, .5] : null })
    // Three little medals: won, never caught, really rich.
    if (!game.room?.connected && won) game.medals(s).forEach((on, i) => {
      const x = middle + (i - 1) * 262, k = bounce((game.age - .5 - .25 * i) / .35), name = ['ui/crown', 'ui/mirror', 'ui/coin'][i]
      box(x, B - 478, 248 * k, 176 * k)
      pen.put(name, x, B - 496, { scale: k * fit(name, 104), tint: on ? null : [.2, .18, .22] })
      pen.say(['won', 'uncaught', purseFor + ' coins'][i], x, B - 418, 's', { scale: k * .74, tint: on ? [1, .85, .45] : [.74, .69, .7] })
    })
    pen.say(won ? 'You win!' : ['', '1st', '2nd', '3rd', '4th'][1 + s.cats.filter(c => c.coins > coins || c.coins === coins && c.id < game.seat).length] + ' place', middle, B - 300, 'l', { scale: 1.35 * bounce(game.age / .4), wave: x => 7 * Math.sin(clock * 5 + x / 70) })
    if (game.age < 1) return
    for (const [i, b] of game.buttons().entries()) sign(b.name, b.piece, b.text, middle + (i - (game.buttons().length - 1) / 2) * 400, y, 380, b.name, 0, { size: 'm' })
  }

  // The golden arrow points at what a friend would do now.
  function arrow(s) {
    const h = hint(s, game.seat)
    if (!h || (s.night > 2 && controls.idle < 8) || (s.night <= 2 && controls.idle < (s.night === 1 ? 1.2 : 4))) return
    const name = { [hand.pick]: 'pick', [hand.claim]: 'claim', [hand.look]: 'look', [hand.vote]: h.which === BUY ? 'buy' : 'liar', [hand.face]: 'face' }[h.what], b = controls.targets.find(t => t.name === name || t.name === name + h.which)
    if (!b) return
    const bob = 10 * Math.abs(Math.sin(clock * 4)), hop = bounce(age('arrow' + b.name) / .3)
    if (h.what === hand.vote) {
      pen.put('ui/arrow', b.x - b.w / 2 - 6 - bob, b.y, { ay: 1, turn: -Math.PI / 2, scale: fit('ui/arrow', 96) * hop })
    } else if (h.what === hand.look) {
      pen.put('ui/arrow', b.x, b.y - 66 - bob, { ay: 1, scale: fit('ui/arrow', 56) * hop })
    } else {
      const gap = h.what === hand.pick ? 212 : h.what === hand.claim ? 184 : 180
      pen.put('ui/arrow', b.x, b.y - gap - bob, { ay: 1, scale: fit('ui/arrow', 94) * hop })
    }
  }

  // What we've seen of a cat so far. Tap him to look it up.
  function known(s) {
    // The notebook is only reachable on the visible part of a face.
    // Never steal taps through the ice box, cards or the skip gesture.
    if (s.phase === REVEAL || s.phase === TALLY) return
    const min = 44 / controls.unit
    s.cats.forEach((c, id) => {
      if (id === game.seat || personAt(s, id)) return
      const p = pen.find(table.who(id) + '/calm')
      if (!p) return
      const [x, y] = over(p.ox + p.w / 2, p.oy + p.h * .33)
      const w = Math.max(min, p.w * .62), cx = clamp(x, L + w / 2, R - w / 2)
      const top = Math.max(T, y - p.h * .25)
      let bottom = Math.min(B, y + p.h * .25)
      for (const b of controls.targets) {
        if (Math.abs(cx - b.x) < (w + b.w) / 2 && b.y + b.h / 2 > top) bottom = Math.min(bottom, b.y - b.h / 2 - 4)
      }
      if (bottom - top >= min) controls.button('cat' + id, cx, (top + bottom) / 2, w, bottom - top, 'note', id)
    })
    const { id, at } = game.note, t = clock - at, card = pen.find('ui/card')
    if (id < 0 || t > 6 || s.phase === REVEAL) return
    const n = game.seen(table.who(id)), p = pen.find(table.who(id) + '/calm'), [hx, hy] = over(p.ox + p.w / 2, p.oy)
    const k = bounce(t / .3) * (1 - smooth((t - 5.7) / .3)), x = clamp(hx, L + 200, R - 200)
    let y = hy + p.h * .5 + 90
    for (const b of controls.targets) {
      if (b.name.startsWith('cat') || b.y <= T + 160 || Math.abs(x - b.x) >= b.w / 2 + 190) continue
      y = Math.min(y, b.y - b.h / 2 - 175)
    }
    y = Math.max(T + 172, y)
    const lines = n.dishes ? [
      ['Lies', n.lies + ' of ' + n.dishes],
      ['Twitches on lies', n.told + ' of ' + n.lies],
      ['Honest twitches', n.shy + ' of ' + (n.dishes - n.lies)]
    ] : [['No clues yet', '']]
    if (card) pen.put('ui/card', x, y, { sx: k * 380 / card.w, sy: k * 330 / card.h })
    lines.forEach(([a, b], i) => {
      pen.say(a, x, y + (n.dishes ? -74 + i * 84 : 0) * k, 's', { scale: Math.min(.74, 304 / pen.wide(a, 's')) * k })
      pen.say(b, x, y - 38 * k + i * 84 * k, 's', { scale: 1.05 * k, tint: [1, .72, .36] })
    })
  }
  function menu() {
    box((L + R) / 2, (T + B) / 2, R - L + 80, B - T + 80, [.05, .03, .06], .55)
    pen.say('A little break', (L + R) / 2, (T + B) / 2 - 170, 'l')
    const middle = (L + R) / 2, y = (T + B) / 2 + 10
    sign('on', 'ui/green', 'Go on', middle, y, 380, 'on')
    sign('mute', 'ui/plank', game.quiet ? 'Sound: off' : 'Sound: on', middle - 400, y, 380, 'mute', 0, { letters: .86 })
    sign('out', 'ui/plank', 'Go home', middle + 400, y, 380, 'home')
    // All the presents I've got so far.
    const mine = game.room.connected ? [] : charms.filter((_, i) => game.charms >> i & 1)
    mine.forEach(({ name, icon }, i) => {
      const x = middle + (i - (mine.length - 1) / 2) * 138
      pen.put(icon, x, y + 190, { scale: fit(icon, 104) })
      pen.say(name, x, y + 262, 's', { scale: Math.min(.6, 128 / pen.wide(name, 's')) })
    })
  }

  function draw(s, time, delta) {
    clock = time
    seconds = delta
    if (game.lesson === 'new') {
      purses(s)
      controls.targets.length = 0
      return fresh(s)
    }
    if (game.lesson === 'gift') {
      controls.targets.length = 0
      return presents()
    }
    if (game.lesson) return lesson()
    if (game.phase === 'title') {
      title(s)
      return known(s)
    }
    const c = s.cats[game.seat], judging = s.phase === JUDGE
    purses(s)
    if (game.phase === 'over') return finish(s)
    if (s.phase === SERVE || s.phase === JUDGE) bubble(s)
    if (s.phase === PACK) pack(s, c)
    if (judging && s.seller !== game.seat) {
      tools(s, c)
      choice(s, c)
    }
    if (judging && s.seller === game.seat) {
      secret(s)
      mirror(s, c)
    }
    flying()
    if (s.phase === REVEAL) {
      verdicts(s)
      if (s.seller !== game.seat) mine(s, c)
    }
    known(s)
    headline(s)
    const canSkip = s.phase === REVEAL && s.clock > eatTime + .6 * second || s.phase === TALLY && s.clock > second
    if (canSkip && s.people.filter(Boolean).length === 1) {
      const x = (L + R) / 2
      controls.button('go', x, (T + B) / 2 + 120, R - L, B - T - 240, hand.go)
      box(x, B - 55, 410, 64)
      pen.say('Tap to continue', x, B - 55, 's')
    }
    arrow(s)
    if (game.menu) {
      controls.targets.length = 0
      menu()
    }
  }
  return panels
}
