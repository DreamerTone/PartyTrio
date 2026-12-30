// Pictures of the thunderstorm on day 3 and of a windy day: node storm.mjs out/
import { lab } from './lab.mjs'; import fs from 'fs'
const out = (process.argv[2] ?? 'out').replace(/\/$/, '') + '/'; fs.mkdirSync(out, { recursive: true })
const { p, step, shot, log, end } = await lab({ width: 1180, height: 820 })
await step(30); await p.evaluate(() => T.controls.press('play')); await step(60); await p.evaluate(() => { T.game.s.day = 3; T.game.s.clock = 240 * 8 }); await step(60 * 9)
for (let i = 0, got = 0; i < 900 && got < 1; i++) { await step(1); if (await p.evaluate(() => T.day.flash > .7)) { await shot(out + 'storm-flash.png'); got++ } } await step(50); await shot(out + 'storm.png')
await p.evaluate(() => { T.game.s.day = 2; T.game.s.gust.wait = 10 }); await step(60 * 5); await p.evaluate(() => { T.game.s.gust.wait = 1 }); await step(75); await shot(out + 'wind.png')
console.log('errors:', log.filter(l => !l.includes('404'))); await end(); process.exit(0)
