import { expect, it } from 'vitest'
import { util } from 'peerjs'
import { create, add } from '../src/kit/rules'
import { Postcards, type Receipt } from '../src/kit/postcards'
import type { State } from '../src/kit/types'
import { rules } from '../src/games/pass-the-smudge/rules'

function gallery() {
  const s = create()
  for (let n = 0; n < 3; n++)
    add(s, 'artist' + n, { name: 'Pal' + n, animal: n, hat: n })
  s.frame = 1500
  s.game = 'Pass the Smudge'
  s.round = 1
  s.phase = 'play'
  rules.start(s)
  s.data.pass = 5
  s.data.stage = 'gallery'
  s.data.chains = s.players.map((p, n) =>
    Array.from({ length: 6 }, (_, i) => ('#' + i + 'AA' + n).repeat(480)),
  )
  return s
}

async function viaPeer(state: State) {
  const raw = await util.pack({ epoch: 1, world: state })
  if (!(raw instanceof ArrayBuffer))
    throw new Error('Expected PeerJS ArrayBuffer')
  return {
    bytes: raw.byteLength,
    world: (util.unpack(raw) as { world: State }).world,
  }
}

it('packs a full gallery once then sends small snapshots without mutating host state', async () => {
  const host = new Postcards(),
    guest = new Postcards(),
    s = gallery()
  const baseline = structuredClone(s)
  const full = await viaPeer(host.pack(s, 1))
  expect(full.bytes).toBeGreaterThan(43000)
  expect(guest.unpack(full.world, 1)).toEqual(s)
  expect(s).toEqual(baseline)
  host.acknowledge(guest.receipt)
  s.frame++
  s.players[2].x -= 1
  s.data.throws.push({ from: 1, to: 2, rose: true, age: 0 })
  const compact = await viaPeer(host.pack(s, 1))
  expect(compact.bytes).toBeLessThan(2500)
  expect(
    compact.world.data.chains.flat().every((cell: unknown) => cell === null),
  ).toBe(true)
  expect(guest.unpack(compact.world, 1)).toEqual(s)
  expect(s.data.chains).toEqual(baseline.data.chains)
  console.log('18 × 2400-byte paintings, PeerJS bytes', {
    full: full.bytes,
    compact: compact.bytes,
  })
})

it('repeats dropped changes until that guest explicitly acknowledges them', () => {
  const host = new Postcards(),
    guest = new Postcards(),
    s = gallery()
  const send = () => {
    s.frame++
    return structuredClone(host.pack(s, 4))
  }
  const full = send()
  // Initial snapshot lost.
  expect(guest.unpack(send(), 4)).toEqual(s)
  expect(guest.unpack(full, 4)).toBeUndefined()
  // Lost acknowledgement and a forged future receipt cannot advance the baseline.
  host.acknowledge([4, s.frame + 1])
  expect(send().data.chains).toEqual(s.data.chains)
  host.acknowledge(guest.receipt)
  s.data.chains[1][5] = 'newInk'
  const lost = send()
  expect(lost.data.chains[1][5]).toBe('newInk')
  expect(lost.data.chains[0][5]).toBeNull()
  s.data.chains[2][0] = ''
  const next = send()
  expect(next.data.chains[1][5]).toBe('newInk')
  expect(next.data.chains[2][0]).toBe('')
  expect(guest.unpack(next, 4)).toEqual(s)
  host.acknowledge(guest.receipt)
  expect(send().data.chains[1][5]).toBeNull()
})

it('two links can lose different inputs and snapshots while artists draw', () => {
  const s = gallery()
  const links = Array.from({ length: 2 }, () => ({
    tx: new Postcards(),
    rx: new Postcards(),
    receipts: [] as (Receipt | undefined)[],
  }))
  s.data.stage = 'draw'
  for (let k = 0; k < 60; k++) {
    s.frame += 2
    s.data.chains[k % 3][5] = '#4' + 'ABC'.repeat(k)
    if (k % 13 === 2) s.data.chains[(k + 1) % 3][5] = ''
    for (const [n, link] of links.entries()) {
      link.receipts.push(link.rx.receipt)
      if (link.receipts.length > 3) {
        const receipt = link.receipts.shift()
        if ((k + n) % 4) link.tx.acknowledge(receipt)
      }
      if ((k + n) % 9 === 0) continue // backpressure skipped send
      const packet = structuredClone(link.tx.pack(s, 1))
      if ((k + n) % 7 === 0) continue // dropped packet
      expect(link.rx.unpack(packet, 1)).toEqual(s)
    }
  }
})

it('reconnects, cache resets and new elected hosts start with complete paintings', () => {
  const a = new Postcards(),
    b = new Postcards(),
    s = gallery()
  const first = b.unpack(a.pack(s, 1), 1)!
  a.acknowledge(b.receipt)
  s.frame++
  const delta = a.pack(s, 1)
  expect(new Postcards().unpack(delta, 1)).toBeUndefined()
  expect(b.unpack(delta, 1)).toEqual(s)
  expect(first.frame).toBeLessThan(s.frame)
  // B becomes host from its reconstructed state, then A takes over again.
  const migrated = b.pack(s, 2)
  expect(migrated.data.chains).toEqual(s.data.chains)
  expect(a.unpack(migrated, 2)).toEqual(s)
  s.frame++
  expect(a.pack(s, 3).data.chains).toEqual(s.data.chains)
  a.acknowledge([1, s.frame])
  s.frame++
  expect(a.pack(s, 3).data.chains).toEqual(s.data.chains)
  const board = create()
  expect(a.pack(board, 3)).toBe(board)
  expect(b.unpack(board, 3)).toBe(board)
  expect(b.receipt).toBeUndefined()
})

it('ordinary snapshots bypass the codec even if a game uses a chains field', () => {
  const a = new Postcards(),
    s = create()
  s.game = 'Another game'
  s.data = { chains: [1, 2, 3] }
  expect(a.pack(s, 1)).toBe(s)
  expect(a.unpack(s, 1)).toBe(s)
  expect(a.receipt).toBeUndefined()
})
