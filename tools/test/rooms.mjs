// Three browser windows, real PeerJS and WebRTC. Route only the address book
// and signaling locally so the test never advertises a public room.
import { lab } from './lab.mjs'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const out = process.argv[2] ?? 'out'
mkdirSync(out, { recursive: true })
const { c, p: host, log, end, shot } = await lab({ port: 9845, width: 1180, height: 820 })
const url = host.url(), peers = new Map()
const wait = (p, when) => p.waitForFunction(when, null, { polling: 50, timeout: 16000 })
const tap = async (p, name) => {
  const [x, y] = await p.evaluate(name => {
    T.draw()
    const { x, y, width, height } = T.controls.signs.find(s => s.name === name)
    const { unit, x: left, y: top } = T.controls
    return [(x + width / 2 + left) * unit, (y + height / 2 + top) * unit]
  }, name)
  await p.touchscreen.tap(x, y)
}
const start = async p => {
  await wait(p, () => !!window.T)
  // Run the real simulation at wall-clock speed, rendering on demand. Even
  // with three software renderers the WebRTC timers can then run on time.
  await p.evaluate(() => {
    __step(1)
    let before = performance.now()
    setInterval(() => {
      const now = performance.now()
      T.advance(Math.min(.1, (now - before) / 1000))
      before = now
    }, 16)
  })
  await wait(p, () => T.game.age > .9 || T.game.phase === 'play')
}
const open = async address => {
  const p = await c.newPage()
  p.on('pageerror', e => log.push(e.stack))
  await p.goto(address)
  await start(p)
  return p
}

