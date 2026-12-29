import { expect, it } from 'vitest'
import { add, create, register, tick } from '../src/kit/rules'
import { idle, type Input, type State } from '../src/kit/types'
import {
  chainFor,
  easel,
  exhibit,
  nearestExhibit,
  rules,
  type Match,
} from '../src/games/pass-the-smudge/rules'
import { decode, encode } from '../src/games/pass-the-smudge/sketch'

register('Pass the Smudge', rules)

function join(s: State, n: number) {
  add(s, 'user' + n, { name: 'Artist ' + n, animal: n, hat: n })
}
function studio(seats: number) {
  const s = create()
  s.game = 'Pass the Smudge'
  s.phase = 'warm'
  s.time = 25
  for (let n = 0; n < seats; n++) join(s, n)
  return s
}

const mark = (n: number, pass: number) =>
  encode([
    {
      color: n,
      dots: [
        [n * 40, pass * 20, 5],
        [pass, 86 + n, 2],
      ],
    },
  ])

function run(seats: number, humans: number, choice: string) {
  const s = studio(seats)
  const people = s.players.slice(0, humans)
  const durations: Record<string, number> = {}
  const startLeader = (s.leader = people[0].id)
  people[0].wins = 4
  const seen = new Set<number>()
  const galleries: Match[] = []
  let observedReactions = 0
  const step = () => {
    const inputs: Record<string, Input> = {}
    const d = s.data as Match
    if (s.phase === 'play' || s.phase === 'warm') {
      const key =
        s.phase === 'warm' ? 'warm' : s.round + '/' + d.stage + '/' + d.pass
      durations[key] = (durations[key] || 0) + 1
    }
    for (const [seat, p] of people.entries()) {
      const i = (inputs[p.id] = idle())
      if (s.phase === 'twist') i.choice = choice
      else if (d.stage === 'write') i.prompt = 'Chef ' + seat + ' on a rocket'
      else if (d.stage === 'draw') {
        i.z = -1
        i.ink = mark(seat, d.pass)
      } else if (d.stage === 'gallery') {
        i.action = seat % 2 === 0
        i.special = !i.action
      }
    }
    if (s.phase === 'play' && d.stage === 'peek') seen.add(d.effects[d.pass])
    if (d.throws?.length) observedReactions++
    const previous = d.stage
    tick(s, inputs)
    if (previous === 'guess' && d.stage === 'gallery') galleries.push(d)
  }
  for (let t = 0; t < 20000 && s.phase !== 'results'; t++) step()
  expect(s.phase).toBe('results')
  expect(s.winner).toBe('')
  expect(s.leader).toBe(startLeader)
  expect(s.players[0].wins).toBe(4)
  expect(s.players.every((p) => !p.score && !p.rounds)).toBe(true)
  expect(rules.unscored).toBe(true)
  expect(observedReactions).toBeGreaterThan(100)
  expect(s.players.every((p) => p.stat > 0)).toBe(true)
  expect(seen.size).toBe(8)
  expect(galleries.length).toBe(2)
  expect(galleries[1].effects[1]).toBe(Number(choice))
  expect(durations['2/write/0']).toBe(15 * 30)
  for (const [idx, d] of galleries.entries()) {
    expect(d.chains.length).toBe(seats)
    expect(new Set(d.prompts).size).toBe(seats)
    expect(durations[idx + 1 + '/guess/5']).toBe(14 * 30)
    expect(durations[idx + 1 + '/gallery/5']).toBe(44 * 30)
    for (const [author, chain] of d.chains.entries()) {
      if (idx === 1 && author < humans)
        expect(d.prompts[author]).toBe('Chef ' + author + ' on a rocket')
      expect(chain).toHaveLength(6)
      for (const [pass, ink] of chain.entries()) {
        expect(durations[idx + 1 + '/draw/' + pass]).toBe(33 * 30)
        if (pass) expect(durations[idx + 1 + '/peek/' + pass]).toBe(5 * 30)
        const artist = (author + pass) % seats
        if (artist < humans) expect(ink).toEqual(mark(artist, pass))
        else expect(decode(ink).length).toBeGreaterThan(0)
      }
    }
  }
  console.log(
    seats + ' seats, ' + humans + ' humans',
    Math.round(s.frame / 30) + 's',
    '8 effects,',
    seats * 12,
    'drawings,',
    s.players.map((p) => p.stat),
    'reactions',
  )
  expect(s.frame / 30).toBeGreaterThanOrEqual(480)
  expect(s.frame / 30).toBeLessThanOrEqual(720)
  tick(
    s,
    Object.fromEntries(
      people.map((p) => [p.id, { ...idle(), choice: 'board' }]),
    ),
  )
  expect(s.phase).toBe('board')
  expect(s.leader).toBe(startLeader)
}
it('solo plus two sketch bots plays both complete series', () => run(3, 1, '0'))
it('two artists bounce both chains back and forth', () => run(2, 2, '1'))
it('three artists rotate across three simultaneous chains', () =>
  run(3, 3, '0'))

