// node tests/egg-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Nest Egg'
export const flights = 12
const none = async () => {}
const hub = { x: 0, z: 0 }
const crew = (s, a) => s.data.crew[a.id]
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const frames = (d) => Math.round((d * 30) / 5.8)

async function labels(ctx, action) {
  await Promise.all(
    ctx.pages.map((page) =>
      page.waitForFunction(
        (action) => {
          const label = (key) =>
            document.querySelector('[data-pt-button="' + key + '"]')?.ariaLabel
          return (
            document.querySelector('.ne-score') &&
            label('jump') === 'Jump' &&
            label('action') === action &&
            label('special') === 'Bash'
          )
        },
        action,
        wait,
      ),
    ),
  )
}

// Keep a second thumb on the action while the first thumb drives the
// joystick. Sending two separate taps would never exercise continuous build.
async function bridgeGesture(a, p) {
  const { page } = a
  if ((await page.evaluate(() => trio.controls.device)) === 'touch') {
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, ...touchPoints) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const { width, height } = page.viewportSize()
    const box = await page.locator('[data-pt-button="action"]').boundingBox()
    const left = { id: 1, x: width * 0.13, y: height * 0.6 }
    const right = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await touch('touchStart', left)
    const up = { ...left, y: left.y - 64 }
    await touch('touchMove', up)
    await touch('touchStart', up, right)
    return async () => {
      await touch('touchEnd')
      await cdp.detach()
    }
  }
  await a.toward(p, hub)
  await a.button('action', true)
  return async () => {
    await a.button('action', false)
    await a.stop()
  }
}

export async function cross(ctx, start, shot = none) {
  const { people } = ctx
  const warm = start.phase === 'warm'
  const releases = await Promise.all(
    people.map((a) => bridgeGesture(a, start.players[a.seat])),
  )
  const run = frames(distance(start.players[0], hub) - 2.25)
  if (people.length === 1 && start.round === 1) {
    const midway = await ctx.tick(42)
    const count = crew(midway, people[0]).blocks
    assert.ok(count > 0 && count < 5, 'Built part of the bridge')
    await labels(ctx, 'Bridge')
    await shot('bridge')
    await ctx.step(run - 42)
  } else await ctx.tick(run)
  await Promise.all(releases.map((release) => release()))
  const s = await ctx.tick(4)
  if (warm || start.round === 1) {
    for (const a of people) {
      const c = crew(s, a)
      assert.equal(c.blocks, 5, 'Held action across the gap')
      assert.ok(distance(s.players[a.seat], hub) < 4, 'Reached gold island')
      assert.ok(c.gold > 0, 'Collected gold')
    }
  }
  return s
}

export async function practice(ctx, shot = none) {
  const { people } = ctx
  assert.equal((await ctx.now()).phase, 'warm')
  await labels(ctx, 'Armour')
  for (const a of people) {
    const facingHub = await a.page.evaluate(() => {
      const p = trio.state.players.find((p) => p.id === trio.id)
      const yaw = trio.controls.yaw
      return Math.cos(yaw - Math.atan2(p.x, p.z))
    })
    assert.ok(
      facingHub > 0.99,
      'Practice camera faces the hub in seat ' + a.seat,
    )
  }
  const shell = await press(ctx, people, 'action', 8)
  for (const a of people) assert.equal(crew(shell, a).armour, 2)
  await shot('armour')
  await cross(ctx, shell)
  await labels(ctx, 'Gear')
  const geared = await press(ctx, people, 'action', 8)
  for (const a of people) assert.ok(crew(geared, a).gear)
  await shot('gear')
  const hit = await press(ctx, people, 'special', 5)
  for (const a of people) assert.ok(crew(hit, a).hits > 0, 'Hit practice egg')
  const jump = await press(ctx, people, 'jump', 6)
  for (const a of people) assert.ok(jump.players[a.seat].y > 0, 'Jumped')
  assert.equal(jump.phase, 'warm')
  console.log(
    'All seats faced hub and practiced armour, five blocks, gold, gear, bash and jump',
  )
  await ctx.step(30 * 26)
  return ctx.sync('play', 1)
}

export async function finish(ctx, start) {
  if ((await ctx.now()).phase === 'play') await ctx.tick(30 * (start.time + 5))
  const end = await ctx.sync(
    start.round === flights ? 'results' : 'twist',
    start.round,
  )
  assert.ok(end.data.finished)
  for (const [i, p] of end.players.entries()) {
    const old = start.players[i]
    assert.equal(p.stat, old.stat + crew(end, p).eggs)
    assert.equal(
      p.score,
      old.score + 2 * (p.stat - old.stat) + (p.id === end.data.victor ? 3 : 0),
    )
  }
  return end
}

async function opening(ctx, shot) {
  await lookAndWave(ctx)
  const start = await practice(ctx, shot)
  await cross(ctx, start, shot)
  const { people } = ctx
  const jump = await press(ctx, people, 'jump', 6)
  assert.ok(
    crew(jump, people[0]).jump && jump.players[0].y > 0,
    'Jumped at the hub',
  )
  await shot('jump')
  // Take the centre gold, use a heavy hammer if we won the race and
  // defend the middle while rivals cross their own bridges.
  const me = people[0]
  await me.toward(jump.players[0], hub)
  await ctx.tick(12)
  await me.stop()
  const landed = await ctx.tick(8)
  if (crew(landed, me).gold >= 2) await press(ctx, people, 'action', 5)
  const bash = await press(ctx, people, 'special', 4)
  assert.ok(crew(bash, me).swing > 0, 'Swung the hammer')
  await ctx.step(30 * bash.players[0].cool + 2)
  const second = await press(ctx, people, 'special', 4)
  const closing = await ctx.step(30 * (second.time - 10))
  if (closing.phase === 'play' && !closing.data.finished) {
    assert.ok(closing.data.drift && closing.data.radius < start.data.radius)
    await shot('drift')
    if (!crew(closing, me).out) await press(ctx, people, 'special', 4)
  }
  const end = await finish(ctx, start)
  console.log(
    'Opening flight complete',
    end.news,
    'scores',
    end.players.map((p) => p.score),
  )
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        await opening(ctx, async (label) => {
          await shot(label)
          const hud = await ctx.host.evaluate(() => ({
            stats: trio.stats(),
            shown: [...document.querySelectorAll('.ne-score div b')].map((el) =>
              Number(el.textContent),
            ),
            actual: trio.state.players.map((p) => p.score),
          }))
          assert.deepEqual(hud.shown, hud.actual)
          if (ctx.host.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        })
      }),
    9522,
  )
