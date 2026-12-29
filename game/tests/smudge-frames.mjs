import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import {
  state,
  step,
  settle,
  controls,
  turn,
  paper,
} from './smudge-devices.mjs'
let seed = 2993
const random = (n) =>
  Math.round(
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n,
  )
await harness(async (launch) => {
  const p = await launch(844, 390, true, () => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      raf(() => setTimeout(() => f(performance.now()), 90))
  })
  await p.tap('#solo')
  await p.waitForFunction(() => trio.state?.players.length)
  const b = await controls(p, 'touch'),
    pages = [p],
    hands = [b]
  await p.evaluate(() => trio.manual(true))
  for (const target of [
    { x: 4, z: 1 },
    { x: 4, z: -6 },
    { x: 0, z: -16 },
  ]) {
    for (let j = 0; j < 14; j++) {
      const [x, z, yaw] = await p.evaluate(() => [
        trio.state.players[0].x,
        trio.state.players[0].z,
        trio.controls.yaw,
      ])
      const dx = target.x - x,
        dz = target.z - z,
        r = Math.hypot(dx, dz)
      if (r < 1.62) break
      const c = Math.cos(yaw),
        a = Math.sin(yaw)
      await b.move((c * dx - a * dz) / r, (a * dx + c * dz) / r)
      await settle(
        pages,
        Math.min(30, Math.max(3, Math.floor((r - 0.7) * 3.8))),
      )
    }
  }
  await b.stop()
  await settle(pages, 5)
  assert.equal((await state(p)).players[0].vote, 'Pass the Smudge')
  await step(p, 65)
  await step(p, 4)
  await p.waitForFunction(() => trio.state.data.stage === 'draw')
  const snap = async (k) => {
    await p.waitForFunction(
      () => document.querySelector('#studio')?.innerText.length,
    )
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    const info = await p.evaluate(() => [
      trio.state.phase,
      trio.state.round,
      trio.state.data.stage,
      trio.state.data.pass,
      trio.stats(),
      document.querySelector('#studio')?.innerText,
    ])
    console.log(k, ...info)
    assert.ok(info[4].calls < 150 && info[4].triangles < 150000)
    await p.screenshot({ path: 'test-results/pass-the-smudge-' + k + '.png' })
  }
  const scribble = async () => {
    // Feed browser pen gestures along a sample doodle. No direct state changes.
    await p.locator('#paper').evaluate(async (canvas) => {
      const { botSketch, decode } =
        await import('/PartyTrio/src/games/pass-the-smudge/sketch.ts')
      const { prompts, chains, pass, authors } = trio.state.data
      const prev = chains[authors[0]][pass - 1]
      const lines = decode(botSketch(prompts[authors[0]], prev, pass, 0, 1))
      const r = canvas.getBoundingClientRect()
      for (const { dots } of lines) {
        function emit(type, [x, y, w]) {
          canvas.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerType: 'pen',
              pointerId: 9,
              pressure: w / 8,
              clientX: r.left + (x / 256) * r.width,
              clientY: r.top + (y / 192) * r.height,
            }),
          )
        }
        emit('pointerdown', dots[0])
        for (const pt of dots.slice(1)) emit('pointermove', pt)
        emit('pointerup', dots.at(-1))
      }
    })
    await settle(pages, 5)
  }
  await snap('start')
  await paper(pages, hands)
  await b.draw(0)
  await snap('practice')
  await turn(pages, 'warm', 'gallery')
  await b.tap('action')
  await settle(pages, 9)
  await snap('gifts')
  await turn(pages, 'play', 'draw', 0)
  for (let round = 1; round <= 2; round++) {
    if (round === 2) {
      await p.locator('.pt-twist').first().tap()
      await settle(pages, 320)
      await p.waitForSelector('#customPrompt')
      await p.fill('#customPrompt', 'Crab with a bow in the rain')
      await settle(pages, 3)
      await turn(pages, 'play', 'draw')
      await snap(7)
    }
    await paper(pages, hands)
    for (let k = 0; k <= 5; k++) {
      await scribble()
      await step(p, 15 + random(k ? 730 : 350))
      if (round === 1 && (k === 0 || k === 3)) await snap(k)
      if (round === 2 && k === 0) await snap(8)
      if (k === 5) break
      await turn(pages, 'play', 'peek', k + 1)
      await step(p, 6 + random(110))
      const effect = (await state(p)).data.effects[k + 1]
      await snap('effect-' + effect)
      if (round === 1 && k < 2) await snap(k + 1)
      await turn(pages, 'play', 'draw', k + 1)
    }
    await turn(pages, 'play', 'guess', 5)
    if (round === 1) {
      await step(p, random(350))
      await snap(4)
    }
    await turn(pages, 'play', 'gallery', 5)
    await step(p, 100 + random(340))
    await b.tap('special')
    await settle(pages, 10)
    await snap(round === 1 ? 5 : 9)
    if (round === 2) break
    await b.move(-1, 0)
    await settle(pages, 31)
    await b.stop()
    await settle(pages, 45 + random(201))
    await snap(6)
    await turn(pages, 'twist')
  }
}, 9556)
