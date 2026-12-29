import { harness } from './browsers.mjs'
import assert from 'node:assert/strict'
const game = process.argv[2] || 'Fry Fight'
const slug = game.toLowerCase().replaceAll(' ', '-')
let seed = 45473
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
await harness(async (launch) => {
  const p = await launch(844, 390, true, () => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) =>
      raf(() => setTimeout(() => fn(performance.now()), 110))
  })
  await p.tap('#solo')
  await p.waitForFunction(() => window.trio?.state?.players.length)
  const destination = await p.evaluate(
    async (name) =>
      (await import('/PartyTrio/src/kit/types.ts')).doors.find(
        (d) => d.name === name,
      ),
    game,
  )
  await p.evaluate((goal) => {
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        const c = trio.controls,
          s = trio.state
        const me = s.players[0]
        let target = s.phase === 'board' ? goal : window.target
        const buttons = []
        if (
          s.game === 'Stack Shack' &&
          s.data.cooks &&
          ['warm', 'play'].includes(s.phase)
        ) {
          const d = s.data
          const held = d.cooks[me.id].hand
          target = d.carrier
            ? { x: 7, z: 0 }
            : held || d.order.length === d.stack.length
              ? { x: 0, z: 0 }
              : { x: d.stack.length ? 6 : -6, z: -5.5 }
          const near = Math.hypot(target.x - me.x, target.z - me.z) < 1.7
          const stacking = held && d.order[d.stack.length] === held
          const act = near && (stacking || !held)
          buttons[2] = { pressed: act && Math.floor(s.frame / 4) % 2 === 0 }
          if (!held && d.stack.length === 0 && me.z > 0 && Math.abs(me.x) < 2.2)
            target = { x: -3, z: 1 }
        }
        if (!target) return []
        const dx = target.x - me.x,
          dz = target.z - me.z
        const r = Math.max(2, Math.hypot(dx, dz))
        return [
          {
            connected: true,
            buttons,
            axes: [
              (dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) / r,
              (dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / r,
              0,
              0,
            ],
          },
        ]
      },
    })
  }, destination)
  await p.waitForFunction(() => trio.state.phase === 'warm', null, {
    timeout: 16000,
  })
  async function snap(index) {
    await p.waitForTimeout(300)
    await p.screenshot({ path: 'test-results/' + slug + '-' + index + '.png' })
    const data = await p.evaluate(() => [
      trio.state.frame,
      trio.state.round,
      trio.state.twist,
      trio.stats(),
    ])
    console.log(index, data)
    assert.ok(data[3].calls < 150 && data[3].triangles < 150000)
  }
  const skip = async (n) => {
    await p.evaluate((n) => trio.advance(n), n)
    await p.waitForTimeout(230)
  }
  await p.waitForFunction(
    () => document.getElementById('gameInfo').innerText.length > 0,
  )
  await snap('start')
  await skip(140)
  await snap('practice')
  await skip(780)
  for (let k = 0; k < 10; k++) {
    if (
      (game === 'Stack Shack'
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : [2, 3, 5, 6, 8, 9]
      ).includes(k)
    ) {
      await skip(4000)
      await p.evaluate(() => {
        if (trio.state.phase === 'twist') trio.advance(330)
      })
    }
    await p.waitForFunction(() => trio.state.phase === 'play')
    await p.evaluate(
      (x) => {
        window.target = { x, z: 0 }
      },
      random() * 16 - 8,
    )
    await p.waitForTimeout(150)
    if (game === 'Stack Shack') {
      for (let j = 0; j < 6; j++) await skip(5 + Math.round(random() * 19))
    } else await skip(Math.round(10 + random() * (k ? 610 : 250)))
    await p.evaluate(() => {
      window.target = null
    })
    await snap(k)
  }
}, 9511)
