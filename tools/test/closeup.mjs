// Inspect the actual art pixels after the close-up has opened, with both stations.
import { lab } from './lab.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const out = process.argv[2] || 'out'
mkdirSync(out, { recursive: true })
const { p, shot, end, log } = await lab({ port: 9859, extra: 'Object.assign(T, { resize, fillTrays })' })
const sizes = [[1180,820],[1180,746],[1133,670],[1366,1024],[844,390],[844,340],[667,331],[1440,900],[1920,1080]]
// Check the rectangles actually submitted to WebGL, including the staggered
// boards on screens that end partway through a repeat.
async function checkArt() {
  await p.evaluate(() => {
    const { picture: f, atlas, controls } = T, q = f.sprites
    const boxes = (name, inset = 0) => {
      const [x, y] = atlas['big/' + name], list = []
      for (let i = 0; i < f.count * 16; i += 16) {
        if (q[i + 4] !== x + inset || q[i + 5] !== y) continue
        list.push({ x: q[i], y: q[i + 1], right: q[i] + q[i + 2], bottom: q[i + 1] + q[i + 3] })
      }
      return list
    }
    const [ticket] = boxes('ticket-top'), [end] = boxes('ticket-end'), [plate] = boxes('plate')
    if (ticket.x < plate.right || end.bottom >= plate.y || end.right > controls.view.right) throw Error('Ticket overlaps plate or edge')
    const bowls = boxes('bowl')
    if (!bowls.length || bowls.some((b, i) => i && b.x < bowls[i - 1].right)) throw Error('Bowl overlap')
    for (const name of ['awning', 'counter']) {
      const tiles = boxes(name, 44)
      for (let y = name === 'awning' ? 0 : T.closeup.base - 8; y < f.height; y += name === 'awning' ? f.height : 34) {
        let edge = 0
        for (const tile of tiles) if (tile.y === y) {
          if (tile.x > edge) throw Error('Gap in ' + name)
          edge = tile.right
        }
        if (edge < f.width) throw Error('Short ' + name)
      }
    }
  })
}
try {
  await p.evaluate(() => { __step(1); T.game.start() })
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    for (const day of [1, 8]) {
      const check = await p.evaluate(({ width, day }) => {
        document.body.style.paddingLeft = width < 900 ? '47px' : '0'
        if (width > 1400) {
          Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true })
          window.matchMedia = () => ({ matches: false })
        }
        T.resize()
        const s = T.game.s = T.newKitchen(2380)
        T.closeup.reset()
        T.tutor.reset()
        T.tutor.known = {}
        s.day = day
        T.fillTrays(s)
        s.tick = 1000
        s.nextGuest = 1e6
        for (let i = 0; i < (day === 1 ? 1 : 3); i++) {
          T.seatGuest(s, i)
          const g = s.guests[i], p = s.plates[i]
          g.since = 300
          if (day > 1) while (p.count < g.size - 1) p.kinds[p.count] = g.order[p.count++]
        }
        if (day > 1) s.grill.forEach(g => Object.assign(g, { open: true, kind: 3, ticks: 80 }))
        for (let i = 0; i < 75; i++) T.advance(1 / 60)
        T.draw(.1)
        return [T.closeup.on, T.picture.width, T.picture.height, T.controls.view.left, T.closeup.x]
      }, { width, day })
      assert(check[0])
      await checkArt()
      console.log(width, height, day, ...check.slice(1))
      await shot(out + '/' + width + '-' + height + '-' + day + '.png', 1)
      await p.evaluate(() => { T.closeup.panel = 6; T.advance(.02); T.draw(.1) })
      await checkArt()
      await shot(out + '/' + width + '-' + height + '-' + day + '-cold.png', 1)
    }
  }
  assert.deepEqual(log.filter(l => !l.includes('404')), [])
} finally { await end() }
