import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

let seed = 932748
function sample(min, max) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return min + Math.floor((seed / 2 ** 32) * (max - min))
}
await harness(async (launch) => {
  const p = await launch(844, 390, true, setup)
  await p.evaluate(() => {
    const next = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      next(() => setTimeout(() => f(performance.now()), 130))
  })
  await p.tap('#solo')
  await p.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([p], 'touch', 'Act Natural')
  const { sync, step, people, tap } = ctx
  await ctx.enter()
  async function shot(id) {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const info = await p.evaluate(() => {
      const s = trio.state
      const c = s.data.crew[trio.id]
      return [
        s.phase,
        s.round,
        s.data.arena,
        s.data.stage,
        Math.round(s.time),
        s.players.map((x) => x.score),
        c.done,
        c.out,
        trio.stats(),
        document.getElementById('aim').innerText,
      ]
    })
    console.log(id, JSON.stringify(info))
    assert.ok(info[8].calls < 150 && info[8].triangles < 150000)
    await p.screenshot({ path: 'test-results/act-' + id + '.png' })
  }
  await shot('intro')
  await tap(people, 'action', 33)
  await shot('pose')
  await step(82)
  await tap(people, 'jump', 9)
  await shot('hop')
  await step(44)
  await tap(people, 'special', 5)
  await shot('throw')
  await step(34)
  await shot('hit')
  await step(76)
  await shot('reward')
  await step(79)
  await shot('practice')
  await step(126)
  await shot('goal')
  await step(801)
  await sync('play', 1)
  await step(65)
  await shot('start')
  await p.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await p.waitForTimeout(2270)
  let i = 0
  for (let r = 1; r <= 10; r++) {
    await sync('play', r)
    const s = await step(sample(75, 912))
    assert.ok(s.players[0].bot)
    await shot(i++)
    if ([2, 6, 9].includes(r)) {
      let rs = s
      for (
        let k = 0;
        k < 20 && rs.phase === 'play' && rs.data.stage === 'party';
        k++
      )
        rs = await step(84)
      assert.equal(rs.phase, 'play')
      assert.equal(rs.data.stage, 'replay')
      if (rs.time > 3) await step(24)
      await shot('replay-' + r)
    }
    await step(3000)
    if (r !== 10) {
      await sync('twist', r)
      await step(400)
    }
  }
  const end = await sync('results', 10)
  console.log(
    'Result',
    end.winner,
    end.players.map((q) => [q.score, q.stat]),
  )
}, 9702)
