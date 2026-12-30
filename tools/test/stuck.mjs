import { load } from './load.mjs'
const K = load(), N = ['-', 'heel', 'crown', 'RAW', 'PATTY', 'BURNT', 'chee', 'lett', 'toma', 'onio', 'pick', 'rbac', 'BACON', 'regg', 'EGG', 'mush', 'ring', '', 'PICK', 'bbac', 'begg', 'avoc', 'pine', 'hash', 'chil']
let shown = 0
for (let k = 0; k < 16 && shown < 5; k++) {
  const s = K.newKitchen(1000 + k * 7919, [false, false, false]); let last = 0
  for (let t = 0; t < 1800 * 240 && s.winner < 0; t++) {
    for (const e of K.stepKitchen(s, [null, null, null])) if (['served', 'storm', 'chomp', 'sulk', 'open', 'morning'].includes(e.type)) last = t
    if (t - last > 150 * 240) { shown++; console.log(`run ${k} day ${s.day} at ${(t / 240).toFixed(0)}s, tortoise ${s.tortoise.at}, clock ${(s.clock / 240).toFixed(0)}/${K.dayLength(s.day) / 240} choosing ${s.choosing}\n  cooks`, s.cooks.map(c => { const b = s.brains[c.id]; return `${c.id}(${c.x.toFixed(0)},${(262 - c.y).toFixed(0)}) ${c.plate >= 0 ? 'P' + c.plate : c.food >= 0 ? N[s.foods[c.food].kind] : c.gear ? 'gear' + c.gear : '.'} ${b.act} ${N[b.kind]} t${b.target}>${b.goal.toFixed(0)}${b.high ? '^' : ''} now ${JSON.stringify(K.whatNow(s, c))}` }).join('\n       '), '\n  plates', s.plates.filter(p => p.at !== 'locked').map(p => p.at + ' ' + p.x.toFixed(0) + ',' + (262 - p.y).toFixed(0) + ':' + p.kinds.slice(0, p.count).map(k => N[k]).join('+')).join(' ; '), '\n  guests', s.guests.map(g => g.at + (g.at === 'wait' ? ' ' + g.order.slice(0, g.size).map(k => N[k]).join('+') + ' ' + (g.left / 240).toFixed(0) : '')).join(' ; '), '\n  grill', s.grill.map(g => g.x + ':' + N[g.kind]).join(' '), 'gear', s.gear.filter(g => g.kind).map(g => g.kind + '@' + g.x + ',' + (262 - g.y)).join(' '), 'foods', s.foods.filter(f => f.kind && f.at !== 'hand').map(f => N[f.kind] + ' ' + f.at + ' ' + f.x.toFixed(0) + ',' + (262 - f.y).toFixed(0)).join(' ; ')); break }
  }
}
