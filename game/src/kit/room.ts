import { Postcards, type Receipt } from './postcards'
import { serverUrl, Cloud } from './cloud'
import Peer, { type DataConnection } from 'peerjs'
import type { Input, State, Profile } from './types'
import { Controller, identity, type Command, type Identity } from './wire'

type Mode = 'solo' | 'host' | 'join'
type Packet =
  | { hello: Identity }
  | { input: Input; receipt?: Receipt }
  | { epoch: number; world: State }
type Link = {
  connection: DataConnection
  user?: Identity
  outgoing: boolean
  postcards: Postcards
}

function options() {
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  const port = Number(new URLSearchParams(location.search).get('peer'))
  return local && port > 0 && port < 65536
    ? {
        host: location.hostname,
        port,
        path: '/',
        secure: false,
        config: {
          iceServers: [
            {
              urls: 'turn:127.0.0.1:' + (port + 1) + '?transport=tcp',
              username: 'loopback',
              credential: String(port),
            },
          ],
        },
      }
    : {}
}

function playerId(code: string) {
  // A tab retains its seat across reloads, even if its PeerJS slot changes.
  const key = 'trio:seat:' + code
  const random = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
  try {
    const id = sessionStorage.getItem(key) || random
    sessionStorage.setItem(key, id)
    return id
  } catch {
    return random
  }
}

// Three named signaling slots let newcomers discover the room even if slot 0
// is offline. Only the host simulates. The two guests keep a warm link so the
// next host can publish the last snapshot without waiting to reclaim a peer ID.
export class Room {
  private readonly user: Identity
  private cloud?: Cloud
  private peer?: Peer
  private slot = -1
  private host = -1
  private epoch = 0
  private links = new Map<number, Link>()
  private worker?: Worker
  private latest?: State
  private pending?: State
  private sample = new Controller()
  private timer: number
  private lastSnapshot = performance.now()
  private lastAttempt = 0
  private closed = false
  private message = ''
  private menuOpen = false
  private suspended = false
  private paused = false
  private waitingForInput = false

  constructor(
    private mode: Mode,
    private code: string,
    profile: Profile,
    private onState: (s: State, id: string) => void,
    private onStatus: (message: string) => void,
  ) {
    this.user = { id: playerId(code), profile }
    this.timer = window.setInterval(() => this.pulse(), 60)
    window.addEventListener('pagehide', this.pageHide)
    if (this.solo) {
      this.lead()
      document.addEventListener('visibilitychange', this.syncPause)
      window.addEventListener('pageshow', this.pageShow)
      this.syncPause()
    } else {
      this.status(mode === 'host' ? 'Opening room…' : 'Looking for friends…')
      void serverUrl()
        .then((server) => {
          if (this.closed) return
          if (!server) this.claim(mode === 'host' ? [0] : [1, 2, 0])
          else
            this.cloud = new Cloud(
              server + '/room/' + code,
              this.user,
              mode === 'host',
              onState,
              (message) => this.status(message),
            )
        })
        .catch(() =>
          this.status('Couldn’t read room settings. Reload to retry.'),
        )
    }
  }

  get solo() {
    return this.mode === 'solo'
  }

  get waiting() {
    return this.waitingForInput
  }

  pause(enabled: boolean) {
    if (!this.solo) return
    this.menuOpen = enabled
    this.syncPause()
  }

  private syncPause = () => {
    const paused = document.hidden || this.menuOpen || this.suspended
    if (paused === this.paused) return
    this.paused = paused
    this.command({ type: 'pause', enabled: paused })
  }

  private pageHide = (event: PageTransitionEvent) => {
    if (!this.solo || !event.persisted) return this.close()
    // Safari may put an intact game in the back/forward cache.
    this.suspended = true
    this.syncPause()
  }

  private pageShow = () => {
    this.suspended = false
    this.syncPause()
  }

  private status(message: string) {
    if (message !== this.message) this.onStatus((this.message = message))
  }

