// Real PeerJS connections. Keep the address book local, delay only the
// unreliable gameplay channel and exercise both two- and three-seat handoffs.
import { open, wait, clean } from './lab.mjs'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

async function play(n) {
  const l = await open(9870+n, { width: 667, height: 375 })
  const { c, p: host, log } = l, peers = new Map(), pages = [host]
  const url = host.url()
  const start = async p => {
    await wait(p, () => !!window.T)
    await p.evaluate(() => {
      __step(1)
      let last = performance.now(), previous = '', next = 0
      window.boxes = 0
      // Keep transport on real time, painting only the key frames so that
      // five software renderers can share the same machine.
      setInterval(() => {
        const { game, controls, room, table, pen } = T
        const now = performance.now(), dt = Math.min(.1, (now-last)/1000)
        last = now
        if (controls.paused) return
        if (!room.waiting && T.ready) game.update(dt, T.hear)
        room.frame(dt)
        table.update(game.s, dt)
        const s = game.s, c = s.cats[game.seat]
        if (game.phase !== 'play' || !T.ready) return
        const key = [s.round, s.turn, s.phase, c.pick, c.ready, c.vote].join()
        if (key !== previous && s.phase === T.PACK && c.pick < 0 && s.tick > 2) {
          previous = key
          const put = pen.put, items = [], cats = []
          pen.put = (name, ...rest) => {
            if (name.startsWith('thing/')) items.push(name.slice(6))
            // An upside-down copy on the wet table isn't another player.
            if (/^(cream|kitten|ginger|black)\//.test(name) && !(rest[2]?.sy < 0)) cats.push(name.split('/')[0])
            return put(name, ...rest)
          }
          T.draw(0)
          pen.put = put
          {
            const own = c.ice.map(i => T.things[i].name)
            if (items.join() !== own.join() || cats.includes(table.who(game.seat)) || cats.length !== 3 || new Set(cats).size !== 3)
              throw Error(JSON.stringify({ seat:game.seat, items, own, cats }))
            window.boxes++
          }
        }
        if (now < next || s.tick < 80) return
        const h = T.hint(s, game.seat)
        if (h) { controls.send(h.what,h.which); next = now + 300 }
      }, 32)
    })
  }
  const tap = (p, name) => p.evaluate(name => { T.draw(0); T.tap(name); T.draw(0) }, name)
  const together = () => Promise.all(pages.map(p => p.waitForFunction(n =>
    T.game.phase === 'play' && T.game.s.people.filter(Boolean).length === n, n, {polling:100, timeout:15000})))
  try {
    await c.route('https://**.peerjs.com/**', route => route.fulfill({
      body: randomUUID(), headers: { 'Access-Control-Allow-Origin': '*' }
    }))
    await c.routeWebSocket(/peerjs\.com/, socket => {
      const id = new URL(socket.url()).searchParams.get('id')
      if (process.env.DEBUG_ROOM) console.log('registered', id)
      peers.set(id, socket)
      socket.onClose(() => { if (peers.get(id) === socket) peers.delete(id) })
      socket.onMessage(data => {
        const m = JSON.parse(data)
        if (process.env.DEBUG_ROOM) console.log(m.type, !!peers.get(m.dst))
        peers.get(m.dst)?.send(JSON.stringify({ ...m, src: id }))
      })
      setTimeout(() => socket.send(JSON.stringify({ type: 'OPEN' })), 35)
    })
    // Host candidates normally suffice. On isolated machines, ROOM_ICE can
    // supply a local relay as a JSON RTCConfiguration. WEBKIT selects its binary.
    // Optional WebRTC binding for hosts whose bundled browser gathers no ICE candidates.
    if (process.env.ROOM_RTC) await (await import(process.env.ROOM_RTC)).bridge(c)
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
    }, JSON.parse(process.env.ROOM_ICE || '{"iceServers":[]}'))
    if (process.env.DEBUG_ROOM) {
      c.on('console', m => console.log(m.text().slice(0,150)))
      c.on('requestfailed', r => console.log('failed',r.url().slice(-65)))
    }
    await host.reload()
    await start(host)
    await tap(host, 'friends')
    await wait(host, () => T.room.qr && T.room.connected)
    const code = await host.evaluate(() => T.room.code)
    for (let i=1; i<n; i++) {
      const p = await c.newPage()
      pages.push(p)
      p.on('pageerror', e => log.push(e.message))
      p.on('console', m => m.type()==='error' && log.push(m.text()))
      await p.goto(i === 1 ? url : url+'#'+code)
      await start(p)
      if (i === 1) {
        await tap(p, 'friends')
        await p.fill('#invite', code)
      }
      await wait(p, () => T.room.status === 'friend')
      await host.waitForFunction(i => T.room.people[i], i, {polling:100})
    }
    await tap(host, 'play')
    await together()
    console.log(n,'seats connected')
    const guest = pages.at(-1)
    await wait(guest, () => window.boxes > 0 && T.game.s.tick > 240)
    await guest.reload()
    await start(guest)
    await together()
    assert.equal(await guest.evaluate(() => T.game.seat), n-1)
    const before = await host.evaluate(() => {
      Object.defineProperty(document, 'hidden', {configurable:true, value:true})
      document.dispatchEvent(new Event('visibilitychange'))
      return T.game.s.tick
    })
    await Promise.all(pages.slice(1).map(p => p.waitForFunction(t => T.game.s.tick > t + 180, before, {polling:100,timeout:15000})))
    assert.equal(await host.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
      return T.game.s.tick
    }), before)
    await together()
    console.log(n,'rejoined and resumed')
    await Promise.all(pages.map(p => p.waitForFunction(() => T.game.phase === 'over', null, { polling: 200, timeout: 390000 })))
    const states = await Promise.all(pages.map(p => p.evaluate(() => ({
      coins:T.game.s.cats.map(c => c.coins), seat:T.game.seat, sent, lost, boxes, connected:T.room.connected
    }))))
    for (const [i, s] of states.entries()) {
      assert(s.connected)
      assert.equal(s.seat, i)
      assert.deepEqual(s.coins, states[0].coins)
      assert(s.boxes >= 2 && s.lost > 0 && s.lost === Math.floor(s.sent/20))
      await clean({p:pages[i],log})
    }
    console.log(n,states)
  } catch (e) {
    for (const page of pages) console.error(await page.evaluate(() => [T.room.status,T.game.phase,T.game.seat,T.game.s.tick,T.game.s.people,sent,lost]).catch(String))
    console.error(log.slice(0,5))
    throw e
  } finally { await l.end() }
}
await Promise.all((process.argv.length>2 ? process.argv.slice(2).map(Number) : [2,3]).map(play))
