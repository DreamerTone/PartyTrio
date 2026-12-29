import type { State } from './types'

export type Receipt = [epoch: number, frame: number]

type Sent = {
  epoch: number
  frame: number
  received: number
  rows: { value: string; changed: number }[][]
}

type Received = {
  epoch: number
  frame: number
  rows: string[][]
}

function hasPostcards(world: State) {
  return world.game === 'Pass the Smudge' && Array.isArray(world.data?.chains)
}

// One cache per WebRTC data channel, in each direction. Everything except
// paintings travels as a complete snapshot, including the gallery clock.
// A null cell means "reuse your copy". An empty string is an explicit erase.
export class Postcards {
  private sent?: Sent
  private received?: Received

  // Piggyback the latest complete snapshot's identity on ordinary inputs.
  get receipt(): Receipt | undefined {
    const r = this.received
    if (r) return [r.epoch, r.frame]
  }

  acknowledge(receipt?: Receipt) {
    const s = this.sent
    if (!s || !Array.isArray(receipt) || receipt[0] !== s.epoch) return
    const frame = receipt[1]
    if (Number.isSafeInteger(frame) && frame <= s.frame && frame > s.received)
      s.received = frame
  }

  pack(world: State, epoch: number): State {
    if (!hasPostcards(world)) {
      this.sent = undefined
      return world
    }
    const prior = this.sent?.epoch === epoch ? this.sent : undefined
    const received = prior?.received ?? -1
    const rows: string[][] = world.data.chains
    const tracked = rows.map((row, i) =>
      row.map((value, j) => {
        const cell = prior?.rows[i]?.[j]
        return cell?.value === value ? cell : { value, changed: world.frame }
      }),
    )
    this.sent = { epoch, frame: world.frame, received, rows: tracked }
    if (received < 0) return world
    // Until the receiver acknowledges a changed cell, send it again even
    // when today's snapshot is identical to the last one we tried to send.
    const chains = tracked.map((row) =>
      row.map((cell) =>
        cell.value && cell.changed <= received ? null : cell.value,
      ),
    )
    return { ...world, data: { ...world.data, chains } }
  }

  unpack(packet: State, epoch: number): State | undefined {
    if (!hasPostcards(packet)) {
      this.received = undefined
      return packet
    }
    const prior = this.received?.epoch === epoch ? this.received : undefined
    if (prior && packet.frame <= prior.frame) return
    const rows: string[][] = []
    const chains = packet.data.chains
    if (chains.length > 3) return
    for (const [i, chain] of chains.entries()) {
      if (!Array.isArray(chain) || chain.length > 6) return
      const row: string[] = []
      for (const [j, entry] of chain.entries()) {
        const value = entry === null ? prior?.rows[i]?.[j] : entry
        if (typeof value !== 'string' || value.length > 2400) return
        row.push(value)
      }
      rows.push(row)
    }
    this.received = { epoch, frame: packet.frame, rows }
    return { ...packet, data: { ...packet.data, chains: rows } }
  }
}
