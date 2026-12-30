// What sits on the glass: the big sign, buttons, hearts, coins.
function makeHud(f, controls, game, place, audio) {
  const hud = { draw, hear, update, reset, coins: 0, pop: 1, crack: 0, dayAge: 9, heal: 9 }
  const wide = name => atlas[name][2], high = name => atlas[name][3]
  const bounce = t => t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 9)

  function hear(e, time) {
    if (e.type === 'storm' || e.type === 'sulk') hud.crack = 0
    if (e.type === 'served') pay(e, time)
    if (e.type === 'fedup' || e.type === 'shoo') hud.pop = 0
    if (e.type === 'heal') hud.heal = 0
    if (e.type === 'open') hud.dayAge = 0
  }

  // Keep the full award in transit. For a reward over twelve, share its
  // extra points across the twelve arrivals instead of crediting them early.
  const flights = [], flight = .81, gap = .045
  let day, landed = -1
  function reset() {
    flights.length = 0
    day = game.s.day
    hud.coins = game.s.coins
    landed = -1
  }

  function pay(e, time) {
    const n = Math.min(12, e.value)
    const name = guestNames[game.s.guests[e.id].kind]
    const near = closeup.on && closeup.purse()
    const x = near ? near.x - f.margin : e.x, y = near ? near.y - f.rise : e.y - atlas[name + '/happy'][5] - 7
    if (closeup.on && e.id !== game.s.cooks[game.seat].seat) return
    for (let i = 0; i < n; i++) {
      const value = Math.floor((i + 1) * e.value / n) - Math.floor(i * e.value / n)
      flights.push({ x, y, start: time + .7 + i * gap, i, value })
    }
    flights.sort((a, b) => a.start - b.start)
  }

  function update(time) {
    const { s, phase } = game
    if (phase !== 'play' || s.winner >= 0 || day !== s.day) {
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

  // ---------- on the glass
  function button(name, x, y, enabled) {
    const down = controls.down === name, picture = 'ui/' + name
    f.put(picture, x, y + (down ? 2 : 0), false, 1, down ? .18 : 0)
    if (enabled) controls.sign(name, x, y + 8, wide(picture), high(picture) - 8)
  }

  const boardX = (mid, right) => Math.min(mid + 216, right - 76)

  function draw(s, time, seconds) {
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
    const hearts = left
    for (let i = 0; i < 3; i++) {
      const lost = i >= 3 - s.angry, now = i === 3 - s.angry && hud.crack < .7, back = i === 2 - s.angry && hud.heal < .4
      const frame = back ? 1 : !lost ? 0 : now ? hud.crack < .12 ? 1 : hud.crack < .34 ? 2 : 3 : 4
      f.put('ui/heart' + frame, hearts + 16 + 23 * i + (now ? Math.round(2 * Math.sin(time * 70)) : 0), top + 14 - slide, false, 1)
    }
    const edge = phase === 'over' && game.room.connected && age >= 1.6 ? boardX(mid, right) - 74 : right
    coins(time, edge - 14, top + 14 - slide)

    if (hud.dayAge < 3.2 && phase === 'play') {
      const y = top - 4 - Math.round(62 * (hud.dayAge < .5 ? 1 - bounce(hud.dayAge / .5) : smooth(2.7, 3.2, hud.dayAge)))
      dayBoard(mid - 53, y, s.day)
      // The new foods hang below it from the second day on.
      const fresh = s.tray.filter((kind, i) => s.fresh[i])
      fresh.forEach((kind, i) => f.put(foodNames[kind], mid - 27 * (fresh.length - 1) + 54 * i, y + 72, false, 1))
    }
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

  return hud
}
