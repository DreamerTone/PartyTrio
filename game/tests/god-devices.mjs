// node tests/god-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Petty Gods'
export const seasons = 9
const powers = ['Rain', 'Seed', 'Cow', 'Bridge', 'Bolt', 'Frog']
const costs = [1, 1, 2, 2, 3, 5]
const tribe = (s, a) => s.data.tribes[a.seat]
const cell = ({ x, z }) =>
  (Math.round(x / 2.5) % 24) + 24 * (4 + Math.round(z / 2.5))

async function labels(page, action) {
  await page.waitForFunction(
    (name) =>
      ['jump', 'action', 'special'].every((key, i) => {
        const b = document.querySelector('[data-pt-button="' + key + '"]')
        return b && !b.hidden && b.ariaLabel === ['Home', name, 'Next'][i]
      }),
    action,
    wait,
  )
}

export async function home(ctx, people = ctx.people) {
  const s = await press(ctx, people, 'jump', 4)
  for (const a of people)
    assert.equal(cell(s.players[a.seat]), tribe(s, a).home, 'Flew home')
  return s
}

// Fly from each flag by an equal number of tiles. A westbound host crosses
// the longitude seam, while the other clouds stay in the middle of the map.
async function fly(ctx, dx, dz) {
  const { people } = ctx
  await Promise.all(people.map((a) => a.steer(Math.sign(dx), Math.sign(dz))))
  await ctx.tick(Math.round((30 * 2.5 * Math.hypot(dx, dz)) / 9))
  await Promise.all(people.map((a) => a.stop()))
  const s = await ctx.tick(3)
  for (const a of people) {
    const start = tribe(s, a).home
    const target = 24 * (4 + dz) + (((start % 24) + dx + 24) % 24)
    const p = s.players[a.seat]
    assert.ok(p.x >= 0 && p.x < 60 && Math.abs(p.z) <= 10)
    assert.equal(cell(p), target, 'Flight for ' + p.profile.name)
  }
  return s
}

// Use the keyboard shortcuts in practice and both mouse buttons in play.
async function tap(ctx, people, key, warm) {
  if (
    warm &&
    (await ctx.host.evaluate(() => trio.controls.device)) === 'keys'
  ) {
    await ctx.host.keyboard.press(key === 'action' ? 'e' : 'q')
    return ctx.tick(4)
  }
  return press(ctx, people, key, 4)
}

async function select(ctx, s, name) {
  const { people } = ctx
  const power = powers.indexOf(name)
  const warm = s.phase === 'warm'
  for (let j = 1; j < powers.length; j++) {
    const changing = people.filter((a) => tribe(s, a).power !== power)
    if (!changing.length) break
    const before = s
    s = await tap(ctx, changing, 'special', warm)
    // With three software-rendered windows, the guest's sampled control
    // can arrive one host snapshot later. Do not send a second press.
    for (
      let f = 0;
      f < 3 &&
      changing.some((a) => tribe(s, a).power === tribe(before, a).power);
      f++
    ) {
      console.log('Waiting for the sampled power change', f)
      s = await ctx.tick(2)
    }
    for (const a of changing)
      assert.equal(
        tribe(s, a).power,
        (tribe(before, a).power + 1) % powers.length,
      )
  }
  for (const a of people) assert.equal(tribe(s, a).power, power)
  return s
}

async function cast(ctx, s, name, shot) {
  const { people } = ctx
  const power = powers.indexOf(name)
  const warm = s.phase === 'warm'
  s = await select(ctx, s, name)
  // Wait for charge and the short cast cooldown in simulation time.
  const missing = Math.max(
    ...people.map((a) => costs[power] - tribe(s, a).charge),
  )
  const cooldown = Math.max(...people.map((a) => 30 * s.players[a.seat].cool))
  if (missing > 0 || cooldown > 0)
    s = await ctx.step(Math.max(cooldown, missing * 90) + 3)
  if (shot) await labels(ctx.host, name)
  const after = await tap(ctx, people, 'action', warm)
  for (const a of people) {
    const p = after.players[a.seat]
    const at = cell(p)
    const t = tribe(after, a)
    assert.equal(t.power, power)
    assert.equal(
      p.stat,
      s.players[a.seat].stat + 1,
      p.profile.name + ' ' + name + ' ' + t.note,
    )
    assert.ok(
      after.data.drops.some(
        (d) => d.owner === a.seat && d.power === power && d.at === at,
      ),
    )
    const tile = after.data.tiles[at]
    if (name === 'Rain') {
      assert.ok(tile.wet)
      if (after.data.arena === 1 && at === t.home)
        assert.ok(after.data.tiles[at + 24].ice, 'Rain froze the south channel')
    }
    if (name === 'Seed') assert.ok(tile.farm)
    if (name === 'Cow') assert.ok(tile.cow)
    if (name === 'Bridge') assert.ok(tile.bridge)
    if (name === 'Bolt') assert.ok(tile.fire, 'The rival forest caught fire')
  }
  if (name === 'Frog') {
    const owners = after.data.frogs.map((f) => f.owner)
    for (const a of people) assert.ok(owners.includes(a.seat))
    console.log('Independent frog casts from seats', owners)
  }
  if (shot) await shot(warm ? 'practice-' + name : name)
  return after
}

