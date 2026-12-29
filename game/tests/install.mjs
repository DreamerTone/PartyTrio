// Run after npm run build. Use --live for the Pages release.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const local = !process.argv.includes('--live')
const server =
  local && (await preview({ preview: { host: '127.0.0.1', port: 9621 } }))
const site = local
  ? server.resolvedUrls.local[0]
  : 'https://dreamertone.github.io/PartyTrio/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const errors = []
try {
  // Vary the two standalone signals separately. The iPad desktop user agent
  // can match a Mac's exactly, but the Mac has no multi-touch screen.
  for (const [device, platform, touch, standalone, gate] of [
    ['ipad', 'iPad', true, 'off', true],
    ['desktop-ipad', 'MacIntel', true, 'off', true],
    ['app', 'iPad', true, 'navigator', false],
    ['desktop-app', 'MacIntel', true, 'media', false],
    ['phone', 'iPhone', true, 'off', false],
    ['mac', 'MacIntel', false, 'off', false],
  ]) {
    const desktopUA = platform === 'MacIntel'
    const page = await browser.newPage({
      viewport: { width: 1180, height: 820 },
      hasTouch: touch,
      userAgent:
        'Mozilla/5.0 (' +
        (desktopUA
          ? 'Macintosh; Intel Mac OS X 10_15'
          : platform + '; CPU OS 18_0 like Mac OS X') +
        ') AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
    })
    const scripts = []
    page.on('request', (r) => {
      if (r.resourceType() === 'script') scripts.push(r.url())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
    })
    await page.addInitScript(
      ({ platform, standalone, touch }) => {
        Object.defineProperties(navigator, {
          maxTouchPoints: { value: touch ? 5 : 0 },
          platform: { value: platform },
          standalone: { value: standalone === 'navigator' },
          clipboard: {
            value: { writeText: async (text) => (window.copied = text) },
          },
        })
        if (standalone === 'media') {
          const native = window.matchMedia.bind(window)
          window.matchMedia = (q) =>
            q === '(display-mode: standalone)' ? { matches: true } : native(q)
        }
      },
      { platform, standalone, touch },
    )
    const invited = device !== 'ipad'
    await page.goto(
      site +
        '?test=' +
        Date.now() +
        (invited ? '&room=abc12' : '&room=bad-code'),
    )
    if (gate) {
      await page.waitForSelector('#install')
      await page.evaluate(() => document.fonts.ready)
      assert.equal(
        await page.locator('#world, #solo, #name, #controls').count(),
        0,
      )
      assert.equal(
        scripts.some((url) => /\/(main|world|menu|worker)-/.test(url)),
        false,
      )
      assert.equal(await page.locator('aside').count(), invited ? 1 : 0)
      await page.screenshot({ path: 'test-results/install-' + device + '.png' })
      if (invited) {
        assert.equal(await page.innerText('code'), 'ABC12')
        await page.tap('aside button')
        assert.equal(await page.evaluate(() => window.copied), 'ABC12')
        for (const [width, height] of [
          [820, 1180],
          [320, 720],
        ]) {
          await page.setViewportSize({ width, height })
          await page.screenshot({
            path: 'test-results/install-' + width + '.png',
            fullPage: true,
          })
          assert.ok(
            await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          )
        }
      } else {
        const manifest = new URL(
          await page.getAttribute('link[rel=manifest]', 'href'),
          site,
        )
        const app = await page.evaluate(async (url) => {
          const response = await fetch(url)
          if (!response.ok) throw new Error('Manifest HTTP ' + response.status)
          return response.json()
        }, manifest.href)
        assert.equal(app.display, 'standalone')
        assert.equal(new URL(app.start_url, manifest).href, site)
        assert.equal(new URL(app.scope, manifest).href, site)
        const apple = await page.getAttribute(
          'link[rel=apple-touch-icon]',
          'href',
        )
        for (const { src, sizes } of [
          ...app.icons,
          { src: apple, sizes: '180x180' },
        ]) {
          const size = await page.evaluate(async (src) => {
            const image = new Image()
            image.src = src
            await image.decode()
            return image.naturalWidth + 'x' + image.naturalHeight
          }, new URL(src, manifest).href)
          assert.equal(size, sizes)
        }
      }
    } else {
      await page.waitForSelector('#name')
      assert.equal(await page.locator('#install').count(), 0)
      assert.equal(await page.inputValue('#code'), 'ABC12')
      if (device === 'app') {
        await page.tap('#back')
        await page.tap('#solo')
        await page.waitForSelector('#place:not(:empty)')
      }
    }
    console.log(device, gate ? 'install required' : 'game loaded')
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  if (server) await server.close()
}
