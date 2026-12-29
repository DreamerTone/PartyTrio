// node tests/fishy-devices.mjs [phone|ipad|keyboard|controller]
// Also drives the roles in fishy-matches.mjs. Every action goes through the
// device bindings. The development clock only advances the host simulation.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'

export const game = 'Fishy Business'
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
export async function session(pages, device) {
  const host = pages[0]
  const people = await Promise.all(pages.map((p, n) => actor(p, device, n)))
  const now = () => host.evaluate(() => trio.state)
  const map = await host.evaluate(async (name) => {
    const { doors, open } = await import('/PartyTrio/src/kit/types.ts')
    const { fish, banned, boat, ice } =
      await import('/PartyTrio/src/games/fishy-business/rules.ts')
    return {
      door: open.includes(name) && doors.find((d) => d.name === name),
      fish,
      banned,
      boat,
      ice,
    }
  }, game)
  assert.ok(map.door, 'Missing Fishy Business door')
  const manual = (enabled) =>
    host.evaluate(
      ([enabled, network]) => {
        clearInterval(window.heartbeat)
        trio.manual(enabled)
        // Retain live host snapshots for guest connections while awaiting input.
        if (enabled && network)
          window.heartbeat = setInterval(() => trio.advance(2), 500)
      },
      [enabled, pages.length > 1],
    )
  async function step(frames) {
    const checkpoint = await host.evaluate(
      (n) => {
        const { frame, phase } = trio.state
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
  async function sync(phase, round) {
    await Promise.all(
      pages.map((p) =>
        p.waitForFunction(
          ({ phase, round, game }) => {
            const s = window.trio?.state
            if (!s || s.phase !== phase || s.round !== round) return false
            if (phase === 'board')
              return (
                !s.game &&
                document.querySelector('#place')?.textContent ===
                  'The Boardwalk' &&
                !document.querySelector('.pt-end')
              )
            if (s.game !== game) return false
            if (phase === 'twist')
              return document.querySelectorAll('.pt-twist').length === 2
            if (phase === 'results') return !!document.querySelector('.pt-end')
            return (
              trio.controls.enabled &&
              document.querySelector('#place')?.textContent === game &&
              (phase === 'play' || s.data.started)
            )
          },
          { phase, round, game },
          wait,
        ),
      ),
    )
    return now()
  }
  // Stop each player at their own destination. Drive everybody else together,
  // re-reading camera yaw between steps to accommodate touch auto-settling.
  async function walk(people, goal, radius = 1.56) {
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
        // pace. The game still applies acceleration, currents and bounds.
        const eta = Math.min(
          ...moving.map(({ a, r }) => {
            const crew = s.data.crew?.[a.id]
            const speed = !crew
              ? 7
              : s.data.inspector === a.id
                ? 6.5
                : crew.sneak
                  ? 1.55
                  : crew.carrying < 0
                    ? 5.5
                    : s.twist === 4
                      ? 1.85
                      : 3.35
            return ((r - radius * 0.53) * 30) / speed
          }),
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
    for (const goal of [{ x: 5, z: 1 }, { x: 5, z: -7 }, map.door])
      await walk(people, goal, 1.65)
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
    map,
    walk,
    tap,
    enter,
  }
}

export async function deliver(
  ctx,
  smugglers,
  slot,
  choose,
  practice = false,
  shot = async () => {},
) {
  if (!smugglers.length) return
  const { walk, tap, step, map } = ctx
  await walk(smugglers, (a) => (choose(a) ? map.banned : map.fish))
  const packed = await tap(smugglers)
  for (const a of smugglers) {
    const worker = packed.data.crew[a.id]
    assert.equal(worker.packed, slot)
    assert.ok(worker.carrying >= 0)
    const crate = packed.data.crates[worker.carrying]
    assert.equal(crate.owner, a.id)
    assert.equal(crate.banned, choose(a))
  }
  if (practice) {
    const [a] = smugglers
    const jumped = await tap(smugglers, 'jump', 5)
    assert.ok(jumped.players[a.seat].y > 0)
    await step(22)
    const quiet = await tap(smugglers, 'special')
    assert.equal(quiet.data.crew[a.id].sneak, true)
    await walk(smugglers, map.ice)
    const iced = await tap(smugglers)
    assert.ok(iced.data.crates[iced.data.crew[a.id].carrying].iced)
    const normal = await tap(smugglers, 'special')
    assert.equal(normal.data.crew[a.id].sneak, false)
  }
  if (slot === 1 && !practice) {
    await walk(smugglers, { x: 0, z: 0.8 }, 0.76)
    await shot('carry')
  }
  await walk(smugglers, map.boat, 1.8)
  const loaded = await tap(smugglers)
  for (const a of smugglers) {
    const worker = loaded.data.crew[a.id]
    assert.equal(worker.loaded, slot)
    assert.equal(worker.carrying, -1)
    assert.equal(
      loaded.data.crates.filter((c) => c.owner === a.id && c.loaded).length,
      slot,
    )
  }
}

export async function inspect(ctx, inspector, shot = async () => {}) {
  const { tap, tick, step } = ctx
  const who = [inspector]
  const shake = await tap(who)
  assert.equal(shake.data.inspector, inspector.id)
  assert.equal(shake.data.opened, -1)
  assert.ok(
    shake.data.crates.some(
      (c) => c.shaken && c.shake > 0 && c.clue.startsWith('Shake'),
    ),
    'Shook a crate',
  )
  await step(3)
  const sniff = await tap(who, 'special')
  assert.equal(sniff.data.opened, -1)
  assert.ok(
    sniff.data.crates.some(
      (c) => c.sniffed && c.clueTime > 0 && c.clue.startsWith('Sniff'),
    ),
    'Smelled a crate',
  )
  await step(3)
  await inspector.button('action', true)
  await inspector.page.waitForFunction(
    () => trio.controls.holdingAction,
    null,
    { polling: 15, timeout: 2200 },
  )
  const holding = await tick(14)
  assert.equal(holding.data.opened, -1)
  assert.ok(
    holding.data.hold > 0 && holding.data.target >= 0,
    'Started opening',
  )
  await shot('inspect')
  const open = await step(25)
  await inspector.button('action', false)
  await tick(3)
  assert.equal(open.data.opened, holding.data.target)
  assert.equal(open.data.crates[open.data.opened].revealed, true)
  assert.equal(open.data.crates.filter((c) => c.revealed).length, 1)
  return open
}

async function practice(ctx, shot) {
  const a = ctx.people[0]
  await deliver(ctx, [a], 1, () => true, true)
  const crate = (await ctx.now()).data.crates.find((c) => c.owner === a.id)
  await ctx.walk([a], { x: crate.x, z: -4.28 }, 0.48)
  const s = await ctx.tap([a])
  assert.ok(
    s.data.crates.some((c) => c.owner === a.id && c.baited && c.tell > 0),
  )
  assert.ok(s.time > 12)
  const second = await ctx.step((s.time - 12) * 30 + 3)
  assert.equal(second.data.inspector, a.id)
  await inspect(ctx, a, shot)
  console.log(
    'Practice passed pack, jump, sneak, ice, boat, bluff, shake, sniff and hold',
  )
}

export async function finish(ctx, round, final = false) {
  const { now, step, sync } = ctx
  const s = await now()
  assert.equal(s.phase, 'play')
  assert.equal(s.round, round)
  let reveal = s
  // A late load earns a short final inspection before sequential reveals.
  for (let i = 0; i < 3 && reveal.data.stage === 'run'; i++)
    reveal = await step(reveal.time * 30 + 2)
  assert.equal(reveal.data.stage, 'reveal')
  await step(30 * 15)
  const end = await sync(final ? 'results' : 'twist', round)
  const { crew, inspector, crates, opened } = end.data
  const coins = new Map(end.players.map((p) => [p.id, crew[p.id].base]))
  const award = (id, change) => coins.set(id, coins.get(id) + change)
  for (const [i, crate] of crates.entries()) {
    if (crate.loaded)
      assert.ok(crate.revealed, 'Every loaded crate was revealed')
    if (i === opened) {
      award(inspector, crate.banned ? 3 : -2)
      if (crate.banned) continue
      award(crate.owner, 2)
    }
    if (crate.loaded)
      award(crate.owner, crate.banned ? 3 : end.twist === 5 ? 2 : 1)
  }
  for (const p of end.players)
    assert.equal(p.score, coins.get(p.id), 'Coin total for ' + p.profile.name)
  return end
}

async function run(launch) {
  const screens = [
    ['phone', 844, 390, 'touch'],
    ['ipad', 1180, 820, 'touch'],
    ['keyboard', 1152, 720, 'keys'],
    ['controller', 1152, 720, 'pad'],
  ].filter(([name]) => !process.argv[2] || process.argv[2] === name)
  assert.ok(screens.length, 'Unknown device')
  for (const [name, w, h, device] of screens) {
    console.log(game, name, w, h)
    const page = await launch(w, h, device === 'touch', setup)
    await page.evaluate(() => {
      const frame = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (fn) =>
        frame(() => setTimeout(() => fn(performance.now()), 145))
    })
    if (device === 'touch') await page.tap('#solo')
    else await page.click('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
      null,
      wait,
    )
    const ctx = await session([page], device)
    const shot = async (label) => {
      await page.waitForTimeout(450)
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      )
      await page.screenshot({
        path: 'test-results/fishy-' + name + '-' + label + '.png',
      })
    }
    await ctx.enter()
    await practice(ctx, shot)
    await ctx.step(30 * 15)
    const start = await ctx.sync('play', 1)
    const [a] = ctx.people
    assert.notEqual(start.data.inspector, a.id)
    for (let slot = 1; slot <= 3; slot++) {
      await deliver(ctx, [a], slot, () => slot !== 2, false, shot)
    }
    await shot('boat')
    assert.equal(await page.evaluate(() => trio.controls.device), device)
    const stats = await page.evaluate(() => trio.stats())
    const end = await finish(ctx, 1)
    assert.ok(end.players[0].score >= 4)
    console.log(
      'Three deliveries and reveal',
      name,
      end.players[0].score,
      'coins',
      stats,
    )
    await page.context().browser().close()
  }
}
if (import.meta.main) await harness(run, 9522)
