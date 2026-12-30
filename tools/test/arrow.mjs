// Somebody who has never played and knows no rules. He sees only the golden arrow (stack/tutor.js) and the big button.
// He walks to the arrow, jumps if it points up, and presses when the button glows. node arrow.mjs [runs]
import { load } from './load.mjs'; import fs from 'fs'
const tutorCode = fs.readFileSync(new URL('../../stack/tutor.js', import.meta.url), 'utf8')
const K = load(src => src + '\nconst seen = []; const picture = { put: (n, x, y) => seen.push([n, x, y]) }, place = { lift: 0 }, controls = { mode: "touch" };\n' + tutorCode + '\nglobalThis.arrow = { tutor, seen }')
const { tutor, seen } = globalThis.arrow, n = +(process.argv[2] ?? 12), always = process.argv[3] !== 'fades', out = [], blank = {}, pairs = {}, events = {}
for (let k = 0; k < n; k++) {
  const s = K.newKitchen(1000 + k * 7919, [true, false, false], 0); tutor.reset(); let r = k * 31 + 5; const rnd = () => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
  let t = 0, eyes = null, look = 0, press = 0, had = 0, hands = 0, lost = 0, longest = 0, i = { direction: 0, held: false, pressed: false, action: false }; const did = {}
  for (; t < 1800 * 240 && s.winner < 0; t++) {
    if (t % 4 === 0) { seen.length = 0; if (always) tutor.known = {}; tutor.draw(s, 0, t / 240, 1 / 60) }
    if (t >= look) { look = t + 36 + rnd() * 50; eyes = seen.length ? seen[Math.floor(rnd() * seen.length)] : null }
    const c = s.cooks[0], now = K.whatNow(s, c).act; i.pressed = i.action = false; i.direction = 0; i.held = true
    if (eyes) {
      lost = 0; const up = eyes[0].endsWith('Up'), dx = eyes[1] - c.x, near = Math.abs(dx) < (up ? 20 : 12)
      if (Math.abs(dx) > (up ? 6 : 8)) i.direction = Math.sign(dx) * (Math.abs(dx) < 30 ? .5 : 1)
      if (c.grounded && near && ((up && c.y > 230) || eyes[2] < c.y - 105)) i.pressed = rnd() < .08
      if (now && tutor.ready) { if (!press) press = t + 22 + rnd() * 40; else if (t >= press) { i.action = true; press = 0; const q = tutor.brain.act + '>' + now; pairs[q] = (pairs[q] ?? 0) + 1 } } else press = 0
    } else { longest = Math.max(longest, ++lost); if (lost > 480) { const b = tutor.brain.act + (c.food >= 0 ? ' food' : c.plate >= 0 ? ' plate' : c.gear ? ' gear' : '') + (s.choosing ? ' morning' : '') + ' ' + s.tortoise.at; blank[b] = (blank[b] ?? 0) + 1 } }
    for (const e of K.stepKitchen(s, [process.argv[4] === 'asleep' ? { direction: 0, held: false, pressed: false, action: false } : i, null, null])) events[e.type] = (events[e.type] ?? 0) + 1
    const h = c.food >= 0 ? 1 : c.plate >= 0 ? 2 : c.gear ? 3 : 0; if (h !== hands) { if (h) did[h] = (did[h] ?? 0) + 1; hands = h; had = t }
  }
  out.push([s.day, t / 14400, did[1] ?? 0, did[2] ?? 0, did[3] ?? 0, longest / 240])
}
out.sort((a, b) => a[0] - b[0]); const col = j => out.map(o => o[j]), avg = j => (col(j).reduce((a, b) => a + b, 0) / n).toFixed(1), q = p => out[Math.floor((n - 1) * p)][0]
console.log('follows only the arrow: reaches day', [q(.1), q(.5), q(.9)].join('/'), ' minutes', avg(1), ' picked up food', avg(2), 'plates', avg(3), 'presents', avg(4), ' longest time without an arrow (s)', Math.max(...col(5)).toFixed(1))
console.log('no arrow for over two seconds, and why (s):', Object.entries(blank).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + (v / 240).toFixed(0)).join(' | '))
console.log('arrow > what he then pressed:', Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, v]) => k + ' ' + (v / n).toFixed(1)).join(' | '))
const minutes = out.reduce((a, o) => a + o[1], 0)
console.log('per minute:', ['served', 'storm', 'slam', 'sulk', 'topple', 'fed', 'chomp', 'steal', 'burnt', 'trash', 'crumble', 'heart'].filter(k => events[k]).map(k => k + ' ' + (events[k] / minutes).toFixed(2)).join(', '), '| all kinds:', Object.keys(events).join(' '))
