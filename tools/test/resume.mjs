// node tools/test/resume.mjs [seconds away] — browser lifecycle and real audio.
// Model iOS interruptions with the events Safari sends, including a resize.
import assert from 'node:assert/strict'
import { lab } from './lab.mjs'
const { p, end, log } = await lab({ port: 9853 })
const wait = f => p.waitForFunction(f, null, { polling: 50 })
const tick = () => p.evaluate(() => T.game.s.tick)
const touch = () => p.touchscreen.tap(820, 540)
try {
  await p.addInitScript(() => {
    const Context = window.AudioContext
    window.AudioContext = class extends Context {
      constructor(...args) { super(...args); window.sound = this }
    }
    window.hidden = false
    Object.defineProperty(document, 'hidden', { get: () => window.hidden })
    window.show = visible => {
      window.hidden = !visible
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  await p.reload()
  await wait(() => window.T && __ready())
  await p.evaluate(() => { __step(1); T.controls.press('play') })
  await touch()
  await wait(() => sound.state === 'running')
  await p.evaluate(() => { T.advance(.1); T.advance(.1) })
  const pause = async (stop, back) => {
    const at = await tick()
    await stop()
    await wait(() => T.controls.paused && sound.state !== 'running')
    await back()
    await p.evaluate(() => __step(2, 1000))
    assert.equal(await tick(), at)
    assert.equal(await p.evaluate(() => sound.state), 'suspended')
    await touch()
    await wait(() => !T.controls.paused && sound.state === 'running')
    await p.evaluate(() => __step(2))
    assert([3, 4, 5].includes(await tick() - at), 'only a single frame should elapse after waking')
    assert.equal(await p.evaluate(() => T.controls.held || T.controls.pressed || T.controls.action), false)
  }
  await pause(() => p.evaluate(() => show(false)), async () => {
    await p.waitForTimeout(Number(process.argv[2] ?? 1) * 1000)
    await p.evaluate(() => show(true))
  })
  console.log('App switch stopped simulation and sound until touch')
  await pause(() => p.setViewportSize({ width: 820, height: 1180 }), async () => {
    await p.setViewportSize({ width: 1180, height: 820 })
    await wait(() => !document.body.classList.contains('upright'))
  })
  await pause(() => p.evaluate(() => dispatchEvent(new Event('pagehide'))),
    () => p.evaluate(() => dispatchEvent(new Event('pageshow'))))
  await pause(() => p.evaluate(() => dispatchEvent(new Event('blur'))),
    () => p.evaluate(() => dispatchEvent(new Event('focus'))))
  await pause(() => p.evaluate(() => {
    Object.defineProperty(sound, 'state', { configurable: true, value: 'interrupted' })
    sound.dispatchEvent(new Event('statechange'))
    delete sound.state
  }), () => {})
  console.log('Rotation, page restore, focus loss and audio interruption passed')
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
} finally { await end() }
