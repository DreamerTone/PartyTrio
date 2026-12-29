import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'
const blocks = process.argv.includes('--blocks')
const prefix =
  'test-results/deep-' +
  (blocks ? 'block-' : process.argv.includes('--recheck') ? 'new-' : '')
let seed = 480149
function pick(min, max) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return min + Math.floor(((max - min) * seed) / 2 ** 32)
}
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'touch', 'Deep Trouble')
  const { sync, people, step, tick, now, tap } = ctx
  const [miner] = people
  await ctx.enter()
  async function shot(label) {
    if (blocks && !['intro', 'bank', 'climb', 1, 8].includes(label)) return
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const item = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        m = d.miners[0]
      return {
        round: s.round,
        t: Math.ceil(s.time),
        arena: d.arena,
        twist: s.twist,
        haul: [d.bank, d.quota],
        bag: [m.bag, m.value, m.gold],
        rope: [d.rope, Math.round(d.cart)],
        y: Math.round(s.players[0].y),
        lava: Math.round(d.lava),
        gold: s.players.map((p) => p.score),
        news: s.news,
        note: m.note,
        tip: document.getElementById('aim').innerText,
        ...trio.stats(),
      }
    })
    console.log(label, JSON.stringify(item))
    assert.ok(item.calls < 150 && item.triangles < 150000)
    await page.screenshot({ path: prefix + label + '.png' })
  }
  async function dig(n) {
    await miner.button('action', true)
    const s = await tick(n)
    await miner.button('action', false)
    await tick(5)
    return s
  }
  await shot('intro')
  await tap(people, 'jump', 9)
  await shot('jump')
  await step(30)
  await dig(105)
  await shot('dig')
  await tap(people, 'special', 9)
  await shot('rope')
  await tap(people, 'special', 11)
  await shot('bank')
  await miner.steer(0, -1)
  await tick(13)
  await shot('climb')
  await tick(140)
  await miner.stop()
  await tick(8)
  await shot('surface')
  await dig(179)
  await shot('deep')
  await step(Math.max(4, ((await now()).time - 4) * 30))
  await shot('bottom')
  await step(780)
  await sync('play', 1)
  await shot('start')
  const first = await dig(121)
  assert.ok(first.data.miners[0].dug > 0)
  await tap(people, 'special', 7)
  await shot('begin')
  // Hidden tab takeover drives a full match including the remaining escape.
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    }),
  )
  await page.waitForTimeout(2480)
  let n = 0
  for (let round = 1; round <= 9; round++) {
    await sync('play', round)
    const targets = [1, 4, 7].includes(round)
      ? [pick(35, 55), pick(6, 14)]
      : [pick(16, 55)]
    for (let target of targets) {
      if (target < 15) {
        // Check for the quick recap before sampling a late escape.
        const alarm = await step(((await now()).time - 14.87) * 30)
        target = alarm.data.summary ? 1.7 : Math.max(target, 13.02)
      }
      let s = await step(Math.max(2, ((await now()).time - target) * 30))
      assert.equal(s.phase, 'play')
      assert.ok(s.players[0].bot)
      await shot(n++)
    }
    await step(2600)
    if (round !== 9) {
      const s = await sync('twist', round)
      console.log('Recap', s.news)
      await step(350)
    }
  }
  const end = await sync('results', 9)
  console.log(
    'Result',
    end.winner,
    end.players.map((p) => [p.rounds, p.score, p.stat]),
  )
  assert.ok(end.players.every((p) => p.stat > 0))
}, 9652)
