// node tests/matches.mjs "Fry Fight" [1|2|3]
// Exercise the same browser controls and PeerJS channels as a night with friends.
// Only accelerate idle time, using the development worker's fixed-step clock.
import assert from 'node:assert/strict'
import { harness, meet } from './browsers.mjs'

const game = process.argv[2] || 'Fry Fight'
const sizes = process.argv[3] ? [Number(process.argv[3])] : [1, 2, 3]
const wait = { polling: 35, timeout: 18000 }

function setup() {
  // Steer a virtual left stick in world coordinates. The real input layer
  // still applies camera rotation, dead zone and all button handling.
  window.route = []
  window.run = false
  // Kitchen assignments for simultaneous play. Person one owns the bottom
  // bun and delivery, two the grill, three the lid. With two people, the
  // first runner fetches both buns. In solo the in-game bots handle filling.
  let nextPress = 0
  function kitchenGoal(s, p) {
    const { pantry, plate, hatch, grill } = window.layout
    const { cooks, carrier, stack, order } = s.data
    const role = s.players.indexOf(p)
    const hand = cooks[p.id].hand
    const distance = (q) => Math.hypot(p.x - q.x, p.z - q.z)
    const item = (kind) => pantry.find((q) => q.kind === kind)
    const done = stack.length === order.length
    let target,
      use = true
    if (carrier === p.id) target = hatch
    else if (hand === 'raw') {
      target = grill
      use = s.data.grill < 0
    } else if (hand) {
      target = plate
      use = hand === order[stack.length]
    } else if (role === 0) {
      if (done) target = plate
      else if (stack.length === 0) target = item('bottom')
      else if (s.players.length === 2 || s.players[1].bot) target = item('top')
    } else if (role === 1) {
      const filling = order[Math.max(1, stack.length)]
      if (filling === 'patty') {
        if (s.data.grill >= 0) {
          target = grill
          use = s.data.grill >= 1
        } else target = item('raw')
      } else if (filling && filling !== 'top') target = item(filling)
    } else if (!done) target = item('top')
    if (!target || (carrier && carrier !== p.id)) return
    // Skirt the plate when approaching a pantry on the opposite side.
    if (target.kind === 'lettuce' && p.z > -1.5) {
      target = p.x < -1.8 ? { x: -2.5, z: -3.5 } : { x: -3, z: 2.5 }
      use = false
    } else if (target.z < -4 && p.z > -1.3 && Math.sign(target.x) * p.x < 2.3) {
      target = { x: target.x, z: 2.6 }
      use = false
    }
    if (target === hatch && p.x < 0 && Math.abs(p.z) < 0.9) {
      target = { x: -1.5, z: 2.5 }
      use = false
    }
    const press =
      use && distance(target) < 1.7 && p.cool <= 0 && s.frame >= nextPress
    if (press) nextPress = s.frame + 9
    return { target, press }
  }

  Object.defineProperty(navigator, 'getGamepads', {
    value() {
      const s = window.trio?.state
      const p = s?.players.find((p) => p.id === trio.id)
      if (!p) return []
      let target,
        press = false
      if (s.phase === 'board' && !p.vote) {
        target = window.route[0]
        if (
          window.route.length > 1 &&
          Math.hypot(target.x - p.x, target.z - p.z) < 1.5
        ) {
          window.route.shift()
          target = window.route[0]
        }
      } else if (
        window.run &&
        s.phase === 'play' &&
        s.game === 'Stack Shack' &&
        !window.straight
      ) {
        const task = kitchenGoal(s, p)
        if (!task) return []
        target = task.target
        press = task.press
      } else if (window.run && ['warm', 'play'].includes(s.phase)) {
        const fries = s.data.fries ?? []
        const nearest = [...fries].sort(
          (a, b) =>
            Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
        )
        target = window.straight ||
          nearest.find((f) => f.owner === p.id) ||
          nearest.find((f) => !f.owner) ||
          nearest[0] || { x: 0, z: 0 }
      }
      if (!target) return []
      const dx = target.x - p.x,
        dz = target.z - p.z
      const d = Math.max(3.5, Math.hypot(dx, dz))
      const c = Math.cos(trio.controls.yaw),
        t = Math.sin(trio.controls.yaw)
      return [
        {
          connected: true,
          buttons: press
            ? [{ pressed: false }, { pressed: false }, { pressed: true }]
            : [],
          axes: [(dx * c - dz * t) / d, (dz * c + dx * t) / d, 0, 0],
        },
      ]
    },
  })

  // The impairment survives reload along with the room seat. Always pass
  // initial channel greetings, but delay them along with all other traffic.
  window.impaired = sessionStorage.getItem('matchLag') === 'yes'
  window.drops = 0
  const send = RTCDataChannel.prototype.send
  const counts = new WeakMap()
  RTCDataChannel.prototype.send = function (payload) {
    if (!window.impaired) return send.call(this, payload)
    const count = (counts.get(this) || 0) + 1
    counts.set(this, count)
    if (count % 9 === 0) {
      window.drops++
      return
    }
    setTimeout(() => {
      if (this.readyState === 'open') send.call(this, payload)
    }, 150)
  }
}

