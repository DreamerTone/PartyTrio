// Lobby, PeerJS and the boundary between untrusted JSON and the shared fight.
// Neither vendor is loaded until FRIENDS or a six-character invitation.
function makeRoom(fight, inputs, play, paper) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const prefix = 'partytrio-fry-', version = 1
  const room = {
    status: '', seat: 0, people: inputs.map(Boolean), sync: null, qr: null, drop: 0, markedUntil: 960,
    press, frame, local, available, entry,
    get canType() { return host() && !guests.some(Boolean) },
    get connected() { return room.status === 'host' || room.status === 'friend' },
    get line() {
      if (!room.connected) return room.status && 'line-' + room.status
      return performance.now() < copiedUntil ? 'line-copied' : 'line-share'
    }
  }
  let peer, upstream, code, token, url, timer, nextTry, deadline, copiedUntil
  let round, lastHost, lastPacket, lastSent, showing = false, reverse = false, registered = false
  const links = new Set(), guests = [null, null, null]
  const returning = new Map()
  const initial = newFight()
  const now = () => performance.now()
  // Skip B/8, G/6, S/5 and Z/2 lookalikes in print as well as I, O, 1 and 0.
  const printed = alphabet.replace(/[BGSZ]/g, '')
  const random = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), b => printed[b % printed.length]).join('')
  const valid = (s, n) => typeof s === 'string' && s.length === n && [...s].every(c => alphabet.includes(c))
  const host = () => room.status === 'host'
  const playing = () => fight.phase === 'match'
  const address = () => location.href.split('#')[0]

  // The printed code, a scan, and a pasted share link all use the same id.
  const field = document.querySelector('#invite')
  let fieldX, fieldY, fieldUnit
  function entry(x, y) {
    if (x == null || inputs[0].paused) {
      if (!field.hidden) {
        field.blur()
        field.hidden = true
        field.value = ''
      }
      return
    }
    const unit = parseFloat(canvas.style.height) / layout.canvas[1]
    if (field.hidden || x !== fieldX || y !== fieldY || unit !== fieldUnit) {
      fieldX = x
      fieldY = y
      fieldUnit = unit
      // Leave the native editor at 16 CSS pixels to avoid iOS zoom on focus.
      Object.assign(field.style, { left: (x - 60) * unit + 'px', top: (y - 12) * unit + 'px',
        transform: 'scale(' + unit / 2 + ')' })
      field.hidden = false
    }
  }
  field.addEventListener('input', () => {
    if (!room.canType || playing()) return
    const id = field.value.split('#').pop().toUpperCase().replace(/[\s-]/g, '')
    field.value = [...id].filter(c => alphabet.includes(c)).join('').slice(0, 6)
    if (field.value.length === 6 && field.value !== code) open(field.value, false)
  })
  field.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'Enter') field.blur()
  })

  function available(id) {
    return !id || (!room.seat && (!room.status || (host() && !guests[id])))
  }
  function local(id, active) {
    if (!available(id)) return
    if (host()) take(id, active)
    else setPerson(fight.state, id, active)
  }
  function take(id, active) {
    if (room.people[id] === active) return
    room.people[id] = active
    if (playing()) room.sync.take(id, active)
    if (active) play('cry', fight.gulls[id].x, id)
    roster()
  }
  function roster() {
    for (const link of guests) if (link) send(link, 'roster', {
      id: link.id, people: room.people, ...round
    })
  }
  function start() {
    if (playing() || (fight.phase === 'won' && fight.age < 1.5)) return
    entry()
    if (host()) {
      room.markedUntil = 960
      fight.start(room.sync, room.people)
      round = { n: room.sync.match, again: fight.rematch, winner: fight.lastWinner, wins: [...fight.wins] }
      roster()
      for (const link of guests) if (link) link.heard = now()
    } else {
      room.seat = 0
      fight.start(null, inputs.map(Boolean))
    }
    inputs[0].slide(true, 126)
  }
  function press(name) {
    if (playing()) return
    if (name === 'x') close()
    else if (name === 'friends' && !room.status) open(random(6), true)
    else if (name === 'share' && room.connected) share()
    else if (name === 'play' || name === 'again') {
      if (room.status === 'friend') send(upstream, 'play', { n: room.sync.match })
      else if (!room.status || host()) start()
    }
  }

  async function share() {
    const link = url
    try {
      if (navigator.share) return await navigator.share({ text: 'Fry Fight · ' + code, url: link })
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(link)
      else {
        const field = document.createElement('textarea')
        field.style.cssText = 'position:fixed;opacity:0'
        field.value = link
        document.body.append(field)
        try {
          field.select()
          if (!document.execCommand('copy')) return
        } finally { field.remove() }
      }
      if (link === url) copiedUntil = now() + 2000
    } catch { /* Cancelled share or clipboard access denied. */ }
  }
  async function print(link) {
    try {
      const { default: qrcode } = await import('./game/vendor/qrcode.mjs')
      const font = '16px "Press Start 2P"'
      const loaded = await document.fonts.load(font).catch(() => [])
      if (link !== url) return
      const qr = qrcode(0, 'L')
      qr.addData(link)
      qr.make()
      const n = qr.getModuleCount(), inset = (111 - n * 3) / 2
      if (inset < 0) return
      const sheet = document.createElement('canvas')
      sheet.width = paper.width
      sheet.height = paper.height + 26
      const ctx = sheet.getContext('2d')
      if (loaded.length) {
        ctx.font = font
        ctx.fillStyle = '#2b1626'
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) ctx.fillText(code, 20 + x, 20 + y)
        ctx.fillStyle = '#fff1c8'
        ctx.fillText(code, 20, 20)
      }
      ctx.translate(0, 26)
      ctx.drawImage(paper, 0, 0)
      ctx.fillStyle = 'rgb(43,22,38)'
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) ctx.fillRect(12 + inset + x * 3, 8 + inset + y * 3, 3, 3)
      }
      room.qr = sheet
    } catch { /* The link can still be shared. */ }
  }

  function close(message = '') {
    entry()
    const seat = room.seat
    room.status = message
    clearInterval(timer)
    for (const link of links) drop(link)
    const old = peer
    peer = upstream = room.sync = room.qr = code = url = null
    old?.destroy()
    guests.fill(null)
    returning.clear()
    room.seat = 0
    room.people = inputs.map(Boolean)
    if (message) timer = setTimeout(() => close(), message === 'full' ? 3000 : 4000)
    if (playing() && seat) {
      // Keep the exact fight, including the friend's own color and score.
      room.seat = seat
      room.offline = [null, null, null]
      room.offline[seat] = inputs[0]
      for (let i = 0; i < 3; i++) setPerson(fight.state, i, i === seat)
    }
    if (location.hash) history.replaceState(null, '', address())
  }
  function open(id, hosting) {
    close()
    if (!hosting) fight.waitForRoom()
    code = id
    registered = false
    token = hosting ? random(16) : pass(id)
    url = address() + '#' + code
    history.replaceState(null, '', url)
    room.status = hosting ? 'host' : 'finding'
    room.people = hosting ? inputs.map(Boolean) : [true, false, false]
    room.sync = hosting ? makeSync(0) : null
    round = { n: 0, again: false, winner: -1, wins: [...fight.wins] }
    nextTry = copiedUntil = lastSent = 0
    deadline = now() + 120000
    if (hosting) print(url)
    timer = setInterval(check, 250)
    check()
  }
  // Reloading the page brings a friend back to the same gull.
  function pass(id) {
    try {
      const [room, saved] = (sessionStorage.getItem('fry-pass') || '').split(' ')
      if (room === id && valid(saved, 16)) return saved
      const fresh = random(16)
      sessionStorage.setItem('fry-pass', id + ' ' + fresh)
      return fresh
    } catch { return random(16) }
  }
  function invitation() {
    const id = location.hash.slice(1)
    if (valid(id, 6) && !playing() && id !== code) open(id, false)
    else if (!id && room.status && !playing()) close()
  }
  window.addEventListener('hashchange', invitation)
  window.addEventListener('pageshow', check)
  window.addEventListener('pagehide', e => {
    if (!e.persisted && upstream) send(upstream, 'leave')
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check()
  })

  async function connect(session) {
    try {
      if (!window.Peer) await import('./game/vendor/peerjs.min.js')
      if (token !== session || !code) return
      if (!peer || peer.destroyed) {
        // PeerJS brings its own helpers for finding a way between two homes.
        // One more, and its relay over TCP, get through stricter routers.
        const { iceServers, ...rest } = window.peerjs.util.defaultConfig
        const config = { ...rest, iceServers: [...iceServers, { urls: 'stun:stun.cloudflare.com:3478' }, {
          urls: ['turn:eu-0.turn.peerjs.com:3478?transport=tcp', 'turn:us-0.turn.peerjs.com:3478?transport=tcp'],
          username: 'peerjs', credential: 'peerjsp'
        }] }
        const p = peer = host() ? new Peer(prefix + code, { config }) : new Peer({ config })
        p.on('connection', conn => {
          if (peer === p && host()) attach(conn)
          else conn.close()
        })
        p.on('open', () => {
          if (p !== peer) return
          registered = true
          if (!host() && !upstream) dial()
        })
        p.on('error', error => {
          if (p !== peer) return
          if (error.type === 'unavailable-id' && host() && !registered && !links.size && !room.sync.match) {
            open(random(6), true)
          }
        })
      } else if (peer.disconnected) peer.reconnect()
      else if (peer.open && !host() && !upstream) dial()
    } catch { /* Try again on the next two-second beat. */ }
  }
  function dial() {
    try {
      attach(peer.connect(prefix + code, { reliable: true, serialization: 'json' }))
    } catch { /* Signaling may have gone away during the call. */ }
  }
  function attach(conn) {
    if (!conn) return
    const link = { conn, heard: now(), id: null, finished: 0 }
    links.add(link)
    conn.on('close', () => drop(link))
    conn.on('error', () => drop(link))
    conn.on('data', msg => { if (links.has(link) && msg?.v === version) message(link, msg) })
    conn.on('open', () => {
      if (!links.has(link)) return
      try {
        const channel = link.channel = conn.peerConnection.createDataChannel('fight', {
          negotiated: true, id: 77, ordered: false, maxRetransmits: 0
        })
        channel.onmessage = e => receive(link, e.data)
        channel.onclose = channel.onerror = () => drop(link)
        if (!host()) send(link, 'hello', { token })
      } catch { drop(link) }
    })
  }
  function drop(link) {
    if (!links.delete(link)) return
    if (upstream === link) upstream = null
    if (guests[link.id] === link) {
      guests[link.id] = null
      if (host()) {
        returning.set(link.token, { seat: link.id, until: now() + 3000 })
        take(link.id, false)
      }
    }
    link.channel?.close()
    link.conn.close()
  }
  function send(link, type, fields) {
    if (!link?.conn.open) return
    try { link.conn.send({ v: version, type, ...fields }) }
    catch { drop(link) }
  }
  function message(link, m) {
    if (!link.channel) return
    if (host()) {
      if (m.type === 'hello' && !link.id && valid(m.token, 16)) {
        // The same friend on a fresh connection takes his own place back.
        const old = guests.find(g => g?.token === m.token)
        if (old) drop(old)
        const was = returning.get(m.token)
        const seats = was?.seat === 2 ? [2, 1] : [1, 2]
        // A device that died without a goodbye can't hold its place for long.
        const quiet = i => guests[i] && now() - guests[i].heard > 2500
        const id = seats.find(i => !inputs[i] && !guests[i]) ?? seats.find(quiet)
        if (guests[id]) drop(guests[id])
        if (!id) {
          // Somebody may just have dropped out, so look again before saying no.
          link.asked = (link.asked ?? 0) + 1
          if (link.asked < 7) setTimeout(() => { if (links.has(link)) message(link, m) }, 500)
          else {
            send(link, 'full')
            setTimeout(() => drop(link), 1000)
          }
          return
        }
        guests[id] = link
        returning.delete(m.token)
        Object.assign(link, { id, token: m.token, heard: now() })
        take(id, true)
      }
      if (!link.id) return
      if (m.type === 'leave') return drop(link)
      if (m.type === 'play' && m.n === room.sync.match) start()
      if (m.type === 'done' && m.n === room.sync.match && room.sync.over) link.finished = m.n
      if (m.type === 'here' && !playing()) {
        link.heard = now()
        take(link.id, true)
      }
      return
    }
    if (upstream && upstream !== link) return
    if (m.type === 'full' && !upstream && !playing()) return close('full')
    if (m.type === 'here' && upstream && !playing()) lastHost = now()
    if (m.type !== 'roster' || ![1, 2].includes(m.id) || !trio(m.people, boolean) || !m.people[0] ||
        !count(m.n) || !boolean(m.again) || !actor(m.winner) || !trio(m.wins, x => count(x) && x < 10000)) return
    if (!upstream) {
      if (playing() && (m.id !== room.seat || m.n !== room.sync.match)) return drop(link)
      upstream = link
      link.id = 0
      room.status = 'friend'
      room.seat = m.id
      if (!playing()) room.sync = makeSync(m.id)
      lastPacket = -1
      print(url)
      for (const other of links) if (other !== link) drop(other)
    }
    if (room.seat !== m.id || m.n < room.sync.match) return
    lastHost = now()
    round = { n: m.n, again: m.again, winner: m.winner, wins: m.wins }
    for (const id of [1, 2]) {
      if (m.people[id] && !room.people[id]) play('cry', fight.gulls[id].x, id)
    }
    room.people = m.people
  }

  function check() {
    if (!code) return
    const time = now()
    for (const [key, seat] of returning) if (time >= seat.until) returning.delete(key)
    for (const link of links) {
      if (link.id == null && time - link.heard > 12000) drop(link)
      else if (host() && link.id && time - link.heard > 1000) take(link.id, false)
      if (link.id != null && !playing()) send(link, 'here')
    }
    if (room.status === 'friend' && time - lastHost > 3000) {
      if (playing()) return close()
      if (upstream) drop(upstream)
      room.status = 'finding'
      deadline = time + 120000
    }
    if (room.status === 'finding' && time >= deadline) return close('lost')
    if (time >= nextTry && (!peer?.open || peer.disconnected || (!host() && !upstream))) {
      nextTry = time + 2000
      connect(token)
    }
  }

  function frame(seconds) {
    const visible = room.qr && room.connected &&
      (fight.phase === 'title' || (fight.phase === 'won' && fight.age >= 1.5))
    if (!visible || !showing) room.drop = 0
    showing = !!visible
    if (visible && room.drop < .48) {
      room.drop += seconds
      if (room.drop >= .48) play('thud', 550, 380)
    }
    const sync = room.sync
    if (!room.connected || !sync?.match) return
    const time = now()
    if (sync.over && time - lastSent < 250) return
    lastSent = time
    // speak() includes a correction every sixth call. Alternate the order
    // so with two guests those corrections don't all go to the same seat.
    reverse = !reverse
    if (host()) {
      transmit(guests[reverse ? 2 : 1], sync, time)
      transmit(guests[reverse ? 1 : 2], sync, time)
    } else transmit(upstream, sync, time)
  }

  // JSON is sent immediately. Keep one envelope per channel and leave local
  // sounds and effects out of the host's correction.
  const noEvents = []
  function transmit(link, sync, time) {
    const ch = link?.channel
    if (ch?.readyState !== 'open' || ch.bufferedAmount > 20000) return
    if (sync.over && (!host() || link.finished === sync.match)) return
    const p = sync.speak(time, link.id, link.packet ??= { v: version })
    if (p.s) {
      p.s = Object.assign(link.snapshot ??= {}, p.s)
      p.s.events = noEvents
    }
    try { ch.send(JSON.stringify(p)) }
    catch { drop(link) }
  }
  function receive(link, data) {
    if (!links.has(link) || link.id == null || typeof data !== 'string' || data.length > 16384) return
    let p
    try { p = JSON.parse(data) } catch { return }
    const sync = room.sync, time = now()
    if (p?.v !== version || p.n !== round.n || !p.n || !count(p.t)) return
    if (host()) {
      if (sync.over || !stamp(p.c) || !buttons(p.b) || p.t > sync.state.tick + 120) return
      link.heard = time
      take(link.id, true)
      sync.hear(p, time, link.id)
      return
    }
    const first = sync.match !== p.n
    if (link !== upstream || (!first && (sync.over || (p.t < lastPacket && !p.o))) ||
        !trio(p.h, h => count(h) && h <= p.t) || !trio(p.b, buttons) || !boolean(p.o) ||
        (p.c != null && (!stamp(p.c) || !stamp(p.w))) ||
        ((first || p.o || p.t > sync.state.tick + 240) && !p.s) ||
        (p.s !== undefined && !snapshot(p.s, p.t, p.o))) return
    lastPacket = p.t
    lastHost = time
    sync.hear(p, time)
    if (first) {
      room.markedUntil = sync.state.tick + 960
      fight.wins = [...round.wins]
      fight.join(sync, round.again, round.winner)
      inputs[0].slide(true, 126)
    }
    if (sync.over) send(upstream, 'done', { n: p.n })
  }

  // copyFight traverses every key, so only the simulation's exact shape can
  // reach it. The only optional property is the attack held during hit-stop.
  const boolean = x => typeof x === 'boolean'
  const count = x => Number.isInteger(x) && x >= 0 && x < 1e7
  const actor = x => x === -1 || x === 0 || x === 1 || x === 2
  const trio = (x, test) => Array.isArray(x) && x.length === 3 && x.every(test)
  const stamp = x => Number.isFinite(x) && x >= 0 && x < 1e12
  function buttons(x) {
    if (typeof x !== 'string' || x.length > 40) return false
    for (let i = 0; i < x.length; i++) {
      const bits = x.charCodeAt(i) - 48
      if (bits < 0 || bits > 30 || (bits & 3) === 3) return false
    }
    return true
  }
  function shape(x, model) {
    if (typeof model === 'number') return Number.isFinite(x) && Math.abs(x) <= 4294967296
    if (typeof model !== 'object') return typeof x === typeof model
    if (Array.isArray(model)) {
      if (!Array.isArray(x) || model.length !== x.length) return false
      for (let i = 0; i < model.length; i++) if (!shape(x[i], model[i])) return false
      return true
    }
    if (!x || typeof x !== 'object' || Array.isArray(x)) return false
    for (const key in x) if (!Object.hasOwn(model, key) &&
        !(key === 'impact' && 'mode' in model && (x.impact === 'dive' || x.impact === 'lunge'))) return false
    for (const key in model) if (!shape(x[key], model[key])) return false
    return true
  }
  const carrying = ['free', 'windup']
  const chasing = ['free', 'brake', 'lunge', 'dive', 'stuck', 'dizzy', 'hit', 'throw']
  function snapshot(s, tick, over) {
    if (!shape(s, initial) || !count(s.tick) || s.tick > tick || s.tick < tick - syncLate ||
        !s.people[0] || !actor(s.winner) || !actor(s.fry.owner) || !actor(s.fry.projectile) ||
        !count(s.pursuer) || s.pursuer > 2 || !s.scores.every(x => count(x) && x <= fullBox) ||
        (over && (s.tick !== tick || s.winner < 0)) ||
        (s.winner >= 0 && (s.winner !== s.fry.owner || s.scores[s.winner] !== fullBox))) return false
    return s.gulls.every((g, i) => g.id === i && Math.abs(g.facing) === 1 && count(g.timer) &&
      count(g.flaps) && g.distance >= 0 && g.idle >= 0 && g.glide >= 0 && g.jumpHeight >= 0 &&
      (s.fry.owner !== i || !g.freeze) && g.x >= 34 && g.x <= 606 && g.y >= 72 && g.y <= deck.y &&
      (!g.freeze || g.mode === 'hit' || g.impact) &&
      (s.fry.owner === i ? carrying : chasing).includes(g.mode))
  }
  invitation()
  return room
}
