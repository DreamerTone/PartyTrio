// Somebody taps wildly through nights in the real page. Nothing may break.
// node tools/test/fishy/monkey.mjs [from night] [to night]      (build with: node fishy/build.mjs --test)
import { open } from '/home/claude/fishlab/web.mjs'
const [from = 1, to = 9] = process.argv.slice(2).map(Number)
const { page, log, end } = await open('fishy-business/', { width: 1180, height: 820, init: () => { let cb = null; window.requestAnimationFrame = f => { cb = f; return 1 }; window.__ms = 1000; window.__go = n => { for (let i = 0; i < n; i++) { const f = cb; cb = null; window.__ms += 1000 / 60; f && f(window.__ms) } } } })
await page.waitForFunction(() => window.T, null, { timeout: 40000, polling: 100 })
for (let night = from; night <= to; night++) {
  await page.evaluate(n => { T.game.menu = false; T.game.phase !== 'title' && T.game.press('home'); T.game.night = n; T.game.lesson = false; localStorage.setItem('fishy-taught', 1); __go(100); T.game.press('play'); T.game.lesson && T.game.press('got') }, night)
  await page.waitForTimeout(900)
  const r = await page.evaluate(async () => {
    let frames = 0, taps = {}, loose = 0
    while (T.game.phase === 'play' && frames < 60000) {
      __go(1); frames++
      if (frames % 9 === 0) { const list = T.controls.targets.filter(t => t.name !== 'menu' && t.name !== 'out'); if (list.length && Math.random() < .5) { const t = list[Math.random() * list.length | 0]; taps[t.name.replace(/\d/, '')] = (taps[t.name.replace(/\d/, '')] || 0) + 1; T.controls.press(t) } }
      if (frames % 400 === 0) { T.step(1); await new Promise(d => setTimeout(d, 0)) }
      for (const t of T.controls.targets) if (t.name !== 'go' && !t.name.startsWith('cat') && (t.x - t.w / 2 < T.controls.view[0] - 40 || t.x + t.w / 2 > T.controls.view[0] + T.controls.view[2] + 40 || t.y - t.h / 2 < -40 || t.y + t.h / 2 > 1070)) loose++
    }
    return { frames, phase: T.game.phase, place: T.pen.place, coins: T.game.s?.cats.map(c => c.coins).join(' '), loose, missing: [...T.pen.missing].join(' '), taps }
  })
  console.log(night, JSON.stringify(r))
}
console.log('errors', log.filter(l => !/404|peerjs/i.test(l)).slice(0, 8)); await end()
