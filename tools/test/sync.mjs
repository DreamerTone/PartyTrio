// Lose a whole burst, duplicate it and deliver it out of order. Compare
// the replay against an uninterrupted game down to the last tick.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { files } from './load.mjs'
const read = path => readFileSync(new URL('../../stack/' + path + '.js', import.meta.url), 'utf8')
const { makeSync, newKitchen, stepKitchen, hand, packHand } = new Function(
  files.map(n => read('rules/' + n)).join('\n') + '\n' + read('sync') +
  '\nreturn {makeSync, newKitchen, stepKitchen, hand, packHand}')()
const truth = newKitchen(123, [true, true, true])
const trio = [0, 1, 2].map(i => makeSync(i))
const [host, green, blue] = trio
for (const s of trio) s.begin(1, truth)
const press = new Map([
  [400, packHand(hand.toss, 0)],
  [413, packHand(hand.take, 2, 1023, 511)],
  [438, packHand(hand.move, 0, 528, 131)],
  [446, packHand(hand.drop, 0, 526, 171)],
  [1420, packHand(hand.turn, 0)],
  [2420, packHand(hand.turn, 0)]
])
const queue = [], seen = [], plain = s => ({ ...s, events: [] })
for (let t = 1; t <= 3000; t++) {
  const now = t * 1000 / 240
  while (queue.length && queue[0].at <= t) queue.shift().deliver(now)
  // Red cooks. Green can drag lettuce, but cannot start or turn meat.
  const action = press.get(t) ?? 0
  const commands = [t === 400 || t >= 1420 ? action : 0, action, t === 2420 ? action : 0]
  stepKitchen(truth, commands)
  for (const [i, sync] of trio.entries()) {
    const news = [...sync.replay(), ...sync.step(commands[i])]
    if (!i) seen.push(...news.map(e => e.type))
  }
  if (t % 4) continue
  for (const [i, friend] of [[1, green], [2, blue]]) {
    const a = structuredClone(friend.speak(now)), b = structuredClone(host.speak(now, i))
    if (t === 400 && i === 1) assert.deepEqual(a.b, [400, press.get(400)])
    if (t < 400) assert.deepEqual(a.b, [])
    if (t % 80 === 0 || (t >= 400 && t <= 456)) continue
    const deliver = time => {
      host.hear(a, time, i)
      friend.hear(b, time)
    }
    queue.push({ at: t + 36, deliver })
    if (t % 28 === 0) queue.push({ at: t + 50, deliver: time => host.hear(a, time, i) })
    queue.sort((a, b) => a.at - b.at)
  }
  if (t === 492) assert.equal(host.state.cooks[1].hold, 0)
}
for (const sync of trio) assert.deepEqual(plain(sync.state), plain(truth))
for (const name of ['sizzle','grab','let','flip','takeoff']) assert.equal(seen.filter(n => n === name).length, 1, name)
assert.equal(green.speak(12500).b.length, 0)
// Longer than the rollback window. Accept each late tap once, even
// when the sender has not yet heard our acknowledgement.
const late = makeSync(0)
late.begin(1, newKitchen(1, [true, true, false]))
for (let t = 1; t <= 700; t++) late.step(0)
const old = { n: 1, c: 0, t: 600, h: 600, b: [380, packHand(hand.toss, 0),
  405, packHand(hand.take, 1, 500, 300), 598, packHand(hand.drop, 0, 530, 130)] }
late.hear(old, 10, 1)
late.hear(old, 30, 1)
for (let i = 0; i < 4; i++) late.step(0)
assert.equal(late.state.grill.filter(g => g.kind).length, 0, 'only red can start meat')
assert.equal(late.state.cooks[1].hold, 0)
assert.equal(late.state.foods.filter(f => f.kind).length, 1)
console.log('Sparse taps, 27-bit drag, burst loss, duplicates, late actions and identical kitchens passed')
