// The day's work from close up: the burger huge in the middle, the guest with
// his ticket on the right, your own fox on the left and your station below.
// Everything in here is on the glass, and one pixel of the rules is three here.
const times = 3
function makeCloseup(f, place, controls, cast) {
  const view = { on: false, panel: 1, cook: 0, follow, draw, update, cover, at, spot, targets, toKitchen, fromKitchen, reset, base: 290, x: 290, lids: [] }
  let now = 0, turn = -9, goal = false, pitch = times, seat = -1, slide = 0, from = 0, geo = {}, flipAt = [-9, -9, -9], drop = -9, shake = Array(12).fill(-9), took = -9, prize = 0

  const bounced = Array(10).fill(-9), launched = [-9, -9, -9]
  let refused = -9, alarm = -9

  // Nearest whole source pixel for a turning patty or a bite.
  function resizeSprite(k, sx, sy) {
    const q = f.sprites
    for (let i = 0; i < 2; i++) {
      const length = q[k + 2 + i]
      q[k + 2 + i] = Math.max(1, Math.round(length * (i ? sy : sx)))
    }
    f.bend(k, 8)
  }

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
    pitch = times
    flipAt.fill(-9)
    shake.fill(-9)
    bounced.fill(-9)
    launched.fill(-9)
    drop = took = refused = alarm = -9
  }

  // ---------- when it's shown
  // The whole tortoise is seen in the morning, at supper and at the end. A
  // striped curtain falls in between.
  function update(s, time, seconds) {
    now = time
    const want = game.phase === 'play' && s.winner < 0 && s.tortoise.at === 'walk' && !s.choosing && (view.on ? true : s.seated > 0 && s.guests.some(g => g.at === 'wait' && s.tick - g.since > 1.7 * second))
    if (want !== goal && time - turn > .7) {
      goal = want
      audio.play('wheel', 320, -32, 1.55)
      audio.play('set', 320, -29, goal ? .93 : 1.12, .27)
      turn = time
    }
    if (time - turn > .3 && view.on !== goal) {
      view.on = goal
      if (goal) view.panel = 1
      controls.reset()
      air.clear()
    }
    if (!s.people[view.cook] || (view.cook !== game.seat && !game.inputs[view.cook])) view.cook = game.seat
    const cook = s.cooks[view.cook]
    // Stay for the first bite on an automatic change of order. The next
    // deliberate action always takes priority.
    const bite = s.guests[seat]?.at === 'eat' && s.plates[seat].count && cook.busy <= s.plates[seat].since
    const mine = bite ? seat : cook.seat
    if (mine !== seat) {
      if (seat >= 0) took = -9
      from = seat < 0 ? 0 : Math.sign(mine - seat)
      slide = 1
      seat = mine
      drop = -9
    }
    slide = Math.max(0, slide - seconds * 4.5)
    layout(s)
    // Short screens overlap the layers a little more. Keep the plate on
    // the counter and leave room for the pale top bun below the awning.
    const height = stackHeight(s.plates[seat]), next = wanted(s, seat)
    const room = view.base - geo.top - (next === CROWN ? 119 : next ? 98 : 73)
    pitch = Math.min(times, pitch + seconds * 5, room / Math.max(1, height))
  }
  // The painter's outermost pixels have an outline and a bevel. Repeat
  // three interior 88-pixel spans so the join has the same relief as the rest.
  function strip(name, x, y, far = 0) {
    const q = f.sprites
    for (; x < f.width; x += 264) {
      const n = f.put(name, x, y, false, far)
      q[n + 4] += 44
      q[n + 2] = q[n + 6] = 264
    }
  }
  function cover() {
    const age = now - turn
    if (age > .62) return
    const y = age < .26 ? smooth(0, .26, age) : age < .34 ? 1 : 1 - smooth(.34, .62, age), low = Math.round(y * (f.height + 40))
    for (let top = low - 49; top > -49; top -= 34) strip('big/awning', -44, top, 1)
  }

  // ---------- where everything is
  function layout(s) {
    const { left, right, top, bottom } = controls.view, wide = right - left
    view.base = bottom - 116
    view.x = Math.round(left + Math.min(wide * .48, wide - 316))
    const both = stationsOf(s, view.cook) === 7, station = both ? view.panel : stationsOf(s, view.cook)
    geo = {
      left, right, top, bottom, both, station, grill: station === 1,
      ticket: view.x + 104, guest: Math.min(right - 67, view.x + 252), fox: Math.max(left + 92, view.x - 196),
      raws: [], bowls: [], signs: []
    }
    const raws = s.tray.map((kind, i) => ({ kind, i })).filter(o => isRaw(o.kind))
    const cold = s.tray.map((kind, i) => ({ kind, i })).filter(o => o.kind && !isRaw(o.kind) && (stationOf(o.kind) & station))
    if (geo.grill) {
      const step = Math.min(114, Math.floor((wide - 314) / raws.length)), start = left + 4 + step * raws.length
      raws.forEach((o, k) => geo.raws.push({ ...o, x: left + 2 + Math.round(step * (k + .5)), y: bottom - 44, gap: step }))
      const gap = Math.min(166, (right - start) / 3)
      geo.stoves = [0, 1, 2].map(i => ({ x: Math.round(start + gap * (i + .5)), y: bottom - 26 }))
    } else {
      const gap = Math.min(116, Math.floor(wide / cold.length)), start = Math.round((left + right - gap * cold.length) / 2)
      cold.forEach((o, k) => geo.bowls.push({ ...o, x: start + Math.round(gap * (k + .5)), y: bottom - 44, gap }))
    }
    // Alone: two signs to switch. With friends: who's where.
    const team = [0, 1, 2].filter(id => s.people[id])
    if (both) geo.signs = [{ name: 'flame', panel: 1 }, { name: 'leaf', panel: 6 }].map((o, k) => ({ ...o, x: right - 36, y: top + 90 + 70 * k, on: view.panel === o.panel }))
    else geo.signs = team.map((id, k) => { const st = stationsOf(s, id); return { name: st === 1 ? 'flame' : st === 4 ? 'bun' : 'leaf', id, x: right - 36, y: top + 90 + 66 * k, on: id === view.cook } })
    // On a short counter keep the signs above the guest's ears.
    if (view.base - top < 312) {
      const size = both ? 54 : 38
      geo.signs.forEach((o, i) => {
        o.size = size
        o.x = right - 2 - (geo.signs.length - i - .5) * (size + 3)
        o.y = top + 51
      })
    }
  }
  const shift = () => Math.round(-from * slide * slide * f.width * .8)
  const plateY = () => view.base + 8
  const deck = () => plateY() - times * plateHeight
  function fromKitchen(i, x, y) { return { x: view.x + shift() + times * (x - stage.seats[i].plate), y: deck() - pitch * (stage.floor - plateHeight - y) } }
  function toKitchen(x, y) { return { x: stage.seats[seat].plate + (x - view.x) / times, y: stage.floor - plateHeight - (deck() - y) / pitch } }

  // ---------- tapping
  function at(s, x, y) {
    const near = (o, w, h) => Math.abs(x - o.x) < w && Math.abs(y - o.y) < h
    for (const o of geo.signs) if (o.panel && near(o, o.size ? 29 : 38, o.size ? 29 : 36)) return { panel: o.panel }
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
    const sign = panel => { const o = geo.signs.find(o => o.panel === panel); return o && (o.size ? [o.x, o.y + 31, true] : o.panel === 1 ? [o.x, o.y - 34] : [o.x, o.y + 34, true]) }
    if (what === hand.toss) {
      const o = [...geo.raws, ...geo.bowls].find(o => o.i === which)
      return o ? [o.x, o.y - (s.fresh[o.i] && s.clock < 14 * second ? 54 : 36)] : sign(isRaw(s.tray[which]) ? 1 : 6)
    }
    if (what === hand.turn) return geo.grill ? [geo.stoves[which].x, geo.stoves[which].y - 86] : sign(1)
    if (what === hand.shoo) return [cast.birdAt.x, cast.birdAt.y - 84]
    if (which !== seat) { const o = view.lids.find(o => o.seat === which); return o && [o.x, o.y - 40] }
    const p = s.plates[seat], top = fromKitchen(seat, p.x, towerTop(p).y)
    return [top.x, Math.max(geo.top + 34, top.y - 53)]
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
    if (!view.on) return
    if (e.type === 'medals' && e.id === seat) {
      for (let i = 0; i < 3; i++) {
        const grade = Math.floor(e.value / 3 ** i) % 3
        audio.play('coin', 235 + i * 85, -28 + grade, [.84, 1, 1.26][i] * (1 + grade * .08), .16 * i)
      }
      took = now
      prize = e.value
    }
    if (e.type === 'flip') flipAt[e.id] = now
    if (e.type === 'sizzle') launched[e.id] = now
    if (e.type === 'full' && e.by === view.cook) refused = now
    if (e.type === 'creak' && e.id === seat) alarm = now
    if (e.id === seat && e.by >= 0 && e.by !== view.cook && (e.type === 'perfect' || e.type === 'stack')) {
      audio.play('catch', e.by < view.cook ? 90 : 550, -23, 1.18)
    }
    if (e.id === seat && (e.type === 'stack' || e.type === 'perfect' || e.type === 'wrong')) drop = now
    if ((e.type === 'notyet' || e.type === 'full') && e.id >= 0) shake[e.id] = now
  }

  view.tap = (s, what, which) => {
    if (!view.on) return
    if (what === hand.toss) {
      bounced[which] = now
      if (!isRaw(s.tray[which]) && s.guests[seat].at !== 'wait') refused = now
    } else if (what === hand.turn && !s.grill[which]?.kind) shake[which] = now
    else if (what === hand.pat && which === seat && s.plates[seat].wrong < 0 && danger(s.plates[seat]) <= .22) alarm = now
  }

  // From each guest's foot anchor to the centre of its painted open mouth.
  const mouths = [[40, 55], [49, 44], [43, 89], [32, 59], [37, 73], [10, 46]]

  // ---------- drawing
  const nod = (since, long) => clamp(1 - (now - since) / long, 0, 1)
  function draw(s, time) {
    const { left, right, top, bottom } = geo, W = f.width, base = view.base, p = s.plates[seat], g = s.guests[seat], dx = shift()
    f.onGlass()
    strip('big/awning', -44, 0)
    const light = f.sky.lamps
    // The lamp shader works in world coordinates.
    for (const side of [-1, 1]) {
      const x = view.x + side * 89 + Math.round(place.wind * 2)
      f.put('lamp', x, 38)
      f.lamp(x - f.margin, 58 - f.rise, 150, .92 * light, 1, .62, .27)
    }
    f.lamp(view.x - f.margin, base - 114 - f.rise, 284, .34 + .84 * light, 1, .86, .62)
    if (f.sky.storm > 0) {
      const wet = f.sky.storm
      for (let x = 22; x < W; x += 44) {
        const a = (time * (1.5 + (x % 5) * .15) + x * .037) % 1
        const y = 47 + Math.round(93 * a * a), drift = Math.round(12 * place.wind * a)
        f.speck(0, x, 46, 2, 1 + Math.round(wet * 6 * (1 - a)), .64, .82, .94, wet * .87)
        f.speck(0, x + drift, y, 1, 2 + Math.round(7 * a), .78, .9, 1, wet * (1 - a))
      }
    }
    // The guest comes in from the right, his burger is already waiting for him.
    const mouth = mouths[g.kind]
    const came = (s.tick - g.since) / second, name = guestNames[g.kind]
    if (g.at !== 'gone') {
      let x = geo.guest + dx, y = base - 2, pose = 'wait', mirror = false
      let tilt = 0, late = false
      if (g.at === 'wait') {
        const t = clamp(came / .5, 0, 1)
        x += Math.round((1 - t) * (W - geo.guest + 90))
        if (t < 1) {
          pose = 'hop'
          y -= Math.round(12 * Math.abs(Math.sin(t * Math.PI * 3)))
        } else if (g.no) {
          pose = 'cross'
          tilt = .105 * Math.sin(time * 30)
        } else {
          const taste = came % 2.65, nearly = p.count >= g.size - 1
          late = g.left < g.patience * .34 && came % 3.2 < 1.1
          if (late) {
            pose = 'cross'
            tilt = .06
            y -= 3
          } else if (nearly) {
            // The open and chewing paintings expose the tongue, then tuck it in.
            tilt = -.09
            pose = taste < .19 ? 'open' : taste < .37 ? 'chew' : taste < .5 ? 'blink' : 'happy'
            y += Math.round(2 * Math.sin(time * 5))
          } else if (g.left < g.patience * .25) pose = 'cross'
          else if (time * 1.1 % 3.4 < .14) pose = 'blink'
        }
      } else {
        const rest = (g.since - s.tick) / second, away = clamp(1 - rest / .5, 0, 1)
        pose = g.at === 'eat' ? rest > 1.44 ? 'open' : rest > .55 && Math.floor(time * 7) % 2 ? 'chew' : 'happy' : 'storm'
        if (g.at === 'storm') x += Math.round(2 * Math.sin(time * 60))
        if (away) {
          pose = 'hop'
          mirror = true
          x += Math.round(away * (W - geo.guest + 90))
          y -= Math.round(14 * Math.abs(Math.sin(away * Math.PI * 2)))
        }
      }
      const body = f.put('mid/' + name + '/' + pose, x, y, mirror)
      if (tilt) f.bend(body, 6, time, tilt * f.sprites[body + 3], 16)
      if (late) f.put('ui/medal/time-bronze', x - 40, y - mouth[1] - 26 + Math.sin(time * 10) * 2, false, 1)
      else if (pose === 'cross' || pose === 'storm') f.put('mid/cross', x + 34, y - 104 + 2 * Math.sin(time * 9))
    }
    fox(s, time)

    // The edge of the counter and the boards below it.
    const joint = -Math.round(W / 2) % 88
    strip('big/counter', joint - 44, base - 8)
    for (let y = base + 26; y < f.height; y += 34) strip('big/counter', joint, y)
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
    const flip = time - Math.max(...flipAt), dangerNow = danger(s.plates[seat])
    if (geo.grill && flip < .58) pose = flip < .12 ? 'flip0' : flip < .37 ? 'flip1' : 'flip2'
    else if (time - took < 1.22 && prize === 26) pose = Math.floor((time - took) * 8) % 2 ? 'clap' : 'cheer1'
    else if (dangerNow > .5) pose = 'reach'
    else if (busy) {
      pose = a.act === 'cheer' || a.act === 'sad' ? a.act + k : a.act === 'clap' ? k ? 'clap' : 'cheer1' : a.act === 'flip' ? t < .12 ? 'flip0' : t < .34 ? 'flip1' : 'flip2' : a.act === 'steady' ? 'steady' + Math.floor(t * 9) % 2 : a.act
      if (a.act === 'steady') x = view.x - 128
    } else if (controls.idle > 6) pose = 'wait'
    else if (stackHeight(s.plates[seat]) > 38) {
      lean = 5
      pose = 'stand0'
    }
    if (!atlas['mid/fox0/' + pose]) pose = 'stand0'
    const body = f.put('mid/fox' + view.cook + '/' + pose, x, view.base - 2)
    if (lean) f.bend(body, 6, time, lean, 8)
  }

  function burger(s, p, g, time, dx) {
    const total = stackHeight(p), y0 = plateY(), x0 = view.x + dx + Math.round(4 * nod(alarm, .24) * Math.sin(time * 60)), far = danger(p), shiver = far > .5 ? Math.round(2.4 * Math.sin(time * 45) * far) : 0
    // Everything gives a little when something lands on it.
    const dip = Math.round(5 * nod(drop, .29) * Math.cos((now - drop) * 21)), lean = p.lean * times
    f.shade(x0, y0 + 2, 84, 7, .8)
    f.put('big/plate', x0, y0)
    const bite = g.at === 'eat' ? smooth(.15, 1.06, (s.tick - p.since) / second) : 0
    const [mx, my] = mouths[g.kind], scale = 1 - .98 * bite
    let h = 0
    for (let k = 0; k < p.count; k++) {
      const t = total ? h / total : 0, x = x0 + p.offs[k] * times + lean * t * Math.sqrt(t) + shiver, y = deck() - pitch * h + 6 + Math.round(dip * (.5 + t)), wrong = p.wrong >= 0 && k >= p.wrong
      const name = 'big/' + foodNames[p.kinds[k]].slice(5)
      const n = f.put(name, x, y, false, 0, wrong ? .25 + .25 * Math.sin(time * 14) : 0)
      // On a short screen leave each ingredient visible above the one below.
      // Anchor at the underside even when the whole stack tilts.
      if (pitch < 2.8) {
        const sy = pitch / times
        f.sprites[n + 1] += atlas[name][5] - Math.round(atlas[name][5] * sy)
        resizeSprite(n, 1, sy)
      }
      if (bite) {
        const q = f.sprites, endX = geo.guest + dx - mx, endY = view.base - 2 - my
        q[n] = Math.round(endX * (1 - scale) + scale * q[n])
        q[n + 1] = Math.round(endY * (1 - scale) + scale * q[n + 1] - 46 * 4 * bite * (1 - bite))
        resizeSprite(n, scale, scale)
        h += foodHeight[p.kinds[k]]
        continue
      }
      const slope = total ? p.lean * 1.5 * Math.sqrt(t) / total : 0
      if (Math.abs(slope) > .012) {
        const ratio = f.sprites[n + 7] / f.sprites[n + 3]
        f.bend(n, 3, slope, ratio, 0, Math.ceil(Math.abs(slope) * 90) + 1)
      }
      h += foodHeight[p.kinds[k]]
    }
    const topX = x0 + (p.count ? p.offs[p.count - 1] * times : 0) + lean, topY = deck() - pitch * total + 6
    if (p.picked && !bite) f.put('mid/pick', topX, topY + 14)
    if (g.at !== 'wait') return
    if (p.wrong >= 0) f.put('mid/cross', topX, topY - 26 + 2 * Math.sin(time * 9), false, 1)
    else if (far > .5) f.put('mid/bang', topX, topY - 30 - Math.abs(Math.round(7 * Math.sin(time * 8))), false, 1)
    else {
      // What comes next hangs over the burger. If it's yours it blinks.
      const next = wanted(s, seat), owner = ownerOf(s, next), mine = owner < 0 || owner === view.cook
      if (next && !controls.drag && !s.foods.some(o => o.kind && o.seat === seat && o.at === 'toss')) {
        const y = Math.max(geo.top + 49 + atlas['big/' + foodNames[next].slice(5)][5], topY - 17 + Math.round(3 * Math.sin(time * 3)))
        f.put('big/' + foodNames[next].slice(5), x0 + p.offs[p.count - 1] * times + lean, y, false, 1, mine ? .45 + .2 * Math.sin(time * 6) : .66)
        if (!mine) {
          const lift = Math.abs(Math.sin(time * 4))
          const k = f.put('ui/paw' + owner, topX - 11, y - foodHeight[next] * 1.5 - 10 - lift * 6, false, 1, .12 * lift)
          resizeSprite(k, 2, 2)
        }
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
      f.lamp(o.x - f.margin, o.y - 30 - f.rise, 150, .55 + .4 * f.sky.lamps + .06 * Math.sin(time * 17 + i), 1, .5, .16)
      if (!g.kind) return
      const t = doneness(s, g), black = isBurnt(g.kind), green = !g.kept && !black && t >= gauge.green
      const up = clamp((now - flipAt[i]) / .52, 0, 1)
      const travel = clamp((now - launched[i]) / .29, 0, 1)
      const source = travel < 1 && geo.raws.find(o => o.kind === g.kind)
      const kind = g.kind === RAW && g.side && up > .5 ? PATTY : g.kind
      const arc = 4 * up * (1 - up)
      const x = o.x + tremble + (source ? (source.x - o.x) * (1 - travel) : 11 * Math.sin(up * 2 * Math.PI))
      const y = o.y - 50 - 76 * arc + (source ? (source.y + 10 - o.y + 50) * (1 - travel) - 260 * travel * (1 - travel) : 0)
      const n = f.put('mid/' + foodNames[kind].slice(5), x, y, up > .5 && up < 1, 0, green ? .2 + .2 * Math.sin(time * 9) : 0)
      if (up < 1) {
        const height = f.sprites[n + 3]
        resizeSprite(n, 1, Math.max(.12, Math.abs(Math.cos(up * Math.PI))))
        f.sprites[n + 1] += Math.round((height - f.sprites[n + 3]) / 2)
      }
      if (!g.kept || time % 1.4 < .8) for (const k of [0, 1]) {
        const wisp = Math.floor(time * 12 + i * 4 + k * 5) % 10
        if (wisp < 6) f.put('ui/steam' + wisp, o.x - 22 + 44 * k + 6 * Math.sin(time * 3 + k), y - 26, false, 0, 0, g.kept ? .4 : 0)
      }
      if (g.kept || black) return
      f.put('mid/gauge', o.x, o.y + 12, false, 0, green ? .12 + .1 * Math.sin(time * 9) : 0)
      f.put('mid/needle', o.x - 42 + 84 * Math.min(1, t), o.y + 6)
      if (green && !lastSide(g) && !(tutor.shown > .05 && tutor.now?.what === hand.turn && tutor.now.which === i)) f.put('mid/icon/flip', o.x, y - 46 - Math.abs(Math.round(4 * Math.sin(time * 6))), false, 1)
    })
  }

  function bowls(s, time) { for (const o of geo.bowls) bowl(s, o, time, 'bowl') }
  function bowl(s, o, time, id) {
    const down = controls.pressed === id + o.i, held = controls.drag?.id === id + o.i
    const sink = down ? 5 : Math.round(6 * nod(bounced[o.i], .2))
    const x = o.x + Math.round(5 * Math.sin(now * 60) * nod(refused, .26) * nod(bounced[o.i], .32))
    // Keep both rims and the ingredient inside this bowl's hit area.
    const fresh = s.fresh[o.i] && s.clock < 14 * second
    function fit(k, width) {
      const q = f.sprites
      if (q[k + 2] <= width) return
      resizeSprite(k, width / q[k + 2], 1)
      q[k] = x - Math.round(width / 2)
    }
    fit(f.put('big/bowl', x - 56, o.y - 50 + sink, false, 0, down ? .1 : 0), o.gap)
    fit(f.put('mid/' + foodNames[o.kind].slice(5), x, o.y + 6 + foodHeight[o.kind] + sink - Math.round(12 * Math.sin(Math.PI * nod(bounced[o.i], .31))), false, 0, fresh ? .12 + .12 * Math.sin(time * 6) : 0, held ? .6 : 0), o.gap - 4)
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
      if (o.by !== view.cook) a = { x: o.by < view.cook ? geo.left - 90 : geo.right + 90, y: view.base - 115 }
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
    const step = Math.min(18, Math.floor((view.base - geo.top - 96) / g.size)), high = step * g.size + 42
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
      const n = f.put('big/sign-' + o.name + (o.on ? '-on' : ''), o.x + (wild ? Math.round(2 * Math.sin(time * 40)) : 0), o.y, false, 1, wild ? .15 + .15 * Math.sin(time * 9) : 0)
      if (o.size) {
        f.sprites[n] += 32 - o.size / 2
        f.sprites[n + 1] += 32 - o.size / 2
        resizeSprite(n, o.size / 64, o.size / 64)
      }
      if (wild) f.put('mid/bang', o.x - 26, o.y - 18, false, 1)
      if (o.id !== undefined) f.put('ui/paw' + o.id, o.x + (o.size ? 11 : 24), o.y + (o.size ? 17 : 22), false, 1)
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
