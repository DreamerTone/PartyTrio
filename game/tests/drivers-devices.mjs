// node tests/drivers-devices.mjs [phone|ipad|keyboard|controller]
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { devices } from './rigged-devices.mjs'

export const game = 'Backseat Drivers'
const none = async () => {}
const roles = (d) => [d.driver, d.pedals, d.roof].filter(Boolean)
const toolNames = ['horn', 'wipe', 'boost', 'grab']
const clamp = (v, max = 1) => Math.max(-max, Math.min(max, v))
const caches = new WeakMap()
async function cockpit(ctx) {
  if (caches.has(ctx)) return caches.get(ctx)
  const { host, people } = ctx
  const { mode, radius, lines } = await host.evaluate(async () => {
    const { road, fork, finish } =
      await import('/PartyTrio/src/games/backseat-drivers/rules.ts')
    const lines = Array.from({ length: 3 }, (_, i) =>
      Array.from({ length: finish + 1 }, (_, m) => ({
        x: road(m, i),
        fork: fork(m),
      })),
    )
    return {
      mode: trio.controls.device,
      radius: document.querySelector('.pt-stick').offsetWidth * 0.38,
      lines,
    }
  })
  const many = people.length > 1
  assert.ok(!many || mode === 'pad')
  // Correct for each device's stick dead zone and physical travel. This only
  // positions sticks and presses buttons, leaving all driving to the game.
  const axis = (x) => {
    if (!x) return 0
    const sign = Math.sign(x)
    if (mode === 'touch') return ((0.065 * sign + 0.935 * x) * radius) / 64
    if (mode === 'pad') return 0.17 * sign + 0.83 * x
    return Math.abs(x) < 0.28 ? 0 : sign
  }
  const send = async (a, { x = 0, z = 0, buttons = [] }) => {
    if (mode === 'pad') {
      await a.page.evaluate(
        async ({ x, z, buttons, many }) => {
          pad.axes = [x, z, 0, 0]
          for (const n of buttons) pad.buttons[n] = { pressed: true, value: 1 }
          const delay = (t) => new Promise((r) => setTimeout(r, t))
          // Keep a button edge across two reads, then release before the
          // next command. Guest samples traverse the real data channel.
          if (buttons.length) {
            await delay(42)
            for (const n of buttons)
              pad.buttons[n] = { pressed: false, value: 0 }
          }
          await delay(many ? 100 : 25)
        },
        {
          x: axis(x),
          z: axis(z),
          buttons: buttons.map((b) => ({ jump: 0, special: 1, action: 2 })[b]),
          many,
        },
      )
    } else {
      for (const b of buttons) await a.tap(b)
      await a.steer(axis(x), axis(z))
      // Chromium can coalesce two rapid moves. Advance the clock only
      // after the actual thumb control has received the new position.
      if (mode === 'touch')
        await a.page.waitForFunction(
          ([x, z]) => {
            const actual = trio.controls
            return (
              Math.abs(actual.stickZ - z) < 0.04 &&
              Math.abs(actual.stickX - x) < 0.04
            )
          },
          [x, z],
          { polling: 15, timeout: 4000 },
        )
    }
  }
  // Keep each short steering burst and its acknowledgement in one
  // browser task. This is the same worker clock as the shared step helper.
  const tick = (n) =>
    host.evaluate(
      async ({ n, wait }) => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
        if (wait) await sleep(40)
        const { frame, phase } = trio.state
        window.lastStep = performance.now()
        trio.advance(n)
        while (trio.state.frame < frame + n && trio.state.phase === phase) {
          if (performance.now() - window.lastStep > 7000)
            throw Error('Clock did not advance')
          await sleep(6)
        }
        return trio.state
      },
      { n, wait: mode !== 'pad' },
    )
  const apply = async (s, command, n) => {
    if (
      mode === 'keys' &&
      people[0].id === s.data.driver &&
      s.phase === 'play'
    ) {
      // Pulse a digital direction to approximate a partial turn. Release
      // the actual key before the remaining frames, just as a player does.
      const a = people[0]
      const input = command(0, a)
      const held = Math.round(n * Math.abs(input.x || 0))
      await send(a, { ...input, x: held >= 2 ? Math.sign(input.x) : 0 })
      if (held >= 2 && n - held >= 2) {
        await tick(held)
        await a.stop()
        return tick(n - held)
      }
      return tick(n)
    }
    await Promise.all(
      people.map((a) => send(a, command(roles(s.data).indexOf(a.id), a))),
    )
    return tick(n)
  }
  const stop = async () => Promise.all(people.map((a) => a.stop()))
  const result = { apply, stop, mode, lines }
  caches.set(ctx, result)
  return result
}

