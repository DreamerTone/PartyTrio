// Can any moment be saved, copied into another kitchen of the same shape, and replayed exactly? And how fast is a tick?
import { load } from './load.mjs'
const K = load()
function copy(from, to) { for (const k in from) { const v = from[k]; if (k === 'events') continue; if (v && typeof v === 'object') { if (!to[k] || typeof to[k] !== 'object') throw Error('shape ' + k); copy(v, to[k]) } else to[k] = v } return to }
function shape(a, b, path = '') { const ka = Object.keys(a).filter(k => k !== 'events'), kb = Object.keys(b).filter(k => k !== 'events'); if (ka.length !== kb.length || ka.some(k => !(k in b))) throw Error('shape differs at ' + path + ': ' + ka.filter(k => !(k in b)) + ' / ' + kb.filter(k => !(k in a))); for (const k of ka) if (a[k] && typeof a[k] === 'object') shape(a[k], b[k], path + '.' + k) }
const str = s => JSON.stringify(s, (k, v) => k === 'events' ? undefined : v)
let r = 5; const rnd = () => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
const finger = { direction: 0, held: false, pressed: false, action: false }
const press = () => { if (rnd() < .02) finger.direction = [-1, -.5, 0, .5, 1][Math.floor(rnd() * 5)]; finger.pressed = rnd() < .01; finger.held = rnd() < .5; finger.action = rnd() < .012; return { ...finger } }
let checks = 0
for (let seed = 1; seed <= 12; seed++) {
  const s = K.newKitchen(seed * 991, [true, false, false]), save = K.newKitchen(1), log = []
  shape(s, save)
  for (let t = 0; t < 420 * 240 && s.winner < 0; t++) {
    if (t % 997 === 0) { copy(s, save); log.length = 0 }
    const input = press(); log.push(input); K.stepKitchen(s, [input, null, null])
    if (t % 997 === 90) { const other = copy(save, K.newKitchen(7)); for (const i of log) K.stepKitchen(other, [i, null, null]); if (str(other) !== str(s)) throw Error('replay differs, seed ' + seed + ' tick ' + t); checks++ }
  }
  shape(s, save)
}
console.log('replays identical', checks)
const s = K.newKitchen(5, [false, false, false]), save = K.newKitchen(1); let t0 = performance.now(), n = 0; for (; n < 240 * 90 && s.winner < 0; n++) K.stepKitchen(s, [null, null, null]); const a = (performance.now() - t0) / n; t0 = performance.now(); for (let i = 0; i < 20000; i++) copy(s, save); console.log('one tick', (a * 1000).toFixed(1), 'µs, one copy', ((performance.now() - t0) / 20).toFixed(1), 'µs, state', str(s).length, 'characters')
