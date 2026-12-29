import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

import { cross, flights } from './egg-devices.mjs'
let seed = 2305887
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
  const ctx = await session([page], 'touch', 'Nest Egg')
  const { sync, people, tap, step } = ctx
  await ctx.enter()
  await page.waitForSelector('.ne-score')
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
        egg: c.egg,
        gear: c.gear,
        out: c.out,
        drift: d.drift,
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
    await page.screenshot({ path: 'test-results/egg-' + name + '.png' })
  }
  await capture('intro')
  await step(127)
  const protectedStart = await tap(people, 'action', 6)
  await capture('armour')
  await step(73)
  await cross(ctx, protectedStart)
  await capture('gold')
  await tap(people, 'action', 8)
  await capture('gear')
  await step(97)
  await tap(people, 'special', 4)
  await capture('bash')
  await step(32)
  await tap(people, 'jump', 8)
  await capture('jump')
  await step(146)
  await capture('respawn')
  await step(82)
  await capture('score')
  await step(800)
  const start = await sync('play', 1)
  await capture('start')
  await cross(ctx, start, capture)
  await capture('centre')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2370)
  let n = 0
  for (let round = 1; round <= flights; round++) {
    const start = await sync('play', round)
    const sampleTick = sample(
      round === 1 ? 135 : 68,
      round % 3 === 0 ? 1130 : 792,
    )
    const s = await step(Math.max(3, sampleTick - start.data.ticks))
    if (s.phase === 'play') {
      assert.ok(s.players[0].bot)
      await capture(n++)
      if (!s.data.finished && s.data.ticks < 1040 && round % 4 === 1) {
        const late = await step(1150 - s.data.ticks)
        if (late.phase === 'play') await capture('late-' + round)
      }
    }
    if ((await ctx.now()).phase === 'play') await step(1990)
    if (round !== flights) {
      await sync('twist', round)
      await step(400)
    }
  }
  assert.ok(n >= 10)
  const final = await sync('results', flights)
  console.log(
    'Result',
    final.winner,
    final.players.map((p) => [p.score, p.stat]),
  )
}, 9746)