export async function practice(ctx, shot = none) {
  const { people, now, step, sync } = ctx
  const { apply, stop } = await cockpit(ctx)
  const used = new Set(),
    duties = people.map(() => new Set())
  let s = await now()
  for (let leg = 0; leg < 3; leg++) {
    assert.equal(s.phase, 'warm')
    assert.equal(s.data.checkpoint, leg)
    const ordered = roles(s.data),
      human = (n) => people.some((a) => a.id === ordered[n])
    for (const a of people) duties[a.seat].add(ordered.indexOf(a.id))
    // Jump with each job. The pedals alternate throttle and brake.
    if (s.data.hopCool > 0) s = await step(s.data.hopCool * 30 + 2)
    const old = s.data.van.x
    s = await apply(
      s,
      (role, a) => ({
        x: role === 0 ? 0.65 : 0,
        z: role === 1 ? -1 : 0,
        buttons: a.seat === 0 ? ['jump'] : [],
      }),
      11,
    )
    assert.ok(s.data.air && s.data.van.y > 0, 'Van jumped')
    if (human(0))
      assert.ok(s.data.steering > 0.1 && s.data.van.x !== old, 'Steered')
    if (human(1)) {
      let speed = s.data.speed
      s = await apply(s, (r) => ({ z: r === 1 ? 1 : 0 }), 10)
      console.log(
        'Brake',
        speed.toFixed(1),
        'to',
        s.data.speed.toFixed(1),
        'Boost',
        s.data.boost,
      )
      assert.ok(s.data.speed < speed, 'Brake slowed the van')
      speed = s.data.speed
      s = await apply(s, (r) => ({ z: r === 1 ? -1 : 0 }), 12)
      assert.ok(
        s.data.speed > speed || s.data.hit || s.data.speed >= 10,
        'Gas accelerated',
      )
    }
    await stop()
    await shot('practice-' + leg, s)
    if (ordered.length === 2 || human(2)) {
      for (
        let attempt = 0;
        attempt < 10 && s.data.ticks < (leg + 1) * 240 - 16;
        attempt++
      ) {
        const t = ordered.length === 2 ? attempt % 4 : s.data.tool
        const role = ordered.length === 2 ? Math.floor(t / 2) : 2
        if (!s.data.cooldowns[t]) {
          const key = ordered.length === 2 && t % 2 ? 'special' : 'action'
          s = await apply(s, (r) => ({ buttons: r === role ? [key] : [] }), 6)
          assert.ok(
            s.data[toolNames[t]] > 0 && s.data.cooldowns[t] > 0,
            toolNames[t] + ' activated',
          )
          used.add(t)
        }
        if (ordered.length === 3) {
          s = await apply(
            s,
            (r) => ({ buttons: r === 2 ? ['special'] : [] }),
            4,
          )
          assert.equal(s.data.tool, (t + 1) % 4, 'Next cycled roof tools')
        }
        if (used.size === 4) break
        if (attempt >= 3) {
          const next = Math.min(
            ...s.data.cooldowns.filter((_, i) => !used.has(i)),
          )
          if (next > 0 && s.data.ticks + next * 30 < (leg + 1) * 240 - 20)
            s = await step(next * 30 + 2)
        }
      }
    }
    await stop()
    if (leg < 2) s = await step((leg + 1) * 240 - s.data.ticks + 2)
  }
  assert.equal(used.size, 4)
  for (const set of duties) assert.equal(set.size, s.players.length)
  console.log(
    'Practice verified seat swaps, steering, gas, brake, jump and all four tools',
  )
  await step(30 * 26)
  return sync('play', 1)
}

// Aim for a point on the route just beyond the end of this steering input.
// Allow for the steering lag on ice and for the extra width at a split.
function target(d, lines, m) {
  const road = lines[d.arena]
  const at = (t) => road[Math.max(0, Math.min(720, Math.round(t)))]
  const q = m % 240,
    mid = m - q + 144
  let offset = 0
  if (q > 92 && q < 190) {
    const side = d.side || -at(mid).fork
    offset = side * 3.86 * Math.min(1, (q - 92) / 22, (190 - q) / 15)
  }
  for (const o of d.objects) {
    if (o.kind !== 'rock') continue
    const r = Math.abs(m + o.z)
    if (r < 19)
      offset += Math.sign(at(-o.z).x - o.x) * 2.45 * Math.min(1, (19 - r) / 14)
  }
  return at(m).x + offset
}
function plan(s, lines) {
  const d = s.data,
    m = d.progress,
    q = m % 240
  const v = Math.max(8, d.speed)
  // Reconsider steering before bends, pick-ups, lane changes and hazards.
  const gate = 88 - 3.1 - 0.55 * v
  const marks = [
    29,
    43,
    55,
    63,
    gate,
    87,
    103,
    115,
    137,
    145,
    163,
    174,
    186,
    199,
    216,
    228,
    240,
  ]
  const next = marks.find((t) => t > q + 1.45) ?? 240
  const frames = Math.max(4, Math.min(32, Math.round(((next - q) * 30) / v)))
  const lag = (s.twist === 3 ? 0.39 : 0.15) * (d.air ? 1.4 : 1)
  const aim = target(d, lines, m + v * (frames / 30 + lag))
  const x = clamp(
    (aim - d.van.x - d.van.vx * lag) / (10.5 * Math.max(0.34, frames / 30)),
  )
  const brake = d.sway > 0.85 && d.speed > 10
  const controls = [
    { x, buttons: [] },
    { z: brake ? 0.6 : -1, buttons: [] },
    { buttons: [] },
  ]
  const jump = d.objects.some((o) => {
    const ahead = -o.z - m
    return (
      !o.gone &&
      (o.kind === 'barrier' ||
        (o.kind === 'rough' && Math.abs(o.x - d.van.x) < 4)) &&
      ahead > 3.1 &&
      ahead < 4.8 + v * 0.62
    )
  })
  if (jump && !d.hopCool) controls[0].buttons.push('jump')
  let wanted = 0,
    activate = false
  if (q < 40 || q >= 167) {
    wanted = 0
    activate =
      ((q >= 28 && q < 40) || q >= 183) &&
      d.objects.some(
        (o) =>
          !o.gone && o.kind === 'traffic' && -o.z - m >= 0 && -o.z - m < 27,
      )
  } else if (q < 76 || d.splat) {
    wanted = 1
    activate = !!d.splat || (q >= 55 && q < 62)
  } else if (q < 110) {
    wanted = 2
    activate = q >= 79
  } else {
    wanted = 3
    activate = d.objects.some(
      (o) =>
        !o.gone &&
        o.kind === 'repair' &&
        -o.z - m <= 12 &&
        -o.z - m >= -1 &&
        (Math.abs(o.x - d.van.x) <= 4 || s.round === 1),
    )
  }
  if (d.roof) {
    if (d.tool !== wanted) controls[2].buttons.push('special')
    if (
      (d.tool === wanted || (d.tool + 1) % 4 === wanted) &&
      activate &&
      !d.cooldowns[wanted]
    )
      controls[2].buttons.push('action')
  } else if (activate && !d.cooldowns[wanted])
    controls[Math.floor(wanted / 2)].buttons.push(
      wanted % 2 ? 'special' : 'action',
    )
  return { frames, controls, wanted }
}

