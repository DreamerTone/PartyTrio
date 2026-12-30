import { stage, done } from './film.mjs'
const want = process.argv.slice(2), only = n => !want.length || want.includes(n)
const open = async (...sc) => { const s = await stage(); await s.step(40); await s.p.keyboard.press('Enter'); await s.step(260); if (sc.length) { await s.set(...sc); for (let i = 0; i < 9; i++) { await s.step(60); await s.set(...sc) } } return s }
const clone = p => p.evaluate(() => { window.__snap = structuredClone(__fight.state) }), back = p => p.evaluate(() => { const c = (a, b) => { for (const k in a) { if (k === 'events') continue; a[k] && typeof a[k] === 'object' ? c(a[k], b[k]) : b[k] = a[k] } }; c(__snap, __fight.state) })
// look ahead until something happens, then rewind the fight and film it properly
async function moment(name, sc, test, { before = 26, seconds = 2.4, crop = 'follow', w = 300, h = 214, pre, tries = 60, ...o } = {}) {
  if (!only(name)) return; const s = await open(...sc)
  for (let k = 0; k < tries; k++) {
    await clone(s.p); let hit = -1, at
    for (let i = 0; i < 90 && hit < 0; i++) { at = await s.step(1); const r = await s.p.evaluate(test); if (r && i > before) { hit = i; at = r } else if (r) break; if (sc.length && i % 30 === 0) await s.set(...sc) }
    if (hit < 0) continue
    await back(s.p); if (hit > before) { await s.step(hit - before) } const [cx, cy] = Array.isArray(at) ? at : [320, 200]; const c = crop === 'follow' ? [Math.max(0, Math.min(640 - w, Math.round(cx - w / 2))) & ~1, Math.max(0, Math.min(426 - h, Math.round(cy - h * .58))) & ~1, w, h] : crop
    if (pre) await s.p.evaluate(pre); await s.film(name, seconds, { crop: c, ...o }); await s.p.context().close(); return
  }
  console.log(name, 'never happened'); await s.p.context().close()
}
for (const [n, sc] of [['scene-sunset', [0, 0, 0]], ['scene-night', [1, 3.3, 1]], ['scene-storm', [2, 6.2, 3]]]) if (only(n)) { const s = await open(...sc); await s.p.evaluate(() => { window.__empty = 1 }); const hold = async i => { if (i % 15 === 0) await s.set(...sc) }; await s.step(120); await s.film(n, 7, { each: hold, scale: 2, fps: 24, quality: n === 'scene-storm' ? 31 : 26 }); await s.p.context().close() }
if (only('hero')) { const s = await open(3, 6.1, 4); await s.film('hero', 8, { each: async i => { if (i % 15 === 0) await s.set(3, 6.1, 4) }, fps: 24, quality: 31 }); await s.p.context().close() }
await moment('fx-bonk', [], () => { const h = __fight.hits.at(-1); return h && __fight.time - h.start < .02 && [h.x, h.y] }, { seconds: 1.6 })
await moment('fx-gasp', [3, 6.1, 4], () => { const f = __fight.state.fry; const r = window.__was === 1 && f.owner !== 1 && [f.x, f.y]; window.__was = f.owner; return r }, { seconds: 2.6 })
await moment('fx-dive', [], () => { const g = __fight.state.gulls.find(g => g.mode === 'dive'); return g && [g.x + 30 * g.facing, g.y + 20] }, { before: 14, seconds: 1.7 })
await moment('fx-throw', [1, 3.2, 2], () => { const f = __fight.state.fry; return f.projectile >= 0 && [f.x + (f.vx > 0 ? 70 : -70), f.y + 10] }, { before: 18, seconds: 1.8, w: 340, h: 242 })
await moment('fx-crumbs', [1, 1.4, 1], () => { const f = __fight.state.fry; return f.owner > 0 && __fight.state.tick - f.heldSince > 200 && [320, 150] }, { before: 1, seconds: 3, crop: [130, 12, 400, 286] })
await moment('fx-hot', [1, 3.3, 1], () => { const f = __fight.state.fry; return f.owner > 0 && __fight.state.tick - f.heldSince > 90 && [__fight.gulls[f.owner].x, __fight.gulls[f.owner].y - 30] }, { before: -1, seconds: 3, pre: () => { __fight.state.fry.heldSince -= 240 * 6; for (const g of __fight.state.gulls) if (g.id !== __fight.state.fry.owner) { g.mode = 'dizzy'; g.timer = 900 } } })
if (only('fx-win')) { const s = await open(5, 7.4, 5); let near = false; for (let i = 0; i < 6000 && !near; i++) { await s.step(1); near = await s.p.evaluate(() => Math.max(...__fight.state.scores) >= 8 * 720 - 90) } await s.film('fx-win', 5, { crop: [110, 6, 420, 300], fps: 24, quality: 26 }); await s.p.context().close() }
for (const [n, key] of [['fx-spray', '__waves'], ['fx-lightning', '__bolts']]) if (only(n)) { const s = await open(3, 6.1, 4); await s.p.evaluate(k => { window[k] = [] }, key); let ok = 0; for (let i = 0; i < 4000 && !ok; i++) { if (i % 30 === 0) await s.set(3, 6.1, 4); await s.step(1); ok = await s.p.evaluate(k => { const a = window[k] || []; const x = a.find(v => v === 1 || v.giant); window[k] = []; return x ? (x.x || 320) : 0 }, key) } if (!ok) { console.log(n, 'never came'); continue } console.log(n, 'at', ok); const x = Math.max(0, Math.min(640 - 340, Math.round(ok - 170))) & ~1; await s.film(n, n === 'fx-spray' ? 2.6 : 2.2, { crop: n === 'fx-spray' ? [x, 170, 340, 242] : [0, 0, 640, 426], scale: n === 'fx-spray' ? 2 : 1, each: async i => { if (i % 15 === 0) await s.set(3, 6.1, 4) } }); await s.p.context().close() }
await done()
