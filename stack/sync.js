// Each hand belongs to exactly one tick. The host can rewind half a second
// for late taps. Keep enough extra history for the corrected view to arrive.
const syncSpan = 192
const syncLate = 120

function copyKitchen(from, to) {
  for (const key in from) {
    const value = from[key]
    if (key === 'events') continue
    if (value && typeof value === 'object') copyKitchen(value, to[key])
    else to[key] = value
  }
  return to
}

// Browsers round sines differently in the last digits. That's not a difference.
function sameKitchen(a, b) {
  for (const key in a) {
    const x = a[key], y = b[key]
    if (key === 'events') continue
    if (x && typeof x === 'object') {
      if (!sameKitchen(x, y)) return false
    } else if (typeof x === 'number' ? !(Math.abs(x - y) < 1e-5) : x !== y) return false
  }
  return true
}

function makeSync(seat, hosting = seat === 0) {
  const state = newKitchen()
  const saves = Array.from({ length: syncSpan }, () => newKitchen())
  const lanes = [0, 1, 2].map(() => ({ taps: new Map(), heard: 0, tail: 0 }))
  const pending = new Map()
  const played = Array.from({ length: syncSpan }, () => []), orders = [], offsets = []
  const samples = [0, 0, 0]
  const sorted = [], quiet = []
  const ascending = (a, b) => a - b
  let offset, confirmed
  let dirty = Infinity, clock = 0, waited = 0, newest = 0
  const sync = {
    state, seat, match: 0, over: false,
    begin, take, due, step, replay, hear, speak
  }

  // A new match, or the first look at one that's already going.
  function begin(match, kitchen) {
    sync.match = match
    sync.over = false
    copyKitchen(kitchen, state)
    for (const lane of lanes) {
      lane.taps.clear()
      lane.tail = lane.heard = state.tick
    }
    pending.clear()
    confirmed = state.tick
    for (const frame of played) frame.length = 0
    orders.length = 0
    dirty = Infinity
    clock = newest = state.tick
    friends.length = offsets.length = 0
    waited = 0
  }

  // Seat changes are replayable too. Discard future taps from the old owner.
  function take(id, person) {
    const tick = state.tick + 1
    if (person) friends[id] = undefined
    orders.push({ tick, id, person })
    while (orders[0].tick <= state.tick - syncSpan) orders.shift()
    const lane = lanes[id]
    lane.tail = lane.heard = state.tick
    for (const t of lane.taps.keys()) if (t > state.tick) lane.taps.delete(t)
  }

  // How many ticks this frame owes. Friends lean towards the host's clock, so
  // when the host's kitchen slows down for a moment, theirs does too.
  function due(seconds, now) {
    if (state.winner >= 0) {
      waited += seconds
      if (hosting && (settled() === state.tick || waited > syncLate / second)) sync.over = true
      clock = state.tick
      return 0
    }
    waited = 0
    clock += seconds * 240
    if (!hosting && offsets.length) {
      const goal = offset + now * .24
      const error = goal - clock
      clock += Math.abs(error) > 72 ? error : error * Math.min(1, seconds * 8)
    }
    return clamp(Math.floor(clock) - state.tick, 0, 72)
  }

  function step(input, others) {
    const tick = state.tick + 1
    press(seat, tick, input)
    if (hosting && !seat && others) {
      for (let id = 1; id < 3; id++) if (others[id]) press(id, tick, others[id].sample())
    }
    if (!hosting && input) pending.set(tick, input)
    return advance(quiet)
  }

  function press(id, tick, input) {
    const lane = lanes[id]
    if (input) lane.taps.set(tick, input)
    lane.heard = tick
  }

  function advance(news) {
    copyKitchen(state, saves[state.tick % syncSpan])
    const tick = state.tick + 1
    for (const o of orders) if (o.tick === tick) setPerson(state, o.id, o.person)
    for (let i = 0; i < lanes.length; i++) {
      const taps = lanes[i].taps
      taps.delete(tick - syncSpan)
      samples[i] = state.people[i] ? taps.get(tick) ?? 0 : 0
    }
    // Each event is already a fresh object. Most ticks have none at all.
    const frame = played[tick % syncSpan]
    if (tick > newest) {
      newest = tick
      frame.length = 0
    }
    let occurrence = 0
    for (const e of stepKitchen(state, samples)) {
      // Multiple layers can land at once. Preserve even identical occurrences
      // within a tick, and only suppress those we already showed on a replay.
      const key = [e.type, e.id, e.by, e.value].join('|')
      const seen = frame.indexOf(key, occurrence)
      if (seen >= 0) {
        frame[seen] = frame[occurrence]
        frame[occurrence++] = key
        continue
      }
      frame.splice(occurrence++, 0, key)
      if (news === quiet) news = []
      news.push(e)
    }
    return news
  }

  function replay() {
    if (dirty > state.tick) return quiet
    const save = saves[(dirty - 1) % syncSpan], until = state.tick
    const from = dirty - 1
    dirty = Infinity
    if (save.tick !== from) return quiet
    let news = quiet
    copyKitchen(save, state)
    while (state.tick < until && state.winner < 0) news = advance(news)
    return news
  }

  // A packet contains ordered tick, hand pairs. Hearing a tick acknowledges
  // every earlier tick, including empty ones. Older packets are duplicates.
  function accept(id, last, pairs) {
    const lane = lanes[id]
    if (last <= lane.heard || sync.over) return
    for (let i = 0; i < pairs.length; i += 2) {
      let tick = pairs[i]
      const value = pairs[i + 1]
      if (tick <= lane.heard || tick <= confirmed) continue
      if (hosting && tick <= state.tick - syncLate) {
        // After a long stall only intermediate pointer positions may expire.
        if ((value & 15) === hand.move) continue
        tick = state.tick + 1
      }
      // A delayed take and its newer drop must stay in that order.
      tick = Math.max(tick, lane.tail + 1)
      lane.tail = tick
      lane.taps.set(tick, value)
      if (tick <= state.tick) dirty = Math.min(dirty, tick)
    }
    lane.heard = last
  }

  // The last tick no friend can still change.
  function settled() {
    let tick = state.tick
    for (let id = 0; id < 3; id++) if (id !== seat && state.people[id] && !(seat && id === 0)) tick = Math.min(tick, lanes[id].heard)
    return Math.max(tick, state.tick - syncLate)
  }

  function settle(truth, final) {
    const tick = truth.tick
    if (!final && tick < confirmed) return
    confirmed = tick
    if (final || tick >= state.tick || tick <= state.tick - syncSpan) {
      copyKitchen(truth, state)
      if (tick > newest) {
        for (const frame of played) frame.length = 0
        newest = tick
      }
      clock = Math.max(clock, tick)
      for (const lane of lanes) lane.heard = Math.max(lane.heard, tick)
      dirty = Infinity
      return
    }
    const mine = saves[tick % syncSpan]
    if (sameKitchen(truth, mine)) {
      if (dirty <= tick) dirty = tick + 1
      return
    }
    copyKitchen(truth, mine)
    dirty = tick + 1
  }

  // `now` is performance.now(). `from` is the friend's seat when hosting.
  function hear(packet, now, from) {
    if (hosting) {
      const friend = friends[from] ??= {}
      friend.stamp = packet.c
      friend.at = now
      friend.match = packet.n
      if (packet.n === sync.match) accept(from, packet.h, packet.b)
      return
    }
    if (packet.n !== sync.match) {
      if (!packet.s) return
      begin(packet.n, packet.s)
      offsets.length = 0
    } else if (packet.s && (packet.c != null || packet.o)) {
      // Repeat the initial save until a reply arrives, but never let those
      // duplicates overwrite taps the new player has already made.
      settle(packet.s, packet.o)
    }
    if (packet.c != null) {
      const trip = Math.max(0, now - packet.c - packet.w)
      offsets.push(packet.t + trip * .12 - now * .24)
      if (offsets.length > 9) offsets.shift()
      sorted.length = offsets.length
      for (let i = 0; i < offsets.length; i++) sorted[i] = offsets[i]
      offset = sorted.sort(ascending)[sorted.length >> 1]
    }
    for (const t of pending.keys()) if (t <= packet.h[seat]) pending.delete(t)
    for (let id = 0; id < 3; id++) if (id !== seat) accept(id, packet.h[id], packet.b[id])
    if (packet.o) sync.over = true
  }

  const friends = []
  function recent(lane, last) {
    const pairs = []
    for (const [tick, value] of lane.taps) if (tick <= last && tick > last - syncSpan) pairs.push(tick, value)
    return pairs
  }

  // What to send, once a frame: the host to every friend, a friend to the host.
  function speak(now, to, packet = {}) {
    packet.n = sync.match
    packet.t = state.tick
    if (!hosting) {
      packet.c = now
      // Repeat unacknowledged actions across packet loss. Bound a single
      // packet without acknowledging the unsent tail of a long drag.
      packet.b = []
      packet.h = state.tick
      for (const [tick, value] of pending) {
        if (tick > state.tick) break
        if (packet.b.length === 2 * syncSpan) { packet.h = tick - 1; break }
        packet.b.push(tick, value)
      }
      return packet
    }
    const friend = friends[to] ??= {}
    packet.c = friend.stamp
    packet.w = now - friend.at
    packet.o = sync.over
    packet.h ??= []
    packet.b ??= []
    for (let i = 0; i < lanes.length; i++) {
      packet.h[i] = Math.min(lanes[i].heard, state.tick)
      packet.b[i] = i !== to && state.people[i] ? recent(lanes[i], packet.h[i]) : []
    }
    friend.packets = (friend.packets ?? 0) + 1
    if (friend.match !== sync.match || sync.over || friend.packets % 6 === 0) {
      // Start a joining device at the present, with control of its own cook.
      const tick = friend.match === sync.match ? settled() : state.tick
      packet.s = tick === state.tick || sync.over ? state : saves[tick % syncSpan]
    } else if (packet.s) packet.s = undefined
    return packet
  }

  return sync
}
