// Plays with real touches, keys and mouse clicks and says what happened. Everything here should end in "ok".
import { lab } from './lab.mjs'
const say = (what, good, more = '') => console.log(good ? 'ok  ' : 'BAD ', what, more)
const { p, step, log, end, c } = await lab({ width: 1180, height: 820 })
const cdp = await c.newCDPSession(p), at = (x, y) => p.evaluate(([x, y]) => { const r = document.querySelector('canvas').getBoundingClientRect(), u = T.controls.unit; return [r.left + x * u, r.top + y * u] }, [x, y])
const world = (x, y) => p.evaluate(([x, y]) => [x - T.camera.x, y - Math.round(T.camera.y)], [x, y]).then(q => at(...q))
// Chromium can queue pointer moves behind a frame. Advance the test clock
// only when the browser delivers the new position to the page.
await p.evaluate(() => window.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') window.__touchX = e.clientX
}))
const touch = async (type, points) => {
  const touchPoints = await Promise.all(points.map(async ([id, x, y]) => { const [a, b] = await at(x, y); return { id, x: a, y: b } }))
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  if (type === 'touchMove') await p.waitForFunction(x => Math.abs(window.__touchX - x) < 1, touchPoints[0].x, { polling: 20, timeout: 60000 })
}
const me = () => p.evaluate(() => { const s = T.game.s, c = s.cooks[0]; return { x: c.x, y: c.y, food: c.food >= 0 ? s.foods[c.food].kind : 0, plate: c.plate, now: T.whatNow(s, c).act, phase: T.game.phase, counts: s.plates.map(q => q.count).join() } })
const spot = name => p.evaluate(n => { const k = T.controls; if (k[n]) return Object.values(k[n]()); const g = k.signs.find(g => g.name === n); return g && [g.x + g.width / 2, g.y + g.height / 2] }, name)
await step(90); const play = await spot('play'); await touch('touchStart', [[1, ...play]]); await step(3); await touch('touchEnd', []); await step(120); let a = await me(); say('touching PLAY starts the game', a.phase === 'play')
await p.evaluate(() => { for (const b of T.game.s.brains) b.rest = 1e9; T.game.s.people = [true, true, true] })     // the other two stand still
const ring = await spot('ringAt'); await touch('touchStart', [[1, ...ring]]); await touch('touchMove', [[1, ring[0] - 30, ring[1]]]); await step(40); let b = await me(); say('sliding left walks left', b.x < a.x - 30, `${a.x | 0} to ${b.x | 0}`)
await touch('touchMove', [[1, ring[0] + 30, ring[1]]]); await step(50); a = await me(); say('and right again', a.x > b.x + 40, `to ${a.x | 0}`); await touch('touchEnd', []); await step(30)
const jump = await spot('jumpAt'); await touch('touchStart', [[2, ...jump]]); await step(16); b = await me(); say('the arrow jumps', b.y < 200, `height ${262 - b.y | 0}`); await touch('touchEnd', []); await step(60)
await p.mouse.click(5, 5); await step(5)
const food = () => p.evaluate(() => { const s = T.game.s, L = T.stage.line; for (let n = s.line.last; n < s.line.next; n++) { const x = L.from + s.line.travel - n * L.gap; if (s.line.kinds[n % 16] && x > 230 && x < 420) return x } })
let x = null; for (let i = 0; i < 60 && !x; i++) { await step(10); x = await food() }
await p.mouse.click(...await world(x, 112)); await step(170); a = await me(); say('one click on hanging food fetches it', a.food > 0, `kind ${a.food}`)
const plate = await p.evaluate(() => T.game.s.plates.find(q => q.at === 'rest').x); await p.mouse.click(...await world(plate, 256)); await step(150); b = await me(); say('a click on a plate stacks it', b.food === 0 && b.counts !== a.counts, `plates ${a.counts} to ${b.counts}`)
await p.keyboard.down('KeyA'); await step(30); await p.keyboard.up('KeyA'); a = await me(); say('the A key walks left', a.x < b.x - 30); await step(20); await p.keyboard.down('Space'); await step(14); await p.keyboard.up('Space'); b = await me(); say('Space jumps', b.y < 210); await step(60)
// Space can land the cook on the loft. Give him time to fall to the plate
// before pressing X, otherwise he can still reach the hanging food.
await p.evaluate(() => { const s = T.game.s; s.cooks[0].x = s.plates[0].x; s.cooks[0].food = -1; for (const f of s.foods) f.kind = 0 })
await step(30)
await p.keyboard.press('KeyX'); await step(5); a = await me(); say('X lifts the plate', a.plate >= 0, a.now)
await p.keyboard.press('KeyX'); await step(5); b = await me(); say('X puts it down', a.plate >= 0 && b.plate < 0)
say('no errors', !log.filter(l => !l.includes('404')).length, log.filter(l => !l.includes('404')).join(' | ')); await end(); process.exit(0)
