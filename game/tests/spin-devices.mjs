// node tests/spin-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Spin Cycle'
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const none = async () => {}
const allOn = (s) => s.data.pads.every((p) => p.on)

// Read the actual button edges before walking down the drum. On keyboard
// practice with E/Q, then try both mouse buttons during the first stretch.
async function launch(ctx, warm) {
  const { people } = ctx
  // A guest can miss the first host snapshot while a scene is compiling.
  async function sampled(s, action) {
    for (let t = 0; t < 3; t++) {
      if (people.every((a) => s.data.riders[a.seat][action])) break
      s = await ctx.tick(2)
    }
    return s
  }
  let s = await press(ctx, people, 'jump', 6)
  s = await sampled(s, 'jumped')
  for (const a of people) {
    assert.ok(s.players[a.seat].y > 0, 'Jumped')
    assert.ok(s.data.riders[a.seat].jumped)
  }
  await ctx.step(28)
  if (
    warm &&
    (await ctx.host.evaluate(() => trio.controls.device === 'keys'))
  ) {
    await ctx.host.keyboard.press('q')
    s = await ctx.tick(5)
  } else s = await press(ctx, people, 'special', 5)
  s = await sampled(s, 'dashed')
  for (const a of people) assert.ok(s.data.riders[a.seat].dashed, 'Dashed')
  return s
}

// Match the next correction to walking speed. Shorter bursts near a
// moving socket give the player time to adjust after a knockback.
async function approach(a, p, goal) {
  const range = distance(p, goal)
  if (range < 0.25) {
    await a.stop()
    return 4
  }
  await a.toward(p, goal)
  return Math.max(3, Math.floor(((range - 0.55) * 30) / 5.6))
}

export async function gate(ctx, start) {
  const { people, tick } = ctx
  const mouse =
    start.phase === 'play' &&
    (await ctx.host.evaluate(() => trio.controls.device === 'keys'))
  const held = new Set()
  async function hold(a, down) {
    if (held.has(a) === down) return
    if (down) held.add(a)
    else held.delete(a)
    if (mouse) {
      if (down) await a.page.mouse.down()
      else await a.page.mouse.up()
    } else await a.button('action', down)
  }
  let s = start
  // Pick up the assigned fuse if present. Hold the power on the socket
  // until any prerequisite is met, tracking the moving ones by sight.
  for (let pass = 0; pass < 80 && !allOn(s); pass++) {
    assert.equal(s.phase, start.phase)
    assert.equal(s.data.beat, start.data.beat)
    const turns = await Promise.all(
      people.map(async (a) => {
        const n = a.seat,
          p = s.players[n],
          d = s.data
        const role = d.roles[n],
          pad = d.pads[role]
        const parcel = d.parcels[role]
        const cast = !pad.on && !parcel && distance(p, pad) < 1.65
        const waiting = parcel && distance(p, parcel) < 1.35
        if (waiting || cast || pad.on) {
          await a.stop()
          await hold(a, cast)
          return pad.on ? 55 : 24
        }
        await hold(a, false)
        return approach(a, p, parcel || pad)
      }),
    )
    s = await tick(Math.min(58, ...turns))
  }
  await Promise.all(
    people.map(async (a) => {
      await hold(a, false)
      await a.stop()
    }),
  )
  assert.ok(allOn(s), 'Gate did not open: ' + JSON.stringify(s.data))
  for (const a of people) {
    assert.ok(s.data.riders[a.seat].used, 'Used assigned power')
    assert.ok(!s.players[a.seat].bot)
  }
  return s
}

export async function practice(ctx, shot = none) {
  const start = await ctx.now()
  assert.equal(start.phase, 'warm')
  await shot('practice')
  const launched = await launch(ctx, true)
  const ready = await gate(ctx, launched)
  assert.ok(ready.time > 0)
  console.log(
    'Practiced jump, dash and a joint power activation',
    ready.data.roles,
  )
  await ctx.tick(26 * 30)
  return ctx.sync('play', 1)
}

