// Exercise a real PeerServer, WebRTC and worker migration without a GPU.
import { chromium } from 'playwright'
import { PeerServer } from 'peer'
import { relay } from './relay.mjs'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const port = 9276
const turn = await relay(port)
const broker = PeerServer({ port, path: '/', host: '127.0.0.1' }, (server) =>
  server.unref(),
)
const server = await createServer({
  cacheDir: 'node_modules/.vite-migration',
  plugins: [
    {
      name: 'room-test',
      configureServer(vite) {
        vite.middlewares.use('/PartyTrio/probe', (_, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end(
            '<!doctype html><link rel=icon href=data:,><title>probe</title>',
          )
        })
      },
    },
  ],
  server: { port: 5177, host: '127.0.0.1', strictPort: true },
})
await server.listen()
const errors = []
const browsers = []
const url = 'http://127.0.0.1:5177/PartyTrio/probe?peer=' + port
const instances = ['Ari', 'Bee', 'Coco']
async function launch() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  browsers.push(browser)
  const page = await browser.newPage()
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err)
  })
  await page.goto(url)
  return page
}

async function connect(page, n, mode) {
  await page.evaluate(
    async ({ n, name, mode }) => {
      const { Room } = await import('/PartyTrio/src/kit/room.ts')
      window.probe = new Room(
        mode,
        'COVE',
        { name, animal: n, hat: n },
        (s, id) => {
          window.state = s
          window.seat = id
        },
        (status) => (window.feedback = status),
      )
      window.moving = 0
      window.run = setInterval(
        () =>
          window.probe.send({
            x: window.moving,
            z: 0,
            jump: false,
            action: false,
            special: false,
            emote: 0,
          }),
        30,
      )
    },
    { n, name: instances[n], mode },
  )
}

async function expectHumans(pages, n) {
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        (n) => window.state?.players.filter((p) => !p.bot).length === n,
        n,
        {
          timeout: 6000,
        },
      ),
    ),
  )
}
const all = []
try {
  for (const n of [0, 1, 2]) {
    const page = await launch()
    all.push(page)
    await connect(page, n, n === 0 ? 'host' : 'join')
    await expectHumans(all, n + 1)
  }
  console.log('Three browsers connected')
  const [host, guest, third] = all
  const id = await host.evaluate(() => window.seat)
  const guestId = await guest.evaluate(() => window.seat)
  await third.evaluate(() => {
    clearInterval(window.run)
  })
  const silence = Date.now()
  await expectHumans(all, 2)
  assert.ok(Date.now() - silence < 3000, 'Bot must take over within 3 seconds')
  await third.reload()
  await connect(third, 2, 'join')
  await expectHumans(all, 3)
  console.log('Drop and return passed')
  const before = await host.evaluate(() => window.state.frame)
  await host.reload()
  await expectHumans([guest, third], 2)
  const frame = await third.evaluate(() => window.state.frame)
  assert.ok(frame > before)
  await connect(host, 0, 'join')
  await expectHumans(all, 3)
  assert.equal(await host.evaluate(() => window.seat), id)
  console.log('Host migrated and reclaimed character')
  await guest.reload()
  await expectHumans([host, third], 2)
  await connect(guest, 1, 'join')
  await expectHumans(all, 3)
  assert.equal(await guest.evaluate(() => window.seat), guestId)
  // Disturb actual data-channel messages after the three-way handshake.
  await Promise.all(
    all.map((page) =>
      page.evaluate(() => {
        const real = RTCDataChannel.prototype.send
        let count = 0
        window.lost = 0
        RTCDataChannel.prototype.send = function (data) {
          if (++count % 7 === 0) {
            window.lost++
            return
          }
          setTimeout(() => {
            if (this.readyState === 'open') real.call(this, data)
          }, 150)
        }
      }),
    ),
  )
  const startX = await guest.evaluate(
    () => window.state.players.find((p) => p.id === window.seat).x,
  )
  await guest.evaluate(() => (window.moving = 1))
  await Promise.all(
    all.map((page) =>
      page.waitForFunction(
        ({ guestId, startX }) =>
          window.state.players.find((p) => p.id === guestId).x > startX + 2,
        { guestId, startX },
        { timeout: 2500 },
      ),
    ),
  )
  assert.ok(await guest.evaluate(() => window.lost > 0))
  assert.deepEqual(errors, [])
  console.log(
    'Second migration and input sync with 150 ms one-way delay and every seventh message dropped passed',
  )
} catch (error) {
  for (const p of all)
    console.error(
      await p.evaluate(() => ({
        message: window.feedback,
        slot: window.probe?.slot,
        host: window.probe?.host,
        frame: window.state?.frame,
        players: window.state?.players.map((p) => [p.profile.name, p.bot]),
      })),
    )
  throw error
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  await server.close()
  turn.stop()
  broker.removeAllListeners()
  // PeerServer keeps an internal heartbeat running until the process exits.
  setImmediate(() => process.exit(process.exitCode || 0))
}
