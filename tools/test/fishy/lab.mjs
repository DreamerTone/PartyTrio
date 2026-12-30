// Run node fishy/build.mjs first. The local server injects these hooks only
// into the test browser. The built game ships with none of them.
import assert from 'node:assert/strict'
import { lab } from '../lab.mjs'
export const sizes = [[1180,820],[1180,746],[1133,670],[1366,1024],[844,390],[844,340],[667,331],[1440,900],[1920,1080]]
export const wait = (p, fn) => p.waitForFunction(fn, null, { polling: 40, timeout: 45000 })
export async function open(port, options = {}) {
  const extra = `
    window.T = {game, controls, table, pen, paint, panels, audio, makeAudio, sounds, gl, room, pads, draw, resize, filesOf, sheetOf, artFolder, world, pictures, placeNames,
      newNight, things, hand, packHand, hint, hear, stepNight, PACK, SERVE, JUDGE, REVEAL, TALLY,
      get ready() { return loaded === placeNames[game.s.place] && !loading },
      run(n) { for (let i = 0; i < n; i++) game.update(dt, hear) },
      tap(name) {
        const t = controls.targets.find(t => t.name === name)
        if (!t) throw Error(name + ' missing from ' + controls.targets.map(t => t.name))
        const [x,y] = controls.view
        const init = {pointerType:'touch', bubbles:true, clientX:(t.x-x)*controls.unit, clientY:(t.y-y)*controls.unit}
        for (const type of ['pointerdown','pointerup']) canvas.dispatchEvent(new PointerEvent(type, init))
      }
    }`
  const l = await lab({ port, dpr: 1, pathName: 'fishy-business', extra, ...options })
  if (!await l.p.evaluate(() => !!window.T)) {
    await l.end()
    throw Error('Loading the table failed ' + l.log.join())
  }
  await l.step(1)
  return l
}
export async function night(p, n) {
  await p.evaluate(n => { T.game.night = n; T.game.start(); __step(4, 96) }, n)
  await wait(p, () => T.ready)
  await p.evaluate(() => {
    __step(10, 90)
    if (T.game.lesson === 'new') {
      T.tap('got')
      __step(2, 90)
      if (T.game.lesson) throw Error('Could not dismiss the new night instructions')
    }
  })
}
export async function clean({ p, log }) {
  assert.deepEqual(await p.evaluate(() => [...T.pen.missing]), [])
  assert.deepEqual(log, [])
}
