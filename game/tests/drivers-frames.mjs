import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

// Frames from a real solo room. Once the user locks the phone, a stand-in
// uses the same controller as the other two bots, including checkpoint swaps.
let seed = 39446
const sample = (lo, hi) =>
  lo +
  Math.floor(
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) *
      (hi - lo),
  )
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.evaluate(() => {
    const frame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      frame(() => setTimeout(() => f(performance.now()), 165))
  })
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'touch', 'Backseat Drivers')
  const { enter, step, sync, now } = ctx
  async function snap(label) {
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const [round, area, at, stats, tip] = await page.evaluate(() => [
      trio.state.round,
      trio.state.data.arena,
      Math.round(trio.state.data.progress),
      trio.stats(),
      document.querySelector('#aim').innerText,
    ])
    console.log(label, round, area, at, stats, tip)
    assert.ok(stats.calls < 150 && stats.triangles < 150000)
    await page.screenshot({ path: 'test-results/drivers-' + label + '.png' })
  }
  await enter()
  await snap('intro')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2270)
  await step(151)
  await snap('first')
  await step(133)
  await snap('second')
  await step(274)
  await snap('third')
  await step(400)
  await sync('play', 1)
  await step(70)
  await snap('race')
  await step(35)
  await snap('start')
  if (process.argv[2] === 'short') return
  let n = 0
  for (let r = 1; r <= 9; r++) {
    await sync('play', r)
    await step(sample(60, 1130))
    const s = await now()
    assert.equal(s.phase, 'play')
    assert.ok(s.players[0].bot)
    await snap(n++)
    if (r === 9) {
      let check = await now()
      for (
        let j = 0;
        j < 64 && check.phase === 'play' && check.data.stage === 'run';
        j++
      )
        check = await step(36)
      assert.equal(check.data.stage, 'delivery')
      await snap(n++)
    }
    await step(3000)
    if (r === 9) break
    await sync('twist', r)
    await step(450)
  }
  const last = await sync('results', 9)
  console.log(
    'Full team result',
    last.winner,
    last.players.map((p) => [p.rounds, p.stat]),
  )
  assert.equal(n, 10)
}, 9698)