  private address(slot: number) {
    return 'partytrio-v1-' + this.code.toLowerCase() + '-' + slot
  }

  private claim(slots: number[]) {
    if (this.closed) return
    if (!slots.length) {
      this.status(
        this.mode === 'host'
          ? 'Code taken. Make a new room.'
          : 'Room full. Waiting for a spot…',
      )
      if (this.mode === 'join')
        window.setTimeout(() => this.claim([1, 2, 0]), 3000)
      return
    }
    const [slot, ...rest] = slots
    const peer = (this.peer = new Peer(this.address(slot), options()))
    peer.on('open', () => {
      if (this.closed || this.peer !== peer) return
      this.slot = slot
      if (this.mode === 'host' && !this.latest && !this.worker) this.lead()
      this.discover()
    })
    peer.on('connection', (conn) => this.link(conn, false))
    peer.on('error', (err) => {
      if (this.closed || this.peer !== peer || err.type === 'peer-unavailable')
        return
      if (err.type === 'unavailable-id') {
        this.peer = undefined
        peer.destroy()
        this.claim(rest)
      } else if (!this.latest)
        this.status('Connection failed. Check your network and try again.')
    })
    peer.on('disconnected', () => {
      if (this.closed || this.peer !== peer) return
      window.setTimeout(() => {
        if (this.closed || this.peer !== peer) return
        if (peer.destroyed) this.claim(slots)
        else if (peer.disconnected) peer.reconnect()
      }, 1800)
    })
  }

  private discover() {
    if (!this.peer?.open) return
    this.lastAttempt = performance.now()
    for (const slot of [0, 1, 2]) {
      if (slot === this.slot || this.links.has(slot)) continue
      const conn = this.peer.connect(this.address(slot), { reliable: true })
      this.link(conn, true)
      // A not-yet-occupied slot never opens a data channel.
      window.setTimeout(() => {
        if (!conn.open) conn.close()
      }, 8000)
    }
  }

  private link(conn: DataConnection, outgoing: boolean) {
    const slot = Number(conn.peer.slice(-1))
    if (![0, 1, 2].includes(slot) || this.address(slot) !== conn.peer) {
      conn.close()
      return
    }
    const link: Link = {
      connection: conn,
      outgoing,
      postcards: new Postcards(),
    }
    conn.on('open', () => {
      if (this.closed) return conn.close()
      const old = this.links.get(slot)
      // If two tabs dial at once keep the channel initiated by the lower slot.
      if (old && old.connection.open && old.outgoing === this.slot < slot)
        return conn.close()
      this.links.set(slot, link)
      // The old connection's close event will be ignored after replacement.
      if (old?.user) this.detach(old.user)
      old?.connection.close()
      conn.send({ hello: this.user })
    })
    conn.on('data', (data) => {
      if (this.links.get(slot) !== link || !data || typeof data !== 'object')
        return
      const msg = data as Packet
      if ('hello' in msg && !link.user) {
        const user = identity(msg.hello)
        if (!user || user.id === this.user.id) return conn.close()
        link.user = user
        this.command({ type: 'join', user })
      } else if (link.user && 'input' in msg && msg.input) {
        link.postcards.acknowledge(msg.receipt)
        this.command({ type: 'control', id: link.user.id, input: msg.input })
      } else if (link.user && 'world' in msg) {
        if (
          !Number.isSafeInteger(msg.epoch) ||
          !Array.isArray(msg.world?.players)
        )
          return
        // The newest election wins. Simultaneous elections use slot order.
        if (
          msg.epoch < this.epoch ||
          (msg.epoch === this.epoch && slot > this.host)
        )
          return
        const world = link.postcards.unpack(msg.world, msg.epoch)
        if (!world) return
        this.epoch = msg.epoch
        this.host = slot
        this.lastSnapshot = performance.now()
        this.worker?.terminate()
        this.worker = undefined
        this.pending = undefined
        this.show(world)
      }
    })
    conn.on('error', () => conn.close())
    conn.on('close', () => {
      if (this.links.get(slot) !== link) return
      this.links.delete(slot)
      if (link.user) this.detach(link.user)
    })
  }

