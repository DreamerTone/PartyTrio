import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session, setup } from './rigged-devices.mjs'

let seed = 7025
const sample = (a, b) =>
  a +
  Math.floor(
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) *
      (b - a),
  )

await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const { people, now, step, tick, sync, walk, tap, enter } = await session(
    [page],
    'touch',
  )
  async function snap(label) {
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const [round, stage, parts, stats, aim] = await page.evaluate(() => [
      trio.state.round,
      trio.state.data.stage,
      trio.state.data.pieces.length,
      trio.stats(),
      document.querySelector('#aim').innerText,
    ])
    console.log(label, round, stage, parts, stats, aim)
    assert.ok(stats.calls < 150 && stats.triangles < 150000)
    await page.screenshot({ path: 'test-results/rigged-' + label + '.png' })
  }
  await enter()
  await snap('intro')
  await walk(people, { x: 0, z: 15 }, 1.2)
  await tap(people, 'special')
  await snap('next')
  await tap(people)
  await snap('placed')
  await step(Math.ceil(((await now()).time - 13) * 30) + 3)
  await snap('race')
  await people[0].steer(0, -1)
  await tick(22)
  await tap(people, 'jump')
  await snap('jump')
  await tap(people, 'action')
  await snap('dash')
  await tap(people, 'special')
  await snap('brace')
  await step(450)
  await sync('play', 1)
  await step(55)
  await snap('start')
  // Stop sending controls and follow a bot's placement, wind-ups and
  // checkpoint attempts on the actual worker clock for an entire match.
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2220)
  let num = 0
  for (let i = 1; i <= 12; i++) {
    let state = await sync('play', i)
    if (![4, 8].includes(i)) {
      const build = [1, 5, 9].includes(i)
      await step(
        build ? sample(90, 460) : Math.round(state.time * 30) + sample(22, 265),
      )
      state = await now()
      assert.equal(state.phase, 'play')
      assert.equal(state.players[0].bot, true)
      await snap(num++)
    }
    await step(3500)
    if (i === 12) break
    await sync('twist', i)
    await step(400)
  }
  const final = await sync('results', 12)
  console.log(
    'Full match',
    final.players.map((p) => [p.score, p.stat]),
    final.data.pieces.length,
  )
  assert.equal(num, 10)
}, 9616)
