// node tests/act-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices } from './rigged-devices.mjs'

export const game = 'Act Natural'
const none = async () => {}
const crew = (s, a) => s.data.crew[a.id]
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const speed = (s) => (s.twist === 3 ? 6.4 : 4)
function nextJob(s, a, map) {
  const c = crew(s, a)
  const d = (j) => distance(s.players[a.seat], map[j])
  return c.jobs
    .filter((j) => !c.done.includes(j))
    .sort((u, v) => d(u) - d(v))[0]
}
const stations = (ctx) =>
  ctx.host.evaluate(async () => {
    const { stations } =
      await import('/PartyTrio/src/games/act-natural/rules.ts')
    return stations(trio.state.data.arena)
  })

// A slow first WebGL frame can span an entire short controller tap.
// Hold the simulated button until the real sampler sees its down edge.
export async function press(ctx, people, key, frames) {
  if ((await ctx.host.evaluate(() => trio.controls.device)) !== 'pad')
    return ctx.tap(people, key, frames)
  await Promise.all(
    people.map(async (a) => {
      const mask = { jump: 1, special: 2, action: 4 }[key]
      const sampled = (down) =>
        a.page.waitForFunction(
          ([mask, down]) => Boolean(trio.controls.padButtons & mask) === down,
          [mask, down],
          { polling: 12, timeout: 5000 },
        )
      await sampled(false)
      await a.button(key, true)
      await sampled(true)
      await a.button(key, false)
    }),
  )
  return ctx.tick(frames)
}

// Exercise the other two common controls on the same device. The touch
// gesture uses the right half of the screen without touching the buttons.
export async function lookAndWave(ctx) {
  const page = ctx.host
  const { width, height } = page.viewportSize()
  // The side-on camera eases back to level if a software-rendered frame
  // takes longer than a second. Measure pitch during the gesture itself.
  const { device, pitch } = await page.evaluate(() => {
    const pitch = trio.controls.pitch
    let high = pitch
    const sample = () => {
      high = Math.max(high, trio.controls.pitch)
    }
    const id = setInterval(sample, 12)
    window.addEventListener('pointermove', sample)
    window.endLookTrace = () => {
      sample()
      clearInterval(id)
      window.removeEventListener('pointermove', sample)
      delete window.endLookTrace
      return high
    }
    return { device: trio.controls.device, pitch }
  })
  if (device === 'touch') {
    const cdp = await page.context().newCDPSession(page)
    const finger = (type, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y ? [{ x: width * 0.62, y: height * y }] : [],
      })
    await finger('touchStart', 0.4)
    await finger('touchMove', 0.52)
    await finger('touchEnd')
    await cdp.detach()
    await page.tap('[data-pt-button="emote"]')
  } else if (device === 'keys') {
    await page.mouse.move(width * 0.5, height * 0.4)
    await page.mouse.move(width * 0.5, height * 0.52)
    await page.keyboard.press('1')
  } else {
    await page.evaluate(() => {
      pad.axes[3] = 0.8
      pad.buttons[12] = { pressed: true, value: 1 }
    })
    // A synthetic 80ms gamepad tap can occur entirely between samples
    // while the software renderer is compiling materials for a new arena.
    await page.waitForFunction(
      (pitch) =>
        !!(trio.controls.padButtons & (1 << 12)) &&
        trio.controls.pitch > pitch + 0.02,
      pitch,
      { polling: 12, timeout: 8000 },
    )
  }
  const s = await ctx.tick(4)
  if (device === 'pad')
    await page.evaluate(() => {
      pad.axes[3] = 0
      pad.buttons[12] = { pressed: false, value: 0 }
    })
  const peak = await page.evaluate(() => window.endLookTrace())
  assert.ok(peak > pitch + 0.02, 'Camera pitch from ' + pitch + ' to ' + peak)
  assert.equal(s.players[0].emote, 1)
  console.log('Camera and emote verified', device, pitch, peak)
}

