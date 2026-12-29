// node tests/fishy-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness, meet } from './browsers.mjs'
import {
  game,
  setup,
  session,
  inspect,
  deliver,
  finish,
  wait,
} from './fishy-devices.mjs'

function impairment() {
  const send = RTCDataChannel.prototype.send
  const counters = new WeakMap()
  window.drops = 0
  RTCDataChannel.prototype.send = function (message) {
    if (!sessionStorage.fishyLag) return send.call(this, message)
    const n = (counters.get(this) || 0) + 1
    counters.set(this, n)
    if (n % 9 === 0) {
      window.drops++
      return
    }
    setTimeout(() => {
      if (this.readyState === 'open') send.call(this, message)
    }, 150)
  }
}

async function reconnect(ctx, round) {
  const { pages, people, manual, sync } = ctx
  const a = people.at(-1),
    p = a.page
  await manual(false)
  const profile = await p.evaluate(
    () => trio.state.players.find((p) => p.id === trio.id).profile,
  )
  await Promise.all(
    pages.map((page) => page.evaluate(() => (sessionStorage.fishyLag = 'yes'))),
  )
  // Run along the length of the quay in real time, then measure the rendered
  // mesh path for reversals or snaps while network messages are delayed.
  const samples = await p.evaluate(async () => {
    const me = trio.state.players.find((p) => p.id === trio.id)
    const yaw = trio.controls.yaw,
      dir = me.x > 0 ? -1 : 1
    pad.axes = [dir * Math.cos(yaw), dir * Math.sin(yaw), 0, 0]
    const points = [],
      start = performance.now()
    do {
      await new Promise((r) => requestAnimationFrame(r))
      const { x, z } = trio.position()
      points.push({ x, z, t: performance.now() - start })
    } while (points.length < 6 || performance.now() - start < 2300)
    pad.axes = [0, 0, 0, 0]
    return points
  })
  const drops = await Promise.all(
    pages.map((page) => page.evaluate(() => window.drops)),
  )
  await p.reload()
  await sync('play', round)
  await Promise.all(
    pages.map((page) =>
      page.waitForFunction(
        (id) => trio.state.players.some((p) => p.id === id && !p.bot),
        a.id,
        wait,
      ),
    ),
  )
  const restored = await p.evaluate(() =>
    trio.state.players.find((p) => p.id === trio.id),
  )
  assert.equal(restored.id, a.id)
  assert.deepEqual(restored.profile, profile)
  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => sessionStorage.removeItem('fishyLag')),
    ),
  )
  await p.waitForTimeout(350)
  await manual(true)
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const strides = samples.slice(1).map((s, i) => d(s, samples[i]))
  const travel = strides.reduce((a, b) => a + b, 0),
    net = d(samples[0], samples.at(-1))
  console.log('Reload restored guest, 150 ms each way, one in nine dropped', {
    drops,
    travel,
    net,
    steps: strides.length,
  })
  assert.ok(drops.every((n) => n > 0))
  assert.ok(net > 1 && net / travel > 0.65)
  assert.ok(
    strides.every(
      (r, i) => r < 1.5 + 0.012 * (samples[i + 1].t - samples[i].t),
    ),
  )
}

async function shift(ctx, s) {
  const { people, walk, step, now } = ctx
  const inspector = people.find((a) => a.id === s.data.inspector)
  const smugglers = people.filter((a) => a !== inspector)
  const banned = (a) => (s.round + smugglers.indexOf(a)) % 2 === 1
  await deliver(ctx, smugglers, 1, banned)
  if (inspector) {
    // Solo bots may still be on the way. Wait for the first public crate.
    let loaded
    for (let i = 0; i < 18 && !loaded; i++) {
      loaded = (await now()).data.crates.find((c) => c.loaded)
      if (!loaded) await step(24)
    }
    assert.ok(loaded, 'Boat received no crates')
    await walk([inspector], { x: loaded.x, z: -4.35 }, 0.46)
    const inspected = await inspect(ctx, inspector)
    assert.ok(inspected.data.crates[inspected.data.opened].loaded)
  }
  // Complete all three deliveries in the opening shift. Every later shift
  // exercises both roles, with opposite cargo types on alternating rounds.
  if (s.round === 1) {
    await deliver(ctx, smugglers, 2, (a) => !banned(a))
    await deliver(ctx, smugglers, 3, banned)
  }
  if (people.length > 1 && s.round === 4) await reconnect(ctx, s.round)
}

