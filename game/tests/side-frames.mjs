import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'

const blocks = process.argv.includes('--blocks')
let seed = 8675309
function sample(min, max) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return min + Math.floor((seed / 2 ** 32) * (max - min))
}
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'touch', 'Side Hustle')
  const { sync, people, tap, step, walk } = ctx
  await ctx.enter()
  async function capture(name) {
    if (blocks && !['cook', 'call', 'begin', 4].includes(name)) return
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const log = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        h = d.stands[0]
      return {
        r: s.round,
        phase: s.phase,
        t: Math.round(s.time),
        twist: s.twist,
        arena: d.arena,
        price: h.price,
        cash: s.players.map((p) => p.score),
        stock: h.stock,
        sold: s.players[0].stat,
        guests: d.guests.length,
        helper: h.helper,
        trays: h.trays,
        trouble: h.trouble,
        news: s.news,
        note: h.note,
        tip: document.getElementById('aim').innerText,
        ...trio.stats(),
      }
    })
    console.log(name, JSON.stringify(log))
    assert.ok(log.calls < 150 && log.triangles < 150000)
    await page.screenshot({
      path: 'test-results/side-' + (blocks ? 'block-' : '') + name + '.png',
    })
  }
  const x = (await ctx.now()).data.stands[0].x
  async function use(dx, z, key = 'action', delay = 7) {
    await walk(people, { x: x + dx, z }, 1.39)
    await tap(people, key, delay)
  }
  await capture('intro')
  await use(-2, 3)
  await capture('cook')
  await tap(people, 'special', 5)
  await capture('call')
  await tap(people, 'jump', 10)
  await capture('jump')
  await use(2, 3, 'action', 25)
  await capture('second')
  await use(0, 0, 'action', 28)
  await capture('bell')
  await step(135)
  await capture('sale')
  await walk(people, { x: x - 4.2, z: -0.6 }, 0.63)
  await walk(people, { x: x - 3.5, z: 6 }, 1.45)
  await capture('help')
  await step(289)
  await capture('tricks')
  await step(830)
  await sync('play', 1)
  await capture('start')
  await use(-2, 3)
  await tap(people, 'special', 6)
  await use(2, 3, 'action', 74)
  await capture('begin')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2450)
  let n = 0
  for (let round = 1; round <= 9; round++) {
    await sync('play', round)
    const count = [2, 5, 8].includes(round) ? 2 : 1
    for (let j = 0; j < count; j++) {
      const target =
        count === 1 ? sample(8, 39) : j === 0 ? sample(28, 43) : sample(3, 24)
      const left = (await ctx.now()).time
      const s = await step(Math.max(3, (left - target) * 30))
      assert.equal(s.phase, 'play')
      assert.ok(s.players[0].bot)
      await capture(n++)
    }
    if (!blocks && round === 4) {
      const s = await ctx.now()
      await step(Math.ceil((s.time - 1.3) * 30))
      await capture('summary')
    }
    await step(2100)
    if (round !== 9) {
      await sync('twist', round)
      await step(350)
    }
  }
  const final = await sync('results', 9)
  console.log(
    'Result',
    final.winner,
    final.players.map((p) => [p.score, p.stat]),
  )
  assert.ok(final.players.every((p) => p.stat > 0))
}, 9651)