// Each guest walks to their own closest unfinished errand, using the same
// physical controls as on the Boardwalk. Check progress before and after
// the animation, so arriving at a marker alone cannot pass the test.
async function errand(ctx, s, map, shot) {
  const { people } = ctx
  const jobs = new Map(people.map((a) => [a, nextJob(s, a, map)]))
  await ctx.walk(people, (a) => map[jobs.get(a)], 1.38, speed(s))
  const acting = await press(ctx, people, 'action', 6)
  for (const a of people) {
    const c = crew(acting, a)
    assert.equal(c.station, jobs.get(a))
    assert.ok(c.pose > 0 && !c.done.includes(c.station))
  }
  await shot(s.phase === 'warm' ? 'practice' : 'errand', acting)
  const duration = Math.max(...people.map((a) => crew(acting, a).pose))
  const done = await ctx.step(30 * duration + 3)
  for (const a of people) {
    assert.ok(crew(done, a).done.includes(jobs.get(a)))
    if (s.phase === 'play')
      assert.equal(done.players[a.seat].score, s.players[a.seat].score + 1)
  }
  return done
}

async function jump(ctx) {
  const { people } = ctx
  const s = await press(ctx, people, 'jump', 6)
  for (const a of people) assert.ok(s.players[a.seat].y > 0, 'Jumped')
  return ctx.step(24)
}

async function bluff(ctx, s) {
  const { people, walk } = ctx
  // Crowd collisions push the guests apart. Any spot on the open floor
  // works for the fake routine, away from the two rows of stations.
  const x = people.length === 1 ? s.players[0].x : 0
  await walk(people, { x, z: 0 }, 3.1, speed(s))
  const posing = await press(ctx, people, 'action', 7)
  for (const a of people) {
    assert.equal(crew(posing, a).station, -1)
    assert.ok(crew(posing, a).pose > 0)
  }
  return posing
}

async function fire(ctx, ready, shot = none) {
  // Alternate crossfire with a single thrower. Let every seat take a turn
  // catching someone and playing on as a survivor.
  const all = ctx.people
  const people =
    ready.phase === 'warm' || ready.round % 3 === 1
      ? all
      : [all[(ready.round - 1) % all.length]]
  const thrown = await press(ctx, people, 'special', 3)
  for (const a of people) {
    assert.equal(crew(thrown, a).pies, crew(ready, a).pies - 1, 'Threw a pie')
    assert.ok(thrown.data.pies.some((pie) => pie.from === a.id))
  }
  await shot('pie', thrown)
  return ctx.step(26)
}

async function aim(ctx, ready) {
  const { people } = ctx
  // Turn by walking toward another partygoer. A decoy can still step in
  // front of a rival and catch the pie.
  await Promise.all(
    people.map(async (a) => {
      const me = ready.players[a.seat]
      const guests = [...ready.players, ...ready.data.crowd].filter(
        (p) => p !== me,
      )
      const nearest = guests.sort(
        (p, q) => distance(p, me) - distance(q, me),
      )[0]
      const rival = ready.players[(a.seat + 1) % people.length]
      await a.toward(me, people.length === 1 ? nearest : rival)
    }),
  )
  await ctx.tick(4)
  await Promise.all(people.map((a) => a.stop()))
}

export async function practice(ctx, shot = none) {
  const { people, now, step, sync } = ctx
  await Promise.all(ctx.pages.map((page) => page.waitForSelector('.tin-score')))
  const start = await now()
  assert.equal(start.phase, 'warm')
  assert.equal(start.data.crowd.length, 25)
  const done = await errand(ctx, start, await stations(ctx), shot)
  // Practice has a decoy in front of every spawn.
  const hit = await fire(ctx, done)
  for (const a of people) assert.ok(crew(hit, a).exposed > 0)
  await shot('decoy', hit)
  const practiced = await bluff(ctx, await jump(ctx))
  assert.equal(practiced.phase, 'warm')
  assert.ok(practiced.time > 0)
  console.log(
    'Practiced an errand, jump, fake routine and pie throw at a decoy',
  )
  await step(30 * 26)
  return sync('play', 1, 'party')
}

