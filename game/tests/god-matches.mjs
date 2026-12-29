// node tests/god-matches.mjs [1|2|3] [--free]
// Without a size, play all three races or test a majority vote in a trio.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { wait } from './rigged-devices.mjs'
import { join, choose, reconnect } from './rigged-matches.mjs'
import {
  game,
  home,
  practice,
  opening,
  season,
  seasons,
  shrine,
} from './god-devices.mjs'

async function reload(ctx, s) {
  const guest = ctx.people.at(-1)
  const i = guest.seat
  const before = s.players[i]
  assert.equal(before.x, (i * 60) / s.players.length)
  assert.equal(before.z, 0)
  await guest.page.waitForFunction(
    () => {
      const pos = trio.position()
      const me = trio.state.players.find((p) => p.id === trio.id)
      return pos && Math.hypot(pos.x - me.x, pos.z - me.z) < 0.5
    },
    null,
    wait,
  )
  // Record a straight equatorial flight. A partial stick keeps the guest
  // clear of the 60 -> 0 longitude seam even during slow software frames.
  await reconnect(ctx, s.round, { x: 0.55, z: 0 })
  const restored = await guest.page.evaluate(() => trio.state)
  const p = restored.players[i]
  assert.equal(p.id, before.id)
  assert.ok(
    !p.bot && restored.data.tick > s.data.tick && restored.time < s.time,
  )
  assert.equal(restored.data.tribes[i].home, s.data.tribes[i].home)
  assert.equal(p.rounds, before.rounds)
  assert.ok(p.stat >= before.stat)
  assert.equal(p.score, restored.data.tribes[i].pop)
  const returned = await home(ctx, [guest])
  assert.equal(returned.players[i].x, before.x)
  assert.equal(returned.players[i].z, 0)
  console.log(
    'Guest retained tribe and flew Home after reload',
    p.profile.name,
    {
      villagers: p.score,
      casts: p.stat,
      ticks: restored.data.tick,
    },
  )
  return returned
}

// During a ballot the planet is still. Compare its villages and terrain on
// every browser, independent of packet timing and omitted optional fields.
async function compare(ctx, end, roster) {
  const states = await Promise.all(
    ctx.pages.map((page) => page.evaluate(() => trio.state)),
  )
  function snapshot(s) {
    return {
      tick: s.data.tick,
      winner: s.winner,
      players: s.players.map((p) => [p.id, p.score, p.stat, p.rounds, p.bot]),
      tribes: s.data.tribes.map((t) => [
        t.home,
        t.pop,
        t.food,
        t.power,
        t.charge,
      ]),
      terrain: s.data.tiles.map((t) => [
        !!t.land,
        !!t.tree,
        !!t.bridge,
        t.house ?? -1,
        t.farm || 0,
        t.cow || 0,
        t.fire || 0,
        t.ice || 0,
        t.wet || 0,
      ]),
    }
  }
  const expected = snapshot(end)
  assert.deepEqual(
    end.players.map((p) => p.id),
    roster,
  )
  assert.deepEqual(
    end.players.map((p) => p.bot),
    roster.map((_, i) => i >= ctx.people.length),
  )
  for (const s of states) assert.deepEqual(snapshot(s), expected)
}

async function results(ctx, end, roster) {
  const free = end.data.free
  const tables = await Promise.all(
    ctx.pages.map((page) =>
      page.evaluate(() => ({
        title: document.querySelector('.pt-end h2').textContent,
        reason: document.querySelector('.pt-reason').textContent,
        reward: !!document.querySelector('.pt-reward'),
        rows: [...document.querySelectorAll('.pt-score-row')].map((el) => ({
          name: el.querySelector('strong').textContent,
          winner: el.classList.contains('pt-winner'),
          fact: el.querySelector('span').textContent,
          points: el.querySelector('b')?.textContent ?? null,
        })),
      })),
    ),
  )
  const table = tables[0]
  for (const result of tables) assert.deepEqual(result, table)
  assert.equal(table.reward, !free)
  const sorted = [...end.players]
  if (free) {
    assert.equal(end.winner, '')
    assert.equal(table.title, 'Daydream over')
  } else {
    sorted.sort((a, b) => b.score - a.score)
    const tie = sorted[0].score === sorted[1].score
    assert.equal(end.winner, tie ? 'tie' : sorted[0].id)
    assert.equal(
      table.title,
      tie ? 'It’s a tie!' : sorted[0].profile.name + ' wins!',
    )
    if (tie) assert.match(table.reason, /share the lead/)
    else {
      assert.ok(table.reason.includes(sorted[0].score + ' villagers'))
      assert.ok(
        table.reason.includes(sorted[0].score - sorted[1].score + ' ahead'),
      )
    }
  }
  assert.equal(table.rows.length, sorted.length)
  for (const [i, p] of sorted.entries()) {
    const row = table.rows[i]
    assert.equal(row.name, p.profile.name + (p.bot ? ' · Bot' : ''))
    assert.equal(row.winner, p.id === end.winner)
    assert.equal(
      row.points,
      free ? null : p.score + (p.score === 1 ? ' villager' : ' villagers'),
    )
    assert.equal(row.fact, p.stat + (p.stat === 1 ? ' miracle' : ' miracles'))
  }
  await Promise.all(ctx.pages.map((page) => page.keyboard.press('q')))
  await ctx.tick()
  const board = await ctx.sync('board', 0)
  assert.deepEqual(
    board.players.map((p) => p.id),
    roster,
  )
  for (const p of board.players)
    assert.equal(p.wins, Number(p.id === end.winner))
  await ctx.manual(false)
  console.log('Returned to Boardwalk', ctx.pages.length, 'human(s)', table)
  await Promise.all(ctx.pages.map((page) => page.context().browser().close()))
}

