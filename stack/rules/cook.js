// A cook runs, jumps and carries one thing at a time. One button does the rest:
// grab, toss, throw, put on the grill, put down, feed the tortoise or place a present.
const jumpUp = 98, rise = 2 * jumpUp / (.36 * .36), fall = 1700, reachUp = 50
const pace = { free: 172, food: 158, plate: 130 }

function newCook(id, x, person) {
  return {
    id, x, y: stage.floor, lastX: x, lastY: stage.floor, vx: 0, vy: 0, facing: 1,
    grounded: true, jumping: false, coyote: 0, buffer: 0, distance: 0, idle: 0,
    food: -1, plate: -1, gear: 0, did: '', since: 0, marker: person ? 960 : 0
  }
}

const busy = c => c.food >= 0 || c.plate >= 0 || c.gear > 0
const hands = c => ({ x: c.x + (c.plate < 0 ? 6 * c.facing : 0), y: c.y - reachUp })

function stepCook(s, c, input) {
  c.lastX = c.x
  c.lastY = c.y
  if (c.marker) c.marker--
  const before = c.vx, speed = pace[c.plate >= 0 ? 'plate' : c.food >= 0 || c.gear ? 'food' : 'free']
  let dir = input.direction
  if ((c.x <= stage.edge[0] && dir < 0) || (c.x >= stage.edge[1] && dir > 0)) dir = 0
  if (dir) c.facing = Math.sign(dir)
  // Plates start and stop softly, so a short tap is enough to balance one.
  const change = speed * dt / (c.plate >= 0 ? .3 : dir ? .1 : .08)
  c.vx += clamp(dir * speed - c.vx, -change, change)
  c.x = clamp(c.x + c.vx * dt, stage.edge[0], stage.edge[1])
  if (c.grounded) c.distance += Math.abs(c.x - c.lastX)
  c.idle = c.grounded && !c.vx ? c.idle + dt : 0

  if (input.pressed) c.buffer = .12
  const ground = below(c.x, c.y)
  if (c.grounded && ground > c.y) {
    c.grounded = false
    c.coyote = .09
  }
  if (c.buffer > 0 && (c.grounded || c.coyote > 0)) {
    c.vy = -Math.sqrt(2 * rise * jumpUp)
    c.grounded = false
    c.jumping = true
    c.coyote = c.buffer = 0
    emit(s, 'jump', c.x, c.y, 0, c.id)
  }
  if (!c.grounded) fly(s, c, input, ground)
  c.coyote -= dt
  c.buffer -= dt

  if (c.food >= 0) Object.assign(s.foods[c.food], hands(c))
  if (c.plate >= 0) {
    const p = s.plates[c.plate]
    Object.assign(p, hands(c))
    p.push = c.vx
    stepPlate(s, p, (c.vx - before) / dt)
  }
  if (input.action) useHands(s, c)
}

function fly(s, c, input, ground) {
  if (c.jumping && !input.held && c.vy < -170) c.vy += 3600 * dt
  c.vy = Math.min(430, c.vy + (c.vy < 0 ? rise : fall) * dt)
  const from = c.y
  c.y += c.vy * dt
  if (c.vy < 0) return
  // The drum only throws you up while you hold the button.
  const spring = input.held && springAt(s, c.x, from, c.y), plate = c.plate >= 0 && s.plates[c.plate]
  if (spring || c.y >= ground) {
    // A hard landing makes whatever already leans lean more.
    if (plate) plate.sway += plate.lean * 2.2 + c.vx * .12
    c.jumping = false
  }
  if (spring) {
    c.y = spring.y - springHeight
    c.vy = -Math.sqrt(2 * rise * 160)
    spring.bend = 40
    emit(s, 'boing', c.x, c.y, 0, c.id)
  } else if (c.y >= ground) {
    emit(s, 'land', c.x, ground, c.vy, c.id)
    c.y = ground
    c.vy = 0
    c.grounded = true
  }
}

