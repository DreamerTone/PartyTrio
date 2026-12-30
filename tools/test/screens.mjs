// node tools/test/screens.mjs out/ — capture the whole viewport, including
// the real QR board and HTML code field. Only signaling is stubbed out.
import { lab } from './lab.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = process.argv[2] ?? 'out'
mkdirSync(out, { recursive: true })
const sizes = [
  [1180, 820, 2], [1180, 746, 2], [1133, 670, 2], [1366, 1024, 2],
  [844, 390, 3], [844, 340, 3], [667, 331, 2],
  [1440, 900, 1], [1920, 1080, 1]
]
const failed = []
for (const [width, height, dpr] of sizes) {
  const id = width + 'x' + height
  const { p, end, log } = await lab({ port: 9852, width, height, dpr, hasTouch: dpr > 1, extra: 'Object.assign(T, { resize, bringGifts })' })
  try {
    await p.evaluate(() => {
      window.peerjs = { util: { defaultConfig: { iceServers: [] } } }
      window.Peer = class { on() {} destroy() {} }
      if (innerWidth < 900) {
        document.body.style.paddingLeft = '47px'
        document.body.style.paddingBottom = '20px'
      }
      T.resize()
      __step(1)
      T.game.s = T.newKitchen(1234, [false, false, false])
      for (let i = 0; i < 35; i++) T.advance(.08)
      const { picture: f, controls: c } = T
      window.issues = []
      window.boxes = []
      const put = f.put
      f.put = (name, ...args) => {
        const k = put(name, ...args)
        if (/^(bubble\/(top|foot)|ui\/(heart0|board|coin0|button\/(ring|big)|play|friends|again|share|x)|num\/.+|line\/.+)$/.test(name)) {
          const [x, y, w, h] = f.sprites.subarray(k, k + 4)
          boxes.push({ name, x, y, w, h })
          const { left, right, top, bottom } = c.view
          if (x < left - 2 || x + w > right + 2 || y < top - 2 || y + h > bottom + 2) issues.push([name, x, y, w, h])
        }
        return k
      }
    })
    await p.waitForSelector('#loading', { state: 'detached' })
    const shot = async name => {
      const issues = await p.evaluate(scene => {
        window.issues.length = window.boxes.length = 0
        T.draw()
        const { game, picture, controls, stage } = T
        const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        const counters = boxes.filter(b => b.name.startsWith('num/') || b.name === 'ui/coin0')
        const tops = boxes.filter(b => b.name === 'bubble/top')
        if (scene === 'day' && tops.length !== 3) issues.push('missing order')
        if (tops.some(b => counters.some(c => hits(c, b)))) issues.push('counter covers an order')
        if (game.phase === 'play') {
          const { margin, rise } = picture
          const buttons = boxes.filter(b => b.name.startsWith('ui/button/'))
          const mouth = { x: margin + 65, y: rise + (scene === 'night' ? 83 : 318), w: 63, h: 23 }
          const plates = stage.racks.map(x => ({ x: margin + x - 30, y: rise + stage.floor - 6, w: 60, h: 7 }))
          for (const area of [mouth, ...plates]) {
            if (area.x < controls.view.left || area.x + area.w > controls.view.right ||
                area.y < controls.view.top || area.y + area.h > picture.height || buttons.some(b => hits(b, area))) issues.push(area)
          }
        }
        if (!Number.isInteger(T.controls.unit * devicePixelRatio)) issues.push('scale')
        const field = document.querySelector('#invite')
        if (!field.hidden) {
          const rect = field.getBoundingClientRect()
          if (rect.right > innerWidth || rect.bottom > innerHeight) issues.push('entry')
        }
        return issues
      }, name)
      if (issues.length) failed.push([id, name, issues])
      // The WebKit compositor can still be displaying the previous canvas.
      await p.waitForTimeout(150)
      if (process.env.WEBKIT) {
        await p.evaluate(() => T.draw())
        await p.waitForTimeout(150)
      }
      await p.screenshot({ path: out + '/' + id + '-' + name + '.png', scale: 'css' })
    }
    await shot('title')
    await p.evaluate(() => T.controls.press('friends'))
    await p.waitForFunction(() => !!T.room.qr, null, { polling: 50 })
    await p.evaluate(() => { T.room.drop = 1 })
    await shot('room')
    console.log(id, await p.evaluate(() => {
      T.controls.press('x')
      T.controls.press('play')
      const s = T.game.s = T.newKitchen(75, [true, true, true])
      T.game.inputs[1] = { direction: 0 }
      T.game.inputs[2] = { direction: 0 }
      s.day = 11
      s.nextGuest = 1e6
      s.coins = 12345
      for (const g of s.guests) T.seatGuest(s, g)
      for (let i = 0; i < 40; i++) T.advance(.1)
      T.day.paint(1)
      return [T.camera.columns, T.camera.rows, T.camera.rest, T.controls.mode]
    }))
    await shot('day')
    await p.evaluate(() => {
      const s = T.game.s
      for (const g of s.guests) g.at = 'gone'
      Object.assign(s.tortoise, { at: 'hungry', need: 174, left: 6000 })
      for (let i = 0; i < 16; i++) T.advance(.1)
      T.day.paint(5)
    })
    await shot('night')
    await p.evaluate(() => {
      const s = T.game.s
      s.tortoise.at = 'walk'
      T.bringGifts(s)
      for (let i = 0; i < 36; i++) T.advance(.1)
      T.day.paint(1)
    })
    await shot('gifts')
    await p.evaluate(() => {
      const s = T.game.s
      s.winner = 3
      s.choosing = 0
      for (const g of s.gifts) g.kind = 0
      T.advance(.05)
      T.game.record = true
      T.game.age = 4
      T.controls.press('friends')
    })
    await p.waitForFunction(() => !!T.room.qr, null, { polling: 50 })
    await p.evaluate(() => { T.room.drop = 1 })
    await shot('end')
    assert.deepEqual(log.filter(l => !l.includes('404')), [])
  } finally { await end() }
}
assert.deepEqual(failed, [])
