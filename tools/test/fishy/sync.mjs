// Three friends play a whole night over a bad line: late, lost and doubled
// packets. In the end all three must have seen exactly the same night.
// node tools/test/fishy/sync.mjs [delay in ms] [share of lost packets] [nights]
import assert from 'node:assert/strict'
import fs from 'fs'
import { files } from './load.mjs'
const read = path => fs.readFileSync(new URL('../../../fishy/' + path + '.js', import.meta.url), 'utf8')
const R = new Function(files.map(n => read('rules/' + n)).join('\n') + '\n' + read('sync') + '\nreturn { makeSync, newNight, stepNight, hand, packHand, hint, second, PACK, JUDGE }')()
const [delay = 90, lost = .06, nights = 9] = process.argv.slice(2).map(Number), { hand, packHand, PACK, JUDGE } = R
let seed = 7
const rnd = () => (seed = (Math.imul(1103515245, seed) + 12345) >>> 0) / 4294967296
const plain = s => JSON.stringify({ ...s, events: [] })
const tap = (s, id) => {
  const c = s.cats[id]
  if (s.phase === PACK && !c.ready && rnd() < .03) return c.pick < 0 ? packHand(hand.pick, rnd() * 4 | 0) : rnd() < .2 ? packHand(hand.trick, rnd() * 3 | 0) : packHand(hand.claim, rnd() * 6 | 0)
  if (s.phase === JUDGE && s.seller === id && rnd() < .01) return packHand(hand.face)
  if (s.phase === JUDGE && s.seller !== id && rnd() < .012) return rnd() < .5 ? packHand(hand.look, rnd() * 3 | 0) : packHand(hand.vote, 1 + (rnd() * 2 | 0))
  return 0
}
for (let night = 1; night <= nights; night++) {
  const trio = [0, 1, 2].map(i => R.makeSync(i)), first = R.newNight(night * 991, [true, true, true], night)
  for (const s of trio) s.begin(1, first)
  const queue = []
  let ms = 0, turns = 0, worst = 0
  while (!trio.every(s => s.over)) {
    ms += 1000 / 60
    while (queue.length && queue[0].at <= ms) queue.shift().go()
    trio.forEach(s => {
      s.replay()
      const n = s.due(1 / 60, ms)
      for (let i = 0; i < n; i++) if (s.state.winner < 0) s.step(tap(s.state, s.seat))
    })
    for (const i of [1, 2]) {
      const a = JSON.stringify(trio[i].speak(ms)), b = JSON.stringify(trio[0].speak(ms, i))
      for (const [text, to, from] of [[a, trio[0], i], [b, trio[i], undefined]]) {
        if (rnd() < lost) continue
        const at = ms + delay * (.7 + .8 * rnd())
        queue.push({ at, go: () => to.hear(JSON.parse(text), at, from) })
        if (rnd() < .03) queue.push({ at: at + 40, go: () => to.hear(JSON.parse(text), at + 40, from) })
      }
    }
    queue.sort((x, y) => x.at - y.at)
    worst = Math.max(worst, Math.abs(trio[0].state.tick - trio[1].state.tick), Math.abs(trio[0].state.tick - trio[2].state.tick))
    if (++turns > 60 * 60 * 20) assert.fail('night ' + night + ' never ended: ' + trio.map(s => [s.state.tick, s.state.phase, s.state.winner, s.over]))
  }
  assert.equal(plain(trio[1].state), plain(trio[0].state), 'green saw another night ' + night)
  assert.equal(plain(trio[2].state), plain(trio[0].state), 'blue saw another night ' + night)
  console.log('night', night, 'the same for all three,', (trio[0].state.tick / 3600).toFixed(1), 'minutes, coins', trio[0].state.cats.map(c => c.coins).join(' '), 'apart at most', worst, 'ticks')
}
