// In server/ run npm run dev first. Then in game/ run node tests/cloud.mjs.
// The opt-in only applies to this Vite process. No relay or PeerServer runs.
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

process.env.VITE_ROOM_SERVER = 'http://127.0.0.1:8787'
const vite = await createServer({
  server: { host: '127.0.0.1', port: 9362, strictPort: true, hmr: false },
})
const browsers = [],
  pages = [],
  errors = [],
  traffic = []
const wait = { polling: 60, timeout: 22000 }
const all = (fn) => Promise.all(pages.map(fn))
function setup() {
  // Throttle only software rendering. All movement and voting use real time.
  const frame = requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (fn) =>
    frame(() => setTimeout(() => fn(performance.now()), 190))
  navigator.getGamepads = () => {
    const s = window.trio?.state
    const a = s?.players.find((p) => p.id === trio.id)
    if (!window.door || !a || a.vote || s.phase !== 'board') return []
    const x = door.x - a.x,
      z = door.z - a.z,
      d = Math.max(3, Math.hypot(x, z))
    const c = Math.cos(trio.controls.yaw),
      t = Math.sin(trio.controls.yaw)
    return [
      {
        connected: true,
        buttons: [],
        axes: [(x * c - z * t) / d, (x * t + z * c) / d, 0, 0],
      },
    ]
  }
  // A transport fallback must fail the test, even if the client catches it.
  RTCDataChannel.prototype.send = () => {
    console.error('Unexpected WebRTC data channel')
  }
}

async function launch(name) {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  browsers.push(browser)
  const p = await browser.newPage({
    viewport: { width: 760, height: 428 },
    deviceScaleFactor: 0.55,
  })
  pages.push(p)
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  // Vite still opens its diagnostic channel with hot reload off.
  await p.routeWebSocket(
    /^wss?:\/\/(?!127\.0\.0\.1:(?:8787\/room\/|9362\/PartyTrio\/\?token=))/,
    (ws) => {
      errors.push('Unexpected socket ' + ws.url())
      return ws.close()
    },
  )
  p.on('websocket', (ws) => {
    if (ws.url().startsWith('ws://127.0.0.1:9362/PartyTrio/?token=')) return
    const count = { name, url: ws.url(), sent: 0, received: 0 }
    traffic.push(count)
    ws.on('framesent', () => count.sent++)
    ws.on('framereceived', () => count.received++)
  })
  await p.addInitScript(setup)
  await p.goto('http://127.0.0.1:9362/PartyTrio/')
  await p.fill('#name', name)
  if (pages.length === 1) await p.click('#make')
  else {
    if (pages.length === 3) {
      await p.click('#animalNext')
      await p.click('#hatNext')
    }
    await p.click('#join')
    await p.fill('#code', await pages[0].innerText('#share'))
    await p.click('#go')
  }
  await ready()
  return p
}

async function ready() {
  await all((p) =>
    p.waitForFunction(
      (n) => {
        const s = window.trio?.state
        return (
          s?.phase === 'board' &&
          s.players.length === n &&
          s.players.every((a) => !a.bot) &&
          trio.controls.enabled
        )
      },
      pages.length,
      wait,
    ),
  )
}
async function roster() {
  const snapshots = await all((p) =>
    p.evaluate(() =>
      trio.state.players.map(({ id, profile }) => ({ id, profile })),
    ),
  )
  for (const snapshot of snapshots) assert.deepEqual(snapshot, snapshots[0])
  return snapshots[0]
}
try {
  await vite.listen()
  const host = await launch('Pep')
  await launch('Mango')
  const guest = await launch('Zip')
  const before = await roster()
  const code = await host.innerText('#share')
  assert.deepEqual(
    before.map((a) => a.profile.name),
    ['Pep', 'Mango', 'Zip'],
  )
  const { id, profile } = before[2]
  assert.deepEqual(profile, { name: 'Zip', animal: 1, hat: 1 })
  await guest.reload()
  await ready()
  assert.equal(await guest.evaluate(() => trio.id), id)
  assert.deepEqual(await roster(), before)
  const x = await guest.evaluate(() => trio.state.players[2].x)
  await guest.keyboard.down('d')
  await all((p) =>
    p.waitForFunction((x) => trio.state.players[2].x > x + 2, x, wait),
  )
  await guest.keyboard.up('d')
  console.log(
    'Three browsers agree on the guest identity, profile and movement after reload',
  )
  const game = 'Fishy Business'
  await Promise.all(
    [host, guest].map((p) =>
      p.evaluate(async (name) => {
        const { doors } = await import('/PartyTrio/src/kit/types.ts')
        window.door = doors.find((d) => d.name === name)
      }, game),
    ),
  )
  await host.waitForFunction(
    (name) => trio.state.players.filter((p) => p.vote === name).length === 2,
    game,
    wait,
  )
  await all((p) =>
    p.waitForFunction(
      (name) => {
        const s = trio.state
        return (
          s.game === name &&
          s.phase === 'warm' &&
          s.data.started &&
          document.querySelector('#place')?.textContent === name
        )
      },
      game,
      wait,
    ),
  )
  assert.deepEqual(await roster(), before)
  assert.deepEqual(errors, [])
  assert.ok(
    traffic.length >= 4 &&
      traffic.every(
        (t) =>
          t.url === 'ws://127.0.0.1:8787/room/' + code && t.sent && t.received,
      ),
  )
  console.log(
    'Two votes brought all three players to Fishy Business via local Wrangler',
    traffic,
  )
} catch (error) {
  console.error(
    errors,
    traffic,
    await all((p) =>
      p
        .locator('body')
        .innerText({ timeout: 1500 })
        .catch(() => ''),
    ),
  )
  throw error
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  await vite.close()
}