async function sync(pages, phase, round) {
  await Promise.all(
    pages.map((page) =>
      page.waitForFunction(
        ({ phase, round, game }) => {
          const s = window.trio?.state
          if (!s || s.phase !== phase || s.round !== round) return false
          const text = (selector) =>
            document.querySelector(selector)?.textContent
          if (phase === 'board')
            return (
              !s.game &&
              text('#place') === 'The Boardwalk' &&
              !document.querySelector('.pt-end')
            )
          if (s.game !== game) return false
          if (phase === 'twist')
            return (
              document.querySelectorAll('.pt-twist').length === 2 &&
              !!text('.pt-why')
            )
          if (phase === 'results')
            return (
              document.querySelectorAll('.pt-score-row').length ===
                s.players.length && !!text('.pt-reward')
            )
          if (
            text('#place') !== game ||
            !text('#aim') ||
            (game === 'Fry Fight' && !text('#gameInfo')) ||
            (game === 'Stack Shack' &&
              !document.querySelector('.ticket .recipe')) ||
            !trio.controls.enabled
          )
            return false
          return phase === 'warm'
            ? s.data.started && text('#players')?.includes('Practice')
            : text('#players')?.startsWith('Round ' + round + ' / ') &&
                !text('#players').includes('undefined')
        },
        { phase, round, game },
        wait,
      ),
    ),
  )
}

async function enter(pages) {
  const door = await pages[0].evaluate(async (name) => {
    const { doors, open } = await import('/PartyTrio/src/kit/types.ts')
    return open.includes(name) && doors.find((d) => d.name === name)
  }, game)
  assert.ok(door, game + ' has no open door on this build')
  await Promise.all(
    pages.map((page) =>
      page.evaluate((door) => {
        // Leave the cannon to the side on the way to a central door.
        window.route =
          door.z < 0 && door.x === 0
            ? [{ x: 5, z: 1 }, { x: 4, z: -5 }, door]
            : [door]
      }, door),
    ),
  )
  // A cannon announcement can temporarily occupy the general action hint.
  await pages[0].waitForFunction(
    (name) => trio.state.players.find((p) => p.id === trio.id)?.vote === name,
    game,
    wait,
  )
  await sync(pages, 'warm', 0)
  console.log('Warm-up visible in all browsers')
  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => {
        window.route = []
      }),
    ),
  )
}

