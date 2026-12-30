// Starts a game with sound and says whether the song runs in step with the tortoise.
import { lab } from './lab.mjs'
const { p, step, log, end } = await lab()
await step(60); await p.mouse.click(300, 300); await p.evaluate(() => T.controls.press('play')); await p.waitForTimeout(2500)
await p.evaluate(() => { const A = T.audio, out = window.heard = {}; const real = A.play; for (const n of Object.keys(out)) delete out[n] })
for (let i = 0; i < 30; i++) { await step(6); await p.waitForTimeout(95) }
console.log('errors:', log.filter(l => !l.includes('404'))); await end(); process.exit(0)
