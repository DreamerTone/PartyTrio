// node tests/melt-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Meltdown'
export const stops = 9
const skip = async () => {}
const crew = (s, a) => s.data.crew[a.id]
const role = (s, a) => (s.players.length === 2 ? a.seat * 2 : a.seat)
const speed = 7

async function labels(ctx, s) {
  await Promise.all(
    ctx.people.map((a) =>
      a.page.waitForFunction(
        (role) => {
          const label = (key) =>
            document.querySelector('[data-pt-button="' + key + '"]')?.ariaLabel
          return (
            document.querySelector('.mt-head') &&
            label('jump') === 'Jump' &&
            label('action') === (['Blast', 'Shove', 'Spray'][role] ?? 'Take') &&
            label('special') === (['Triple', 'Shield', 'Freeze'][role] ?? '')
          )
        },
        crew(s, a).role,
        wait,
      ),
    ),
  )
}

// The outer players guard the sides. Cone takes the front on curved roads.
function lane(s, a, truck) {
  const side = crew(s, a).role - 1
  return {
    x: truck.x + side * 2.35,
    z: truck.z + (s.round >= 2 ? -2.7 : side ? -0.5 : 3.1),
  }
}

async function prepare(ctx, start, shot, lag) {
  const { people, walk } = ctx
  const vote = Number(start.round === 3 || start.round === 6)
  if (start.round < 2) await labels(ctx, start)
  assert.ok(start.data.prep > 0)
  let s = await press(ctx, people, 'action', 5)
  for (const a of people)
    assert.equal(crew(s, a).role, role(s, a), 'Took the tool at this stand')
  if (s.round < 2) await labels(ctx, s)
  if (!s.round) await shot('tools')
  if (s.round >= 2) {
    const { gates, forks } = await ctx.host.evaluate(async () => {
      const { gates, forks } =
        await import('/PartyTrio/src/games/meltdown/rules.ts')
      return { gates, forks }
    })
    const gate = (a) => (people.length === 1 ? vote : [0, vote, 1][role(s, a)])
    if (people.length === 1 && vote)
      s = await walk(people, { x: gates[1].x, z: s.players[0].z }, 0.75)
    s = await walk(people, (a) => gates[gate(a)], 0.9)
    for (const a of people) assert.equal(crew(s, a).upgrade, gate(a))
    s = await walk(people, (a) => forks[gate(a)], 0.8)
    // On the far side of the truck, cross the lane to change the route vote.
    if (people.length === 2 && vote) s = await walk(people, forks[vote], 0.8)
    for (const a of people)
      assert.equal(
        crew(s, a).vote,
        people.length === 2 && vote ? vote : gate(a),
      )
    s = await walk(
      people,
      (a) => ({
        x: crew(s, a).vote ? 2.15 : -2.15,
        z: 14.2,
      }),
      0.55,
    )
  } else s = await walk(people, (a) => lane(s, a, s.data.truck), 0.74)
  assert.ok(s.data.prep > 0, 'Reached the truck before departure')
  s = await ctx.step(Math.ceil(30 * s.data.prep) + 2)
  if (s.round >= 2) assert.equal(s.data.route, vote)
  if (lag) {
    await lag(ctx, s)
    s = await ctx.now()
  }
  if (s.round < 2) {
    s = await press(ctx, people, 'jump', 6)
    for (const a of people)
      assert.ok(crew(s, a).jump && s.players[a.seat].y > 0, 'Jumped')
    s = await press(ctx, people, 'special', 5)
    for (const a of people)
      assert.ok(crew(s, a).special && crew(s, a).power > 0, 'Used power')
    if (!s.round) await shot('jump')
  }
  return s
}

// Compensate for the physical dead zone so a partly tilted stick keeps
// pace with the truck. Rotate the desired velocity into the current view.
async function steer(a, player, goal, frames, touch) {
  const yaw = await a.page.evaluate(() => trio.controls.yaw)
  const x = goal.x - player.x,
    z = goal.z - player.z
  const dist = Math.hypot(x, z)
  const dead = touch ? 0.065 : 0.17
  const amount = dead + (1 - dead) * Math.min(1, (dist * 30) / (speed * frames))
  const k = dist > 0.001 ? amount / dist : 0
  const dx = (x * Math.cos(yaw) - z * Math.sin(yaw)) * k
  const dz = (z * Math.cos(yaw) + x * Math.sin(yaw)) * k
  if (!touch) {
    await Promise.all([a.steer(dx, dz), a.button('action', true)])
    return async () => Promise.all([a.stop(), a.button('action', false)])
  }
  // Two real contacts. One thumb guides the helper while the other holds
  // the attack through several cooldowns, without injecting input samples.
  const { page } = a
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const { width, height } = page.viewportSize()
  const radius = await page
    .locator('.pt-stick')
    .evaluate((el) => el.offsetWidth * 0.38)
  const box = await page.locator('[data-pt-button="action"]').boundingBox()
  const left = { id: 1, x: width * 0.13, y: height * 0.6 }
  const right = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const tilt = { id: 1, x: left.x + radius * dx, y: left.y + radius * dz }
  await send('touchStart', left)
  await send('touchMove', tilt)
  await send('touchStart', tilt, right)
  await page.waitForFunction(
    () => trio.controls.holdingAction && !!trio.controls.thumb,
    null,
    wait,
  )
  return async () => {
    await send('touchEnd')
    await cdp.detach()
  }
}

