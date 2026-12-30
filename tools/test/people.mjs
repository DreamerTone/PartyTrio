// Whole runs with simulated people. They look, think for a moment, tap, and sometimes hit the wrong thing.
// node people.mjs [runs] [kinds] [ease]
import { load } from './load.mjs'
export const kinds = { afk: null, child: [1.5, .16, 0], novice: [.95, .07, .1], decent: [.62, .03, .35], good: [.42, .012, .75] }   // seconds per tap, how often it's the wrong one, how often he drags instead of tapping
export function person(K, kind, id, seed) {
  const [pace, wrong, drag] = kinds[kind] ?? [9e9, 0, 0]; let r = (seed * 7919 + id * 104729 + 1) >>> 0, wait = 0, plan = [], panel = 1
  const rnd = () => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
  return s => {
    if (!kinds[kind]) return 0
    if (plan.length) { if (--wait > 0) return 0; wait = 60; return plan.shift() }
    if (--wait > 0) return 0
    const night = s.tortoise.at === 'hungry'; wait = Math.round(pace * (night ? .42 : 1) * (.6 + .8 * rnd()) * K.second)
    let h = K.hint(s, id); if (!h) { wait = 20; return 0 }
    // Alone he has to switch between the grill and the bowls first.
    const needs = h.what === K.hand.turn || (h.what === K.hand.toss && K.isRaw(s.tray[h.which])) ? 1 : h.what === K.hand.toss ? 6 : panel
    if (!night && !s.choosing && needs !== panel && s.people.filter(Boolean).length < 2) { panel = needs; wait = Math.round(.5 * pace * K.second); return 0 }
    if (rnd() < (night ? .55 : wrong) && h.what === K.hand.toss) h = { what: h.what, which: Math.floor(rnd() * s.tray.filter(Boolean).length) }
    if (h.what === K.hand.toss && !night && !K.isRaw(s.tray[h.which]) && rnd() < drag) { const p = s.plates[s.cooks[id].seat], top = K.towerTop(p); plan = [K.packHand(K.hand.drop, 0, top.x - p.offs[Math.max(0, p.count - 1)] * .6 + (rnd() + rnd() - 1) * 7, top.y - 24)]; wait = Math.round(.35 * K.second); return K.packHand(K.hand.take, h.which, 320, 380) }
    return K.packHand(h.what, h.which)
  }
}
if (process.argv[1].endsWith('people.mjs')) {
  const K = load(), n = +(process.argv[2] ?? 20), who = (process.argv[3] ?? 'afk,child,novice,decent,good').split(','), ease = +(process.argv[4] ?? 0)
  for (const w of who) {
    const team = w.split('+'), days = [], mins = [], e = {}; let time = 0
    for (let k = 0; k < n; k++) {
      const s = K.newKitchen(1000 + k * 7919, [0, 1, 2].map(i => !!team[i]), ease), P = team.map((t, i) => person(K, t, i, k + 3)); let t = 0
      for (; t < 1500 * 240 && s.winner < 0; t++) for (const o of K.stepKitchen(s, [0, 1, 2].map(i => P[i] ? P[i](s) : 0))) { e[o.type] = (e[o.type] ?? 0) + 1; if (o.type === 'medals') { const v = o.value; e.gold = (e.gold ?? 0) + (v === 26); [v % 3, Math.floor(v / 3) % 3, Math.floor(v / 9)].forEach((m, i) => e['m' + i] = (e['m' + i] ?? 0) + m) } }
      days.push(s.day); mins.push(t / 14400); time += t / 14400
    }
    days.sort((a, b) => a - b); const q = p => days[Math.floor((n - 1) * p)], per = k => ((e[k] ?? 0) / time).toFixed(2)
    console.log(w.padEnd(20), 'day', [.1, .5, .9].map(q).join('/').padEnd(8), 'min', (time / n).toFixed(1).padEnd(5), 'a minute: served', per('served'), 'left', per('storm'), 'fell', per('topple'), 'burnt', per('burnt'), 'wrong', per('wrong'), 'patted', per('steady'), 'stolen', per('steal'), '| medals of 2: fast', ((e.m0 ?? 0) / e.medals).toFixed(1), 'grill', ((e.m1 ?? 0) / e.medals).toFixed(1), 'neat', ((e.m2 ?? 0) / e.medals).toFixed(1), 'all gold', Math.round(100 * (e.gold ?? 0) / e.medals) + '%', '| supper', (e.fedup ?? 0), 'of', (e.hungry ?? 0))
  }
}
