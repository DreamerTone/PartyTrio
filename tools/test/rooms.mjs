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
const wait = (p, when) => p.waitForFunction(when, null, { polling: 50, timeout: 11000 })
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
  assert(peers.has('partytrio-stack-v3-' + code))
  await tap(host, 'share')
  assert.equal(await host.evaluate(() => shared), invite)
  const green = await open(invite)
  await wait(green, () => T.game.seat === 1 && T.room.connected)
  await tap(green, 'play')
  await wait(host, () => T.game.phase === 'play' && T.game.s.people.join() === 'true,true,false')
  const pair = [host, green]
  const check = (pages, test) => Promise.all(pages.map(p => wait(p, test)))
  const together = pages => check(pages, () => T.game.phase === 'play' && T.game.s.people.every(Boolean) && T.audio.seat === T.game.seat)
  await check(pair, () => T.game.phase === 'play' && T.game.s.guests[1].at === 'wait' &&
    T.game.s.cooks[0].seat === 0 && T.game.s.cooks[1].seat === 1)
  const roles = async (pages, expected) => {
    for (const p of pages) assert.deepEqual(await p.evaluate(() => T.game.s.people.map((v, i) =>
      v ? T.stationsOf(T.game.s, i) : 0)), expected)
  }
  await roles(pair, [1, 6, 0])
  await green.keyboard.press('1') // the grill belongs to red
  await host.keyboard.press('1')
  await check(pair, () => T.game.s.grill[0].by === 0 && T.game.s.grill[0].ticks > 980)
  await host.keyboard.press('q')
  await check(pair, () => T.game.s.grill[0].side === 1 && !T.game.s.grill[1].kind)
  await green.keyboard.press('a')
  await check(pair, () => T.game.s.cooks[1].seat === 0 && T.game.s.grill[0].ticks > 970)
  await Promise.all(pair.map(p => p.keyboard.press('q')))
  await check(pair, () => !T.game.s.grill[0].kind && T.game.s.plates[0].kinds[1] === 4)
  const add = async (p, kind) => {
    const [x, y] = await p.evaluate(kind => {
      // Refresh the hit boxes after leaving the lobby or changing stations.
      T.draw()
      const { controls, closeup, game, hand } = T
      const target = closeup.targets(game.s).flat().find(t => t.what === hand.toss && game.s.tray[t.which] === kind)
      return [(target.x + controls.x) * controls.unit, target.y * controls.unit]
    }, kind)
    await p.touchscreen.tap(x, y)
  }
  await add(green, 2)
  await check(pair, () => T.game.s.served === 1)
  await check(pair, () => T.game.s.cooks[0].seat === 1 && T.game.s.cooks[1].seat === 1)
  console.log('Red grilled, green switched guests and finished the same burger')

  const blue = await open(url)
  await tap(blue, 'friends')
  await wait(blue, () => T.room.drop >= .48)
  await blue.evaluate(() => T.draw())
  await blue.locator('#invite').fill(code.toLowerCase())
  await wait(blue, () => T.game.seat === 2 && T.game.phase === 'play')
  const all = [host, green, blue]
  await together(all)
  await roles(all, [1, 2, 4])
  await check(all, () => T.game.s.guests[1].at === 'wait')
  await blue.keyboard.press('s')
  await check(all, () => T.game.s.cooks[2].seat === 1)
  await blue.evaluate(() => {
    const { hand, controls } = T
    controls.send(hand.take, 1, 390, 275)
    controls.send(hand.move, 0, 447, 210)
  })
  await check(all, () => {
    const c = T.game.s.cooks[2]
    return c.hold === 6 && c.x === 447 && c.y === 210
  })
  await shot(out + '/holding.png', 1)
  await blue.evaluate(() => T.controls.send(T.hand.drop, 0, 446, 161))
  await check(all, () => !T.game.s.cooks[2].hold && T.game.s.plates[1].count > 1)
  await blue.reload()
  await start(blue)
  await wait(blue, () => T.game.seat === 2 && T.game.phase === 'play')
  await together(all)
  console.log('Code join during play, drag with a blue paw and reload into the same seat')

  const sleep = p => p.evaluate(() => dispatchEvent(new Event('blur')))
  const wake = p => p.touchscreen.tap(600, 360)
  await sleep(green)
  await check([host, blue], () => !T.game.s.people[1])
  await roles([host, blue], [1, 0, 6])
  const seat = await blue.evaluate(() => T.game.s.cooks[2].seat)
  const count = await blue.evaluate(i => T.game.s.plates[i].count, seat)
  await add(blue, 7)
  for (const p of [host, blue]) await wait(p, `T.game.s.plates[${seat}].count === ${count + 1}`)
  await green.waitForTimeout(1200)
  await wake(green)
  await together(all)
  await sleep(host)
  const mark = await host.evaluate(() => T.game.s.tick)
  await green.waitForTimeout(Number(process.env.HOST_SLEEP_MS ?? 3300))
  await roles([green, blue], [0, 1, 6])
  await green.keyboard.press('1')
  await wait(blue, () => T.game.s.grill.some(g => g.kind && g.by === 1))
  assert.equal(await host.evaluate(() => T.game.s.tick), mark)
  const carried = await green.evaluate(() => T.game.s.tick)
  assert(carried > mark + 460)
  await wake(host)
  await wait(host, () => !T.controls.paused && !T.room.waiting)
  assert(await host.evaluate(() => T.game.s.tick) >= carried)
  await together(all)
  console.log('Friend away and back, then the host slept while friends kept playing')

  // Bring supper forward on the host. The normal packets have to carry
  // this change, the mouthfuls and the chosen present to every window.
  async function supper(pages) {
    await host.evaluate(() => {
      const s = T.game.s
      Object.assign(s.tortoise, { at: 'hungry', since: s.tick, left: 4800, need: 5, wish: 2, full: 0 })
      s.guests.forEach(g => { g.at = 'gone' })
    })
    await check(pages, () => T.game.s.tortoise.at === 'hungry')
    await shot(out + '/supper-' + pages.length + '.png', 1)
    const bun = await host.evaluate(() => String((1 + T.game.s.tray.indexOf(2)) % 10))
    for (let i = 0; i < 11; i++) {
      await pages[(i + 1) % pages.length].keyboard.press(bun)
      await host.waitForTimeout(220)
    }
    await check(pages, () => T.game.s.tortoise.at === 'happy' && T.game.s.tortoise.full === 5)
    await check(pages, () => T.game.s.choosing === 1 && T.game.s.gifts[0].y >= 135)
    const target = await host.evaluate(() => T.game.s.gifts[0].kind)
    await pages.at(-1).keyboard.press('1')
    await check(pages, () => T.game.s.choosing === 2)
    await check(pages, () => !T.game.s.choosing)
    for (const p of pages) assert.equal(await p.evaluate(k => T.game.s.gear[k], target), 1)
    console.log(pages.length, 'friends fed the tortoise and picked the same present')
  }
  await supper(all)
  await roles(all, [2, 4, 1])
  for (const [seat, p] of all.entries()) {
    await shot(out + '/trio-' + seat + '.png', 1, '', p)
    const [sent, lost] = await p.evaluate(() => [window.sent, window.lost])
    assert(lost && lost === Math.floor(sent / 20))
    console.log('150 ms each way, dropped', lost, 'of', sent, 'packets')
  }
  await green.close()
  await check([host, blue], () => !T.game.s.people[1] && T.game.s.people[2])
  await host.evaluate(() => {
    window.pads = [0, 1, 2].map(index => ({ index, buttons: [false], axes: [0, 0] }))
  })
  await host.waitForTimeout(200)
  assert.equal(await host.evaluate(() => T.game.s.people[1]), false)
  await host.evaluate(() => { pads[1].buttons[0] = pads[2].buttons[0] = true })
  await check([host, blue], () => T.game.s.people[1] && T.stationsOf(T.game.s, 1) === 4)
  assert.equal(await host.evaluate(() => T.game.inputs[2]), null)
  await host.evaluate(() => { pads.length = 0 })
  await check([host, blue], () => !T.game.s.people[1])
  console.log('Free controller seat claimed and released')
  await roles([host, blue], [6, 0, 1])
  await supper([host, blue])
  await roles([host, blue], [1, 0, 6])
  await host.evaluate(() => {
    const s = T.game.s
    s.angry = 2
    T.seatGuest(s, 0)
    s.guests[0].left = 360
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
  for (const p of c.pages()) console.error(await p.evaluate(() => [location.hash, T.room.status, T.game.phase, T.game.seat, T.room.people, T.game.s.tick, T.game.s.people, window.sent, T.game.s.cooks.map(c => [c.seat, c.busy, c.hold]), T.game.s.tray, T.game.s.guests.map(g=>g.at), T.game.s.plates.map(p=>[p.count,p.wrong]), T.controls.paused, T.game.s.coins, T.game.s.plates[0].count]))
  throw e
} finally { await end() }
process.exit(0)
