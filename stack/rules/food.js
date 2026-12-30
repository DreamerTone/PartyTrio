// Every food has the number of its picture on the food sheets, counted from 1.
const HEEL = 1, CROWN = 2, RAW = 3, PATTY = 4, BURNT = 5, CHEESE = 6, LETTUCE = 7, TOMATO = 8, ONION = 9, PICKLE = 10,
  RAWBACON = 11, BACON = 12, RAWEGG = 13, EGG = 14, MUSHROOM = 15, RING = 16, PICK = 18, BURNTBACON = 19, BURNTEGG = 20,
  AVOCADO = 21, PINEAPPLE = 22, HASH = 23, CHILI = 24
// How much taller each one makes the burger.
const foodHeight = [0, 9, 15, 10, 10, 10, 3, 5, 6, 5, 4, 5, 5, 5, 5, 6, 8, 0, 0, 5, 5, 5, 6, 8, 5]
// raw, ready, black
const grilled = [[RAW, PATTY, BURNT], [RAWBACON, BACON, BURNTBACON], [RAWEGG, EGG, BURNTEGG]]
const recipeOf = kind => grilled.find(r => r.includes(kind))
const isRaw = kind => grilled.some(r => r[0] === kind)
const isBurnt = kind => grilled.some(r => r[2] === kind)
const rawOf = kind => recipeOf(kind)?.[0] ?? kind
const foodGravity = 900, grillTime = { ready: 4 * second, black: 11 * second }, grillHeight = 26

function newFood() {
  return { kind: 0, at: '', x: 0, y: 0, vx: 0, vy: 0, by: -1, aim: -1, since: 0 }
}

// Takes a free slot. When there is none, the oldest food on the floor makes room.
function addFood(s, kind, at, x, y) {
  let slot = null
  for (const f of s.foods) {
    if (!f.kind) {
      slot = f
      break
    }
    if (f.at !== 'hand' && (!slot || f.since < slot.since)) slot = f
  }
  Object.assign(slot, { kind, at, x, y, vx: 0, vy: 0, by: -1, aim: -1, since: s.tick })
  return slot
}

function clearFood(f) {
  f.kind = 0
  f.at = ''
}

function fling(s, f, vx, vy, by = -1, aim = -1) {
  Object.assign(f, { at: 'air', vx, vy, by, aim, since: s.tick })
}

function stepFoods(s) {
  for (const f of s.foods) {
    if (f.at === 'floor' && s.tick - f.since > 14 * second) clearFood(f)
    if (f.at !== 'air') continue
    const y = f.y
    f.vx += s.wind * .5 * dt
    f.x += f.vx * dt
    f.y += (f.vy + .5 * foodGravity * dt) * dt
    f.vy += foodGravity * dt
    if (f.y > stage.floor + 40) {
      // Over the edge. In front the tortoise is waiting with its mouth open.
      emit(s, f.x < 320 ? 'fed' : 'lost', f.x, f.y, f.kind, f.by)
      clearFood(f)
      continue
    }
    if (caught(s, f) || f.vy <= 0 || landOnPlate(s, f, y) || landOnGrill(s, f, y) || bounce(s, f, y)) continue
    if (f.x < stage.edge[0] - 6 || f.x > stage.edge[1] + 8) continue
    const net = netAt(s, f.x, y, f.y), floor = net ? net.y - netHeight : below(f.x, y)
    if (f.y < floor) continue
    Object.assign(f, { y: floor, at: 'floor', since: s.tick, by: -1, aim: -1 })
    emit(s, net ? 'netted' : 'splat', f.x, f.y, f.kind)
  }
}

// Flying food lands in empty hands, unless it was tossed at a burger.
function caught(s, f) {
  if (f.aim >= 0) return false
  for (const c of s.cooks) {
    if (busy(c) || (f.by === c.id && s.tick - f.since < 90)) continue
    if (Math.abs(f.x - c.x) > 24 || f.y < c.y - 66 || f.y > c.y - 8) continue
    c.food = s.foods.indexOf(f)
    f.at = 'hand'
    emit(s, 'catch', f.x, f.y, f.kind, c.id)
    return true
  }
  return false
}

function bounce(s, f, from) {
  const spring = springAt(s, f.x, from, f.y)
  if (!spring) return false
  f.y = spring.y - springHeight
  f.vy = -clamp(f.vy * .92, 300, 520)
  f.aim = -1
  spring.bend = 30
  emit(s, 'boing', f.x, f.y, f.kind)
  return true
}

function landOnGrill(s, f, from) {
  if (!isRaw(f.kind)) return false
  const slot = s.grill.find(g => g.x && !g.kind && from <= g.y - grillHeight && f.y >= g.y - grillHeight && Math.abs(f.x - g.x) < 22)
  if (slot) putOnGrill(s, slot, f)
  return !!slot
}

function putOnGrill(s, slot, f) {
  slot.kind = f.kind
  slot.ticks = 0
  emit(s, 'sizzle', slot.x, slot.y - grillHeight, f.kind)
  clearFood(f)
}

function stepGrill(s) {
  for (const g of s.grill) {
    if (!g.kind) continue
    g.ticks++
    const turn = g.ticks === grillTime.ready ? 1 : g.ticks === grillTime.black ? 2 : 0
    if (!turn) continue
    g.kind = recipeOf(g.kind)[turn]
    emit(s, turn === 1 ? 'ready' : 'burnt', g.x, g.y - grillHeight, g.kind)
  }
}