async function move(ctx, s, goals, frames, device, jump) {
  const { people } = ctx
  const ready = people.filter((a) => !crew(s, a).power)
  if (device === 'keys') {
    const [a] = people
    if (jump) await a.tap('jump')
    if (ready.length) await a.button('special', true)
    await a.button('action', true)
    // Keyboard speed is digital. Run a short distance, then defend in
    // place until the truck catches up, still holding E throughout.
    const p = s.players[0]
    const run = Math.min(frames, Math.round(((p.z - goals[0].z) * 30) / speed))
    let after
    if (run >= 2) {
      await a.steer(0, -1)
      after = await ctx.tick(run)
      await a.stop()
    }
    if (
      !after ||
      (after.phase === s.phase && !after.data.finished && frames > run)
    )
      after = await ctx.tick(frames - Math.max(0, run))
    await a.button('action', false)
    if (ready.length) await a.button('special', false)
    return after
  }
  const touch = device === 'touch'
  if (jump)
    await Promise.all(
      people.map((a) => (touch ? a.tap('jump') : a.button('jump', true))),
    )
  await Promise.all(
    ready.map((a) => (touch ? a.tap('special') : a.button('special', true))),
  )
  const release = await Promise.all(
    people.map((a) =>
      steer(a, s.players[a.seat], goals[a.seat], frames, touch),
    ),
  )
  const after = await ctx.tick(frames)
  await Promise.all(release.map((stop) => stop()))
  if (!touch) await Promise.all(ready.map((a) => a.button('special', false)))
  if (jump && !touch)
    await Promise.all(people.map((a) => a.button('jump', false)))
  return after
}

export async function escort(ctx, start, shot = skip, lag) {
  const { people, host } = ctx
  let s = await prepare(ctx, start, shot, lag)
  const { device, seconds, path, waveSpeed } = await host.evaluate(async () => {
    const { path, driveTime, waveSpeed } =
      await import('/PartyTrio/src/games/meltdown/rules.ts')
    const s = trio.state
    const line = Array.from({ length: 101 }, (_, i) =>
      path(s.data.route, i / 100),
    )
    return {
      device: trio.controls.device,
      seconds: driveTime(s),
      path: line,
      waveSpeed,
    }
  })
  let boss = false,
    halfway = false
  const warm = start.phase === 'warm'
  for (let i = 0; i < 40 && !s.data.finished && s.phase === start.phase; i++) {
    const d = s.data
    boss ||= d.enemies.some((e) => e.boss)
    // Stop the clock burst just before an incoming wave reaches the first
    // player. Leap together so even the rear guard clears the crest.
    const front = Math.min(...people.map((a) => s.players[a.seat].z))
    const wave =
      d.wave !== -99 && d.wave < front ? d.wave : -24 - d.surge * waveSpeed
    const eta = (front - wave) / (waveSpeed + 34 / seconds)
    const jump = eta < 0.46
    const frames = Math.max(
      2,
      Math.min(
        device === 'keys' ? 108 : 132,
        Math.ceil(s.time * 30),
        jump ? 132 : Math.round((eta - 0.27) * 30),
      ),
    )
    const t = Math.min(1, d.progress + frames / (seconds * 30))
    const goals = people.map((a) => lane(s, a, path[Math.round(t * 100)]))
    s = await move(ctx, s, goals, frames, device, jump)
    if (!i) {
      for (const a of people) {
        assert.ok(
          crew(s, a).used && crew(s, a).escorted > 0,
          'Attacked from the escort ring',
        )
      }
      assert.ok(s.data.progress > 0, 'Truck moved')
      if (warm) {
        // A single tap also sets used. After four seconds the cooldown is
        // still running only if the held button fired more than once.
        for (const a of people)
          assert.ok(s.players[a.seat].cool > 0, 'Repeated attack')
        await shot('practice')
        console.log(
          'Practiced tool selection, jump, power and held attack while escorting',
        )
        await ctx.tick(26 * 30)
        return ctx.sync('play', 1)
      }
    }
    if (!halfway && s.data.progress >= 0.5) {
      halfway = true
      await shot('escort')
    }
  }
  if (s.phase === 'play') await ctx.tick(120)
  const end = await ctx.sync(
    start.round === stops ? 'results' : 'twist',
    start.round,
  )
  assert.ok(end.data.finished)
  for (const p of end.players)
    assert.equal(p.rounds, start.players[0].rounds + Number(end.data.won))
  console.log(
    'Stop',
    start.round,
    end.data.reason,
    Math.round(100 * end.data.progress) + '%',
    'heat',
    Math.round(end.data.heat),
    'escorted',
    people.map((a) => Math.round(crew(end, a).escorted)),
    'kills',
    people.map((a) => crew(end, a).kills),
    'combos',
    end.data.combos,
    boss ? 'boss encountered' : '',
  )
  if (start.round === 1) {
    assert.ok(end.data.won, 'Delivered the opening truck')
    for (const a of people) assert.ok(crew(end, a).escorted > seconds / 2)
  }
  if (start.round === stops) assert.ok(boss, 'Faced the beach boss')
  return end
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        const capture = async (label) => {
          await shot(label)
          const { stats, meters, cold, trip } = await ctx.host.evaluate(() => ({
            stats: trio.stats(),
            meters: [...document.querySelectorAll('.mt-bar b')].map(
              (el) => el.innerText,
            ),
            cold: Math.ceil(100 - trio.state.data.heat),
            trip: Math.ceil(100 * trio.state.data.progress),
          }))
          assert.deepEqual(meters, ['Cold ' + cold + '%', 'Trip ' + trip + '%'])
          if (ctx.host.viewportSize().width === 844)
            assert.ok(stats.calls < 150 && stats.triangles < 150000)
        }
        await lookAndWave(ctx)
        const start = await escort(ctx, await ctx.now(), capture)
        await escort(ctx, start, capture)
      }),
    9522,
  )
