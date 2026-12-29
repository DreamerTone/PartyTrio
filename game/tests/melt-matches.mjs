// node tests/melt-matches.mjs [1|2|3]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, reconnect } from './rigged-matches.mjs'
import { press } from './act-devices.mjs'
import { game, escort, stops } from './melt-devices.mjs'

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const p = s.players[guest.seat]
  const role = s.data.crew[guest.id]
  // Let the rendered player settle after the last clock burst. The shared
  // reconnect helper records mesh motion at normal speed under loss and lag.
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
    },
    null,
    wait,
  )
  await reconnect(ctx, s.round)
  const restored = await guest.page.evaluate(() => trio.state)
  const after = restored.players[guest.seat]
  assert.equal(after.id, p.id)
  assert.equal(after.rounds, p.rounds)
  assert.ok(after.stat >= p.stat)
  const helper = restored.data.crew[p.id]
  assert.equal(helper.role, role.role)
  assert.equal(helper.upgrade, role.upgrade)
  assert.ok(restored.data.ticks > s.data.ticks)
  const jump = await press(ctx, [guest], 'jump', 6)
  assert.ok(jump.players[guest.seat].y > 0, 'Guest regained control')
}

// Co-op allows every person to vote. Alternate both choices in each pair
// of twists so the full nine-stop trip exercises all six.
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
    (v) => trio.state.players.every((p) => p.bot || p.vote === v),
    String(choice),
    wait,
  )
  await ctx.step(330)
  const next = await ctx.sync('play', s.round + 1)
  assert.equal(next.twist, s.options[choice])
  return next
}

async function results(ctx, s, roster) {
  const { pages } = ctx
  const won = s.data.saved >= 5 && s.data.won
  assert.equal(s.winner, won ? 'team' : '')
  const tables = await Promise.all(
    pages.map((page) =>
      page.evaluate(() => ({
        title: document.querySelector('.pt-end h2').innerText,
        reason: document.querySelector('.pt-reason').innerText,
        facts: [...document.querySelectorAll('.pt-score-row span')].map(
          (el) => el.innerText,
        ),
        totals: [...document.querySelectorAll('.pt-score-row b')].map((el) =>
          parseInt(el.innerText, 10),
        ),
      })),
    ),
  )
  for (const table of tables) assert.deepEqual(table, tables[0])
  assert.equal(tables[0].title, won ? 'Team victory!' : 'So close!')
  assert.deepEqual(
    tables[0].totals,
    roster.map(() => s.data.saved),
  )
  assert.ok(tables[0].reason)
  assert.deepEqual(
    tables[0].facts,
    s.players.map(({ stat }) =>
      stat
        ? stat + (stat === 1 ? ' heat critter popped' : ' heat critters popped')
        : 'Kept a cool head',
    ),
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
  console.log(game, n, 'human(s)')
  // Leave CPU for RTC between snapshots, including on the reloaded guest.
  // The lag trace stays on the harness's ordinary frame schedule.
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
  let s = await escort(ctx, await ctx.now())
  const arenas = new Set(),
    routes = new Set(),
    upgrades = new Set(),
    twists = new Set()
  let saved = 0,
    combos = 0,
    ticks = 0
  for (let round = 1; round <= stops; round++) {
    assert.equal(s.round, round)
    assert.equal(s.players.filter((p) => !p.bot).length, n)
    assert.equal(s.data.saved, saved)
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    const lag = n > 1 && round === 5 ? reload : undefined
    const end = await escort(ctx, s, undefined, lag)
    const d = end.data
    if (d.won) saved++
    combos += d.combos
    ticks += d.ticks
    assert.equal(d.saved, saved)
    if (round >= 2) {
      routes.add(d.route)
      for (const a of ctx.people) upgrades.add(d.crew[a.id].upgrade)
    }
    const peers = await Promise.all(
      ctx.pages.map((page) =>
        page.evaluate(() =>
          trio.state.players.map((p) => [p.id, p.rounds, p.stat, p.bot]),
        ),
      ),
    )
    for (const rows of peers)
      assert.deepEqual(
        rows,
        roster.map((id, i) => [id, saved, end.players[i].stat, i >= n]),
      )
    s = round === stops ? end : await vote(ctx, end)
  }
  console.log(
    'Stop time',
    Math.round(ticks / 30) + 's',
    'tubs',
    saved,
    'combos',
    combos,
    'twists',
    [...twists],
    'routes',
    [...routes],
    'upgrades',
    [...upgrades],
  )
  assert.ok(saved > 0 && combos > 0)
  assert.equal(arenas.size, 3)
  assert.equal(twists.size, 6)
  assert.equal(routes.size, 2)
  assert.deepEqual(upgrades, new Set([0, 1]))
  await results(ctx, s, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
      await match(launch, n)
  })
