// Node 24. Run against a separate npm run dev process. Never use a public service.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { doors } from '../../game/src/kit/types.ts'

const base = '127.0.0.1:8787'
const api = 'http://' + base
const fresh = () => crypto.randomUUID().slice(0, 5).toUpperCase()
const state = await fetch(api + '/health').then((r) => r.json())
assert.equal(state.hz, 20)
assert.equal((await fetch(api + '/room/abc')).status, 404)
assert.equal((await fetch(api + '/room/ABCDE')).status, 426)
const sockets = []
async function until(check, label, ms = 9000) {
  const until = performance.now() + ms
  while (!check()) {
    if (performance.now() > until) throw Error(label)
    await delay(20)
  }
}

function connect(
  code,
  host = false,
  token = crypto.randomUUID().replaceAll('-', '').slice(0, 24),
) {
  const socket = new WebSocket('ws://' + base + '/room/' + code)
  const person = { token, socket, points: [], input: {}, quiet: false }
  sockets.push(socket)
  socket.onopen = () =>
    socket.send(
      JSON.stringify({
        hello: {
          id: token,
          profile: { name: host ? 'Scout' : 'Gull', hat: 1, animal: 0 },
        },
        create: host,
      }),
    )
  socket.onmessage = ({ data }) => {
    assert.ok(!data.includes(token))
    const { world, id } = JSON.parse(data)
    person.points.push([performance.now(), world.frame])
    person.id = id
    person.s = world
    person.p = world.players.find((a) => a.id === id)
  }
  const send = setInterval(() => {
    if (socket.readyState === WebSocket.OPEN && person.p && !person.quiet)
      socket.send(JSON.stringify({ input: person.input }))
  }, 60)
  socket.onclose = (e) => {
    clearInterval(send)
    person.closed = e.code
  }
  return person
}
async function rejected(person, code) {
  await until(() => person.closed, 'Expected a closed link')
  assert.equal(person.closed, code)
}

async function three() {
  const code = fresh()
  await rejected(connect(code), 4004)
  const host = connect(code, true)
  await until(() => host.p, 'Host missing')
  await rejected(connect(code, true), 4009)
  const second = connect(code),
    last = connect(code)
  const crew = [host, second, last]
  await until(
    () => crew.every((c) => c.s?.players.length === 3),
    'Missing crew',
  )
  assert.equal(new Set(crew.map((c) => c.id)).size, 3)
  await rejected(connect(code), 4003)
  const start = last.points.length
  for (const c of crew) c.input = { x: 1 }
  await until(() => crew.every((c) => c.p.x > 5), 'Movement failed')
  for (const c of crew) c.input = {}
  await delay(3400)
  const points = last.points.slice(start)
  const total = points.at(-1)[0] - points[0][0]
  const fps = ((points.at(-1)[1] - points[0][1]) * 1000) / total
  const hz = ((points.length - 1) * 1000) / total
  console.log(
    'Three players, steps/s, snapshots/s',
    fps.toFixed(2),
    hz.toFixed(2),
  )
  assert.ok(fps > 28 && fps < 32)
  assert.ok(hz > 16 && hz < 20.3)
  assert.ok(points.every((p, i) => !i || p[1] > points[i - 1][1]))
  const locked = Date.now()
  last.quiet = true
  await until(
    () => host.s.players.find((p) => p.id === last.id).bot,
    'No lock takeover',
    2900,
  )
  console.log('Idle takeover in', Date.now() - locked, 'ms')
  last.quiet = false
  await until(
    () => !host.s.players.find((p) => p.id === last.id).bot,
    'No return',
  )
  const { id, token, p } = host
  host.socket.close()
  await until(
    () => second.s.players.find((q) => q.id === id).bot,
    'No bot on disconnect',
    2900,
  )
  const rejoin = connect(code, false, token)
  await until(() => rejoin.p && !rejoin.p.bot, 'Reconnect failed')
  assert.equal(rejoin.id, id)
  assert.deepEqual(rejoin.p.profile, p.profile)
  console.log('Room capacity, lock, disconnect and host rejoin passed')
  for (const c of [second, last, rejoin]) c.socket.close()
}

async function visit(name) {
  const dest = doors.find((d) => d.name === name)
  const code = fresh()
  const a = connect(code, true)
  await until(() => a.p, 'Host failed')
  const b = connect(code)
  await until(() => b.p, 'Join failed')
  await until(
    () => {
      for (const c of [a, b]) {
        if (c.s.phase !== 'board' || c.p.vote === name) {
          c.input = {}
          continue
        }
        // Walk around the cannon at the center of the Boardwalk.
        const aim = dest.x === 0 && c.p.z > -2 ? { x: 4, z: -5 } : dest
        const x = aim.x - c.p.x,
          z = aim.z - c.p.z
        const len = Math.max(2, Math.hypot(x, z))
        c.input = { x: x / len, z: z / len }
      }
      return [a, b].every(
        (c) => c.s.game === name && c.s.phase === 'warm' && c.s.data.started,
      )
    },
    'Failed to reach ' + name,
    13500,
  )
  a.input = b.input = { choice: 'skip' }
  await until(
    () => [a, b].every((c) => c.s.phase === 'play' && c.s.round === 1),
    'No round in ' + name,
  )
  assert.equal(a.s.players.length, 2)
  a.socket.close()
  b.socket.close()
  console.log('Shared warm-up and round', name)
}

try {
  await three()
  for (let i = 0; i < state.games.length; i += 4)
    await Promise.all(state.games.slice(i, i + 4).map(visit))
} finally {
  for (const socket of sockets) socket.close()
}
