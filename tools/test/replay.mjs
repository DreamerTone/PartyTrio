// Any moment can be copied, played on, and played again with exactly the same result. That's what playing with friends rests on.
import { load } from './load.mjs'; import { person } from './people.mjs'
const K = load(); let same = 0, bad = 0, n = 0
const copy = o => JSON.parse(JSON.stringify(o)), plain = s => JSON.stringify({ ...s, events: 0 })
const shape = o => Array.isArray(o) ? '[' + o.map(shape).join() + ']' : o && typeof o === 'object' ? '{' + Object.keys(o).filter(k => k !== 'events').map(k => k + ':' + shape(o[k])).join() + '}' : typeof o
for (let k = 0; k < 6; k++) {
  const s = K.newKitchen(k * 9173 + 11, [true, k % 2 > 0, k % 3 > 1]), form = shape(s), P = [0, 1, 2].map(i => person(K, ['novice', 'good', 'child'][i], i, k)); let old = null, log = []
  for (let t = 0; t < 240 * 420 && s.winner < 0; t++) {
    if (t % 700 === 0) { old = copy(s); log = [] }
    const hands = [0, 1, 2].map(i => s.people[i] ? P[i](s) : 0); log.push(hands); K.stepKitchen(s, hands)
    if (t % 700 === 699) { for (const h of log) K.stepKitchen(old, h); plain(old) === plain(s) ? same++ : bad++; n++; if (shape(s) !== form) { console.log('the state changed its shape'); process.exit(1) } }
  }
}
console.log(bad ? 'replays DIFFER ' + bad + ' of ' + n : 'replays identical ' + same, '| state', plain(K.newKitchen()).length, 'characters')
