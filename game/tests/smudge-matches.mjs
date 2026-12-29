// node tests/smudge-matches.mjs [1|2|3]
import { harness, meet } from './browsers.mjs'
import {
  game,
  config,
  state,
  step,
  sync,
  turn,
  settle,
  controls,
  paper,
  series,
  gifts,
} from './smudge-devices.mjs'
import assert from 'node:assert/strict'

function setup() {
  // Virtual gamepad only for the Boardwalk and lagged walking test. Players
  // use their own mouse to paint and their own keyboard to vote and throw.
  window.path = []
  navigator.getGamepads = () => {
    const actor = window.trio?.state?.players.find((p) => p.id === trio.id)
    if (!actor || !window.path.length || actor.vote) return []
    const target = window.path[0],
      x = target.x - actor.x,
      z = target.z - actor.z
    const r = Math.hypot(x, z)
    if (r < 1.5 && window.path.length > 1) window.path.shift()
    const d = Math.max(3.5, r),
      c = Math.cos(trio.controls.yaw),
      s = Math.sin(trio.controls.yaw)
    return [
      {
        connected: true,
        buttons: [],
        axes: [(x * c - z * s) / d, (x * s + z * c) / d, 0, 0],
      },
    ]
  }
  window.drops = 0
  const send = RTCDataChannel.prototype.send
  const counts = new WeakMap()
  RTCDataChannel.prototype.send = function (data) {
    if (!sessionStorage.smudgeLag) return send.call(this, data)
    const k = (counts.get(this) || 0) + 1
    counts.set(this, k)
    if (k % 9 === 0) {
      window.drops++
      return
    }
    setTimeout(() => {
      if (this.readyState === 'open') send.call(this, data)
    }, 150)
  }
}

async function manual(host, enabled) {
  await host.evaluate((enabled) => {
    clearInterval(window.heartbeat)
    trio.manual(enabled)
    // Retain periodic host snapshots between intentional large steps.
    if (enabled) window.heartbeat = setInterval(() => trio.advance(2), 420)
  }, enabled)
}

async function enter(pages) {
  await Promise.all(
    pages.map((page) =>
      page.evaluate(async (game) => {
        const { doors, open } = await import('/PartyTrio/src/kit/types.ts')
        if (!open.includes(game)) throw new Error('Missing ' + game + ' door')
        window.path = [
          { x: 5, z: 2 },
          { x: 4, z: -6 },
          doors.find((d) => d.name === game),
        ]
      }, game),
    ),
  )
  await sync(pages, 'warm', 'draw', 0)
  await manual(pages[0], true)
  await Promise.all(
    pages.map((p) =>
      p.evaluate(() => {
        window.path = []
      }),
    ),
  )
}

async function verifyGallery(pages) {
  const all = await Promise.all(
    pages.map((p) => p.evaluate(() => trio.state.data.chains)),
  )
  assert.ok(
    all[0].every((c) => c.length === 6 && c.every((img) => img.length >= 8)),
  )
  for (const chains of all) assert.deepEqual(chains, all[0])
  console.log('Same six drawings per chain in', pages.length, 'browser(s)')
}

async function reconnect(pages) {
  const host = pages[0],
    guest = pages.at(-1)
  const before = await guest.evaluate(() => ({
    profile: trio.state.players.find((p) => p.id === trio.id).profile,
    id: trio.id,
    chains: trio.state.data.chains,
  }))
  await manual(host, false)
  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => (sessionStorage.smudgeLag = 'yes')),
    ),
  )
  const samples = await guest.evaluate(async () => {
    const actor = trio.state.players.find((p) => p.id === trio.id)
    window.path = [{ x: actor.x > 0 ? 1.8 : -1.8, z: 5.2 }]
    const points = [],
      start = performance.now()
    do {
      await new Promise((r) => requestAnimationFrame(r))
      const { x, z } = trio.position()
      points.push({ x, z, t: performance.now() - start })
    } while (points.length < 6 || performance.now() - start < 2300)
    window.path = []
    return points
  })
  const drops = await Promise.all(
    pages.map((p) => p.evaluate(() => window.drops)),
  )
  await guest.reload()
  await sync(pages, 'play', 'gallery', 5)
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        (id) => trio.state.players.some((p) => p.id === id && !p.bot),
        before.id,
        config,
      ),
    ),
  )
  const after = await guest.evaluate(() => ({
    profile: trio.state.players.find((p) => p.id === trio.id).profile,
    id: trio.id,
    chains: trio.state.data.chains,
  }))
  assert.deepEqual(after, before)
  await Promise.all(
    pages.map((page) =>
      page.evaluate(() => sessionStorage.removeItem('smudgeLag')),
    ),
  )
  await guest.waitForTimeout(300)
  await manual(host, true)
  assert.ok(drops.every((d) => d > 0))
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const strides = samples.slice(1).map((p, i) => distance(p, samples[i]))
  const travel = strides.reduce((a, b) => a + b, 0),
    net = distance(samples[0], samples.at(-1))
  console.log('Gallery seat and all pictures restored, 150 ms each way', {
    drops,
    travel,
    net,
    steps: strides.length,
  })
  assert.ok(net > 1 && net / travel > 0.65)
  assert.ok(
    strides.every(
      (d, i) => d < 1.5 + 0.012 * (samples[i + 1].t - samples[i].t),
    ),
  )
}

