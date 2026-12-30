import { load } from './load.mjs'
const K = load(), n = +(process.argv[2] ?? 12), R = [], giants = {}
for (let i = 0; i < n; i++) {
  const s = K.newKitchen(1000 + i * 7919, [false, false, false]); let served = 0, storm = 0, fell = 0, wait = 0, t = 0
  for (; t < 1500 * 240 && s.winner < 0; t++) for (const e of K.stepKitchen(s, [null, null, null])) {
    if (e.type === 'served') served++; if (e.type === 'storm') storm++; if (e.type === 'topple') fell++
    if (e.type === 'tortoise') wait = t
    if (e.type === 'chomp' || e.type === 'slam') { const g = giants[s.day] ??= { need: K.hunger(s.day), fed: 0, no: 0, time: 0, layers: 0 }; if (e.type === 'chomp') { g.fed++; g.time += (t - wait) / 240; g.layers += e.value } else g.no++ }
  }
  R.push({ day: s.day, min: (t / 14400).toFixed(1), served, storm, fell, coins: s.coins })
}
console.log(R.map(r => `day ${r.day} after ${r.min} min, served ${r.served}, stormed ${r.storm}, fell ${r.fell}, coins ${r.coins}`).join('\n'))
for (const d in giants) { const g = giants[d]; console.log('giant of day', d, 'wants', g.need, 'px: fed', g.fed, 'not', g.no, 'in', (g.time / g.fed).toFixed(0) + 's', 'layers', (g.layers / g.fed).toFixed(0)) }
