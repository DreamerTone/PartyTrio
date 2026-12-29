// node tests/deep-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, reconnect } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, digs, dig } from './deep-devices.mjs'

async function reload(ctx, s) {
  const host = ctx.people[0],
    guest = ctx.people.at(-1)
  const before = s.players[guest.seat]
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && Math.hypot(pos.x - me.x, pos.y - me.y) < 0.5
    },
    null,
    wait,
  )
  // While the guest runs right on the surface, the host sinks a shaft on
  // the left. The reloaded guest should see that shaft in the same round.
  await host.button('action', true)
  await reconnect(ctx, s.round, { x: 1, z: 0 })
  await host.button('action', false)
  const restored = await guest.page.evaluate(() => trio.state)
  const p = restored.players[guest.seat]
  assert.equal(p.id, before.id)
  assert.ok(!p.bot && restored.time < s.time)
  assert.equal(p.rounds, before.rounds)
  assert.equal(p.score, before.score)
  assert.ok(p.stat >= before.stat)
  assert.ok(restored.data.miners[0].dug > 0)
  const cells = restored.data.cells
  const cleared = cells.filter((tile, i) => !tile && s.data.cells[i]).length
  assert.ok(cleared > 0)
  // Finish the run at the right wall and jump with the reloaded gamepad.
  await guest.steer(1, 0)
  const wall = await ctx.tick(70)
  await guest.stop()
  const jump = await press(ctx, [guest], 'jump', 6)
  assert.ok(
    jump.data.miners[guest.seat].jumped &&
      jump.players[guest.seat].y > wall.players[guest.seat].y,
  )
  console.log('Guest jumped after reload', p.profile.name, {
    wins: p.rounds,
    gold: p.score,
    blocks: p.stat,
    shaft: cleared,
  })
  await ctx.step(40)
}

// Alternate sides of the ballot. Every human votes, and all six twists
// should reach the mine at least once over the eight ballots.
async function vote(ctx, s) {
  const choice = s.round % 2
  await Promise.all(
    ctx.pages.map(async (page) => {
      assert.equal(await page.locator('.pt-twist:enabled').count(), 2)
      await page.keyboard.press(choice ? 'q' : 'e')
    }),
  )
  await ctx.tick(4)
  await ctx.host.waitForFunction(
    (choice) => trio.state.players.every((p) => p.bot || p.vote === choice),
    String(choice),
    wait,
  )
  await ctx.step(330)
  const next = await ctx.sync('play', s.round + 1)
  assert.equal(next.twist, s.options[choice])
  for (const [i, p] of next.players.entries()) {
    assert.equal(p.score, s.players[i].score, 'Kept personal gold')
    assert.equal(p.stat, s.players[i].stat, 'Kept blocks dug')
  }
  return next
}

async function compare(ctx, end, roster) {
  const expected = roster.map((id, i) => {
    const { score, stat, rounds } = end.players[i]
    return [id, score, stat, rounds, i >= ctx.people.length]
  })
  const peers = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => ({
        rows: trio.state.players.map((p) => [
          p.id,
          p.score,
          p.stat,
          p.rounds,
          p.bot,
        ]),
        bank: trio.state.data.bank,
        recap: trio.state.data.summary,
        cells: trio.state.data.cells,
      })),
    ),
  )
  for (const peer of peers) {
    assert.deepEqual(peer.rows, expected)
    assert.equal(peer.bank, end.data.bank)
    assert.equal(peer.recap, end.data.summary)
    assert.deepEqual(peer.cells, end.data.cells)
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
  const { title, reason, rows } = tables[0]
  assert.equal(title, won ? 'Team victory!' : 'So close!')
  assert.ok(reason.includes(wins + ' / ' + digs + ' digs'), reason)
  assert.deepEqual(
    rows,
    end.players.map((p) => ({
      name: p.profile.name + (p.bot ? ' · Bot' : ''),
      fact:
        p.score + ' gold · ' + p.stat + (p.stat === 1 ? ' block' : ' blocks'),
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
  await ctx.manual(false)
  console.log('Returned to Boardwalk', pages.length, 'human(s)', tables[0])
  await Promise.all(pages.map((page) => page.context().browser().close()))
}

async function match(launch, n) {
  // Leave CPU time for PeerJS when SwiftShader shares the machine. Drop
  // the extra frame delay during the real-time lag trace.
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
  let s = await dig(ctx, await ctx.now())
  const arenas = new Set(),
    twists = new Set()
  const escaped = ctx.people.map(() => 0)
  let wins = 0
  for (let round = 1; round <= digs; round++) {
    assert.equal(s.round, round)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    assert.equal(s.data.bank, 0)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    if (round === 5 && n > 1) await reload(ctx, s)
    const end = await dig(ctx, s)
    await compare(ctx, end, roster)
    const { bank, quota, miners } = end.data
    if (bank >= quota && miners.some((m) => m.safe)) wins++
    for (const p of end.players) assert.equal(p.rounds, wins)
    for (const a of ctx.people) if (miners[a.seat].safe) escaped[a.seat]++
    s = round === digs ? end : await vote(ctx, end)
  }
  console.log(
    'Team wins',
    wins,
    'escapes per human',
    escaped,
    'twists',
    [...twists],
    'arenas',
    [...arenas],
  )
  assert.equal(arenas.size, 3)
  assert.equal(twists.size, 6)
  assert.ok(wins > 0 && escaped.every((count) => count > 0))
  await results(ctx, s, roster, wins)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
