// Record the actual hands once. Recreate the table with the same seed and
// compare every event as well as the final state, including the cats' memories.
import assert from 'node:assert/strict'
import { load } from './load.mjs'
const { newNight, stepNight, hint, packHand, hand, PACK } = load()
for (let night = 1; night <= 12; night++) {
  const begin = () => newNight(2026 * night, [true, false, false], night)
  const original = begin(), tape = []
  while (original.winner < 0) {
    assert(original.tick < 60000, 'night ' + night + ' timed out')
    const h = original.tick % 9 ? null : hint(original, 0)
    const c = original.cats[0]
    const tap = h && original.phase === PACK && original.tricky && c.pick >= 0 && c.trick < 0 && c.tools[original.round]
      ? packHand(hand.trick, original.round) : h ? packHand(h.what, h.which) : 0
    const events = stepNight(original, [tap, 0, 0])
    tape.push([tap, JSON.stringify(events)])
  }
  const replay = begin()
  for (const [tap, events] of tape) {
    assert.equal(JSON.stringify(stepNight(replay, [tap, 0, 0])), events, 'night ' + night + ' tick ' + replay.tick)
  }
  assert.deepEqual(replay, original)
  console.log('night', night, replay.tick, 'ticks', replay.cats.map(c => c.coins))
}