// What the button would do right now. Its picture on the screen shows the same.
function whatNow(s, c) {
  if (c.gear) {
    const x = c.grounded ? nearSpot(s, c.gear, c.x + 10 * c.facing, c.y, 36) : null
    return { act: x === null ? '' : 'set', x: x ?? 0 }
  }
  // At breakfast a leftover or an empty plate shouldn't block a present.
  if (s.choosing === 1 && (c.grounded || !busy(c))) {
    const i = s.gifts.findIndex(g => g.kind && Math.hypot(g.x - c.x, (g.y - hands(c).y) * .5) < 40)
    if (i >= 0) return { act: 'gift', i }
  }
  const front = s.tortoise.at === 'walk' && c.x < stage.mouth + 14 && c.y > stage.floor - 40
  if (c.plate >= 0) return { act: front && s.plates[c.plate].count ? 'feed' : c.grounded ? 'down' : '' }
  if (c.food >= 0) {
    if (front) return { act: 'feed' }
    const slot = isRaw(s.foods[c.food].kind) ? nearSlot(s, c, false) : -1
    if (slot >= 0) return { act: 'grill', i: slot }
    const plate = nearPlate(s, c)
    return plate >= 0 ? { act: 'stack', i: plate } : { act: 'throw' }
  }
  return nearest(s, c)
}

function nearSlot(s, c, done) {
  let best = -1, near = 32
  s.grill.forEach((g, i) => {
    const d = g.x ? Math.abs(g.x - c.x) + Math.abs(g.y - c.y) * .6 : Infinity
    if ((done ? g.kind && !isRaw(g.kind) : !g.kind) && d < near) {
      near = d
      best = i
    }
  })
  return best
}

// A burger he can toss something onto: beside him, or straight down from a loft.
function nearPlate(s, c) {
  let best = -1, near = 48
  const h = hands(c)
  s.plates.forEach((p, i) => {
    const top = stackTop(p), d = Math.abs(p.x - c.x)
    if (!usable(p) || p.count >= most || d >= near || top.y < h.y - 30 || top.y > h.y + 200 || below(p.x, h.y) < p.y - 1) return
    near = d
    best = i
  })
  return best
}

// The closest thing his empty hands can get hold of.
function nearest(s, c) {
  const h = hands(c)
  let best = { act: '', i: -1 }, near = 34
  const offer = (d, act, i) => {
    if (d >= near) return
    near = d
    best = { act, i }
  }
  s.foods.forEach((f, i) => {
    if (f.at === 'air' && f.aim < 0) offer(Math.hypot(f.x - c.x, f.y - c.y + 34) - 20, 'food', i)
    if (f.at === 'floor' && f.y - c.y < 20 && c.y - f.y < 60) offer(Math.abs(f.x - c.x), 'food', i)
  })
  const slot = nearSlot(s, c, true)
  if (slot >= 0) offer(Math.abs(s.grill[slot].x - c.x) - 6, 'take', slot)
  s.gear.forEach((g, i) => g.kind === PICKS && !g.wait && Math.abs(g.y - c.y) < 24 && offer(Math.abs(g.x - c.x) + 4, 'pick', i))
  // From the ground he lifts the whole plate, from above only the top layer.
  s.plates.forEach((p, i) => {
    if (p.at !== 'rest') return
    const top = stackTop(p)
    if (!c.grounded && p.count && h.y < top.y + 6) offer(Math.hypot(top.x - c.x, (top.y - h.y) * .7), 'layer', i)
    else if (Math.abs(p.y - c.y) < 24) offer(Math.abs(p.x - c.x) - 3, 'plate', i)
  })
  if (Math.abs(stage.line.y - h.y) < 28) {
    for (let n = s.line.last; n < s.line.next; n++) if (s.line.kinds[n % 16]) offer(Math.hypot(lineX(s, n) - c.x, (stage.line.y - h.y) * .5), 'line', n)
  }
  return best
}

