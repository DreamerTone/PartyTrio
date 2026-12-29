// node tests/job-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Inside Job'
export const jobs = 9
const door = (s, n) => s.data.doors.find((d) => d.num === n)
const crew = (s, a) => s.data.crew[a.seat]
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)

async function labels(a, jump, action, special) {
  await a.page.waitForFunction(
    (words) =>
      ['jump', 'action', 'special'].every((key, i) => {
        const button = document.querySelector('[data-pt-button="' + key + '"]')
        return (
          !words[i] ||
          (button && !button.hidden && button.ariaLabel === words[i])
        )
      }),
    [jump, action, special],
    wait,
  )
}

// After the role swap use each player's own camera. The drone uses map
// coordinates. The runners' sticks have to turn with their cameras.
async function travel(ctx, s, a, ...route) {
  const r = crew(s, a)
  const flying = s.data.op === a.seat
  const speed =
    (flying ? 10 : (r.carry >= 0 ? 5.4 : 6.8) * (r.sneak ? 0.53 : 1)) *
    (s.twist === 1 ? 1.45 : 1)
  for (const target of route) {
    for (let i = 0; i < 4; i++) {
      const p = s.players[a.seat]
      const length = distance(p, target)
      if (length < 0.58 || crew(s, a).busts > r.busts || s.time < 2) break
      if (flying)
        await a.steer((target.x - p.x) / length, (target.z - p.z) / length)
      else await a.toward(p, target)
      s = await ctx.tick(
        Math.round(30 * Math.min(s.time - 1.5, length / speed)),
      )
      if (distance(s.players[a.seat], p) < 0.1) break
    }
  }
  await a.stop()
  return s
}

async function begin(ctx, s, shot) {
  const { people } = ctx
  const pilot = people[s.data.op]
  const runners = people.filter((a) => a !== pilot)
  if (s.round < 3)
    await Promise.all(
      people.map((a) =>
        a === pilot
          ? labels(a, 'Ping', 'Open 2', 'Dark')
          : labels(a, 'Jump', 'Grab', 'Sneak'),
      ),
    )
  s = await press(ctx, people, 'jump', 5)
  for (const a of runners)
    assert.ok(crew(s, a).jumped && s.players[a.seat].y > 0, 'Jumped')
  if (pilot) {
    assert.ok(s.data.pingTime > 0)
    assert.ok(distance(s.data.ping, door(s, 2)) < 0.1)
  }
  // The solo keyboard test uses E/Q in practice and mouse clicks in play.
  const keys =
    !s.round &&
    shot &&
    (await ctx.host.evaluate(() => trio.controls.device)) === 'keys'
  if (keys) {
    await ctx.host.keyboard.press('q')
    s = await ctx.tick(4)
  } else s = await press(ctx, people, 'special', 4)
  for (const a of runners) assert.ok(crew(s, a).sneak)
  if (pilot) {
    assert.ok(s.data.darkTime > 0 && s.data.cooldown > 0)
    assert.ok(distance(s.data.dark, door(s, 2)) < 0.1)
    if (keys) {
      await ctx.host.keyboard.press('e')
      s = await ctx.tick(4)
    } else if (!door(s, 2).open) s = await press(ctx, [pilot], 'action', 4)
    assert.ok(crew(s, pilot).used)
  }
  assert.ok(door(s, 2).open, 'Opened the central door')
  if (shot)
    await shot(
      s.round === 0 ? 'practice-' + s.data.op : pilot ? 'van' : 'sneak',
    )
  return s
}

