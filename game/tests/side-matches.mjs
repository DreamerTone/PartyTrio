// node tests/side-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, choose, reconnect, results } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, trade, shifts, speed } from './side-devices.mjs'

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const n = guest.seat
  const p = s.players[n]
  const original = s.data.stands[n]
  const aisle = { x: original.x, z: 8.5 }
  // Travel along the clear strip behind the stands. Running directly
  // across from spawn would stop at the first solid help sign.
  await ctx.walk([guest], aisle, 0.63, speed(s))
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && me.z > 7.6 && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
    },
    null,
    wait,
  )
  // Markets rotate which stand is at each end. Use the long direction.
  await reconnect(ctx, s.round, { x: original.x > 0 ? -1 : 1, z: 0 })
  const restored = await guest.page.evaluate(() => trio.state)
  const after = restored.players[n]
  const shop = restored.data.stands[n]
  assert.equal(after.id, p.id)
  assert.ok(!after.bot && restored.time < s.time)
  assert.ok(after.stat >= p.stat)
  assert.equal(shop.start, original.start)
  assert.equal(shop.x, original.x)
  assert.equal(shop.helper, original.helper)
  assert.equal(shop.trays, original.trays)
  const jumped = await press(ctx, [guest], 'jump', 6)
  assert.ok(jumped.data.stands[n].jumped && jumped.players[n].y > 0)
  console.log(
    'Guest retained stand, sales and upgrades, then jumped on the host',
    after.profile.name,
    shop.start,
    after.stat,
    shop.helper,
    shop.trays,
  )
  await ctx.step(25)
  await ctx.walk([guest], aisle, 0.66, speed(s))
  await ctx.walk([guest], { x: original.x, z: 6 }, 0.72, speed(s))
}

async function compare(ctx, end, roster) {
  const expected = roster.map((id, i) => [
    id,
    end.players[i].score,
    end.players[i].stat,
    i >= ctx.people.length,
  ])
  const peers = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => ({
        rows: trio.state.players.map((p) => [p.id, p.score, p.stat, p.bot]),
        summary: trio.state.data.summary,
      })),
    ),
  )
  for (const peer of peers) {
    assert.deepEqual(peer.rows, expected)
    assert.equal(peer.summary, end.data.summary)
  }
  console.log(
    'Cash, sales, bot seats and recap matched on',
    peers.length,
    'browser(s)',
  )
}

async function facts(ctx, end) {
  const [top, second] = end.players.map((p) => p.score).sort((a, b) => b - a)
  const reason =
    'Sunset • $' +
    top +
    ' after costs • ' +
    (top === second ? 'Tied at the top' : '$' + (top - second) + ' ahead')
  const expected = [...end.players]
    .sort(
      (p, q) =>
        q.score - p.score ||
        Number(q.id === end.winner) - Number(p.id === end.winner),
    )
    .map((p) => ({
      name: p.profile.name + (p.bot ? ' · Bot' : ''),
      cash: p.score + (p.score === 1 ? ' dollar' : ' dollars'),
      fact: p.stat
        ? p.stat + (p.stat === 1 ? ' snack sold' : ' snacks sold')
        : 'Ate the samples',
      won: p.id === end.winner,
    }))
  for (const page of ctx.pages) {
    assert.equal(await page.locator('.pt-reason').textContent(), reason)
    const rows = await page.locator('.pt-score-row').evaluateAll((rows) =>
      rows.map((row) => ({
        name: row.querySelector('strong').textContent,
        cash: row.querySelector('b').textContent,
        fact: row.querySelector('span').textContent,
        won: row.classList.contains('pt-winner'),
      })),
    )
    assert.deepEqual(rows, expected)
  }
  console.log(
    'Verified final ranking, winner and facts on every screen',
    reason,
    expected,
  )
}

async function match(launch, n) {
  console.log(game, n, 'human(s)')
  // Leave CPU time for PeerJS when the three SwiftShader processes share
  // a machine. Record the lag trace on the ordinary harness frame schedule.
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
  console.log(
    'Walked in from the Boardwalk',
    ctx.people.length,
    'human(s)',
    roster.length - n,
    'bot(s)',
  )
  let s = await trade(ctx, await ctx.now())
  const arenas = new Set(),
    twists = new Set(),
    tricks = new Set()
  const sales = ctx.people.map(() => 0)
  for (let round = 1; round <= shifts; round++) {
    assert.equal(s.round, round)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    assert.equal(s.data.arena, Math.floor((round - 1) / 3))
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    for (const [i, shop] of s.data.stands.entries()) {
      assert.equal(shop.start, s.players[i].score)
      assert.deepEqual(shop.stock, [0, 0])
      assert.equal(shop.price, 3)
    }
    if (n > 1 && round === 5) await reload(ctx, s)
    const end = await trade(ctx, s)
    for (const a of ctx.people) {
      const shop = end.data.stands[a.seat]
      if (shop.used) tricks.add(end.data.arena)
      sales[a.seat] += end.players[a.seat].stat - s.players[a.seat].stat
    }
    await compare(ctx, end, roster)
    if (round === shifts) s = end
    else {
      const low = end.players.reduce((a, b) => (a.score <= b.score ? a : b))
      s = await choose(ctx, end)
      console.log(
        'Last place picked',
        low.profile.name,
        'options',
        end.options,
        'twist',
        s.twist,
      )
      assert.ok(end.options.includes(s.twist))
      for (const [i, shop] of s.data.stands.entries()) {
        const old = end.data.stands[i]
        assert.equal(shop.helper, old.helper)
        assert.equal(shop.trays, old.trays)
        assert.equal(s.players[i].stat, end.players[i].stat)
      }
    }
  }
  assert.equal(arenas.size, 3)
  assert.ok(sales.every((count) => count > 0))
  for (const a of ctx.people)
    assert.equal(sales[a.seat], s.players[a.seat].stat)
  if (n > 1) {
    assert.equal(twists.size, 6)
    assert.equal(tricks.size, 3)
    for (const shop of s.data.stands) assert.ok(shop.helper && shop.trays)
  }
  console.log(
    'Human sales',
    sales,
    'twists',
    [...twists],
    'arenas',
    [...arenas],
    'sabotage in',
    [...tricks],
    'upgrades',
    s.data.stands.map((shop) => [shop.helper, shop.trays]),
  )
  await facts(ctx, s)
  await results(ctx, s, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
