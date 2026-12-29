// node tests/rigged-devices.mjs [phone|ipad|keyboard|controller]
// Also drives the roles in rigged-matches.mjs. Every action goes through the
// device bindings. The development clock only advances the host simulation.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'

export const game = 'Rigged'
export const wait = { polling: 35, timeout: 18000 }
export function setup() {
  window.pad = {
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  }
  navigator.getGamepads = () => [pad]
}

async function actor(page, device, seat) {
  const { width, height } = page.viewportSize()
  const touch = device === 'touch'
  const cdp = touch ? await page.context().newCDPSession(page) : null
  const finger = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const origin = { x: width * 0.13, y: height * 0.6 }
  let down = false
  const keys = new Set()
  const id = await page.evaluate(() => trio.id)
  async function steer(x, z) {
    if (touch) {
      if (!x && !z) {
        if (down) await finger('touchEnd')
        down = false
      } else {
        if (!down) await finger('touchStart', origin)
        down = true
        await finger('touchMove', {
          x: origin.x + 64 * x,
          y: origin.y + 64 * z,
        })
      }
    } else if (device === 'pad') {
      await page.evaluate(([x, z]) => (pad.axes = [x, z, 0, 0]), [x, z])
    } else {
      const dir = { w: z < -0.38, a: x < -0.38, s: z > 0.38, d: x > 0.38 }
      for (const k of keys)
        if (!dir[k]) {
          await page.keyboard.up(k)
          keys.delete(k)
        }
      for (const k in dir)
        if (dir[k] && !keys.has(k)) {
          await page.keyboard.down(k)
          keys.add(k)
        }
    }
  }
  const stop = () => steer(0, 0)
  async function toward(p, goal) {
    const yaw = await page.evaluate(() => trio.controls.yaw)
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      r = distance(p, goal)
    const x = (goal.x - p.x) / r,
      z = (goal.z - p.z) / r
    await steer(c * x - s * z, s * x + c * z)
  }
  async function button(key, pressed) {
    if (touch) {
      if (!pressed) return finger('touchEnd')
      await stop()
      const control = page.locator('[data-pt-button="' + key + '"]')
      await control.waitFor({ state: 'visible', timeout: 4500 })
      const { x, y, width, height } = await control.boundingBox()
      await finger('touchStart', { x: x + width / 2, y: y + height / 2 })
    } else if (device === 'pad') {
      const n = { jump: 0, special: 1, action: 2 }[key]
      await page.evaluate(
        ([n, v]) => (pad.buttons[n] = { pressed: v, value: +v }),
        [n, pressed],
      )
    } else {
      const k = { action: 'e', special: 'q', jump: 'Space' }[key]
      if (pressed) await page.keyboard.down(k)
      else await page.keyboard.up(k)
    }
  }
  async function tap(key) {
    if (device === 'keys' && key !== 'jump') {
      await page.mouse.click(width * 0.5, height * 0.52, {
        button: key === 'action' ? 'left' : 'right',
      })
    } else {
      await button(key, true)
      if (device === 'pad')
        await page.evaluate(() => new Promise((r) => setTimeout(r, 70)))
      await button(key, false)
    }
  }
  return { id, seat, page, steer, stop, toward, button, tap }
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export async function session(pages, device, game = 'Rigged') {
  const host = pages[0]
  const people = await Promise.all(pages.map((p, n) => actor(p, device, n)))
  const now = () => host.evaluate(() => trio.state)
  const door = await host.evaluate(async (name) => {
    const { doors, open } = await import('/PartyTrio/src/kit/types.ts')
    return open.includes(name) && doors.find((d) => d.name === name)
  }, game)
  assert.ok(door, 'Missing door for ' + game)
  const manual = (enabled) =>
    host.evaluate(
      ([enabled, network]) => {
        clearInterval(window.heartbeat)
        trio.manual(enabled)
        // Retain live host snapshots for guest connections while awaiting input.
        if (enabled && network)
          window.heartbeat = setInterval(() => {
            if (performance.now() - (window.lastStep || 0) > 600)
              trio.advance(2)
          }, 350)
      },
      [enabled, pages.length > 1],
    )
  async function step(frames) {
    const checkpoint = await host.evaluate(
      (n) => {
        const { frame, phase } = trio.state
        window.lastStep = performance.now()
        trio.advance(n)
        return { goal: frame + n, phase }
      },
      Math.max(2, Math.ceil(frames)),
    )
    await host.waitForFunction(
      ({ goal, phase }) =>
        trio.state.frame >= goal || trio.state.phase !== phase,
      checkpoint,
      wait,
    )
    return now()
  }
  async function tick(frames = 7) {
    // Wait in the browser's timer queue so a long frame cannot race past
    // the input sampler while the test driver runs on another thread.
    if (pages.length === 1)
      await host.evaluate(() => new Promise((r) => setTimeout(r, 50)))
    else
      await Promise.all(
        pages.map((p) =>
          p.evaluate(() => new Promise((r) => setTimeout(r, 145))),
        ),
      )
    return step(frames)
  }
  async function sync(phase, round, stage) {
    await Promise.all(
      pages.map((p) =>
        p.waitForFunction(
          ({ phase, round, game, stage }) => {
            const s = window.trio?.state
            if (!s || s.phase !== phase || s.round !== round) return false
            if (phase === 'board')
              return (
                !s.game &&
                document.querySelector('#place')?.textContent ===
                  'The Boardwalk' &&
                !document.querySelector('.pt-end')
              )
            if (s.game !== game || (stage && s.data.stage !== stage))
              return false
            if (phase === 'twist')
              return document.querySelectorAll('.pt-twist').length === 2
            if (phase === 'results') return !!document.querySelector('.pt-end')
            return (
              trio.controls.enabled &&
              document.querySelector('#place')?.textContent === game &&
              (phase === 'play' || s.data.started)
            )
          },
          { phase, round, game, stage },
          wait,
        ),
      ),
    )
    return now()
  }
  // Stop each player at their own destination. Drive everybody else together,
  // re-reading camera yaw between steps to accommodate touch auto-settling.
  async function walk(people, goal, radius = 1.56, speed = 7) {
    const point = (a) => (typeof goal === 'function' ? goal(a) : goal)
    let s = await now()
    for (let attempt = 0; attempt < 18; attempt++) {
      const jobs = people.map((a) => ({
        a,
        p: s.players[a.seat],
        r: distance(s.players[a.seat], point(a)),
      }))
      const moving = jobs.filter((j) => j.r > radius)
      await Promise.all(
        jobs.map(({ a, p, r }) =>
          r > radius ? a.toward(p, point(a)) : a.stop(),
        ),
      )
      if (!moving.length) {
        s = await tick(4)
        if (
          people.every(
            (a) => distance(s.players[a.seat], point(a)) <= radius + 0.22,
          )
        )
          return s
      } else {
        // Estimate the next steering correction from the current walking
        // pace. The game still applies acceleration and collisions.
        const eta = Math.min(
          ...moving.map(({ r }) => ((r - radius * 0.53) * 30) / speed),
        )
        s = await tick(Math.min(56, Math.max(3, Math.floor(eta))))
      }
    }
    assert.fail(
      'Missed station ' +
        JSON.stringify(people.map((a) => [point(a), s.players[a.seat]])),
    )
  }
  async function tap(people, key = 'action', frames = 8) {
    await Promise.all(people.map((a) => a.tap(key)))
    return tick(frames)
  }
  async function enter() {
    await manual(true)
    const route =
      door.z < 0 && Math.abs(door.x) < 12
        ? [{ x: 5, z: 1 }, { x: 5, z: -7 }, door]
        : [door]
    for (const goal of route) await walk(people, goal, 1.65)
    assert.ok(
      (await now()).players.filter((p) => !p.bot).every((p) => p.vote === game),
    )
    await step(65)
    await step(2)
    return sync('warm', 0)
  }
  return {
    host,
    pages,
    people,
    now,
    manual,
    step,
    tick,
    sync,
    door,
    walk,
    tap,
    enter,
  }
}

// Device dimensions, real gestures and screenshots are common to each game.
// The callback always starts inside the game's actual Boardwalk doorway.
export async function devices(launch, game, play) {
  const screens = [
    ['phone', 844, 390, 'touch'],
    ['ipad', 1180, 820, 'touch'],
    ['keyboard', 1152, 720, 'keys'],
    ['controller', 1152, 720, 'pad'],
  ].filter(([name]) => !process.argv[2] || process.argv[2] === name)
  assert.ok(screens.length, 'Unknown test device')
  const slug = game.toLowerCase().replaceAll(' ', '-')
  for (const [name, w, h, device] of screens) {
    console.log(game, name, w, h)
    const page = await launch(w, h, device === 'touch', setup)
    await page.evaluate(() => {
      const frame = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (fn) =>
        frame(() => setTimeout(() => fn(performance.now()), 170))
    })
    if (device === 'touch') await page.tap('#solo')
    else await page.click('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
      null,
      wait,
    )
    const ctx = await session([page], device, game)
    const shot = async (label) => {
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      )
      await page.screenshot({
        path: 'test-results/' + slug + '-' + name + '-' + label + '.png',
      })
      console.log(label, await page.evaluate(() => trio.stats()))
    }
    await ctx.enter()
    await play(ctx, shot)
    assert.equal(await page.evaluate(() => trio.controls.device), device)
    await page.context().browser().close()
  }
}

