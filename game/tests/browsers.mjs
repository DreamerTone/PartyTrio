import { chromium } from 'playwright'
import { PeerServer } from 'peer'
import { createServer } from 'vite'
import { relay } from './relay.mjs'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function harness(run, port = 9312) {
  const browsers = [],
    errors = []
  mkdirSync('test-results', { recursive: true })
  const turn = await relay(port)
  PeerServer({ port, path: '/', host: '127.0.0.1' }, (s) => s.unref())
  const server = await createServer({
    server: { hmr: false, host: '127.0.0.1', port: port + 2, strictPort: true },
  })
  await server.listen()
  const base = 'http://127.0.0.1:' + (port + 2) + '/PartyTrio/?peer=' + port
  const launch = async (width = 844, height = 390, hasTouch = false, init) => {
    const b = await chromium.launch({
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    browsers.push(b)
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch,
      deviceScaleFactor: port === 9312 ? 0.55 : 1,
    })
    p.on('pageerror', (e) => {
      console.error(String(e), e.stack)
      errors.push(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text())
    })
    if (init) await p.addInitScript(init)
    if (port === 9312)
      await p.addInitScript(() => {
        // Three software GPUs share one CPU. Limit rendering frequency, never time or input.
        const frame = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (fn) =>
          frame((t) => setTimeout(() => fn(performance.now()), 160))
      })
    await p.goto(base)
    await p.waitForSelector('#name')
    return p
  }
  try {
    await run(launch, base)
    assert.deepEqual(errors, [])
  } catch (err) {
    console.error(err)
    for (const b of browsers)
      for (const p of b.contexts().flatMap((c) => c.pages())) {
        console.log(
          await p
            .evaluate(() => [
              document.body.innerText,
              window.trio?.state?.players.map((p) => [
                p.profile.name,
                p.bot,
                p.x,
                p.z,
              ]),
            ])
            .catch(() => null),
        )
      }
    process.exitCode = 1
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
    await server.close()
    turn.stop()
    process.exit(process.exitCode || 0)
  }
}
export async function meet(launch, n, init) {
  const pages = []
  for (let k = 0; k < n; k++) {
    const p = await launch(760, 428, false, init)
    pages.push(p)
    await p.fill('#name', ['Pep', 'Mango', 'Zip'][k])
    if (k === 0) await p.click(n === 1 ? '#solo' : '#make')
    else {
      await p.click('#join')
      await p.fill('#code', await pages[0].innerText('#share'))
      await p.click('#go')
    }
    await Promise.all(
      pages.map((a) =>
        a.waitForFunction(
          (n) => window.trio?.state?.players.filter((p) => !p.bot).length === n,
          k + 1,
          { timeout: 22000 },
        ),
      ),
    )
  }
  return pages
}
