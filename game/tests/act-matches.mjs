// node tests/act-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { join, choose, reconnect, results } from './rigged-matches.mjs'
import { game, practice, party } from './act-devices.mjs'

async function reload(ctx, start) {
  const a = ctx.people.at(-1)
  const p = start.players[a.seat]
  // Start from the actual round-five spawn mesh. The shared test then
  // drives the guest in real time with 150 ms delay and packet loss,
  // measures the visible path and reloads while still under impairment.
  await a.page.waitForFunction(() => {
    const pos = trio.position()
    const me = trio.state.players.find((p) => p.id === trio.id)
    return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
  })
  await reconnect(ctx, start.round, { x: p.x > 0 ? -1 : 1, z: 0 })
  const current = await a.page.evaluate(() => trio.state)
  assert.equal(current.players[a.seat].id, p.id)
  assert.equal(current.players[a.seat].score, p.score)
  assert.deepEqual(current.data.crew[p.id].jobs, start.data.crew[p.id].jobs)
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  const { ctx, roster } = await join(launch, n, game)
  const { pages, people } = ctx
  let s = await practice(ctx)
  const arenas = new Set(),
    twists = new Set()
  const errands = people.map(() => 0)
  let hits = 0,
    ticks = 0
  for (let round = 1; round <= 10; round++) {
    assert.equal(s.round, round)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    if (n > 1 && round === 5) await reload(ctx, s)
    const end = await party(ctx)
    const scores = end.players.map((p) => p.score)
    const records = end.players.map((p) => end.data.crew[p.id])
    const caught = records.filter((c) => c.out).length
    ticks += end.data.ticks
    assert.equal(
      caught,
      records.reduce((t, c) => t + c.hits, 0),
    )
    hits += caught
    for (const a of people) errands[a.seat] += records[a.seat].done.length
    const peers = await Promise.all(
      pages.map((page) =>
        page.evaluate(() => trio.state.players.map((p) => [p.id, p.score])),
      ),
    )
    for (const peer of peers)
      assert.deepEqual(
        peer,
        roster.map((id, i) => [id, scores[i]]),
      )
    console.log(
      'Party',
      round,
      Math.round(end.data.ticks / 30) + 's',
      'errands',
      records.map((c) => c.done.length),
      'caught',
      caught,
      'scores',
      scores,
    )
    s = round === 10 ? end : await choose(ctx, end)
  }
  console.log(
    'Active party seconds',
    Math.round(ticks / 30),
    'errands per human',
    errands,
    'rivals caught',
    hits,
    'twists',
    [...twists],
  )
  assert.equal(arenas.size, 3)
  assert.ok(errands.every((v) => v >= 10))
  assert.ok(hits > 0)
  if (n > 1) assert.equal(twists.size, 6)
  await results(ctx, s, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