function useHands(s, c) {
  const now = whatNow(s, c), h = hands(c), p = s.plates[c.plate], f = s.foods[c.food]
  if (!now.act) return
  c.did = now.act
  c.since = s.tick
  switch (now.act) {
    case 'set':
      setGear(s, c.gear, now.x, c.y)
      c.gear = 0
      return
    case 'feed':
      // Everything slides over the front edge, right into its mouth.
      if (p) {
        for (let i = p.count - 1; i >= 0; i--) fling(s, addFood(s, p.kinds[i], 'air', c.x - 6, h.y - i * 5), -120 - 9 * i, -110 - 12 * i, c.id, 99)
        return emptyPlate(p)
      }
      fling(s, f, -150, -150, c.id, 99)
      c.food = -1
      return
    case 'down': {
      const x = clamp(c.x + c.facing * 12, stage.edge[0], stage.edge[1])
      p.at = 'rest'
      p.x = below(x, c.y) === c.y ? x : c.x
      p.y = c.y
      p.sway = clamp(p.sway, -60, 60)
      c.plate = -1
      return emit(s, 'down', p.x, p.y, 0, c.id)
    }
    case 'grill':
      putOnGrill(s, s.grill[now.i], f)
      c.food = -1
      return
    case 'stack': return toss(s, c, f, s.plates[now.i], now.i)
    case 'throw':
      fling(s, f, c.facing * 215 + c.vx * .4, -255 + c.vy * .25, c.id)
      c.food = -1
      return emit(s, 'throw', h.x, h.y, f.kind, c.id)
    case 'plate': {
      const plate = s.plates[now.i]
      plate.at = 'hand'
      plate.sway += (plate.x - c.x) * .8
      c.plate = now.i
      break
    }
    case 'gift':
      if (f) {
        clearFood(f)
        c.food = -1
      }
      if (p) {
        Object.assign(p, { at: 'rest', x: c.x, y: c.y, push: 0 })
        c.plate = -1
      }
      c.gear = s.gifts[now.i].kind
      s.gifts[now.i].kind = 0
      s.choosing = 2
      s.since = s.tick
      if (c.gear !== HEART) break
      c.gear = 0
      return heal(s, h.x, h.y, c.id)
    case 'food':
      c.food = now.i
      s.foods[now.i].at = 'hand'
      break
    default: c.food = s.foods.indexOf(addFood(s, pickUp(s, now), 'hand', h.x, h.y))
  }
  emit(s, 'grab', h.x, h.y, now.act, c.id)
}

// Up over the edge of the burger and down onto it. Running shifts where it lands.
function toss(s, c, f, p, i) {
  const top = stackTop(p), h = hands(c)
  const vy = -Math.sqrt(2 * foodGravity * (Math.max(0, h.y - top.y) + 14))
  const time = (-vy + Math.sqrt(vy * vy + 2 * foodGravity * Math.max(0, top.y - h.y))) / foodGravity
  const goal = p.x + (p.at === 'hand' ? p.push * time : 0) + c.vx * .1
  fling(s, f, (goal - f.x) / time, vy, c.id, i)
  c.food = -1
  emit(s, 'toss', h.x, h.y, f.kind, c.id)
}

function pickUp(s, { act, i }) {
  let kind
  if (act === 'take') {
    kind = s.grill[i].kind
    s.grill[i].kind = 0
  } else if (act === 'line') {
    kind = s.line.kinds[i % 16]
    s.line.kinds[i % 16] = 0
  } else if (act === 'pick') {
    kind = PICK
    s.gear[i].wait = 18 * second
  } else {
    const p = s.plates[i]
    kind = p.kinds[--p.count]
    p.kinds[p.count] = p.offs[p.count] = 0
    p.since = s.tick
  }
  return kind
}
