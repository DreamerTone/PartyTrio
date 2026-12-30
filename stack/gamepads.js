// A pad points at a real tap target. Keep its browser index paired with
// the same seat when another controller is unplugged.
function makeGamepads(inputs, game, unlock) {
  const controls = inputs[0], slots = [null, null, null]
  const pressed = b => b?.pressed || b?.value > .5 || b === 1 || b === true
  function leave(id) {
    slots[id] = null
    if (!id) {
      if (controls.mode === 'pad') controls.mode = 'point'
    } else {
      inputs[id] = null
      game.room.local(id, false)
    }
  }
  addEventListener('gamepaddisconnected', e => {
    const id = slots.findIndex(slot => slot?.index === e.gamepad.index)
    if (id >= 0) leave(id)
  })
  function reset() {
    for (const slot of slots) if (slot) {
      slot.row = slot.i = 0
      slot.queue.length = 0
    }
  }

  // Rows run from the tray up to the shelf. The plate and its guest
  // share a tap. A visiting bird can be reached above its burger.
  function targets(s) {
    if (closeup.on) return closeup.targets(s)
    const rows = [[], [], []]
    const put = (row, what, which, x, y) => rows[row].push({ what, which, x, y })
    const world = (row, what, i, x, y) => put(row, what, i, x + picture.margin, y + picture.rise)
    if (s.choosing) {
      s.gifts.forEach((g, i) => { if (g.kind) world(0, hand.choose, i, g.x, g.y - 12) })
    } else {
      s.tray.forEach((kind, i) => {
        if (!kind) return
        const p = tray.spot(i)
        put(0, hand.toss, i, p.x, p.y)
      })
      s.grill.forEach((g, i) => { if (g.open) world(1, hand.turn, i, g.x, g.y - 24) })
      s.guests.forEach((g, i) => { if (g.at === 'wait') world(1, hand.pat, i, s.plates[i].x, stage.floor - 26) })
      if (s.bird.at !== 'away') world(2, hand.shoo, 0, cast.birdAt.x, cast.birdAt.y - 15)
    }
    return rows
  }
  function focus(slot, rows) {
    while (slot.row && !rows[slot.row].length) slot.row--
    const row = rows[slot.row]
    slot.i = Math.max(0, Math.min(row.length - 1, slot.i))
    return row[slot.i]
  }
  function act(slot, id, edges, dx, dy) {
    if (closeup.on) closeup.follow(id || game.seat)
    const s = game.s, rows = targets(s), from = focus(slot, rows)
    if (!from) return
    if (dy && rows[slot.row + dy]?.length) {
      slot.row += dy
      const row = rows[slot.row], dist = p => Math.abs(p.x - from.x)
      slot.i = row.indexOf(row.reduce((a, b) => dist(a) <= dist(b) ? a : b))
      if (!closeup.on && dy > 0 && from.what === hand.toss && isRaw(s.tray[from.which])) {
        const pan = s.grill.findIndex(g => g.kind === s.tray[from.which] && g.by === (id || game.seat))
        if (pan >= 0) slot.i = pan
      }
    } else slot.i += dx
    const shoulder = ((edges >> 5) & 1) - ((edges >> 4) & 1)
    let target = focus(slot, rows)
    if (shoulder && !s.choosing) {
      const seat = s.cooks[id || game.seat].seat
      for (let step = 1; step <= 2; step++) {
        const i = (seat + 3 + step * shoulder) % 3
        if (s.guests[i].at !== 'wait') continue
        target = { what: hand.pat, which: i }
        break
      }
      if (target.what !== hand.pat || target.which === seat) return
    } else if (edges & 12 && closeup.on) return controls.flip()
    else if (!(edges & 1)) return
    if (!target.what) return controls.flip(target.which)
    if (target.what === hand.toss) tray.hop(target.which)
    if (!id) controls.send(target.what, target.which)
    else {
      closeup.tap(s, target.what, target.which)
      slot.queue.push(packHand(target.what, target.which))
    }
  }
  function poll(seconds) {
    let pads
    try { pads = Array.from(navigator.getGamepads?.() ?? []) } catch { return }
    slots.forEach((slot, id) => {
      if (slot && (!game.room.available(id) ||
          !pads.some((p, i) => p && p.connected !== false && (p.index ?? i) === slot.index))) leave(id)
    })
    pads.forEach((pad, i) => {
      if (!pad || pad.connected === false) return
      const index = pad.index ?? i, buttons = pad.buttons
      let id = slots.findIndex(slot => slot?.index === index)
      if (id < 0) {
        id = slots.findIndex((slot, k) => !slot && game.room.available(k))
        if (id < 0 || (id && !buttons.some(pressed))) return
        const slot = slots[id] = { index, queue: [], buttons: 0, row: 0, i: 0, dx: 0, dy: 0, repeat: 0 }
        if (id) {
          inputs[id] = { sample: () => slot.queue.shift() ?? 0 }
          game.room.local(id, true)
        }
      }
      const slot = slots[id], axis = n => Math.abs(n) > .5 ? Math.sign(n) : 0
      const x = +pressed(buttons[15]) - +pressed(buttons[14]) || axis(pad.axes?.[0])
      const y = +pressed(buttons[12]) - +pressed(buttons[13]) || -axis(pad.axes?.[1])
      let mask = 0
      for (let j = 0; j < buttons.length; j++) if (pressed(buttons[j])) mask |= 1 << j
      const edges = mask & ~slot.buttons, changed = slot.dx !== x || slot.dy !== y
      const move = (x || y) && (changed || (slot.repeat -= seconds) <= 0)
      slot.dx = x
      slot.dy = y
      slot.buttons = mask
      if (!move && !edges) return
      if (move) slot.repeat = changed ? .36 : .14
      unlock()
      if (!id) controls.mode = 'pad'
      controls.idle = 0
      if (!controls.playing) {
        if (edges & 513) controls.press('go')
      } else act(slot, id, edges, move ? x : 0, move ? y : 0)
    })
  }
  function draw(f, s) {
    if (!slots.some(Boolean)) return
    const rows = targets(s)
    slots.forEach((slot, id) => {
      if (!slot || (closeup.on && closeup.cook !== (id || game.seat)) || (!id && controls.mode !== 'pad')) return
      const p = focus(slot, rows)
      if (p) f.put('ui/paw' + (id || game.seat), p.x + [15, -15, 0][id], p.y + (id === 2 ? -12 : 11), false, 1)
    })
  }
  return { poll, draw, reset }
}
