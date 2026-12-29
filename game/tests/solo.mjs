// Real controls in Chromium, including solo behavior past the multiplayer
// handoff threshold. Run with node tests/solo.mjs.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session } from './rigged-devices.mjs'

await harness(async (launch) => {
  const p = await launch(1180, 820, true, () => {
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (message, ...args) {
      if (window.dropInputs && message.type === 'control') return
      return post.call(this, message, ...args)
    }
    window.lostSeat = false
    setInterval(() => {
      const local = window.trio?.state?.players.find((a) => a.id === trio.id)
      if (local?.bot) window.lostSeat = true
    }, 16)
  })
  const visibility = (hidden) =>
    p.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', {
        value: hidden,
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  const frame = () => p.evaluate(() => trio.state.frame)
  async function stopped(ms) {
    await p.waitForTimeout(300)
    const before = await frame()
    await p.waitForTimeout(ms)
    assert.equal(await frame(), before)
  }
  await p.tap('#solo')
  await p.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([p], 'touch', 'Fry Fight')
  const [me] = ctx.people
  await p.evaluate(() => (window.dropInputs = true))
  await stopped(2250)
  await p.evaluate(() => (window.dropInputs = false))
  const here = await ctx.now()
  assert.deepEqual(
    here.players.map((q) => q.bot),
    [false, true, true],
  )
  assert.equal(here.players[0].x, 0)
  assert.equal(here.players[0].z, 9)
  await me.steer(1, 0)
  await p.waitForFunction(() => trio.state.players[0].x > 1)
  await visibility(true)
  await stopped(2250)
  await me.stop()
  const before = await ctx.now()
  await visibility(false)
  await p.waitForFunction((f) => trio.state.frame >= f + 20, before.frame)
  const after = await ctx.now()
  assert.ok(Math.abs(before.players[0].x - after.players[0].x) < 0.2)
  console.log(
    'Boardwalk stopped on input loss and cleared the stale thumb on wake',
  )
  // Hold a thumb on the stick at the door and keep it down across the
  // scene swap. Restore the real clock as soon as the vote succeeds.
  await ctx.manual(true)
  await ctx.walk(ctx.people, ctx.door, 1.5)
  await me.steer(0, -1)
  await ctx.tick(65)
  await ctx.manual(false)
  const lesson = await ctx.sync('warm', 0)
  await p.waitForSelector('#aim.waiting')
  await stopped(750)
  assert.equal(lesson.players[0].z, 5)
  assert.equal(lesson.players[0].vz, 0)
  await me.stop()
  await p.waitForTimeout(120)
  await me.steer(1, 0)
  await p.waitForFunction(() => trio.state.players[0].x > 0.5)
  await ctx.manual(true)
  await ctx.tick(800)
  await ctx.sync('play', 1)
  await ctx.manual(false)
  await p.waitForSelector('#aim.waiting')
  await stopped(2300)
  await me.stop()
  await p.waitForTimeout(120)
  console.log('Held stick stopped at the doorway and again at round start')
  const at = await frame()
  await me.steer(0, -1)
  await p.waitForFunction((f) => trio.state.frame > f + 8, at)
  await me.stop()
  await p.waitForFunction(() => !document.querySelector('#aim.waiting'))
  await p.tap('#pause')
  await p.waitForSelector('#close')
  await stopped(550)
  await visibility(true)
  await visibility(false)
  await stopped(450)
  await p.tap('#close')
  const resume = await frame()
  await p.waitForFunction((f) => trio.state.frame >= f + 5, resume)
  await visibility(true)
  await stopped(2250)
  await visibility(false)
  await p.waitForFunction((f) => trio.state.frame > f + 10, resume)
  const transition = (event) =>
    p.evaluate((name) => {
      window.dispatchEvent(new PageTransitionEvent(name, { persisted: true }))
    }, event)
  await transition('pagehide')
  await stopped(350)
  const cached = await frame()
  await transition('pageshow')
  await p.waitForFunction((f) => trio.state.frame >= f + 4, cached)
  const gamepad = await p.evaluate(() => {
    const c = trio.controls
    const pad = {
      connected: true,
      axes: [1, 0, 0, 0],
      buttons: [{ pressed: false }, { pressed: false }, { pressed: true }],
    }
    navigator.getGamepads = () => [pad]
    c.fixed = true
    c.enabled = false
    c.enabled = true
    const held = c.read(0.02)
    pad.axes[0] = 0
    pad.buttons[2].pressed = false
    c.read(0.02)
    pad.axes[0] = 1
    pad.buttons[2].pressed = true
    const pressed = c.read(0.02)
    return [held.x, held.action, pressed.x, pressed.action]
  })
  assert.deepEqual(gamepad, [0, false, 1, true])
  assert.equal(await p.evaluate(() => window.lostSeat), false)
  console.log(
    'Menu, background and page-cache pauses preserved the seat. Gamepad needed a fresh press.',
  )
}, 9841)
