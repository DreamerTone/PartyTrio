// Check the directions a new player actually sees, including a change of seat.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './load.mjs'

const src = readFileSync(new URL('../../stack/tutor.js', import.meta.url), 'utf8')
const K = load(rules => rules + `
const picture = {put() {}}, place = {lift: 0}, controls = {mode: 'key', used: {}}
` + src + '\nObject.assign(globalThis, { tutor, controls, writeMenu, bringGifts, useHands, stepPlate, addLayer, nextOnLine })')
const { tutor, controls, writeMenu, bringGifts, useHands, stepPlate, addLayer, nextOnLine } = globalThis
const s = K.newKitchen(4, [true, true, true]), [red, green] = s.cooks
const draw = (id, t) => tutor.draw(s, id, t, .25)

// Three first jobs from a single order. Following all three arrows must
// leave the kitchen (including its random seed) completely untouched.
const g = s.guests[0]
Object.assign(g, { at: 'wait', size: 3, left: 9000 })
g.order.splice(0, 3, K.HEEL, K.PATTY, K.CROWN)
s.line.kinds.fill(0)
s.line.kinds.splice(2, 3, K.CROWN, K.RAW, K.HEEL)
const before = JSON.stringify(s)
const jobs = s.cooks.map(c => { draw(c.id, 1); return tutor.brain.kind })
assert.deepEqual(jobs, [K.HEEL, K.RAW, K.CROWN])
assert.equal(JSON.stringify(s), before)

// Standing over the stove, with a raw patty in hand. The route goes
// off the loft first. The X prompt is useful only after landing.
const loft = K.stage.lofts[0]
Object.assign(green, { food: 0, x: s.grill[0].x, y: loft.y })
Object.assign(s.foods[0], { kind: K.RAW, at: 'hand' })
draw(1, 2)
assert.ok(tutor.x < loft.x[0] && tutor.y > loft.y && tutor.shown)
assert.equal(tutor.ready, false)
green.y = K.stage.floor
draw(1, 3)
assert.ok(tutor.ready && !tutor.shown)
controls.mode = 'point'
draw(1, 4)
assert.ok(tutor.ready && tutor.shown)

// A friend's plate is on the way to the mat. The carried ingredient has
// nowhere to go yet. No stale hook number should be used as a plate index.
s.tortoise.at = 'hungry'
s.plates[0].at = 'hand'
red.plate = 0
s.plates[1].at = 'away'
draw(1, 5)
assert.equal(tutor.brain.act, 'near')
assert.equal(tutor.shown, 0)

// Last night's food must not stop anyone choosing this morning's gift.
s.tortoise.at = 'walk'
bringGifts(s)
const gift = s.gifts[0], kind = gift.kind
gift.y = 200
green.x = gift.x
draw(1, 6)
assert.ok(tutor.ready)
useHands(s, green)
assert.equal(green.gear, kind)
assert.equal(green.food, -1)
assert.equal(s.foods[0].kind, 0)

// A cold layer belongs on the plate under the loft. The helper has to
// come down first, even when it is already close enough horizontally.
const stuck = K.newKitchen(), helper = stuck.cooks[1], plate = stuck.plates[0]
Object.assign(helper, { x: 244, y: loft.y, food: 0 })
Object.assign(stuck.foods[0], { at: 'hand', kind: K.HEEL })
plate.x = 276
const brain = Object.assign(K.newHelper(1), { act: 'pile', target: 0 })
K.perform(stuck, helper, brain)
assert.equal(brain.input.pressed, false)
assert.equal(brain.input.direction, 1)

// A pair of earlier orders without plates must not starve the third
// guest of a crown, even though it comes last in the list of requests.
stuck.cooks.forEach(c => c.idle = 4)
stuck.guests.forEach((guest, i) => {
  Object.assign(guest, { at: 'wait', size: 3, left: 100 })
  guest.order.splice(0, 3, K.HEEL, i === 2 ? K.PATTY : 6, K.CROWN)
})
stuck.plates[1].at = 'away'
stuck.line.kinds.fill(0)
addLayer(stuck, plate, K.HEEL, 0)
addLayer(stuck, plate, K.PATTY, 0)
assert.equal(nextOnLine(stuck), K.CROWN)

// One off-centre plate shouldn't keep a second clean one out forever.
plate.x = 377
stuck.tick = 3 * K.second
K.stepKitchen(stuck, [null, null, null])
assert.equal(stuck.plates[1].at, 'rest')
assert.ok(Math.abs(stuck.plates[1].x - plate.x) >= 54)

const seen = new Set()
for (let day = 1; day <= 8; day++) {
  s.day = day
  writeMenu(s)
  assert.ok(s.menu.some(k => k && !seen.has(k)), 'first appearance on day ' + day)
  s.menu.forEach(k => seen.add(k))
}

// The same tall, straight tower survives a gentle start and falls if
// the carrier runs and then suddenly reverses direction.
function carry(reverse) {
  const s = K.newKitchen(), p = s.plates[0]
  p.at = 'hand'
  for (let i = 0; i < 10; i++) addLayer(s, p, K.PATTY, 0)
  for (let t = 0; t < 480; t++) {
    const a = reverse ? (t < 72 ? 1 : t < 216 ? -1 : 0) : (t < 36 ? 1 : 0)
    stepPlate(s, p, a * 130 / .3)
  }
  return p.count
}
assert.equal(carry(false), 10)
assert.ok(carry(true) < 10)
console.log('Lessons, supper, gifts, menu and tower balance ok')
