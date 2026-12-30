// Turns the state of the kitchen into pictures: foxes, burgers, grill, bubbles.
const foodNames = [, 'heel', 'crown', 'raw', 'patty', 'burnt', 'cheese', 'lettuce', 'tomato', 'onion', 'pickle', 'rawbacon', 'bacon', 'rawegg', 'egg',
  'mushroom', 'ring', 'plate', 'pick', 'burntbacon', 'burntegg', 'avocado', 'pineapple', 'hash', 'chili'].map(name => name && 'food/' + name)
const guestNames = manners.map(m => m.name)
const gearNames = ['', 'stove', 'drum', 'picks', 'net', 'baby0', 'plates', 'ui/heart1']

function makeCast(f, place, guests, controls) {
  // The foxes only act out what has been tapped. Nothing ever waits for them.
  const foxes = [0, 1, 2].map(id => ({ id, x: 300 + 20 * id, goal: 300, facing: 1, face: 1, act: '', since: 0, until: 0, path: 0 }))
  const flips = [0, 1, 2].map(() => -9), served = [0, 1, 2].map(() => ({ since: -9, value: 0 }))
  const cast = { hear, frame, foxes, cooks, stoves, warm, towers, gear, gifts, foods, bird, head, bubbles, birdAt: { x: 0, y: 0 }, fright: 0, chew: 0, yuck: false }
  let now = 0, drawn = 0
  function frame(time) { now = time }
  const pulse = () => .22 + .2 * Math.sin(now * 9)

  // ---------- who does what
  // Alone, every fox has his own job: 0 at the plates, 1 at the grill, 2 in
  // between. With friends everybody's own fox does what he taps.
  const alone = s => persons(s) < 2
  const home = (s, id) => {
    if (s.tortoise.at === 'hungry') return 190 + 62 * [1, 2, 0][id]
    if (alone(s) || !s.people[id]) return id === 1 ? 262 : id === 2 ? foxes[0].goal < 350 ? 288 : 322 : s.guests[s.cooks[0].seat].at === 'wait' ? stage.seats[s.cooks[0].seat].plate - 36 : 318
    return stage.seats[s.cooks[id].seat].plate - 36 - 9 * s.people.slice(0, id).filter(Boolean).length
  }
  function act(s, e, job, name, seconds, x, face = 1) {
    const fox = foxes[alone(s) || e.by < 0 ? job : e.by]
    Object.assign(fox, { act: name, since: now, until: now + seconds })
    if (x !== undefined) Object.assign(fox, { goal: x, face, stay: now + seconds + .5 })
  }
  const all = (name, seconds) => { for (const fox of foxes) Object.assign(fox, { act: typeof name === 'string' ? name : name[fox.id], since: now, until: now + seconds }) }
  function hear(s, e, time) {
    now = time
    const seat = e.id >= 0 && e.id < 3 ? stage.seats[e.id].plate : 0
    switch (e.type) {
      case 'toss':
        if (e.id < 0) {
          act(s, e, Math.floor(s.tick / 40) % 3, 'let', .16)
          break
        }
        act(s, e, 2, 'let', .2)
        break
      case 'stack': case 'perfect': act(s, e, 0, 'reach', .16, seat - 36); break
      case 'sizzle': act(s, e, 1, 'flip0', .22, s.grill[e.id].x + 32, -1); break
      case 'flip':
        flips[e.id] = time
        act(s, e, 1, 'flip', .75, s.grill[e.id].x + 32, -1)
        break
      case 'takeoff': act(s, e, 1, 'flip1', .3, s.grill[e.id].x + 32, -1); break
      case 'steady': act(s, e, 0, 'steady', .55, seat - 38); break
      case 'medals': served[e.id] = { since: time, value: e.value }; break
      case 'served':
        all(['present', 'clap', 'cheer'], 1.1)
        break
      case 'wrong': case 'early': act(s, e, 0, 'shock', .5); break
      case 'storm': case 'sulk': all('sad', 1.3); break
      case 'fedup': all('cheer', 1.6); break
      case 'topple':
        all('shock', .7)
        cast.fright = time + .9
        break
      case 'fed': case 'yum':
        cast.chew = time + (s.tortoise.at === 'hungry' ? .22 : 1.3)
        cast.yuck = isBurnt(e.value) || isRaw(e.value)
    }
  }

  function pose(fox) {
    const t = now - fox.since, k = Math.floor(t * 7) % 2, moving = Math.abs(fox.goal - fox.x) > 3
    if (fox.until > now && (!moving || ['let', 'reach', 'shock'].includes(fox.act))) {
      if (fox.act === 'cheer' || fox.act === 'sad') return fox.act + k
      if (fox.act === 'clap') return k ? 'clap' : 'cheer1'
      if (fox.act === 'flip') return t < .12 ? 'flip0' : t < .34 ? 'flip1' : 'flip2'
      if (fox.act === 'steady') return 'steady' + Math.floor(t * 9) % 2
      return fox.act
    }
    if (moving) return 'run' + Math.floor(fox.path / 8.5) % 8
    return 'stand' + Math.floor(now * 3.4 + fox.id * 1.3) % 4
  }
  function cooks(s) {
    const step = Math.max(0, Math.min(.1, now - drawn))
    drawn = now
    for (const fox of [foxes[2], foxes[1], foxes[0]]) {
      if (!(fox.stay > now)) {
        fox.goal = home(s, fox.id)
        fox.face = s.tortoise.at === 'hungry' || (fox.id === 1 && alone(s)) ? -1 : 1
      }
      const gap = fox.goal - fox.x, way = clamp(gap, -250 * step, 250 * step)
      fox.x += way
      fox.path += Math.abs(way)
      fox.facing = Math.abs(gap) > 3 ? Math.sign(gap) : fox.face
      f.shade(fox.x, stage.floor + place.lift, 15, 3, .9)
      f.put('fox' + fox.id + '/' + pose(fox), fox.x, stage.floor + place.lift, fox.facing < 0)
    }
  }

  // ---------- the grill and the warm shelf
  function stoves(s, time) {
    s.grill.forEach((g, i) => {
      if (!g.open) return
      const t = doneness(s, g), black = isBurnt(g.kind), green = g.kind && !black && t >= gauge.green, lift = place.lift
      f.shade(g.x, g.y - 1, 30, 4, .9)
      f.put('stove', g.x, g.y + lift)
      f.lamp(g.x, g.y - 16, 96, .5 + .5 * f.sky.lamps + .06 * Math.sin(time * 17 + i), 1, .5, .16)
      if (!g.kind) return
      const up = clamp((time - flips[i]) / .55, 0, 1), air = up < 1 ? Math.round(46 * 4 * up * (1 - up)) : 0, turn = up < 1 ? Math.round(up * 16) % 16 : 0
      // After turning, the browned side is on top.
      const kind = g.kind === RAW && g.side && up > .4 ? PATTY : g.kind, y = g.y - 26 + lift, jitter = green ? Math.round(Math.sin(time * 40) * .8) : 0
      f.put(foodNames[kind] + (turn ? '~' + turn : ''), g.x + jitter, y - air, false, 0, green && !air ? pulse() : 0)
      if (!black) {
        const flame = 'ui/flame' + Math.floor(s.tick * 12 / second + i * 2) % 6, k = f.put(flame, g.x, y + 17)
        f.sprites[k + 3] = atlas[flame][5] - 7
      }
      const wisp = Math.floor(s.tick * 12 / second + i * 4) % 10
      if (wisp < 6) f.put('ui/steam' + wisp, g.x + 7 * Math.sin(time * 3 + g.x) + place.wind * wisp, y - 27 - air)
      if (black) return
      // The needle runs through pink, green and black, right on the edge of the deck.
      f.put('ui/gauge', g.x, g.y + 13 + lift, false, 1, green ? .12 + .1 * Math.sin(time * 9) : 0)
      f.put('ui/needle', g.x - 21 + 42 * Math.min(1, t), g.y + 9 + lift, false, 1)
      if (green && g.kind === RAW && !g.side) f.put('ui/icon/flip', g.x, y - 25 - Math.abs(Math.round(3 * Math.sin(time * 6))), false, 1)
    })
  }
  function warm(s, time) {
    s.warm.forEach((w, i) => {
      if (!w.kind) return
      f.shade(w.x, w.y + place.lift, 22, 3, .7)
      f.put(foodNames[w.kind], w.x, w.y + place.lift, false, 0, wanted(s, s.cooks[game.seat].seat) === w.kind ? pulse() : 0)
      const wisp = Math.floor(time * 7 + i * 3) % 12
      if (wisp < 6) f.put('ui/steam' + wisp, w.x + 5 * Math.sin(time * 2 + i), w.y - 22 + place.lift, false, 0, 0, .3)
    })
  }

  // ---------- the burgers
  function towers(s, time) {
    s.plates.forEach((p, i) => {
      const g = s.guests[i], lift = place.lift, total = stackHeight(p), far = danger(p), shiver = far > .5 ? Math.round(Math.sin(time * 45) * far) : 0
      f.shade(p.x, p.y, 25, 4, .8)
      f.put('food/plate', p.x, p.y + lift)
      let h = 0
      for (let k = 0; k < p.count; k++) {
        const at = layerAt(p, k, total), t = total ? h / total : 0, wrong = p.wrong >= 0 && k >= p.wrong
        const n = f.put(foodNames[p.kinds[k]], at.x + shiver, at.y + lift, false, 0, wrong ? .25 + .25 * Math.sin(time * 14) : 0)
        const slope = total ? p.lean * 1.5 * Math.sqrt(t) / total : 0
        if (Math.abs(slope) > .025) f.bend(n, 3, slope, 0, 0, Math.ceil(Math.abs(slope) * 21) + 1)
        h += foodHeight[p.kinds[k]]
      }
      const top = towerTop(p)
      if (p.picked) f.put('food/pick', top.x, top.y + 5 + lift)
      if (g.at !== 'wait') return
      if (p.wrong >= 0) f.put('ui/cross', top.x, top.y - 12 + lift + Math.sin(time * 9), false, 1)
      else if (far > .5) f.put('ui/bang', top.x, top.y - 14 + lift - Math.abs(Math.round(4 * Math.sin(time * 8))), false, 1)
    })
  }
  // Which guest is whose: a small gem over his burger in the colour of the scarf.
  cast.gems = (s, time) => {
    for (let id = 2; id >= 0; id--) {
      if (!s.people[id] || game.phase !== 'play') continue
      const i = s.cooks[id].seat, p = s.plates[i]
      if (s.guests[i].at !== 'wait' || p.wrong >= 0 || danger(p) > .5) continue
      const top = towerTop(p), row = s.people.slice(0, id).filter((on, k) => on && s.cooks[k].seat === i).length
      f.put('ui/you' + id, p.x + 15 * row, top.y - 15 - Math.abs(Math.sin(time * 4)) * 3 + place.lift, false, 1)
      f.lamp(p.x + 20, 196, 84, .5 + .5 * f.sky.lamps, 1, .82, .5)
    }
  }

  // ---------- food in the air
  function from(s, o) {
    if (o.from === 'tray') { const p = tray.spot(o.which); return { x: p.x - f.margin, y: p.y - f.rise } }
    if (o.from === 'grill') return { x: s.grill[o.which].x, y: stage.floor - 26 }
    if (o.from === 'warm') return { x: s.warm[o.which].x, y: stage.shelf }
    if (o.from === 'tower') return towerTop(s.plates[o.which])
    return { x: o.x, y: o.y }
  }
  function foods(s) {
    for (const o of s.foods) {
      if (!o.kind) continue
      const age = o.age / second
      if (o.at === 'fall') {
        const k = o.from === 'hand' ? 0 : ((Math.round(age * 22 * (Math.sign(o.vx) || 1)) % 16) + 16) % 16
        f.put(foodNames[o.kind] + (k ? '~' + k : ''), o.x, o.y - (k ? 4 : 0))
        continue
      }
      const a = from(s, o), t = o.age / o.time, b = o.seat < 0 ? mouth(s) : towerTop(s.plates[o.seat]), way = b.x < a.x ? -1 : 1
      const k = t > .92 ? 0 : ((Math.round(t * 16 * way) % 16) + 16) % 16, high = o.seat < 0 ? 60 : 44
      const x = a.x + (b.x + (o.seat < 0 ? 0 : o.off) - a.x) * t, y = a.y + (b.y + place.lift - a.y) * t - 4 * high * t * (1 - t)
      f.put(foodNames[o.kind] + (k ? '~' + k : ''), x, y, false, o.from === 'tray' && t < .5 ? 1 : 0)
    }
  }
  // What a finger is holding, and where it would land.
  cast.held = (s, seat) => {
    const d = controls.drag
    if (d) {
      f.put(foodNames[d.kind], d.x, d.y + 6, false, 1)
      const i = stage.seats.findIndex((at, k) => s.guests[k].at === 'wait' && Math.abs(towerTop(s.plates[k]).x - d.x) < 30 && d.y < towerTop(s.plates[k]).y + 8)
      if (i >= 0 && !isRaw(d.kind)) {
        const top = towerTop(s.plates[i])
        for (let y = d.y + 14; y < top.y - 6; y += 7) f.put('ui/drop', d.x, y, false, 1)
        f.put(foodNames[d.kind], d.x, top.y + place.lift, false, 0, .3, .55)
      }
    }
    for (const c of s.cooks) if (c.hold && s.people[c.id] && c.id !== seat) {
      f.put(foodNames[c.hold], c.x, c.y + 6, false, 1)
      f.put('ui/paw' + c.id, c.x, c.y + 18, false, 1)
    }
  }

  function bird(s, time) {
    const b = s.bird, age = (s.tick - b.since) / second, p = s.plates[b.seat], top = towerTop(p), lift = place.lift
    let x, y, face = 'run' + Math.floor(time * 16) % 4, left = true
    if (b.at === 'away') {
      // Runs off to the right after a theft or a fright.
      if (age > 1.1 || b.since === 0) return
      x = p.x + 260 * age
      y = stage.floor - 60 * Math.max(0, 1 - age * 4)
      left = false
    } else if (b.at === 'come') {
      const t = Math.min(1, age)
      x = 640 + (p.x + 8 - 640) * Math.min(1, t * 1.25)
      y = stage.floor + (top.y - stage.floor) * smooth(.72, 1, t) - 30 * Math.sin(Math.PI * smooth(.72, 1, t))
    } else {
      x = top.x + 8
      y = top.y
      face = Math.floor(age * 5) % 2 ? 'peck' : 'look'
    }
    cast.birdAt.x = x
    cast.birdAt.y = y
    f.put('bird/' + face, x, y + lift, left, 0, b.at === 'peck' ? pulse() * .6 : 0)
  }

  // ---------- presents
  // What has been chosen stands somewhere it makes sense.
  function gear(s, time) {
    const lift = place.lift, floor = stage.floor
    if (s.gear[DRUM]) f.put(time % 1 < .12 ? 'drumDown' : 'drum', 330, floor + lift)
    if (s.gear[PICKS]) f.put('picks', 158, stage.shelf - 1 + lift)
    if (s.gear[PLATES]) f.put('plates', 316, stage.shelf + lift - 24)
    if (s.gear[BABY]) f.put('baby' + (time % 6 < .8 ? Math.floor(time * 8) % 4 : 0), 134, floor + lift)
    if (s.gear[NET]) for (const seat of stage.seats) f.put('net', seat.plate, floor + 30 + lift)
  }
  function gifts(s, time) {
    s.gifts.forEach((g, i) => {
      if (!g.kind) return
      const x = g.x + 2 * Math.sin(time * 1.3 + i), y = g.y + 2 * Math.sin(time * 2 + i * 2)
      f.put('balloon', x, y - 12)
      // The presents show what they do while they hang there.
      const t = (time * .8 + i / 3) % 1, hop = 4 * t * (1 - t)
      if (g.kind === BABY) {
        f.put('baby' + Math.floor(t * 8) % 4, x, y + 14)
        if (t < .6) f.put('food/tomato', x - 24, y - 8 + 14 * t)
      } else {
        f.put(g.kind === DRUM && hop < .24 ? 'drumDown' : gearNames[g.kind], x, y + (g.kind === HEART ? -5 - 3 * hop : 14))
        if (g.kind === DRUM) f.put('ui/note', x + 16 - 6 * t, y - 12 - 16 * t, false, 0, 0, t > .7 ? .5 : 0)
        if (g.kind === GRILL) {
          f.put(t < .5 ? 'food/raw' : 'food/patty', x, y - 12)
          f.put('ui/steam' + Math.floor(t * 6), x, y - 35)
        }
        if (g.kind === NET) f.put('food/tomato', x, y - 32 - 18 * (1 - smooth(0, .4, t)))
        if (g.kind === PICKS) f.put('food/pick', x + 8, y - 20 - 13 * hop)
        if (g.kind === PLATES) {
          f.put('food/heel', x, y - 4)
          f.put('food/cheese', x, y - 13 - 10 * (1 - smooth(0, .5, t)))
        }
      }
    })
  }

  // ---------- the tortoise's head
  // By day it hangs beside the deck and looks back at the cooks. At night it
  // stretches its neck and opens and closes its mouth in time with the song.
  const rise = s => {
    const g = s.tortoise, age = (s.tick - g.since) / second
    return g.at === 'walk' ? 0 : g.at === 'stop' ? smooth(1, 2.8, age) : g.at === 'hungry' ? 1 : 1 - smooth(2.2, 3.4, age)
  }
  const headTop = 262
  function mouth(s) { return rise(s) > .5 ? { x: 112, y: headTop - 62 } : { x: 66, y: 326 } }
  function head(s, time) {
    const g = s.tortoise, sway = Math.round(Math.sin(time * 1.4)), lift = place.lift, up = rise(s)
    if (up <= 0) {
      const near = s.foods.some(o => o.kind && o.at === 'toss' && o.seat < 0)
      const face = time < cast.chew ? cast.yuck ? 'yuck' : 'chew' : near ? 'open' : cast.fright > time ? 'scared' : g.at === 'stop' ? 'hungry' : time % 4.3 < .16 ? 'shut' : time % 17 < 3 ? 'away' : 'calm'
      f.put('head/' + face, 126, 337 + lift + sway)
      return
    }
    // The higher it gets, the more of the neck shows above the bend.
    const top = 272, y = Math.round(top + (headTop - top) * up) + sway, lean = Math.round(4 * up)
    f.put('bend', 42, top + lift)
    if (y < top) {
      const i = f.put('neck', 66, y), q = f.sprites
      q[i + 3] = top - y + lift + 2
      f.bend(i, 6, time * .8, lean, 14)
    }
    const face = g.at === 'happy' ? 'chew' : g.at === 'cross' ? 'cross' : g.at === 'stop' ? 'hungry' : mouthOpen(s) ? 'wide' : 'chew'
    f.put('face/' + face, 66 + lean, y + 3)
  }

  // ---------- bubbles
  function bar(x, y, fraction, colour) {
    f.put('bubble/track', x, y, false, 1)
    const fill = f.put('bubble/' + colour, x, y + 1, false, 1)
    f.sprites[fill + 2] = Math.ceil(42 * clamp(fraction, 0, 1))
  }
  function bubble(x, base, height, left) {
    f.put('bubble/foot', x, base, false, 1)
    const m = f.put('bubble/side', x, base - height, false, 1)
    f.sprites[m + 3] = height
    f.bend(m, 7)
    f.put('bubble/top', x, base - height, false, 1)
    bar(x, base, left, left < .25 ? 'red' : left < .5 ? 'yellow' : 'green')
  }

  // What it wants most, how much time is left, and how full it is already.
  function supper(s, time) {
    const g = s.tortoise
    if (g.at !== 'hungry') return
    const x = 176, y = 158 + Math.round(2 * Math.sin(time * 2))
    bubble(x, y, 30, g.left / supper_.time)
    if (g.wish) f.put(foodNames[g.wish], x, y - 11 + foodHeight[g.wish] / 2 - Math.round(2 * Math.abs(Math.sin(time * 6))), false, 1)
    const parts = 4, full = g.full / g.need * parts
    for (let i = 0; i < parts; i++) bar(x + 70 + 43 * i, y - 12, full - i, 'green')
    f.put('ui/love', x + 70 + 43 * parts - 12, y - 11, false, 1, g.full >= g.need ? .4 : 0)
  }

  // The burger in the bubble fills with colour while it's being built, and the
  // piece that belongs on top next blinks. So one look at the guest is enough.
  function bubbles(s, time) {
    supper(s, time)
    s.guests.forEach((g, id) => {
      if (g.at === 'wait') order(s, g, id, time)
      medals_(g, id, time)
    })
  }
  function order(s, g, id, time) {
    const t = clamp(((s.tick - g.since) / second - guests.seats[id].land + .08) / .25, 0, 1), p = s.plates[id]
    if (t <= 0) return
    let tall = 0
    for (let i = 0; i < g.size; i++) tall += foodHeight[g.order[i]]
    const x = g.x, h = tall + 12, shaky = g.no ? Math.round(2 * Math.sin(time * 50)) : 0, hidden = manners[g.kind].hides && !g.peek
    const base = Math.max(controls.view.top + h + 12 - f.dy, 191 + Math.round(2 * Math.sin(time * 2 + x)) + Math.round(6 * (1 - t)))
    bubble(x + shaky, base, h, g.left / g.patience)
    const built = p.wrong < 0 ? p.count : p.wrong
    let y = base - 3
    for (let i = 0; i < g.size; i++) {
      const pale = i < built ? 0 : hidden ? .93 : i === built ? .3 + .28 * Math.sin(time * 6) : .58
      f.put(foodNames[g.order[i]], x + shaky, y, false, 1, pale)
      y -= foodHeight[g.order[i]]
    }
  }
  // Three medals pop up one after the other: how fast, how well grilled, how neat.
  function medals_(g, id, time) {
    const { since, value } = served[id], age = time - since
    if (age > 2.1) return
    ;['time', 'fire', 'tower'].forEach((name, i) => {
      const t = age - .12 * i, grade = Math.floor(value / 3 ** i) % 3
      if (t < 0) return
      const pop = Math.min(1, t / .22), y = 172 - 16 * (1 - (1 - pop) ** 3) - 10 * smooth(1.6, 2.1, age)
      f.put('ui/medal/' + name + '-' + ['bronze', 'silver', 'gold'][grade], g.x - 50 + 27 * i, y - 14 - (i === 1 ? 6 : 0), false, 1, .7 * (1 - pop) + (grade === 2 && t < .5 ? .3 * Math.sin(t * 20) ** 2 : 0), age > 1.9 ? .5 : 0)
    })
  }
  return cast
}
const supper_ = supper
