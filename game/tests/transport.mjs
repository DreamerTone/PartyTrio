// Check both paths in the production build without contacting any service.
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const site = 'https://dreamertone.github.io/PartyTrio/'
const actual = JSON.parse(readFileSync('../rooms.json', 'utf8'))
const local = { server: 'https://party-trio-rooms.example.workers.dev' }
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const config of [actual, local]) {
    const p = await browser.newPage()
    const sockets = []
    const errors = []
    p.on('pageerror', (error) => errors.push(String(error)))
    await p.route('**/*', (route) => {
      const url = route.request().url()
      if (!url.startsWith(site)) return route.abort()
      const file =
        new URL(url).pathname.slice('/PartyTrio/'.length) || 'index.html'
      if (file === 'rooms.json') return route.fulfill({ json: config })
      return route.fulfill({ path: resolve('dist', file) })
    })
    await p.routeWebSocket('**/*', (ws) => {
      sockets.push(ws.url())
    })
    await p.goto(site + '?server=https://untrusted.example.workers.dev')
    await p.click('#make')
    const code = await p.innerText('#share')
    for (let i = 0; i < 50 && !sockets.length; i++) await p.waitForTimeout(100)
    assert.deepEqual(errors, [])
    if (config.server)
      assert.deepEqual(sockets, [
        config.server.replace('https:', 'wss:') + '/room/' + code,
      ])
    else assert.match(sockets[0], /^wss:\/\/[^/]*peerjs\.com\//)
    console.log(
      config.server ? 'Configured Worker' : 'Direct PeerJS',
      new URL(sockets[0]).host,
    )
    await p.close()
  }
} finally {
  await browser.close()
}
