import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

let seed = 1430448
function sample(min, max) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return min + Math.floor((seed / 2 ** 32) * (max - min))
}
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'touch', 'Pillow Fort')
  const { sync, people, tap, step } = ctx
  await ctx.enter()
  await page.waitForSelector('.pf-score')
  async function capture(name) {
    await page.evaluate(
      () =>
        new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(() => ok())),
        ),
    )
    const log = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        p = s.players[0],
        c = d.crew[p.id]
      return {
        r: s.round,
        phase: s.phase,
        arena: d.arena,
        t: Math.round(s.time),
        twist: s.twist,
        blocks: d.blocks.length,
        shots: d.shots.length,
        hp: c.hp,
        y: p.y.toFixed(2),
        score: s.players.map((q) => q.score),
        news: s.news,
        tip: document.getElementById('aim').innerText,
        ...trio.stats(),
      }
    })
    console.log(name, JSON.stringify(log))
    assert.ok(log.calls < 150 && log.triangles < 150000)
    await page.screenshot({ path: 'test-results/pillow-' + name + '.png' })
  }
  await capture('intro')
  await tap(people, 'action', 13)
  await capture('wall')
  await step(117)
  await tap(people, 'jump', 7)
  await capture('jump')
  await tap(people, 'action', 6)
  await capture('ramp')
  await step(39)
  await people[0].steer(0, -1)
  await ctx.tick(17)
  await people[0].stop()
  await ctx.tick(3)
  await capture('climb')
  await step(177)
  await tap(people, 'special', 5)
  await capture('fire')
  await step(129)
  await tap(people, 'jump', 9)
  await tap(people, 'special', 9)
  await capture('sock')
  await step(102)
  await capture('score')
  await step(76)
  await capture('goal')
  await step(800)
  await sync('play', 1)
  await step(58)
  await capture('start')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2370)
  let n = 0
  for (let round = 1; round <= 9; round++) {
    await sync('play', round)
    const late = [2, 5, 8].includes(round)
    const s = await step(late ? sample(1180, 1275) : sample(115, 1120))
    assert.ok(s.players[0].bot)
    assert.equal(s.phase, 'play')
    await capture(n++)
    if (round === 3) {
      await step(1240 - s.data.ticks)
      await capture(n++)
    }
    if (round === 1 || round === 7) {
      const end = await step(1510 - s.data.ticks)
      if (end.phase === 'play') await capture('late-' + round)
    }
    if ((await ctx.now()).phase === 'play') await step(2000)
    if (round !== 9) {
      await sync('twist', round)
      await step(400)
    }
  }
  const final = await sync('results', 9)
  console.log(
    'Result',
    final.winner,
    final.players.map((p) => [p.score, p.stat]),
  )
}, 9714)
