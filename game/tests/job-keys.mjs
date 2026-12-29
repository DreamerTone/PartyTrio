import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { session, setup } from './rigged-devices.mjs'
await harness(async (launch) => {
  const page = await launch(844, 390, true, setup)
  await page.tap('#solo')
  await page.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const ctx = await session([page], 'keys', 'Inside Job')
  await ctx.enter()
  await page.waitForSelector('.ij-role')
  await page.waitForSelector('.pt-hints', { state: 'visible' })
  const bounds = await page.evaluate(() => ({
    aimBottom: document.querySelector('#aim').getBoundingClientRect().bottom,
    keyTop: document.querySelector('.pt-hints').getBoundingClientRect().top,
  }))
  console.log('Van hints after keyboard on touch display', bounds)
  assert.ok(bounds.aimBottom < bounds.keyTop)
  await page.screenshot({ path: 'test-results/job-keys.png' })
}, 9725)