// Stop just short of the display, lift the small prize and reverse course.
// In the bakery leap over the oven on both legs of the side trip.
async function steal(ctx, s, a, num, shot) {
  const caught = crew(s, a).busts
  const gate = door(s, num)
  const index = [2, 1, 3].indexOf(num)
  const item = s.data.loot[index]
  const direct = num === 2 && s.round <= 1
  const oven = num !== 2 && s.data.ovens.length > 0
  const path = direct
    ? []
    : [
        { x: gate.x, z: 7.5 },
        { x: gate.x, z: 3.7 },
      ]
  const near = { x: item.x, z: item.z + (oven ? 0 : 1.3) }
  if (item.z < -4) {
    // The prize in the mansion and bakery is behind a second lock.
    // Sprint through the two gates before either one locks again.
    const rear = door(s, item.x < 0 ? 4 : 5)
    const pilot = ctx.people[s.data.op]
    if (pilot) {
      s = await travel(ctx, s, pilot, rear)
      s = await press(ctx, [pilot], 'action', 3)
      assert.ok(door(s, rear.num).open)
    }
    s = await press(ctx, [a], 'special', 3)
    path.push(
      { x: gate.x, z: -2.6 },
      { x: rear.x, z: -2.6 },
      { x: rear.x, z: -5.5 },
    )
  }
  if (oven) {
    s = await travel(ctx, s, a, ...path)
    if (crew(s, a).caught) return s
    if (crew(s, a).sneak) s = await press(ctx, [a], 'special', 3)
    s = await press(ctx, [a], 'jump', 2)
  }
  s = await travel(ctx, s, a, ...(oven ? [] : path), near)
  if (crew(s, a).busts > caught || distance(s.players[a.seat], item) > 2.25)
    return s
  if (shot) await labels(a, 'Jump', 'Grab')
  s = await press(ctx, [a], 'action', 3)
  if (crew(s, a).caught) return s
  assert.equal(crew(s, a).carry, index)
  assert.deepEqual(s.data.loot[index].carriers, [a.seat])
  if (shot) {
    await labels(a, 'Jump', 'Drop', 'Run')
    await shot(s.round ? 'carry' : 'practice-carry')
    if (!s.round) {
      s = await press(ctx, [a], 'action', 3)
      assert.equal(crew(s, a).carry, -1)
      assert.deepEqual(s.data.loot[index].carriers, [])
      s = await press(ctx, [a], 'action', 3)
      assert.equal(crew(s, a).carry, index)
    }
  }
  if (oven) {
    if (!s.players[a.seat].ground) s = await ctx.tick(35)
    if (crew(s, a).caught) return s
    s = await press(ctx, [a], 'jump', 2)
  }
  const back = await travel(ctx, s, a, ...path.reverse(), s.data.exit)
  if (back.data.loot[index].banked) {
    assert.equal(crew(back, a).carry, -1)
    assert.ok(back.data.bank >= s.data.bank + item.value)
    if (shot && s.round) await shot('bank')
  }
  return back
}

export async function practice(ctx, shot) {
  let s = await ctx.now()
  const seats = s.players.length
  for (let i = 0; i < Math.max(2, ctx.people.length); i++) {
    assert.equal(s.phase, 'warm')
    assert.equal(s.data.op, i)
    s = await begin(ctx, s, shot)
    const runner = ctx.people.find((a) => a.seat !== i)
    if (runner) {
      s = await steal(ctx, s, runner, 2, shot)
      assert.ok(
        s.data.loot[0].banked && crew(s, runner).grabs > 0,
        'Carried the central prize out in practice',
      )
    }
    const next = 25 * (1 - (i + 1) / seats)
    s = await ctx.tick((s.time - next) * 30 + 3)
  }
  if (s.phase === 'warm') await ctx.step(800)
  const first = await ctx.sync('play', 1)
  assert.equal(first.data.bank, 0)
  for (const p of first.players) assert.deepEqual([p.stat, p.rounds], [0, 0])
  console.log('Practiced door, blackout, ping, sneak, jump and banking')
  return first
}

export async function heist(ctx, start, shot) {
  const { people } = ctx
  const pilot = people[start.data.op]
  const runners = people.filter((a) => a !== pilot)
  let s = await begin(ctx, start, shot)
  if (runners.length) s = await steal(ctx, s, runners[0], 2, shot)
  if (pilot) {
    // Open a side entrance for the second prize. In solo, give both
    // helpers their own lane. In a pair, the first runner makes two trips.
    const side = start.round % 2 ? 3 : 1
    for (const num of [side, 4 - side]) {
      if (s.time < 12 || s.data.bank >= s.data.quota) break
      const a = num === side ? runners.at(-1) : runners[0]
      if (a) {
        if (crew(s, a).caught) s = await ctx.tick(55)
        // A lock may have closed behind the returning runner. Get them
        // through the central gate before going to the other wing.
        if (s.players[a.seat].z < 5.5) {
          const gate = door(s, 2)
          s = await travel(ctx, s, pilot, gate)
          if (!door(s, 2).open) s = await press(ctx, [pilot], 'action', 3)
          s = await travel(
            ctx,
            s,
            a,
            { x: gate.x, z: 3.7 },
            { x: gate.x, z: 7.5 },
            s.data.exit,
          )
          if (s.players[a.seat].z < 5.5 || s.time < 12) continue
        }
        // Wait outside until the lights can go out. The lock starts
        // counting down immediately when the pilot opens this door.
        s = await travel(ctx, s, a, { x: door(s, num).x, z: 7.5 })
        if (!s.data.ovens.length && !crew(s, a).sneak)
          s = await press(ctx, [a], 'special', 3)
      }
      s = await travel(ctx, s, pilot, door(s, num))
      if (a && s.time - s.data.cooldown < 7) break
      if (a && s.data.cooldown) s = await ctx.tick(30 * s.data.cooldown + 3)
      s = await press(ctx, [pilot], 'action', 4)
      assert.ok(door(s, num).open, 'Unlocked door ' + num)
      if (shot && num === side) await shot('wing')
      if (a) {
        s = await press(ctx, [pilot], 'special', 3)
        assert.ok(s.data.darkTime && distance(s.data.dark, door(s, num)) < 1)
        s = await steal(ctx, s, a, num)
      }
    }
  }
  // An alternate operator stays on the move after unlocking the wings.
  // Revisit expired doors and cut the lights near occupied passages.
  if (pilot && !runners.length && process.argv.includes('--patrol')) {
    let reopened = 0
    const entered = new Set(
      s.data.doors.filter((q) => q.open).map((q) => q.num),
    )
    for (let visit = 0; visit < 46 && s.time > 3; visit++) {
      const waiting = s.data.doors.filter((q) => !q.open)
      if (!waiting.length) {
        s = await ctx.tick(38)
        continue
      }
      const target = waiting.find((q) => q.num === 2) ?? waiting[0]
      s = await travel(ctx, s, pilot, target)
      if (distance(s.players[pilot.seat], target) > 2 || s.time < 2) break
      s = await press(ctx, [pilot], 'action', 4)
      assert.ok(door(s, target.num).open)
      reopened += Number(entered.has(target.num))
      entered.add(target.num)
      if (!s.data.cooldown) s = await press(ctx, [pilot], 'special', 3)
    }
    console.log(
      'Pilot visited',
      entered.size,
      'gates, reopened',
      reopened,
      'banked',
      s.data.bank,
    )
    assert.equal(entered.size, 5)
    assert.ok(reopened > 0)
  }
  await ctx.tick(30 * (s.time + 3))
  const end = await ctx.sync(
    start.round === jobs ? 'results' : 'twist',
    start.round,
  )
  const { bank, quota, op, summary, arena, crew: team } = end.data
  assert.ok(summary)
  const won = bank >= quota
  if (start.round < jobs) {
    assert.equal(end.news, summary)
    assert.equal(end.winner, won ? 'team' : '')
  }
  for (const [i, p] of end.players.entries()) {
    assert.equal(p.rounds, start.players[i].rounds + Number(won))
    assert.equal(p.score, bank)
  }
  assert.equal(end.players[op].stat, start.players[op].stat + bank)
  console.log(
    'Job',
    start.round,
    'arena',
    arena,
    'twist',
    start.twist,
    'van',
    end.players[op].profile.name,
    summary,
    'grabs',
    team.map((m) => m.grabs),
    'catches',
    team.map((m) => m.busts),
  )
  return end
}

