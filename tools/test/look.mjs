// Takes pictures of the running game: node look.mjs out/ [seconds between pictures] [how many]
// Then title, sunrise, golden hour, dusk and night, each one picture pixel per art pixel, enlarged.
import { lab } from './lab.mjs'; import fs from 'fs'
const out = (process.argv[2] ?? 'out').replace(/\/$/, '') + '/', gap = +(process.argv[3] ?? 8), many = +(process.argv[4] ?? 3)
fs.mkdirSync(out, { recursive: true })
const { p, step, shot, log, end } = await lab({ width: 1180, height: 820 })
await step(150); await shot(out + 'title.png'); await p.evaluate(() => T.controls.press('play')); await step(400)
for (let i = 0; i < many; i++) { await shot(out + `play-${i}.png`); await step(60 * gap) }
for (const [name, hour] of [['sunrise', .02], ['golden', 3], ['dusk', 4], ['night', 5]]) await shot(out + name + '.png', 2, `T.day.paint(${hour})`)
console.log('errors:', log.filter(l => !l.includes('404'))); await end(); process.exit(0)
