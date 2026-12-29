// node tests/rigged-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness, meet } from './browsers.mjs'
import { game, setup, session, heat, wait } from './rigged-devices.mjs'

function impairment() {
  const send = RTCDataChannel.prototype.send
  const counters = new WeakMap()
  window.drops = 0
  RTCDataChannel.prototype.send = function (message) {
    if (!sessionStorage.roomLag) return send.call(this, message)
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

export async function reconnect(ctx, round, direction = { x: 0, z: -1 }) {
  const { pages, people, manual, sync } = ctx
  const a = people.at(-1),
    p = a.page
  await manual(false)
  const profile = await p.evaluate(
    () => trio.state.players.find((p) => p.id === trio.id).profile,
  )
  await Promise.all(
    pages.map((page) => page.evaluate(() => (sessionStorage.roomLag = 'yes'))),
  )
  // Record the local rendered mesh in real time under packet loss.
  const samples = await p.evaluate(async ({ x, z }) => {
    const yaw = trio.controls.yaw,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    pad.axes = [x * c - z * s, x * s + z * c, 0, 0]
    const points = [],
      start = performance.now()
    do {
      await new Promise((r) => requestAnimationFrame(r))
      const { x, z } = trio.position()
      points.push({ x, z, t: performance.now() - start })
    } while (points.length < 6 || performance.now() - start < 2300)
    pad.axes = [0, 0, 0, 0]
    return points
  }, direction)
  const drops = await Promise.all(
    pages.map((page) => page.evaluate(() => window.drops)),
  )
  await manual(true)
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
      page.evaluate(() => sessionStorage.removeItem('roomLag')),
    ),
  )
  await p.waitForTimeout(350)
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const strides = samples.slice(1).map((s, i) => d(s, samples[i]))
  const travel = strides.reduce((a, b) => a + b, 0),
    net = d(samples[0], samples.at(-1))
  const backstep = Math.max(
    0,
    ...samples.slice(1).map((s, i) => {
      const dx = samples.at(-1).x - samples[0].x,
        dz = samples.at(-1).z - samples[0].z
      return -((s.x - samples[i].x) * dx + (s.z - samples[i].z) * dz) / net
    }),
  )
  console.log('Reload restored guest, 150 ms each way, one in nine dropped', {
    backstep,
    drops,
    travel,
    net,
    steps: strides.length,
    seconds: (samples.at(-1).t - samples[0].t) / 1000,
    maxStride: Math.max(...strides),
    maxUnitsPerSecond: Math.max(
      ...strides.map((d, i) => (1000 * d) / (samples[i + 1].t - samples[i].t)),
    ),
  })
  assert.ok(drops.every((n) => n > 0))
  assert.ok(net > 1 && net / travel > 0.65 && backstep < 1.5)
  assert.ok(
    strides.every(
      (r, i) => r < 1.5 + 0.012 * (samples[i + 1].t - samples[i].t),
    ),
  )
}

export async function choose(ctx, s) {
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

export async function join(launch, n, game) {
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
  const ctx = await session(pages, 'pad', game)
  const roster = (await ctx.sync('board', 0)).players.map((p) => p.id)
  assert.equal(roster.length, n === 2 ? 2 : 3)
  await ctx.enter()
  return { ctx, roster }
}

export async function results(ctx, s, roster) {
  const { pages } = ctx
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
        points: [...document.querySelectorAll('.pt-score-row b')].map((el) =>
          Number.parseInt(el.textContent),
        ),
      })),
    ),
  )
  assert.deepEqual(finals[0].ids, roster)
  assert.deepEqual(
    finals[0].points,
    s.players.map((p) => p.score).sort((a, b) => b - a),
  )
  for (const f of finals) assert.deepEqual(f, finals[0])
  await Promise.all(pages.map((page) => page.keyboard.press('q')))
  await ctx.tick()
  await ctx.sync('board', 0)
  await ctx.manual(false)
  console.log(
    'Returned to Boardwalk',
    pages.length,
    finals[0].outcome,
    finals[0].rows,
  )
  await Promise.all(pages.map((p) => p.context().browser().close()))
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  const { ctx, roster } = await join(launch, n, game)
  const { people, pages } = ctx
  let s = await heat(ctx)
  const arenas = new Set(),
    twists = new Set(),
    tools = new Set()
  const finishes = people.map(() => 0)
  for (let round = 1; round <= 12; round++) {
    assert.equal(s.round, round)
    assert.equal(s.data.stage, 'build')
    assert.equal(s.data.arena, Math.floor((round - 1) / 4))
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    const lag =
      n > 1 && round === 5
        ? async () => {
            const a = people.at(-1)
            const p = (await ctx.now()).players[a.seat]
            await reconnect(ctx, round, { x: 0, z: p.z > 0 ? -1 : 1 })
          }
        : undefined
    const end = await heat(ctx, undefined, lag)
    const scores = end.players.map((p) => p.score)
    for (const player of people) {
      const r = end.data.racers[player.id]
      if (r.done) finishes[player.seat]++
      const pieces = end.data.pieces.filter(
        (t) => t.round === round && t.owner === player.id,
      )
      assert.equal(pieces.length, 1)
      tools.add(pieces[0].kind)
    }
    const peers = await Promise.all(
      pages.map((p) =>
        p.evaluate(() => trio.state.players.map((p) => [p.id, p.score])),
      ),
    )
    for (const totals of peers)
      assert.deepEqual(
        totals,
        roster.map((id, n) => [id, scores[n]]),
      )
    console.log(
      'Heat',
      round,
      'finishers',
      end.players.map((p) => end.data.racers[p.id].done),
      'scores',
      scores,
    )
    s = round === 12 ? end : await choose(ctx, end)
  }
  assert.equal(arenas.size, 3)
  console.log(
    'Flags per human',
    finishes,
    'twists',
    Array.from(twists),
    'tools',
    Array.from(tools),
  )
  assert.ok(finishes.every((n) => n > 0))
  await results(ctx, s, roster)
}
if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
