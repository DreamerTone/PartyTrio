// Turns the state of the kitchen into pictures: cooks, guests, burgers, gear.
const foodNames = [, 'heel', 'crown', 'raw', 'patty', 'burnt', 'cheese', 'lettuce', 'tomato', 'onion', 'pickle', 'rawbacon', 'bacon', 'rawegg', 'egg',
  'mushroom', 'ring', 'plate', 'pick', 'burntbacon', 'burntegg', 'avocado', 'pineapple', 'hash', 'chili'].map(name => name && 'food/' + name)
const guestNames = manners.map(m => m.name)
const gearNames = ['', 'stove', 'drum', 'picks', 'net', 'baby0', 'plates', 'ui/heart1']

function makeCast(f, place, guests, controls) {
  const spins = new Map(), mood = [0, 1, 2].map(() => ({ act: '', until: 0 }))
  const cast = { hear, stove, line, plates, gear, gifts, foods, cooks, bird, head, bubbles, mood, fright: 0, chew: 0, yuck: false, open: 0, mine: 0 }
  let now = 0
  cast.frame = time => { now = time }
  const feel = (id, act, seconds) => { if (id >= 0 && id < 3) Object.assign(mood[id], { act, since: now, until: now + seconds }) }

  function hear(s, e, time) {
    now = time
    switch (e.type) {
      case 'toss': case 'throw': {
        const i = s.foods.findIndex(o => o.kind && o.by === e.id && o.since === s.tick)
        if (i < 0) break
        const o = s.foods[i]
        let last = .9
        if (o.aim >= 0 && o.aim < 9) last = Math.max(.1, (-o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * foodGravity * (stackTop(s.plates[o.aim]).y - o.y)))) / foodGravity)
        spins.set(i, { since: time, last, way: Math.sign(o.vx) || 1, turns: o.aim >= 0 && o.aim < 9 ? 1 : 0 })
        feel(e.id, 'let', .16)
        break
      }
      case 'catch': feel(e.id, 'catch', .22); break
      case 'grab': feel(e.id, e.value === 'line' || e.value === 'layer' ? 'reach' : e.value === 'plate' || e.value === 'food' ? 'bend' : 'reach', .12); break
      case 'down': feel(e.id, 'bend', .14); break
      case 'served': for (let i = 0; i < 3; i++) feel(i, i % 2 ? 'cheer' : 'clap', 1.1); break
      case 'storm': case 'sulk': for (let i = 0; i < 3; i++) feel(i, 'sad', 1.3); break
      case 'topple': for (let i = 0; i < 3; i++) feel(i, 'shock', .7); cast.fright = time + .9; break
      case 'fed':
        cast.chew = time + 1.3
        cast.yuck = isBurnt(e.value) || isRaw(e.value)
    }
  }

  function stove(g, time, white) {
    f.shade(g.x, g.y - 1, 30, 4, .9)
    f.put('stove', g.x, g.y + place.lift, false, 0, white)
    if (!g.kind) return
    const y = g.y - grillHeight + place.lift, frame = Math.floor(g.ticks * 12 / second)
    f.put(foodNames[g.kind], g.x, y, false, 0, white)
    if (isBurnt(g.kind)) return
    // Only the tips of the fire reach above the front lip of the grill.
    const flame = 'ui/flame' + frame % 6
    const i = f.put(flame, g.x, y + 17)
    f.sprites[i + 3] = atlas[flame][5] - 7
    // Leave a short gap between wisps. Smoke takes over as the food burns.
    const wisp = frame % 10
    if (wisp < 6 && g.ticks < 7.5 * second) {
      const drift = 7 * Math.sin(time * 3 + g.x) + place.wind * wisp
      f.put('ui/steam' + wisp, g.x + drift, y - atlas[foodNames[g.kind]][5] - 17)
    }
  }

  function line(s, target) {
    const y = 97 + place.lift, l = s.line
    const i = f.put('rope', 170, y), q = f.sprites
    q[i + 2] = 424
    f.bend(i, 4, -Math.floor(l.travel))
    for (let n = l.last; n < l.next; n++) {
      const x = Math.round(lineX(s, n)), kind = l.kinds[n % 16], swing = Math.round(Math.sin(l.travel * .06 + n) * .8 + place.wind * 3)
      if (x < 176) continue
      f.put('hook', x + (kind ? 0 : swing), y + 14)
      if (kind) f.put(foodNames[kind], x + swing, y + 22, false, 0, target === n ? pulse() : 0)
    }
  }
  const pulse = () => .22 + .2 * Math.sin(now * 9)

  function burger(p, white, topOnly, up = 0) {
    const total = stackHeight(p), lift = place.lift - up, age = now - (p.seen ?? 0)
    f.put('food/plate', p.x, p.y + lift, false, 0, topOnly ? 0 : white)
    let h = 0
    for (let i = 0; i < p.count; i++) {
      const at = layerAt(p, i, total), t = total ? h / total : 0
      const k = f.put(foodNames[p.kinds[i]], at.x, at.y + lift, false, 0, !topOnly || i === p.count - 1 ? white : 0)
      const slope = total ? p.lean * 1.5 * Math.sqrt(t) / total : 0
      if (Math.abs(slope) > .025) f.bend(k, 3, slope, 0, 0, Math.ceil(Math.abs(slope) * 21) + 1)
      h += foodHeight[p.kinds[i]]
    }
    if (p.pinned) f.put('food/pick', p.x + p.lean, p.y - plateHeight - total + 5 + lift)
  }

  function plates(s, held, target) {
    s.plates.forEach((p, i) => {
      if (!usable(p) || (p.at === 'hand') !== held) return
      if (!held) f.shade(p.x, p.y, 25, 4, .8)
      burger(p, target.i === i && (target.act === 'plate' || target.act === 'layer' || target.act === 'stack') ? pulse() : 0, target.act === 'layer')
    })
  }

  function gear(s, target) {
    s.gear.forEach((g, i) => {
      if (!g.kind) return
      const y = g.y + place.lift
      f.shade(g.x, g.y - 1, gearHalf[g.kind] * 1.1, 4, .8)
      if (g.kind === SPRING) f.put(g.bend > 22 ? 'drumDown' : 'drum', g.x, y)
      else if (g.kind === BABY) {
        const step = Math.floor(Math.abs(g.x) / 4) % 4, left = g.lastX !== undefined && g.x < g.lastX
        f.put('baby' + step, g.x, y)
      } else f.put(gearNames[g.kind], g.x, y, false, 0, target.act === 'pick' && target.i === i ? pulse() : 0)
      if (g.kind === PICKS && g.wait) f.shade(g.x, y - 16, 16, 14, .8)
    })
  }

  function gifts(s, time, target) {
    s.gifts.forEach((g, i) => {
      if (!g.kind) return
      const x = g.x + 2 * Math.sin(time * 1.3 + i), y = g.y + 2 * Math.sin(time * 2 + i * 2)
      const white = target.act === 'gift' && target.i === i ? pulse() : 0
      f.put('balloon', x, y - 12, false, 0, white)
      // Let the presents demonstrate themselves while they hang in reach.
      const t = (time * .8 + i / 3) % 1, hop = 4 * t * (1 - t)
      if (g.kind === BABY) {
        f.put('baby' + Math.floor(t * 8) % 4, x, y + 14, false, 0, white)
        f.put('food/plate', x, y - 6)
        f.put('food/crown', x, y - 11)
      } else if (g.kind === SPRING) {
        const hit = hop < .24
        f.put(hit ? 'drumDown' : 'drum', x, y + 14, false, 0, white)
        f.put('food/heel', x, y - 1 - 24 * hop + (hit ? 5 : 0))
      } else {
        f.put(gearNames[g.kind], x, y + (g.kind === HEART ? -5 - 3 * hop : 14), false, 0, white)
        if (g.kind === GRILL) {
          f.put(t < .5 ? 'food/raw' : 'food/patty', x, y - 12)
          f.put('ui/steam' + Math.floor(t * 6), x, y - 35)
        }
        if (g.kind === NET) f.put('food/tomato', x, y - 32 - 18 * (1 - smooth(0, .4, t)))
        if (g.kind === PICKS) f.put('food/pick', x + 8, y - 20 - 13 * hop)
        if (g.kind === PLATES) f.put('food/plate', x, y - 5 - 6 * hop)
      }
    })
  }

  function foods(s, time, target) {
    s.foods.forEach((o, i) => {
      if (!o.kind || o.at === 'hand') return
      const lift = o.at === 'floor' ? place.lift : 0
      let name = foodNames[o.kind]
      if (o.at === 'air' && o.kind !== PICK) {
        const spin = spins.get(i), age = (s.tick - o.since) / second
        let turn = age * 1.4 * (Math.sign(o.vx) || 1)
        if (spin && time - spin.since < spin.last + .1) turn = spin.turns ? spin.way * smooth(0, 1, (time - spin.since) / spin.last) : age * 1.6 * spin.way
        const k = ((Math.round(turn * 16) % 16) + 16) % 16
        if (k) name += '~' + k
        f.put(name, o.x, o.y - (k ? 4 : 0), false, 0)
      } else f.put(name, o.x, o.y + lift, false, 0, target.act === 'food' && target.i === i ? pulse() : 0)
    })
  }

  function pose(s, c, m) {
    const hold = busy(c), p = s.plates[c.plate], fast = Math.abs(c.vx)
    if (m.until > now && !hold && c.grounded && fast < 40) {
      const k = Math.floor((now - m.since) * 7) % 2
      if (m.act === 'cheer' || m.act === 'sad') return m.act + k
      if (m.act === 'clap') return k ? 'clap' : 'cheer1'
      return m.act
    }
    if (m.until > now && (m.act === 'let' || m.act === 'reach')) return m.act
    if (!c.grounded) {
      const at = c.vy < -190 ? 'rise' : c.vy < 150 ? 'float' : 'fall'
      return hold ? 'hold' + at[0].toUpperCase() + at.slice(1) : at
    }
    if (landed[c.id] > now - .07 && fast < 60) return hold ? 'holdCrouch' : 'crouch'
    if (p && Math.abs(p.lean) > 15 && fast < 150) return 'tip' + Math.floor(now * 9) % 2
    if (fast > 14) return (hold ? 'carry' : 'run') + Math.floor(c.distance / 8.5) % 8
    return (hold ? 'hold' : 'stand') + Math.floor(now * 3.4 + c.id * 1.3) % 4
  }

  // In a jump the arms stretch, and what they carry goes up with the paws.
  const paws = { holdCrouch: -5, holdRise: 11, holdFloat: 11, holdFall: 9 }, raised = [0, 0, 0]
  const flying = [false, false, false], landed = [-9, -9, -9]
  let drawn = 0

  function cooks(s, nudge, seat = 0) {
    const step = Math.max(0, Math.min(.1, now - drawn))
    drawn = now
    // Take turns so a queue of impatient guests still produces only one drop.
    const hurry = s.guests.some(g => g.at === 'wait' && g.left < g.patience * .25)
    const turn = s.tick / (second * .6), drop = turn % 1
    // The local scarf and paws must stay visible when two cooks cross.
    for (let layer = 2; layer >= 0; layer--) {
      const id = (seat + layer) % 3
      // Move the whole drawing together, including any burger and the paws.
      const dx = Math.round(nudge?.[id].x ?? 0), dy = Math.round(nudge?.[id].y ?? 0)
      f.dx += dx
      f.dy += dy
      const c = s.cooks[id], floor = below(c.x, c.y), lift = place.lift
      f.shade(c.x, floor + lift, 15 - Math.min(8, (floor - c.y) * .06), 3, .9)
      if (flying[id] && c.grounded) landed[id] = now
      flying[id] = !c.grounded
      const at = pose(s, c, mood[id])
      raised[id] += ((paws[at] ?? 0) - raised[id]) * Math.min(1, step * 30)
      const up = Math.round(raised[id])
      f.put('fox' + id + '/' + at, c.x, c.y + lift, c.facing < 0)
      if (hurry && Math.floor(turn) % 3 === id && drop < .8) {
        f.put('ui/sweat', c.x - c.facing * (15 + 23 * drop), c.y + lift - 38 - 30 * drop + 46 * drop * drop, false, 0, 0, smooth(.55, .8, drop))
      }
      if (c.food >= 0) {
        const o = s.foods[c.food]
        f.put(foodNames[o.kind], c.x + 2 * c.facing, c.y - 49 + lift - up + handBob(c))
      }
      if (c.gear) f.put(gearNames[c.gear], c.x, c.y - 49 + lift - up)
      if (c.plate >= 0) burger(s.plates[c.plate], 0, false, up)
      f.dx -= dx
      f.dy -= dy
    }
  }
  const handBob = c => c.grounded && Math.abs(c.vx) > 14 ? -(Math.floor(c.distance / 8.5) % 4 === 1) : 0

  function bird(s) {
    const b = s.bird, moving = b.x !== cast.birdX
    f.shade(b.x, stage.floor + place.lift, 12, 3, .7)
    f.put('bird/' + (b.chew ? b.chew > 60 ? 'peck' : 'gulp' : moving ? 'run' + Math.floor(Math.abs(b.x) / 7) % 4 : now % 4 < .8 ? 'look' : 'stand'), b.x, stage.floor + place.lift, b.facing < 0)
    cast.birdX = b.x
  }

  // By day its head hangs beside the deck and looks back at the cooks. At night
  // it stretches its neck and holds its mouth over the mat.
  function head(s, time) {
    const g = s.tortoise, age = (s.tick - g.since) / second, sway = Math.round(Math.sin(time * 1.4)), lift = place.lift
    const up = g.at === 'walk' ? 0 : g.at === 'stop' ? smooth(2, 4.7, age) : g.at === 'hungry' ? 1 : 1 - smooth(2.4, 3.9, age)
    if (up <= 0) {
      const near = s.foods.some(o => o.kind && o.at === 'air' && o.x < 170 && o.vx < 0) || s.cooks.some(c => c.x < stage.mouth + 14 && (c.food >= 0 || c.plate >= 0))
      const face = time < cast.chew ? cast.yuck ? 'yuck' : 'chew' : near ? 'open' : cast.fright > time ? 'scared' : g.at === 'stop' ? 'hungry' : time % 4.3 < .16 ? 'shut' : time % 17 < 3 ? 'away' : 'calm'
      f.put('head/' + face, 126, 337 + lift + sway)
      return
    }
    // The higher it gets, the more of the neck shows above the bend.
    const top = 272, reach = stage.floor - hungerNow(s) + 58, y = Math.round(top + (reach - top) * up) + sway, lean = Math.round(4 * up)
    f.put('bend', 42, top + lift)
    if (y < top) {
      const i = f.put('neck', 66, y), q = f.sprites
      q[i + 3] = top - y + lift + 2
      f.bend(i, 6, time * .8, lean, 14)
    }
    const face = g.at === 'happy' ? age < .3 ? 'wide' : 'chew' : g.at === 'cross' ? 'cross' : g.at === 'stop' ? 'hungry' : tall(s) > g.need * .72 || time % 5 < .8 ? 'wide' : 'hungry'
    f.put('face/' + face, 66 + lean, y + 3)
  }
  const hungerNow = s => s.tortoise.need || hunger(s.day)
  const tall = s => Math.max(0, ...s.plates.filter(p => p.at === 'rest' && Math.abs(p.x - stage.tray) < 26).map(p => stackHeight(p)))

  function patience(x, y, fraction) {
    const left = clamp(fraction, 0, 1)
    const colour = left < .25 ? 'red' : left < .5 ? 'yellow' : 'green'
    f.put('bubble/track', x, y, false, 1)
    const fill = f.put('bubble/' + colour, x, y + 1, false, 1)
    f.sprites[fill + 2] = Math.ceil(42 * left)
  }

  function bubble(x, base, height, left) {
    f.put('bubble/foot', x, base, false, 1)
    const m = f.put('bubble/side', x, base - height, false, 1)
    f.sprites[m + 3] = height
    f.bend(m, 7)
    f.put('bubble/top', x, base - height, false, 1)
    patience(x, base, left)
  }

  // The same clock as a guest's, exactly where the top of supper needs
  // to reach. Any mix works, so cycle the food instead of showing a recipe.
  function supper(s, time) {
    const g = s.tortoise
    if (g.at !== 'hungry' && !(g.at === 'stop' && s.tick - g.since > 2 * second)) return
    const x = stage.tray + 20, y = stage.floor - plateHeight - g.need + place.lift
    bubble(x, y, 23, g.left / supperTime(s.day))
    const kind = [HEEL, TOMATO, RING, CROWN][Math.floor(time * .85) % 4]
    f.put(foodNames[kind], x, y - 12 + foodHeight[kind] / 2, false, 1)
  }

  // The burger in the bubble fills with colour while it's being built, and the
  // piece that belongs on top next blinks. So one look at the guest is enough.
  function bubbles(s, time) {
    supper(s, time)
    const plans = plan(s)
    s.guests.forEach((g, id) => {
      if (g.at !== 'wait') return
      const t = clamp(((s.tick - g.since) / second - guests.seats[id].land + .08) / .25, 0, 1)
      if (t <= 0) return
      let tall = 0
      for (let i = 0; i < g.size; i++) tall += foodHeight[g.order[i]]
      const x = g.x, h = tall + 12, shaky = g.no > 1.2 * second ? Math.round(2 * Math.sin(time * 50)) : 0
      const base = Math.max(controls.view.top + h + 12 - f.dy,
        191 + Math.round(2 * Math.sin(time * 2 + x)) + Math.round(6 * (1 - t)))
      bubble(x + shaky, base, h, g.left / g.patience)
      const built = plans.find(o => o.g === g)?.p.count ?? 0
      let y = base - 3
      for (let i = 0; i < g.size; i++) {
        const pale = i < built ? 0 : i === built ? .3 + .28 * Math.sin(time * 6) : .58
        f.put(foodNames[g.order[i]], x + shaky, y, false, 1, pale)
        y -= foodHeight[g.order[i]]
      }
    })
  }
  return cast
}
