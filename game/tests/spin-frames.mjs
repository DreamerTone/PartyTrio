// Drive practice in person, then let the hidden-tab bot finish the adventure.
// With --resume, instead stop after the first chapter and re-enter from scratch.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session, setup } from './rigged-devices.mjs'
const bare = process.argv.includes('--blocks')
const resume = process.argv.includes('--resume')
const prefix =
  'test-results/spin-' +
  (bare
    ? 'block-'
    : resume
      ? 'save-'
      : process.argv.includes('--final')
        ? 'finish-'
        : 'new-')
let seed = 41521
const rng = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
await harness(async (launch, base) => {
  const page = await launch(844, 390, true, setup)
  if (bare)
    await page.route('**/games/spin-cycle/view.ts*', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: "export * from '/PartyTrio/tests/spin-blocks.ts'",
      }),
    )
  async function enter() {
    await page.tap('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
    )
    const ctx = await session([page], 'touch', 'Spin Cycle')
    await ctx.enter()
    await page.waitForFunction(
      () =>
        trio.state.data.started &&
        document.querySelector('#aim').textContent.length,
    )
    return ctx
  }
  const { people, step, tick, tap, sync, now } = await enter()
  const [a] = people
  const local = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('trio:spin:v1')))
  let calls = 0,
    triangles = 0
  async function shot(name) {
    if (bare && !['intro', 'jump', 0, 4, 8, 11].includes(name)) return
    if (resume && typeof name === 'number') return
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const m = await page.evaluate(() => {
      const s = trio.state,
        d = s.data,
        p = s.players[0]
      return {
        stretch: s.round,
        beat: d.beat + 1,
        chapter: d.chapter + 1,
        title: d.title,
        twist: s.twist,
        at: +d.elapsed.toFixed(2),
        pos: [p.x, p.y, p.z].map(Math.round),
        roles: d.roles,
        on: d.pads.map((p) => p.on),
        casts: s.players.map((p) => p.stat),
        event: s.news,
        note: d.riders[0].note,
        tip: document.querySelector('#aim').textContent,
        ...trio.stats(),
      }
    })
    await page.screenshot({ path: prefix + name + '.png' })
    console.log(name, JSON.stringify(m))
    calls = Math.max(calls, m.calls)
    triangles = Math.max(triangles, m.triangles)
    assert.ok(m.calls < 150 && m.triangles < 150000)
  }
  await shot('intro')
  await tap(people, 'jump', 9)
  await shot('jump')
  await a.steer(0, -1)
  await tick(9)
  await tap(people, 'special', 4)
  await shot('dash')
  await tap(people, 'action', 6)
  await shot('cast')
  await a.stop()
  await tick(3)
  const hide = async () => {
    await page.evaluate(() =>
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: true,
      }),
    )
    await page.waitForTimeout(2400)
  }
  await hide()
  await step(123)
  await shot('contact')
  await step(166)
  await shot('zip')
  await step(520)
  await sync('play', 1)
  await step(15)
  await shot('start')
  await step(120)
  await shot('begin')
  await step(231)
  await shot('run')
  let n = 0,
    elapsed = 0
  const limit = resume ? 6 : 24
  for (let k = 1; k <= limit; k++) {
    let s = await sync('play', k)
    if (k % 2 === 0) {
      const moment = 1 + rng() * 73
      s = await step(moment * 30)
      assert.equal(s.players[0].bot, true)
      assert.equal(s.phase, 'play')
      await shot(n++)
    }
    if (!bare && [7, 19, 23].includes(k)) {
      s = await step(144)
      if (k === 7) {
        for (let q = 0; q < 10 && s.players[0].z > -52; q++) s = await step(24)
        await shot('sock')
      } else {
        for (let q = 0; q < 16 && s.players[0].z > -39; q++) s = await step(19)
        await shot(k === 19 ? 'monster' : 'charge')
      }
    }
    if (k === 24) {
      let count = 0
      while (s.phase === 'play' && count++ < 120) {
        if (s.data.beat === 9 && s.data.pads.every((p) => p.on)) {
          await page.waitForTimeout(1230)
          await shot('finale')
          break
        }
        s = await step(67)
      }
    }
    const end = await step(30 * 390)
    const d = end.data
    console.log(
      'Stretch',
      k,
      'beat',
      d.beat + 1,
      'twist',
      end.twist,
      end.phase,
      'elapsed',
      +d.elapsed.toFixed(2),
      'casts',
      end.players.map((p) => p.stat),
      'falls',
      d.riders.map((r) => r.falls),
      'wire',
      JSON.stringify(d).length,
    )
    if (end.phase === 'play') console.log(JSON.stringify(end))
    assert.equal(end.phase, k === 24 ? 'results' : 'twist')
    await sync(end.phase, k)
    elapsed += d.elapsed
    const saved = await local()
    assert.equal(saved.next, Math.min(24, k + 1))
    if (k < limit) await step(320)
  }
  console.log('Peak frames', calls, triangles, 'Elapsed seconds', elapsed)
  if (resume) {
    await page.goto(base)
    await page.waitForSelector('#name')
    const ctx = await enter()
    let s = await ctx.tick(6)
    assert.equal(s.data.save, 7)
    assert.equal(s.data.resume, 0)
    for (const [width, height] of [
      [1180, 820],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await shot('offer' + width)
      const gaps = await page.evaluate(() => {
        const rect = (q) => document.querySelector(q).getBoundingClientRect()
        return {
          chapter: rect('.sc-tool').top - rect('#title').bottom,
          pause: rect('.sc-sub').top - rect('.corner').bottom,
          skip: rect('#skipWarm').top - rect('.sc-tool').bottom,
          guide: rect('#aim').top - rect('.sc-recent').bottom,
        }
      })
      console.log('HUD gaps', width, JSON.stringify(gaps))
      assert.ok(Object.values(gaps).every((x) => x >= 1))
    }
    await shot('offer')
    const pad = { x: 6, z: 6 }
    s = await ctx.walk(ctx.people, pad, 1.12)
    assert.equal(s.data.resume, 7)
    await shot('chosen')
    s = await ctx.tap(ctx.people, 'action', 8)
    assert.equal(s.data.resume, 0)
    await ctx.walk(ctx.people, { x: 1, z: 6 }, 1.02)
    s = await ctx.walk(ctx.people, pad, 1.1)
    assert.equal(s.data.resume, 7)
    await ctx.step(750)
    s = await ctx.sync('play', 7)
    await shot('return')
    assert.equal(s.data.chapter, 1)
    assert.ok(s.players.every((p) => p.rounds === 6))
    assert.equal((await local()).next, 7)
    console.log(
      'Resumed at chapter 2, stretch 1 after reloading, cancelling and reselecting in-world.',
      s.players.map((p) => p.rounds),
    )
  } else {
    const end = await sync('results', 24)
    console.log(
      'Result',
      end.winner,
      end.players.map((p) => [p.profile.name, p.rounds, p.stat]),
      'saved',
      await local(),
    )
    assert.ok(end.players.every((p) => p.stat > 0 && p.rounds === 24))
    assert.equal(end.winner, 'team')
    assert.equal((await local()).completed, true)
    await page.waitForTimeout(730)
    await page.screenshot({ path: prefix + 'end.png' })
  }
}, 9764)
