// Regression for a third PeerJS guest arriving when a match already owns the roster.
import assert from 'node:assert/strict'
import { harness } from './browsers.mjs'
import { join } from './rigged-matches.mjs'
await harness(async (launch) => {
  const { ctx, roster } = await join(launch, 2, 'Side Hustle')
  const { host, pages, step, sync } = ctx
  await step(860)
  await sync('play', 1)
  const late = await launch(844, 390, false)
  await late.fill('#name', 'Wren')
  await late.click('#join')
  await late.fill('#code', await host.innerText('#share'))
  await late.click('#go')
  await late.waitForFunction(
    () =>
      document
        .querySelector('#status')
        ?.textContent.includes('Joining on the Boardwalk'),
    null,
    { timeout: 30000 },
  )
  console.log('Guest waiting', await late.innerText('#status'))
  await late.keyboard.press('q')
  // Exercise every phase from the live match without extra seats or stale inputs.
  for (let n = 1; n <= 9; n++) {
    const s = await sync('play', n)
    assert.deepEqual(
      s.players.map((p) => p.id),
      roster,
    )
    assert.equal(s.data.stands.length, 2)
    await step(1900)
    if (n !== 9) {
      await sync('twist', n)
      await step(390)
    }
  }
  await sync('results', 9)
  for (const page of pages) {
    assert.match(await page.innerText('.pt-reason'), /Sunset.*after costs/)
    assert.match(await page.innerText('.pt-standings'), /dollars?/)
  }
  await host.screenshot({ path: 'test-results/side-new-results.png' })
  assert.ok((await late.innerText('#status')).includes('Joining'))
  await Promise.all(pages.map((page) => page.keyboard.press('q')))
  await ctx.tick(5)
  await sync('board', 0)
  await ctx.manual(false)
  await Promise.all(
    [...pages, late].map((page) =>
      page.waitForFunction(
        () =>
          trio.state?.phase === 'board' &&
          trio.state.players.length === 3 &&
          trio.state.players.every((p) => !p.bot),
        null,
        { timeout: 18000 },
      ),
    ),
  )
  const seat = await late.evaluate(() => trio.id)
  await late.keyboard.down('d')
  await host.waitForFunction(
    (id) => trio.state.players.find((p) => p.id === id)?.x > 4.1,
    seat,
    { timeout: 10000 },
  )
  await late.keyboard.up('d')
  const members = await host.evaluate(() =>
    trio.state.players.map((p) => p.profile.name),
  )
  assert.deepEqual(members, ['Pep', 'Mango', 'Wren'])
  console.log(
    'Two stalls through all nine shifts. Third guest walked on the Boardwalk',
    members,
  )
})
