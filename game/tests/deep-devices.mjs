// node tests/deep-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Deep Trouble'
export const digs = 9
const miner = (s, a) => s.data.miners[a.seat]
const player = (s, a) => s.players[a.seat]

async function trace(page) {
  await page.evaluate(() => {
    const log = (window.inputs = {
      keys: [],
      mouse: [],
      taps: [],
      left: 0,
      right: 0,
    })
    window.addEventListener('keydown', (e) => log.keys.push(e.code))
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') log.mouse.push(e.button)
      if (e.pointerType === 'touch') {
        const button = e.target.closest('[data-pt-button]')
        if (button) log.taps.push(button.ariaLabel)
      }
    })
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') return
      if (e.clientX < innerWidth / 2) log.left++
      else log.right++
    })
  })
}

async function verify(page) {
  const { device, log } = await page.evaluate(() => ({
    device: trio.controls.device,
    log: window.inputs,
  }))
  const { keys, mouse, taps } = log
  if (device === 'touch') {
    assert.ok(log.left && log.right)
    for (const label of ['Jump', 'Dig', 'Rope', 'Bank', 'Emote'])
      assert.ok(taps.includes(label), label)
    assert.deepEqual([...keys, ...mouse], [])
  } else if (device === 'keys') {
    for (const key of ['KeyA', 'KeyW', 'KeyE', 'KeyQ', 'Space', 'Digit1'])
      assert.ok(keys.includes(key), key)
    assert.ok(mouse.includes(0) && mouse.includes(2))
    assert.deepEqual(taps, [])
  } else {
    assert.equal(device, 'pad')
    assert.deepEqual([...keys, ...mouse, ...taps], [])
  }
  console.log(
    'Verified device',
    device,
    device === 'pad' ? 'Both sticks, D-pad, A, B and X' : log,
  )
}

async function labels(page, special) {
  await page.waitForFunction(
    (special) => {
      const label = (key) =>
        document.querySelector('[data-pt-button="' + key + '"]')?.ariaLabel
      return (
        label('jump') === 'Jump' &&
        label('action') === 'Dig' &&
        label('special') === special
      )
    },
    special,
    wait,
  )
}

// Read the exposed seams before moving. Pick a different section for each
// miner, with one space to step off the rope. Prioritize the gold streak on
// the first dig, then go after the richest six gems in each shaft.
function chooseShaft(s, a) {
  const options = [
    [-12, -10, -8, -6],
    [6, 8, 10, 12],
    [-2, 0, 2],
  ][a.seat]
  function value(x) {
    const tiles = s.data.cells.filter((_, i) => i % 15 === 7 + x / 2)
    const gold = tiles.includes(6) ? (s.round === 1 ? 30 : 1) : 0
    return (
      gold +
      tiles
        .filter((t) => t >= 3 && t <= 5)
        .slice(0, 6)
        .reduce((sum, t) => sum + t - 2, 0)
    )
  }
  return options.sort((x, y) => value(y) - value(x))[0]
}

async function position(ctx, s, device) {
  if (s.round === 5 && ctx.people.length > 1) return // The host is already underground after the reload.
  const walks = ctx.people.map((a) => chooseShaft(s, a) - player(s, a).x)
  const length = Math.max(...walks.map(Math.abs))
  if (!length) return
  await Promise.all(
    ctx.people.map((a, i) => {
      const x = walks[i] / length
      // Pad input is proportional beyond its dead zone. At phone size and
      // on keyboard only one player moves, at full speed.
      return a.steer(device === 'pad' ? 0.17 * Math.sign(x) + 0.83 * x : x, 0)
    }),
  )
  await ctx.tick(Math.round((30 * length) / 7.5))
  await Promise.all(ctx.people.map((a) => a.stop()))
}

async function drill(
  ctx,
  device,
  warm,
  people = ctx.people,
  seconds = warm ? 7 : 18,
) {
  const { host } = ctx
  const mouse = warm && device === 'keys'
  if (mouse) await host.mouse.down()
  else await Promise.all(people.map((a) => a.button('action', true)))
  const s = await ctx.tick(30 * seconds)
  if (mouse) await host.mouse.up()
  else await Promise.all(people.map((a) => a.button('action', false)))
  // A broken block can leave the miner a few frames above the cart.
  if (people.some((a) => !player(s, a).ground)) await ctx.tick(14)
  for (const a of people) {
    assert.ok(
      miner(s, a).dug >= 2 && player(s, a).y < 0,
      'Held Dig through several blocks',
    )
  }
  return s
}

