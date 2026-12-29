import { afterEach, expect, it, vi } from 'vitest'
import { create } from '../src/kit/rules'
import { doors, idle, names, type Input, type State } from '../src/kit/types'
import type { Command } from '../src/kit/wire'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// Use the real 30 Hz worker clock, including controller expiry. The DEV
// manual clock deliberately allows a tester to skip time at a start line.
async function start(game = '', solo = true) {
  vi.useFakeTimers()
  vi.resetModules()
  const user = {
    id: 'a'.repeat(24),
    profile: { name: 'Mo', animal: 0, hat: 0 },
  }
  const s = create()
  let waiting = false
  const worker = {
    onmessage: (_: { data: Command }) => {},
    postMessage: (state: State & { waiting?: boolean }) => {
      waiting = !!state.waiting
      expect(state.players[0].bot).toBe(false)
    },
  }
  vi.stubGlobal('self', worker)
  const { loadGame } = await import('../src/kit/worker')
  await loadGame(game || 'Fry Fight')
  const send = (data: Command) => worker.onmessage({ data })
  send({ type: 'start', user, solo, state: s })
  if (game) {
    s.game = game
    s.phase = 'warm'
    s.time = 25
  }
  const control = (i: Partial<Input> = {}) =>
    send({
      type: 'control',
      id: user.id,
      input: { ...idle(), ...i },
    })
  const pass = (ms: number) => vi.advanceTimersByTime(ms)
  function stay(ms: number) {
    for (let t = 0; t < ms; t += 100) {
      control()
      pass(100)
    }
  }
  await vi.advanceTimersByTimeAsync(165)
  return {
    s,
    me: s.players[0],
    control,
    send,
    pass,
    stay,
    waiting: () => waiting,
  }
}

it('retains the human seat through missing, dropped, and restored input', async () => {
  const { s, me, control, send, pass, stay } = await start()
  expect(s.players.map((p) => p.bot)).toEqual([false, true, true])
  stay(3000)
  expect(me).toMatchObject({ x: 0, z: 9 })
  pass(310)
  const frame = s.frame
  pass(5000)
  expect(s.frame).toBe(frame)
  expect(me).toMatchObject({ x: 0, z: 9, bot: false })
  send({ type: 'advance', frames: 120 })
  expect(me).toMatchObject({ x: 0, z: 9, bot: false })
  control({ x: 1 })
  pass(170)
  expect(me.x).toBeGreaterThan(0.5)
})

it('does not assign a bot to a host waiting for the first guest', async () => {
  const { s, me, pass } = await start('', false)
  pass(3000)
  expect(s.frame).toBeGreaterThan(80)
  expect(me).toMatchObject({ x: 0, z: 9, bot: false })
})

it('drops the old stick and action edges on pause without catching up on resume', async () => {
  const { send, s, me, control, pass, stay } = await start()
  const frame = s.frame
  control({ z: -1, jump: true })
  send({ type: 'pause', enabled: true })
  control({ x: -1, action: true })
  pass(5000)
  expect(s.frame).toBe(frame)
  send({ type: 'pause', enabled: false })
  stay(200)
  expect(s.frame - frame).toBeLessThanOrEqual(7)
  expect(me).toMatchObject({ x: 0, y: 0, z: 9, bot: false })
})

it('does not carry a held direction or button through a doorway or end of practice', async () => {
  const { s, me, control, pass, waiting } = await start()
  me.x = doors[0].x
  me.z = doors[0].z
  const hold = (x: number, z: number) => {
    control({ x, z, held: true })
    pass(100)
  }
  for (let n = 0; n < 21; n++) hold(0, -1)
  await vi.advanceTimersByTimeAsync(90)
  expect(s.phase).toBe('warm')
  expect(waiting()).toBe(true)
  expect(me).toMatchObject({ x: 0, z: 5, vx: 0, vz: 0 })
  const lesson = s.frame
  // A camera change can rotate a still-held thumb in world space.
  for (let n = 0; n < 30; n++) hold(-1, 0)
  expect(s.frame).toBe(lesson)
  control()
  hold(1, 0)
  expect(waiting()).toBe(false)
  expect(me.x).toBeGreaterThan(0)
  s.time = 0.02
  hold(1, 0)
  expect(s.phase).toBe('play')
  const round = s.frame
  for (let n = 0; n < 30; n++) hold(1, 0)
  expect(s.frame).toBe(round)
  expect(waiting()).toBe(true)
  control({ x: 1, jump: true })
  pass(110)
  expect(waiting()).toBe(false)
  expect(me.y).toBeGreaterThan(0)
})

it('waits again after a twist vote and preserves the first drawing input', async () => {
  const { s, me, control, pass, stay, waiting } = await start('Pass the Smudge')
  control({ choice: 'skip' })
  pass(100)
  expect(waiting()).toBe(true)
  control({ z: -1 })
  pass(100)
  expect(me.z).toBeLessThan(1.5)
  // The optional custom subject in series two runs without visible controls.
  s.phase = 'twist'
  s.options = [2, 3]
  s.time = 7
  control({ choice: '1' })
  pass(100)
  expect(s.twist).toBe(3)
  expect(s.data.stage).toBe('write')
  expect(waiting()).toBe(false)
  control({ prompt: 'A tiny crab' })
  pass(100)
  expect(s.data.prompts[0]).toBe('A tiny crab')
  s.time = 0.02
  stay(150)
  expect(s.data.stage).toBe('draw')
  expect(waiting()).toBe(true)
  const frame = s.frame
  stay(3000)
  expect(s.frame).toBe(frame)
  me.z = -1
  control({ ink: 'red' })
  pass(100)
  expect(waiting()).toBe(false)
  expect(s.data.chains[0][0]).toBe('red')
})

it('does not treat a twist ballot or a held button as gameplay', async () => {
  const { s, control, pass, waiting } = await start('Stack Shack')
  control({ choice: 'skip' })
  pass(100)
  control({ action: true })
  pass(100)
  s.phase = 'twist'
  s.options = [1, 2]
  s.time = 7
  control({ choice: '0' })
  pass(100)
  expect(s.twist).toBe(1)
  expect(s.round).toBe(2)
  expect(waiting()).toBe(true)
  const frame = s.frame
  for (let i = 0; i < 30; i++) {
    control({ held: true })
    pass(100)
  }
  expect(s.frame).toBe(frame)
  control({ action: true })
  pass(100)
  expect(waiting()).toBe(false)
})

it.each(names)(
  '%s waits for input before solo practice and each round',
  async (game) => {
    const { s, me, control, pass, stay, waiting } = await start(game)
    expect(waiting()).toBe(true)
    expect(s.data.started).toBe(true)
    const lesson = s.frame
    stay(3000)
    expect(s.frame).toBe(lesson)
    control({ choice: 'skip' })
    pass(100)
    expect(s.phase).toBe('play')
    expect(s.round).toBe(1)
    expect(waiting()).toBe(true)
    const first = s.frame
    stay(3000)
    expect(s.frame).toBe(first)
    control({ x: 1 })
    pass(100)
    expect(waiting()).toBe(false)
    expect(s.frame).toBeGreaterThan(first)
    expect(me.bot).toBe(false)
    if (game === 'Fry Fight') expect(me.vx).toBeGreaterThan(0)
  },
)
