import { harness } from './browsers.mjs'
await harness(async (launch) => {
  const p = await launch(1152, 720)
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(500)
    await p.screenshot({ path: 'test-results/menu' + width + '.png' })
  }
  await p.click('#solo')
  await p.waitForFunction(() => window.trio?.state?.players.length === 3)
  await p.screenshot({ path: 'test-results/solo.png' })
  console.log(await p.evaluate(() => trio.stats()))
}, 9380)