// Mine one block sideways from the foot of the shaft. On touch this needs
// two simultaneous contacts, so the ordinary one-finger button helper
// cannot be used here.
async function sideCut(ctx, s, device) {
  const a = ctx.people[0],
    page = a.page
  const p = player(s, a)
  const k = 15 * (Math.round(-p.y / 2) - 1) + 7 + Math.round(p.x / 2)
  const side = s.data.cells[k - 1] ? -1 : 1
  const tile = s.data.cells[k + side]
  assert.ok(tile)
  let release
  if (device === 'touch') {
    const cdp = await page.context().newCDPSession(page)
    const send = (type, ...touchPoints) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const { width, height } = page.viewportSize()
    const left = { id: 1, x: width * 0.13, y: height * 0.6 }
    const tilt = { ...left, x: left.x + 64 * side }
    const box = await page.locator('[data-pt-button="action"]').boundingBox()
    const right = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await send('touchStart', left)
    await send('touchMove', tilt)
    await send('touchStart', tilt, right)
    release = async () => {
      await send('touchEnd')
      await cdp.detach()
    }
  } else {
    await a.steer(side, 0)
    await a.button('action', true)
    release = () => Promise.all([a.stop(), a.button('action', false)])
  }
  const cut = await ctx.tick(tile === 2 ? 42 : tile === 1 ? 14 : 18)
  await release()
  assert.equal(cut.data.cells[k + side], 0)
  assert.equal(miner(cut, a).dug, miner(s, a).dug + 1)
  console.log('Cleared one side block at', p.x, p.y)
  return cut
}

async function unload(ctx, a, device, shot) {
  let s = await ctx.now()
  const use = async () => {
    if (device === 'pad' && shot) {
      // Advance this solo test clock in the same task as the B-button
      // sample. A SwiftShader render between two Playwright calls can
      // otherwise exceed the worker’s 500ms input expiry.
      const page = a.page
      await page.waitForFunction(
        () => !(trio.controls.padButtons & 2),
        null,
        wait,
      )
      const goal = await page.evaluate(async () => {
        const goal = trio.state.frame + 4
        pad.buttons[1] = { pressed: true, value: 1 }
        const start = performance.now()
        while (!(trio.controls.padButtons & 2)) {
          if (performance.now() - start > 5000) throw Error('No B sample')
          await new Promise((res) => setTimeout(res, 4))
        }
        trio.advance(4)
        pad.buttons[1] = { pressed: false, value: 0 }
        return goal
      })
      await page.waitForFunction((goal) => trio.state.frame >= goal, goal, wait)
      const actual = await ctx.now()
      console.log(
        'Pad B',
        actual.players[0].x,
        actual.data.rope,
        actual.data.cart,
        actual.data.cooldown,
        actual.data.bank,
        actual.event,
      )
      return actual
    }
    if (device === 'keys' && s.phase === 'play') {
      await a.page.keyboard.press('q')
      return ctx.tick(4)
    }
    return press(ctx, [a], 'special', 4)
  }
  if (Math.abs(player(s, a).x - s.data.rope) > 1) {
    if (s.data.cooldown) s = await ctx.tick(30 * s.data.cooldown)
    if (shot) await labels(a.page, 'Rope')
    s = await use()
    assert.ok(
      Math.abs(player(s, a).x - s.data.rope) <= 1 && s.data.cooldown > 0,
      'Called the rope',
    )
  }
  assert.ok(Math.abs(player(s, a).y - s.data.cart) < 1.25, 'At the cart')
  if (shot) await labels(a.page, 'Bank')
  const before = miner(s, a)
  if (s.phase === 'warm') assert.ok(before.value > 0)
  const banked = await use()
  const after = miner(banked, a)
  assert.ok(after.used && after.value === 0 && after.bag === 0)
  assert.equal(after.gold, before.gold, 'Cart leaves personal gold in the bag')
  assert.equal(after.banked, before.banked + before.value)
  assert.ok(banked.data.bank >= s.data.bank + before.value)
  if (shot) {
    console.log(
      'Cart accepted',
      before.value,
      'gems and left',
      before.gold,
      'gold',
    )
    await shot(s.phase === 'warm' ? 'practice' : 'bank')
  }
  return banked
}

