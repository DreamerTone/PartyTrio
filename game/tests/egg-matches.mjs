// node tests/egg-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { join, choose, reconnect, results } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, flights, practice, cross, finish } from './egg-devices.mjs'

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const p = s.players[guest.seat]
  // Wait for the guest's mesh to settle on the gold island, then run
  // home over the bridge at normal speed under latency and packet loss.
  await guest.page.waitForFunction(() => {
    const pos = trio.position()
    const me = trio.state.players.find((p) => p.id === trio.id)
    return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
  })
  const { angle } = s.data.homes[guest.seat]
  await reconnect(ctx, s.round, { x: Math.sin(angle), z: Math.cos(angle) })
  const after = await guest.page.evaluate(() => trio.state)
  assert.equal(after.players[guest.seat].id, p.id)
  assert.equal(after.players[guest.seat].score, p.score)
  assert.equal(after.players[guest.seat].stat, p.stat)
  assert.equal(after.data.crew[p.id].blocks, s.data.crew[p.id].blocks)
  assert.ok(after.data.ticks > s.data.ticks)
  const jump = await press(ctx, [guest], 'jump', 6)
  assert.ok(jump.data.crew[p.id].jump && jump.players[guest.seat].y > 0)
}

// Run through the middle and out along another player's bridge. Rotate
// raiders every three flights so each seat tries all three arenas.
async function raid(ctx, s) {
  const { people } = ctx
  const atHub = people.filter((a) => {
    const p = s.players[a.seat]
    return Math.hypot(p.x, p.z) < 4 && !s.data.crew[a.id].out
  })
  if (!atHub.length) return
  const runner = atHub[Math.floor((s.round - 1) / 3) % atHub.length]
  // Wait for gold to regrow before the second crossing.
  if (s.data.ticks < 205) s = await ctx.step(205 - s.data.ticks)
  // Step out of the lane to let the runner past. Two players running
  // straight through each other get stuck fighting over the middle.
  await Promise.all(
    atHub.map((a) => {
      const p = s.players[a.seat]
      const { angle } = s.data.homes[a.seat]
      const goal =
        a === runner
          ? { x: 0, z: 0 }
          : { x: p.x + Math.cos(angle), z: p.z - Math.sin(angle) }
      return a.toward(p, goal)
    }),
  )
  await ctx.tick(11)
  await Promise.all(atHub.map((a) => a.stop()))
  s = await ctx.tick(3)
  if (s.data.crew[runner.id].gold >= 2)
    s = await press(ctx, [runner], 'action', 5)
  if (s.round === 1 && people.length > 1)
    assert.ok(s.data.crew[runner.id].gear, 'Raider equipped heavy hammer')
  const rival = s.data.homes[(runner.seat + 1) % s.players.length]
  await runner.toward(s.players[runner.seat], rival)
  s = await ctx.tick(82)
  await runner.stop()
  // Five heavy hits break a ten-point egg. Extra shells take a sixth.
  for (
    let n = 0;
    n < (s.twist === 4 ? 6 : 5) && s.phase === 'play' && !s.data.finished;
    n++
  )
    s = await press(ctx, [runner], 'special', 43)
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  // Leave CPU for RTC heartbeats during clock bursts. Keep the lag trace
  // on the shared harness's ordinary frame schedule.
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
  for (let round = 1; round <= flights; round++) {
    assert.equal(s.round, round)
    assert.equal(Math.round(s.time), 46)
    for (const p of s.players) assert.equal(s.data.crew[p.id].egg, 10)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    const arrival = await cross(ctx, s)
    if (round === 6 && n > 1) await reload(ctx, arrival)
    await raid(ctx, await ctx.now())
    const end = await finish(ctx, s)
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
      'Flight',
      round,
      Math.round(end.data.ticks / 30) + 's',
      end.news,
      'scores',
      scores,
    )
    s = round === flights ? end : await choose(ctx, end)
  }
  console.log(
    'Seconds',
    Math.round(ticks / 30),
    'hits per human',
    hits,
    'smashes',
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
      'Broke a rival egg',
    )
  }
  for (const p of s.players) {
    const row = ctx.host
      .locator('.pt-score-row')
      .filter({ hasText: p.profile.name })
    const fact = p.stat
      ? p.stat + (p.stat === 1 ? ' egg smashed' : ' eggs smashed')
      : 'Never cracked an egg'
    assert.equal(await row.locator('span').textContent(), fact)
  }
  await results(ctx, s, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