export async function drive(
  ctx,
  shot = none,
  duties = ctx.people.map(() => new Set()),
) {
  const { people, now, step, sync } = ctx
  const { apply, stop, lines } = await cockpit(ctx)
  let s = await now(),
    leg = -1
  const start = s
  const total = s.players[0].rounds
  const active = new Set(),
    confirmed = new Set()
  for (
    let i = 0;
    i < 160 && s.phase === 'play' && s.data.stage === 'run';
    i++
  ) {
    const d = s.data,
      order = roles(d)
    assert.equal(order.length, s.players.length)
    if (leg !== d.checkpoint) {
      leg = d.checkpoint
      assert.deepEqual(
        order,
        s.players.map(
          (_, k) => s.players[(s.round - 1 + leg + k) % order.length].id,
        ),
      )
      for (const a of people) duties[a.seat].add(order.indexOf(a.id))
      await shot('leg-' + leg, s)
      // A short brake and release as the second pedal change takes effect.
      if (s.round === 1 && leg === 2) {
        const slowed = await apply(s, (r) => ({ z: r === 1 ? 1 : 0 }), 5)
        if (
          people.some((a) => a.id === d.pedals) &&
          slowed.data.speed < d.speed
        )
          confirmed.add('brake')
        s = slowed
        continue
      }
    }
    const { controls, frames, wanted } = plan(s, lines)
    s = await apply(
      s,
      (r, a) => {
        const input = controls[r]
        if (input.buttons.length || input.x || input.z) active.add(a.id)
        return input
      },
      frames,
    )
    if (start.round === 1)
      for (const a of people) {
        const r = order.indexOf(a.id),
          cmd = controls[r]
        if (r === 0 && Math.abs(s.data.steering) > 0.1) confirmed.add('steer')
        if (r === 1 && s.data.speed > 10) confirmed.add('gas')
        if (cmd.buttons.includes('jump') && s.data.hopCool > 0)
          confirmed.add('jump')
        if (d.roof && r === 2 && d.tool !== s.data.tool) confirmed.add('next')
        if (
          (r === 2 || !d.roof) &&
          cmd.buttons.some((b) => b !== 'jump') &&
          d.cooldowns[wanted] === 0 &&
          s.data.cooldowns[wanted] > 0
        )
          confirmed.add(toolNames[wanted])
      }
  }
  await stop()
  if (start.round === 1)
    console.log('Live driving feedback', Array.from(confirmed))
  assert.equal(s.data.stage, 'delivery')
  assert.ok(s.data.progress > 240, 'Passed the first checkpoint')
  assert.equal(active.size, people.length)
  await shot('delivery', s)
  const delivered = s.data.progress >= 720 && s.data.hp > 0
  if (s.phase === 'play') await step(90)
  const end = await sync(start.round === 9 ? 'results' : 'twist', start.round)
  for (const p of end.players) assert.equal(p.rounds, total + Number(delivered))
  console.log(
    'Run',
    start.round,
    s.data.reason,
    Math.round(s.data.progress),
    'm',
    end.players[0].rounds,
    'deliveries',
  )
  return end
}
if (import.meta.main)
  await harness(
    (launch) =>
      devices(launch, game, async (ctx, shot) => {
        await practice(ctx, shot)
        const end = await drive(ctx, shot)
        assert.equal(end.data.checkpoint, 2)
      }),
    9522,
  )
