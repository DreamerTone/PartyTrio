// Rasterize the authored icon for iPadOS and the Web App Manifest.
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'

const dir = new URL('../public/party-assets/install/', import.meta.url)
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage()
  await page.setContent(
    '<style>body{margin:0}svg{width:100vw;height:100vh;display:block}</style>' +
      readFileSync(new URL('skipper.svg', dir), 'utf8'),
  )
  for (const size of [180, 192, 512]) {
    const png = new URL('icon-' + size + '.png', dir)
    await page.setViewportSize({ width: size, height: size })
    await page.screenshot({ path: png.pathname })
  }
} finally {
  await browser.close()
}