async function voteAndWrite(pages) {
  const host = pages[0]
  await turn(pages, 'twist')
  const { options } = await state(host)
  await Promise.all(
    pages.map(async (page) => {
      await page.waitForSelector('.pt-twist')
      assert.equal(await page.locator('.pt-twist:enabled').count(), 2)
      await page.keyboard.press('q')
    }),
  )
  await settle(pages)
  await host.waitForFunction(
    () => trio.state.players.every((p) => p.bot || p.vote === '1'),
    null,
    config,
  )
  await turn(pages, 'play', 'write', 0)
  const s = await state(host)
  assert.equal(s.twist, options[1])
  assert.equal(s.data.effects[1], options[1])
  const labels = [
    'Fish under a rainbow',
    'Cat in a boat',
    'Crab in a hat',
  ].slice(0, pages.length)
  await Promise.all(
    pages.map(async (p, n) => {
      await p.fill('#customPrompt', labels[n])
      await p.locator('#customPrompt').blur()
    }),
  )
  await settle(pages)
  await host.waitForFunction(
    (labels) => labels.every((v, n) => trio.state.data.prompts[n] === v),
    labels,
    config,
  )
  await turn(pages, 'play', 'draw', 0)
  console.log('Team vote and custom prompts reached the room')
}

async function match(launch, n) {
  console.log('Smudge', n, 'human(s)')
  const pages = await meet(launch, n, setup)
  const host = pages[0]
  const roster = (await state(host)).players.map((p) => p.id)
  const bindings = await Promise.all(pages.map((p) => controls(p, 'keys')))
  await enter(pages)
  await paper(pages, bindings)
  await Promise.all(bindings.map((b, i) => b.draw(i)))
  await settle(pages)
  await turn(pages, 'warm', 'gallery')
  await gifts(pages, bindings)
  await turn(pages, 'play', 'draw', 0)
  const effects = new Set()
  for (let round = 1; round <= 2; round++) {
    for (const effect of await series(pages, bindings)) effects.add(effect)
    await verifyGallery(pages)
    await gifts(pages, bindings)
    if (round === 1) {
      if (n > 1) await reconnect(pages)
      await voteAndWrite(pages)
    }
  }
  assert.deepEqual([...effects].sort(), [0, 1, 2, 3, 4, 5, 6, 7])
  await turn(pages, 'results')
  const finals = await Promise.all(
    pages.map(async (p) => {
      await p.waitForSelector('.pt-end')
      const s = await state(p)
      assert.deepEqual(
        s.players.map((p) => p.id),
        roster,
      )
      assert.ok(s.players.every((p) => !p.wins && !p.rounds))
      const text = await p.innerText('.pt-end')
      assert.doesNotMatch(text, /\b(?:wins?|winner|score)\b/i)
      return p.innerText('.pt-standings')
    }),
  )
  assert.ok(finals.every((f) => f === finals[0]))
  await Promise.all(pages.map((p) => p.keyboard.press('q')))
  await settle(pages)
  await sync(pages, 'board')
  await manual(host, false)
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        () =>
          document.querySelector('#place').textContent === 'The Boardwalk' &&
          !document.querySelector('.pt-end'),
        null,
        config,
      ),
    ),
  )
  console.log(n, 'human(s), all effects, scoreless results and return')
  await Promise.all(pages.map((p) => p.context().browser().close()))
}
await harness(async (launch) => {
  for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3])
    await match(launch, n)
})