async function sandbox(ctx, start) {
  const played = await opening(ctx, start)
  for (const a of ctx.people) assert.equal(played.players[a.seat].stat, 6)
  // Leave the planet running longer than a complete race. Weather still
  // changes, without a clock sending the room to a ballot or results.
  const climates = new Set([played.data.arena])
  for (let turn = 0; turn < 9; turn++) {
    const s = await ctx.step(2000)
    assert.ok(s.data.free && s.phase === 'play' && s.round === 1)
    assert.equal(s.winner, '')
    climates.add(s.data.arena)
  }
  assert.equal(climates.size, 3)
  await Promise.all(
    ctx.pages.map((page) =>
      page.waitForFunction(
        () => document.querySelector('.pg-mode')?.textContent === 'Free play',
        null,
        wait,
      ),
    ),
  )
  const end = await shrine(ctx, true)
  assert.ok(end.data.free && end.data.tick > 10 * 60 * 30)
  console.log(
    'Voted into free play, played through three climates and voted to finish',
    end.data.tick,
  )
  return end
}

async function race(ctx, start, roster) {
  const arenas = new Set(),
    twists = new Set()
  let s = start
  for (let round = 1; round <= seasons; round++) {
    assert.equal(s.round, round)
    assert.equal(s.data.arena, Math.floor((round - 1) / 3))
    arenas.add(s.data.arena)
    if (s.twist >= 0) twists.add(s.twist)
    if (round === 5 && ctx.people.length > 1) s = await reload(ctx, s)
    const end = await season(ctx, s)
    assert.equal(end.data.tick, 2000 * round)
    await compare(ctx, end, roster)
    if (round === seasons) s = end
    else {
      s = await choose(ctx, end)
      assert.ok(end.options.includes(s.twist))
      for (const a of ctx.people) {
        assert.equal(s.players[a.seat].stat, end.players[a.seat].stat)
        assert.equal(s.data.tribes[a.seat].home, end.data.tribes[a.seat].home)
      }
    }
  }
  assert.equal(arenas.size, 3)
  if (ctx.people.length > 1) assert.equal(twists.size, 6)
  assert.equal(s.data.tick, 10 * 60 * 30)
  console.log(
    'Race',
    s.data.tick / 30,
    'seconds, twists',
    [...twists],
    'arenas',
    [...arenas],
  )
  return s
}

async function match(launch, n, free) {
  // Keep time available for PeerJS when several SwiftShader processes
  // share the CPU. Lift the extra frame delay during the real-time trace.
  const browser = async (...args) => {
    const page = await launch(...args)
    if (n > 1) {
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
  console.log('Walked into', game, n, 'human(s)', roster.length - n, 'bot(s)')
  const start = await practice(ctx, undefined, free)
  const end = free ? await sandbox(ctx, start) : await race(ctx, start, roster)
  if (free) await compare(ctx, end, roster)
  await results(ctx, end, roster)
}

if (import.meta.main)
  await harness(async (launch) => {
    const args = process.argv.slice(2)
    const free = args.includes('--free')
    const size = args.find((arg) => arg !== '--free')
    assert.ok(
      !size || ['1', '2', '3'].includes(size),
      'Expected 1, 2, 3 or --free',
    )
    for (const n of size ? [Number(size)] : free ? [3] : [1, 2, 3])
      await match(launch, n, free)
  })
