import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { setup, session } from './rigged-devices.mjs'
const blocks = process.argv.includes('--blocks')
const prefix =
  'test-results/job-' +
  (process.argv.includes('--flank')
    ? 'fix-'
    : blocks
      ? 'block-'
      : process.argv.includes('--recheck')
        ? 'new-'
        : '')
let seed = 7821463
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
  const ctx = await session([page], 'touch', 'Inside Job')
  const { people, tap, sync, tick, now, step } = ctx
  const [pilot] = people
  await ctx.enter()
  if (!blocks)
    await page.waitForFunction(
      () => document.querySelector('.ij-role')?.innerText === 'Van',
    )
  async function shot(label) {
    if (blocks && !['intro', 'sneak', 0, 3, 7].includes(label)) return
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const m = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        r = d.crew[0]
      return {
        round: s.round,
        t: Math.ceil(s.time),
        arena: d.arena,
        twist: s.twist,
        op: d.op,
        haul: [d.bank, d.quota],
        carry: r.carry,
        stats: s.players.map((p) => p.stat),
        doors: d.doors.map((v) => +v.open),
        busts: d.crew.map((v) => v.busts),
        event: s.news,
        note: r.note,
        tip: document.getElementById('aim').innerText,
        ...trio.stats(),
      }
    })
    console.log(label, JSON.stringify(m))
    await page.screenshot({ path: prefix + label + '.png' })
    assert.ok(m.calls < 150 && m.triangles < 150000)
  }
  await shot('intro')
  await tap(people, 'action', 7)
  await shot('door')
  await tap(people, 'jump', 22)
  await shot('ping')
  await tap(people, 'special', 25)
  await shot('lights')
  await pilot.steer(0.83, -0.31)
  await tick(26)
  await pilot.stop()
  await tick(29)
  await shot('move')
  await step(179)
  await shot('inside')
  await tap(people, 'special', 9)
  await shot('sneak')
  await tap(people, 'jump', 8)
  await shot('jump')
  await pilot.steer(0, -1)
  await tick(57)
  await pilot.stop()
  await tap(people, 'action', 20)
  await shot('reach')
  await step(Math.max(2, ((await now()).time - 3.4) * 30))
  await shot('practice')
  await step(800)
  await sync('play', 1)
  await shot('start')
  await tap(people, 'action', 16)
  await tap(people, 'jump', 17)
  await tap(people, 'special', 30)
  await shot('begin')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    }),
  )
  await page.waitForTimeout(2480)
  let n = 0
  for (let round = 1; round <= 9; round++) {
    const current = await sync('play', round)
    const choice = [2, 4, 7, 9].includes(round)
      ? [pick(34, 46), pick(6, 28)]
      : [pick(8, 43)]
    for (const target of choice) {
      const s = await step(Math.max(3, ((await now()).time - target) * 30))
      if (s.phase !== 'play') break
      assert.ok(s.players[0].bot)
      await shot(n++)
    }
    if (current.round === 5 && (await now()).phase === 'play')
      await shot('corridor')
    if ((await now()).phase === 'play') await step(2700)
    if (round !== 9) {
      const s = await sync('twist', round)
      console.log('Recap', s.news)
      await step(350)
    }
  }
  const final = await sync('results', 9)
  console.log(
    'Result',
    final.winner,
    final.data.best,
    final.players.map((p) => [p.rounds, p.stat]),
  )
  await page.screenshot({ path: prefix + 'end.png' })
  assert.ok(n >= 10)
  assert.ok(final.players.every((p) => p.stat > 0))
}, 9654)