try {
  await c.route('https://**.peerjs.com/**', route => route.fulfill({
    body: randomUUID(), headers: { 'Access-Control-Allow-Origin': '*' }
  }))
  await c.routeWebSocket(/peerjs\.com/, socket => {
    const id = new URL(socket.url()).searchParams.get('id')
    peers.set(id, socket)
    socket.onClose(() => { if (peers.get(id) === socket) peers.delete(id) })
    socket.onMessage(data => {
      const m = JSON.parse(data)
      peers.get(m.dst)?.send(JSON.stringify({ ...m, src: id }))
    })
    setTimeout(() => socket.send(JSON.stringify({ type: 'OPEN' })), 35)
  })
  // Host candidates normally suffice. On isolated machines, ROOM_ICE can
  // supply a local relay as a JSON RTCConfiguration. WEBKIT selects its binary.
  await c.addInitScript(config => {
    const Real = window.RTCPeerConnection
    window.sent = window.lost = 0
    window.RTCPeerConnection = class extends Real {
      constructor() { super(config) }
      createDataChannel(label, opts) {
        const ch = super.createDataChannel(label, opts)
        if (opts?.id === 77) {
          // Delay gameplay by 150 ms each way. Lose one packet in twenty.
          const send = ch.send.bind(ch)
          ch.send = data => {
            if (++window.sent % 20 === 0) { window.lost++; return }
            setTimeout(() => { if (ch.readyState === 'open') send(data) }, 150)
          }
        }
        return ch
      }
    }
    window.pads = []
    Object.defineProperty(navigator, 'getGamepads', { value: () => pads })
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: link => { window.shared = link } } })
  }, process.env.ROOM_ICE ? JSON.parse(process.env.ROOM_ICE) : { iceServers: [] })
  await host.reload()
  await start(host)
  await tap(host, 'friends')
  await wait(host, () => T.room.drop >= .48)
  await shot(out + '/room.png')
  const invite = host.url(), code = new URL(invite).hash.slice(1)
  assert.match(code, /^[A-Z2-9]{6}$/)
  assert(peers.has('partytrio-stack-' + code))
  await tap(host, 'share')
  assert.equal(await host.evaluate(() => shared), invite)
  const green = await open(invite)
  await wait(green, () => T.game.seat === 1 && T.room.connected)
  await tap(green, 'play')
  await wait(host, () => T.game.phase === 'play' && T.game.s.people.join() === 'true,true,false')
  await host.keyboard.press('x')
  await wait(green, () => T.game.phase === 'play' && T.game.s.tick > 500 && T.game.s.cooks[0].plate === 0)
  console.log('Two windows, link join and guest start')
  const blue = await open(url)
  await tap(blue, 'friends')
  await wait(blue, () => T.room.drop >= .48)
  await blue.evaluate(() => T.draw())
  await blue.locator('#invite').fill(code.toLowerCase())
  await wait(blue, () => T.game.seat === 2 && T.game.phase === 'play')
  const all = [host, green, blue]
  const together = () => Promise.all(all.map(p => wait(p, () => T.game.s.people.every(Boolean) && T.audio.seat === T.game.seat)))
  await together()
  console.log('Three windows, typed code during play')
  await green.keyboard.down('Shift')
  await green.keyboard.down('d')
  await wait(host, () => [65, 79, 86].includes(T.game.s.cooks[1].vx))
  await green.keyboard.up('d')
  await green.keyboard.up('Shift')
  await wait(blue, () => T.game.s.cooks[2].grounded)
  await blue.keyboard.down('Space')
  await wait(host, () => !T.game.s.cooks[2].grounded)
  await blue.keyboard.up('Space')
  await blue.reload()
  await start(blue)
  await wait(blue, () => T.game.seat === 2 && T.game.phase === 'play')
  await together()
  await wait(blue, () => window.sent >= 40)
  console.log('Half speed, jump and reload into the blue seat')
  // A paused friend gets a helper, then the same cook back. The host
  // can sleep too: the two friends keep playing through the direct link.
  const sleep = async p => p.evaluate(() => dispatchEvent(new Event('blur')))
  const wake = async p => p.touchscreen.tap(600, 360)
  await sleep(green)
  await wait(host, () => !T.game.s.people[1])
  await green.waitForTimeout(3500)
  await wake(green)
  await together()
  await wait(green, () => !T.controls.paused && T.room.connected)
  console.log('Friend away, then back')
  await sleep(host)
  const mark = await host.evaluate(() => T.game.s.tick)
  await green.waitForTimeout(Number(process.env.HOST_SLEEP_MS ?? 3850))
  await blue.keyboard.down('d')
  await wait(green, () => T.game.s.cooks[2].vx > 0)
  await blue.keyboard.up('d')
  await wait(green, () => T.game.s.cooks[2].vx === 0)
  assert.equal(await host.evaluate(() => T.game.s.tick), mark)
  const carried = await green.evaluate(() => T.game.s.tick)
  assert(carried > mark + 600)
  await wake(host)
  await wait(host, () => !T.controls.paused && !T.room.waiting)
  assert(await host.evaluate(() => T.game.s.tick) >= carried)
  await together()
  console.log('Host slept, both friends played and handed the kitchen back')
  // Set up a catch-up scenario with a burger and shared rewards on the host.
  await host.evaluate(() => {
    const s = T.game.s, p = s.plates[0]
    p.count = 0
    for (const kind of [1, 4, 6, 2]) T.addLayer(s, p, kind, 0)
    s.coins = 37
    s.angry = 1
    s.day = 2
  })
  await Promise.all(all.map(p => wait(p, () => {
    const s = T.game.s, p = s.plates[0]
    return s.cooks[0].plate === 0 && s.day === 2 && s.coins === 37 && s.angry === 1 && p.count === 4 && p.kinds.slice(0, 4).join() === '1,4,6,2'
  })))
  for (const [seat, p] of all.entries()) await shot(out + '/trio-' + seat + '.png', 2, 'T.draw(1.6)', p)
  for (const p of all) {
    const [sent, lost] = await p.evaluate(() => [window.sent, window.lost])
    assert(lost && lost === Math.floor(sent / 20))
    console.log('150 ms each way, dropped', lost, 'of', sent, 'packets')
  }
  await green.close()
  await wait(host, () => !T.game.s.people[1])
  await wait(blue, () => !T.game.s.people[1] && T.game.s.people[2])
  await host.evaluate(() => {
    window.pads = [0, 1, 2].map(index => ({ index, buttons: [false], axes: [0] }))
  })
  await host.waitForTimeout(200)
  await wait(host, () => T.game.s.cooks[1].grounded)
  assert.equal(await host.evaluate(() => T.game.s.people[1]), false)
  await host.evaluate(() => { pads[1].buttons[0] = pads[2].buttons[0] = true })
  await wait(host, () => T.game.s.people[1] && !T.game.s.cooks[1].grounded)
  assert.equal(await host.evaluate(() => T.game.inputs[2]), null)
  await host.evaluate(() => { pads.length = 0 })
  await wait(host, () => !T.game.s.people[1])
  console.log('Leave, controller claim, disconnect and helper return')
  await host.evaluate(() => {
    const s = T.game.s
    s.angry = 2
    T.seatGuest(s, s.guests[0])
    s.guests[0].left = 180
  })
  for (const p of [host, blue]) await wait(p, () => T.game.phase === 'over' && T.game.age > 1.9)
  const final = p => p.evaluate(() => ({ ...T.game.s, events: [] }))
  assert.deepEqual(await final(blue), await final(host))
  await shot(out + '/again.png', 2, 'T.draw(T.game.age)')
  await tap(blue, 'again')
  for (const p of [host, blue]) await wait(p, () => T.game.phase === 'play' && T.room.sync.match === 2)
  assert.deepEqual(log.filter(s => !s.includes('404')), [])
  console.log('Identical final kitchens and a shared restart')
} catch (e) {
  console.error(log.slice(-5), [...peers.keys()])
  for (const p of c.pages()) console.error(await p.evaluate(() => [location.hash, T.room.status, T.game.phase, T.game.seat, T.room.people, T.game.s.tick, T.game.s.people, window.sent, T.game.s.cooks.map(c => [c.x, c.y]), T.game.s.coins, T.game.s.plates[0].count]))
  throw e
} finally { await end() }
process.exit(0)
