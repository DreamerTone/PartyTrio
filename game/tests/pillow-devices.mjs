// node tests/pillow-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices, wait } from './rigged-devices.mjs'
import { lookAndWave, press } from './act-devices.mjs'

export const game = 'Pillow Fort'
const none = async () => {}
const crew = (s, a) => s.data.crew[a.id]
const lamp = { x: 0, z: 0 }
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

async function labels(ctx, air) {
  await Promise.all(
    ctx.pages.map((page) =>
      page.waitForFunction(
        ([build, fire]) => {
          const label = (key) =>
            document.querySelector('[data-pt-button="' + key + '"]')?.ariaLabel
          return (
            document.querySelector('.pf-stock') &&
            label('jump') === 'Jump' &&
            label('action') === build &&
            label('special') === fire
          )
        },
        air ? ['Ramp', 'Sock'] : ['Wall', 'Pillow'],
        wait,
      ),
    ),
  )
}

async function advance(ctx, s, people, goal, frames) {
  await Promise.all(people.map((a) => a.toward(s.players[a.seat], goal(a))))
  const moved = await ctx.tick(frames)
  await Promise.all(people.map((a) => a.stop()))
  return moved
}

// Try both sets of prompts, first against practice targets and then against
// moving opponents. Check the objects in the authoritative simulation.
async function opening(ctx, start, shot) {
  const { people, step } = ctx
  const warm = start.phase === 'warm'
  await labels(ctx, false)
  const fired = await press(ctx, people, 'special', 3)
  for (const a of people) {
    assert.ok(crew(fired, a).pillow)
    assert.ok(fired.data.shots.some((t) => t.owner === a.id && !t.sock))
  }
  if (!warm) await shot('pillow')
  const built = await press(ctx, people, 'action', 4)
  for (const a of people) {
    assert.ok(crew(built, a).wall)
    assert.ok(built.data.blocks.some((b) => b.owner === a.id && !b.ramp))
  }
  if (warm) await shot('wall')
  // The bots can put cover directly across the planned ramp. Step out
  // past our wall into an open lane before the build cooldown expires.
  let ready = built
  if (!warm) {
    await advance(ctx, built, people, () => ({ x: 5, z: 7 }), 12)
    ready = await ctx.tick(4)
  }
  const refill = Math.max(
    ...people.flatMap((a) => [
      crew(ready, a).build,
      ready.players[a.seat].cool,
    ]),
  )
  await step(30 * refill + 3)
  const jumping = await press(ctx, people, 'jump', 4)
  for (const a of people) {
    assert.ok(jumping.players[a.seat].y > 0 && !jumping.players[a.seat].ground)
  }
  await labels(ctx, true)
  const ramp = await press(ctx, people, 'action', 3)
  for (const a of people) {
    assert.ok(crew(ramp, a).ramp)
    assert.ok(ramp.data.blocks.some((b) => b.owner === a.id && b.ramp))
  }
  const lob = await press(ctx, people, 'special', 3)
  for (const a of people) {
    assert.ok(crew(lob, a).sock)
    assert.ok(lob.data.shots.some((t) => t.owner === a.id && t.sock))
  }
  if (!warm) await shot('sock')
  const landed = await step(27)
  const climbed = await advance(
    ctx,
    landed,
    people,
    (a) => ramp.data.blocks.find((b) => b.owner === a.id && b.ramp),
    12,
  )
  for (const a of people) {
    const p = climbed.players[a.seat]
    assert.ok(distance(p, landed.players[a.seat]) > 0.4, 'Ran after the lob')
    if (warm) {
      assert.ok(p.ground && p.y > 0.4, 'Climbed after landing')
      assert.equal(crew(climbed, a).hits, 2, 'Both shots hit the target')
    }
  }
  if (warm) await shot('climb')
  console.log(
    start.phase,
    'verified pillow, wall, jump, ramp, sock and run',
    climbed.players.slice(0, people.length).map((p) => p.y.toFixed(2)),
  )
  return ctx.tick(4)
}

export async function practice(ctx, shot = none) {
  const start = await ctx.now()
  assert.equal(start.phase, 'warm')
  const done = await opening(ctx, start, shot)
  assert.equal(done.phase, 'warm')
  await ctx.step(30 * 26)
  return ctx.sync('play', 1)
}

export async function night(ctx, start, shot = none) {
  const { people, step, sync } = ctx
  let s = start
  if (s.round === 1 && people.length === 1) s = await opening(ctx, s, shot)
  else {
    // Give any returning guest time to recover from a bot's last shot.
    if (s.round === 5 && people.length > 1) s = await step(65)
    // Close the gap so the knockback from the first hit doesn't put
    // everyone out of range. The far lane jumps on the mattress.
    else await advance(ctx, s, people.slice(0, 2), () => lamp, 16)
    // Trade three shots before moving to the light. The clock skips the
    // time between successive shots but the worker still runs every tick.
    for (let i = 0; i < 3; i++) s = await press(ctx, people, 'special', 51)
    for (const a of people) assert.ok(crew(s, a).pillow)
  }
  const lastLife = s.twist === 5 ? 24 : 17
  s = await step(30 * (s.time - lastLife) + 4)
  assert.ok(s.data.dark && !s.data.finished)
  const runners = people.filter((a) => distance(s.players[a.seat], lamp) > 1)
  if (runners.length) s = await advance(ctx, s, runners, () => lamp, 25)
  s = await press(ctx, people, 'special', 5)
  await shot('dark')
  // Alternate who chases the last three points. A knockout can end
  // the round early, before the final approach to the night-light.
  s = await step(30 * (s.time - 5))
  if (s.phase === 'play' && !s.data.finished) {
    const a = people[s.round % people.length]
    const d = distance(s.players[a.seat], lamp)
    if (!crew(s, a).out && d > 1) {
      await advance(ctx, s, [a], () => lamp, Math.round((30 * d) / 6.2))
      await ctx.tick(4)
    }
  }
  if (s.phase === 'play') await step(30 * 10)
  const end = await sync(start.round === 9 ? 'results' : 'twist', start.round)
  assert.ok(end.data.finished)
  for (const [i, p] of end.players.entries()) {
    const kos = crew(end, p).kos
    assert.equal(
      p.score,
      start.players[i].score + 2 * kos + (p.id === end.data.victor ? 3 : 0),
    )
    assert.equal(p.stat, start.players[i].stat + kos)
  }
  return end
}

if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        const capture = async (label) => {
          await shot(label)
          const hud = await ctx.host.evaluate(() => ({
            stats: trio.stats(),
            shown: [...document.querySelectorAll('.pf-score div b')].map((el) =>
              Number(el.textContent),
            ),
            actual: trio.state.players.map((p) => p.score),
          }))
          assert.deepEqual(hud.shown, hud.actual)
          if (ctx.host.viewportSize().width === 844)
            assert.ok(hud.stats.calls < 150 && hud.stats.triangles < 150000)
        }
        await labels(ctx, false)
        await lookAndWave(ctx)
        const start = await practice(ctx, capture)
        const end = await night(ctx, start, capture)
        console.log(
          'Opening night complete',
          end.news,
          'scores',
          end.players.map((p) => p.score),
        )
      }),
    9522,
  )
