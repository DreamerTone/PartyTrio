// node tests/spin-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, reconnect } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, practice, gate } from './spin-devices.mjs'

// Run only in the Vite worker served to this test. Record one stretch from
// a copy of the live starting positions. The real worker still runs every
// tick, and only seats with a live controller receive the recorded inputs.
// Ballots, the lag trace and controls before and after reload use no tape.
function inputTape() {
  let tape = [],
    first = 0,
    delivered = 0
  return {
    async record() {
      const { rules } = await loaders['../games/spin-cycle/rules.ts']()
      const copy = structuredClone(world)
      first = copy.frame
      tape = []
      delivered = 0
      while (copy.phase === 'play' && tape.length < 5 * 60 * 30) {
        const inputs = {}
        copy.players.forEach((p, i) => {
          if (!p.bot) inputs[p.id] = rules.bot(copy, p, i)
        })
        tape.push(inputs)
        tick(copy, inputs)
      }
      return { frames: tape.length, phase: copy.phase, beat: copy.data.beat }
    },
    feed(inputs) {
      const samples = tape[world.frame - first]
      if (!manual || !samples || world.phase !== 'play') return
      for (const id in inputs) {
        if (samples[id]) {
          inputs[id] = samples[id]
          delivered++
        }
      }
    },
    count: () => delivered,
  }
}

async function recordControls(route) {
  const response = await route.fetch()
  const source = await response.text()
  const call = 'tick(world, inputs)'
  assert.ok(source.includes(call), 'Expected Vite simulation loop')
  const body = [
    source.replace(call, 'self.spinTape.feed(inputs); ' + call),
    'self.spinTape = (' + inputTape.toString() + ')()',
  ].join('\n')
  await route.fulfill({ response, body })
}

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const before = s.players[guest.seat]
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
    },
    null,
    wait,
  )
  // Use part of the stick to stay on the flat section before the first rib.
  await reconnect(ctx, s.round, { x: 0, z: -0.4 })
  const after = await guest.page.evaluate(() => trio.state)
  const p = after.players[guest.seat]
  assert.equal(p.id, before.id)
  assert.equal(p.bot, false)
  assert.equal(p.rounds, before.rounds)
  assert.equal(p.stat, before.stat)
  assert.equal(after.data.chapter, s.data.chapter)
  assert.equal(after.data.beat, s.data.beat)
  assert.deepEqual(after.data.roles, s.data.roles)
  assert.equal(after.twist, s.twist)
  assert.ok(after.data.elapsed > s.data.elapsed)
  await ctx.tick(40)
  const jump = await press(ctx, [guest], 'jump', 6)
  assert.ok(jump.players[guest.seat].y > 0, 'Restored guest jumped')
  assert.ok(jump.data.riders[guest.seat].jumped)
  console.log(
    'Restored',
    p.profile.name,
    'and jumped with role',
    s.data.roles[guest.seat],
  )
}

async function vote(ctx, end) {
  const choice = end.round % 2
  // The trio deliberately splits its vote to check the majority decision.
  const votes = ctx.pages.map((_, i) => (i === 2 ? 1 - choice : choice))
  await Promise.all(
    ctx.pages.map(async (page, i) => {
      assert.equal(await page.locator('.pt-twist:enabled').count(), 2)
      await page.keyboard.press(votes[i] ? 'q' : 'e')
    }),
  )
  await ctx.tick(4)
  await ctx.host.waitForFunction(
    (votes) => votes.every((v, i) => trio.state.players[i].vote === String(v)),
    votes,
    wait,
  )
  await ctx.step(330)
  const next = await ctx.sync('play', end.round + 1)
  assert.equal(next.twist, end.options[choice])
  assert.deepEqual(
    next.data.roles,
    end.data.roles.map((r) => (r + 1) % end.players.length),
  )
  return next
}