// A pie can interrupt the approach or even the last second of an errand.
// Re-evaluate the remaining guests independently after each steering burst.
async function finishErrands(ctx, s, map) {
  const { people, tick } = ctx
  const spectators = people.filter((a) => crew(s, a).out)
  const survivors = (state) => state.players.filter((p) => !crew(state, p).out)
  if (spectators.length && survivors(s).length > 1) {
    const after = await press(ctx, spectators, 'action', 3)
    for (const a of spectators) {
      const watching = crew(after, a).watch
      if (survivors(after).length > 1)
        assert.notEqual(watching, crew(s, a).watch, 'Switched spectator camera')
    }
    s = after
  }
  while (s.data.stage === 'party' && s.time > 4) {
    const active = people.filter(
      (a) => !crew(s, a).out && crew(s, a).done.length < 3,
    )
    if (!active.length) break
    let frames = people.length === 1 ? 14 : 48
    await Promise.all(
      active.map(async (a) => {
        const p = s.players[a.seat]
        const c = crew(s, a)
        const pie = s.data.pies.find((t) => t.target === a.seat)
        const goal = map[nextJob(s, a, map)]
        const d = distance(p, goal)
        if (pie && p.ground) {
          frames = Math.min(frames, 7)
          if (pie.life < 0.5) await a.tap('jump')
        } else if (c.pose > 0) {
          frames = Math.min(frames, Math.ceil(30 * c.pose) + 2)
        } else if (d < 1.5) {
          await a.stop()
          if (p.ground) await a.tap('action')
          else frames = Math.min(frames, 8)
        } else {
          frames = Math.min(
            frames,
            Math.max(4, Math.round((30 * (d - 0.7)) / speed(s))),
          )
          await a.toward(p, goal)
        }
      }),
    )
    s = await tick(Math.min(frames, (s.time - 3.5) * 30))
  }
  await Promise.all(people.map((a) => a.stop()))
  return s
}

export async function party(ctx, shot = none) {
  const { people, now, step, sync } = ctx
  const start = await now()
  assert.equal(start.data.stage, 'party')
  assert.equal(start.data.crowd.length, 25)
  const map = await stations(ctx)
  for (const a of people) {
    const c = crew(start, a)
    assert.equal(new Set(c.jobs).size, 3)
    assert.equal(c.done.length, 0)
    assert.equal(c.base, start.players[a.seat].score)
  }
  const done = await errand(ctx, await jump(ctx), map, shot)
  const ready = await bluff(ctx, done)
  await shot('bluff', ready)
  await aim(ctx, ready)
  const hit = await fire(ctx, ready, shot)
  let s = await finishErrands(ctx, hit, map)
  // When all rivals are out the replay may begin before the clock reaches
  // zero. Keep bursts shorter than the five-second playback.
  while (s.data.stage === 'party') {
    assert.ok(s.data.ticks < 60 * 30, 'The party clock ran out')
    s = await step(90)
  }
  const reveal = await sync('play', start.round, 'replay')
  assert.ok(reveal.data.path.length > 1)
  await Promise.all(
    ctx.pages.slice(1).map(async (page) => {
      const path = await page.evaluate(() => trio.state.data.path)
      assert.deepEqual(path, reveal.data.path, 'Guests got the full replay')
    }),
  )
  const replay = await step(15 * reveal.time)
  assert.equal(replay.data.stage, 'replay')
  await shot('replay', replay)
  await step(160)
  const end = await sync(start.round === 10 ? 'results' : 'twist', start.round)
  for (const p of end.players) {
    const c = crew(end, p)
    assert.equal(new Set(c.done).size, c.done.length)
    assert.ok(c.done.every((j) => c.jobs.includes(j)))
    assert.equal(p.score, c.base + c.done.length + 2 * c.hits)
  }
  return end
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        async function capture(label, state) {
          await shot(label)
          const hud = await ctx.host.evaluate(() => ({
            scores: [...document.querySelectorAll('.tin-score b')].map((el) =>
              Number(el.textContent),
            ),
            aim: document.querySelector('#aim').innerText,
            stats: trio.stats(),
          }))
          assert.deepEqual(
            hud.scores,
            state.players.map((p) => p.score),
          )
          if (label === 'replay') assert.match(hud.aim, /replay/i)
          if (ctx.host.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await lookAndWave(ctx)
        await practice(ctx, capture)
        const end = await party(ctx, capture)
        const c = crew(end, ctx.people[0])
        assert.ok(c.done.length > 0 && end.players[0].score > 0)
        console.log('Opening party finished', {
          errands: c.done.length,
          hits: c.hits,
          out: c.out,
          score: end.players[0].score,
          news: end.news,
        })
      }),
    9522,
  )