export async function vote(ctx, end, device = 'keys') {
  // Alternate the two options so all six reach the building in nine jobs.
  const choice = end.round % 2
  await Promise.all(
    ctx.pages.map(async (page) => {
      assert.equal(await page.locator('.pt-twist:enabled').count(), 2)
      if (device === 'touch') await page.tap('[data-choice="' + choice + '"]')
      else if (device === 'keys') await page.keyboard.press(choice ? 'q' : 'e')
      else {
        const a = ctx.people[0]
        const key = choice ? 'special' : 'action'
        await a.button(key, true)
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r())),
            ),
        )
        await a.button(key, false)
      }
    }),
  )
  await ctx.tick(4)
  await ctx.host.waitForFunction(
    (v) => trio.state.players.every((p) => p.bot || p.vote === v),
    String(choice),
    wait,
  )
  await ctx.step(330)
  const next = await ctx.sync('play', end.round + 1)
  assert.equal(next.twist, end.options[choice])
  for (const [i, p] of next.players.entries())
    assert.equal(p.stat, end.players[i].stat)
  return next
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
        const b = e.target.closest('[data-pt-button]')
        if (b) log.taps.push(b.ariaLabel)
      }
    })
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') return
      if (e.clientX < innerWidth / 2) log.left++
      else log.right++
    })
  })
}

async function verify(page, device) {
  const log = await page.evaluate(() => window.inputLog)
  const { keys, mouse, taps } = log
  if (device === 'touch') {
    assert.ok(log.left && log.right)
    for (const word of [
      'Emote',
      'Ping',
      'Open 2',
      'Dark',
      'Jump',
      'Sneak',
      'Grab',
      'Drop',
    ])
      assert.ok(taps.includes(word), word)
    assert.deepEqual([...keys, ...mouse], [])
  } else if (device === 'keys') {
    for (const code of ['KeyW', 'KeyD', 'Space', 'Digit1', 'KeyE', 'KeyQ'])
      assert.ok(keys.includes(code), code)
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
        const device = await page.evaluate(() => trio.controls.device)
        const capture = async (label) => {
          await shot(label)
          const hud = await page.evaluate(() => ({
            role: document.querySelector('.ij-role')?.textContent,
            haul: document.querySelector('.ij-haul')?.textContent,
            stats: trio.stats(),
            d: trio.state.data,
          }))
          assert.equal(hud.role, hud.d.op === 0 ? 'Van' : 'Runner')
          assert.equal(hud.haul, hud.d.bank + '/' + hud.d.quota)
          if (page.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await trace(page)
        await lookAndWave(ctx)
        const first = await practice(ctx, capture)
        const end = await heist(ctx, first, capture)
        assert.equal(end.data.op, 0)
        const second = await vote(ctx, end, device)
        assert.equal(second.data.op, 1)
        await heist(ctx, second, capture)
        await verify(page, device)
      }),
    9522,
  )