async function impairedRound(pages, round) {
  const guest = pages.at(-1)
  const before = await guest.evaluate(() =>
    trio.state.players.find((p) => p.id === trio.id),
  )
  await Promise.all(
    pages.map((p) =>
      p.evaluate(() => {
        sessionStorage.setItem('matchLag', 'yes')
        window.impaired = true
      }),
    ),
  )
  await guest.waitForTimeout(400)

  // Measure the local mesh, not just authoritative snapshots. SwiftShader
  // renders slowly, so compare distance along the path, not display FPS.
  const samples = await guest.evaluate(async () => {
    const trail = []
    const p = trio.state.players.find((p) => p.id === trio.id)
    // A straight run across the pier centre avoids the two side gaps.
    window.straight =
      trio.state.game === 'Stack Shack'
        ? { x: p.x > 0 ? -6 : 6, z: 4.6 }
        : { x: p.x, z: p.z > 0 ? -7 : 7 }
    const start = performance.now()
    window.run = true
    do {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const { x, z } = trio.position()
      trail.push({ x, z, t: performance.now() - start })
    } while (trail.length < 6 || performance.now() - start < 2100)
    window.run = false
    window.straight = null
    return trail
  })
  const loss = await Promise.all(
    pages.map((page) => page.evaluate(() => window.drops)),
  )
  console.log('Reloading guest mid-match under delay and loss')
  await guest.reload()
  await sync(pages, 'play', round)
  await Promise.all(
    pages.map((page) =>
      page.waitForFunction(
        (id) => window.trio?.state?.players.some((p) => p.id === id && !p.bot),
        before.id,
        wait,
      ),
    ),
  )
  const after = await guest.evaluate(() =>
    trio.state.players.find((p) => p.id === trio.id),
  )
  assert.equal(after.id, before.id)
  assert.deepEqual(after.profile, before.profile)

  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => {
        window.impaired = false
        sessionStorage.removeItem('matchLag')
      }),
    ),
  )
  // Drain delayed packets before accelerating the worker again.
  await guest.waitForTimeout(250)
  assert.ok(
    loss.every((n) => n > 0),
    'Packet loss must affect every browser',
  )
  const length = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const jumps = samples.slice(1).map((p, i) => length(p, samples[i]))
  const travel = jumps.reduce((a, b) => a + b, 0)
  const displacement = length(samples[0], samples.at(-1))
  console.log(
    'Restored same seat and profile, 150 ms each way, dropped every ninth message',
    loss,
    'local rendered track',
    {
      samples: samples.length,
      travel,
      displacement,
      largestStep: Math.max(...jumps),
    },
  )
  assert.ok(displacement > 1, 'Guest must move with delayed inputs')
  assert.ok(
    displacement / travel > 0.65,
    'Repeated corrections reversed too much of the run',
  )
  assert.ok(
    jumps.every((d, i) => d < 1.5 + 0.012 * (samples[i + 1].t - samples[i].t)),
    'Unexplained position jump',
  )
}

async function runKitchen(pages, round) {
  const host = pages[0]
  await Promise.all(
    pages.map((page) =>
      page.evaluate(async () => {
        const { pantry, grill, hatch, plate } =
          await import('/PartyTrio/src/games/stack-shack/rules.ts')
        window.layout = { pantry, grill, hatch, plate }
        window.run = true
      }),
    ),
  )
  // Complete the first ticket together. Later rounds test every new kitchen,
  // twist and customer, then accelerate the rest of that order's timer.
  await host.waitForFunction(
    (round) => {
      const { data, players } = trio.state
      return (
        players.every((p) => p.bot || data.cooks[p.id].grab) &&
        data.stack[0] === 'bottom' &&
        (round !== 1 || data.served)
      )
    },
    round,
    { polling: 40, timeout: round === 1 ? 31000 : 15000 },
  )
  await Promise.all(pages.map((p) => p.evaluate(() => (window.run = false))))
  if (round === 1) {
    const { order, stack, served } = await host.evaluate(() => trio.state.data)
    assert.ok(served)
    assert.deepEqual(stack, order)
    console.log('Crew served', stack)
  }
}

