// node tests/side-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Side Hustle'
export const shifts = 9
export const speed = (s) => (s.twist === 5 ? 11.5 : 7)
const stand = (s, a) => s.data.stands[a.seat]
const player = (s, a) => s.players[a.seat]

// Observe the input events sent by Playwright. Keep a record of what the
// player really saw on each button, including the two mouse alternatives.
async function trace(page) {
  await page.evaluate(() => {
    const t = (window.inputs = {
      keys: [],
      mouse: [],
      touch: [],
      left: 0,
      right: 0,
    })
    window.addEventListener('keydown', (e) => t.keys.push(e.code))
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') t.mouse.push(e.button)
      if (e.pointerType === 'touch') {
        const button = e.target.closest('[data-pt-button]')
        if (button) t.touch.push(button.ariaLabel)
      }
    })
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') {
        if (e.clientX < innerWidth / 2) t.left++
        else t.right++
      }
    })
  })
}

async function verifyInput(page) {
  const { device, t } = await page.evaluate(() => ({
    device: trio.controls.device,
    t: window.inputs,
  }))
  if (device === 'touch') {
    assert.ok(
      t.left && t.right,
      'Steered with the left thumb and looked with the right',
    )
    assert.ok(
      ['Emote', 'Jump', 'Pop', 'Waffle', 'Fancy', 'Cheap', 'Call'].every(
        (label) => t.touch.includes(label),
      ),
    )
    assert.deepEqual([t.keys, t.mouse], [[], []])
  } else if (device === 'keys') {
    for (const key of ['KeyE', 'KeyQ', 'Space', 'Digit1'])
      assert.ok(t.keys.includes(key), key)
    assert.ok(t.keys.some((k) => /^Key[WASD]$/.test(k)))
    assert.ok(t.mouse.includes(0) && t.mouse.includes(2))
    assert.deepEqual(t.touch, [])
  } else {
    assert.deepEqual([t.keys, t.mouse, t.touch], [[], [], []])
  }
  console.log(
    'Verified input',
    device,
    device === 'pad' ? 'Sticks, D-pad, A, X and B, no taps or keys' : t,
  )
}

async function labels(ctx, action, special = 'Call') {
  await ctx.host.waitForFunction(
    ([action, special]) => {
      const label = (key) =>
        document.querySelector('[data-pt-button="' + key + '"]')?.ariaLabel
      return (
        label('jump') === 'Jump' &&
        label('action') === action &&
        label('special') === special
      )
    },
    [action, special],
    wait,
  )
  console.log('Verified controls', action, special, 'Jump')
}

async function capture(ctx, shot, label) {
  await shot(label)
  const { stats, cash, price, cue, stock, standings, expected } =
    await ctx.host.evaluate(() => {
      const text = (selector) => document.querySelector(selector)?.innerText
      return {
        stats: trio.stats(),
        cash: text('.sh-cash'),
        price: text('.sh-price'),
        cue: text('.sh-head'),
        stock: [...document.querySelectorAll('.sh-stats b')]
          .slice(1)
          .map((el) => parseInt(el.innerText, 10)),
        standings: [...document.querySelectorAll('.sh-ranks b')].map(
          (el) => el.innerText,
        ),
        expected: [
          '$' + trio.state.players[0].score,
          '$' + trio.state.data.stands[0].price,
          trio.state.data.stands[0].stock,
          trio.state.players
            .map((p) => p.score)
            .sort((a, b) => b - a)
            .map((n) => '$' + n),
        ],
      }
    })
  assert.deepEqual([cash, price, stock, standings], expected)
  assert.ok(cue)
  if (ctx.host.viewportSize().width === 844)
    assert.ok(stats.calls < 150 && stats.triangles < 150000)
  console.log('Verified HUD', { cue, cash, price, stock, standings })
}

