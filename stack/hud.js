// What sits on the glass: the big sign, buttons, hearts, coins. And the small
// hints inside the kitchen that show what the button would do right now.
const actIcons = { line: 'grab', food: 'grab', take: 'grab', layer: 'grab', pick: 'grab', gift: 'grab', plate: 'lift', stack: 'stack', grill: 'grill', throw: 'throw', down: 'down', feed: 'feed', set: 'set' }

function makeHud(f, controls, game, place, audio) {
  const hud = { draw, inKitchen, hear, update, reset, coins: 0, pop: 1, crack: 0, dayAge: 9, heal: 9 }
  const wide = name => atlas[name][2], high = name => atlas[name][3]
  const bounce = t => t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 9)

  function hear(e, time) {
    if (e.type === 'storm' || e.type === 'sulk') hud.crack = 0
    if (e.type === 'served') pay(e, time)
    if (e.type === 'chomp') hud.pop = 0
    if (e.type === 'heal') hud.heal = 0
    if (e.type === 'open') hud.dayAge = 0
  }

  // Keep the full award in transit. For a reward over twelve, share its
  // extra points across the twelve arrivals instead of crediting them early.
  const flights = [], flight = .81, gap = .045
  let day, takingOrders, landed = -1
  function reset() {
    flights.length = 0
    day = game.s.day
    takingOrders = game.s.clock < dayLength(day)
    hud.coins = game.s.coins
    landed = -1
  }

  function pay(e, time) {
    const n = Math.min(12, e.value)
    const name = guestNames[game.s.guests[e.id].kind]
    const y = e.y - atlas[name + '/happy'][5] - 7
    for (let i = 0; i < n; i++) {
      const value = Math.floor((i + 1) * e.value / n) - Math.floor(i * e.value / n)
      flights.push({ x: e.x, y, start: time + i * gap, i, value })
    }
    flights.sort((a, b) => a.start - b.start)
  }

  function update(time) {
    const { s, phase } = game
    // Settle at closing time once. Guests still waiting after last orders
    // can pay for their burgers before the tortoise stops for supper.
    if (phase !== 'play' || s.winner >= 0 || day !== s.day || s.tortoise.at !== 'walk' ||
        (takingOrders && s.clock >= dayLength(s.day))) {
      reset()
      return
    }
    while (flights.length && time - flights[0].start >= flight) {
      const coin = flights.shift()
      landed = coin.start + flight
      audio.play('coin', 580, -33, 1.059 ** coin.i)
    }
    // A friend joining mid-day sees the current total straight away.
    let pending = 0
    for (const coin of flights) pending += coin.value
    hud.coins = Math.max(0, s.coins - pending)
  }

  function coins(time, endX, endY) {
    for (const coin of flights) {
      const age = time - coin.start
      if (age < 0) break
      const pop = Math.min(1, age / .19), hop = pop * (2 - pop)
      const fan = Math.sin(coin.i * 2.4)
      const x = coin.x + f.margin + 23 * fan * hop
      const y = coin.y + f.rise - (36 + 8 * Math.cos(coin.i * 2.4)) * hop
      // A brief hang at the top of the hop, then bank towards the HUD.
      const t = clamp((age - .26) / (flight - .26), 0, 1)
      // Curve in from below, clear of the digits to the left.
      const bend = 3 * t * (1 - t) ** 2
      const frame = Math.floor(age * 17) % 6
      f.put('ui/coin' + frame, x + (endX - x) * smooth(0, 1, t) - bend * (40 + fan * 7),
        y + (endY - y) * t * (.74 + .26 * t), false, 1)
    }
    const impact = Math.max(0, 1 - (time - landed) / .05)
    const turning = time - landed < .32 || hud.pop < .5
    f.put('ui/coin' + (turning ? Math.floor(time * 14) % 6 : 0), endX, endY - 4 * impact - (hud.pop < .2 ? 2 : 0), false, 1)
    number(hud.coins, endX - 11, endY - 5, true)
  }

  function number(n, x, y, right = false) {
    const text = String(n)
    if (right) x -= text.length * 6 + 1
    for (const c of text) {
      f.put('num/' + c, x, y, false, 1)
      x += 6
    }
  }

  // ---------- inside the kitchen
  function inKitchen(s, id, target, time) {
    const c = s.cooks[id], lift = place.lift
    if (game.phase !== 'play') return
    const close = s.cooks.some(o => o !== c && Math.abs(o.x - c.x) < 28 && Math.abs(o.y - c.y) < 35)
    if (c.marker || !c.did || close || game.people > 1 || game.room.connected) {
      const hop = Math.abs(Math.sin(time * 4)) * 3
      const n = game.room.sync?.nudge[id]
      const x = c.x + Math.round(n?.x ?? 0), y = c.y + Math.round(n?.y ?? 0) + lift - hop
      const above = y - (busy(c) ? 96 : 76) - (c.plate >= 0 ? stackHeight(s.plates[c.plate]) : 0)
      f.put('ui/you' + id, x, Math.max(controls.view.top + 8 - f.dy, above), false, 1)
    }
    if (c.gear && target.act === 'set') {
      f.put(gearNames[c.gear], target.x, c.y + lift, false, 0, .3 + .2 * Math.sin(time * 8), .5)
    }
    // Keyboards and controllers have no picture on the glass, so the key shows
    // up beside the thing itself until it has been used a few times.
    if (controls.mode === 'touch' || controls.mode === 'point' || !target.act || (controls.used[target.act] ?? 0) > 2) return
    if (!tutor.ready && (s.choosing || tutor.shown > .05 || (!c.did && s.day === 1))) return
    const at = whereIs(s, c, target)
    if (at) f.put(controls.mode === 'pad' ? 'ui/pad-bite' : 'ui/key-bite', at.x, at.y - 16 - Math.abs(Math.round(3 * Math.sin(time * 5))) + lift, false, 1)
  }
  function whereIs(s, c, { act, i }) {
    if (act === 'line') return { x: lineX(s, i), y: stage.line.y - 14 }
    if (act === 'food') return { x: s.foods[i].x, y: s.foods[i].y - 10 }
    if (act === 'take' || act === 'grill') return { x: s.grill[i].x, y: s.grill[i].y - 40 }
    if (act === 'plate' || act === 'layer' || act === 'stack') return { x: s.plates[i].x, y: stackTop(s.plates[i]).y - 18 }
    if (act === 'gift') return { x: s.gifts[i].x, y: s.gifts[i].y - 74 }
    if (act === 'pick') return { x: s.gear[i].x, y: s.gear[i].y - 36 }
    return { x: c.x + 22 * c.facing, y: c.y - 58 }
  }

  // ---------- on the glass
  function button(name, x, y, enabled) {
    const down = controls.down === name, picture = 'ui/' + name
    f.put(picture, x, y + (down ? 2 : 0), false, 1, down ? .18 : 0)
    if (enabled) controls.sign(name, x, y + 8, wide(picture), high(picture) - 8)
  }

  const boardX = (mid, right) => Math.min(mid + 216, right - 76)

  function draw(s, id, target, time, seconds) {
    const { left, right, top, bottom } = controls.view, mid = Math.round((left + right) / 2), { phase, age } = game
    for (const k of ['pop', 'crack', 'dayAge', 'heal']) hud[k] += seconds
    controls.signs.length = 0

    // The big burger comes down on its ropes and is pulled up again for the game.
    const lift = phase === 'title' ? 1 - bounce(clamp(age / .9, 0, 1)) : smooth(0, .5, age)
    if (phase === 'title' || (phase === 'play' && age < .6 && !game.again)) {
      const swing = Math.round(1.6 * Math.sin(time * 1.7)), y = top - 6 - Math.round(lift * 190)
      f.put('ui/title', mid - 112 + swing, y, false, 1)
      if (!game.room.status) f.put('ui/rule', mid + swing, y + 151, false, 1)
      const row = Math.min(bottom - 52, 292 + f.rise) + Math.round(lift * 160), names = game.buttons('play')
      buttons(names, mid, row, phase === 'title' && age > .5)
    }
    if (phase === 'over') over(s, mid, top, bottom, age)
    if (phase !== 'play' && game.room.status) invitation(mid, top, right, bottom)
    else game.room.entry()
    if (phase === 'title') return

    // Hearts on the left, coins on the right.
    const slide = Math.round(40 * (1 - smooth(0, .5, phase === 'play' ? age : 1)))
    const neck = s.tortoise
    const raised = neck.at !== 'walk' && phase === 'play' && left + 74 > f.margin + 41 &&
      stage.floor - neck.need - 60 - camera.rest < top + 30
    const ageOfPose = (s.tick - neck.since) / second
    const space = !raised ? 0 : neck.at === 'stop' ? smooth(0, 1, ageOfPose) :
      neck.at === 'hungry' ? 1 : 1 - smooth(3, 4, ageOfPose)
    const hearts = left + space * Math.max(0, f.margin + 141 - left)
    for (let i = 0; i < 3; i++) {
      const lost = i >= 3 - s.angry, now = i === 3 - s.angry && hud.crack < .7, back = i === 2 - s.angry && hud.heal < .4
      const frame = back ? 1 : !lost ? 0 : now ? hud.crack < .12 ? 1 : hud.crack < .34 ? 2 : 3 : 4
      f.put('ui/heart' + frame, hearts + 16 + 23 * i + (now ? Math.round(2 * Math.sin(time * 70)) : 0), top + 14 - slide, false, 1)
    }
    // A twelve-layer order can reach right up to the coin counter.
    const close = right - f.margin < 655 && camera.rest > 26
    const edge = phase === 'over' && game.room.connected && age >= 1.6 ? boardX(mid, right) - 74 :
      phase === 'play' && close ? f.margin + 419 : right
    coins(time, edge - 14, top + 14 - slide)

    if (hud.dayAge < 3.2 && phase === 'play') {
      const y = top - 4 - Math.round(62 * (hud.dayAge < .5 ? 1 - bounce(hud.dayAge / .5) : smooth(2.7, 3.2, hud.dayAge)))
      const center = close ? Math.min(mid, edge - 119) : mid
      dayBoard(center - 53, y, s.day)
      // Two new foods hang below it from the second day on.
      if (s.day > 1 && s.menu[0]) for (const i of [0, 1]) f.put(foodNames[s.menu[i]], center - 25 + 50 * i, y + 72, false, 1)
    }
    if (phase === 'play') hands(s, id, target, time)
  }

  function invitation(mid, top, right, bottom) {
    const room = game.room
    const ready = game.phase === 'title' || game.age >= 1.6
    if (!room.connected || !ready) {
      if (ready) f.put(room.line, mid, top + 171, false, 1)
      return room.entry()
    }
    // Keep the QR and the field together, clear of the center signs.
    const x = boardX(mid, right)
    const y = top - 1 - Math.round(180 * (1 - Math.min(1, room.drop / .48) ** 2))
    if (room.qr) f.put('ui/board', x - 69, y, false, 1)
    f.put(room.line, x, top + 179, false, 1)
    if (room.canType) room.entry(x, Math.min(bottom - 14, top + 209))
    else room.entry()
  }

  function dayBoard(x, y, day) {
    f.put('ui/day', x, y, false, 1)
    const text = String(day)
    ;[...text].forEach((c, i) => f.put('ui/digit' + c, x + 72 - 9 * (text.length - 1) + 17 * i, y + 20, false, 1))
  }
  function buttons(names, mid, y, enabled) {
    const total = names.reduce((sum, name) => sum + wide('ui/' + name) + 10, -10)
    let x = mid - Math.floor(total / 2)
    if (game.room.connected) x = Math.min(x, controls.view.right - 154 - total)
    for (const name of names) {
      button(name, x, y + (name === 'x' ? 11 : 0), enabled)
      x += wide('ui/' + name) + 10
    }
  }
  function over(s, mid, top, bottom, age) {
    const drop = bounce(clamp((age - .5) / .7, 0, 1)), y = top - 4 - Math.round((1 - drop) * 130) + 24
    if (age < .5) return
    dayBoard(mid - 53, y, s.day)
    if (game.record) f.put('line/best', mid, y + 60, false, 1)
    if (age > 1.3) buttons(game.buttons('again'), mid, y + 78 + Math.round(200 * (1 - bounce(clamp((age - 1.3) / .5, 0, 1)))), age > 1.6)
  }

  // Ring, jump and the button that always shows what it would do.
  function hands(s, id, target, time) {
    const { mode, touch, used } = controls, drop = Math.round(130 * (1 - smooth(.3, .9, game.age)))
    if (mode === 'touch') {
      const ring = controls.ringAt(), jump = controls.jumpAt(), act = controls.actAt()
      f.put('ui/button/ring', ring.x, ring.y + drop, false, 1)
      f.put('ui/button/thumb' + (touch.move == null ? '' : 'Down'), ring.x + (touch.move == null ? 0 : clamp(touch.thumb - touch.center, -24, 24)), ring.y + drop, false, 1)
      f.put('ui/button/small' + (touch.jump == null ? '' : 'Down'), jump.x, jump.y + drop, false, 1)
      f.put('ui/icon/jump', jump.x, jump.y + drop + (touch.jump == null ? -1 : 1), false, 1)
      // It glows when pressing it is exactly what the golden arrow is about.
      const glow = tutor.ready && touch.act == null ? .16 + .14 * Math.sin(time * 9) : 0
      f.put('ui/button/big' + (touch.act == null ? '' : 'Down'), act.x, act.y + drop, false, 1, glow)
      action(s, id, target, act.x, act.y + drop + (touch.act == null ? -1 : 1), time)
      return
    }
    if (mode === 'point') return
    // One look at the keys, each one goes away when it has been used.
    const show = (what, x, pictures) => {
      const gone = (used[what] ?? 0) > (what === 'move' ? 1 : 0) ? 1 : smooth(9, 10, game.age)
      if (gone >= 1) return
      const { bottom } = controls.view
      pictures.forEach(([name, dy]) => f.put(name, x, bottom - 40 + dy + drop + Math.round(90 * gone), false, 1))
    }
    const { left, right } = controls.view, kind = mode === 'pad' ? 'ui/pad-' : 'ui/key-'
    show('move', left + 66, [['ui/button/ring', 0], ['ui/button/thumb', 0], [kind + 'move', 30]])
    show('jump', right - 122, [['ui/button/small', -2], ['ui/icon/jump', -3], [kind + 'jump', 32]])
  }

  function action(s, id, target, x, y, time) {
    const { act, i } = target, c = s.cooks[id]
    const kind = act === 'line' ? s.line.kinds[i % 16] : act === 'food' ? s.foods[i].kind : act === 'take' ? s.grill[i].kind : act === 'layer' ? s.plates[i].kinds[s.plates[i].count - 1] : act === 'pick' ? PICK : 0
    if (!act) return void f.put('ui/icon/grab', x, y, false, 1, 0, .6)
    if (kind) {
      f.put(foodNames[kind], x, y + Math.round(foodHeight[kind] / 2) - 2, false, 1)
      f.put('ui/icon/grab', x + 15, y + 17, false, 1)
    } else if (act === 'gift') {
      const g = atlas[gearNames[s.gifts[i].kind]]
      f.put(gearNames[s.gifts[i].kind], x, y + Math.round(g[3] / 2) - (g[3] - g[5]), false, 1)
    } else f.put('ui/icon/' + actIcons[act], x, y, false, 1)
  }
  return hud
}
