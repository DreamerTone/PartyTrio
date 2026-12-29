import { hud } from '../src/games/inside-job/hud'
import * as T from 'three'
import { it, expect, vi } from 'vitest'
import { create, add } from '../src/kit/rules'
import { critter } from '../src/kit/art'
import { flank, make, rules } from '../src/games/inside-job/view'
import type { Job } from '../src/games/inside-job/rules'
import { count } from './mesh-budget'
vi.mock('../src/kit/menu', () => ({ escape: (s: string) => s }))

it('counts the overhead plan, both runners, spotlights, all loot, shadows and the close camera for one frame', () => {
  vi.stubGlobal('document', {
    querySelector: () => ({ getBoundingClientRect: () => ({ height: 92 }) }),
  })
  const s = create(),
    scene = new T.Scene()
  const actors = [0, 1, 2].map((n) => {
    const profile = { name: 'Agent', animal: 2, hat: 3 }
    add(s, 'p' + n, profile)
    const a = critter(profile, n, true)
    scene.add(a.group)
    return a
  })
  const view = make(scene)
  view.hands!(actors.map((a) => a.rightHand))
  for (let k = 0; k < 3; k++) {
    Object.assign(s, {
      game: 'Inside Job',
      round: 1 + 3 * k,
      phase: 'play',
      twist: 1,
    })
    let calls = 0,
      triangles = 0
    for (let j = 0; j < 16; j++) {
      s.frame = 21 * j
      rules.start(s)
      const d = s.data as Job
      d.pingTime = 1
      d.darkTime = 2
      if (j % 2)
        d.doors.forEach((door) => {
          door.open = true
          door.timer = 4
        })
      const pts = s.players.map((p) => new T.Vector3(p.x, p.y, p.z))
      for (const me of s.players) {
        const van = s.players[d.op] === me
        view.arrange!(s, me, pts)
        actors.forEach((a, i) => {
          a.group.visible = view.visible!(s, s.players[i], me)
          a.group.position.copy(pts[i])
        })
        const h = view.update(j * 0.8, s, me, 'touch', 0)
        expect(h[3]).toContain('0/' + d.quota)
        expect(h[3]).toContain(van ? 'Van' : 'Runner')
        if (j % 2 && van) expect(h[2]).toContain('locks in 4s')
        const a = count(scene),
          feed = view.feed!()
        expect(!!feed).toBe(van)
        const b = feed ? count(scene, false) : { calls: 0, triangles: 0 }
        calls = Math.max(calls, a.calls + b.calls)
        triangles = Math.max(triangles, a.triangles + b.triangles)
      }
    }
    console.log('Van and runner peaks', k, calls, triangles)
    expect(calls).toBeLessThan(150)
    expect(triangles).toBeLessThan(150000)
  }
  vi.unstubAllGlobals()
}, 30000)

it('keeps the shoulders apart on the stripe and the grips apart in an open doorway', () => {
  const s = create()
  for (let j = 0; j < 3; j++)
    add(s, 'p' + j, { name: 'Agent', animal: j, hat: j })
  Object.assign(s, { game: 'Inside Job', round: 1, phase: 'play', twist: -1 })
  rules.start(s)
  const d = s.data as Job
  const positions = s.players.map(() => new T.Vector3(0, 0.075, 9.5))
  flank(d, positions)
  const [a, b] = positions.slice(1)
  expect(a.distanceTo(b)).toBeGreaterThan(1.8)
  expect(a.x + b.x).toBeCloseTo(0)
  d.doors[1].open = true
  const prize = d.loot.findIndex((l) => l.big)
  d.crew[1].carry = d.crew[2].carry = prize
  a.set(0.6, 0.075, 5.5)
  b.copy(a)
  flank(d, positions)
  expect(a.distanceTo(b)).toBeCloseTo(2.82)
  expect(Math.max(Math.abs(a.x), Math.abs(b.x))).toBeLessThan(1.65)
  expect(a.z).toBe(b.z)
})

it('calls out the retry and next move on the stripe during both kinds of stun', () => {
  const s = create()
  for (let j = 0; j < 3; j++)
    add(s, 'p' + j, { name: 'Agent', animal: j, hat: j })
  Object.assign(s, {
    game: 'Inside Job',
    round: 7,
    phase: 'play',
    twist: 3,
    time: 20,
  })
  rules.start(s)
  const d = s.data as Job
  const runner = d.crew[1]
  const p = s.players[1]
  for (const burned of [false, true]) {
    Object.assign(runner, {
      caught: 0.61,
      noteTime: 1.12,
      note: burned ? 'Hot oven! Jump over it' : 'Spotted! Sneak in shade',
    })
    const [action, special, guide, info] = hud(s, p, 'touch', 0)
    console.log('At the exit,', info.replace(/<[^>]+>/g, ' ').trim(), guide)
    expect(guide).toBe(
      burned ? 'Jump the hot grates!' : 'Next try • Sneak in shadow',
    )
    expect(action + special).toBe('')
    expect(info).toContain((burned ? 'Toasted' : 'Spotted') + ' • Retry in 1s')
    expect(info).toContain('Caught')
    expect(info).not.toContain('Running')
  }
})
