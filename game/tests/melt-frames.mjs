import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

let seed = 741280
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
  const ctx = await session([page], 'touch', 'Meltdown')
  const { sync, people, tap, step } = ctx
  await ctx.enter()
  await page.waitForSelector('.mt-head')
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
        prep: Math.ceil(d.prep),
        route: d.route,
        driver: c.role,
        power: Math.round(c.power),
        shots: d.shots.length,
        wave: Math.round(d.wave),
        alive: d.enemies.length,
        boss: d.enemies.find((e) => e.boss)?.hp,
        charge: d.charge,
        shield: d.shield,
        heat: Math.round(d.heat),
        progress: Math.round(100 * d.progress),
        saved: d.saved,
        combos: d.combos,
        news: s.news,
        tip: document.getElementById('aim').innerText,
        ...trio.stats(),
      }
    })
    console.log(name, JSON.stringify(log))
    assert.ok(log.calls < 150 && log.triangles < 150000)
    await page.screenshot({ path: 'test-results/melt-' + name + '.png' })
  }
  await capture('intro')
  await tap(people, 'action', 10)
  await capture('tools')
  await ctx.walk(people, { x: -2.33, z: 16.7 }, 0.63)
  await step(185)
  await capture('ring')
  await people[0].button('action', true)
  await ctx.tick(46)
  await capture('fire')
  await people[0].button('action', false)
  await tap(people, 'special', 4)
  await capture('power')
  await step(105)
  await tap(people, 'jump', 9)
  await capture('jump')
  await ctx.walk(people, { x: -2.32, z: 6.9 }, 0.57)
  const warm = await ctx.now()
  if (warm.time > 2.4) await step((warm.time - 2.4) * 30)
  await capture('goal')
  await step(850)
  await sync('play', 1)
  await capture('start')
  await tap(people, 'action', 6)
  await ctx.walk(people, { x: -2.19, z: 15.53 }, 0.6)
  await step(265)
  await capture('begin')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2370)
  let n = 0
  for (let round = 1; round <= 9; round++) {
    const start = await sync('play', round)
    if (round === 2) {
      await step(97)
      await capture('fork')
    }
    let count = [3, 6, 9].includes(round) ? 2 : 1
    for (let k = 0; k < count; k++) {
      const goal =
        count === 1
          ? sample(347, 1220)
          : k === 0
            ? sample(327, 680)
            : sample(853, 1285)
      const prev = await ctx.now()
      if (prev.phase !== 'play' || prev.data.finished) break
      const s = await step(Math.max(3, goal - prev.data.ticks))
      if (s.phase !== 'play') break
      assert.ok(s.players[0].bot)
      await capture(n++)
    }
    if (round === 9)
      for (let n = 0; n < 90; n++) {
        const s = await step(4)
        if (s.phase !== 'play' || s.data.finished) break
        if (s.data.charge > 0) {
          await capture('charge')
          break
        }
      }
    if ((await ctx.now()).phase === 'play') await step(2200)
    if (round !== 9) {
      await sync('twist', round)
      await step(400)
    }
  }
  assert.ok(n >= 10)
  const final = await sync('results', 9)
  console.log(
    'Result',
    final.winner,
    final.players.map((p) => [p.score, p.stat]),
  )
}, 9691)
