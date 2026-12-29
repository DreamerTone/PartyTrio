// Walk through every door and exercise the shared camera with live game state.
import { harness } from './browsers.mjs'
import { session } from './rigged-devices.mjs'
import { names } from '../src/kit/types.ts'
import assert from 'node:assert/strict'
await harness(async (launch) => {
  const page = await launch(844, 390, true)
  const faults = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') faults.push(msg.text())
  })
  async function capture(name) {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
    })
    await page.screenshot({ path: 'test-results/art-' + name + '.png' })
  }
  for (const [width, height] of process.argv.length > 2
    ? []
    : [
        [1180, 820],
        [390, 844],
        [1440, 900],
        [844, 390],
      ]) {
    await page.setViewportSize({ width, height })
    await capture(width)
  }
  const gameList = process.argv.length > 2 ? process.argv.slice(2) : names
  for (const [i, name] of gameList.entries()) {
    if (i) await page.reload()
    await page.tap('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
    )
    const ctx = await session([page], 'touch', name)
    if (!i) await capture('board')
    await ctx.enter()
    const n = names.indexOf(name)
    await capture(n)
    const me = () =>
      page.evaluate(() => trio.state.players.find((p) => p.id === trio.id))
    assert.equal((await me()).bot, false)
    const stats = await page.evaluate(() => trio.stats())
    assert.ok(
      stats.calls > 0 && stats.calls <= 150 && stats.triangles <= 150000,
      JSON.stringify(stats),
    )
    console.log(n, name, stats)
    assert.deepEqual(faults, [])
    await ctx.step(1000)
    await ctx.sync('play', 1)
    await page.waitForSelector('#ready:not(:empty)', { timeout: 3000 })
    await capture(n + '-play')
    assert.equal((await me()).bot, false)
  }
}, 9680)
