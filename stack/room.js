// Lobby, PeerJS and the boundary between untrusted JSON and the shared kitchen.
// Neither vendor is loaded until FRIENDS or a six-character invitation.
function makeRoom(game, inputs, audio, paper) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const prefix = 'partytrio-stack-v3-', version = 3
  const room = {
    status: '', seat: 0, people: inputs.map(Boolean), sync: null, qr: null, drop: 0,
    press, frame, local, available, entry, interrupt,
    get waiting() { return !!cover && host() },
    get canType() { return host() && !guests.some(Boolean) },
    get connected() { return room.status === 'host' || room.status === 'friend' },
    get line() {
      if (!room.connected) return room.status && 'line/' + room.status
      return performance.now() < copiedUntil ? 'line/copied' : 'line/share'
    }
  }
  let peer, upstream, code, token, url, timer, nextTry, deadline, copiedUntil
  let cover, catchingUp = false
  let round, lastHost, lastPacket, lastSent, showing = false, registered = false
  const links = new Set(), guests = [null, null, null]
  const returning = new Map()
  const initial = newKitchen()
  const now = () => performance.now()
  // Skip B/8, G/6, S/5 and Z/2 lookalikes in print as well as I, O, 1 and 0.
  const printed = alphabet.replace(/[BGSZ]/g, '')
  const random = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), b => printed[b % printed.length]).join('')
  const valid = (s, n) => typeof s === 'string' && s.length === n && [...s].every(c => alphabet.includes(c))
  const host = () => room.status === 'host'
  const playing = () => game.phase === 'play'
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
    const { unit, x: left, y: top } = inputs[0]
    x += left
    y += top
    if (field.hidden || x !== fieldX || y !== fieldY || unit !== fieldUnit) {
      fieldX = x
      fieldY = y
      fieldUnit = unit
      // Leave the native editor at 16 CSS pixels to avoid iOS zoom on focus.
      const scale = Math.max(unit / 2, .58)
      Object.assign(field.style, { left: x * unit - 120 * scale + 'px', top: y * unit - 24 * scale + 'px',
        transform: 'scale(' + scale + ')' })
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
    else if (playing()) setPerson(game.s, id, active)
  }
  function take(id, active) {
    if (room.people[id] === active) return
    room.people[id] = active
    if (playing()) room.sync.take(id, active)
    if (active) audio.play('ready', game.s.cooks[id].x, -24, 1.3)
    roster()
  }
  function roster() {
    for (const link of guests) if (link) send(link, 'roster', {
      id: link.id, people: room.people, ...round
    })
  }
  function start() {
    if (playing() || (game.phase === 'over' && game.age < 1.6)) return
    entry()
    if (host()) {
      game.start(room.sync, room.people)
      round = { n: room.sync.match, again: game.again }
      roster()
      for (const link of guests) if (link) link.heard = now()
    } else {
      room.seat = 0
      game.start(null, inputs.map(Boolean))
    }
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
      if (navigator.share) return await navigator.share({ text: 'Stack Shack · ' + code, url: link })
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
  // Print into the paper and the lower plank of the supplied board. The
  // renderer uploads it once per code, including after context restoration.
  async function print(link) {
    const [x, y, w, h] = atlas['ui/board']
    const sheet = document.createElement('canvas')
    sheet.width = w
    sheet.height = h
    const ctx = sheet.getContext('2d'), font = '16px "Press Start 2P"'
    ctx.drawImage(paper, x, y, w, h, 0, 0, w, h)
    const face = document.fonts.load(font).catch(() => [])
    try {
      const { default: qrcode } = await import('../game/vendor/qrcode.mjs')
      const qr = qrcode(0, 'L')
      qr.addData(link)
      qr.make()
      // Keep four clear modules on each edge, even on long preview URLs.
      const n = qr.getModuleCount(), size = Math.floor(120 / (n + 8))
      const inset = Math.floor((120 - size * n) / 2)
      ctx.fillStyle = '#240f13'
      for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
        if (qr.isDark(row, col)) ctx.fillRect(10 + inset + col * size, 24 + inset + row * size, size, size)
      }
    } catch { /* Sharing and typing still work without QR support. */ }
    await face
    if (link !== url) return
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.fillStyle = '#2b1626'
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) ctx.fillText(code, 70 + dx, 166 + dy)
    ctx.fillStyle = '#fff1c8'
    ctx.fillText(code, 70, 166)
    room.qr = sheet
  }

  function close(message = '') {
    cover = null
    catchingUp = false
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
      // Keep the exact kitchen, including the friend's own color and score.
      room.seat = seat
      room.offline = [null, null, null]
      room.offline[seat] = inputs[0]
      for (let i = 0; i < 3; i++) setPerson(game.s, i, i === seat)
    }
    if (location.hash) history.replaceState(null, '', address())
  }
  function open(id, hosting) {
    close()
    code = id
    registered = false
    token = hosting ? random(16) : pass(id)
    url = address() + '#' + code
    history.replaceState(null, '', url)
    room.status = hosting ? 'host' : 'finding'
    room.people = hosting ? inputs.map(Boolean) : [true, false, false]
    room.sync = hosting ? makeSync(0) : null
    round = { n: 0, again: false }
    nextTry = copiedUntil = lastSent = 0
    deadline = now() + 120000
    if (hosting) print(url)
    timer = setInterval(check, 250)
    check()
  }
  // Reloading the page brings a friend back to the same cook.
  function pass(id) {
    try {
      const [room, saved] = (sessionStorage.getItem('stack-pass') || '').split(' ')
      if (room === id && valid(saved, 16)) return saved
      const fresh = random(16)
      sessionStorage.setItem('stack-pass', id + ' ' + fresh)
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
      if (!window.Peer) await import('../game/vendor/peerjs.min.js')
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
          else if (peer === p && cover?.lead === room.seat && cover.other === conn.peer &&
            cover.key === conn.metadata?.key && !cover.link) attach(conn, true)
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
  function attach(conn, temporary = false) {
    if (!conn) return
    const link = { conn, heard: now(), id: null, finished: 0, temporary }
    if (temporary) {
      link.id = 3 - room.seat
      cover.link = link
    }
    links.add(link)
    conn.on('close', () => drop(link))
    conn.on('error', () => drop(link))
    conn.on('data', msg => { if (!temporary && links.has(link) && msg?.v === version) message(link, msg) })
    conn.on('open', () => {
      if (!links.has(link)) return
      try {
        const channel = link.channel = conn.peerConnection.createDataChannel('stack', {
          negotiated: true, id: 77, ordered: false, maxRetransmits: 0
        })
        channel.onmessage = e => receive(link, e.data)
        channel.onclose = channel.onerror = () => drop(link)
        if (temporary && cover?.lead === room.seat) room.sync.take(link.id, true)
        if (!host() && !temporary) send(link, 'hello', { token })
      } catch { drop(link) }
    })
  }
  function drop(link) {
    if (!links.delete(link)) return
    if (cover?.link === link) {
      cover.link = null
      if (cover.lead === room.seat && playing()) room.sync.take(link.id, false)
    }
    if (upstream === link) upstream = null
    if (guests[link.id] === link) {
      guests[link.id] = null
      if (host()) {
        returning.set(link.token, { seat: link.id, until: now() + (link.away || cover ? 120000 : 3000) })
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
      if (m.type === 'away' || m.type === 'back') {
        link.away = m.type === 'away'
        link.heard = now()
        take(link.id, !link.away)
        return
      }
      if (m.type === 'covered' && cover?.lead === link.id && cover.until && m.key === cover.key &&
          m.n === round.n && snapshot(m.s, m.s?.tick, false)) return finishCover(m.s)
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
    if (link === upstream && m.n === round.n && valid(m.key, 16) && (m.type === 'cover' || m.type === 'home')) {
      if (!snapshot(m.s, m.s?.tick, false)) return
      if (m.type === 'cover') {
        if (cover || !playing() || ![1, 2].includes(m.lead) ||
            (m.other != null && (typeof m.other !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(m.other)))) return
        cover = { key: m.key, lead: m.lead, other: m.other, dial: 0 }
        // Only the cooks still at the table share stations during cover.
        setPerson(m.s, 0, false)
        resumeKitchen(m.s, room.seat === m.lead)
      } else if (m.key === cover?.key) {
        if (cover.link) drop(cover.link)
        cover = null
        resumeKitchen(m.s, false)
      }
      catchingUp = false
      return
    }
    if (link === upstream && m.type === 'return' && cover?.lead === room.seat && m.key === cover.key) {
      send(upstream, 'covered', { n: round.n, key: cover.key, s: save() })
      return
    }
    if (m.type !== 'roster' || ![1, 2].includes(m.id) || !trio(m.people, boolean) || !m.people[0] ||
        !count(m.n) || !boolean(m.again)) return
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
    round = { n: m.n, again: m.again }
    for (const id of [1, 2]) {
      if (m.people[id] && !room.people[id]) audio.play('ready', game.s.cooks[id].x, -24, 1.3)
    }
    room.people = m.people
  }

  // A sleeping phone cannot be relied on to run even a background timer.
  // Give one present friend the kitchen for this round. The two guests
  // use a direct channel while the original host is away. No seats change.
  const save = () => ({ ...game.s, events: noEvents })
  function resumeKitchen(state, leading) {
    const sync = room.sync = makeSync(room.seat, leading)
    sync.begin(round.n, state)
    game.s = sync.state
    lastPacket = -1
    lastHost = now()
  }

  function interrupt(away) {
    if (!room.connected || !room.sync?.match) return
    if (!host()) {
      if (!away) {
        lastHost = now()
        catchingUp = !cover
        nextTry = 0
      }
      send(upstream, away ? 'away' : 'back')
      return
    }
    if (away && !cover && playing()) {
      const active = guests.filter(link => link && !link.away && room.people[link.id])
      if (!active.length) return
      cover = { lead: active[0].id, key: random(16) }
      for (const link of active) {
        const other = active.find(l => l !== link)
        send(link, 'cover', { ...cover, n: round.n, s: save(), other: other?.conn.peer })
      }
    } else if (!away && cover) {
      cover.until = now() + 4000
      cover.ask = 0
      check()
    }
  }
  function finishCover(state) {
    const key = cover.key
    cover = null
    setPerson(state, 0, true)
    resumeKitchen(state, true)
    for (const link of guests) if (link) {
      link.heard = now()
      send(link, 'home', { key, s: save(), n: round.n })
    }
    for (const id of [1, 2]) room.sync.take(id, room.people[id])
  }

  function check() {
    if (!code || (playing() && inputs[0].paused)) return
    const time = now()
    if (cover && host()) {
      if (time >= cover.until) finishCover(game.s)
      else if (time >= cover.ask) {
        send(guests[cover.lead], 'return', { key: cover.key })
        cover.ask = time + 500
      }
      return
    }
    if (cover && cover.other && cover.lead !== room.seat && !cover.link && time >= cover.dial) {
      cover.dial = time + 1000
      try {
        attach(peer.connect(cover.other, { reliable: true, serialization: 'json', metadata: { key: cover.key } }), true)
      } catch { /* Retry while the temporary host is reachable. */ }
    }
    for (const [key, seat] of returning) if (time >= seat.until) returning.delete(key)
    for (const link of links) {
      if (link.id == null && time - link.heard > 12000) drop(link)
      else if (host() && link.id && time - link.heard > 1000) take(link.id, false)
      if (link.id != null && !playing()) send(link, 'here')
    }
    if (!cover && room.status === 'friend' && time - lastHost > (catchingUp ? 12000 : 3000)) {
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
      (game.phase === 'title' || (game.phase === 'over' && game.age >= 1.6))
    if (!visible || !showing) room.drop = 0
    showing = !!visible
    if (visible && room.drop < .48) {
      room.drop += seconds
      if (room.drop >= .48) audio.play('set', 550, -22)
    }
    const sync = room.sync
    if (!room.connected || !sync?.match) return
    const time = now()
    if (sync.over && time - lastSent < 250) return
    lastSent = time
    if (cover) {
      if (cover.link) transmit(cover.link, sync, time)
    } else if (host()) {
      for (const link of guests) if (link && !link.away) transmit(link, sync, time)
    } else transmit(upstream, sync, time)
  }

  // JSON is sent immediately. Keep one envelope per channel and leave local
  // sounds and effects out of the host's correction.
  const noEvents = []
  function transmit(link, sync, time) {
    const ch = link?.channel
    if (ch?.readyState !== 'open' || ch.bufferedAmount > 20000) return
    if (sync.over && ((!host() && cover?.lead !== room.seat) || link.finished === sync.match)) return
    const p = sync.speak(time, link.id, link.packet ??= { v: version })
    if (p.s) {
      p.s = Object.assign(link.snapshot ??= {}, p.s)
      p.s.events = noEvents
    }
    try { ch.send(JSON.stringify(p)) }
    catch { drop(link) }
  }
  function receive(link, data) {
    if (!links.has(link) || link.id == null || typeof data !== 'string' || data.length > 32768) return
    let p
    try { p = JSON.parse(data) } catch { return }
    const sync = room.sync, time = now()
    if (p?.v !== version || p.n !== round.n || !p.n || !count(p.t)) return
    if (inputs[0].paused || link.away || (cover && link !== cover.link)) return
    if (host() || cover?.lead === room.seat) {
      if (sync.over || !stamp(p.c) || !count(p.h) || p.h > p.t || !hands(p.b, p.h) || p.t > sync.state.tick + 120) return
      link.heard = time
      if (host()) take(link.id, true)
      sync.hear(p, time, link.id)
      return
    }
    const first = sync.match !== p.n
    if (link !== (cover?.link ?? upstream) || (!first && (sync.over || (p.t < lastPacket && !p.o))) ||
        !trio(p.h, h => count(h) && h <= p.t) || !trio(p.b, (row, i) => hands(row, p.h[i])) || !boolean(p.o) ||
        (p.c != null && (!stamp(p.c) || !stamp(p.w))) ||
        ((first || p.o || p.t > sync.state.tick + 240) && !p.s) ||
        (p.s !== undefined && !snapshot(p.s, p.t, p.o))) return
    if (catchingUp && !first) {
      if (!p.s) return
      sync.begin(p.n, p.s)
    }
    catchingUp = false
    lastPacket = p.t
    lastHost = time
    sync.hear(p, time)
    if (first) game.join(sync, round.again)
    if (sync.over) send(upstream, 'done', { n: p.n })
  }

  // A remote save must have exactly the fields and array sizes of a kitchen.
  const boolean = x => typeof x === 'boolean'
  const count = x => Number.isInteger(x) && x >= 0 && x < 1e7
  const trio = (x, test) => Array.isArray(x) && x.length === 3 && x.every(test)
  const stamp = x => Number.isFinite(x) && x >= 0 && x < 1e12
  // A strictly increasing list of tick, packed hand pairs. Nothing is
  // encoded for an idle tick, including during a long gap between taps.
  function hands(row, last) {
    if (!Array.isArray(row) || row.length % 2 || row.length > 2 * syncSpan) return false
    for (let i = 0; i < row.length; i += 2) {
      const tick = row[i], n = row[i + 1]
      if (!count(tick) || tick <= (i ? row[i - 2] : 0) || tick > last ||
          !Number.isInteger(n) || n <= 0 || n >= 2 ** 27) return false
      const { what, which } = unpackHand(n)
      if (!what || what > hand.shoo || which >= [0, 10, 6, 3, 10, 6, 3, 1, 1, 3, 3][what]) return false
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
    for (const key in x) if (!Object.hasOwn(model, key)) return false
    for (const key in model) if (!Object.hasOwn(x, key) || !shape(x[key], model[key])) return false
    return true
  }
  const index = (i, array) => count(i) && i < array.length
  const ingredient = n => count(n) && n < foodHeight.length && n !== 17
  function snapshot(s, tick, over) {
    if (!shape(s, initial) || !count(s.tick) || s.tick > tick || s.tick < tick - syncLate ||
        (!s.people[0] && !(cover && s.people[cover.lead])) || !count(s.day) || !s.day || s.clock < 0 || s.clock > dayLength(s.day) ||
        !count(s.seated) || !count(s.served) || !count(s.coins) || !count(s.angry) ||
        ![-1, 3].includes(s.winner) || (over && (s.tick !== tick || s.winner < 0)) ||
        ![0, 1, 2].includes(s.choosing) || (s.choosing === 1 && !s.gifts.some(g => g.kind)) ||
        !s.tray.every(ingredient) || s.tray[0] !== RAW || !s.tray.includes(CROWN) ||
        !s.fresh.every(k => k === 0 || k === 1)) return false
    const player = i => i === -1 || index(i, s.cooks)
    const layers = (a, n) => count(n) && n <= most && a.every((k, i) => ingredient(k) && (i >= n || k))
    const t = s.tortoise
    return s.cooks.every((c, i) => c.id === i && index(c.seat, s.guests) && ingredient(c.hold) &&
      count(c.x) && c.x < 1024 && count(c.y) && c.y < 512) &&
      s.foods.every(f => ingredient(f.kind) && player(f.by) && player(f.seat) && f.time > 0 &&
        ['','tray','grill','tower','hand'].includes(f.from) &&
        index(f.which, f.from === 'tray' ? s.tray : s.plates) &&
        (f.at === 'fall' || f.at === 'toss' || (!f.kind && !f.at))) &&
      s.plates.every((p, i) => p.x === stage.seats[i].plate && layers(p.kinds, p.count) &&
        (p.wrong === -1 || (count(p.wrong) && p.wrong < p.count))) &&
      s.guests.every(g => index(g.kind, manners) && layers(g.order, g.size) &&
        ['gone','wait','eat','storm'].includes(g.at) && (g.at !== 'wait' || g.size >= 3)) &&
      s.grill.every(g => player(g.by) && (!g.kind || (g.kept ? grilled.some(r => r[1] === g.kind) : isRaw(g.kind) || isBurnt(g.kind))) &&
        g.kept >= 0 && g.kept <= 1 && count(g.ticks) && (g.side === 0 || g.side === 1)) &&
      s.gear.every(n => n === 0 || n === 1) && s.gifts.every(g => index(g.kind, s.gear)) &&
      index(s.bird.seat, s.plates) && ['away','come','peck'].includes(s.bird.at) &&
      ['walk','stop','hungry','happy','cross'].includes(t.at) && ingredient(t.wish) &&
      count(t.need) && count(t.full) && t.full <= t.need
  }
  invitation()
  return room
}
