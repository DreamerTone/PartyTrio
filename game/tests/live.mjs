import { chromium } from 'playwright'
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
    // Walk along the front row using only keys, without a privileged app API.
    const name = process.argv[2]
    const middle = name === 'Pass the Smudge'
    const side =
      middle || name === 'Fishy Business' || name === 'Rigged' ? 'd' : 'a'
    await page.keyboard.down(side)
    await page.keyboard.down('w')
    await page.waitForTimeout(
      middle ? 650 : name === 'Fry Fight' || name === 'Rigged' ? 3200 : 1600,
    )
    await page.keyboard.up(side)
    if (middle) {
      await page.waitForTimeout(1520)
      await page.keyboard.down('a')
      await page.waitForTimeout(650)
      await page.keyboard.up('a')
    }
    await page.waitForFunction(
      (name) => document.querySelector('#place').textContent === name,
      name,
      { timeout: 12000 },
    )
    await page.keyboard.up('w')
    await page.waitForFunction(() =>
      document.querySelector('#players').textContent.includes('Practice'),
    )
    await page.screenshot({ path: 'test-results/live-game.png' })
    console.log(name, await page.innerText('#aim'))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
