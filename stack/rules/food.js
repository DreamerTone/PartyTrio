// Every food has the number of its picture on the food sheets, counted from 1.
const HEEL = 1, CROWN = 2, RAW = 3, PATTY = 4, BURNT = 5, CHEESE = 6, LETTUCE = 7, TOMATO = 8, ONION = 9, PICKLE = 10,
  RAWBACON = 11, BACON = 12, RAWEGG = 13, EGG = 14, MUSHROOM = 15, RING = 16, PICK = 18, BURNTBACON = 19, BURNTEGG = 20,
  AVOCADO = 21, PINEAPPLE = 22, HASH = 23, CHILI = 24
// How much taller each one makes the burger.
const foodHeight = [0, 9, 15, 10, 10, 10, 3, 5, 6, 5, 4, 5, 5, 5, 5, 6, 8, 0, 0, 5, 5, 5, 6, 8, 5]
// raw, done, black, how many sides, seconds for one side
const grilled = [[RAW, PATTY, BURNT, 2, 5.2], [RAWBACON, BACON, BURNTBACON, 1, 4.6], [RAWEGG, EGG, BURNTEGG, 1, 3.8]]
const recipeOf = kind => kind ? grilled.find(r => r[0] === kind || r[1] === kind || r[2] === kind) : undefined
const isRaw = kind => grilled.some(r => r[0] === kind)
const isBurnt = kind => grilled.some(r => r[2] === kind)
const foodGravity = 900

// Food in the air. 'toss' flies in an arc from a tray, the grill or a hand to a
// burger or into the tortoise's mouth. 'fall' drops from where it was let go.
const newFood = () => ({ kind: 0, at: '', quality: 1, seat: 0, off: 0, from: '', which: 0, age: 0, time: 1, x: 0, y: 0, vx: 0, vy: 0, by: -1, since: 0 })
function addFood(s, kind, at, more) {
  let slot = s.foods.find(f => !f.kind)
  if (!slot) slot = s.foods.reduce((a, b) => b.since < a.since ? b : a)
  return Object.assign(slot, newFood(), { kind, at, since: s.tick }, more)
}

// seat -1 is the tortoise's mouth.
function toss(s, kind, seat, more) {
  const time = seat < 0 ? .5 : .4
  emit(s, 'toss', seat < 0 ? stage.mouth : stage.seats[seat].plate, stage.floor, kind, seat, more.by ?? -1)
  return addFood(s, kind, 'toss', { seat, time: Math.round(time * second), ...more })
}

function stepFoods(s) {
  for (const f of s.foods) {
    if (!f.kind) continue
    f.age++
    if (f.at === 'toss') {
      if (f.age < f.time) continue
      const kind = f.kind
      f.kind = 0
      if (f.seat < 0) swallow(s, f, kind)
      else landOn(s, f.seat, kind, f.quality, f.off, f.by, false)
      continue
    }
    const from = f.y
    f.vy += foodGravity * dt
    f.vx += s.wind * .5 * dt
    f.x += f.vx * dt
    f.y += f.vy * dt
    if (f.vy > 0 && f.age > 6 && f.from === 'hand' && dropOn(s, f, from)) continue
    if (f.y < stage.floor) continue
    emit(s, 'splat', f.x, stage.floor, f.kind, -1, f.by)
    f.kind = 0
  }
}

function dropOn(s, f, from) {
  for (let i = 0; i < 3; i++) {
    const p = s.plates[i], top = towerTop(p)
    if (s.guests[i].at !== 'wait' || from > top.y + 1 || f.y < top.y || Math.abs(f.x - top.x) > 30) continue
    const kind = f.kind
    f.kind = 0
    landOn(s, i, kind, f.quality, f.x - top.x, f.by, true)
    return true
  }
  return false
}