async function match(launch, n) {
  console.log('Entering', game, 'with', n, 'human(s)')
  const pages = await meet(launch, n, setup)
  const host = pages[0]
  await sync(pages, 'board', 0)
  const roster = await host.evaluate(() => trio.state.players.map((p) => p.id))
  assert.equal(roster.length, n === 1 ? 3 : n)
  await enter(pages)
  await Promise.all(pages.map((page) => page.keyboard.press('Space')))
  const advance = async (frames) =>
    host.evaluate((frames) => trio.advance(frames), frames)
  await advance(30 * 26)
  await sync(pages, 'play', 1)
  const rounds = Number((await host.innerText('#players')).split('/').at(-1))
  assert.ok(Number.isInteger(rounds) && rounds > 0)
  for (let round = 1; round <= rounds; round++) {
    if (round > 1) await sync(pages, 'play', round)
    if (n > 1 && round === Math.ceil(rounds / 2))
      await impairedRound(pages, round)
    if (game === 'Stack Shack') await runKitchen(pages, round)
    else {
      await Promise.all(
        pages.map(async (page) => {
          await page.evaluate(() => (window.run = true))
          await page.keyboard.press('e')
        }),
      )
      await host.waitForTimeout(1600)
      await Promise.all(
        pages.map((page) => page.evaluate(() => (window.run = false))),
      )
      await host.waitForTimeout(500)
      if (game === 'Fry Fight') {
        assert.ok(
          await host.evaluate(() =>
            trio.state.players.every(
              (p) => p.bot || trio.state.data.skills[p.id]?.active,
            ),
          ),
          'Each human took action this round',
        )
      }
    }
    // The worker discards the rest of a burst on a phase boundary.
    await host.evaluate(() => {
      if (trio.state.phase === 'play') trio.advance(30 * 180)
    })
    await sync(pages, round === rounds ? 'results' : 'twist', round)
    console.log(
      'Round',
      round,
      'of',
      rounds,
      await host.evaluate(() => [trio.state.frame, trio.state.news]),
    )
    if (round < rounds) {
      await Promise.all(
        pages.map(async (page) => {
          // The third pointer click can race a co-op majority. Key
          // shortcuts go through the same real UI without waiting for
          // Playwright to find a stable bounding box on an exiting card.
          if (game === 'Stack Shack')
            await page.keyboard.press(round % 2 ? 'q' : 'e')
          else {
            const choice = page.locator('.pt-twist').nth(round % 2)
            if (await choice.isEnabled()) await choice.click({ timeout: 4000 })
          }
        }),
      )
      if (game === 'Stack Shack') {
        await host.waitForFunction(
          (vote) => {
            const s = trio.state
            const humans = s.players.filter((p) => !p.bot)
            return (
              s.phase === 'play' ||
              humans.filter((p) => p.vote === vote).length > humans.length / 2
            )
          },
          String(round % 2),
          { polling: 25, timeout: 4000 },
        )
      } else await host.waitForTimeout(450)
      await host.evaluate(() => {
        if (trio.state.phase === 'twist') trio.advance(11 * 30)
      })
    }
  }
  const finals = await Promise.all(
    pages.map((page) =>
      page.evaluate(() => ({
        outcome: document.querySelector('.pt-end h2').textContent,
        rows: [...document.querySelectorAll('.pt-score-row')].map((el) =>
          el.textContent.trim(),
        ),
        ids: trio.state.players.map((p) => p.id),
      })),
    ),
  )
  for (const f of finals) {
    assert.deepEqual(f.ids, roster)
    assert.deepEqual(f, finals[0])
  }
  console.log(n, 'human(s)', finals[0].outcome, finals[0].rows)
  await Promise.all(
    pages.map((page) => page.locator('[data-choice=board]').click()),
  )
  await sync(pages, 'board', 0)
  console.log('Back on Boardwalk in all', n, 'browser(s)')
  await Promise.all(pages.map((page) => page.context().browser().close()))
}

await harness(async (launch) => {
  for (const n of sizes) await match(launch, n)
})