// Walk the outside lane to cross the hole, then turn in toward the zip.
// Read back the seat and gate each time as rollers can interrupt a turn.
async function cross(ctx, start) {
  const a = ctx.people[0]
  let s = start
  for (let pass = 0; pass < 60; pass++) {
    if (s.phase !== 'play' || s.data.beat !== start.data.beat) break
    const p = s.players[0],
      d = s.data
    if (d.riders[0].arrived) {
      await a.stop()
      // Pull trailing friends across once all three powers are connected.
      s = await press(ctx, [a], 'action', 5)
      continue
    }
    const x = d.lane * 6.5
    const goal =
      p.z < d.gap - d.span / 2 - 0.9 || d.patched
        ? d.exit
        : p.x * d.lane < 5.5
          ? { x, z: p.z }
          : { x, z: d.gap - 6 }
    s = await ctx.tick(Math.min(50, await approach(a, p, goal)))
  }
  await a.stop()
  assert.ok(
    s.phase === 'twist' || s.data.beat === start.data.beat + 1,
    'Crew missed the zip: ' + JSON.stringify(s.data),
  )
  return s
}

async function stretch(ctx, shot) {
  let s = await launch(ctx, false)
  await shot('dash')
  for (let i = 0; i < 10; i++) {
    assert.equal(s.phase, 'play')
    assert.equal(s.data.beat, i)
    if (i === 8) await shot('fuses')
    const opened = await gate(ctx, s)
    if (i === 0) await shot('powered')
    s = await cross(ctx, opened)
  }
  const end = await ctx.sync('twist', 1)
  assert.equal(end.winner, 'team')
  assert.ok(end.players.every((p) => p.rounds === 1))
  assert.ok(end.players.every((p) => p.score === 10 && p.stat === 10))
  console.log('Cleared all ten gates', {
    seconds: Math.round(end.data.elapsed),
    falls: end.data.riders[0].falls,
    plays: end.players[0].stat,
  })
}

async function trace(page) {
  await page.evaluate(() => {
    const seen = (window.spinEvents = new Set())
    window.addEventListener('keydown', (e) => seen.add(e.code))
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') seen.add('mouse' + e.button)
      if (e.pointerType === 'touch')
        seen.add(
          e.target.closest('[data-pt-button]')?.dataset.ptButton || 'stick',
        )
    })
  })
}

async function verify(page) {
  const { device, seen } = await page.evaluate(() => ({
    device: trio.controls.device,
    seen: [...window.spinEvents],
  }))
  if (device === 'keys') {
    for (const key of [
      'Space',
      'KeyW',
      'KeyQ',
      'KeyE',
      'Digit1',
      'mouse0',
      'mouse2',
    ])
      assert.ok(seen.includes(key), key)
  } else if (device === 'touch')
    assert.deepEqual(seen.sort(), [
      'action',
      'emote',
      'jump',
      'special',
      'stick',
    ])
  else assert.deepEqual(seen, [])
  console.log('Verified', device, seen)
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        const page = ctx.host
        await page.waitForSelector('.sc-goal', { timeout: wait.timeout })
        async function capture(label) {
          await shot(label)
          const hud = await page.evaluate(() => ({
            goal: document.querySelector('.sc-goal')?.textContent,
            crew: document.querySelector('.sc-crew')?.textContent,
            aim: document.querySelector('#aim').innerText,
            chapter: document.querySelector('#players').innerText,
            stats: trio.stats(),
          }))
          assert.ok(hud.goal && hud.crew && hud.aim)
          if (label !== 'practice') assert.equal(hud.chapter, 'Ch 1 • 1 / 6')
          if (page.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await trace(page)
        await lookAndWave(ctx)
        await practice(ctx, capture)
        await stretch(ctx, capture)
        await verify(page)
        await shot('twist')
      }),
    9522,
  )
