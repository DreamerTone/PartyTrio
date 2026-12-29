// Deliberately pack all 36 builds with the same model. See rigged-frames
// for the real mixed course. This test only measures worst-case rendering.
import { harness } from './browsers.mjs'
import assert from 'node:assert/strict'
await harness(async (launch) => {
  const p = await launch(844, 390, true)
  await p.tap('#solo')
  await p.waitForFunction(
    () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
  )
  const cases = await p.evaluate(async () => {
    trio.manual(true)
    const kit = await import('/PartyTrio/src/kit/world.ts')
    const { rules, checks, center, kinds } =
      await import('/PartyTrio/src/games/rigged/rules.ts')
    const { idle } = await import('/PartyTrio/src/kit/types.ts')
    const s = structuredClone(trio.state)
    s.game = 'Rigged'
    s.phase = 'play'
    s.round = 12
    s.data = {}
    rules.start(s)
    await kit.swap('Rigged')
    const d = s.data
    d.stage = 'race'
    d.lava = 3
    const tiles = Array.from({ length: 65 }, (_, i) => i).filter(
      (i) => !checks.includes(center(i).z),
    )
    const out = []
    for (let arena = 0; arena < 3; arena++)
      for (const kind of [0, 1, 2, 3, 4]) {
        d.arena = arena
        d.pieces = tiles.slice(0, 36).map((tile, i) => ({
          tile,
          kind,
          owner: s.players[i % 3].id,
          round: 1 + Math.floor(i / 3),
          active: 1,
          dir: center(tile).x < 0 ? 1 : -1,
          windup: 0,
          cool: 0,
        }))
        d.balls =
          kind !== 4
            ? []
            : d.pieces.map((a) => ({
                ...center(a.tile),
                y: 0.85,
                vx: 10,
                owner: a.owner,
              }))
        for (const { id } of s.players) d.racers[id].brace = 0.6
        kit.play(s, s.players[0], idle(), trio.controls, 1, 0.1)
        out.push({ arena, kind: kinds[kind], ...trio.stats() })
      }
    return out
  })
  console.table(cases)
  for (const { calls, triangles } of cases)
    assert.ok(calls < 150 && triangles < 150000)
}, 9621)
