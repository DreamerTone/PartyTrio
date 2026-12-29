import { chromium } from 'playwright'
import { doors } from '../src/kit/types.ts'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const expected = readFileSync('dist/index.html', 'utf8').match(
  /src="([^"]+.js)"/,
)[1]
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('requestfailed', (r) => console.warn(r.url(), r.failure()?.errorText))
  await page.goto(
    'https://dreamertone.github.io/PartyTrio/?build=' +
      expected.split('/').at(-1),
  )
  assert.equal(await page.getAttribute('script[src]', 'src'), expected)
  await page.tap('#solo')
  await page.waitForSelector('#place:not(:empty)')
  await page.waitForSelector('[data-pt-button=jump]')
  await page.tap('[data-pt-button=jump]')
  mkdirSync('test-results', { recursive: true })
  await page.screenshot({ path: 'test-results/live.png' })
  console.log(await page.title(), expected, await page.innerText('#place'))
  if (process.argv[2]) {
    // Walk to a door in production. Hold a key across the scene change.
    const name = process.argv[2]
    const door = doors.find((d) => d.name === name)
    assert.ok(door, 'Unknown door ' + name)
    const x = door.x,
      z = door.z - 9
    const forward = z > 0 ? 's' : 'w',
      side = x < 0 ? 'a' : 'd'
    const diagonalMs = (1000 * Math.SQRT2) / 7
    // Keep walking into the wall through the vote. The far corner
    // side door is a little farther forwards than it is sideways.
    const onSide = Math.abs(x) === 20
    const straight = onSide ? side : forward
    await page.keyboard.down(straight)
    if (x === 0) {
      // Leave room for the cannon, then align with the center door.
      await page.keyboard.down('d')
      await page.waitForTimeout(650)
      await page.keyboard.up('d')
      await page.waitForTimeout(1520)
      await page.keyboard.down('a')
      await page.waitForTimeout(650)
      await page.keyboard.up('a')
    } else {
      const second = straight === side ? forward : side
      await page.keyboard.down(second)
      await page.waitForTimeout(
        Math.round(diagonalMs * (onSide ? Math.abs(z) : Math.abs(x))),
      )
      await page.keyboard.up(second)
    }
    console.log('Approach', await page.innerText('#aim'))
    await page.waitForFunction(
      (name) => document.querySelector('#place').textContent === name,
      name,
      { timeout: 12000 },
    )
    await page.keyboard.up(straight)
    await page.waitForFunction(() =>
      document.querySelector('#players').textContent.includes('Practice'),
    )
    await page.waitForFunction(
      () => !!document.querySelector('#ready')?.textContent,
    )
    await page.screenshot({ path: 'test-results/live-game.png' })
    const waiting = await page.innerText('#players')
    await page.waitForTimeout(2400)
    assert.equal(await page.innerText('#players'), waiting)
    assert.match(await page.innerText('#ready'), /to start/)
    await page.keyboard.down('w')
    await page.waitForSelector('#ready:empty', {
      state: 'attached',
      timeout: 3500,
    })
    await page.keyboard.up('w')
    await page.waitForFunction(
      (before) => document.querySelector('#players').textContent !== before,
      waiting,
    )
    await page.tap('#pause')
    await page.waitForSelector('#close')
    const paused = await page.innerText('#players')
    await page.waitForTimeout(1400)
    assert.equal(await page.innerText('#players'), paused)
    await page.tap('#close')
    await page.waitForFunction(
      (before) => document.querySelector('#players').textContent !== before,
      paused,
    )
    console.log(
      name,
      await page.innerText('#aim'),
      'waited for input, then paused and resumed',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