async function stretch(ctx, worker, start, roster) {
  const n = ctx.people.length
  const { round } = start
  const phase = round === 24 ? 'results' : 'twist'
  assert.equal(start.data.chapter, Math.floor((round - 1) / 6))
  assert.equal(start.data.beat, 0)
  assert.deepEqual(
    [...start.data.roles].sort(),
    roster.map((_, i) => i),
  )
  if (round === 1) await gate(ctx, start)
  if (round === 2 && n > 1) await reload(ctx, start)

  const plan = await worker.evaluate(() => self.spinTape.record())
  assert.equal(plan.phase, phase, JSON.stringify({ round, plan }))
  // Show the ongoing run over PeerJS as well as its start and finish.
  const halfway = await ctx.step(Math.floor(plan.frames / 2))
  assert.ok(halfway.data.beat > 0 && halfway.data.beat < 9)
  await Promise.all(
    ctx.pages.map((page) =>
      page.waitForFunction(
        (beat) => trio.state.data.beat >= beat && trio.state.phase === 'play',
        halfway.data.beat,
        wait,
      ),
    ),
  )
  await ctx.step(Math.ceil(plan.frames / 2) + 2)
  const end = await ctx.sync(phase, round)
  assert.equal(
    await worker.evaluate(() => self.spinTape.count()),
    plan.frames * n,
  )
  assert.equal(end.winner, 'team')
  assert.ok(end.players.every((p) => p.score === 10 && p.stat === 10 * round))
  assert.ok(end.data.pads.every((pad) => pad.on))
  assert.ok(end.data.riders.every((r) => r.arrived))
  const snapshots = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => {
        const { data, players, winner, options } = trio.state
        const save = JSON.parse(localStorage.getItem('trio:spin:v1'))
        return {
          next: save.next,
          completed: save.completed,
          records: save.records.filter((t) => t > 0).length,
          winner,
          options,
          chapter: data.chapter,
          beat: data.beat,
          roles: data.roles,
          rows: players.map((p) => [p.id, p.bot, p.rounds, p.stat]),
        }
      }),
    ),
  )
  for (const peer of snapshots) assert.deepEqual(peer, snapshots[0])
  assert.equal(snapshots[0].next, Math.min(24, round + 1))
  assert.equal(snapshots[0].completed, round === 24)
  assert.equal(snapshots[0].records, round)
  assert.deepEqual(
    snapshots[0].rows,
    roster.map((id, i) => [id, i >= n, round, end.players[i].stat]),
  )
  console.log(
    'Stretch',
    round,
    'seconds',
    Math.round(end.data.elapsed),
    'roles',
    end.data.roles,
    'frames replayed',
    plan.frames,
  )
  return end
}

async function results(ctx, roster) {
  const tables = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => ({
        title: document.querySelector('.pt-end h2').innerText,
        reason: document.querySelector('.pt-reason').innerText,
        reward: document.querySelector('.pt-reward').innerText,
        rows: [...document.querySelectorAll('.pt-score-row.pt-winner')].map(
          (row) => ({
            name: row.querySelector('strong').innerText,
            fact: row.querySelector('span').innerText,
            points: row.querySelector('b').innerText,
          }),
        ),
      })),
    ),
  )
  for (const table of tables) assert.deepEqual(table, tables[0])
  const { title, reason, reward, rows } = tables[0]
  assert.equal(title, 'Team victory!')
  assert.equal(reason, 'All four chapters • Everyone made it out!')
  assert.match(reward, /\+1 part/)
  const { players } = await ctx.now()
  assert.deepEqual(
    rows.map((row) => row.name),
    players.map((p) => p.profile.name + (p.bot ? ' · Bot' : '')),
  )
  for (const row of rows) {
    assert.ok(row.fact)
    assert.equal(row.points, '24 legs')
  }
  await Promise.all(ctx.pages.map((p) => p.keyboard.press('q')))
  await ctx.tick()
  const board = await ctx.sync('board', 0)
  assert.deepEqual(
    board.players.map((p) => p.id),
    roster,
  )
  assert.ok(board.players.every((p) => p.wins === 1))
  await ctx.manual(false)
  console.log('Returned to Boardwalk', ctx.people.length, 'human(s)', tables[0])
  await Promise.all(ctx.pages.map((p) => p.context().browser().close()))
}

async function match(launch, n) {
  let host = true
  const browser = async (...args) => {
    const page = await launch(...args)
    if (host) {
      await page
        .context()
        .route(/\/src\/kit\/worker\.ts(?:\?|$)/, recordControls)
      host = false
    }
    if (n > 1) {
      // Leave time for PeerJS when three software renderers share a CPU.
      const throttle = () => {
        const frame = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (draw) =>
          frame((time) =>
            sessionStorage.roomLag
              ? draw(time)
              : setTimeout(() => draw(performance.now()), 390),
          )
      }
      await page.addInitScript(throttle)
      await page.evaluate(throttle)
    }
    return page
  }
  const { ctx, roster } = await join(browser, n, game)
  const worker = ctx.host
    .workers()
    .find((w) => w.url().includes('/kit/worker.ts'))
  assert.ok(worker, 'Simulation worker')
  console.log('Walked into', game, n, 'human(s)', roster.length - n, 'bot(s)')
  let s = await practice(ctx)
  const twists = new Set()
  let seconds = 0
  for (let round = 1; round <= 24; round++) {
    assert.equal(s.round, round)
    if (s.twist >= 0) twists.add(s.twist)
    const end = await stretch(ctx, worker, s, roster)
    seconds += end.data.elapsed
    if (round < 24) s = await vote(ctx, end)
  }
  assert.equal(twists.size, 6)
  console.log('Four chapters', Math.round(seconds), 'seconds, twists', [
    ...twists,
  ])
  await results(ctx, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    const size = process.argv[2]
    assert.ok(!size || ['1', '2', '3'].includes(size), 'Expected 1, 2 or 3')
    for (const n of size ? [Number(size)] : [1, 2, 3]) await match(launch, n)
  })
