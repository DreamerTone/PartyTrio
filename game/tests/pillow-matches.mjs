// node tests/pillow-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { join, choose, reconnect, results } from './rigged-matches.mjs'
import { game, practice, night } from './pillow-devices.mjs'

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const p = s.players[guest.seat]
  // Begin after the guest's mesh reaches the spawn. Cross the rug in
  // real time, with delayed and dropped messages in both directions.
  await guest.page.waitForFunction(() => {
    const pos = trio.position()
    const me = trio.state.players.find((p) => p.id === trio.id)
    return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
  })
  await reconnect(ctx, s.round, { x: p.x > 0 ? -1 : 1, z: 0 })
  const after = await guest.page.evaluate(() => trio.state)
  assert.equal(after.players[guest.seat].id, p.id)
  assert.equal(after.players[guest.seat].score, p.score)
  assert.equal(after.players[guest.seat].stat, p.stat)
  assert.ok(after.data.crew[p.id] && after.data.ticks > s.data.ticks)
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  // Leave CPU for RTC heartbeats on machines sharing one software GPU.
  // Only throttle drawing during clock bursts, never the lag trace.
  const browser = async (...args) => {
    const page = await launch(...args)
    if (n > 1)
      await page.evaluate(() => {
        const frame = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (draw) =>
          frame((time) =>
            sessionStorage.roomLag
              ? draw(time)
              : setTimeout(() => draw(performance.now()), 230),
          )
      })
    return page
  }
  const { ctx, roster } = await join(browser, n, game)
  const { pages, people } = ctx
  let s = await practice(ctx)
  const arenas = new Set(),
    twists = new Set()
  const hits = people.map(() => 0)
  let ticks = 0
  for (let round = 1; round <= 9; round++) {
    assert.equal(s.round, round)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    if (round === 5 && n > 1) await reload(ctx, s)
    const end = await night(ctx, s)
    const scores = end.players.map((p) => p.score)
    ticks += end.data.ticks
    for (const a of people) hits[a.seat] += end.data.crew[a.id].hits
    const totals = await Promise.all(
      pages.map((page) =>
        page.evaluate(() =>
          trio.state.players.map((p) => [p.id, p.score, p.stat, p.bot]),
        ),
      ),
    )
    for (const summary of totals)
      assert.deepEqual(
        summary,
        roster.map((id, i) => [id, scores[i], end.players[i].stat, i >= n]),
      )
    console.log(
      'Night',
      round,
      Math.round(end.data.ticks / 30) + 's',
      end.news,
      'scores',
      scores,
    )
    s = round === 9 ? end : await choose(ctx, end)
  }
  console.log(
    'Seconds',
    Math.round(ticks / 30),
    'hits per human',
    hits,
    'knockouts',
    s.players.map((p) => p.stat),
    'twists',
    [...twists],
  )
  assert.equal(arenas.size, 3)
  if (n > 1) {
    assert.equal(twists.size, 6)
    assert.ok(hits.every((count) => count > 0))
    assert.ok(
      s.players.some((p) => p.stat > 0),
      'Scored a knockout',
    )
  }
  await results(ctx, s, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
