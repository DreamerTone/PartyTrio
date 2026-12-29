// Opt in to three-bot screenshot runs only in this Playwright context.
// The live worker has no command, query parameter or idle path for doing this.
import assert from 'node:assert/strict'
export async function frameDriver(page) {
  await page
    .context()
    .route(/\/src\/kit\/worker\.ts(?:\?|$)/, async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const call = 'tick(world, inputs)'
      assert.ok(source.includes(call), 'Expected Vite simulation loop')
      const body = source.replace(
        call,
        'if (manual && solo && self.frameBots) delete inputs[world.players[0].id]; ' +
          call,
      )
      await route.fulfill({ response, body })
    })
  return async () => {
    const worker = page
      .workers()
      .find((w) => w.url().includes('/kit/worker.ts'))
    assert.ok(worker, 'Simulation worker')
    await worker.evaluate(() => {
      self.frameBots = true
    })
  }
}
