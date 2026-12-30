// The day's work from close up: the burger huge in the middle, the guest with
// his ticket on the right, your own fox on the left and your station below.
// Everything in here is on the glass, and one pixel of the rules is three here.
const times = 3
function makeCloseup(f, place, controls, cast) {
  const view = { on: false, panel: 1, cook: 0, follow, draw, update, cover, at, spot, targets, toKitchen, fromKitchen, reset, base: 290, x: 290, lids: [] }
  let now = 0, turn = -9, goal = false, sunk = 0, seat = -1, slide = 0, from = 0, geo = {}, flipAt = [-9, -9, -9], drop = -9, shake = Array(12).fill(-9), took = -9, prize = 0

  // Local controllers share the glass. A remote friend always keeps his own view.
  function follow(id) {
    if (id === view.cook) return
    view.cook = id
    if (view.on) layout(game.s)
  }
  function reset() {
    view.cook = game.seat
    view.on = goal = false
    view.panel = 1
    turn = -9
    seat = -1
  }

  // ---------- when it's shown
  // The whole tortoise is seen in the morning, at supper and at the end. A
  // striped curtain falls in between.
  function update(s, time, seconds) {
    now = time
    const want = game.phase === 'play' && s.winner < 0 && s.tortoise.at === 'walk' && !s.choosing && (view.on ? true : s.seated > 0 && s.guests.some(g => g.at === 'wait' && s.tick - g.since > 1.7 * second))
    if (want !== goal && time - turn > .7) {
      goal = want
      turn = time
    }
    if (time - turn > .3 && view.on !== goal) {
      view.on = goal
      if (goal) view.panel = 1
      controls.reset()
      air.clear()
    }
    if (!s.people[view.cook] || (view.cook !== game.seat && !game.inputs[view.cook])) view.cook = game.seat
    const mine = s.cooks[view.cook].seat
    if (mine !== seat) {
      from = seat < 0 ? 0 : Math.sign(mine - seat)
      slide = 1
      seat = mine
      sunk = 0
    }
    slide = Math.max(0, slide - seconds * 4.5)
    layout(s)
    const p = s.plates[seat], tall = times * (stackHeight(p) + plateHeight) + 62, room = view.base - controls.view.top - 40
    sunk += (Math.max(0, tall - room) - sunk) * Math.min(1, seconds * 6)
  }
  function cover() {
    const age = now - turn
    if (age > .62) return
    const y = age < .26 ? smooth(0, .26, age) : age < .34 ? 1 : 1 - smooth(.34, .62, age), low = Math.round(y * (f.height + 40))
    for (let top = low - 49; top > -49; top -= 34) for (let x = 0; x < f.width; x += 352) f.put('big/awning', x, top, false, 1)
  }

  // ---------- where everything is
  function layout(s) {
    const { left, right, top, bottom } = controls.view, wide = right - left
    view.base = bottom - 116
    view.x = Math.round(left + wide * .48)
    const both = stationsOf(s, view.cook) === 7, station = both ? view.panel : stationsOf(s, view.cook)
    geo = {
      left, right, top, bottom, both, station, grill: station === 1,
      ticket: Math.min(view.x + 114, right - 172), guest: Math.min(right - 80, view.x + 226), fox: Math.max(left + 92, view.x - 196),
      raws: [], bowls: [], signs: []
    }
    const raws = s.tray.map((kind, i) => ({ kind, i })).filter(o => isRaw(o.kind))
    const cold = s.tray.map((kind, i) => ({ kind, i })).filter(o => o.kind && !isRaw(o.kind) && (stationOf(o.kind) & station))
    if (geo.grill) {
      const step = raws.length > 2 ? 84 : 104, start = left + 4 + step * raws.length
      raws.forEach((o, k) => geo.raws.push({ ...o, x: left + 2 + Math.round(step * (k + .5)), y: bottom - 44, gap: step }))
      const gap = Math.min(150, (right - start) / 3)
      geo.stoves = [0, 1, 2].map(i => ({ x: Math.round(start + gap * (i + .5)), y: bottom - 26 }))
    } else {
      const gap = Math.min(116, Math.floor(wide / cold.length)), start = Math.round((left + right - gap * cold.length) / 2)
      cold.forEach((o, k) => geo.bowls.push({ ...o, x: start + Math.round(gap * (k + .5)), y: bottom - 44, gap }))
    }
    // Alone: two signs to switch. With friends: who's where.
    const team = [0, 1, 2].filter(id => s.people[id])
    if (both) geo.signs = [{ name: 'flame', panel: 1 }, { name: 'leaf', panel: 6 }].map((o, k) => ({ ...o, x: right - 36, y: top + 90 + 70 * k, on: view.panel === o.panel }))
    else geo.signs = team.map((id, k) => { const st = stationsOf(s, id); return { name: st === 1 ? 'flame' : st === 4 ? 'bun' : 'leaf', id, x: right - 36, y: top + 90 + 66 * k, on: id === view.cook } })
  }
  const shift = () => Math.round(-from * slide * slide * f.width * .8)
  const plateY = () => view.base + 8 + Math.round(sunk)
  function fromKitchen(i, x, y) { return { x: view.x + shift() + times * (x - stage.seats[i].plate), y: plateY() - times * (stage.floor - y) } }
  function toKitchen(x, y) { return { x: stage.seats[seat].plate + (x - view.x) / times, y: stage.floor - (plateY() - y) / times } }

  // ---------- tapping
  function at(s, x, y) {
    const near = (o, w, h) => Math.abs(x - o.x) < w && Math.abs(y - o.y) < h
    for (const o of geo.signs) if (o.panel && near(o, 38, 36)) return { panel: o.panel }
    if (geo.grill) {
      for (const o of geo.raws) if (near(o, o.gap / 2, 60)) return { tap: [hand.toss, o.i], drag: [hand.take, o.i, o.kind], id: 'raw' + o.i }
      for (let i = 0; i < 3; i++) if (s.grill[i].open && near({ x: geo.stoves[i].x, y: geo.stoves[i].y - 36 }, 60, 62)) {
        const g = s.grill[i], done = g.kept || (g.kind && !isBurnt(g.kind) && lastSide(g) && doneness(s, g) >= gauge.green)
        return done ? { tap: [hand.turn, i], drag: [hand.fork, i, g.kept ? g.kind : recipeOf(g.kind)[1]], id: 'stove' + i } : { now: [hand.turn, i] }
      }
    }
    for (const o of geo.bowls) if (Math.abs(x - o.x) < o.gap / 2 && y > geo.bottom - 104) return { tap: [hand.toss, o.i], drag: [hand.take, o.i, o.kind], id: 'bowl' + o.i }
    for (const o of view.lids) if (near(o, 32, 46)) return { now: [hand.pat, o.seat] }
    if (s.bird.at !== 'away' && s.bird.seat === seat && Math.abs(x - cast.birdAt.x) < 60 && Math.abs(y - cast.birdAt.y + 34) < 56) return { now: [hand.shoo, 0] }
    if (y > geo.top + 34 && y < view.base + 20 && x > view.x - 104) return { now: [hand.pat, seat] }
    return null
  }
  // For controllers: rows from the bottom up.
  function targets(s) {
    const rows = [[], [], []], put = (row, what, which, x, y) => rows[row].push({ what, which, x, y })
    for (const o of geo.raws) put(0, hand.toss, o.i, o.x, o.y)
    if (geo.grill) geo.stoves.forEach((o, i) => { if (s.grill[i].open) put(0, hand.turn, i, o.x, o.y - 30) })
    for (const o of geo.bowls) put(0, hand.toss, o.i, o.x, o.y)
    put(1, hand.pat, seat, view.x, view.base - 30)
    for (const o of geo.signs) if (o.panel) put(1, 0, o.panel, o.x, o.y)
    for (const o of view.lids) put(2, hand.pat, o.seat, o.x, o.y)
    if (s.bird.at !== 'away' && s.bird.seat === seat) put(2, hand.shoo, 0, cast.birdAt.x, cast.birdAt.y - 30)
    return rows
  }
  // Where the arrow for beginners points.
  function spot(s, { what, which }) {
    const sign = panel => { const o = geo.signs.find(o => o.panel === panel); return o && (o.panel === 1 ? [o.x, o.y - 34] : [o.x, o.y + 34, true]) }
    if (what === hand.toss) {
      const o = [...geo.raws, ...geo.bowls].find(o => o.i === which)
      return o ? [o.x, o.y - (geo.grill ? 26 : 30)] : sign(isRaw(s.tray[which]) ? 1 : 6)
    }
    if (what === hand.turn) return geo.grill ? [geo.stoves[which].x, geo.stoves[which].y - 78] : sign(1)
    if (what === hand.shoo) return [cast.birdAt.x, cast.birdAt.y - 84]
    if (which !== seat) { const o = view.lids.find(o => o.seat === which); return o && [o.x, o.y - 40] }
    const p = s.plates[seat], top = fromKitchen(seat, p.x, towerTop(p).y)
    return [top.x, top.y - 22]
  }
  // Where something that happened in the kitchen is on this screen, if at all.
  view.place = (s, e) => {
    if (['sizzle', 'ready', 'turnme', 'flip', 'burnt', 'takeoff', 'warm', 'notyet', 'full'].includes(e.type)) return geo.grill && e.id >= 0 ? { x: geo.stoves[e.id].x, y: geo.stoves[e.id].y - 58 } : null
    if (e.type === 'splat' || e.type === 'fed') return fromKitchen(seat, e.x, stage.floor)
    if (e.id !== seat) return null
    if (['served', 'medals', 'order', 'no', 'storm'].includes(e.type)) return { x: view.x, y: view.base - 60 }
    return fromKitchen(seat, e.x, e.y)
  }
  // Coins jump out over the guest's head.
  view.purse = () => ({ x: geo.guest - 30, y: view.base - 130 })
  view.hear = (s, e) => {
    if (e.type === 'medals' && e.id === seat) {
      took = now
      prize = e.value
    }
    if (e.type === 'flip') flipAt[e.id] = now
    if (e.id === seat && (e.type === 'stack' || e.type === 'perfect' || e.type === 'wrong')) drop = now
    if ((e.type === 'notyet' || e.type === 'full') && e.id >= 0) shake[e.id] = now
  }

  // ---------- drawing
  const nod = (since, long) => clamp(1 - (now - since) / long, 0, 1)
  function draw(s, time) {
    const { left, right, top, bottom } = geo, W = f.width, base = view.base, p = s.plates[seat], g = s.guests[seat], dx = shift()
    f.onGlass()
    for (let x = 0; x < W; x += 352) f.put('big/awning', x, 0)
    f.lamp(view.x, base - 150, 330, .34 + .75 * f.sky.lamps, 1, .86, .62)
    // The guest comes in from the right, his burger is already waiting for him.
    const came = (s.tick - g.since) / second, name = guestNames[g.kind]
    if (g.at !== 'gone') {
      let x = geo.guest + dx, y = base - 2, pose = 'wait', mirror = false
      if (g.at === 'wait') {
        const t = clamp(came / .5, 0, 1)
        x += Math.round((1 - t) * (W - geo.guest + 90))
        if (t < 1) {
          pose = 'hop'
          y -= Math.round(12 * Math.abs(Math.sin(t * Math.PI * 3)))
        } else if (g.no) {
          pose = 'cross'
          x += Math.round(5 * Math.sin(time * 34))
        } else if (g.left < g.patience * .25) pose = 'cross'
        else if (time * 1.1 % 3.4 < .14) pose = 'blink'
      } else {
        const rest = (g.since - s.tick) / second, away = clamp(1 - rest / .5, 0, 1)
        pose = g.at === 'eat' ? rest > 2 ? 'open' : rest > 1 && Math.floor(time * 7) % 2 ? 'chew' : 'happy' : 'storm'
        if (g.at === 'storm') x += Math.round(2 * Math.sin(time * 60))
        if (away) {
          pose = 'hop'
          mirror = true
          x += Math.round(away * (W - geo.guest + 90))
          y -= Math.round(14 * Math.abs(Math.sin(away * Math.PI * 2)))
        }
      }
      f.put('mid/' + name + '/' + pose, x, y, mirror)
      if (pose === 'cross' || pose === 'storm') f.put('mid/cross', x + 34, y - 104 + 2 * Math.sin(time * 9))
    }
    fox(s, time)

    // The edge of the counter and the boards below it.
    for (let x = -Math.round(W / 2) % 88; x < W; x += 352) {
      for (let y = base + 26; y < f.height; y += 34) f.put('big/counter', x - 44, y)
      f.put('big/counter', x, base - 8)
    }
    air.behindFood()
    burger(s, p, g, time, dx)
    if (geo.grill) grill(s, time)
    else bowls(s, time)
    foods(s)
    ticket(s, g, time, dx)
    others(s, time)
    signs(s, time)
    air.stainsAndCrumbs()
    air.draw()
    held(s, time)
    medals(time)
  }

  // Three big medals: how fast, how well grilled, how neat.
  function medals(time) {
    const age = time - took
    if (age > 1.7) return
    ;['time', 'fire', 'tower'].forEach((name, i) => {
      const t = age - .16 * i, grade = Math.floor(prize / 3 ** i) % 3
      if (t < 0) return
      const pop = Math.min(1, t / .2), fall = Math.round(60 * (1 - pop) ** 2), shine = grade === 2 && t < .5 ? .35 * Math.sin(t * 18) ** 2 : 0
      f.put('mid/medal/' + name + '-' + ['bronze', 'silver', 'gold'][grade], view.x - 58 + 58 * i, geo.top + 82 - fall - (i === 1 ? 10 : 0), false, 1, .6 * (1 - pop) + shine, age > 1.5 ? .5 : 0)
    })
  }

  function fox(s, time) {
    const a = cast.foxes[view.cook], busy = a.until > time, t = time - a.since, k = Math.floor(t * 7) % 2
    let pose = 'stand' + Math.floor(time * 3.4) % 4, x = geo.fox, lean = 0
    if (busy) {
      pose = a.act === 'cheer' || a.act === 'sad' ? a.act + k : a.act === 'clap' ? k ? 'clap' : 'cheer1' : a.act === 'flip' ? t < .12 ? 'flip0' : t < .34 ? 'flip1' : 'flip2' : a.act === 'steady' ? 'steady' + Math.floor(t * 9) % 2 : a.act
      if (a.act === 'steady') x = view.x - 128
    } else if (controls.idle > 7 && time % 9 < 4) pose = 'wait'
    if (!atlas['mid/fox0/' + pose]) pose = 'stand0'
    f.put('mid/fox' + view.cook + '/' + pose, x + lean, view.base - 2)
  }

  function burger(s, p, g, time, dx) {
    const total = stackHeight(p), y0 = plateY(), x0 = view.x + dx, far = danger(p), shiver = far > .5 ? Math.round(2.4 * Math.sin(time * 45) * far) : 0
    // Everything gives a little when something lands on it.
    const dip = Math.round(4 * nod(drop, .16)), lean = p.lean * times
    f.shade(x0, y0 + 2, 84, 7, .8)
    f.put('big/plate', x0, y0)
    let h = 0
    for (let k = 0; k < p.count; k++) {
      const t = total ? h / total : 0, x = x0 + p.offs[k] * times + lean * t * Math.sqrt(t) + shiver, y = y0 - times * (plateHeight + h) + 6 + Math.round(dip * t), wrong = p.wrong >= 0 && k >= p.wrong
      const n = f.put('big/' + foodNames[p.kinds[k]].slice(5), x, y, false, 0, wrong ? .25 + .25 * Math.sin(time * 14) : 0)
      const slope = total ? p.lean * 1.5 * Math.sqrt(t) / total : 0
      if (Math.abs(slope) > .012) f.bend(n, 3, slope, 0, 0, Math.ceil(Math.abs(slope) * 80) + 1)
      h += foodHeight[p.kinds[k]]
    }
    const topX = x0 + (p.count ? p.offs[p.count - 1] * times : 0) + lean, topY = y0 - times * (plateHeight + total) + 6
    if (p.picked) f.put('mid/pick', topX, topY + 14)
    if (g.at !== 'wait') return
    if (p.wrong >= 0) f.put('mid/cross', topX, topY - 26 + 2 * Math.sin(time * 9), false, 1)
    else if (far > .5) f.put('mid/bang', topX, topY - 30 - Math.abs(Math.round(7 * Math.sin(time * 8))), false, 1)
    else {
      // What comes next hangs over the burger. If it's yours it blinks.
      const next = wanted(s, seat), owner = ownerOf(s, next), mine = owner < 0 || owner === view.cook
      if (next && !controls.drag && !s.foods.some(o => o.kind && o.seat === seat && o.at === 'toss')) {
        const y = topY - 24 + Math.round(3 * Math.sin(time * 3))
        f.put('big/' + foodNames[next].slice(5), x0 + p.offs[p.count - 1] * times + lean, y, false, 1, mine ? .45 + .2 * Math.sin(time * 6) : .66)
        if (!mine) f.put('ui/paw' + owner, x0 + lean, y - foodHeight[next] * times / 2 + 2, false, 1)
      }
    }
    bird(s, time, topX, topY)
  }
  function bird(s, time, topX, topY) {
    const b = s.bird, age = (s.tick - b.since) / second
    if (b.seat !== seat) return
    let x = topX + 24, y = topY + 4, face = Math.floor(age * 5) % 2 ? 'peck' : 'look', left = true
    if (b.at === 'away') {
      if (age > .8 || !b.since) return
      x += age * 700
      y -= 220 * age * (1 - age)
      face = 'run' + Math.floor(time * 18) % 4
      left = false
    } else if (b.at === 'come') {
      const t = Math.min(1, age)
      x += (1 - t) * (f.width - x + 60)
      y += (view.base - y) * (1 - smooth(.6, 1, t)) - 50 * Math.sin(Math.PI * smooth(.6, 1, t))
      face = 'run' + Math.floor(time * 16) % 4
    }
    cast.birdAt.x = x
    cast.birdAt.y = y
    f.put('mid/bird/' + face, x, y, left, 0, b.at === 'peck' ? .15 + .12 * Math.sin(time * 9) : 0)
  }

  function grill(s, time) {
    for (const o of geo.raws) bowl(s, o, time, 'raw')
    s.grill.forEach((g, i) => {
      const o = geo.stoves[i], tremble = Math.round(3 * Math.sin(now * 60) * nod(shake[i], .3))
      if (!g.open) return
      f.put('big/stove', o.x + tremble, o.y)
      f.lamp(o.x, o.y - 30, 150, .55 + .4 * f.sky.lamps + .06 * Math.sin(time * 17 + i), 1, .5, .16)
      if (!g.kind) return
      const t = doneness(s, g), black = isBurnt(g.kind), green = !g.kept && !black && t >= gauge.green
      const up = clamp((now - flipAt[i]) / .5, 0, 1), air = up < 1 ? Math.round(74 * 4 * up * (1 - up)) : 0, squash = up < 1 ? Math.abs(Math.cos(up * Math.PI * 2)) : 1
      const kind = g.kind === RAW && g.side && up > .4 ? PATTY : g.kind, y = o.y - 50 - air
      const n = f.put('mid/' + foodNames[kind].slice(5), o.x + tremble + (green ? Math.round(Math.sin(time * 40)) : 0), y, false, 0, green ? .2 + .2 * Math.sin(time * 9) : 0)
      if (squash < .95) {
        // Seen from the edge while it turns over in the air.
        const q = f.sprites, h = q[n + 3], thin = Math.max(4, Math.round(h * squash))
        q[n + 1] += Math.round((h - thin) / 2)
        q[n + 3] = thin
      }
      if (!g.kept || time % 1.4 < .8) for (const k of [0, 1]) {
        const wisp = Math.floor(time * 12 + i * 4 + k * 5) % 10
        if (wisp < 6) f.put('ui/steam' + wisp, o.x - 22 + 44 * k + 6 * Math.sin(time * 3 + k), y - 26 - air, false, 0, 0, g.kept ? .4 : 0)
      }
      if (g.kept || black) return
      f.put('mid/gauge', o.x, o.y + 12, false, 0, green ? .12 + .1 * Math.sin(time * 9) : 0)
      f.put('mid/needle', o.x - 42 + 84 * Math.min(1, t), o.y + 6)
      if (green && !lastSide(g)) f.put('mid/icon/flip', o.x, y - 46 - Math.abs(Math.round(4 * Math.sin(time * 6))), false, 1)
    })
  }

  function bowls(s, time) { for (const o of geo.bowls) bowl(s, o, time, 'bowl') }
  function bowl(s, o, time, id) {
    const down = controls.pressed === id + o.i, held = controls.drag?.id === id + o.i, k = f.put('big/bowl', o.x - 56, o.y - 50, false, 0, down ? .1 : 0), q = f.sprites
    // Bowls stand edge to edge, so on small screens each gives up a little on both sides.
    const cut = Math.max(0, Math.floor((112 - o.gap) / 2)), fresh = s.fresh[o.i] && s.clock < 14 * second
    q[k] += cut
    q[k + 2] -= 2 * cut
    q[k + 4] += cut
    q[k + 6] -= 2 * cut
    f.put('mid/' + foodNames[o.kind].slice(5), o.x, o.y + 6 + foodHeight[o.kind] + (down ? 2 : 0), false, 0, fresh ? .12 + .12 * Math.sin(time * 6) : 0, held ? .6 : 0)
    if (fresh) f.put('line/new', o.x, o.y - 40 - Math.abs(Math.round(3 * Math.sin(time * 5))), false, 1)
    if (controls.mode === 'key') f.put('num/' + (o.i + 1) % 10, o.x - 3, o.y + 34, false, 1)
  }

  function foods(s) {
    for (const o of s.foods) {
      if (!o.kind) continue
      const name = 'big/' + foodNames[o.kind].slice(5)
      if (o.at === 'fall') {
        const p = fromKitchen(seat, o.x, o.y)
        if (Math.abs(p.x - view.x) < f.width) f.put(name, p.x, Math.min(p.y, view.base + 30))
        continue
      }
      if (o.seat !== seat && !(o.seat < 0 && o.by === view.cook)) continue
      const p = s.plates[seat], end = o.seat < 0 ? { x: -90, y: view.base - 40 } : fromKitchen(seat, towerTop(p).x + o.off, towerTop(p).y)
      let a
      if (o.by !== view.cook) a = { x: geo.left - 90, y: view.base - 120 }
      else if (o.from === 'grill') a = geo.grill ? { x: geo.stoves[o.which].x, y: geo.stoves[o.which].y - 50 } : { x: geo.left, y: geo.bottom }
      else if (o.from === 'tray') a = [...geo.raws, ...geo.bowls].find(q => q.i === o.which) ?? { x: view.x, y: geo.bottom }
      else a = fromKitchen(seat, p.x, towerTop(p).y)
      const t = o.age / o.time, x = a.x + (end.x - a.x) * t, y = a.y + (end.y + 6 - a.y) * t - 4 * 70 * t * (1 - t)
      f.put(t < .3 && o.by === view.cook && o.from === 'tray' ? name.replace('big', 'mid') : name, x, y, false, 1)
      if (o.by !== view.cook && o.by >= 0) f.put('ui/paw' + o.by, x, y - 12, false, 1)
    }
  }

  // A piece of paper as long as it needs to be.
  function paper(x, y, height, white = 0) {
    f.put('big/ticket-top', x, y, false, 1, white)
    const k = f.put('big/ticket-row', x, y + 24, false, 1, white)
    f.sprites[k + 3] = height - 34
    f.bend(k, 7)
    f.put('big/ticket-end', x, y + height - 10, false, 1, white)
  }
  function bar(x, y, left) {
    f.put('bubble/track', x, y, false, 1)
    const fill = f.put('bubble/' + (left < .25 ? 'red' : left < .5 ? 'yellow' : 'green'), x, y + 1, false, 1)
    f.sprites[fill + 2] = Math.ceil(42 * clamp(left, 0, 1))
  }
  function ticket(s, g, time, dx) {
    if (g.at !== 'wait') return
    const p = s.plates[seat], hidden = manners[g.kind].hides && !g.peek, built = p.wrong < 0 ? p.count : p.wrong
    const most = view.base - geo.top - 74, step = Math.min(18, Math.floor((most - 40) / g.size)), high = step * g.size + 42
    const x = geo.ticket + dx, y = geo.top + 38 - Math.round(260 * (1 - smooth(.35, .8, (s.tick - g.since) / second))) + (g.no ? Math.round(3 * Math.sin(time * 50)) : 0)
    paper(x, y, high)
    const left = g.left / g.patience
    bar(x + 42, y + high - 17, left)
    for (let i = 0; i < g.size; i++) {
      const pale = i < built ? 0 : hidden ? .93 : i === built ? .2 + .26 * Math.sin(time * 6) : .42
      f.put(foodNames[g.order[i]], x + 42, y + high - 22 - step * i, false, 1, pale)
      if (i === built && !hidden) f.put('ui/tick', x + 9 + Math.round(2 * Math.sin(time * 6)), y + high - 26 - step * i, false, 1)
    }
  }
  // The other guests: small bubbles at the top left. A tap goes to them.
  function others(s, time) {
    view.lids.length = 0
    let k = 0
    s.guests.forEach((g, i) => {
      if (i === seat || g.at !== 'wait') return
      const left = g.left / g.patience, x = geo.left + 36 + 66 * k++, y = geo.top + 98, hurry = left < .25 ? Math.round(2 * Math.sin(time * 30)) : 0
      view.lids.push({ seat: i, x, y: y - 26 })
      f.put('bubble/foot', x + hurry, y, false, 1)
      const m = f.put('bubble/side', x + hurry, y - 52, false, 1)
      f.sprites[m + 3] = 52
      f.bend(m, 7)
      f.put('bubble/top', x + hurry, y - 52, false, 1)
      const n = f.put(guestNames[g.kind] + '/' + (left < .25 ? 'cross' : 'wait'), x + 2 + hurry, y + 16, false, 1), q = f.sprites
      q[n + 3] = Math.min(q[n + 3], 50)
      bar(x + hurry, y, left)
      s.cooks.forEach(c => { if (s.people[c.id] && c.id !== view.cook && c.seat === i) f.put('ui/paw' + c.id, x - 18 + 12 * c.id, y + 20, false, 1) })
    })
  }
  function signs(s, time) {
    // Meat that needs somebody calls from the other side.
    const call = geo.both && !geo.grill && s.grill.some(g => g.kind && !g.kept && (isBurnt(g.kind) || doneness(s, g) >= gauge.green))
    for (const o of geo.signs) {
      const wild = call && o.panel === 1
      f.put('big/sign-' + o.name + (o.on ? '-on' : ''), o.x + (wild ? Math.round(2 * Math.sin(time * 40)) : 0), o.y, false, 1, wild ? .15 + .15 * Math.sin(time * 9) : 0)
      if (wild) f.put('mid/bang', o.x - 26, o.y - 18, false, 1)
      if (o.id !== undefined) f.put('ui/paw' + o.id, o.x + 24, o.y + 22, false, 1)
    }
  }

  function held(s, time) {
    const d = controls.drag
    if (d) {
      const p = s.plates[seat], top = fromKitchen(seat, towerTop(p).x, towerTop(p).y), over = Math.abs(d.gx - top.x) < 88 && d.gy < top.y + 20 && s.guests[seat].at === 'wait' && !isRaw(d.kind)
      const name = 'big/' + foodNames[d.kind].slice(5)
      if (over) {
        for (let y = d.gy + 14; y < top.y - 10; y += 8) f.put('ui/drop', d.gx, y, false, 1)
        f.put(name, d.gx, top.y + 6, false, 0, .3, .55)
      }
      f.put(name, d.gx, d.gy, false, 1)
    }
    for (const c of s.cooks) if (c.hold && s.people[c.id] && c.id !== view.cook && c.seat === seat) {
      const at = fromKitchen(seat, c.x, c.y)
      f.put('big/' + foodNames[c.hold].slice(5), at.x, at.y, false, 1)
      f.put('ui/paw' + c.id, at.x, at.y - 8, false, 1)
    }
  }
  return view
}
