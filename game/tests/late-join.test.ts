import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { add, create } from '../src/kit/rules'
import { idle, type State } from '../src/kit/types'
import type { Command, Identity } from '../src/kit/wire'
import { Room } from '../src/kit/room'

const person = (n: number): Identity => ({
  id: String(n).repeat(24),
  profile: { name: 'Pal' + n, animal: n % 4, hat: 0 },
})
const [host, guest, late, other] = [1, 2, 3, 4].map(person)
function duo() {
  const s = create()
  for (const user of [host, guest]) add(s, user.id, user.profile)
  s.phase = 'warm'
  s.game = 'Fry Fight'
  s.time = 25
  return s
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// Run the real worker command handler with a manual clock. Each import stands
// in for a fresh worker, including the new leader after a host disconnect.
async function start(s: State, owner = host) {
  vi.resetModules()
  const worker = {
    onmessage: (_: { data: Command }) => {},
    postMessage: vi.fn(),
  }
  vi.stubGlobal('self', worker)
  const { loadGame } = await import('../src/kit/worker')
  await loadGame(s.game)
  const send = (data: Command) => worker.onmessage({ data })
  const join = (user: Identity) => send({ type: 'join', user })
  const leave = (user: Identity) => send({ type: 'control', id: user.id })
  const input = (user: Identity, choice?: string) =>
    send({ type: 'control', id: user.id, input: { ...idle(), x: 1, choice } })
  const step = (frames = 2) => send({ type: 'advance', frames })
  send({ type: 'start', user: owner, state: s, solo: false })
  send({ type: 'manual', enabled: true })
  step(1)
  await Promise.resolve()
  step()
  return { join, leave, input, step }
}
const roster = (s: State) => s.players.map((p) => p.id)

it('keeps a new identity out of every match phase and seats it on the Boardwalk', async () => {
  const s = duo()
  const w = await start(s)
  w.join(guest)
  w.join(late)
  w.join(late)
  w.input(late, 'skip')
  w.step()
  expect(s.phase).toBe('warm')
  expect(roster(s)).toEqual([host.id, guest.id])
  w.input(host, 'skip')
  w.input(guest, 'skip')
  w.step()
  expect(s.phase).toBe('play')
  w.join(late)
  w.step()
  expect(roster(s)).toEqual([host.id, guest.id])
  s.phase = 'twist'
  s.time = 10
  w.join(late)
  w.step()
  expect(roster(s)).toEqual([host.id, guest.id])
  s.phase = 'results'
  w.join(late)
  w.input(late, 'again')
  w.input(host, 'again')
  w.input(guest, 'again')
  w.step()
  expect(s.phase).toBe('play')
  expect(roster(s)).toEqual([host.id, guest.id])
  s.phase = 'results'
  w.input(host, 'board')
  w.input(guest, 'board')
  w.step()
  expect(s.phase).toBe('board')
  expect(roster(s)).toEqual([host.id, guest.id, late.id])
  expect(s.players[2].vote).toBe('')
  w.input(late)
  w.step()
  await Promise.resolve()
  w.step()
  expect(s.players[2].bot).toBe(false)
  expect(s.players[2].vx).toBeGreaterThan(0)
})

it('reattaches returning controls, discards departed waiters and enforces capacity', async () => {
  const s = duo(),
    w = await start(s)
  w.join(guest)
  w.step()
  const seat = s.players[1]
  seat.score = 17
  w.leave(guest)
  w.step()
  expect(seat.bot).toBe(true)
  w.join(guest)
  w.input(guest)
  w.step()
  expect(seat.bot).toBe(false)
  expect(s.players[1]).toBe(seat)
  expect(seat.score).toBe(17)
  w.join(late)
  w.leave(late)
  w.input(late)
  w.join(other)
  s.phase = 'results'
  w.input(host, 'board')
  w.input(guest, 'board')
  w.step()
  expect(roster(s)).toEqual([host.id, guest.id, other.id])
  w.join(late)
  expect(roster(s)).toEqual([host.id, guest.id, other.id])
})

it('rebuilds the queue only from live links after migrating the host', async () => {
  const s = duo(),
    w = await start(s)
  w.join(guest)
  w.join(late)
  w.step()
  const migrated = structuredClone(s)
  const next = await start(migrated, guest)
  next.join(other)
  expect(roster(migrated)).toEqual([host.id, guest.id])
  migrated.phase = 'results'
  next.input(guest, 'board')
  next.step()
  expect(roster(migrated)).toEqual([host.id, guest.id, other.id])
})

const signaling = vi.hoisted(() => ({
  peer: undefined as EventEmitter | undefined,
}))
vi.mock('peerjs', async () => {
  const { EventEmitter } = await import('node:events')
  return {
    default: class extends EventEmitter {
      constructor() {
        super()
        signaling.peer = this
      }
      destroy() {}
    },
  }
})
vi.mock('../src/kit/cloud', () => ({ serverUrl: async () => '' }))

class Channel extends EventEmitter {
  open = true
  dataChannel = { bufferedAmount: 0 }
  send = vi.fn()
  constructor(readonly peer: string) {
    super()
  }
  close() {
    this.open = false
    this.emit('close')
  }
}
async function connect(mode: 'host' | 'join', self: Identity) {
  const sent: Command[] = []
  class FakeWorker {
    postMessage(cmd: Command) {
      sent.push(cmd)
    }
    terminate() {}
  }
  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('window', {
    setInterval,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
  vi.stubGlobal('location', { hostname: 'test', search: '' })
  vi.stubGlobal('sessionStorage', { getItem: () => self.id, setItem: vi.fn() })
  vi.stubGlobal('document', { hidden: false })
  const show = vi.fn(),
    status = vi.fn()
  const room = new Room(mode, 'demo', self.profile, show, status)
  await Promise.resolve()
  const peer = signaling.peer!
  peer.emit('open')
  function link(slot: number, user: Identity) {
    const chan = new Channel('partytrio-v1-demo-' + slot)
    peer.emit('connection', chan)
    chan.emit('open')
    chan.emit('data', { hello: user })
    return chan
  }
  return { sent, show, status, room, link }
}

it('shows the queue message and only lets a seated guest become host', async () => {
  const { sent, status, show, room, link } = await connect('join', late)
  const server = link(0, host),
    s = duo()
  server.emit('data', { epoch: 1, world: s })
  expect(status).toHaveBeenLastCalledWith(
    'Match in progress • Joining on the Boardwalk',
  )
  expect(show).not.toHaveBeenCalled()
  room.send({ ...idle(), action: true })
  vi.advanceTimersByTime(2500)
  expect(server.send).toHaveBeenCalledTimes(1) // hello only
  expect(sent).toEqual([])
  s.phase = 'board'
  s.game = ''
  add(s, late.id, late.profile)
  server.emit('data', { epoch: 1, world: s })
  expect(show).toHaveBeenCalledWith(s, late.id)
  expect(status).toHaveBeenLastCalledWith('')
  server.close()
  const remaining = link(2, guest)
  vi.advanceTimersByTime(2500)
  expect(sent).toEqual([
    { type: 'start', user: late, solo: false, state: s },
    { type: 'join', user: guest },
  ])
  remaining.close()
  room.close()
})

it('forgets a replaced channel without disconnecting a seat restored on another slot', async () => {
  const { sent, room, link } = await connect('host', host)
  link(1, late)
  const first = link(1, guest)
  expect(sent.slice(-2)).toEqual([
    { type: 'control', id: late.id },
    { type: 'join', user: guest },
  ])
  const second = link(2, guest)
  first.close()
  expect(sent.at(-1)).toEqual({ type: 'join', user: guest })
  second.close()
  expect(sent.at(-1)).toEqual({ type: 'control', id: guest.id })
  room.close()
})
