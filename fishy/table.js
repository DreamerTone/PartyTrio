// The table with its three cats, the dishes and our own paws. Where everything
// stands comes from the paintings, so nothing moves away from its place.
const placeNames = ['alley', 'river', 'catfish']
const tables = {
  alley: { edge: 753, cats: ['kitten', 'ginger', 'black'], dishes: [[276, 806], [740, 798], [1262, 806]], rain: 1, front: [768, 1006], gloss: 1, wet: .26 },
  river: { edge: 755, cats: ['tabby', 'white', 'lady'], dishes: [[291, 780], [758, 782], [1231, 782]], rain: 0, front: [752, 1006], gloss: .12, wet: .1 },
  catfish: { edge: 767, cats: ['tiny', 'sailor', 'siamese'], dishes: [[326, 797], [722, 799], [1180, 799]], rain: 0, front: [722, 1014], gloss: .8, wet: .13 }
}
const sides = ['left', 'middle', 'right']
// How people look to each other: the cream cat, the grey one, the ginger one.
const guestsOf = ['cream', 'kitten', 'ginger'], cuffs = ['red', 'green', 'blue']

function makeTable(pen, game) {
  const cats = Array.from({ length: seats }, () => ({ mood: '', since: 0, pop: 0, blink: 2 * Math.random(), said: -9, dream: '', next: 2 + 4 * Math.random() }))
  const looks = Array.from({ length: seats }, () => ({ at: -9, k: 0, sign: 0 }))
  const puffs = [], coins = [], notes = []
  let clock = 0, act = null, bite = null
  const table = { light: null, candle: null, golds: [], leaning: 0, force: (id, mood) => { cats[id].forced = mood }, looks, update, hear, draw, front, slotOf, headOf, tableNow, reset, who: id => who(id), talks: id => cats[id].mood === 'sell', get act() { return act }, get clock() { return clock }, coins, notes, zoom: 1, dark: 0, flash: 0, shade: 0, shake: 0, rainy: 1, omen: 0, gulp: 0 }
  // The place whose pictures are here, also while the next one is on its way.
  function tableNow() { return tables[pen.place] }
  // Whoever sits in our own seat's place is seat 0, everybody else stays put.
  function slotOf(id) { return id === 3 ? 2 : id === 0 ? game.seat - 1 : id - 1 }
  const who = id => id < 3 && (game.s.people[id] || id === 0) ? guestsOf[id] : tableNow().cats[slotOf(id)]
  function front() { return tableNow().front }
  function reset() {
    puffs.length = coins.length = notes.length = 0
    act = null
    table.gulp = 0
    table.zoom = 1
    table.dark = table.flash = 0
  }

  function moodOf(s, id) {
    const c = s.cats[id], sells = s.seller === id, t = s.clock / second, { dish } = s
    if (s.phase === SERVE) return sells ? 'sell' : 'calm'
    if (s.phase === JUDGE) return c.shown && newsNow(s) !== DARK ? 'tell' : sells ? (t + id) % 5.5 < 2 ? 'sell' : 'calm' : c.vote ? 'calm' : 'think'
    if (s.phase === REVEAL) {
      // Whoever has to eat it makes the fitting face.
      if (bite && bite.by === id && clock - bite.at > .55) return bite.good ? 'yum' : 'yuck'
      if (s.clock < lidTime) return sells ? 'calm' : c.vote === LIAR && t > .15 && t < 1.7 ? 'liar' : 'calm'
      if (sells) return !dish.lie ? 'win' : c.vote || s.cats.filter(o => o.vote === LIAR).length > s.cats.filter(o => o.vote === BUY).length ? 'caught' : 'win'
      return !c.vote ? 'calm' : (c.vote === BUY) === !dish.lie ? c.vote === BUY ? 'yum' : 'win' : c.vote === BUY ? 'yuck' : 'caught'
    }
    // At the end the losers make the faces losers make.
    if (game.phase === 'over' && s.winner === game.seat) return id % 2 ? 'caught' : 'think'
    if (s.phase === TALLY) return s.cats.every(o => o.coins <= c.coins) ? 'win' : 'calm'
    return 'calm'
  }

  function hear(s, e) {
    if (e.type === 'look') {
      looks[e.by] = { at: clock, k: e.value, sign: e.id }
      if (e.by === game.seat) { act = { at: clock, k: e.value, sign: e.id } }
    }
    if (e.type === 'lid') table.flash = .5
    if (e.type === 'tell') cats[e.by].pop = clock
    if (e.type === 'pay' && e.value) {
      const [x, y] = headOf(e.by), at = e.by === game.seat ? null : home(e.by)
      notes.push({ x, y: y + (at ? at.base.h * at.k * .66 : 0), at: clock, text: (e.value > 0 ? '+' : '') + e.value, good: e.value > 0 })
      const [fx, fy] = front(), many = Math.min(9, Math.abs(e.value))
      for (let i = 0; i < many; i++) coins.push({ at: clock + i * .05, from: e.value > 0 ? [fx, fy - 140] : [x, y + 60], to: e.value > 0 ? [x, y + 60] : [fx, fy - 140], spin: Math.random() * 6 })
    }
    if (e.type === 'serve' || e.type === 'round') act = bite = null
    if (e.type === 'swallow') {
      table.gulp = clock
      const [x, y] = headOf(e.by)
      for (let i = 0; i < 12; i++) coins.push({ at: clock + .5 + i * .07, from: [x, y + 40], to: [768, 300], spin: Math.random() * 6 })
    }
    if (e.type === 'lid') table.shake = .5
    if (e.type === 'eat') bite = { at: clock, by: e.by, good: e.id }
    if (e.type === 'vote' && e.by === game.seat) cats[e.by].said = s.cats[e.by].vote === LIAR ? clock : -9
    if (e.type === 'votes') table.shake = .25
  }

  function update(s, seconds) {
    clock += seconds
    const revealing = s.phase === REVEAL, t = s.clock / second
    const close = revealing && t > .8 && t < 3.1 ? 1 : 0
    table.zoom += ((close ? 1.16 : 1) - table.zoom) * Math.min(1, seconds * (close ? 2.2 : 4))
    table.dark += ((close ? t > 2 ? .5 : .66 : s.phase === JUDGE || s.phase === SERVE ? .2 : 0) - table.dark) * Math.min(1, seconds * 5)
    table.flash = Math.max(0, table.flash - seconds * 2.4)
    table.shake = Math.max(table.gulp && clock - table.gulp > .4 && clock - table.gulp < 1.6 ? .7 : 0, table.shake - seconds * 1.6)
    table.rainy += ((newsNow(s) === RAIN && s.phase !== TALLY ? 2.6 : 1) - table.rainy) * Math.min(1, seconds)
    table.leaning = s.phase === SERVE || s.phase === JUDGE || s.phase === REVEAL ? [1, 0, -1][slotOf(s.seller)] || 0 : 0
    table.omen += ((s.phase === JUDGE && s.dish.omen ? 1 : 0) - table.omen) * Math.min(1, seconds * 3)
    for (const c of cats) {
      c.blink -= seconds
      if (c.blink < -.13) c.blink = 1.6 + 3.4 * Math.random()
    }
    for (let i = puffs.length; i--;) if ((puffs[i].age += seconds) > puffs[i].life) puffs.splice(i, 1)
    for (let i = coins.length; i--;) if (clock > coins[i].at + .7) coins.splice(i, 1)
    for (let i = notes.length; i--;) if (clock > notes[i].at + 2) notes.splice(i, 1)
    // The boot stinks all by itself, and everything warm steams.
    if (act && act.k === SMELL && clock - act.at < 1 && Math.random() < seconds * 40) {
      const [x, y] = front()
      puff(x - 120 + 240 * Math.random(), y - 100, [[1, .98, .92], [.45, .78, 1], [.62, .92, .3]][act.sign], 1.1, 1.5)
    }
    if (s.phase === REVEAL && s.clock > lidTime && things[s.dish.thing].signs[SMELL] === 2 && Math.random() < seconds * 9) {
      const [x, y] = front()
      puff(x - 110 + 220 * Math.random(), y - 120, [.62, .92, .3], .8, 1.7)
    }
  }
  const puff = (x, y, tint, scale = 1, life = 1.4) => puffs.push({ x, y, tint, scale, life, age: 0, way: (Math.random() - .5) * 60, turn: Math.random() * 6 })

  // Where a cat sits. The cats who live here sit where they were painted, and
  // friends take over the place of whoever sat there before.
  function home(id) {
    const name = who(id), base = pen.find(name + '/calm') || pen.find(name + '/cats'), { cats: locals, edge } = tableNow()
    if (!base) return null
    if (name !== 'cream') return { name, base, foot: base.ox + base.w / 2, floor: locals.includes(name) ? base.oy + base.h : edge, k: 1 }
    const slot = slotOf(id), local = pen.find(locals[slot] + '/calm') || pen.find(locals[slot] + '/cats')
    return { name, base, foot: local ? local.ox + local.w / 2 : 768, floor: edge, k: slot === 1 ? 1 : .74 }
  }
  function headOf(id) {
    if (id === game.seat) return [front()[0], front()[1] - 210]
    const h = home(id)
    return h ? [h.foot, h.floor - h.base.h * h.k] : [768, 300]
  }

  function drawCat(s, id) {
    const c = cats[id], name = who(id)
    // On the title they sit like in the painting, and now and then one stirs.
    if (game.phase === 'title' && clock > c.next) {
      c.dream = c.dream || Math.random() < .35 ? '' : ['sell', 'think', 'tell', 'win', 'calm', 'yum'][Math.floor(Math.random() * 6)]
      c.next = clock + (c.dream ? 1.6 + 1.2 * Math.random() : 2.5 + 5 * Math.random())
    }
    const mood = c.forced || (game.phase === 'title' ? c.dream || 'cats' : moodOf(s, id))
    if (mood !== c.mood) {
      c.mood = mood
      c.since = clock
    }
    const age = clock - c.since, here = home(id)
    if (!here) return
    const { base, foot, floor, k } = here
    let frame = mood
    if (mood === 'sell') frame = Math.sin(clock * 15 + id) + Math.sin(clock * 9.7) > -.2 ? 'sell' : 'talk'
    if (mood === 'calm' && c.blink < 0) frame = 'blink'
    if (!pen.find(name + '/' + frame)) frame = pen.find(name + '/' + mood) ? mood : pen.find(name + '/calm') ? 'calm' : 'cats'
    if (isDark(s) && game.phase === 'play' && pen.find(name + '/calm')) frame = 'calm'
    const p = pen.find(name + '/' + frame), middle = base.ox + base.w / 2
    // A new mood lands with a little squash, then the cat just breathes.
    const pop = age < .32 ? Math.sin(age / .32 * Math.PI * 2) * (1 - age / .32) : 0
    let sy = 1 + .007 * Math.sin(clock * 1.9 + id * 2.1) - .06 * pop, lean = 0, x = foot, turn = 0
    if (mood === 'sell') lean = .018 * Math.sin(clock * 3.1)
    if (mood === 'think') lean = .012 * Math.sin(clock * 1.3 + id)
    if (mood === 'win') sy += .018 * Math.abs(Math.sin(clock * 11))
    if (mood === 'liar') x += 3 * Math.sin(clock * 47) * Math.max(0, 1 - age)
    if (mood === 'yuck' || mood === 'tell') x += 1.6 * Math.sin(clock * 38)
    // Where the body meets the table it's a little darker.
    pen.put('soft/spot', x, tableNow().edge + 12, { sx: p.w * k / 104, sy: .42, tint: [0, 0, 0], alpha: .4 })
    if (tableNow().wet > .2) pen.put(name + '/' + frame, x, tableNow().edge - 2, { ax: (middle - p.ox) / p.w, ay: 1, scale: k, sy: -.3 * sy, alpha: .13 })
    pen.put(name + '/' + frame, x, floor + (p.oy + p.h - base.oy - base.h) * k, { ax: (middle - p.ox) / p.w, ay: 1, scale: k, sy, sx: 1 + .05 * pop, lean, turn })
    if (isDark(s) && c.blink > 0) eyes(here, 1 + .05 * pop, sy, lean)
  }
  // Lights out: only the eyes are left.
  function eyes({ name, base, foot, floor, k }, sx, sy, lean) {
    const p = pen.find(name + '/eyes')
    if (!p) return
    // Stay on the calm face through the same squash and lean as the body.
    const dy = (p.oy + p.h / 2 - base.oy - base.h) * sy * k
    const x = foot + (p.ox + p.w / 2 - base.ox - base.w / 2) * sx * k - lean * dy, y = floor + dy
    pen.put('soft/spot', x, y, { sx: p.w / 60 * k, sy: p.h / 44 * k, tint: [1, .85, .3], alpha: .32, add: true })
    pen.put(name + '/eyes', x, y, { scale: k, sx, sy, lean, plain: true })
  }
  const isDark = s => newsNow(s) === DARK && game.phase === 'play' && (s.phase === SERVE || s.phase === JUDGE || s.phase === PACK)

  // Where the dish of a cat stands at this moment, and how big it is.
  function dishAt(s, id) {
    const mine = id === game.seat, [fx, fy] = front(), t = s.clock / second, big = 1.16
    if (mine) {
      if (s.seller !== id) return s.phase === PACK && s.cats[id].pick >= 0 ? [fx, fy, big, 1] : null
      const up = s.phase === SERVE ? ease((t - .2) / .6) : s.phase === REVEAL ? 1 - ease((t - 5) / .4) : 1
      return [fx, fy + 420 * (1 - up), big, 1]
    }
    const [x, y] = tableNow().dishes[slotOf(id)]
    if (s.phase === PACK) {
      const since = (s.tick - s.cats[id].ready) / second
      return s.cats[id].ready ? [x, y, bounce(since / .3), 1] : null
    }
    if (s.phase === TALLY) return null
    const turn = [0, 1, 2, 3].find(i => sellerAt(s, i) === id)
    if (turn < s.turn) return null
    if (turn > s.turn) return [x, y, 1, 1]
    if (s.phase === SERVE) {
      const k = smooth((t - .75) / .9)
      return [lerp(x, fx, k), lerp(y, fy, k) - 30 * Math.sin(k * Math.PI), lerp(1, big, k), 1]
    }
    return [fx, fy + (s.phase === REVEAL ? 420 * ease((t - 5) / .4) : 0), big, 1]
  }

  function drawDish(s, id) {
    const at = dishAt(s, id)
    if (!at) return
    let [x, y, k] = at, turn = 0, lift = 0, tilt = 0, open = false
    const mine = id === game.seat, kind = mine ? 'mine' : sides[slotOf(id)], gloss = tableNow().gloss, active = s.seller === id && s.phase >= SERVE && s.phase <= REVEAL, t = s.clock / second
    const thing = mine && s.phase === PACK ? s.cats[id].ice[s.cats[id].pick] : s.dish.thing
    const [sx, sy] = table.light?.shadow(x, y - 60) || [0, 0]
    pen.put('soft/spot', x + sx * k, y + (sy - 12) * k, { sx: 3.5 * k, sy: .62 * k, tint: [0, 0, 0], alpha: .62 })
    // Its mirror image on the wet table.
    if (!mine && !open) pen.put('dish/' + kind, x, y - 3, { ay: 1, scale: k, sy: -.34, alpha: tableNow().wet })
    if (act && active && s.phase === JUDGE && !mine) {
      const age = clock - act.at
      if (act.k === SOUND && age < .9) {
        x += Math.sin(age * 42) * 22 * (1 - age / .9)
        turn = Math.sin(age * 42 + 1) * .05 * (1 - age / .9)
      }
      if (act.k === SMELL && age < 1.1) tilt = .13 * Math.sin(Math.min(1, age / 1.1) * Math.PI)
      if (act.k === LIFE && age > .75 && age < 2) {
        if (act.sign === 1) x += Math.sin(age * 90) * 3
        if (act.sign === 2) { lift = Math.abs(Math.sin(age * 9)) * 22; tilt = Math.sin(age * 13) * .07 }
      }
    }
    if (active && s.phase === REVEAL && s.clock > .9 * second && s.clock < lidTime) x += Math.sin(clock * 70) * 2.2
    if (active && s.phase === REVEAL && s.clock >= lidTime) open = true
    // Our own lid stays up a crack, so only we see what's under it.
    const peek = mine && !open && (s.phase === SERVE || s.phase === JUDGE || s.phase === REVEAL && s.clock < .7 * second)
    if (peek) tilt = -.4 - .02 * Math.sin(clock * 2)
    if (!open && !peek && !tilt && !lift && !(mine && s.phase === PACK && !s.cats[id].ready)) return void pen.put('dish/' + kind, x, y, { ay: 1, scale: k, turn, gloss })
    const plate = pen.find('plate/' + kind), lid = pen.find('lid/' + kind)
    if (!plate || !lid) return void pen.put('dish/' + kind, x, y, { ay: 1, scale: k, turn, gloss })
    pen.put('plate/' + kind, x, y, { ay: 1, scale: k, turn, gloss })
    const age = (s.clock - lidTime) / second, packing = mine && s.phase === PACK && !s.cats[id].ready
    if (open || peek || packing) {
      const jump = open ? bounce(age / .35) : 1, hop = open ? 26 * Math.abs(Math.sin(clock * 5)) * Math.max(0, 1 - age / 1.6) : 0
      // What lies there lights up whoever looks at it.
      if (open) table.golds.push([x, y - 110, 380, 1.05 * ease(age / .25) * (1 - .75 * smooth((age - 2.4) / 1.6)), ...(s.dish.lie ? [.62, 1, .42] : [1, .78, .36])])
      if (peek) table.golds.push([x + 60, y - 60, 130, .6, 1, .8, .42])
      if (open) pen.put('soft/rays', x, y - 130, { scale: 7 * ease(age / .3), turn: clock * .25, tint: s.dish.lie ? [.5, .9, .3] : [1, .8, .4], alpha: .5, add: true })
      const flown = open && bite ? (clock - bite.at) / .6 : 0
      if (flown > 0) return throwIt(thing, x, y - 34 * k, flown)
      drawThing(thing, x + (peek ? 26 : 0), y - 34 * k - hop, { scale: (peek ? .62 : packing ? .74 : .98) * jump * k * .92 })
    }
    if (packing) return
    if (open) {
      if (age < .75) pen.put('lid/' + kind, x + 260 * age, y - 30 * k - 760 * ease(age / .7), { ay: 1, gloss, scale: k, turn: age * 2.4, alpha: 1 - smooth((age - .4) / .3) })
      return
    }
    // It swings up around the rim on its other side.
    pen.put('lid/' + kind, x + (tilt < 0 ? -.46 : .46) * lid.w * k, y - 28 * k - lift, { ax: tilt < 0 ? .04 : .96, ay: 1, scale: k, turn: turn + tilt, gloss })
  }
  // Down the hatch! Into a cat's mouth, or right into our own.
  function throwIt(thing, x, y, t) {
    if (t >= 1) return
    const mine = bite.by === game.seat, at = mine ? null : home(bite.by), [hx, hy] = headOf(bite.by), k = smooth(t)
    const tx = mine ? x : hx, ty = at ? hy + at.base.h * at.k * .42 : 1240
    drawThing(thing, lerp(x, tx, k), lerp(y, ty, k) - (mine ? 160 : 240) * Math.sin(t * Math.PI), { scale: mine ? .9 + 1.1 * k : .9 - .66 * k, turn: t * (mine ? 1 : 7) })
  }
  const drawThing = (thing, x, y, o) => pen.put('thing/' + things[thing].name, x, y, { ay: 1, ...o })

  // Our own paws, seen from behind, always at the lower edge.
  // A paw throws its shadow on the table and on the dish below it.
  function paw(name, x, y, o) {
    const [sx, sy] = table.light?.shadow(x, y - 90) || [0, 0]
    pen.put(name, x + sx * .8, y + 12 + sy * .7, { ...o, tint: [0, 0, 0], alpha: .3 })
    pen.put(name, x, y, o)
  }
  function drawPaws(s) {
    const [fx, fy] = front(), tag = 'paw/' + cuffs[game.seat] + '/', mine = s.seller === game.seat, t = s.clock / second, c = s.cats[game.seat]
    const rest = 22 * Math.sin(clock * 1.7) * .2
    if (game.phase === 'title' || s.phase === TALLY) return
    if (s.phase === REVEAL && t > .8 || s.phase === PACK) return
    const age = act ? clock - act.at : 9, slide = s.phase === SERVE ? 1 - ease((t - 1.2) / .5) : 0
    if (mine) {
      paw(tag + 'left', fx - 232, fy + 30 + rest + 200 * slide, { ay: 1 })
      // The right paw holds the lid by its rim.
      paw(tag + 'pinch', fx + 122, fy - 152 - rest + 420 * slide, { ax: .1, ay: .16 })
    } else if (act?.k === SOUND && age < .9) {
      const x = Math.sin(age * 42) * 22 * (1 - age / .9)
      paw(tag + 'hold-left', fx - 205 + x, fy + 30, { ay: 1 })
      paw(tag + 'hold-right', fx + 205 + x, fy + 30, { ay: 1 })
    } else if (act?.k === LIFE && age < .75) {
      paw(tag + 'left', fx - 250, fy + 34 + rest, { ay: 1 })
      paw(tag + 'knock', fx + 70, fy - 110 - 46 * Math.abs(Math.cos(age / .75 * Math.PI * 3)), { ay: .5 })
    } else if (c.vote === LIAR && s.phase <= REVEAL && clock - cats[game.seat].said < 1) {
      paw(tag + 'point', fx + 40, fy + 60 - 240 * ease((clock - cats[game.seat].said) / .2), { ay: 1 })
    } else {
      paw(tag + 'left', fx - 255, fy + 40 + rest + 220 * slide, { ay: 1 })
      paw(tag + 'right', fx + 255, fy + 40 - rest + 220 * slide, { ay: 1 })
    }
  }

  // The landlord of the last table: he blinks, frowns at liars, and in the end
  // his mouth opens.
  function drawFish(s) {
    const lay = (name, alpha) => {
      const p = alpha > .01 && pen.find('fish/' + name)
      // It sways with the painting behind it.
      const [cx, cy] = table.light?.cam || [0, 0]
      if (p) pen.put('fish/' + name, p.ox - .3 * cx, p.oy - .3 * cy - Math.floor(3.6 * Math.sin(clock * .9) + .5), { ax: 0, ay: 0, alpha })
    }
    const eaten = clock - table.gulp, wide = table.gulp && eaten < 3 ? Math.min(1, eaten * 5, (3 - eaten) * 4) : 0
    lay('angry', table.omen * (1 - wide))
    if (clock % 6.3 < .16 && !wide && table.omen < .1) lay('blink', 1)
    lay('open', wide)
  }

  // When the lamps are out, somebody has put a candle between the dishes.
  function lone() {
    const k = clamp((table.light?.gone || 0) * 2.4 - .5, 0, 1), { dishes } = tableNow()
    table.candle = k ? [(dishes[1][0] + dishes[2][0]) / 2 + 6, dishes[1][1] + 6] : null
    if (!k) return
    const [x, y] = table.candle, blow = .06 * Math.sin(clock * 9.1) + .05 * Math.sin(clock * 23.7)
    pen.put('soft/spot', x, y - 10, { sx: 1.7, sy: .4, tint: [0, 0, 0], alpha: .5 * k })
    pen.put('ui/candle', x, y, { ay: 1, scale: .42, sy: 1 + blow * .12, alpha: k, plain: true })
    pen.put('soft/spot', x - 3, y - 160, { scale: 2.2 + 3 * blow, tint: [1, .56, .2], alpha: .5 * k, add: true })
  }
  function draw(s) {
    table.golds.length = 0
    if (pen.place === 'catfish') drawFish(s)
    table.air?.behind()
    for (let id = 0; id < seats; id++) if (id !== game.seat) drawCat(s, id)
    if (game.phase === 'title') return table.air?.before()
    table.air?.before()
    lone()
    for (let id = 0; id < seats; id++) if (id !== game.seat && id !== s.seller) drawDish(s, id)
    if (s.seller >= 0 && s.seller !== game.seat) drawDish(s, s.seller)
    drawDish(s, game.seat)
    drawPaws(s)
    for (const p of puffs) {
      const t = p.age / p.life
      pen.put('soft/puff', p.x + p.way * t + 14 * Math.sin(p.age * 4 + p.turn), p.y - 190 * ease(t), { scale: p.scale * (.5 + t), turn: p.turn + p.age, tint: p.tint, alpha: .75 * (1 - t) })
    }
    if (act && clock - act.at < 1.5 && s.phase === JUDGE) {
      const age = clock - act.at, [fx, fy] = front(), k = bounce((age - .55) / .25)
      if (k > 0) {
        const alpha = 1 - smooth((age - 1.25) / .25), y = fy - 350 - 24 * ease(age - .5)
        pen.put(markName(act.k, act.sign), fx, y, { scale: .92 * k, alpha, plain: true })
        const word = markWords[act.k][act.sign]
        pen.put('soft/dot', fx, y + 158 * k, { sx: (pen.wide(word) * 1.1 + 48) / 8, sy: 9, scale: k, tint: [.1, .06, .09], alpha: .88 * alpha, plain: true })
        pen.say(word, fx, y + 158 * k, 'm', { scale: k * 1.1, alpha, plain: true })
      }
    }
  }
  return table
}
const markNames = [['soft', 'hard', 'wet'], ['nothing', 'sea', 'stink'], ['still', 'scratch', 'wobble']]
const markWords = [['It sounds soft', 'It sounds hard', 'It sounds wet'], ['No smell', 'Sea smell', 'It stinks!'], ['Nothing moves', 'Scratching!', 'It wobbles!']]
const markName = (k, sign) => 'mark/' + markNames[k][sign]
