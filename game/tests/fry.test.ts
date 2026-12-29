import { it, expect } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { idle } from '../src/kit/types'
import { rules } from '../src/games/fry-fight/rules'
register('Fry Fight', rules)
function match(seed: number, style: string) {
  const s = create()
  s.game = 'Fry Fight'
  s.phase = 'warm'
  s.frame = seed * 311
  s.time = 0
  for (let k = 0; k < (style === 'trio' ? 3 : 2); k++)
    add(s, String(k), { name: 'Bot' + k, animal: 0, hat: 0 })
  const other = String(seed % 2)
  let steps = 0,
    holds = 0,
    played = 0
  while ((s.phase as string) !== 'results' && steps++ < 30000) {
    let input = idle()
    if (style === 'mash') {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const a = seed >>> 16
      input = {
        ...input,
        x: (a & 3) - 1.5,
        z: ((a >> 2) & 3) - 1.5,
        jump: !!(a & 16),
        action: !!(a & 32),
        special: !!(a & 64),
      }
    }
    tick(s, ['mash', 'idle'].includes(style) ? { [other]: input } : {})
    if ((s.phase as string) === 'play') {
      played++
      if (s.data.fries.some((f: any) => f.owner)) holds++
    }
  }
  expect(s.phase).toBe('results')
  return {
    seconds: Math.round(steps / 30),
    win: s.winner === String(1 - Number(other)),
    loser: s.winner === other,
    held: Math.round((100 * holds) / played),
    steals: s.players.reduce((v, p) => v + p.stat, 0),
  }
}
for (const mode of ['pair', 'trio', 'mash', 'idle'])
  it(
    'Fry Fight vs ' + mode,
    () => {
      const results = Array.from(
        { length: mode === 'mash' ? 50 : mode === 'idle' ? 10 : 5 },
        (_, i) => match(i, mode),
      )
      const wins = results.filter((x) => x.win).length
      console.log(mode, wins + '/' + results.length, results.slice(0, 3))
      if (mode === 'mash') expect(wins).toBeGreaterThanOrEqual(40)
      if (mode === 'idle') expect(results.some((x) => x.loser)).toBe(false)
    },
    60000,
  )
it('holding against a spring rail cannot launch the avatar into orbit', () => {
  const s = create()
  s.phase = 'play'
  s.game = 'Fry Fight'
  s.round = 3
  s.twist = 2
  add(s, 'Mo', { animal: 0, hat: 1, name: 'Mo' })
  rules.start(s)
  let high = 0
  for (let n = 0; n < 800; n++) {
    tick(s, { Mo: { ...idle(), x: 1, z: 1 } })
    high = Math.max(high, s.players[0].y)
  }
  expect(high).toBeGreaterThan(1)
  expect(high).toBeLessThan(4)
})
function trial(twist: number, round = 1) {
  const s = create()
  s.phase = 'play'
  s.game = 'Fry Fight'
  s.round = round
  s.twist = twist
  add(s, 'Jo', { name: 'Jo', animal: 0, hat: 0 })
  rules.start(s)
  const p = s.players[0]
  const step = (input: Partial<ReturnType<typeof idle>> = {}, frames = 1) => {
    for (let j = 0; j < frames; j++) tick(s, { Jo: { ...idle(), ...input } })
    return p
  }
  return { s, p, step }
}
it('Moon jumps reach above normal jumps', () => {
  function height(twist: number) {
    const { step } = trial(twist)
    step({ jump: true })
    return step({}, 14).y
  }
  expect(height(0)).toBeGreaterThan(height(-1) + 1.5)
})
it('Jumbo fry can be grabbed outside the usual reach', () => {
  for (const twist of [-1, 1]) {
    const { s, p, step } = trial(twist)
    p.z = 1.8
    step({ special: true })
    expect(s.data.fries[0].owner).toBe(twist === 1 ? 'Jo' : '')
  }
})
it('Butter deck keeps motion after release', () => {
  const coast = (twist: number) => {
    const { step } = trial(twist)
    step({ x: -1 }, 15)
    return -step({}, 5).vx
  }
  expect(coast(3)).toBeGreaterThan(coast(-1) + 2)
})
it('Two fries spawn on opposite sides', () => {
  const { s } = trial(4)
  expect(s.data.fries.map((f: { z: number }) => f.z)).toEqual([3, -3])
})
it('High tide pushes the edge in', () => {
  const edge = (t: number) => trial(t).step({ x: -1 }, 60).x
  expect(edge(5) - edge(-1)).toBeCloseTo(2.4)
})
it('Pier gap drops a runner, wheel rotates them and trawler slides them', () => {
  const effects = [1, 2, 3].map((n) => {
    const { p, step } = trial(-1, n)
    p.x = 4
    p.z = 2
    return step({}, 7)
  })
  expect(effects[0].y).toBeLessThan(-0.3)
  expect(effects[1].z).toBeGreaterThan(2.3)
  expect(effects[2].x).toBeGreaterThan(4.1)
})