async function choose(ctx, s) {
  const { pages, people, step, tick, sync } = ctx
  const low = s.players.reduce((a, b) => (a.score <= b.score ? a : b))
  const chooser = people.find((a) => a.id === low.id)
  await Promise.all(
    people.map(async (a) => {
      assert.equal(
        await a.page.locator('.pt-twist:enabled').count(),
        a === chooser ? 2 : 0,
      )
    }),
  )
  const vote = s.round % 2
  if (chooser) {
    await chooser.page.keyboard.press(vote ? 'q' : 'e')
    await tick()
    await pages[0].waitForFunction(
      ({ id, value }) =>
        trio.state.players.find((p) => p.id === id).vote === value,
      { id: low.id, value: String(vote) },
      wait,
    )
  }
  await step(330)
  const next = await sync('play', s.round + 1)
  if (chooser) assert.equal(next.twist, s.options[vote])
  assert.deepEqual(
    next.players.map((p) => p.score),
    s.players.map((p) => p.score),
  )
  return next
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  const pages = await meet(
    async (w, h, t, setup) => {
      const p = await launch(w, h, t, setup)
      await p.addInitScript(impairment)
      await p.evaluate(impairment)
      return p
    },
    n,
    setup,
  )
  const ctx = await session(pages, 'pad')
  const roster = (await ctx.sync('board', 0)).players.map((p) => p.id)
  assert.equal(roster.length, n === 2 ? 2 : 3)
  const rounds = roster.length === 2 ? 8 : 9
  const inspections = new Map(roster.map((id) => [id, 0]))
  await ctx.enter()
  await ctx.step(30 * 26)
  let s = await ctx.sync('play', 1)
  const arenas = new Set()
  const assignments = new Map(roster.map((id) => [id, new Set()]))
  for (let round = 1; round <= rounds; round++) {
    assert.equal(s.round, round)
    const id = s.data.inspector
    assert.ok(inspections.has(id))
    inspections.set(id, inspections.get(id) + 1)
    arenas.add(s.data.arena)
    assignments.get(id).add(s.data.arena)
    await shift(ctx, s)
    const end = await finish(ctx, round, round === rounds)
    const coins = end.players.map((p) => p.score)
    const all = await Promise.all(
      pages.map((p) =>
        p.evaluate(() => trio.state.players.map((p) => p.score)),
      ),
    )
    for (const scores of all) assert.deepEqual(scores, coins)
    const crates = end.data.crates
    assert.ok(crates.some((c) => c.loaded))
    console.log(
      'Shift',
      round,
      'of',
      rounds,
      'inspection by seat',
      roster.indexOf(id),
      'coins',
      coins,
    )
    s = round === rounds ? end : await choose(ctx, end)
  }
  assert.equal(arenas.size, 3)
  if (roster.length === 3)
    for (const variants of assignments.values()) assert.equal(variants.size, 3)
  for (const turns of inspections.values())
    assert.equal(turns, rounds / roster.length)
  const top = Math.max(...s.players.map((p) => p.score))
  assert.ok(top > 0)
  const leaders = s.players.filter((p) => p.score === top)
  assert.ok(
    leaders.some((p) => p.id === s.winner) ||
      (leaders.length > 1 && s.winner === 'tie'),
  )
  const finals = await Promise.all(
    pages.map((p) =>
      p.evaluate(() => ({
        ids: trio.state.players.map((p) => p.id),
        rows: [...document.querySelectorAll('.pt-score-row')].map((el) =>
          el.textContent.trim(),
        ),
        outcome: document.querySelector('.pt-end h2').textContent,
        coins: [...document.querySelectorAll('.pt-score-row b')].map((el) =>
          Number.parseInt(el.textContent),
        ),
      })),
    ),
  )
  assert.deepEqual(finals[0].ids, roster)
  assert.deepEqual(
    finals[0].coins,
    s.players.map((p) => p.score).sort((a, b) => b - a),
  )
  for (const f of finals) assert.deepEqual(f, finals[0])
  await Promise.all(pages.map((page) => page.keyboard.press('q')))
  await ctx.tick()
  await ctx.sync('board', 0)
  await ctx.manual(false)
  console.log('Returned to Boardwalk', n, finals[0].outcome, finals[0].rows)
  await Promise.all(pages.map((p) => p.context().browser().close()))
}

await harness(async (launch) => {
  for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
    await match(launch, n)
})
