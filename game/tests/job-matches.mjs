// node tests/job-matches.mjs [1|2|3]
// Add --patrol after 1 for a second solo route that keeps the rear gates open.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, reconnect } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, jobs, practice, heist, vote } from './job-devices.mjs'

async function reload(ctx, start) {
  // In job five the last seat is always a runner. Run along the clear
  // entrance hall while the real-time trace records the local mesh.
  const guest = ctx.people.at(-1)
  const before = start.players[guest.seat]
  assert.notEqual(guest.seat, start.data.op)
  const opened = await press(ctx, [ctx.people[start.data.op]], 'action', 4)
  assert.ok(opened.data.doors.find((d) => d.num === 2).open)
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
    },
    null,
    wait,
  )
  await reconnect(ctx, start.round, { x: 1, z: 0 })
  const restored = await guest.page.evaluate(() => trio.state)
  const after = restored.players[guest.seat]
  assert.equal(after.id, before.id)
  assert.ok(!after.bot && restored.time < opened.time)
  assert.equal(after.rounds, before.rounds)
  assert.equal(after.stat, before.stat)
  assert.equal(restored.data.op, start.data.op)
  const central = (s) => s.data.doors.find((d) => d.num === 2)
  const layout = (s) => s.data.doors.map(({ timer, ...gate }) => gate)
  assert.deepEqual(layout(restored), layout(opened))
  assert.ok(
    central(restored).timer > 0 &&
      central(restored).timer < central(opened).timer,
  )
  assert.deepEqual(restored.data.walls, opened.data.walls)
  assert.deepEqual(restored.data.loot, opened.data.loot)
  const jump = await press(ctx, [guest], 'jump', 6)
  assert.ok(jump.players[guest.seat].y > 0 && jump.data.crew[guest.seat].jumped)
  console.log('Guest jumped after reload', after.profile.name, {
    wins: after.rounds,
    points: after.stat,
    openDoors: restored.data.doors.filter((d) => d.open).map((d) => d.num),
  })
  await ctx.step(34)
  const returned = await ctx.walk([guest], start.data.exit, 1, 6.8)
  // Lock up after the lag trace. The operator can then give the runner
  // the full ten seconds to clear both rows of doors.
  if (!central(returned).open) return returned
  const locked = await press(ctx, [ctx.people[start.data.op]], 'action', 4)
  assert.ok(!central(locked).open)
  return locked
}

async function compare(ctx, end, roster, wins) {
  const expected = roster.map((id, i) => [
    id,
    wins,
    end.players[i].stat,
    i >= ctx.people.length,
  ])
  const peers = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => ({
        rows: trio.state.players.map((p) => [p.id, p.rounds, p.stat, p.bot]),
        job: trio.state.data,
        winner: trio.state.winner,
      })),
    ),
  )
  for (const peer of peers) {
    assert.deepEqual(peer.rows, expected)
    assert.equal(peer.winner, end.winner)
    assert.equal(peer.job.op, end.data.op)
    assert.equal(peer.job.summary, end.data.summary)
    assert.equal(peer.job.bank, end.data.bank)
    assert.equal(peer.job.best, end.data.best)
    assert.deepEqual(peer.job.loot, end.data.loot)
    assert.deepEqual(peer.job.doors, end.data.doors)
  }
}

async function results(ctx, end, roster, wins) {
  const { pages } = ctx
  const won = wins >= 5
  assert.equal(end.winner, won ? 'team' : '')
  const tables = await Promise.all(
    pages.map((page) =>
      page.evaluate(() => ({
        title: document.querySelector('.pt-end h2').innerText,
        reason: document.querySelector('.pt-reason').innerText,
        reward: document.querySelector('.pt-reward').innerText,
        rows: [...document.querySelectorAll('.pt-score-row')].map((row) => ({
          name: row.querySelector('strong').textContent,
          fact: row.querySelector('span').textContent,
          wins: parseInt(row.querySelector('b').textContent, 10),
          winner: row.classList.contains('pt-winner'),
        })),
      })),
    ),
  )
  for (const table of tables) assert.deepEqual(table, tables[0])
  const { title, reason, rows, reward } = tables[0]
  assert.equal(title, won ? 'Team victory!' : 'So close!')
  assert.ok(reason.includes(wins + ' / ' + jobs + ' jobs'), reason)
  assert.ok(
    reward.includes(end.data.best >= 4 ? '+2 parts' : '+1 part'),
    reward,
  )
  assert.deepEqual(
    rows,
    end.players.map((p) => ({
      name: p.profile.name + (p.bot ? ' · Bot' : ''),
      fact: p.stat + (p.stat === 1 ? ' loot point' : ' loot points'),
      wins,
      winner: won,
    })),
  )
  await Promise.all(pages.map((page) => page.keyboard.press('q')))
  await ctx.tick()
  const board = await ctx.sync('board', 0)
  assert.deepEqual(
    board.players.map((p) => p.id),
    roster,
  )
  for (const p of board.players) assert.equal(p.wins, Number(won))
  await ctx.manual(false)
  console.log('Returned to Boardwalk', pages.length, 'human(s)', tables[0])
  await Promise.all(pages.map((page) => page.context().browser().close()))
}

async function match(launch, n) {
  // Leave CPU time for PeerJS between SwiftShader frames, except while
  // tracing movement under real-time lag and loss.
  const browser = async (...args) => {
    const page = await launch(...args)
    if (n > 1) {
      const throttle = () => {
        const frame = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (draw) =>
          frame((time) =>
            sessionStorage.roomLag
              ? draw(time)
              : setTimeout(() => draw(performance.now()), 230),
          )
      }
      await page.addInitScript(throttle)
      await page.evaluate(throttle)
    }
    return page
  }
  const { ctx, roster } = await join(browser, n, game)
  console.log('Walked into', game, n, 'human(s)', roster.length - n, 'bot(s)')
  let s = await practice(ctx)
  const arenas = new Set(),
    twists = new Set()
  const pickups = ctx.people.map(() => 0)
  let wins = 0,
    best = 0
  for (let round = 1; round <= jobs; round++) {
    assert.equal(s.round, round)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    assert.equal(s.data.op, (round - 1) % roster.length)
    assert.equal(s.data.bank, 0)
    assert.equal(s.data.best, best)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    if (round === 5 && n > 1) s = await reload(ctx, s)
    const end = await heist(ctx, s)
    best = Math.max(best, end.data.bank)
    assert.equal(end.data.best, best)
    if (end.data.bank >= end.data.quota) wins++
    await compare(ctx, end, roster, wins)
    for (const { seat } of ctx.people)
      if (seat !== s.data.op) pickups[seat] += end.data.crew[seat].grabs
    s = round === jobs ? end : await vote(ctx, end)
  }
  console.log(
    'Team wins',
    wins,
    'pickups per human',
    pickups,
    'twists',
    [...twists],
    'arenas',
    [...arenas],
  )
  assert.equal(arenas.size, 3)
  assert.equal(twists.size, 6)
  assert.ok(wins > 0 && pickups.every((n) => n > 0))
  await results(ctx, s, roster, wins)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