it('a prompt is optional, sanitized and limited to 42 characters', () => {
  const s = studio(2)
  s.phase = 'play'
  s.round = 2
  rules.start(s)
  const d = s.data as Match
  const defaultPrompt = d.prompts[1]
  tick(s, {
    user0: { ...idle(), prompt: 'Bird\n' + 'a'.repeat(60) },
    user1: { ...idle(), prompt: '   ' },
  })
  expect(d.prompts[0]).toEqual('Bird ' + 'a'.repeat(37))
  expect(d.prompts[1]).toEqual(defaultPrompt)
})

it('only a nearby artist can edit a drawing and the bot preserves their work on reload', () => {
  const s = studio(2)
  const p = s.players[0]
  const ink = mark(0, 0)
  const draw = (ink: string) => tick(s, { user0: { ...idle(), ink } })
  draw(ink)
  const d = s.data as Match
  expect(d.chains[0][0]).toBe('')
  p.z = -1
  draw(ink)
  expect(d.chains[0][0]).toBe(ink)
  draw(ink.repeat(500))
  draw('#0AAA\n!BAD')
  expect(d.chains[0][0]).toBe(ink)
  for (let i = 0; i < 180; i++) tick(s, {})
  expect(p.bot).toBe(true)
  expect(d.chains[0][0]).toBe(ink)
  draw('')
  expect(p.bot).toBe(false)
  expect(d.chains[0][0]).toBe('')
})

it('the last six seconds of practice teach close range gallery reactions', () => {
  const s = studio(2)
  tick(s, { user0: idle() })
  const d = s.data as Match
  s.time = 6.2
  tick(s, { user0: { ...idle(), action: true } })
  expect(d.stage).toBe('draw')
  for (let i = 0; i < 8; i++) tick(s, { user0: idle() })
  expect(d.stage).toBe('gallery')
  const p = s.players[0]
  p.z = 5
  expect(nearestExhibit(s, p)).toBe(-1)
  tick(s, { user0: { ...idle(), action: true } })
  expect(d.throws).toEqual([])
  p.x = exhibit(1).x
  p.z = 0
  tick(s, { user0: { ...idle(), special: true } })
  expect(d.throws[0]).toEqual({ from: 0, to: 1, rose: false, age: 0 })
  expect(p.stat).toBe(0)
})

it('a third guest joining mid-pass does not swap the active paintings', () => {
  const s = studio(2)
  s.phase = 'play'
  s.round = 1
  rules.start(s)
  s.time = 0
  tick(s, {})
  const d = s.data as Match
  expect(d.stage).toBe('peek')
  const seats = [chainFor(s, 0), chainFor(s, 1)]
  expect(seats).toEqual([1, 0])
  join(s, 2)
  tick(s, {})
  expect(chainFor(s, 2)).toBe(2)
  expect([chainFor(s, 0), chainFor(s, 1)]).toEqual(seats)
  expect(s.players[2].x).toBe(easel(2).x)
})
