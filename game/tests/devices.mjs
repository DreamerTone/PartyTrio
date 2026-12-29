// node tests/devices.mjs "Fry Fight" [phone|ipad|keyboard|controller]
// Every command reaches the real control bindings. Only the worker clock
// advances faster than normal. The test never writes a character or a score.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'

const game = process.argv[2] ?? 'Fry Fight'
const slug = game.toLowerCase().replaceAll(' ', '-')
const screens = [
  ['phone', 844, 390, 'touch'],
  ['ipad', 1180, 820, 'touch'],
  ['keyboard', 1152, 720, 'keys'],
  ['controller', 1152, 720, 'pad'],
].filter(([name]) => !process.argv[3] || name === process.argv[3])
assert.ok(screens.length, 'Unknown test device')

function simulatedPad() {
  window.pad = {
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  }
  navigator.getGamepads = () => [pad]
}

async function bindings(page, device) {
  const { width, height } = page.viewportSize()
  const session =
    device === 'touch' ? await page.context().newCDPSession(page) : null
  const radius = await page
    .locator('.pt-stick')
    .evaluate((el) => el.offsetWidth * 0.38)
  const origin = { x: width * 0.19, y: height * 0.58 }
  const finger = (type, ...touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  let touching = false
  const held = new Set()
  async function steer(x, z) {
    if (device === 'touch') {
      if (!x && !z) {
        if (touching) await finger('touchEnd')
        touching = false
      } else {
        if (!touching) await finger('touchStart', origin)
        touching = true
        await finger('touchMove', {
          x: origin.x + radius * x,
          y: origin.y + radius * z,
        })
      }
    } else if (device === 'pad') {
      await page.evaluate(
        ([x, z]) => {
          pad.axes = [x, z, 0, 0]
        },
        [x, z],
      )
    } else {
      const keys = { w: z < -0.38, a: x < -0.38, s: z > 0.38, d: x > 0.38 }
      for (const k of Object.keys(keys))
        if (keys[k] && !held.has(k)) {
          await page.keyboard.down(k)
          held.add(k)
        }
      for (const k of held)
        if (!keys[k]) {
          await page.keyboard.up(k)
          held.delete(k)
        }
    }
  }
  async function towards(point, brake = false) {
    const { me, yaw } = await snapshot(page)
    const x = point.x - me.x,
      z = point.z - me.z
    const r = Math.hypot(x, z)
    if (r < 0.1) return steer(0, 0)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const speed = brake && device !== 'keys' ? Math.min(1, 0.12 + r / 10) : 1
    await steer((speed * (c * x - s * z)) / r, (speed * (s * x + c * z)) / r)
  }
  async function tap(key) {
    if (device === 'touch') {
      await steer(0, 0)
      const location = await page.evaluate((key) => {
        const button = document.querySelector('[data-pt-button="' + key + '"]')
        if (button.hidden) return null
        return button.getBoundingClientRect().toJSON()
      }, key)
      if (!location && (await page.evaluate(() => trio.state.phase !== 'warm')))
        return
      assert.ok(location, 'Missing ' + key + ' touch control')
      await page.touchscreen.tap(
        location.x + location.width / 2,
        location.y + location.height / 2,
      )
    } else if (device === 'pad') {
      await page.evaluate(async (n) => {
        pad.buttons[n] = { pressed: true, value: 1 }
        await new Promise((r) => setTimeout(r, 70))
        pad.buttons[n] = { pressed: false, value: 0 }
        await new Promise((r) => setTimeout(r, 40))
      }, { jump: 0, special: 1, action: 2, emote: 12 }[key])
    } else {
      if (key === 'jump' || key === 'emote')
        await page.keyboard.press(key === 'jump' ? 'Space' : '1')
      else
        await page.mouse.click(width * 0.5, height * 0.54, {
          button: key === 'action' ? 'left' : 'right',
        })
    }
  }
  async function look() {
    const before = await page.evaluate(() => trio.controls.pitch)
    if (device === 'touch') {
      await finger('touchStart', { x: width * 0.62, y: height * 0.4 })
      await finger('touchMove', { x: width * 0.62, y: height * 0.52 })
      await finger('touchEnd')
    } else if (device === 'keys') {
      await page.mouse.move(width * 0.5, height * 0.4)
      await page.mouse.move(width * 0.5, height * 0.5)
    } else {
      await page.evaluate(async () => {
        pad.axes[3] = 0.8
        await new Promise((r) => setTimeout(r, 75))
        pad.axes[3] = 0
      })
    }
    await page.waitForFunction(
      (pitch) => trio.controls.pitch > pitch + 0.02,
      before,
      { polling: 20, timeout: 2000 },
    )
  }
  return { steer, towards, tap, look }
}

function snapshot(page) {
  return page.evaluate(() => {
    const { id, state, controls } = trio
    return {
      me: state.players.find((p) => p.id === id),
      yaw: controls.yaw,
      device: controls.device,
      state,
    }
  })
}

async function advance(page, frames) {
  const marker = await page.evaluate((n) => {
    const { frame, phase } = trio.state
    trio.advance(n)
    return { frame: frame + n, phase }
  }, frames)
  await page.waitForFunction(
    ({ frame, phase }) =>
      trio.state.frame >= frame || trio.state.phase !== phase,
    marker,
    { polling: 16, timeout: 5000 },
  )
}

async function enter(page, b) {
  const door = await page.evaluate(async (name) => {
    const { doors } = await import('/PartyTrio/src/kit/types.ts')
    return doors.find((d) => d.name === name)
  }, game)
  assert.ok(door, 'Missing Boardwalk door for ' + game)
  // Walk around the cannon at the center for a straight-ahead destination.
  const path = Math.abs(door.x) < 3 ? [{ x: 4, z: -4 }, door] : [door]
  for (const target of path) {
    for (let n = 0; n < 36; n++) {
      const { me, state } = await snapshot(page)
      if (state.game === game) break
      const d = Math.hypot(me.x - target.x, me.z - target.z)
      if (d < 1.75 || me.vote === game) {
        await b.steer(0, 0)
        await page.waitForFunction(
          () => {
            const me = trio.state.players[0]
            return (
              Math.hypot(me.vx, me.vz) < 0.03 || trio.state.phase !== 'board'
            )
          },
          null,
          { polling: 15, timeout: 3000 },
        )
        const stopped = await snapshot(page)
        if (
          target !== door ||
          stopped.me.vote === game ||
          stopped.state.game === game
        )
          break
        continue
      }
      await b.towards(target, true)
      await page.waitForTimeout(64)
      if (d > 9) await advance(page, 10)
    }
  }
  await b.steer(0, 0)
  console.log(
    'Door',
    await page.evaluate(() => [
      trio.state.players[0].x,
      trio.state.players[0].z,
      trio.state.players[0].vote,
    ]),
  )
  await page.waitForFunction(
    (name) => trio.state.players[0].vote === name || trio.state.game === name,
    game,
    { polling: 25, timeout: 4000 },
  )
  if ((await snapshot(page)).state.phase === 'board') await advance(page, 65)
  await page.waitForFunction(
    (name) =>
      trio.state.game === name &&
      trio.state.phase === 'warm' &&
      document.querySelector('#players').textContent.includes('Practice'),
    game,
    { timeout: 10000 },
  )
}

async function fryPractice(page, b) {
  await page.waitForFunction(
    () =>
      trio.state.data.fries?.some((f) => f.owner === trio.id) &&
      document
        .querySelector('[data-pt-button="special"]')
        .textContent.includes('Throw'),
    null,
    { timeout: 6500 },
  )
  const skill = (k) =>
    page.waitForFunction((k) => trio.state.data.skills?.[trio.id]?.[k], k, {
      polling: 15,
      timeout: 3000,
    })
  await b.tap('special')
  await skill('throw')
  await page.waitForFunction(
    () => !document.querySelector('[data-pt-button="action"]').hidden,
    null,
    { timeout: 3000 },
  )
  await b.tap('action')
  await skill('dive')
  await page.waitForFunction(
    () =>
      trio.state.players[0].ground && trio.state.data.skills[trio.id].dash <= 0,
    null,
    { polling: 40, timeout: 3000 },
  )
  // Send two gestures in a row so a slow screenshot/renderer cannot
  // consume the entire airtime between presses.
  for (let attempt = 0; attempt < 3; attempt++) {
    await b.tap('jump')
    await page.waitForTimeout(90)
    await b.tap('jump')
    await page.waitForTimeout(130)
    if (await page.evaluate(() => trio.state.data.skills[trio.id].flap)) break
  }
  await skill('jump')
  await skill('flap')
  await page.waitForFunction(() => trio.state.players[0].ground, null, {
    polling: 20,
    timeout: 4000,
  })
  const { state, me } = await snapshot(page)
  const { jump, flap, dive } = state.data.skills[me.id]
  console.log('Warm-up actions', {
    jump,
    flap,
    dive,
    throw: state.data.skills[me.id].throw,
  })
}

// Clock control stays in the real host worker. Wait one sampling interval
// per gesture, then step the requested number of ticks with it held.
async function cook(page, b, practice, screenshot) {
  const { pantry, grill, plate, hatch } = await page.evaluate(async () => {
    const { pantry, grill, plate, hatch } =
      await import('/PartyTrio/src/games/stack-shack/rules.ts')
    return { pantry, grill, plate, hatch }
  })
  const from = (kind) => pantry.find((station) => station.kind === kind)
  const wait = async (frames) => {
    await page.waitForTimeout(60)
    await advance(page, frames)
    const { me, state } = await snapshot(page)
    assert.equal(me.bot, false)
    return { cook: state.data.cooks[me.id], me, d: state.data }
  }
  const press = async (key = 'action') => {
    await page.waitForFunction(
      (key) => !document.querySelector('[data-pt-button="' + key + '"]').hidden,
      key,
      { polling: 50, timeout: 3500 },
    )
    await b.tap(key)
    return wait(8)
  }
  let steps = 0
  const walk = async (station, radius = 1.69) => {
    const distance = (me) => Math.hypot(me.x - station.x, me.z - station.z)
    for (let n = 0; n < 18; n++) {
      const { me } = await snapshot(page)
      if (distance(me) <= radius) {
        await b.steer(0, 0)
        const stopped = await wait(4)
        if (distance(stopped.me) < 1.91) return
      }
      await b.towards(station)
      await wait(
        Math.min(24, Math.max(2, Math.floor(3.9 * (distance(me) - 1)))),
      )
      steps++
    }
    const { me } = await snapshot(page)
    assert.fail(
      'Missed station ' + JSON.stringify({ station, x: me.x, z: me.z }),
    )
  }
  const grab = async (kind) => {
    await walk(from(kind))
    assert.equal((await press()).cook.hand, kind)
  }

  const jumped = await press('jump')
  assert.equal(jumped.cook.jump, true)
  await grab('bottom')
  await walk(plate)
  const first = await press()
  assert.ok(first.cook.grab && first.cook.stack)
  assert.equal(first.d.stack[0], 'bottom')
  if (practice) {
    await walk({ x: -3, z: -1 })
    await grab('raw')
    await walk(grill)
    const cooking = await press()
    assert.ok(cooking.cook.grill && cooking.d.grill >= 0)
    await wait(100)
    const cooked = await press()
    assert.equal(cooked.cook.hand, 'patty')
    await walk(plate)
    assert.equal((await press()).d.stack[1], 'patty')
    await walk({ x: 2.7, z: -2.5 })
    await grab('top')
    const tossed = await press('special')
    assert.equal(tossed.cook.throw, true)
    console.log('Verified jump, grab, stack, grill, cooked patty and throw')
  } else {
    // Walk around the table, then leave room for the helper at the grill.
    await walk({ x: 2.7, z: -2.5 })
    await grab('top')
    await screenshot('live')
    console.log('Rendering', await page.evaluate(() => trio.stats()))
    for (let i = 0; i < 25; i++) {
      const { state } = await snapshot(page)
      if (state.data.stack.length === state.data.order.length - 1) break
      await wait(30)
    }
    // Wait out the first truck corner with the lid in hand. An early
    // departure risks sliding away between placing the lid and lifting.
    const elapsed = (await snapshot(page)).state.data.ticks
    if (elapsed < 320) await wait(320 - elapsed)
    await walk(plate)
    const built = await press()
    assert.deepEqual(built.d.stack, built.d.order)
    const lifting = await press()
    assert.equal(lifting.d.carrier, lifting.me.id)
    await press('special')
    await walk(hatch)
    assert.ok((await press()).d.served, 'Deliver the order at the hatch')
    console.log('Assembled and served', built.d.order)
  }
  return steps
}

async function play(page, b, name, device) {
  const shot = (phase) =>
    page.screenshot({
      path: 'test-results/' + slug + '-' + name + '-' + phase + '.png',
    })
  await b.look()
  await b.tap('emote')
  await page.waitForFunction(() => trio.state.players[0].emote === 1, null, {
    polling: 20,
    timeout: 3000,
  })
  await enter(page, b)
  const kitchen = game === 'Stack Shack'
  if (kitchen) {
    await page.waitForSelector('.ticket .recipe')
    await page.evaluate(() => trio.manual(true))
    await cook(page, b, true)
  } else if (game === 'Fry Fight') await fryPractice(page, b)
  else
    for (const key of ['jump', 'action', 'special']) {
      await b.tap(key)
      await page.waitForTimeout(150)
    }
  await shot('practice')
  for (let n = 0; n < 6 && (await snapshot(page)).state.phase === 'warm'; n++)
    await advance(page, 150)
  await page.waitForFunction(
    () =>
      trio.state.phase === 'play' &&
      document.querySelector('#players').textContent.startsWith('Round 1'),
    null,
    { timeout: 7500 },
  )
  const first = await snapshot(page)
  const start = first.state.frame
  console.log('Round start', name, start)
  assert.equal(first.device, device)
  let steps = 0,
    moved = false
  if (kitchen) {
    steps = await cook(page, b, false, shot)
    moved = steps > 0
  }
  while (!kitchen && steps < 85) {
    const { state, me } = await snapshot(page)
    if (state.phase !== 'play') break
    assert.equal(me.bot, false, 'Human lost control of seat')
    assert.equal(state.round, 1)
    if (Math.hypot(me.x - first.me.x, me.z - first.me.z) > 1) moved = true
    const fry = state.data.fries?.[0]
    const target =
      fry && fry.owner !== me.id
        ? fry
        : { x: steps % 2 ? -6 : 6, z: steps % 3 ? 3 : -4 }
    if (fry?.owner === me.id && steps % 3 === 0) await b.tap('special')
    else if (steps % 5 === 1) await b.tap('jump')
    else if (steps % 3 === 2 && fry?.owner !== me.id) await b.tap('action')
    await b.towards(target)
    await page.waitForTimeout(70)
    await advance(page, steps < 6 ? 25 : 94)
    if (steps === 3) {
      await shot('live')
      console.log('Rendering', await page.evaluate(() => trio.stats()))
    }
    steps++
  }
  await b.steer(0, 0)
  const end = await snapshot(page)
  assert.ok(moved, 'No in-round movement')
  assert.equal(end.device, device)
  assert.equal(end.state.round, 1)
  if (kitchen) {
    assert.ok(end.state.data.served && end.state.winner === 'team')
    assert.equal(end.me.rounds, 1)
  }
  if (game === 'Fry Fight') {
    assert.equal(end.state.data.skills[end.me.id].active, true)
    assert.ok(
      end.state.data.ticks >= 1200,
      'Round ended before a possible score',
    )
    assert.ok(
      end.state.data.ticks >= 2850 ||
        end.state.players.some((p) => p.score >= 40),
    )
  }
  assert.ok(['twist', 'results'].includes(end.state.phase))
  await page.waitForSelector('#rounds button', { timeout: 3500 })
  await shot('end')
  console.log(
    'Finished',
    name,
    end.state.phase,
    end.state.frame - start,
    'frames',
    steps,
    'turns',
    end.state.news,
  )
}

await harness(async (launch) => {
  for (const [name, width, height, device] of screens) {
    const page = await launch(
      width,
      height,
      device === 'touch',
      device === 'pad'
        ? simulatedPad
        : () => {
            // Keep full resolution but leave the CPU free for real input on SwiftShader.
            const frame = requestAnimationFrame.bind(window)
            window.requestAnimationFrame = (fn) =>
              frame(() => setTimeout(() => fn(performance.now()), 170))
          },
    )
    console.log(game, name, width, height)
    if (device === 'touch') await page.tap('#solo')
    else await page.click('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
    )
    await play(page, await bindings(page, device), name, device)
    await page.close()
  }
}, 9522)
