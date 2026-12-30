// Real fingers and keys on the real page: taps, dragging, the grill, a wrong piece, the first burger, supper and presents.
import { lab } from './lab.mjs'
const { p, step, log, end, c } = await lab({ port: 9861 }), ok = (name, good, more = '') => console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : more)
const cdp = await c.newCDPSession(p), touch = (type, x, y, id = 1) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id }] })
const S = f => p.evaluate(f), unit = await S(() => T.controls.unit)
const glass = async (x, y) => [x * unit + await S(() => T.controls.x * T.controls.unit), y * unit], world = (x, y) => S(`[${x} + T.picture.margin, ${y} + T.picture.rise]`).then(q => glass(...q))
const tap = async ([x, y]) => { await touch('touchStart', x, y); await step(2); await touch('touchEnd', x, y); await step(2) }, hollow = i => S(`T.tray.spot(${i})`).then(q => glass(q.x, q.y))
const until = async (f, most = 1200) => { for (let i = 0; i < most; i += 6) { if (await S(f)) return true; await step(6) } return false }
await step(200); const sign = await S(() => { const b = T.controls.signs.find(b => b.name === 'play'); return [b.x + b.width / 2, b.y + b.height / 2] }); await tap(await glass(...sign)); await step(30); ok('PLAY starts the game', await S(() => T.game.phase === 'play'))
ok('a guest comes', await until(() => T.game.s.guests.some(g => g.at === 'wait'))); await step(60)
await tap(await hollow(0)); await step(4); ok('tapping raw meat puts it on the grill', await S(() => T.game.s.grill[0].kind === 3))
await tap(await world(176, 246)); ok('too early does nothing', await S(() => T.game.s.grill[0].kind === 3 && T.game.s.grill[0].side === 0))
await until(() => T.game.s.grill[0].ticks > 980); await tap(await world(176, 246)); ok('a tap in the green turns it over', await S(() => T.game.s.grill[0].side === 1), await S(() => JSON.stringify(T.game.s.grill[0])))
const seat = await S(() => T.game.s.guests.findIndex(g => g.at === 'wait')); await tap(await hollow(1)); await step(40); ok('cheese too early is the wrong piece', await S(`T.game.s.plates[${seat}].wrong === 1`))
await tap(await world(await S(`T.game.s.plates[${seat}].x`), 246)); await step(4); ok('a tap on the burger takes it off again', await S(`T.game.s.plates[${seat}].wrong === -1 && T.game.s.plates[${seat}].count === 1`))
await until(() => T.game.s.grill[0].ticks > 980); await tap(await world(176, 246)); await step(40); ok('the second tap brings the patty to the burger', await S(`T.game.s.plates[${seat}].kinds[1] === 4`))
const [fx, fy] = await hollow(3), [tx, ty] = await world(await S(`T.game.s.plates[${seat}].x`), 200); await touch('touchStart', fx, fy); await step(2); for (let i = 1; i <= 8; i++) { await touch('touchMove', fx + (tx - fx) * i / 8, fy + (ty + 60 - fy) * i / 8); await step(2) }
ok('dragging holds the food at the finger', await S(() => T.controls.drag?.kind === 2 && T.game.s.cooks[0].hold === 2)); await touch('touchEnd', tx, ty + 60); await step(50); ok('letting go drops it, the burger is served', await S(() => T.game.s.served === 1), await S(() => JSON.stringify([T.game.s.plates, T.game.s.cooks[0]]).slice(0, 300)))
await p.keyboard.press('1'); await step(4); ok('key 1 works like the first hollow', await S(() => T.game.s.grill.some(g => g.kind === 3)))
await S(() => { const bot = T.makeBot(0, .6), s = T.game.s; let n = 0; while (s.tortoise.at !== 'hungry' && n++ < 1e5) T.stepKitchen(s, [bot(s), 0, 0]) }); await step(4); for (let i = 0; i < 24; i++) { await tap(await hollow(1 + i % 3)); await step(6) } await step(40); ok('supper: taps fly into the mouth', await S(() => T.game.s.tortoise.full > 3 || T.game.s.tortoise.at === 'happy'), await S(() => JSON.stringify(T.game.s.tortoise)))
await S(() => { const bot = T.makeBot(0, .6), s = T.game.s; let n = 0; while (s.choosing !== 1 && n++ < 1e5) T.stepKitchen(s, [bot(s), 0, 0]) }); await step(170); await tap(await world(await S(() => T.game.s.gifts.find(g => g.kind).x), 150)); await step(6); ok('a tap takes a present', await S(() => T.game.s.choosing === 2)); await step(120); ok('the next day begins', await S(() => T.game.s.day === 2 && !T.game.s.choosing))
ok('no errors', !log.filter(l => !l.includes('404')).length, log.slice(0, 3).join()); await end(); process.exit(0)
