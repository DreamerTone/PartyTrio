import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session, setup } from './rigged-devices.mjs'
const bare = process.argv.includes('--blocks')
const prefix =
  'test-results/god-' +
  (process.argv.includes('--final')
    ? 'finish-'
    : bare
      ? 'block-'
      : process.argv.includes('--recheck')
        ? 'new-'
        : '')
let seed = 61939
const rng = () => (seed = (Math.imul(1103515245, seed) + 12345) >>> 0) / 2 ** 32
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'touch', 'Petty Gods')
  const { people, step, tick, tap, sync, now } = ctx
  const [a] = people
  await ctx.enter()
  if (!bare)
    await page.waitForFunction(
      () => document.querySelector('.pg-power')?.textContent === 'Rain',
    )
  async function shot(name) {
    if (bare && !['intro', 'plant', 0, 5, 11].includes(name)) return
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const m = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        p = s.players[0],
        b = d.tribes[0]
      return {
        season: s.round,
        twist: s.twist,
        time: Math.ceil(s.time),
        arena: d.arena,
        people: d.tribes.map((a) => a.pop),
        food: d.tribes.map((a) => a.food),
        staff: d.tribes.map((a) => a.people.length),
        power: b.power,
        charge: b.charge,
        cast: p.stat,
        xy: [p.x, p.z].map(Math.round),
        frogs: d.frogs.length,
        tree: d.tiles.filter((a) => a.tree).length,
        fire: d.tiles.filter((a) => a.fire).length,
        farm: d.tiles.filter((a) => a.farm).length,
        event: s.news,
        note: b.note,
        tip: document.querySelector('#aim')?.innerText,
        ...trio.stats(),
      }
    })
    await page.screenshot({ path: prefix + name + '.png' })
    console.log(name, JSON.stringify(m))
    assert.ok(m.calls < 150 && m.triangles < 150000)
  }
  await shot('intro')
  await tap(people, 'action', 14)
  await shot('rain')
  await tap(people, 'special', 39)
  await shot('cycle')
  await a.steer(1, 0)
  await tick(9)
  await a.stop()
  await tick(6)
  await shot('glide')
  await tap(people, 'action', 23)
  await shot('plant')
  await step(64)
  await tap(people, 'special', 4)
  await tap(people, 'action', 34)
  await shot('cow')
  await tap(people, 'jump', 23)
  await shot('home')
  for (const label of ['bridge', 'bolt', 'frog']) {
    if (label === 'bridge') {
      await a.steer(0, 1)
      await tick(9)
      await a.stop()
    }
    if (label === 'bolt') {
      await tap(people, 'jump', 19)
      await a.steer(1, 0)
      await tick(17)
      await a.stop()
    }
    await tap(people, 'special', 18)
    await tap(people, 'action', 19)
    await shot(label)
  }
  await step((await now()).time * 30 - 72)
  await shot('practice')
  await step(170)
  await sync('play', 1)
  await shot('start')
  await tap(people, 'action', 36)
  await tap(people, 'special', 11)
  await tap(people, 'action', 35)
  await shot('begin')
  await page.evaluate(() =>
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    }),
  )
  await page.waitForTimeout(2550)
  let n = 0
  for (let k = 1; k <= 9; k++) {
    const start = await sync('play', k)
    for (const target of k % 3 === 2
      ? [46 + rng() * 15, 7 + rng() * 23]
      : [5 + rng() * 53]) {
      const s = await step(Math.max(2, ((await now()).time - target) * 30))
      assert.equal(s.players[0].bot, true)
      await shot(n++)
    }
    const end = await step(Math.ceil(((await now()).time + 0.21) * 30))
    console.log(
      'Season',
      k,
      start.twist,
      end.news,
      'scores',
      end.players.map((p) => p.score),
      'casts',
      end.players.map((p) => p.stat),
      'wire',
      JSON.stringify(end.data).length,
    )
    if (k < 9) {
      await sync('twist', k)
      await step(320)
    }
  }
  const end = await sync('results', 9)
  console.log(
    'Result',
    end.winner,
    end.players.map((p) => [p.profile.name, p.score, p.stat]),
  )
  assert.ok(end.players.every((p) => p.stat > 0))
  await page.screenshot({ path: prefix + 'end.png' })
}, 9716)