  private detach({ id }: Identity) {
    // A reloading tab can reclaim its seat on a new slot before its old
    // data channel closes. Keep that controller attached to the new link.
    for (const link of this.links.values()) if (link.user?.id === id) return
    this.command({ type: 'control', id })
  }

  private command(command: Command) {
    this.worker?.postMessage(command)
  }

  private lead() {
    this.host = this.slot
    this.epoch++
    const worker = (this.worker = new Worker(
      new URL('./worker.ts', import.meta.url),
      { type: 'module' },
    ))
    worker.onmessage = ({
      data,
    }: MessageEvent<State & { waiting?: boolean }>) => {
      if (this.worker !== worker) return
      this.waitingForInput = this.solo && !!data.waiting
      this.pending = data
      this.show(data)
    }
    worker.onerror = () => this.status('The room stopped. Reload to reconnect.')
    this.command({
      type: 'start',
      user: this.user,
      solo: this.mode === 'solo',
      state: this.latest,
    })
    for (const { user } of this.links.values())
      if (user) this.command({ type: 'join', user })
  }

  private show(world: State) {
    if (!world.players.some((p) => p.id === this.user.id)) {
      // Only a seated player can use a snapshot to take over as host.
      this.latest = undefined
      this.status(
        world.phase !== 'board' && world.players.length < 3
          ? 'Match in progress • Joining on the Boardwalk'
          : 'Waiting for a spot…',
      )
      return
    }
    this.latest = world
    this.status('')
    this.onState(world, this.user.id)
  }

  private pulse() {
    if (this.mode === 'solo' || this.closed) return
    const now = performance.now()
    if (this.cloud) return this.cloud.pulse(now)
    const age = now - this.lastSnapshot
    if (this.worker) {
      if (this.pending) {
        for (const {
          connection: conn,
          user,
          postcards,
        } of this.links.values()) {
          if (user && conn.open && conn.dataChannel.bufferedAmount < 65536) {
            conn.send({
              epoch: this.epoch,
              world: postcards.pack(this.pending, this.epoch),
            })
          }
        }
        this.pending = undefined
      }
    } else {
      const link = this.links.get(this.host)
      const conn = link?.connection
      if (conn?.open && conn.dataChannel.bufferedAmount < 4096) {
        const input = this.sample.read(now, 420)
        if (input) {
          const receipt = link?.postcards.receipt
          conn.send(receipt ? { input, receipt } : { input })
        }
      }
      if (age > 1500 + this.slot * 300 && this.latest) {
        this.lead()
      } else if (
        age > 4500 &&
        this.slot >= 0 &&
        !this.latest &&
        now - this.lastAttempt > 4500
      ) {
        this.status('Room not found. Check the code.')
        this.discover()
      }
    }
  }

  send(input: Input) {
    if (document.hidden || this.paused) return
    if (this.cloud) return this.cloud.send(input)
    if (this.worker) this.command({ type: 'control', id: this.user.id, input })
    else if (this.latest) this.sample.write(input)
  }

  manual(enabled: boolean) {
    if (import.meta.env.DEV) this.command({ type: 'manual', enabled })
  }

  advance(frames: number) {
    if (import.meta.env.DEV && Number.isSafeInteger(frames) && frames > 0) {
      this.command({ type: 'advance', frames })
    }
  }

  close = () => {
    this.closed = true
    if (this.solo)
      document.removeEventListener('visibilitychange', this.syncPause)
    window.removeEventListener('pagehide', this.pageHide)
    window.removeEventListener('pageshow', this.pageShow)
    clearInterval(this.timer)
    this.worker?.terminate()
    this.cloud?.close()
    this.peer?.destroy()
    this.links.clear()
  }
}