// Visit the striped island using the same controls as for a miracle.
// In a trio two voters are enough. Leave the last player on the sidelines.
export async function shrine(ctx, finish) {
  await home(ctx)
  const here = await fly(ctx, 0, 2)
  const voters = ctx.people.slice(0, Math.floor(ctx.people.length / 2) + 1)
  await Promise.all(
    voters.map((a) => labels(a.page, finish ? 'Finish' : 'Free')),
  )
  let s = here
  for (const [i, a] of voters.entries()) {
    s = await press(ctx, [a], 'action', 4)
    if (finish && i === voters.length - 1) break
    assert.equal(s.phase, finish ? 'play' : 'warm')
    assert.ok(tribe(s, a).vote)
    assert.equal(s.players[a.seat].stat, here.players[a.seat].stat)
  }
  return finish ? ctx.sync('results', 1) : s
}

export async function practice(ctx, shot, free = false) {
  const start = await ctx.now()
  assert.equal(start.phase, 'warm')
  const rain = await cast(ctx, start, 'Rain', shot)
  await select(ctx, rain, 'Seed')
  await cast(ctx, await fly(ctx, 1, 0), 'Seed', shot)
  const done = await home(ctx)
  for (const a of ctx.people) assert.equal(tribe(done, a).lesson, 31)
  if (free) await shrine(ctx, false)
  await ctx.step(26 * 30)
  const first = await ctx.sync('play', 1)
  assert.equal(first.data.free, free)
  for (const a of ctx.people) {
    assert.equal(first.players[a.seat].stat, 0)
    assert.equal(tribe(first, a).power, 0)
    assert.ok(!tribe(first, a).vote)
  }
  console.log('Practiced rain, switching, flight, planting and Home')
  return first
}

// Grow a farm and herd, bridge the north channel and attack a rival across
// the sea. Both touch sizes play the same route as the networked browsers.
export async function opening(ctx, s, shot) {
  await cast(ctx, s, 'Rain', shot)
  s = await cast(ctx, await fly(ctx, 1, 0), 'Seed', shot)
  await cast(ctx, s, 'Cow', shot)
  await home(ctx)
  await cast(ctx, await fly(ctx, 0, -3), 'Bridge', shot)
  await home(ctx)
  const west = -24 / s.players.length
  await cast(ctx, await fly(ctx, west + 2, 0), 'Bolt', shot)
  await home(ctx)
  await cast(ctx, await fly(ctx, west, 0), 'Frog', shot)
  return home(ctx)
}

export async function season(ctx, start, shot) {
  let s = start
  if (s.round === 1) s = await opening(ctx, s, shot)
  // Replant the home field after the frogs. In later seasons alternate
  // between the village and the island across the north channel.
  s = await cast(ctx, s, 'Rain')
  if (s.round === 1) s = await cast(ctx, s, 'Seed')
  else {
    await ctx.step(30 * 9)
    await cast(ctx, await fly(ctx, 0, -4), 'Rain')
    await home(ctx)
    s = await cast(ctx, await ctx.step(30 * 9), 'Rain')
    for (let i = 0; i < 3; i++)
      s = await cast(ctx, await ctx.step(30 * 11), 'Rain')
  }
  assert.ok(s.phase === 'play' && s.time > 0)
  await ctx.step(30 * (s.time + 1))
  const end = await ctx.sync(s.round === seasons ? 'results' : 'twist', s.round)
  for (const [i, p] of end.players.entries()) {
    assert.equal(p.score, end.data.tribes[i].pop)
    if (i < ctx.people.length)
      assert.equal(p.stat, start.players[i].stat + (s.round === 1 ? 8 : 6))
  }
  console.log(
    'Season',
    s.round,
    'arena',
    s.data.arena,
    'twist',
    s.twist,
    'population',
    end.players.map((p) => p.score),
    'casts',
    end.players.map((p) => p.stat),
  )
  return end
}

async function trace(page) {
  await page.evaluate(() => {
    const log = (window.inputLog = {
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
    log: window.inputLog,
  }))
  const { keys, mouse, taps } = log
  if (device === 'touch') {
    assert.ok(log.left && log.right)
    for (const word of ['Emote', 'Home', 'Next', ...powers])
      assert.ok(taps.includes(word), word)
    assert.deepEqual([...keys, ...mouse], [])
  } else if (device === 'keys') {
    for (const key of [
      'KeyA',
      'KeyW',
      'KeyD',
      'KeyE',
      'KeyQ',
      'Space',
      'Digit1',
    ])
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

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        const page = ctx.host
        async function capture(label) {
          await shot(label)
          const hud = await page.evaluate(() => {
            const s = trio.state
            const t = s.data.tribes[0]
            const read = (selector) =>
              document.querySelector(selector)?.textContent
            return {
              power: read('.pg-power'),
              mode: read('.pg-mode'),
              pop: read('.pg-pop'),
              selected: t.power,
              population: t.pop,
              phase: s.phase,
              stats: trio.stats(),
            }
          })
          assert.equal(hud.mode, hud.phase === 'warm' ? 'Practice' : 'Race')
          assert.equal(hud.power, powers[hud.selected])
          assert.equal(hud.pop, String(hud.population))
          if (page.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await trace(page)
        await lookAndWave(ctx)
        const first = await practice(ctx, capture)
        await season(ctx, first, capture)
        await verify(page)
        await shot('twist')
      }),
    9522,
  )
