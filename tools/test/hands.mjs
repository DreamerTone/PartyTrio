// Real fingers and keys on the real page, close up and in the wide view.
import { lab } from './lab.mjs'
const { p, step, log, end, c } = await lab({ port: 9861 }), ok = (name, good, more = '') => console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : more)
const cdp = await c.newCDPSession(p), touch = (type, x, y, id = 1) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id }] })
const S = f => p.evaluate(f), unit = await S(() => T.controls.unit), left = await S(() => T.controls.x * T.controls.unit)
const glass = ([x, y]) => [x * unit + left, y * unit], world = (x, y) => S(`[${x} + T.picture.margin, ${y} + T.picture.rise]`).then(glass)
const tap = async ([x, y]) => { await touch('touchStart', x, y); await step(2); await touch('touchEnd', x, y); await step(2) }
const until = async (f, most = 1500) => { for (let i = 0; i < most; i += 6) { if (await S(f)) return true; await step(6) } return false }
// where the controllers' paw would go is where a finger goes, too
const thing = (what, which) => S(`(() => { const o = T.closeup.targets(T.game.s).flat().find(o => o.what === ${what} && o.which === ${which}); return o && [o.x, o.y] })()`).then(q => q && glass(q)), sign = panel => thing(0, panel)
await step(200); await tap(glass(await S(() => { const b = T.controls.signs.find(b => b.name === 'play'); return [b.x + b.width / 2, b.y + b.height / 2] }))); await step(30); ok('PLAY starts the game', await S(() => T.game.phase === 'play'))
ok('the picture zooms in when the first guest is there', await until(() => T.closeup.on)); await step(60)
await tap(await thing(1, 0)); await step(4); ok('tapping raw meat puts it on the grill', await S(() => T.game.s.grill[0].kind === 3))
await tap(await thing(2, 0)); ok('too early does nothing', await S(() => T.game.s.grill[0].kind === 3 && T.game.s.grill[0].side === 0))
await until(() => T.game.s.grill[0].ticks > 980); await tap(await thing(2, 0)); ok('a tap in the green turns it over', await S(() => T.game.s.grill[0].side === 1), await S(() => JSON.stringify(T.game.s.grill[0])))
await tap(await sign(6)); await step(4); ok('the leaf sign shows the bowls', await S(() => T.closeup.panel === 6))
const seat = await S(() => T.game.s.cooks[0].seat); await tap(await thing(1, 1)); await step(40); ok('cheese too early is the wrong piece', await S(`T.game.s.plates[${seat}].wrong === 1`))
await tap(await thing(3, seat)); await step(4); ok('a tap on the burger flicks it away', await S(`T.game.s.plates[${seat}].wrong === -1 && T.game.s.plates[${seat}].count === 1`))
await until(() => T.game.s.grill[0].ticks > 980); await tap(await sign(1)); await step(3)
// drag the done patty from the grill onto the burger
const drag = async (a, b) => { await touch('touchStart', ...a); await step(2); for (let i = 1; i <= 8; i++) { await touch('touchMove', a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8); await step(2) } const held = await S(() => [T.controls.drag?.kind, T.game.s.cooks[0].hold]); await touch('touchEnd', ...b); await step(50); return held }
const over = await S(() => [T.closeup.x, T.closeup.base - 100]).then(glass); let held = await drag(await thing(2, 0), over); ok('a done patty can be dragged', held[0] === 4 && held[1] === 4, held.join()); ok('and lands on the burger', await S(`T.game.s.plates[${seat}].kinds[1] === 4`), await S(`JSON.stringify(T.game.s.plates[${seat}].kinds)`))
await tap(await sign(6)); await step(3); held = await drag(await thing(1, 3), over); ok('dragging the top bun finishes it', held[0] === 2 && await S(() => T.game.s.served === 1), await S(() => JSON.stringify(T.game.s.plates)).then(t => t.slice(0, 200)))
await p.keyboard.press('1'); await step(4); ok('key 1 switches to the grill and puts meat on it', await S(() => T.closeup.panel === 1 && T.game.s.grill.some(g => g.kind === 3)))
await S(() => { const bot = T.makeBot(0, .6), s = T.game.s; let n = 0; while (s.tortoise.at !== 'hungry' && n++ < 2e5) T.stepKitchen(s, [bot(s), 0, 0]) }); await step(60); ok('at supper the whole tortoise is back', await S(() => !T.closeup.on)); for (let i = 0; i < 24; i++) { await tap(await S(`(() => { const q = T.tray.spot(${1 + i % 3}); return [q.x, q.y] })()`).then(glass)); await step(6) } await step(40); ok('supper: taps fly into the mouth', await S(() => T.game.s.tortoise.full > 3 || T.game.s.tortoise.at === 'happy'), await S(() => JSON.stringify(T.game.s.tortoise)))
await S(() => { const bot = T.makeBot(0, .6), s = T.game.s; let n = 0; while (s.choosing !== 1 && n++ < 2e5) T.stepKitchen(s, [bot(s), 0, 0]) }); await step(170); await tap(await world(await S(() => T.game.s.gifts.find(g => g.kind).x), 150)); await step(6); ok('a tap takes a present', await S(() => T.game.s.choosing === 2)); await step(120); ok('the next day begins', await S(() => T.game.s.day === 2 && !T.game.s.choosing))
ok('no errors', !log.filter(l => !l.includes('404')).length, log.slice(0, 3).join()); await end(); process.exit(0)