async function climb(ctx, a, s, escapeShot) {
  const before = player(s, a)
  if (escapeShot) {
    // Spend the last moments before the alarm underground, then climb
    // while the lava rises behind the player.
    const alarm = await ctx.tick((s.time - 14.5) * 30)
    assert.ok(alarm.data.alarm && !miner(alarm, a).lost)
    await escapeShot('alarm')
    await a.steer(0, -1)
    const half = await ctx.tick(65)
    assert.ok(half.data.lava > alarm.data.lava && player(half, a).y > before.y)
    await escapeShot('climb')
  } else await a.steer(0, -1)
  const top = await ctx.tick(escapeShot ? 48 : 124)
  assert.ok(miner(top, a).climbed && player(top, a).y >= 0, 'Climbed out')
  assert.equal(
    player(top, a).score,
    before.score + miner(s, a).gold,
    'Gold counts at the surface',
  )
  if (!top.data.alarm) {
    const side = before.x > 0 ? 1 : -1
    await a.steer(Math.abs(before.x) > 13 ? -side : side, 0)
    await ctx.tick(9)
  }
  await a.stop()
}

export async function dig(ctx, start, shot) {
  const { people, host } = ctx
  const device = await host.evaluate(() => trio.controls.device)
  const warm = start.phase === 'warm'
  if (warm || start.round === 1) {
    const jump = await press(ctx, people, 'jump', 6)
    for (const a of people)
      assert.ok(miner(jump, a).jumped && player(jump, a).y > 0)
    await ctx.step(28)
  }
  if (!warm) await position(ctx, start, device)
  let s = await drill(ctx, device, warm)
  if (shot && !warm) {
    await shot('shaft')
    s = await sideCut(ctx, s, device)
  }
  for (const a of warm ? [people[0]] : people) {
    s = await unload(ctx, a, device, shot)
    await climb(ctx, a, s)
  }
  if (warm) {
    await ctx.tick(26 * 30)
    const play = await ctx.sync('play', 1)
    assert.equal(play.data.bank, 0)
    for (const p of play.players) assert.deepEqual([p.score, p.stat], [0, 0])
    console.log(
      'Practiced jump, digging, calling the cart, banking and climbing',
    )
    return play
  }
  // The first climber has landed alongside their old shaft. Go back down
  // for the shortfall, leaving the rest of the team on higher ground.
  const ledge = await ctx.now()
  if (
    shot ||
    (people.length > 1 && ledge.data.bank < ledge.data.quota && ledge.time > 24)
  ) {
    const a = people[0]
    const seconds = Math.min(15, Math.floor(ledge.time - 21))
    await drill(ctx, device, false, [a], seconds)
    s = await unload(ctx, a, device)
    await climb(ctx, a, s, shot)
  }
  await ctx.tick(70 * 30)
  const end = await ctx.sync(
    start.round === digs ? 'results' : 'twist',
    start.round,
  )
  const { miners, summary, arena } = end.data
  assert.ok(summary && miners.every((m) => m.lost || m.safe))
  for (const [i, p] of end.players.entries())
    assert.equal(p.stat, start.players[i].stat + miners[i].dug)
  if (shot) {
    assert.ok(miners[0].safe && end.players[0].score > 0)
    await shot('twist')
  }
  console.log(
    'Dig',
    start.round,
    'arena',
    arena,
    'twist',
    start.twist,
    summary,
    'escaped',
    miners.map((m) => m.safe),
    'blocks',
    miners.map((m) => m.dug),
    'gold',
    end.players.map((p) => p.score),
  )
  return end
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        const capture = async (label) => {
          await shot(label)
          if (label === 'twist') return
          const hud = await ctx.host.evaluate(() => ({
            haul: document.querySelector('.dt-haul')?.textContent,
            expected: trio.state.data.bank + '/' + trio.state.data.quota,
            stats: trio.stats(),
          }))
          assert.equal(hud.haul, hud.expected)
          if (ctx.host.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await trace(ctx.host)
        await lookAndWave(ctx)
        const start = await dig(ctx, await ctx.now(), capture)
        await dig(ctx, start, capture)
        await verify(ctx.host)
      }),
    9522,
  )
