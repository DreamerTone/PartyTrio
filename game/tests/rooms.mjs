import { harness, meet } from './browsers.mjs'
import assert from 'node:assert/strict'
await harness(async (launch) => {
  const pages = await meet(launch, 3)
  const [host, second, third] = pages
  await host.screenshot({ path: 'test-results/lobby.png' })
  console.log('Connected 3 browsers', await host.evaluate(() => trio.stats()))
  // Hold the movement keys until each camera sees its player at the cannon.
  for (const [n, p] of pages.entries()) {
    if (n === 1) {
      await p.keyboard.down('d')
      await p.waitForFunction(() => trio.state.players[1].x > -1.75, null, {
        polling: 20,
      })
      await p.keyboard.up('d')
    }
    await p.keyboard.down('w')
    await p.waitForFunction(
      (n) => trio.state.players[n].z < (n === 2 ? 5 : 1.75),
      n,
      { timeout: 6000, polling: 20 },
    )
    await p.keyboard.up('w')
  }
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(() => trio.state.players.every((p) => p.z < 6)),
    ),
  )
  await host.keyboard.press('e')
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(() => trio.state.loaded, {}, { timeout: 4000 }),
    ),
  )
  await second.keyboard.press('e')
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        () => trio.state.news.includes('Mango launched Pep'),
        null,
        { timeout: 4000 },
      ),
    ),
  )
  console.log('All three saw the launch')
  await third.screenshot({ path: 'test-results/fired.png' })
  await Promise.all(
    pages.map((p) => p.waitForFunction(() => trio.state.players[0].z < -9)),
  )
  const key = await third.evaluate(() => trio.id)
  await third.reload()
  await third.waitForFunction(
    (k) => window.trio?.id === k && trio.state?.players.length === 3,
    key,
    { timeout: 12000 },
  )
  await host.waitForFunction(() => trio.state.players.every((p) => !p.bot))
  const stats = await second.evaluate(() => trio.stats())
  assert.ok(stats.calls < 150 && stats.triangles < 150000)
  console.log('Reload restored seat', stats)
})
