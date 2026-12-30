// One kitchen shared by up to three devices. Every device runs all of it, and
// only buttons travel. When somebody's buttons arrive late, the last moments
// are replayed with them. The host's kitchen is the truth and sets the clock.
// room.js owns the connections. The simulation only sees button samples.
// Leave room for the first round trip before a new cook knows the host's
// clock, and for a correction to get back across the network after that.
const syncSpan = 168 // .7 seconds
const syncLate = 96 // .4 seconds
const syncButtons = 80 // cover a catch-up frame and a dropped packet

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
  const lanes = [0, 1, 2].map(() => ({
    real: new Uint8Array(512).fill(2), used: new Uint8Array(512).fill(2), heard: 0,
    input: { direction: 0, held: false, pressed: false, action: false }
  }))
  const played = Array.from({ length: syncSpan }, () => []), orders = [], offsets = []
  const samples = [null, null, null], before = new Float64Array(6)
  const sorted = [], codes = [], quiet = []
  const ascending = (a, b) => a - b
  let offset
  let dirty = Infinity, clock = 0, waited = 0, newest = 0
  const sync = {
    state, seat, match: 0, over: false, nudge: [0, 1, 2].map(() => ({ x: 0, y: 0 })),
    begin, take, due, step, replay, hear, speak
  }

  // A new match, or the first look at one that's already going.
  function begin(match, kitchen) {
    sync.match = match
    sync.over = false
    copyKitchen(kitchen, state)
    for (const lane of lanes) {
      lane.real.fill(2)
      lane.used.fill(2)
      lane.heard = state.tick
    }
    for (const n of sync.nudge) n.x = n.y = 0
    for (const frame of played) frame.length = 0
    orders.length = 0
    dirty = Infinity
    clock = newest = state.tick
    friends.length = offsets.length = 0
    waited = 0
  }

  // The host gives a cook to a person or back to a helper, from the next tick.
  function take(id, person) {
    const tick = state.tick + 1
    if (person) friends[id] = undefined
    orders.push({ tick, id, person })
    while (orders[0].tick <= state.tick - syncSpan) orders.shift()
    const lane = lanes[id]
    lane.heard = state.tick
    lane.real[state.tick & 511] = 2
  }

  // How many ticks this frame owes. Friends lean towards the host's clock, so
  // when the host's kitchen slows down for a moment, theirs does too.
  function due(seconds, now) {
    const fade = Math.exp(-seconds * 13)
    for (const n of sync.nudge) {
      n.x *= fade
      n.y *= fade
    }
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

  // One tick with your own buttons. The host can add friends who play on his
  // screen with their own controller: `others` holds their buttons by seat.
  function step(input, others) {
    press(seat, input)
    if (hosting && !seat && others) for (let id = 1; id < 3; id++) if (others[id]) press(id, others[id])
    return advance(quiet)
  }

  function press(id, input) {
    const lane = lanes[id], tick = state.tick + 1
    lane.real[tick & 511] = 2 + 2 * input.direction + (input.held ? 8 : 0) + (input.pressed ? 16 : 0) + (input.action ? 32 : 0)
    lane.heard = tick
  }

  function advance(news) {
    copyKitchen(state, saves[state.tick % syncSpan])
    const tick = state.tick + 1
    for (const o of orders) if (o.tick === tick) setPerson(state, o.id, o.person)
    for (let i = 0; i < lanes.length; i++) samples[i] = state.people[i] ? buttons(lanes[i], tick) : null
    // Each event is already a fresh object. Most ticks have none at all.
    const frame = played[tick % syncSpan]
    if (tick > newest) {
      newest = tick
      frame.length = 0
    }
    let occurrence = 0
    for (const e of stepWithCues(state, samples)) {
      // Multiple layers can land at once. Preserve even identical occurrences
      // within a tick, and only suppress those we already showed on a replay.
      const key = [e.type, e.id, e.value, Math.round(e.x)].join('|')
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

  // Until the real ones arrive, somebody keeps doing what he was doing.
  function buttons(lane, tick) {
    const code = tick <= lane.heard ? lane.real[tick & 511] : lane.real[lane.heard & 511] & 15
    lane.used[tick & 511] = code
    const input = lane.input
    input.direction = (code & 7) / 2 - 1
    input.held = !!(code & 8)
    input.pressed = !!(code & 16)
    input.action = !!(code & 32)
    return input
  }

  function remember() {
    for (const c of state.cooks) {
      before[c.id * 2] = c.x
      before[c.id * 2 + 1] = c.y
    }
  }
  function correct() {
    for (const p of state.cooks) {
      const n = sync.nudge[p.id]
      n.x += before[p.id * 2] - p.x
      n.y += before[p.id * 2 + 1] - p.y
    }
  }

  function replay() {
    if (dirty > state.tick) return quiet
    const save = saves[(dirty - 1) % syncSpan], until = state.tick
    const from = dirty - 1
    dirty = Infinity
    if (save.tick !== from) return quiet
    let news = quiet
    remember()
    copyKitchen(save, state)
    while (state.tick < until && state.winner < 0) news = advance(news)
    correct()
    return news
  }

  function accept(id, last, codes) {
    const lane = lanes[id]
    for (let i = 0; i < codes.length; i++) {
      const tick = last - codes.length + 1 + i, k = tick & 511
      if (tick <= lane.heard) continue
      // Buttons that got lost on the way stay what they were taken for.
      for (let gap = Math.max(lane.heard + 1, tick - 511); gap < tick; gap++) lane.real[gap & 511] = gap <= state.tick ? lane.used[gap & 511] : lane.real[lane.heard & 511] & 15
      lane.heard = tick
      const tooLate = hosting && (sync.over || tick <= state.tick - syncLate)
      lane.real[k] = tooLate ? lane.used[k] : codes.charCodeAt(i) - 48
      if (tick <= state.tick && lane.real[k] !== lane.used[k]) dirty = Math.min(dirty, tick)
    }
  }

  // The last tick nobody's buttons can change any more.
  function settled() {
    let tick = state.tick
    for (let id = 1; id < 3; id++) if (id !== seat && state.people[id]) tick = Math.min(tick, lanes[id].heard)
    return Math.max(tick, state.tick - syncLate)
  }

  function settle(truth, final) {
    const tick = truth.tick
    if (final || tick >= state.tick || tick <= state.tick - syncSpan) {
      remember()
      copyKitchen(truth, state)
      correct()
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
      if (packet.n === sync.match) accept(from, packet.t, packet.b)
      return
    }
    if (packet.n !== sync.match) {
      if (!packet.s) return
      begin(packet.n, packet.s)
      offsets.length = 0
    } else if (packet.s && (packet.c != null || packet.o)) {
      // Repeat the initial save until a reply arrives, but never let those
      // duplicates overwrite buttons the new player has already pressed.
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
    for (let id = 0; id < 3; id++) if (id !== seat && packet.b[id]) accept(id, packet.h[id], packet.b[id])
    if (packet.o) sync.over = true
  }

  const friends = []
  function lastButtons(lane) {
    const last = Math.min(lane.heard, state.tick)
    codes.length = 0
    for (let tick = Math.max(1, last - syncButtons + 1); tick <= last; tick++) codes.push(48 + lane.real[tick & 511])
    return String.fromCharCode(...codes)
  }

  // What to send, once a frame: the host to every friend, a friend to the host.
  function speak(now, to, packet = {}) {
    packet.n = sync.match
    packet.t = state.tick
    if (!hosting) {
      packet.c = now
      packet.b = lastButtons(lanes[seat])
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
      packet.b[i] = i !== to && state.people[i] ? lastButtons(lanes[i]) : ''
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
