import type { State, Input } from './types'
import { Controller, type Identity } from './wire'
import { Postcards } from './postcards'

// The endpoint belongs to the game owner. Never read it from an invite or
// accept a token in the URL. A blank config leaves all rooms on PeerJS.
export async function serverUrl() {
  if (import.meta.env.DEV) {
    const local = String(import.meta.env.VITE_ROOM_SERVER || '')
    return /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}$/.test(local)
      ? local.replace('http:', 'ws:')
      : ''
  }
  const config = await fetch(import.meta.env.BASE_URL + 'rooms.json', {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  })
  if (config.status === 404) return ''
  if (!config.ok) throw Error('Room settings unavailable')
  const { server } = await config.json()
  if (server === '') return ''
  if (
    typeof server !== 'string' ||
    !/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(server)
  )
    throw Error('Check rooms.json')
  return server.replace('https:', 'wss:').replace(/\/$/, '')
}

export class Cloud {
  private socket?: WebSocket
  private pad = new Controller()
  private cards = new Postcards()
  private connected = false
  private finished = false
  private latest = 0
  private retryAt = 0

  constructor(
    private url: string,
    private user: Identity,
    private create: boolean,
    private onState: (s: State, id: string) => void,
    private status: (text: string) => void,
  ) {
    this.connect()
  }
  private connect() {
    this.latest = performance.now()
    const socket = (this.socket = new WebSocket(this.url))
    this.cards = new Postcards()
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          hello: this.user,
          create: this.create && !this.connected,
        }),
      )
    socket.onmessage = ({ data }) => {
      if (this.socket !== socket) return
      const { world, id } = JSON.parse(data)
      const s = this.cards.unpack(world, 1)
      if (!s || !s.players.some((p) => p.id === id)) return
      this.latest = performance.now()
      this.connected = true
      this.status('')
      this.onState(s, id)
    }
    socket.onclose = ({ code, reason }) => {
      if (this.finished || this.socket !== socket) return
      this.socket = undefined
      if (code >= 4000 && code !== 4008) {
        this.finished = true
        this.status(
          (reason || 'Room unavailable') + '. Leave and try another room.',
        )
      } else {
        this.status('Reconnecting to the room…')
        this.retryAt = performance.now() + 1100
      }
    }
  }
  send(input: Input) {
    this.pad.write(input)
  }
  pulse(now: number) {
    if (this.finished) return
    const socket = this.socket
    if (!socket) {
      if (now >= this.retryAt && !document.hidden) this.connect()
      return
    }
    if (now - this.latest > 8500) {
      socket.close()
      return
    }
    if (
      document.hidden ||
      socket.readyState !== WebSocket.OPEN ||
      socket.bufferedAmount > 4096
    )
      return
    const input = this.pad.read(now, 420)
    if (input)
      socket.send(JSON.stringify({ input, receipt: this.cards.receipt }))
  }
  close() {
    this.finished = true
    this.socket?.close()
  }
}
