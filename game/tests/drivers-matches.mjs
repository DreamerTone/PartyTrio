// node tests/drivers-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { join } from './rigged-matches.mjs'
import { wait } from './rigged-devices.mjs'
import { game, practice, drive } from './drivers-devices.mjs'

async function reload(ctx, s) {
  const { people, pages, manual, sync } = ctx
  const guest = people.at(-1)
  const before = s.players[guest.seat]
  // The join helper's RTC hook applies the same delay in each direction
  // and drops every ninth packet per channel. No clock bursts on the run.
  await Promise.all(
    pages.map((page) => page.evaluate(() => (sessionStorage.roomLag = 'yes'))),
  )
  await guest.page.waitForFunction(() => !!trio.vehicle(), null, wait)
  await Promise.all(
    people.map((a) =>
      a.steer(
        a.id === s.data.driver ? 0.38 : 0,
        a.id === s.data.pedals ? -1 : 0,
      ),
    ),
  )
  await manual(false)
  const points = await guest.page.evaluate(async () => {
    const start = performance.now(),
      track = []
    do {
      await new Promise((r) => requestAnimationFrame(r))
      const { x, z } = trio.vehicle()
      track.push({ x, z, t: performance.now() - start })
    } while (track.length < 7 || performance.now() - start < 2400)
    return track
  })
  await manual(true)
  await Promise.all(people.map((a) => a.stop()))
  const drops = await Promise.all(
    pages.map((page) => page.evaluate(() => window.drops)),
  )
  await guest.page.reload()
  await sync('play', s.round)
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        (id) =>
          trio.state.players.some((a) => a.id === id && !a.bot) &&
          !!trio.vehicle(),
        guest.id,
        wait,
      ),
    ),
  )
  const after = await guest.page.evaluate(() =>
    trio.state.players.find((a) => a.id === trio.id),
  )
  assert.equal(after.id, before.id)
  assert.deepEqual(after.profile, before.profile)
  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => sessionStorage.removeItem('roomLag')),
    ),
  )
  await guest.page.waitForTimeout(340)
  const stride = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const lengths = points.slice(1).map((q, i) => stride(q, points[i]))
  const seconds = points.slice(1).map((q, i) => (q.t - points[i].t) / 1000)
  const travel = lengths.reduce((a, b) => a + b, 0),
    net = stride(points[0], points.at(-1))
  const backstep = Math.max(
    0,
    ...points.slice(1).map((q, i) => q.z - points[i].z),
  )
  console.log('Guest restored mid-delivery, van track at 150 ms each way', {
    drops,
    seconds: seconds.reduce((a, b) => a + b, 0),
    strides: lengths.length,
    travel,
    net,
    backstep,
    maxStride: Math.max(...lengths),
    maxUnitsPerSecond: Math.max(...lengths.map((d, i) => d / seconds[i])),
  })
  assert.ok(drops.every((n) => n > 0))
  assert.ok(net > 2 && net / travel > 0.75 && backstep < 1.5)
  // Include lateral velocity and a small allowance for delayed correction.
  assert.ok(lengths.every((d, i) => d < 1.5 + 26 * seconds[i]))
}

async function vote(ctx, s) {
  const { pages, tick, step, sync } = ctx,
    index = s.round % 2
  await Promise.all(
    pages.map(async (p) => {
      assert.equal(await p.locator('.pt-twist:enabled').count(), 2)
      await p.keyboard.press(index ? 'q' : 'e')
    }),
  )
  await tick(4)
  await pages[0].waitForFunction(
    (v) => trio.state.players.every((p) => p.bot || p.vote === v),
    String(index),
    wait,
  )
  await step(330)
  const next = await sync('play', s.round + 1)
  assert.equal(next.twist, s.options[index])
  return next
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  const { ctx, roster } = await join(launch, n, game)
  const { pages, people } = ctx
  let s = await practice(ctx)
  const arenas = new Set(),
    loads = new Set(),
    twists = new Set()
  const duties = people.map(() => new Set())
  let wins = 0
  for (let r = 1; r <= 9; r++) {
    assert.equal(s.round, r)
    arenas.add(s.data.arena)
    loads.add(s.data.cargo)
    if (s.twist >= 0) twists.add(s.twist)
    if (n > 1 && r === 5) await reload(ctx, s)
    s = await drive(ctx, undefined, duties)
    if (s.data.progress >= 720 && s.data.hp > 0) wins++
    const totals = await Promise.all(
      pages.map((p) =>
        p.evaluate(() =>
          trio.state.players.map(({ id, rounds }) => [id, rounds]),
        ),
      ),
    )
    for (const all of totals)
      assert.deepEqual(
        all,
        roster.map((id) => [id, wins]),
      )
    if (r < 9) s = await vote(ctx, s)
  }
  assert.equal(arenas.size, 3)
  assert.equal(loads.size, 3)
  assert.equal(twists.size, 6)
  for (const set of duties) assert.equal(set.size, roster.length)
  assert.ok(wins > 0, 'Live crew made a delivery')
  assert.equal(s.winner, wins >= 5 ? 'team' : '')
  const panels = await Promise.all(
    pages.map((page) => page.innerText('.pt-end .pt-standings')),
  )
  assert.ok(panels.every((v) => v === panels[0]))
  await Promise.all(pages.map((p) => p.keyboard.press('q')))
  await ctx.tick()
  await ctx.sync('board', 0)
  await ctx.manual(false)
  console.log(
    'Back on the Boardwalk',
    wins,
    'deliveries',
    n,
    'human(s)',
    panels[0],
  )
  await Promise.all(pages.map((p) => p.context().browser().close()))
}
if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
