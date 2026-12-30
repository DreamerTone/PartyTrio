// Whole runs with one simulated person and two helpers.
import { load } from './load.mjs'
export function person(K, kind, seed) {
  if (kind === 'afk') return () => ({ direction: 0, held: false, pressed: false, action: false })
  const b = K.newHelper(0); b.eager = true; b.think = 1; let r = seed; const rnd = () => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296, slow = kind === 'novice' ? [110, 170] : [60, 90]
  let busy = 0
  return s => {
    const c = s.cooks[0], i = b.input; i.pressed = i.action = false; i.direction = 0
    if (--b.think <= 0) { b.think = slow[0] + Math.floor(rnd() * slow[1]); K.decide(s, c, b); if (kind === 'novice' && rnd() < .12) { b.act = 'idle'; b.goal = 150 + rnd() * 300; b.high = false } }
    K.perform(s, c, b)
    if (busy > 0) { busy--; i.action = false } else if (i.action) { if (rnd() < (kind === 'novice' ? .25 : .5)) busy = 0; else { i.action = false; busy = kind === 'novice' ? 60 : 25 } }
    return { ...i }
  }
}
if (process.argv[1].endsWith('people.mjs')) {
  const K = load(), n = +(process.argv[2] ?? 30), ease = +(process.argv[4] ?? 0), kinds = (process.argv[3] ?? 'bots,afk,novice,decent').split(',')
  for (const kind of kinds) {
    const days = [], mins = []; let served = 0, storm = 0, fed = 0, cross = 0, fell = 0, you = 0, time = 0
    for (let k = 0; k < n; k++) {
      const s = K.newKitchen(1000 + k * 7919, [kind !== "bots", false, false], ease), me = kind === 'bots' ? null : person(K, kind, k * 31 + 5); let t = 0
      for (; t < 1800 * 240 && s.winner < 0; t++) for (const e of K.stepKitchen(s, [me ? me(s) : null, null, null])) { if (e.type === 'served') { served++ } if (e.type === 'storm') storm++; if (e.type === 'chomp') fed++; if (e.type === 'slam') cross++; if (e.type === 'topple') fell++; if ((e.type === 'toss' || e.type === 'grab') && e.id === 0) you++ }
      days.push(s.day); mins.push(t / 14400); time += t / 14400
    }
    days.sort((a, b) => a - b); mins.sort((a, b) => a - b); const q = (a, p) => a[Math.floor((a.length - 1) * p)]
    console.log(kind.padEnd(7), 'reaches day', [.1, .5, .9].map(p => q(days, p)).join('/'), ' minutes', [.1, .5, .9].map(p => q(mins, p).toFixed(1)).join('/'), ' per minute: served', (served / time).toFixed(1), 'stormed', (storm / time).toFixed(2), 'fell', (fell / time).toFixed(2), 'your grabs and tosses', (you / time).toFixed(0), ' giant fed', fed, 'angry', cross)
  }
}
