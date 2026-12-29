import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session, setup } from './fishy-devices.mjs'

let seed = 939
const random = (n) =>
  Math.round(
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n,
  )
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      raf(() => setTimeout(() => f(performance.now()), 175))
  })
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const { people, now, step, tick, sync, map, walk, tap, enter } =
    await session([page], 'touch')
  async function snap(n) {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    const [round, stage, stats, aim] = await page.evaluate(() => [
      trio.state.round,
      trio.state.data.stage,
      trio.stats(),
      document.querySelector('#aim').innerText,
    ])
    console.log(n, round, stage, stats, aim)
    assert.ok(stats.calls < 150 && stats.triangles < 150000)
    await page.screenshot({ path: 'test-results/fishy-business-' + n + '.png' })
  }
  await enter()
  await snap('start')
  await walk(people, map.banned)
  await snap('pack')
  await tap(people)
  await snap('carry')
  await walk(people, map.boat)
  await tap(people)
  await step(Math.max(2, ((await now()).time - 11.6) * 30))
  await snap('inspect')
  await people[0].button('action', true)
  await page.waitForFunction(() => trio.controls.holdingAction, null, {
    polling: 20,
  })
  await page.waitForTimeout(170)
  await tick(39)
  await people[0].button('action', false)
  await snap('practice-lid')
  await step(400)
  // Simulate a phone lock. The pinch hitter runs the original controls
  // through these timed bursts. Human rounds are in the device suite.
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2300)
  for (let r = 1; r <= 9; r++) {
    const s = await sync('play', r)
    await step(
      r % 3 === 0 ? 190 + random(1021) : 34 + random(r === 1 ? 355 : 930),
    )
    const st = await now()
    assert.ok(st.players[0].bot)
    await snap(r - 1)
    if (r === 9) {
      await step(Math.ceil(st.time * 30) + random(65) + 6)
      if ((await now()).data.stage === 'run')
        await step(Math.ceil((await now()).time * 30) + 7)
      await snap(9)
      break
    }
    await step(3600)
    await sync('twist', r)
    await step(350)
  }
}, 9588)
