import { DurableObject } from 'cloudflare:workers'
import {
  add,
  create,
  register,
  slug,
  tick,
  type Rules,
} from '../../game/src/kit/rules'
import { idle, open, type Input } from '../../game/src/kit/types'
import { Controller, identity } from '../../game/src/kit/wire'
import { Postcards } from '../../game/src/kit/postcards'

interface Env {
  ROOMS: DurableObjectNamespace<PartyRoom>
  GAME_ORIGIN: string
}

const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
const path = /^\/room\/([A-Z0-9]{5})$/

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    if (url.pathname === '/health')
      return Response.json({ games: open, hz: 20 })
    const code = url.pathname.match(path)?.[1]
    if (!code || request.method !== 'GET')
      return new Response('No room here', { status: 404 })
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', { status: 426 })
    const origin = request.headers.get('Origin') || ''
    if (
      origin !== env.GAME_ORIGIN &&
      !(local.test(url.origin) && (!origin || local.test(origin)))
    )
      return new Response('Use the game link', { status: 403 })
    return env.ROOMS.getByName(code).fetch(request)
  },
} satisfies ExportedHandler<Env>

type PlayerLink = {
  id: string
  socket: WebSocket
  pad: Controller
  cards: Postcards
  last: number
}

// esbuild includes the matching plain rules in the Worker bundle. No graphics,
// browser APIs, Vite runtime or duplicate simulation on the server.
const ready = new Map<string, Promise<void>>()
function load(name: string) {
  if (!ready.has(name)) {
    const game = slug(name)
    ready.set(
      name,
      import(`../../game/src/games/${game}/rules.ts`).then(
        (module: { rules: Rules }) => register(name, module.rules),
      ),
    )
  }
  return ready.get(name)!
}

// Every five-letter code has a separate SQLite-backed Durable Object. Play
// is transient. Don't persist names, drawings, credentials or control streams.
export class PartyRoom extends DurableObject<Env> {
  private world = create()
  // The random browser token is private. World messages contain a different
  // random seat ID so seeing an avatar doesn't grant control of that player.
  private seats = new Map<string, string>()
  private links = new Map<string, PlayerLink>()
  private waiting = 0
  private timer?: ReturnType<typeof setInterval>
  private last = 0
  private remainder = 0
  private emptySince = 0
  private loading = false

  async fetch(): Promise<Response> {
    if (this.waiting >= 6) return new Response('Busy', { status: 429 })
    const pair = new WebSocketPair()
    const [client, socket] = Object.values(pair)
    socket.accept()
    this.waiting++
    let player: PlayerLink | undefined
    let done = false
    const timeout = setTimeout(() => end(4000, 'Missing hello'), 5000)
    const end = (code = 1000, message = '') => {
      if (done) return
      done = true
      clearTimeout(timeout)
      if (!player) this.waiting--
      else if (this.links.get(player.id) === player) {
        this.links.delete(player.id)
        if (!this.links.size) this.stop()
      }
      try {
        socket.close(code, message)
      } catch {}
    }
    socket.addEventListener('close', () => end())
    socket.addEventListener('error', () => end())
    socket.addEventListener('message', (ev) => {
      if (done) return
      if (typeof ev.data !== 'string' || ev.data.length > 4096)
        return end(4000, 'Bad message')
      let packet
      try {
        packet = JSON.parse(ev.data)
      } catch {
        return end(4000, 'Bad message')
      }
      const now = Date.now()
      if (!player) {
        const user = identity(packet?.hello)
        if (!user) return end(4000, 'Check your name and hat')
        if (this.emptySince && now - this.emptySince > 90000) {
          this.world = create()
          this.seats.clear()
          this.emptySince = 0
        }
        let id = this.seats.get(user.id)
        if (!id) {
          if (!this.seats.size && packet.create !== true)
            return end(4004, 'Room not found')
          if (this.seats.size && packet.create === true)
            return end(4009, 'Code taken')
          if (this.seats.size === 3) return end(4003, 'Room full')
          if (this.world.phase !== 'board')
            return end(4002, 'Match in progress')
          id = crypto.randomUUID().replaceAll('-', '').slice(0, 24)
          this.seats.set(user.id, id)
          add(this.world, id, user.profile)
        }
        this.waiting--
        clearTimeout(timeout)
        const old = this.links.get(id)
        player = {
          id,
          socket,
          pad: new Controller(),
          cards: new Postcards(),
          last: now,
        }
        this.links.set(id, player)
        old?.socket.close(4001, 'Rejoined')
        player.pad.write(idle(), now)
        this.start(now)
        return
      }
      if (this.links.get(player.id) !== player) return
      if (!packet?.input || typeof packet.input !== 'object')
        return end(4000, 'Expected input')
      player.last = now
      player.cards.acknowledge(packet.receipt)
      player.pad.write(packet.input, now)
    })
    return new Response(null, { status: 101, webSocket: client })
  }

  private start(now: number) {
    if (this.timer !== undefined) return
    this.emptySince = 0
    this.last = now
    this.timer = setInterval(() => this.update(), 50)
  }
  private stop() {
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    this.emptySince = Date.now()
  }

  private update() {
    const now = Date.now()
    const elapsed = now - this.last
    if (elapsed < 50 || this.loading) return
    this.last = now
    // Accumulate integral 30 Hz steps under the 20 Hz snapshot clock.
    // Bound catch-up after a suspended or heavily loaded process.
    this.remainder += Math.min(500, elapsed) * 30
    while (this.remainder >= 1000) {
      const inputs: Record<string, Input> = {}
      for (const { id, pad } of this.links.values()) {
        const input = pad.read(now)
        if (input) inputs[id] = input
      }
      const before = this.world.game
      tick(this.world, inputs)
      this.remainder -= 1000
      if (this.world.game && this.world.game !== before) {
        this.loading = true
        void load(this.world.game)
          .then(() => {
            this.loading = false
          })
          .catch(() => {
            for (const { socket } of this.links.values())
              socket.close(4010, 'Update the room server')
            this.stop()
          })
        break
      }
    }
    for (const { id, socket, cards, last } of this.links.values()) {
      if (now - last > 45000) {
        this.links.delete(id)
        socket.close(4008, 'Inactive')
        continue
      }
      try {
        socket.send(JSON.stringify({ id, world: cards.pack(this.world, 1) }))
      } catch {
        this.links.delete(id)
      }
    }
    if (!this.links.size) this.stop()
  }
}