const racer = (s, a) => s.data.racers[a.id]
const own = (s, a) =>
  s.data.pieces.find((p) => p.owner === a.id && p.round === s.round)
const course = (tile) => ({
  x: ((tile % 5) - 2) * 3.2,
  z: 18 - 3 * Math.floor(tile / 5),
})
async function build(ctx, start, shot, lag) {
  const { people, tap, walk, step, now, sync } = ctx
  const warm = start.phase === 'warm'
  const first = warm || start.round === 1
  let s = await tap(people, 'special', 5)
  for (const a of people)
    assert.equal(
      racer(s, a).choice,
      (racer(start, a).choice + 1) % 5,
      'Next changed tool',
    )
  {
    // First build a shortcut, then cycle through all four trap types.
    const kind = warm ? 1 : first ? 0 : ((start.round - 2) % 4) + 1
    for (let i = 0; i < 4; i++) {
      const cycling = people.filter((a) => racer(s, a).choice !== kind)
      if (!cycling.length) break
      s = await tap(cycling, 'special', 5)
    }
  }
  // Add a distinct piece for every player every heat. Re-plan if another
  // builder claims a cell while a human walks there.
  for (let attempt = 0; attempt < 4; attempt++) {
    const builders = people.filter((a) => !own(s, a))
    if (!builders.length) break
    const used = new Set(s.data.pieces.map((p) => p.tile))
    const places = new Map()
    for (const a of builders) {
      const lane = [0, 4, 1][a.seat]
      const priority = first && !warm ? [27, 37, 52, 12] : []
      const slots = [
        ...priority,
        ...[lane, 4 - lane, 3, 1, 0, 4, 2].flatMap((x) =>
          [0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 12].map((row) => x + row * 5),
        ),
      ]
      const tile = slots.find((i) => !used.has(i))
      assert.notEqual(tile, undefined)
      used.add(tile)
      places.set(a, course(tile))
    }
    s = await walk(builders, (a) => places.get(a), 0.94, 8)
    const ready = builders.filter((a) => {
      const p = s.players[a.seat]
      return !s.data.pieces.some((t) => distance(course(t.tile), p) < 1.45)
    })
    if (ready.length) s = await tap(ready, 'action', 5)
  }
  for (const a of people) {
    const piece = own(s, a)
    assert.ok(piece, 'Placed a piece for seat ' + a.seat)
    assert.equal(piece.kind, racer(s, a).choice)
  }
  assert.equal(
    new Set(s.data.pieces.map((t) => t.tile)).size,
    s.data.pieces.length,
  )
  if (!warm) await shot('build')
  if (lag) await lag()
  const left = (await now()).time - (warm ? 13 : 0)
  assert.ok(left > 0, 'Placed before the whistle')
  await step(30 * left + 2)
  return sync(start.phase, start.round, 'race')
}
const flag = { x: 0, z: -24 }
async function race(ctx, s, shot) {
  const { people, tick, step } = ctx
  const warm = s.phase === 'warm'
  // Approach the first gap, then jump and dash with movement held. Brace
  // midair to fend off gloves waiting on the far side.
  const aim = async (a, keys = [], target = flag) => {
    for (const key of keys) await a.tap(key)
    await a.toward(s.players[a.seat], target)
  }
  await Promise.all(people.map((a) => aim(a, [], { x: 0, z: 14 })))
  // Later heats can have a cannon or glove right at the entrance.
  // Launch on the safe starting pad, before a hit can cancel the dash.
  s = await tick(warm || s.round === 1 ? 62 : 6)
  await Promise.all(people.map((a) => aim(a, ['jump', 'action'])))
  s = await tick(6)
  for (const a of people) {
    assert.ok(s.players[a.seat].y > 0, 'Jumped')
    assert.ok(racer(s, a).dash > 0 && racer(s, a).reload > 0, 'Dashed')
  }
  if (!warm) await shot('jump')
  await Promise.all(people.map((a) => aim(a, ['special'])))
  s = await tick(5)
  for (const a of people) assert.ok(racer(s, a).brace > 0, 'Braced')
  if (warm) await shot('practice')
  s = await step(20)
  const best = people.map((a) => s.players[a.seat].z)
  const fired = new Set()
  // Steer by checkpoint, then time a leap a little before each open edge.
  // Side routes test a different line through the accumulating obstacles.
  for (
    let pass = 0;
    pass < 18 && s.phase === (warm ? 'warm' : 'play') && s.time > 0.7;
    pass++
  ) {
    const active = people.filter((a) => !racer(s, a).done)
    const trigger = people.filter(
      (a) =>
        racer(s, a).done &&
        !fired.has(a) &&
        s.data.pieces.some(
          (t) =>
            t.owner === a.id && t.kind > 0 && !t.active && !t.windup && !t.cool,
        ),
    )
    for (const a of trigger) {
      await a.stop()
      await a.tap('action')
      fired.add(a)
    }
    if (!active.length) {
      if (trigger.length) await tick(3)
      break
    }
    let advance = 50
    await Promise.all(
      active.map(async (a) => {
        const r = racer(s, a),
          p = s.players[a.seat]
        const center =
          warm || s.round === 1 || (s.round + a.seat) % people.length === 0
        const lane = center || p.z < -16 ? 0 : a.seat === 2 ? 1 : -1
        const gaps =
          lane === 0 ? [12, 3, -3, -12] : lane < 0 ? [12, 3, -9] : [15, 0, -12]
        const gap = gaps.find(
          (z) =>
            p.z - z > 1.39 &&
            !s.data.pieces.some(
              (t) => distance(course(t.tile), { x: lane * 3.2, z }) < 0.5,
            ),
        )
        const lead = p.z - (gap ?? -24)
        const press = []
        if (p.ground && !r.stun && gap !== undefined && lead <= 2.72) {
          press.push('jump')
          if (r.charges && r.sticky) press.push('action')
          advance = Math.min(advance, 30)
        } else if (!p.ground || r.stun)
          advance = Math.min(advance, p.y < 0 ? 19 : 11)
        else if (gap !== undefined)
          advance = Math.min(
            advance,
            Math.max(3, Math.round(((lead - 2.16) * 30) / Math.max(3, -p.vz))),
          )
        else if (lane) advance = Math.min(advance, 18)
        await aim(a, press, { x: lane * 3.2, z: Math.max(-24, p.z - 7) })
      }),
    )
    s = await tick(advance)
    for (const a of people)
      best[a.seat] = Math.min(best[a.seat], s.players[a.seat].z)
  }
  await Promise.all(people.map((a) => a.stop()))
  assert.ok(
    best.every((z) => z < 18),
    'Every human raced past the starting row: ' + best,
  )
  return s
}

export async function heat(ctx, shot = async () => {}, lag) {
  const start = await ctx.now()
  const warm = start.phase === 'warm'
  assert.equal(start.data.stage, 'build')
  const whistle = await build(ctx, start, shot, lag)
  let end = await race(ctx, whistle, shot)
  if (warm) {
    if (end.phase === 'warm') await ctx.tick(30 * 15)
    console.log('Practiced tool switch, placement, dash, jump and brace')
    return ctx.sync('play', 1, 'build')
  }
  if (end.phase === 'play') await ctx.tick(30 * 30)
  end = await ctx.sync(start.round === 12 ? 'results' : 'twist', start.round)
  const all = end.players.every((p) => end.data.racers[p.id].done)
  for (const [i, p] of end.players.entries()) {
    const got = end.data.racers[p.id].done
    assert.equal(p.score, start.players[i].score + Number(got && !all))
  }
  return end
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        await heat(ctx, shot)
        const end = await heat(ctx, shot)
        const r = racer(end, ctx.people[0])
        console.log('Finished opening heat', end.news, r)
        assert.ok(r.done || r.checkpoint >= 1)
        await shot('twist')
      }),
    9522,
  )