// Drive all the stalls together. Every interaction follows a real walk to
// that fixture. Only the worker's clock advances between device inputs.
export async function trade(ctx, start, shot) {
  const { host, people, step, sync } = ctx
  const warm = start.phase === 'warm'
  const opening = warm || start.round === 1
  const { stations, cook, trays, trick, device } = await host.evaluate(
    async () => {
      const { stations, COOK, TRAYS, trickCost } =
        await import('/PartyTrio/src/games/side-hustle/rules.ts')
      return {
        stations: stations(trio.state),
        cook: COOK,
        trays: TRAYS,
        trick: trickCost(trio.state),
        device: trio.controls.device,
      }
    },
  )
  let s = start
  const shop = (a) => stand(s, a)
  const me = (a) => player(s, a)
  const fixture = (kind, n) =>
    stations.find((t) => t.n === n && t.kind === kind)
  const go = async (group, target, radius = 1.38) => {
    s = await ctx.walk(group, target, radius, speed(s))
    assert.equal(s.phase, start.phase)
  }
  const visit = (kind, group = people) =>
    go(group, (a) => fixture(kind, a.seat))
  async function tap(key = 'action', group = people, frames = 17) {
    // Practice uses both mouse buttons. Use their keyboard equivalents in the match.
    if (shot && !warm && device === 'keys' && key !== 'jump') {
      await host.keyboard.press(key === 'action' ? 'e' : 'q')
      s = await ctx.tick(frames)
    } else s = await press(ctx, group, key, frames)
    assert.equal(s.phase, start.phase)
  }
  async function stock(kind) {
    await visit(kind)
    if (shot) await labels(ctx, kind === 'pop' ? 'Pop' : 'Waffle')
    const before = s
    await tap()
    if (opening) {
      for (const a of people)
        assert.ok(shop(a).cooked > stand(before, a).cooked, 'Cooked ' + kind)
      console.log(
        'Cooked',
        kind,
        people.map((a) => shop(a).stock),
      )
    }
  }
  await stock('pop')
  // Catch the first bargain hunter while still at the pop cooker.
  if (opening) await tap('special', people, 5)
  await stock('waffle')
  if (warm && shot) await capture(ctx, shot, 'practice')
  await visit('bell')
  if (opening) {
    if (shot) await labels(ctx, 'Fancy')
    await tap()
    for (const a of people) assert.ok(shop(a).changed && shop(a).price === 6)
    // The next group wants waffles and can pay the higher price.
    s = await step(30 * Math.max(...people.map((a) => shop(a).call)) + 4)
  }
  await tap('special', people, 6)
  if (opening) {
    for (const a of people) assert.ok(shop(a).called === 2 && shop(a).call > 0)
    console.log(
      'Called shoppers',
      people.map((a) => shop(a).called),
    )
  }
  if (!warm && shot) await capture(ctx, shot, 'call')
  if (opening) {
    await tap('jump', people, 6)
    for (const a of people) assert.ok(shop(a).jumped && me(a).y > 0)
    console.log(
      'Jumped',
      people.map((a) => me(a).y),
    )
    s = await step(28)
    if (shot) await labels(ctx, 'Cheap')
    await tap()
    for (const a of people) assert.equal(shop(a).price, 3)
    console.log('Bell switched prices from $3 to $6 and back')
  }
  s = await step(30 * (warm ? 6 : shot ? 3 : 12))
  if (warm) {
    assert.equal(s.phase, 'warm')
    console.log(
      'Practiced both recipes, jump, call and price changes',
      people.map((a) => shop(a).note),
    )
    await step(26 * 30)
    const play = await sync('play', 1)
    for (const p of play.players) assert.deepEqual([p.score, p.stat], [0, 0])
    console.log('Practice earnings cleared for all seats')
    return play
  }

  // Top up after the first wave of buyers. Later shifts can rely on a
  // permanent cook, but still require us to open and advertise the stand.
  const restock = async () => {
    await visit('pop')
    if (shot) await labels(ctx, 'Pop')
    await tap()
    await visit('waffle')
    if (shot) await labels(ctx, 'Waffle')
    await tap()
    await visit('bell')
    if (shot) await labels(ctx, 'Fancy')
    await tap('special')
    s = await step(30 * (shot ? 3 : 6))
    if (opening) await tap('special')
    s = await step(30 * (shot ? 3 : 6))
  }
  if (shot) {
    // Work a few more waves against the two bots to fund both actions.
    while (s.time > 24 && me(people[0]).score < trays + trick) await restock()
  } else if (people.some((a) => !shop(a).helper)) {
    await restock()
  }
  if (opening) {
    console.log(
      'Opening sales',
      people.map((a) => [me(a).stat, me(a).score]),
    )
    if (shot) {
      assert.ok(me(people[0]).stat > 0 && me(people[0]).score > 0)
      await capture(ctx, shot, 'sales')
    }
  }
  const runner = people.at(-1)
  const raid = opening || start.round % 3 === 0
  const budget = (a) =>
    me(a).score - (raid && runner === a && !shot ? trick : 0)
  const hiring = people.filter(
    (a) => !shot && !shop(a).helper && budget(a) >= cook,
  )
  const expanding = people.filter(
    (a) => (shot || shop(a).helper) && !shop(a).trays && budget(a) >= trays,
  )
  const buyers = [...hiring, ...expanding]
  const aisle = (a) => ({ x: shop(a).x, z: 6 })
  if (buyers.length) {
    await go(buyers, aisle, 0.86)
    await visit('help', buyers)
    if (shot) await labels(ctx, 'Hire', 'Grow')
    if (hiring.length) {
      await tap('action', hiring)
      for (const a of hiring) assert.ok(shop(a).helper)
      console.log(
        'Hired a cook for $' + cook,
        hiring.map((a) => me(a).profile.name),
      )
    }
    if (expanding.length) {
      await tap('special', expanding)
      for (const a of expanding) assert.ok(shop(a).trays)
      console.log(
        'Bought trays for $' + trays,
        expanding.map((a) => me(a).profile.name),
      )
    }
    if (shot) await capture(ctx, shot, 'growth')
  }

  // Reach a rival's trick box from the back aisle so the help sign and
  // the cookers do not obstruct the walk when the stalls change places.
  if (raid && me(runner).score >= trick) {
    const target = runner.seat ? runner.seat - 1 : 1
    const box = fixture('box', target)
    const group = [runner]
    if (!buyers.includes(runner)) await go(group, aisle, 0.86)
    await go(group, { x: me(runner).x, z: 8.5 }, 0.7)
    await go(group, { x: box.x, z: 8.5 }, 0.7)
    await go(group, box)
    if (s.data.stands[target].trouble)
      s = await step(30 * s.data.stands[target].trouble + 2)
    if (shot) await labels(ctx, 'Trick')
    await tap('action', group, 2)
    assert.ok(shop(runner).used)
    if (!s.players[target].bot) assert.ok(s.data.stands[target].trouble > 0)
    console.log(
      'Sabotage for $' + trick,
      me(runner).profile.name,
      'hit',
      s.players[target].profile.name,
      s.data.stands[target].note,
    )
    if (shot) await capture(ctx, shot, 'trick')
    const victim = people[target]
    if (victim) {
      await go([victim], aisle, 0.86)
      await visit('box', [victim])
      assert.ok(shop(victim).trouble > 1)
      await tap('action', [victim], 3)
      assert.equal(shop(victim).trouble, 0)
      console.log(
        me(victim).profile.name,
        'cleared trouble at their own box before timeout',
      )
    }
  }
  await step(55 * 30)
  const end = await sync(
    start.round === shifts ? 'results' : 'twist',
    start.round,
  )
  assert.ok(end.data.summary)
  for (const a of people) {
    const after = stand(end, a),
      before = stand(start, a)
    const spent =
      Number(after.helper && !before.helper) * cook +
      Number(after.trays && !before.trays) * trays +
      Number(after.used) * trick
    const earned = player(end, a).score - player(start, a).score + spent
    const sold = player(end, a).stat - player(start, a).stat
    const base = start.twist === 0 ? 6 : 3
    assert.ok(
      earned >= base * sold && earned <= 2 * base * sold && earned % base === 0,
      JSON.stringify({ earned, sold, spent, base }),
    )
  }
  console.log(
    'Shift',
    start.round,
    'arena',
    start.data.arena,
    'twist',
    start.twist,
    'cooked/called',
    people.map((a) => [stand(end, a).cooked, stand(end, a).called]),
    'cash/sales',
    end.players.map((p) => [p.score, p.stat]),
    end.data.summary,
  )
  return end
}

if (import.meta.main)
  await harness((launch) =>
    devices(launch, game, async (ctx, shot) => {
      await trace(ctx.host)
      await lookAndWave(ctx)
      const start = await trade(ctx, await ctx.now(), shot)
      await trade(ctx, start, shot)
      await verifyInput(ctx.host)
      await shot('twist')
    }),
  )
